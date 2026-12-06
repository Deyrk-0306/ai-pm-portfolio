# Voice-to-Form：地端即時語音與共享決策（SDM）

> **Zero-PHI 公開文件聲明**：僅公開去識別化架構及彙總結果；不含音訊、病歷、機構名稱、內部位址、憑證或私有詞庫。互動展示使用合成情境，不執行醫療推論。

[互動路由展示](../sdm-system/) · [完整架構與需求變更](../docs/ARCHITECTURE_AND_CASE_STUDY.md) · [HITL／Eval 方法](../enterprise-ai-pm-playbook/02-hitl-and-eval-framework.md)

## 問題與我的工作

多人醫病會談需要整理成標準評估表，同時維持資料處理邊界與人工確認。本人負責需求、架構、軟體從零開發、模型評估及地端建置，一個月內完成建置並通過部署機構的資安審查。

| 面向 | 設計與已提供結果 |
| --- | --- |
| 輸入 | Web Audio API、WSS、VAD、Breeze-ASR-25／26 熱切換；音訊於記憶體處理 |
| 即時效能 | 串流 RTF `0.064`，門檻 `< 0.15`；文字預覽延遲 `≤ 2 秒` |
| 結構輸出 | 19 個臨床欄位及最終共識；10–20 分鐘多人對談及 45 分鐘長文無中途截斷 |
| 推論路由 | Gemma 4 26B → Nemotron 30B → Breeze 2 8B → 規則式保底 |
| 人工確認 | 可編輯表單，確認後列印或匯出；回寫正式系統為後續介面預留 |

```mermaid
flowchart LR
    A["記憶體音訊串流"] --> B["VAD／ASR／校正"]
    B --> C["19 欄位抽取＋事實校正"]
    C --> D["人工確認表單"]
    C -.模型失效.-> E["兩級備援／規則保底"]
    E --> D
    D --> F["列印／匯出"]
```

## 需求變更：從單輪摘要改成分階段抽取

| 原需求 → 限制 → 取捨 → 驗收 | 案例 |
| --- | --- |
| 原需求 | 長對話自動產出可填入前端的結構化摘要 |
| 限制 | 原主模型多欄位 JSON 不穩；無語者分離時，關鍵事實及家屬立場容易錯置；部署不能連外 |
| 取捨 | Structured Outputs 抽取骨架，規則校正五類客觀事實，第二輪補齊缺漏與家屬立場；保留四層降級 |
| 驗收 | 欄位完整度、長文截斷、事實補齊及模型全數失效時的表單產出；格式完整不等於臨床準確率 |

## 證據邊界

效能數字為作者提供的專案結果，非本 repo 重跑成績。音訊不落盤與 PDF 匯出的暫存分開管理，見完整文件。**50／450 病歷評測屬於另一個 [多表病歷 LLM 稽核案例](high-compliance-audit-agent.md)，不是 SDM 的準確率證據。**

## English Summary

I developed an on-premises SDM speech-to-form workstation from requirements through software implementation, model evaluation and deployment. Streaming RTF was 0.064 with transcript previews within two seconds. This case covers structured extraction, evidence correction, human review and four-tier failover. Its voice and form acceptance checks are separate from the 50/450 clinical record-audit evaluation.
