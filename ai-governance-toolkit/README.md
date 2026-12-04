# Healthcare AI Governance Hub

**將公開 AI 治理原則轉化為可操作、可分享、可追蹤的準備工作。**

![Buildless](https://img.shields.io/badge/Static-HTML%20%2F%20CSS%20%2F%20JS-176476)
![License](https://img.shields.io/badge/Original_code-MIT-176476)
![Governance](https://img.shields.io/badge/Governance-as--Code-173b4c)

[工具入口（此分支本機可用，合併部署後公開）](./index.html) · [預定公開網址](https://deyrk-0306.github.io/ai-pm-portfolio/ai-governance-toolkit/) · [公開依據](docs/regulatory-mapping.md)

## Why This Exists

治理文件需要轉化為實際的產品決策：用途是否清楚？誰能覆核？要準備哪些驗證證據？發生異常如何停用？此工具以 Governance-as-Code 將這些問題拆成明確選項、純函式規則與可攜式檢核紀錄。

兼顧傳統機器學習、生成式 AI（GenAI）、醫療器材軟體（SaMD）及混合情境的準備方向。這是原創教育參考工具，並非任何機構內部制度、主管機關認證產品或法遵核定系統。

## Core capabilities

- **示範風險矩陣**：情境影響 × 自主程度，另考量資安疑慮、敏感資料及外部傳輸。矩陣是自行設計的示範政策，不能換算為 IMDRF I–IV 級。
- **三色治理狀態模擬**：區分風險等級與綠／黃／紅燈；綠燈不取消審查要求，紅燈不會因更改監測週期而自動復用。
- **靜默驗證（Shadow Mode）**：呈現不介入實際決策的驗證概念，不把它等同免審查試用。
- **動態準備檢核表**：依 GenAI、SaMD、委外、資料與風險條件產生項目。
- **九項透明性準備**：依公開主題獨立摘要，使用者可依情境納入。英文標籤是工作譯名；勾選不代表取得認證。
- **URL State**：白名單序列化選項與有效勾選，支援分享還原。沒有自由文字、個案資料或帳號欄位。
- **三種匯出**：複製 Markdown、下載 `.md`、友善列印／另存 PDF；剪貼簿不可用時提供手動複製視窗。
- **可及性**：原生表單、鍵盤操作、可見焦點、非僅以顏色表示狀態、動態結果通知及手機排版。

```mermaid
flowchart LR
  A[用途與控制邊界] --> B[白名單 URL State]
  B --> C[示範風險引擎]
  C --> D[人工審查與狀態模擬]
  C --> E[動態準備檢核表]
  F[公開透明性主題] --> E
  E --> G[Markdown / 列印報告]
  D --> H[本地確效與持續監測]
  H --> I[變更與重新驗證]
  I --> H
  H --> J[退場與權限撤除]
```

## Public regulatory mapping

參考台灣《人工智慧基本法》、衛福部《醫療機構應用生成式人工智慧指引》、TFDA 醫材與 PCCP 指引、IMDRF SaMD 文件，以及負責任 AI 的公開透明性主題。查核日期：**2026-12-04**。

[來源及適用性對照](docs/regulatory-mapping.md) 清楚區分法律、行政指導、國際技術文件與本工具的示範產品規則。工具不判定醫材屬性、IRB 必要性、PCCP 適用性、法律上的風險等級或是否符合所有法規。監測週期由使用者設定，並非機構要求或法定頻率。

## Privacy and content boundaries

- 不含機構內部政策原文、文件編號、專屬審查流程、未公開案例或原始來源附件。
- 所有案例為合成示範，沒有真實病歷或個人資料。
- 不使用後端、分析追蹤、外部字型、CDN 或 localStorage。狀態僅在本頁與目前網址中。
- 分享連結會揭露選項及勾選紀錄；瀏覽器、主機或接收連結者仍可能記錄該網址。不要自行把敏感內容加入網址。
- MIT 適用於原創程式與通用文件；不授權第三方原文、商標、個人履歷或肖像再利用。

[完整公開邊界說明](docs/content-boundaries.md)

## Local preview

在儲存庫根目錄執行：

```sh
python -m http.server 4173 --bind 127.0.0.1
```

開啟 `http://127.0.0.1:4173/ai-governance-toolkit/`。使用原生 ES Modules，不能直接以 `file://` 開啟。使用者操作不需要 Node 或第三方套件。

```sh
node --test tests/governance.test.mjs
python scripts/audit-governance.py
python scripts/build-documents.py
python scripts/package-pages.py
python scripts/verify-static.py
```

## Structure

```text
ai-governance-toolkit/
├── index.html                 # 中文主介面、SVG 閉環、公開來源
├── style.css                  # 響應式、狀態對比、列印排版
├── model.mjs                  # 純函式規則、URL codec、Markdown 報告
├── app.mjs                    # 表單、檢核、分享、匯出互動
├── social-card.png            # 原創社群圖卡
├── README.md
├── docs/
│   ├── content-boundaries.md
│   ├── risk-and-lifecycle.md
│   └── regulatory-mapping.md
└── templates/
    ├── pilot-readiness.md
    ├── monitoring-review.md
    └── retirement-readiness.md
```

## Merge and deployment

本次工作僅在 `feat/portfolio-optimization` 分支，沒有合併或發佈到正式網站。先檢視 PR、核對匿名邊界與測試，再決定合併。合併後在 **Settings → Pages → Build and deployment → Source** 選 **GitHub Actions**，由 `deploy.yml` 發佈通過檢查的靜態產物。功能分支與 PR 工作流程只有讀取權限、不部署。
