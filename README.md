# AI Product Manager & Solution Architect Portfolio

> **專注於將 LLM 與 AI Agent 從「概念展示（PoC）」推進到「高可靠、可治理、可規模化複製的企業級生產力」。**

🚀 **線上可互動 Demo**：[**立即體驗 Prompt Version Diff Tracker（GitHub Pages）**](https://deyrk-0306.github.io/ai-pm-portfolio/prompt-version-diff-tracker/)

本作品集彙整我在高合規企業場域推動 AI 產品化與跨部門導入的實戰方法論，以及親手開發的零依賴內部效率工具。所有案例與範例資料皆已完成**完全去識別化與抽象化處理**，聚焦於展現從需求篩選、人機協作（HITL）設計、離線/線上品質評估（Eval）到企業 AI 治理的完整落地能力。

---

## 從方法論到可執行證據

| 想看什麼 | 入口 | 能驗證什麼 |
|---|---|---|
| 如何判斷 AI 需求值得做 | [需求評估框架](enterprise-ai-pm-playbook/01-ai-use-case-triage-matrix.md) | 優先級與產品取捨 |
| 如何防止 Prompt 改版造成退步 | [Eval Runner](eval-runner/README.md) | 12 筆合成案例、通過／失敗對照、可執行品質門檻 |
| 如何追蹤指令修改 | [Prompt Diff Tracker](prompt-version-diff-tracker/README.md) | 版本差異與人工紀錄 |
| 如何設計語音管線與驗收 | [技術設計筆記](technical-notes/README.md) | 架構取捨、安全驗收與依賴盤點方法 |

快速重現評測（Python 3.10+，無第三方依賴）：

```bash
python -m unittest discover -s eval-runner/tests -v
python eval-runner/eval_runner.py --cases eval-runner/data/cases.jsonl --preds eval-runner/data/predictions_v2.jsonl --out eval-runner/reports/report_v2.md --json-out eval-runner/reports/report_v2.json --prompt-version fixture-v2 --model synthetic-fixture --fail-under
```

[失敗示例](eval-runner/reports/report_v1.md) → [修正示例](eval-runner/reports/report_v2.md)。案例與預測皆為合成資料；測試驗證評分器，不代表真實模型或正式服務已通過上線驗證。

---

## English Summary

AI application planner / technical AI PM based in Taipei, focused on taking LLM features from PoC to production inside high-compliance environments.

- **5+ years of mass-production delivery** at a display ODM: firmware for ASUS / MSI / AOC monitor control units, 3–4 concurrent programs per quarter, customer-facing schedule and spec commitments.
- **AI planner at a hospital AI centre** (since late 2025): five enterprise GenAI projects from proposal to on-prem production, including a real-time speech-to-structured-form system built in one month and passed security review.
- **Focus areas**: LLM model selection and offline evaluation (VRAM, latency, accuracy on mixed Mandarin/Taiwanese, hallucination rate), human-in-the-loop design, air-gapped deployment, and AI governance SOPs.
- **What is in this repo**: a use-case triage matrix, a HITL / eval framework, a pre-launch governance checklist, and a zero-dependency prompt diff tracker (live demo linked above).

All examples are generic and de-identified; no employer-confidential data, internal system details, or personal data are included.

---

## 端到端 AI 產品落地閉環（End-to-End Delivery Loop）

```mermaid
flowchart LR
    A["1. 痛點盤點與需求篩選<br/>(Triage & ROI Matrix)"] --> B["2. 快速原型驗證<br/>(MVP & Workflow Prototype)"]
    B --> C["3. 人機協作斷點設計<br/>(HITL & Citation UX)"]
    C --> D["4. 品質評估與迭代<br/>(Golden Dataset & Eval)"]
    D --> E["5. 共用模組抽象化<br/>(Platform & Reusable Pipeline)"]
    E --> F["6. 企業 AI 治理與上線<br/>(Privacy, Cost & SLA)"]
    F -.->|線上採納率 / 修改幅度回饋| D
```

---

## 核心能力矩陣（Core Competency Matrix）

| 能力維度 | 實務作法與交付產出 | 解決的企業痛點 |
| :--- | :--- | :--- |
| **AI 產品與 Agent 架構** | 任務拆解、工具呼叫邊界定義、Human-in-the-Loop (HITL) 斷點設計、延遲（Latency）與準確率權衡 | 避免過度追求全自動導致幻覺外洩，確保 AI 輸出可控、可解釋、可驗收 |
| **品質把關與數據迭代** | 建立黃金測試集（Golden Dataset）離線回歸驗證、Prompt 版本差異追蹤、線上採納率（Acceptance Rate）與修改幅度（Edit Distance）監控 | 擺脫「憑感覺調 Prompt」的黑盒困境，用量化指標驅動穩定迭代 |
| **跨部門推動與平台化** | 「業務價值 × 資料整備度 × 錯誤容忍度」優先級篩選（Say No 機制）、將個案抽象化為共用 RAG / Prompt / 結構化抽取管線 | 拒絕低 ROI 偽需求，避免各部門各自為政與重複造輪子 |
| **企業 AI 治理與合規** | 機敏資料去識別化、雲端 API 與地端推論（On-Premise GPU）混合架構選型、Token 成本控制與 AI 誤判責任邊界 SOP | 在高合規、對幻覺零容忍的環境中，兼顧創新速度與資安法遵 |

---

## 專案導覽（Repository Structure）

```text
ai-pm-portfolio/
├── README.md                                      # 作品集總覽與核心方法論架構
├── github-profile/
│   └── README.md                                  # GitHub 個人首頁簡介看板（可直接套用於同名 Profile Repo）
├── case-studies/
│   └── voice-to-form-agent.md                     # 去識別化實戰案例：高合規即時語音轉結構化表單 Agent 系統
├── enablement/
│   └── ai-workshop-curriculum.md                  # 企業 AI 教育訓練教材：Gemini/NotebookLM 90 分鐘實戰工作坊與 CREATE Prompt 模板
├── enterprise-ai-pm-playbook/                     # 企業級 AI 產品與治理方法論知識庫
│   ├── README.md                                  # Playbook 總覽與端到端閉環架構
│   ├── 01-ai-use-case-triage-matrix.md            # 需求評估矩陣：判斷哪些值得做 Agent、哪些先不做
│   ├── 02-hitl-and-eval-framework.md              # 人機協作（HITL）斷點設計與黃金測試集（Eval）規範
│   └── 03-enterprise-ai-governance-checklist.md   # 企業 AI 上線前資安、去識別化、雲地成本與責任邊界檢核表
├── eval-runner/                                   # 離線評分、回歸測試、Markdown / JSON 報告
├── technical-notes/                               # 架構、安全與依賴盤點設計
├── .github/workflows/eval.yml                      # 跨平台自動檢查
└── prompt-version-diff-tracker/                   # 零外部依賴、可部署至 GitHub Pages 的互動工具
    ├── README.md                                  # 工具設計背景與使用說明
    └── index.html                                 # 單頁式 Prompt 版本對比與 Eval 指標追蹤器
```

---

## 精選項目亮點

### 1. [實戰案例：高合規即時語音轉結構化表單 Agent 系統](./case-studies/voice-to-form-agent.md)
完整呈現「從一線痛點到平台化複用」的端到端產品決策：
- **人機協作與工程取捨**：如何透過免安裝的瀏覽器入口、強制原文時間戳引用（Citation）與缺漏欄位黃標警示，在對幻覺零容忍的高合規場域成功落地。
- **平台化複用思維**：將單一場景抽離為「通用底座＋場景 Config」，讓跨部門新需求免重工快速複製。

### 2. [Enterprise AI PM Playbook](./enterprise-ai-pm-playbook/README.md)
將高合規場域的 AI 導入經驗沉澱為可複用的企業框架：
- **需求篩選矩陣（Use-Case Triage）**：區分「適合 AI Agent」、「適合傳統 RPA / 規則引擎」與「現階段不應投入」的場景。
- **HITL 與 Eval 標準作業規範**：定義「AI 生成草稿 + 引用來源標註（Citation） + 信心分數 → 專家一鍵確認」的協作介面，並導入 `50 筆核心調優集 + 450 筆盲測集` 的離線驗證機制（醫師雙盲標註、第三方裁決）。
- **企業 AI 上線治理檢核表**：涵蓋 PII 去識別化、雲地混合部署決策樹、Token 預算控管與誤判責任歸屬。

### 3. [企業 AI 賦能工作坊教材：Gemini / NotebookLM × CREATE Prompt](./enablement/ai-workshop-curriculum.md)
將多場內部 AI 教育訓練主持與跨部門推廣經驗抽象化為可複製的企業教材：
- **90 分鐘實戰課程架構**：60 分鐘三大痛點拆解（防幻覺、指令結構、企業 CIS 合規）＋ 30 分鐘 Hands-on Lab。
- **通用 CREATE Prompt 模板庫**：涵蓋「高階管理匯報」、「技術與專案覆盤」、「對外業務行銷溝通」三大即用模板，搭配課後採納率追蹤清單。

### 4. [Prompt Version Diff Tracker](./prompt-version-diff-tracker/README.md)（[點此線上互動體驗 ↗](https://deyrk-0306.github.io/ai-pm-portfolio/prompt-version-diff-tracker/)）
為了解決團隊在調校 Prompt 時「改了規則卻不知準確率為何波動」的痛點，親手打造的零依賴單頁式應用程式（HTML / CSS / Vanilla JS）：
- **左右雙欄視覺化差異比對（Side-by-Side Diff）**：即時標記新增與刪改的指令段落。
- **量化評估紀錄板**：綁定版本號、修改動機、離線測試集準確率（%）與平均延遲（ms）。
- **開箱即用**：內建高合規文件風險條款萃取的脫敏範例資料，支援一鍵 JSON 匯入與匯出，可直接透過 GitHub Pages 線上展示。

---

## 5. [Eval Runner：將品質門檻做成可執行檢查](eval-runner/README.md)

以零第三方依賴的 Python 評分器補齊離線品質檢查：必填與型別驗證、文字依據啟發式、關鍵資訊召回、P95 與資料完整性。支援品質失敗退出碼、可追溯 JSON 與 CI 報告。詳細限制、輸入格式與重現方式見工具說明。

[技術筆記](technical-notes/README.md) 則補充語音管線、上下文校正、安全驗收及模型與依賴清冊，並與實戰案例分開標示設計建議與已驗證證據。

---

## 聲明（Disclaimer）
本儲存庫內所有流程模板、架構範例與測試資料皆為通用化與去識別化設計，不包含任何特定企業或醫療機構之機密資料、內部系統資訊或真實個人資料。
