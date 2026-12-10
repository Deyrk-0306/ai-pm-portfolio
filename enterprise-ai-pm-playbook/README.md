# Enterprise AI PM Playbook

> **從「個案救火」走向「可複用、可驗證、可治理」的企業級 AI 落地方法論。**

本知識庫彙整高合規企業場域（如醫療健康、企業內部知識庫）導入 LLM 與 AI Agent 時的核心作業規範，旨在解決三大常見失敗原因：
1. **需求失焦**：未評估資料整備度與 ROI 就盲目導入 LLM，導致高成本低成效。
2. **品質黑盒**：缺乏離線黃金測試集（Golden Dataset）與人機協作斷點（HITL），上線後幻覺失控。
3. **重工與合規風險**：各部門各自開發獨立工具，缺乏統一的資安去識別化、成本控管與責任邊界規範。

---

## 端到端 AI 產品治理閉環

```mermaid
flowchart TD
    S1["Step 1：痛點盤點與需求篩選<br/>01-ai-use-case-triage-matrix.md"] --> D1{"是否適合 AI Agent？"}
    D1 -->|確定性規則即可| R1["改採傳統 RPA / 規則引擎 / 腳本"]
    D1 -->|資料混亂或低 ROI| R2["先不做（Backlog / 資料治理先行）"]
    D1 -->|高價值＋資料整備| S2["Step 2：快速原型驗證（MVP）<br/>陪跑業務單位確認真實工作流"]
    S2 --> S3["Step 3：人機協作與品質把關<br/>02-hitl-and-eval-framework.md"]
    S3 --> S4["Step 4：個案抽象化為共用模組<br/>Platform 底座 + Config 場景配置"]
    S4 --> S5["Step 5：上線前資安與治理審查<br/>03-enterprise-ai-governance-checklist.md"]
    S5 --> S6["正式上線與線上指標監控<br/>Acceptance Rate / Edit Distance / SLA"]
    S6 -.->|邊界案例回流黃金測試集| S3
```

---

## 文件導覽

| 文件 | 核心主題 | 適用時機 |
| :--- | :--- | :--- |
| [01-ai-use-case-triage-matrix.md](./01-ai-use-case-triage-matrix.md) | **需求評估與優先級排序框架** | 跨部門盤點痛點、決定「哪些值得做 Agent、哪些用傳統自動化、哪些先不做」 |
| [02-hitl-and-eval-framework.md](./02-hitl-and-eval-framework.md) | **人機協作（HITL）與品質評估（Eval）規範** | 設計 AI 與人類分工斷點、建立 50/450 黃金測試集、定義線上成效指標 |
| [03-enterprise-ai-governance-checklist.md](./03-enterprise-ai-governance-checklist.md) | **企業 AI 上線前資安與治理檢核表** | 評估 PII 去識別化、雲端 vs. 地端算力選型、Token 預算控管與誤判責任歸屬 |
| [04-the-algorithm-five-steps.md](./04-the-algorithm-five-steps.md) | **減法優先的自動化順序（質疑 → 刪除 → 簡化 → 加速 → 自動化）** | 業務單位直接要求「全自動 AI」、或團隊想跳過需求盤點直接開發時 |

---

## 平台化抽象原則：避免各部門重複造輪子

當多個業務單位提出看似不同的需求時，AI PM 的核心價值在於抽離出**「通用底座（Platform）」**與**「場景配置（Config）」**：

| 部門需求（個案） | 抽離後的通用底座（Reusable Pipeline） | 僅需替換的場景配置（Config） |
| :--- | :--- | :--- |
| 法務部：合約風險條款審查 | 文件解析 → 條款切塊 → RAG 檢索 → 結構化風險標註 + 引用來源 | 檢核規則表（Rubric）、法規知識庫、輸出欄位 Schema |
| 合規部：內規與外部法規差異比對 | 同上（共用管線） | 內規文件庫、嚴重度分級標準、覆核簽核名單 |
| 營運部：跨單位訪談紀錄轉結構化表單 | 語音/文本輸入 → 關鍵資訊萃取 → 欄位映射 + 信心分數 → 人工一鍵確認 | 表單欄位定義、專有名詞辭典、預設摘要模板 |
