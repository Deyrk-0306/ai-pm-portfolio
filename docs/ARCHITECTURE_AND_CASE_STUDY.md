# 地端即時語音與共享決策（SDM）：架構與需求變更

> **Zero-PHI 公開文件聲明**：僅公開去識別化設計、作者提供的彙總結果及交付規範。不含音訊、病歷、機構名稱、內部位址、憑證或私有詞庫。這表示公開文件不含個案識別資料，不表示執行中的系統不處理 PHI。

[案例總覽](../case-studies/voice-to-form-agent.md) · [互動路由展示](../sdm-system/) · [HITL／Eval 方法](../enterprise-ai-pm-playbook/02-hitl-and-eval-framework.md)

## 一頁式系統架構

**整合狀態（2026-12-08）**：病人歸檔條碼已完成；HIS API 尚待聯測。下圖的安全喚起及回寫介面描述設計與預留邊界，不表示已在正式 HIS 完成端到端整合。[最新成果與測試條件](../case-studies/voice-to-form-agent.md)

我擔任技術負責人，與品管同事搭檔：我負責需求訪談、架構、軟體開發、模型評估及地端建置；品管同事安排人員、會議並對接臨床端。團隊一個月內完成建置並通過部署機構的技術資安審查。本系統與 [50／450 多表病歷稽核](../case-studies/high-compliance-audit-agent.md) 為不同專案，評測結果不混用。

```mermaid
flowchart TD
    HIS["既有系統：一次性安全喚起"] --> Gateway["Nginx：HTTPS／WSS"]
    Browser["Web Audio API"] -->|記憶體音訊串流| Gateway
    Gateway --> VAD["Silero VAD＋CPS 自適應斷句"]
    VAD --> ASR["Breeze-ASR-25／26 熱切換"]
    ASR --> Clean["幻覺過濾 → OpenCC → 術語校正"]
    Clean --> Main["Gemma 4 26B：19 欄位結構化抽取"]
    Main --> Facts["五類事實校正＋第二輪聚焦補齊"]
    Main -.異常.-> Backup1["Nemotron 30B：備援 1"]
    Backup1 -.異常.-> Backup2["Breeze 2 8B：備援 2"]
    Backup2 -.全模型不可用.-> Fallback["deterministic_fallback：保底表單"]
    Backup1 --> Facts
    Backup2 --> Facts
    Facts --> Form["可編輯表單＋人工確認"]
    Fallback --> Form
    Form --> Export["A4 列印／Word／隔離 PDF 匯出"]
```

## 資料流與邊界

| 階段 | 設計 | 邊界 |
| --- | --- | --- |
| 音訊串流 | Web Audio API 經 WSS、TLS 1.2／1.3；換診或斷線時以 NumPy `buffer.fill(0.0)` 覆寫音訊緩衝區並釋放參照 | 音訊不持久化；緩衝區覆寫不能單獨證明函式庫複本、swap 或 core dump 已消除，部署須檢查這些項目 |
| HIS 喚起 | `POST /api/his/launch` 以 `X-API-Key` 驗證，換發純記憶體 `launch_token`，TTL 60 秒 | 不公開 Key、Token 範例或機構端點；URL 不帶病歷及身分資料 |
| Read-Once | 前端載入後清除 URL 參數，呼叫 `GET /api/his/context/{token}`，以原子性 `pop` 銷毀；重放回 `404` | 權杖仍須避免被 access log 留存；登出與過期情境須驗證 |
| 表單 | `populateSummaryForm()`／`serializeSummaryForm()` 雙向序列化；單一可編輯結構化表單 | 人工確認後列印或匯出，不宣稱已自動回寫正式病歷 |
| 輸出 | 純離線 Canvas `Code128B`、A4 隔離列印、`.docx` 與 PDF | 公開示意使用合成資料；產出文件不等同完成臨床簽核 |
| PDF 隔離 | LibreOffice Headless、`asyncio.Semaphore`、每次獨立 `UserInstallation`、`finally` 清理 | 轉檔可建立短生命週期暫存；若要求不寫實體磁碟，必須使用記憶體檔案系統，不能和「音訊不落盤」混為一談 |
| 二期預留 | `encounter_id` 與 `buildHisExportPayload()` | 回寫及 HL7 FHIR 為預留介面，並非已交付功能 |

## 語音與推論核心

| 元件 | 用途 |
| --- | --- |
| Silero VAD | 能量與神經網路過濾雜音；依即時語速 CPS 自適應靜音斷句門檻 |
| Breeze-ASR-25 (1.55B) | 準確度優先，中英夾雜與繁體中文 |
| Breeze-ASR-26 (1.55B) | 長輩台語輔助、台語轉華語；免重啟熱切換 |
| 校正管線 | 幻覺過濾 → `OpenCC s2twp` → 104 條專科術語及國台語諧音正規化 → 縮寫去重 |
| Hardened Boundaries | 將對話視為待處理資料，隔離其中的指令；不是絕對免疫 Prompt Injection 的保證 |

104 條詞庫只公開規模及處理順序，不公開原始 JSON、私有詞彙或個案範例。

### Multi-Stage Router

| 層級 | 元件 | 責任 |
| --- | --- | --- |
| 主路徑 | Google Gemma 4 26B／Ollama | Structured Outputs 抽取 19 個臨床欄位 |
| 備援 1 | NVIDIA Nemotron 30B／NVFP4／vLLM | 主路徑不可用時承接推論 |
| 備援 2 | Breeze 2 8B／Ollama | 第二層模型備援 |
| 保底 | `deterministic_fallback` | 全模型不可用時產出結構化保底表單，保留待人工確認項目 |
| 事實覆寫 | 正則取證 | 依原文明確證據校正住家車程、轉介機構、住院天數、復健頻率、共病；無證據不得猜填 |
| 第二輪補齊 | 聚焦追問 | 補漏填、語意錯置及逐位家屬立場 |

Ollama 通用服務埠 `11434`、vLLM 容器內部服務埠 `8001` 僅描述元件配置，不是公開端點。降級維持表單流程，不表示各路徑有相同正確性、完整度或延遲。

## 部署與安全

- Linux ARM64、NVIDIA GPU、CUDA／CDI，於 Air-gapped 地端環境運作。
- Docker 四容器隔離；三個 AI／應用容器在無外網 Internal Network，僅 Nginx Gateway 提供單一 HTTPS 入口。
- 全容器非 root `UID 1000`、`read_only: true`、`no-new-privileges:true`；模型及憑證 `:ro`。必要的記憶體暫存目錄單獨宣告。
- TLS 1.2／1.3、HSTS、CSP、Rate Limiting 與 Fail-Closed；不公開正式憑證及私有部署設定。

## 需求變更案例

### 1. 原需求

將 10–20 分鐘多人門診／家庭會議逐字稿，整理成結構化臨床評估摘要，填入表單，供人工確認、匯出與歸檔。

### 2. 限制與問題

原主模型 Nemotron 30B 在長對話多欄位 JSON 生成中會出現結構偏移或多餘文字。無語者分離的多人對話，也容易漏填或錯置五類事實與家屬立場；全系統不能依賴雲端 API。

### 3. 做的取捨

改用 Gemma 4 26B Structured Outputs 抽取 19 欄位骨架，Nemotron 調整為備援 1，再接 Breeze 2 8B 與規則式保底。將單輪生成拆成「結構抽取＋五類事實校正＋第二輪聚焦補齊」，以後處理與測試成本換取明確的結構、證據及故障處理邊界。

### 4. 最後如何驗收

以多人長對話及 45 分鐘長文檢查 19 欄位、最終共識、客觀事實及家屬立場完整且無截斷；模擬推論異常及全模型不可用，驗證逐級降級與保底表單產出。不把格式完整或不中斷解讀為臨床正確率 100%。

## 驗收結果與交付規範

數據為作者提供的專案結果；公開 repo 不包含內部語料及原始跑測紀錄，也不重跑正式環境。

| 指標 | 門檻 | 結果 |
| --- | --- | --- |
| 串流 RTF | `< 0.15` | `0.064`；不是端到端毫秒延遲 |
| Rolling Partial | `≤ 2 秒` | 文字預覽符合門檻 |
| 結構化輸出 | 19 欄位與最終共識完整 | 10–20 分鐘多人對談及 45 分鐘長文無中途截斷 |
| 降級 | 主模型 → 兩級備援 → 保底 | 已驗證逐級切換及全模型不可用時產出保底表單 |

### 九項自動化交付檢核

這九項是系統資安、GPU 與匯出驗收，與六項 LLM 資安測試為不同分類，不相加計算。表列驗收方式，未公開逐項原始紀錄。

| # | 檢核 | 驗收方式 |
| --- | --- | --- |
| 1 | 全斷網隔離 | 中斷外網後驗證核心流程及相依服務 |
| 2 | 單一加密入口 | HTTPS 埠、TLS 1.2／1.3、HSTS／CSP |
| 3 | 非 root | 各容器 UID 1000 |
| 4 | 唯讀 | `read_only`、模型及憑證唯讀掛載、暫存例外 |
| 5 | 健康與防護 | Health Check、Fail-Closed、Rate Limiting |
| 6 | 清理 | 換診／斷線記憶體覆寫；PDF 成功、異常及取消後 `/tmp` 零殘留 |
| 7 | GPU ASR | Breeze-ASR-25／26 推論與熱切換 |
| 8 | 主備 LLM | 各模型推論及故障降級 |
| 9 | 離線輸出 | 繁中字型嵌入及 Canvas Code128B 條碼可掃描 |

交付包含支援 `full`／`code-only` 的離線打包腳本、SHA256 校驗檔、OpenAPI、SBOM 與維運交接手冊；打包排除私鑰、`.env`、個案資料及私有詞庫。此作品集展示文件與路由模擬，不包含上述私有交付實體，也不執行真實模型或病歷回寫。

## English Summary

A team-built, on-premises SDM workstation (I was the technical lead, paired with a quality-management colleague) combines streaming ASR, 19-field structured extraction, evidence correction, targeted completion and a four-tier fallback path. Reported RTF is 0.064 with transcript previews within two seconds. The case documents routing trade-offs, long-conversation and failover validation, security boundaries and handover requirements. The public demonstration is a simulation; the separate 50/450 record-audit evaluation is not SDM accuracy evidence.
