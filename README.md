![Cheng-Hsiang Yu — AI Product & Technical Delivery](assets/portfolio-banner.svg)

# 余政襄 Cheng-Hsiang Yu

**應徵 AI 產品經理、AI 專案經理 · 韌體與專案管理 5 年 8 個月＋醫療 AI 1 年**

從韌體交付到醫療 AI，把模糊需求轉成規格、模型決策與可用產品。主導開發與驗證，也把使用者回饋帶回每一次改版。

**[作品集首頁](https://deyrk-0306.github.io/ai-pm-portfolio/)** · **[中文履歷](assets/cheng-hsiang-yu-resume-zh.pdf)** · **[英文履歷](assets/cheng-hsiang-yu-resume-en.pdf)** · **[Email](mailto:a510286@gmail.com)**

> 最近更新：2026-12 ｜ 可到職：錄取後隨時（現職約聘至 2026-12 底）

**What I do** — Turn ambiguous clinical and enterprise workflows into shipped AI products: requirements → specs → model trade-offs → on-prem deployment → governance. I can build the prototype myself; the value I add is deciding what *not* to build, and in which order.

**Proof** — 1-month on-prem SDM voice workstation (RTF 0.064, 19 structured fields, field-placement errors 10 → 0 on the same tuning set); a SHA-256 frozen 450-record blind run with triage queues instead of full automation; contributed to the AI Center's SOP and spec-review process. Figures are owner-reported, with per-case limits listed below.

**Looking for** — AI Product Manager and AI Project Manager roles. Chinese detail below; [English résumé](assets/cheng-hsiang-yu-resume-en.pdf).

## 精選交付：結果、決策與驗證

以下數據來自作者提供的專案彙總或使用者回饋；公開 repo 不包含原始病歷、音訊或院內跑測環境，不能在此重跑正式實驗。各項結果的資料範圍與限制附在同一列。

### 01｜SDM Voice-to-Form：讓個管師從手動整理，轉為確認 AI 草稿

**我的角色**：技術負責人。與品管同事搭檔，品管安排人員、會議並對接臨床端，需求會議由我們共同執行；我親自訪談 10 位個管師，負責技術規格、架構、軟體開發、模型評估與地端建置。使用端提供素材並驗收內容與操作體驗。

| 改善面向 | 結果 | 來源與範圍 |
| --- | --- | --- |
| 欄位錯置 | **10 次 → 0 次** | **專案測試彙總**：同批 10 科室調校範例，模型與管線共同調整；不是未見資料準確率 |
| 每案整理時間 | **40–60 分鐘 → 5 分鐘內** | **使用者回饋**：訪談 10 位個管師，依個案長度而異；非前後配對計時 |
| 串流處理效能 | **RTF 0.064** | **專案測試彙總**：RTF 不是生成延遲，也不是端到端省時；量測細節見案例 |
| 工作流交付 | **病人歸檔條碼已完成** | **進度回報**：HIS API 串接待聯測，不列為已交付成果 |

**關鍵決策**：單輪生成無法穩定放對欄位，因此比較模型並改為結構化抽取、原文取證校正與第二輪缺漏檢查。個管師反映文字編輯與列印預覽分離，促成可直接編輯並同步匯出的表單流程。

**測試方法**：10 個重點科室範例；各比較條件預熱 1 次、正式 3 次，效能以中位數彙整。欄位錯置的 10 次與 0 次是既有彙總，不自行擴寫成 30 次或 300 次測試，也不把模型與管線共同改善歸因於單一模型。

[成果、測試條件與取捨](case-studies/voice-to-form-agent.md) · [完整技術架構](docs/ARCHITECTURE_AND_CASE_STUDY.md) · [互動路由模擬](https://deyrk-0306.github.io/ai-pm-portfolio/sdm-system/)

### 02｜高合規多表病歷 LLM 稽核：答案對，還要能交付

**產品重點**：將專家判讀邏輯轉成提示詞與分流規則，追蹤分類結果以外的欄位可解析性、證據溯源及缺資料處理。

| 改善面向 | 結果 | 來源與範圍 |
| --- | --- | --- |
| 下游欄位空值 | **10/15 → 0/15** | **專案測試彙總**：同一 Dev_Val，V1 → V2；從下游交付問題反推格式規則 |
| 病理單號溯源 | **0/15 → 14/15（93.3%）** | **專案測試彙總**：Dev_Val，V1 → V5；不是 Blind-450 的溯源成績 |
| 凍結版盲測執行 | **450/450 完跑** | **專案執行彙總**：執行完成率，不是判讀準確率 |
| 最終盲測品質 | **專家覆核進行中** | **待驗證**：尚不提供 Blind-450 的 Accuracy、F1、Precision、Recall 或 κ |

**關鍵決策**：不以單一 Accuracy 當作交付標準；加入證據欄位與陽性／陰性／Uncertain 分流，讓專家優先覆核高風險紀錄。

**開發集組成**：35 筆調校＋15 筆驗證。V5 在 Dev-50 合計 50/50（κ=1.000），包含參與調校的資料；小樣本與版本回測限制詳列於案例。優先隊列 75/450、減少約 83.3% 指的是第一輪隊列筆數估算，不是實測工時節省。

[五代版本比較、失敗案例與評測邊界](case-studies/high-compliance-audit-agent.md)

### 03｜AI 護理交班：協助護理部規劃 AI 治理與驗證方法

**我的角色**：協助護理部規劃符合 AI 治理規範方向的驗證與監測方案，整理透明性、人工覆核、持續管理及論文依據，並轉成評分尺規、評閱流程與主管／護理端溝通材料；不涉及原系統修改、模型調整或功能開發。治理符合性仍待相關單位確認。

**透明性對齊**：參照衛福部公開的九大 AI 透明性資訊，整理方法、文獻與待補證據的對照；呈現規劃工作，不宣稱九項均已驗證或取得認證。[官方公開資料](https://www.mohw.gov.tw/dl-95685-93088d94-4aa3-48f4-9dce-00ea2f2efaed.html#page=18)

| 設計面向 | 規劃內容 | 目前狀態 |
| --- | --- | --- |
| 專家評閱 | 10 份暖身＋100 份正式評閱，3 位護理長分工、每份由 2 人獨立評閱 | **方案設計**，不是完成評閱的結果 |
| 一致的評分語言 | 完整性／正確性／精簡度，三維度 1–3 分 | **尺規與回饋規劃**，評分結果待取得 |
| AI 輔助稽核 | 規則＋異質模型影子評估，另規劃 20–30 份合成壓力案例 | **待執行驗證**，尚不報攔截率或準確率 |
| 持續品質管理 | 回溯品質驗證 → 成效評估 → 常態監測 | **規劃與對齊中**，不宣稱已達成省時或完成部署 |

**關鍵取捨**：AI 稽核先與護理長獨立評閱對照，不直接替生成 AI 背書；將原始資料不足與 AI 錯誤分開追蹤。每份由 2 人而非 3 人評閱，初始評閱指派數可由 300 次降至 200 次（設計推算）；這不是實測省下 1/3 工時，分歧裁決與暖身仍需另計。

[驗證設計、責任範圍與下一步](case-studies/nursing-handoff-evaluation.md)

## 支撐交付的工具與方法

| 作品 | 用途與入口 |
| --- | --- |
| [Algorithm Decision Canvas](tools/algorithm-decision-canvas/index.html) | 把「先質疑、再刪除、簡化、加速、最後自動化」做成順序鎖定的互動畫布：前四步沒完成，第 5 步不會解鎖，可匯出 Markdown 決策報告；[Live Demo](https://deyrk-0306.github.io/ai-pm-portfolio/tools/algorithm-decision-canvas/)，內建範例為通用化改寫 |
| [Prompt Diff Tracker](prompt-version-diff-tracker/) | 雙欄 Prompt 比對、指標紀錄與 JSON 匯入匯出；[互動工具](https://deyrk-0306.github.io/ai-pm-portfolio/prompt-version-diff-tracker/)不執行模型評測 |
| [StockMonitor](stockmonitor/README.md) | 本機持股研究 Agent：自己選工具查資料、結論必附來源、修改只能是草稿；50/51 真模型評測通過；[設計與驗收](https://deyrk-0306.github.io/ai-pm-portfolio/stockmonitor/)、[程式碼](https://github.com/Deyrk-0306/StockMonitor) |
| [大屯火山撤離查詢](https://deyrk-0306.github.io/archery-pose/volcano/) | 選臺北市的里和燈號，看要撤離還是留在家；答案只照市府公開名單，火山灰是簡化模擬，公開版沒有 AI 助手；民間試用版，不是市府網站 |
| [射箭姿勢教練（原型）](https://deyrk-0306.github.io/archery-pose/) | 用手機錄下整個射箭動作，射完切出每一箭，跟自己的基準箭比對，也能即時語音提醒；單支手機的 2D 估算，只跟自己比，不能取代教練 |
| [Healthcare AI Governance Hub](ai-governance-toolkit/README.md) | 以公開資料獨立設計的治理準備工具；[Live Demo](https://deyrk-0306.github.io/ai-pm-portfolio/ai-governance-toolkit/)，非機構政策或合規認證 |
| [Clinical Coding RAG](case-studies/clinical-coding-rag.md) | 專業知識檢索、提示詞迭代與人工確認流程 |
| [Enterprise AI PM Playbook](enterprise-ai-pm-playbook/README.md) | 需求篩選、HITL、品質評估與上線治理框架 |
| [AI Enablement Workshop](enablement/ai-workshop-curriculum.md) | 教育訓練課程與可複用 Prompt 模板 |

## Background

- **韌體與專案管理 5 年 8 個月＋醫療 AI 1 年**：從顯示器韌體、NPI 與量產交付，延伸至醫療 AI 應用規劃。
- **院內 GenAI：自建 2 套（技術負責人，與品管同事搭檔）、治理既有 3 套**：需求釐清、架構與模型評估、跨部門協調及治理。
- **Python / VBA 測試自動化**：在韌體驗證場景，把重複的人工測試改成工具自動跑，顯著降低人工測試時間。
- **M.S., Computer Science & Information Engineering**：國立嘉義大學。

## How I work

Understand the workflow. Make trade-offs explicit. Keep people in the loop. Evaluate before release.

順序上，我習慣先質疑需求、刪除冗餘流程，最後才談自動化：[減法優先的自動化順序](./enterprise-ai-pm-playbook/04-the-algorithm-five-steps.md)

[完整方法論與能力矩陣](docs/portfolio-guide.md) · [GitHub Profile](https://github.com/Deyrk-0306)

## English Summary

A third case covers support for the nursing department in planning AI governance, literature-informed validation and monitoring for an existing handoff system; governance conformance remains subject to responsible-unit review. I help organize research evidence, evaluation protocols, a shared rubric and communication materials. This work does not include system changes or feature development. Proposed sample sizes and review-assignment reduction are planning quantities, not completed validation or measured savings.

I turn ambiguous workflow needs into specifications, model decisions and working AI products. In the SDM project, field-placement errors fell from 10 to 0 on the same 10 departmental tuning examples after model and pipeline changes. Interviews with 10 case managers put the old workflow at 40–60 minutes per case; their feedback after rollout puts it under 5 minutes. These are user reports, not paired stopwatch timings. HIS integration remains pending joint testing.

A separate clinical audit case improved downstream null fields from 10/15 to 0/15 and pathology-ID traceability from 0/15 to 14/15 on Dev_Val. The frozen 450-record blind run completed, but final expert review is still pending; blind classification accuracy is not reported. All figures are owner-reported aggregates, not results reproduced by this public repository.

## Local preview

This is a buildless static site. No API keys or package installation are required.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/`. After editing Markdown, run `python scripts/build-documents.py` to refresh the document viewer. Interactive illustrations use synthetic content and do not execute clinical inference.

## License and public-data boundary

MIT covers original software and original generic documentation. Personal portraits, resumes, professional records, third-party text and trademarks are not granted for reuse by this license. Employer names appear only as public professional history (Cathay General Hospital, TPV Group); no clinical source records, internal document IDs, private dictionaries or credentials are included. The named portfolio owner, portrait, contact details and personal resume are intentional public professional information. Existing Git history is not rewritten; sanitizing current files does not remove prior public versions.
