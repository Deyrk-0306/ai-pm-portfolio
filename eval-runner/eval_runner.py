#!/usr/bin/env python3
"""
eval_runner.py — 零依賴 LLM 結構化輸出評測器

用途：對「AI 抽取 → 結構化表單」管線做離線回歸評測，輸出可稽核的 Markdown 報告。
不呼叫任何模型、不連網。輸入是「測試案例」與「待評測的預測輸出」，輸出是量化指標。

用法：
    python3 eval_runner.py --cases data/cases.jsonl --preds data/predictions.jsonl \
                           --out reports/report.md

指標：
    1. Schema Compliance   必要欄位齊備且型別正確的比例
    2. Groundedness        每個填入值皆可在原文找到依據的比例（防幻覺）
    3. Key-Info Recall     應抓出的關鍵詞被實際抓出的比例（防漏報）
    4. Latency P50 / P95   端到端延遲
"""
import argparse
import math
import hashlib
import json
import re
import statistics
from pathlib import Path

# ---- 上線門檻（與企業治理檢核表一致）----
THRESHOLDS = {
    "schema_compliance": 99.5,
    "groundedness": 98.0,
    "key_info_recall": 95.0,
    "latency_p95_ms": 8000,
}


CN_NUM = {"一": 1, "二": 2, "兩": 2, "三": 3, "四": 4, "五": 5,
          "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}


def norm(text) -> str:
    """正規化：去空白與千分位逗號、全形轉半形數字、統一小寫，用於寬鬆比對。"""
    s = str(text)
    s = s.translate(str.maketrans("０１２３４５６７８９", "0123456789"))
    s = s.replace(",", "").replace("，", "")
    return re.sub(r"\s+", "", s).lower()


def digits_of(text) -> str | None:
    """取出字串中的第一段數字（用於「28人」「8500元」這類帶單位的中文寫法）。"""
    m = re.search(r"\d+", norm(text))
    return m.group() if m else None


def bigram_overlap(value: str, source_norm: str) -> float:
    """字元 bigram 覆蓋率 — 用於容忍「改寫型」欄位（摘要、風險描述）。"""
    v = norm(value)
    if len(v) < 6:
        return 0.0
    grams = {v[i:i + 2] for i in range(len(v) - 1)}
    hit = sum(1 for g in grams if g in source_norm)
    return hit / len(grams) if grams else 0.0


def grounded_in(value, source_norm: str) -> bool:
    """值是否可在原文找到依據。

    1. 完整值子字串命中（純數字需符合邊界）（抽取型欄位，如合約條文、金額、日期）
    2. 純數字欄位額外接受中文數字（3 ↔ 三）
    3. 長字串放寬為 bigram 覆蓋率 ≥ 0.6（改寫型欄位，如風險描述）
       注意：這是刻意寬鬆的啟發式，換來召回；精確的忠實度仍需 LLM-as-judge。
    """
    v = norm(value)
    if v and (numeric_hit(v, source_norm) if re.fullmatch(r"[+-]?\d+(?:\.\d+)?", v) else v in source_norm):
        return True
    if type(value) is int or (isinstance(value, str) and value.strip().isdigit()):
        n = int(value)
        for cn, num in CN_NUM.items():
            if num == n and cn in source_norm:
                return True
        return False
    return bigram_overlap(value, source_norm) >= 0.6


def mention_hit(mention, blob: str) -> bool:
    """關鍵詞是否被抓到。

    1. 完整子字串命中（最嚴格）
    2. 純「數字＋單位」型（28人、8500、3年）：以數字為準
    3. 中文數字型（第三次）：轉阿拉伯數字後比對
    """
    m = norm(mention)
    if m and (numeric_hit(m, blob) if re.fullmatch(r"[+-]?\d+(?:\.\d+)?", m) else m in blob):
        return True
    if re.fullmatch(r"\d+(?:\.\d+)?[^\d]{0,3}", m):
        d = re.match(r"\d+(?:\.\d+)?", m).group()
        return numeric_hit(d, blob)
    if not re.search(r"\d", m):
        for cn, num in CN_NUM.items():
            if cn in m and numeric_hit(str(num), blob):
                return True
    return False


def numeric_hit(value: str, source: str) -> bool:
    return re.search(r"(?<![\d.])" + re.escape(value) + r"(?![\d.])", source) is not None


def validate(cases, preds):
    if not cases:
        raise ValueError("cases must not be empty")
    for label, rows in (("cases", cases), ("predictions", preds)):
        seen = set()
        for row in rows:
            if not isinstance(row, dict) or not isinstance(row.get("id"), str) or not row["id"].strip():
                raise ValueError(f"{label}: each row needs a nonempty string id")
            if row["id"] in seen:
                raise ValueError(f"{label}: duplicate id {row['id']}")
            seen.add(row["id"])
    for case in cases:
        required = case.get("required_fields")
        if not isinstance(case.get("source"), str) or not case["source"].strip():
            raise ValueError("case source must be nonempty text")
        if not isinstance(required, list) or not required or any(not isinstance(k, str) or not k for k in required) or len(set(required)) != len(required):
            raise ValueError("required_fields must be unique nonempty names")
        if not isinstance(case.get("must_mention", []), list) or any(not isinstance(v, str) or not v for v in case.get("must_mention", [])):
            raise ValueError("must_mention must contain nonempty strings")
        types = case.get("field_types", {})
        if not isinstance(types, dict) or any(k not in required or t not in ("string", "integer", "number", "boolean", "array", "object") for k, t in types.items()):
            raise ValueError("invalid field_types")
    known = {c["id"] for c in cases}
    for pred in preds:
        if pred["id"] not in known:
            raise ValueError(f"unknown prediction id {pred['id']}")
        if not isinstance(pred.get("fields"), dict):
            raise ValueError("prediction fields must be an object")
        lat = pred.get("latency_ms")
        if lat is not None and (type(lat) not in (int, float) or not math.isfinite(lat) or lat < 0):
            raise ValueError("latency_ms must be finite and nonnegative")
        json.dumps(pred, allow_nan=False)


def type_ok(value, expected):
    return {"string": isinstance(value, str), "integer": type(value) is int,
            "number": type(value) in (int, float), "boolean": type(value) is bool,
            "array": isinstance(value, list), "object": isinstance(value, dict)}[expected]


def grounded_value(value, source):
    if isinstance(value, list):
        return bool(value) and all(grounded_value(v, source) for v in value)
    if isinstance(value, dict):
        return bool(value) and all(grounded_value(v, source) for v in value.values())
    return is_filled(value) and grounded_in(value, source)


def values_only(value):
    if isinstance(value, dict):
        return " ".join(values_only(v) for v in value.values())
    if isinstance(value, list):
        return " ".join(values_only(v) for v in value)
    return norm(value) if value is not None else ""


def gate(res):
    checks = {"coverage": res["n_evaluated"] == res["n_cases"],
              "latency_coverage": res["n_latencies"] == res["n_cases"]}
    for key, limit in THRESHOLDS.items():
        value = res["latency_p95"] if key == "latency_p95_ms" else res[key]
        checks[key] = value is not None and (value <= limit if key == "latency_p95_ms" else value >= limit)
    return checks


def load_jsonl(path: Path) -> list[dict]:
    rows = []
    with path.open(encoding="utf-8") as f:
        for lineno, line in enumerate(f, 1):
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError as e:
                raise SystemExit(f"{path}:{lineno} JSON 解析失敗 — {e}")
    return rows


def is_filled(v) -> bool:
    if v is None:
        return False
    if isinstance(v, str):
        return v.strip() not in ("", "MISSING_NEEDS_CONFIRMATION", "N/A", "null")
    if isinstance(v, (list, dict)):
        return len(v) > 0
    return True


def evaluate(cases: list[dict], preds: list[dict]) -> dict:
    validate(cases, preds)
    pred_by_id = {p["id"]: p for p in preds}
    per_case, latencies = [], []

    total_fields = filled_fields = grounded_fields = 0
    total_mentions = hit_mentions = 0
    missing_case_ids = []

    for case in cases:
        cid = case["id"]
        pred = pred_by_id.get(cid)
        if pred is None:
            missing_case_ids.append(cid)
            total_fields += len(case["required_fields"])
            total_mentions += len(case.get("must_mention", []))
            continue

        fields = pred.get("fields", {}) or {}
        required = case.get("required_fields", [])
        source_norm = norm(case.get("source", ""))

        # Required nonempty fields, plus optional declared types.
        filled = [k for k in required if is_filled(fields.get(k))]
        schema_ok = len(filled) == len(required) and all(type_ok(fields[k], t) for k, t in case.get("field_types", {}).items())

        # --- Groundedness：值是否在原文中找得到 ---
        grounded, ungrounded_keys = 0, []
        for k in filled:
            hit = grounded_value(fields[k], source_norm)
            if hit:
                grounded += 1
            else:
                ungrounded_keys.append(k)

        # --- Key-Info Recall ---
        pred_blob = values_only(fields)
        mentions = case.get("must_mention", [])
        hit = [m for m in mentions if mention_hit(m, pred_blob)]

        # --- Latency ---
        lat = pred.get("latency_ms")
        if isinstance(lat, (int, float)):
            latencies.append(lat)

        total_fields += len(required)
        filled_fields += len(filled)
        grounded_fields += grounded
        total_mentions += len(mentions)
        hit_mentions += len(hit)

        per_case.append({
            "id": cid,
            "schema_ok": schema_ok,
            "fields_ok": f"{len(filled)}/{len(required)}",
            "grounded": f"{grounded}/{len(filled)}" if filled else "0/0",
            "recall": f"{len(hit)}/{len(mentions)}" if mentions else "-",
            "ungrounded": ungrounded_keys,
            "missing_mentions": [m for m in mentions if m not in hit],
            "latency_ms": lat,
        })

    pct = lambda a, b: 100.0 * a / b if b else 0.0

    return {
        "n_cases": len(cases),
        "n_evaluated": len(per_case),
        "missing_case_ids": missing_case_ids,
        "schema_compliance": pct(sum(c["schema_ok"] for c in per_case), len(cases)),
        "n_latencies": len(latencies),
        "field_fill_rate": pct(filled_fields, total_fields),
        "groundedness": pct(grounded_fields, filled_fields),
        "key_info_recall": pct(hit_mentions, total_mentions),
        "latency_p50": statistics.median(latencies) if latencies else None,
        "latency_p95": sorted(latencies)[math.ceil(len(latencies) * 0.95) - 1] if latencies else None,
        "per_case": per_case,
    }


def render(res: dict, cases_path: str, preds_path: str) -> str:
    def verdict(val, key):
        if val is None:
            return "—"
        ok = val <= THRESHOLDS[key] if key == "latency_p95_ms" else val >= THRESHOLDS[key]
        return "✅ PASS" if ok else "❌ FAIL"

    checks = [
        ("Schema Compliance", res["schema_compliance"], "schema_compliance", "≥"),
        ("Groundedness", res["groundedness"], "groundedness", "≥"),
        ("Key-Info Recall", res["key_info_recall"], "key_info_recall", "≥"),
        ("Latency P95 (ms)", res["latency_p95"], "latency_p95_ms", "≤"),
    ]
    all_pass = all(gate(res).values())

    L = []
    L.append("# 離線評測報告（Offline Eval Report）\n")
    L.append(f"- 案例檔：`{cases_path}`")
    L.append(f"- 預測檔：`{preds_path}`")
    L.append(f"- 案例數：**{res['n_cases']}**（已評測 {res['n_evaluated']}）")
    if res["missing_case_ids"]:
        L.append(f"- ⚠️ 缺少預測的案例：`{', '.join(res['missing_case_ids'])}`")
    L.append(f"\n## 總判定：{'✅ 全數通過' if all_pass else '❌ 未達上線門檻'}\n")

    L.append(f"- 延遲資料：{res['n_latencies']}/{res['n_cases']}；缺測一律不通過。\n")
    L.append("| 指標 | 實測 | 門檻 | 判定 |")
    L.append("| :--- | ---: | ---: | :--- |")
    for name, val, key, op in checks:
        shown = "—" if val is None else round(val, 2)
        L.append(f"| {name} | {shown} | {op} {THRESHOLDS[key]} | {verdict(val, key)} |")
    L.append(f"| 欄位填充率（參考） | {res['field_fill_rate']}% | — | — |")

    failed_checks = [key for key, ok in gate(res).items() if not ok]
    L.append("\n- 未通過檢查：" + (", ".join(failed_checks) or "無") + "\n")
    L.append("\n## 逐案明細\n")
    L.append("| 案例 | Schema | 欄位 | Grounded | Recall | 延遲 ms | 未佐證欄位 | 漏抓關鍵詞 |")
    L.append("| :--- | :---: | :---: | :---: | :---: | ---: | :--- | :--- |")
    for c in res["per_case"]:
        L.append(
            f"| {c['id']} | {'✅' if c['schema_ok'] else '❌'} | {c['fields_ok']} | "
            f"{c['grounded']} | {c['recall']} | {c['latency_ms'] if c['latency_ms'] is not None else '—'} | "
            f"{', '.join(c['ungrounded']) or '—'} | {', '.join(c['missing_mentions']) or '—'} |"
        )

    fails = [c for c in res["per_case"] if not c["schema_ok"] or c["ungrounded"] or c["missing_mentions"]]
    L.append(f"\n## 待修正清單（{len(fails)} 筆）\n")
    if fails:
        for c in fails:
            reason = []
            if not c["schema_ok"]:
                reason.append(f"缺欄位/空值/型別不符（{c['fields_ok']}）")
            if c["ungrounded"]:
                reason.append(f"未在原文找到依據：{', '.join(c['ungrounded'])}")
            if c["missing_mentions"]:
                reason.append(f"漏抓：{', '.join(c['missing_mentions'])}")
            L.append(f"- **{c['id']}** — {'；'.join(reason)}")
    else:
        L.append("- 無。")

    L.append("\n---\n")
    L.append("> 本報告由 `eval_runner.py` 計算產生，未經人工調整。")
    return "\n".join(L) + "\n"


def main():
    ap = argparse.ArgumentParser(description="零依賴 LLM 結構化輸出評測器")
    ap.add_argument("--cases", required=True)
    ap.add_argument("--preds", required=True)
    ap.add_argument("--out", default="reports/report.md")
    ap.add_argument("--json-out", help="Machine-readable metrics and provenance")
    ap.add_argument("--prompt-version", default="unspecified")
    ap.add_argument("--model", default="unspecified")
    ap.add_argument("--fail-under", action="store_true", help="Exit 1 when any gate fails")
    args = ap.parse_args()

    cases = load_jsonl(Path(args.cases))
    preds = load_jsonl(Path(args.preds))
    try:
        res = evaluate(cases, preds)
    except (ValueError, TypeError, KeyError) as error:
        ap.error(str(error))
    report = render(res, args.cases, args.preds)
    report += f"\n- Prompt version: {args.prompt_version}\n- Model label: {args.model}\n"

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(report, encoding="utf-8")
    if args.json_out:
        result = {"format_version": 1, "prompt_version": args.prompt_version,
                  "model": args.model, "checks": gate(res), "passed": all(gate(res).values()),
                  "metrics": res, "inputs": {name: {"path": str(path), "sha256": hashlib.sha256(Path(path).read_bytes()).hexdigest()}
                  for name, path in (("cases", args.cases), ("predictions", args.preds))}}
        target = Path(args.json_out)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    print(report)
    print(f"[written] {out}")
    if args.fail_under and not all(gate(res).values()):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
