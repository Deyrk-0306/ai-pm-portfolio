# Eval Runner：可重現的離線品質檢查

Python 3.10+ 標準庫即可執行，不呼叫模型、不連網。對應 [HITL 與 Eval 框架](../enterprise-ai-pm-playbook/02-hitl-and-eval-framework.md)。

**12 筆案例與 v1/v2 預測均為合成 fixture。** 數字由程式計算，展示檢查機制，不代表真實專案、模型效能或正式上線驗證。

## 執行

從儲存庫根目錄執行。Windows 若無法顯示符號，先設定 `$env:PYTHONIOENCODING='utf-8'`。

```bash
python -m unittest discover -s eval-runner/tests -v
python eval-runner/eval_runner.py --cases eval-runner/data/cases.jsonl --preds eval-runner/data/predictions_v2.jsonl --out eval-runner/reports/report_v2.md --json-out eval-runner/reports/report_v2.json --prompt-version fixture-v2 --fail-under
```

改用 `predictions.jsonl` 可重現失敗版本。加上 `--fail-under` 時：通過回傳 0、品質失敗回傳 1、輸入格式錯誤回傳 2。未加旗標仍輸出判定，但品質失敗不改退出碼。

## 指標與完整性

| 檢查 | 定義 | 示範門檻 |
|---|---|---|
| Schema compliance | 必填欄位非空且符合已宣告型別的案例數／全部案例數 | ≥99.5% |
| Groundedness | 通過文字依據啟發式的必填欄位數／已填必填欄位數 | ≥98% |
| Key-info recall | 預測值命中的必要關鍵詞數／全部案例必要關鍵詞數 | ≥95% |
| Latency P95 | 排序後第 `ceil(0.95 × n)` 筆延遲，nearest-rank 定義 | ≤8,000 ms |
| Coverage | 每筆案例皆有預測及有效延遲 | 100% |

缺失案例計入 Schema 與 Recall 分母，且完整性檢查必定失敗；缺失延遲不會當成通過。拒絕空案例集、重複 ID、未知 ID、非物件 fields，以及負數、布林或非有限延遲。門檻使用未四捨五入的數值。

## 資料與追溯

每行一個 JSON 物件；允許空行與 `#` 註解行。

```json
{"id":"C01","source":"alpha 3年","required_fields":["name","years"],"field_types":{"name":"string","years":"integer"},"must_mention":["alpha"]}
```

```json
{"id":"C01","fields":{"name":"alpha","years":3},"latency_ms":100}
```

`field_types` 可選，支援 string、integer、number、boolean、array、object。未宣告的欄位只檢查非空，不宣稱完整 JSON Schema 驗證。示範資料已宣告每個必填欄位型別。

Markdown 供人工檢視；`--json-out` 保存原始指標、逐案明細、判定、`--prompt-version`、`--model` 與輸入檔 SHA-256。模型與 Prompt 標籤由執行者提供，並非模型呼叫證據。

與 [Prompt Diff Tracker](../prompt-version-diff-tracker/README.md) 使用相同版本標籤，將結果與 Prompt 匯出檔一併保留。目前兩種 JSON 格式獨立，不能直接互相匯入；Recall 不等於準確率、P95 不等於平均延遲。

## 限制

- Groundedness 使用完整文字比對、數字邊界、小範圍中文數字對照及長字串 bigram 啟發式；清單與物件逐項檢查，仍無法保證語意、否定關係、單位與欄位歸屬正確。
- 只評估宣告的必填欄位；額外欄位不納入 groundedness。正式應用需完整 Schema、證據定位及人工／獨立評審。
- Recall 只比對值，仍可能誤判同義改寫或上下文不同的數字。
- 延遲為輸入資料，非本工具實測推論時間。小樣本 P95 不代表服務 SLA。
- 門檻是示範設定；正式門檻、盲測規模與抽樣方法需另行設計。

## CI

[GitHub Actions](../.github/workflows/eval.yml) 在 Windows／Linux、Python 3.10／3.13 執行回歸測試與 v2 評測，保存報告；測試另確認 v1 退出碼為 1。需在儲存庫規則中指定必要檢查，才能阻擋合併。
