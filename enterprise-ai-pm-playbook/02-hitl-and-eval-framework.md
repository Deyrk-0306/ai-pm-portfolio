# 02. 人機協作（HITL）與品質評估（Eval）標準作業規範

> **核心原則：在高合規場域，AI 產品的成敗不在於「能不能自動跑完」，而在於「人機斷點是否清晰」以及「品質能否被穩定測量」。**

本規範定義 AI Agent 在真實工作流中的人機分工標準（Human-in-the-Loop, HITL），以及從離線黃金測試集（Golden Dataset）到線上行為數據的完整評估閉環（Eval Pipeline）。

---

## 一、 人機協作（HITL）分級與斷點設計

依據**「錯誤成本（Cost of Error）」**與**「人工複核時間（Review Time）」**兩個維度，將所有任務劃分為三個自動化等級：

| 自動化等級 | 適用場景 | AI 負責範圍 | 人類接手斷點（HITL） | 品質控管機制 |
| :--- | :--- | :--- | :--- | :--- |
| **Level 1：全自動執行 + 抽樣稽核** | 高頻、低風險（內部資訊摘要、初步工單分類、檔案標籤化） | 自動完成處理並寫入下游系統 | 不阻斷流程；每週由專人抽樣檢視 5% 輸出 | 異常格式自動攔截（Schema Validation） |
| **Level 2：AI 生成草稿 + 專家一鍵確認（主力模式）** | 中高風險（合約風險預審、訪談紀錄轉結構化表單、跨部門交班摘要） | 轉錄/解析 → 萃取關鍵欄位 → **標註原始引用來源（Citation）與信心分數** | 專家於介面檢視高亮來源，執行「一鍵採納 / 微調 / 駁回」後才寫入正式系統 | 追蹤採納率與人工修改幅度（Edit Distance） |
| **Level 3：AI 輔助檢索 + 專家主導決策** | 極高風險（正式法務意見、金融合規核准、高風險專業處置建議） | 僅提供政策條文檢索、歷史類似案例比對與待確認清單（Checklist） | 由人類專家獨立撰寫並簽署最終結論，AI 嚴禁代為做最終決策 | 嚴格限制僅基於檢索內容回答（Strict Grounding） |

### Level 2 標準協作流程圖（以即時語音/文件轉結構化表單為例）

```mermaid
sequenceDiagram
    actor User as 第一線專業人員
    participant UI as 前端互動介面
    participant Agent as AI Agent 管線
    participant DB as 企業正式系統

    User->>UI: 輸入原始語音 / 非結構化文件
    UI->>Agent: 觸發解析（ASR / 文件切塊 / 資訊萃取）
    Agent-->>UI: 回傳「結構化草稿 + 原文引用位置 (Citation) + 信心分數」
    Note over UI,User: HITL 強制斷點：低信心欄位自動黃標警示
    User->>UI: 檢視原文佐證，一鍵確認或微調欄位
    UI->>DB: 僅將「經人工確認」的正式資料寫入系統
    UI-->>Agent: 匿名記錄修改差異（Edit Distance）回饋至評估庫
```

---

## 二、 離線品質評估（Offline Eval）：黃金測試集 50 / 450 切分法

為避免 Prompt 調優陷入「修好 A 案例卻弄壞 B 案例（過度擬合）」的陷阱，所有上線前的 AI 能力皆須建立**黃金測試集（Golden Dataset）**並嚴格區分調優集與盲測集：

| 資料集分層 | 建議規模 | 用途與操作紀律 |
| :--- | :---: | :--- |
| **核心調優集（Dev / Tuning Set）** | **50 筆** | 由領域專家標註標準答案，涵蓋常見情境與已知痛點。用於 Prompt 迭代、Few-Shot 範例挑選與模型選型。 |
| **盲測驗證集（Hold-out Eval Set）** | **450 筆** | 嚴格鎖定、不納入 Prompt 設計參考；專門涵蓋長尾案例（Edge Cases）、模糊語意、缺漏資訊與誘導幻覺測試。每次發布新版 Prompt 或切換模型前，必須全量跑完回歸測試。 |

### 黃金標準的產生：雙盲標註與第三方裁決

黃金測試集的價值取決於標準答案可不可信，規模大不代表可信：

1. **雙盲獨立標註**：至少兩位領域專家各自標註同一批案例，過程中看不到對方的結果。
2. **第三方裁決**：標註不一致的案例交由第三位公正專家彙整判斷，形成最終標準答案，並保留分歧紀錄以供追溯。
3. **評測者與標註者分離**：負責判讀 AI 輸出的人不參與標註。AI PM 的角色是定義評測維度、驗收門檻與回歸紀律，不是替領域專家決定答案——否則就是自己出題、自己改卷，分數沒有意義。

### 核心離線評估指標（Offline Metrics）

1. **格式合規率（Schema Compliance Rate）**：輸出 JSON / 表單欄位完全符合定義且可直接被程式解析的比例（目標：`≥ 99.5%`）。
2. **答案忠實度（Faithfulness / Groundedness）**：AI 輸出的每一項陳述皆可在原始輸入或檢索文件中找到依據，無憑空捏造的比例（高合規場域目標：`≥ 98%`）。
3. **關鍵資訊召回率（Key-Info Recall）**：原始文件中所有應標註的風險條款或必要欄位被成功抓出的比例（避免漏報）。
4. **回應延遲（Latency P95）**：第 95 百分位回應時間，確保符合第一線即時互動體驗（例如即時表單草稿生成 P95 `< 8s`）。

---

## 三、 線上成效指標（Online Metrics）與數據驅動迭代

系統上線後，以真實使用者的互動行為驗證產品價值，而非僅依賴問卷滿意度：

| 指標名稱 | 定義方式 | 產品決策解讀 |
| :--- | :--- | :--- |
| **採納率（Acceptance Rate）** | 使用者直接點擊「採納」或微調後送出的次數 ÷ AI 生成總次數 | 若 `< 60%`，代表 AI 草稿品質不足或切入點不符實際工作流 |
| **人工修改幅度（Edit Distance / Modification Rate）** | 計算「AI 草稿」與「人工確認定稿」之間的字元編輯距離或欄位更動比例 | 若特定欄位修改率持續偏高，立即將該類案例抽樣加入黃金測試集進行 Prompt 迭代 |
| **端到端省時效益（Time Saved per Task）** | 導入前後完成單一任務的平均總耗時（含人工覆核時間） | 驗證真實 ROI；確保「AI 生成＋人工審核」顯著快於「純人工撰寫」 |
| **回退率（Fallback / Bypass Rate）** | 使用者放棄使用 AI 輔助、改回純手動輸入的比例 | 偵測 UX 摩擦點、系統延遲過高或信任危機的早期預警訊號 |

---

## 四、 版本變更與實驗紀錄紀律

任何 Prompt 修改、RAG 切塊策略調整或底層模型切換，皆須比照程式碼管理規範：
- 明確記錄**版本號（如 `v1.0` → `v1.1`）**與**修改動機（Hypothesis）**。
- 透過視覺化差異比對工具（如本作品集內的 [`prompt-version-diff-tracker`](../prompt-version-diff-tracker/README.md)）留存前後版本 Diff。
- 附上離線驗證集跑分對比（準確率變化、延遲變化、Token 消耗變化），確認無明顯回歸（Regression）後方可灰度發布。

## 五、 實戰落地實證與三大避坑洞見

[高合規多表病歷 LLM 稽核：50／450 評測與需求變更](../case-studies/high-compliance-audit-agent.md) 將方法落到兩層開發集與獨立盲測。該案例的 Dev-50 進一步拆為 Dev_Train 35 筆與隔離 Dev_Val 15 筆；只有前者可供錯誤分析。Blind-450 在 V5 雜湊凍結後單次執行，最終覆核尚未完成，與上文一般回歸測試範本須分開解讀。

1. **小樣本天花板**：15 筆 Dev_Val 五代分類 Accuracy 都是 100%，但下游空值率由 66.7% 降到 0%，溯源率由 0% 升到 93.3%（14/15）。格式與證據指標不可省略。
2. **一致性不是正確性**：盲測重複病患 15/15 一致，只證明可重複；必須與金標準對照雙軌進行，防止「穩定地錯」。Dev-50 的 100% 不可當作 Blind-450 準確率。
3. **凍結版本與分層覆核**：SHA-256 固定本輪提示詞，4 筆 Uncertain 與 71 筆陽性共 75 筆優先覆核，相較 450 筆，優先隊列筆數減少約 83%。這是估算工作量，不是實測省時；仍需計入陰性抽核與實際覆核耗時。

### English Summary

The clinical audit case separates 35 tuning records, 15 unseen development records and one frozen 450-record blind run. Report accuracy against gold labels separately from completion and repeat consistency. The approximately 83% reduction describes the initial priority queue, not measured review-time savings.
