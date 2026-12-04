![Cheng-Hsiang Yu — AI Product & Technical Delivery](assets/portfolio-banner.svg)

# 余政襄 Cheng-Hsiang Yu

**AI Product Manager · Technical PM · 6–7 年工程與專案交付經驗**

將複雜的醫療與企業流程，轉化為可落地的 AI 產品。結合韌體工程、跨部門交付與 AI 上線治理，從需求釐清走到實際使用。

**[個人作品集](https://deyrk-0306.github.io/ai-pm-portfolio/)** · **[互動 Demo](https://deyrk-0306.github.io/ai-pm-portfolio/prompt-version-diff-tracker/)** · **[英文履歷](assets/cheng-hsiang-yu-resume-en.pdf)** · **[Email](mailto:a510286@gmail.com)**

## New project: Healthcare AI Governance Hub

[治理工具與專案說明](ai-governance-toolkit/README.md) · [Live Demo](https://deyrk-0306.github.io/ai-pm-portfolio/ai-governance-toolkit/)

以公開資料獨立設計的 Governance-as-Code 示範：風險規劃、九項透明性準備、治理燈號模擬與檢核表匯出。非任何機構內部政策，也不提供法遵認證。程式與公開來源對照可於子專案說明中檢閱。

## Selected work

| 作品 | 我的工作與公開內容 |
| --- | --- |
| [Voice-to-Form](case-studies/voice-to-form-agent.md) | 地端語音表單工作站：產品規劃、架構取捨、人機協作與跨部門交付 |
| [Clinical Coding RAG](case-studies/clinical-coding-rag.md) | 臨床編碼輔助：專業知識檢索、提示詞迭代與評估邊界 |
| [Prompt Diff Tracker](prompt-version-diff-tracker/) | 瀏覽器雙欄比對、評估指標紀錄與 JSON 匯入匯出 |
| [Enterprise AI PM Playbook](enterprise-ai-pm-playbook/README.md) | 需求篩選、HITL、品質評估與上線治理框架 |
| [AI Enablement Workshop](enablement/ai-workshop-curriculum.md) | 企業 AI 教育訓練課程與可複用 Prompt 模板 |

## Background

- **6–7 年工程與專案交付經驗**：從顯示器韌體、NPI 與量產交付，延伸至醫療 AI 應用規劃。
- **5 項院內 GenAI 專案經驗**：需求釐清、架構與模型評估、跨部門協調及治理。
- **Python / VBA 測試自動化**：在韌體驗證場景，減少約 80% 人工測試工作量。
- **M.S., Computer Science & Information Engineering**：國立嘉義大學。

## How I work

Understand the workflow. Make trade-offs explicit. Keep people in the loop. Evaluate before release.

[完整方法論與能力矩陣](docs/portfolio-guide.md) · [GitHub Profile 素材](github-profile/README.md)

## Local preview

This portfolio is a buildless static site compatible with GitHub Pages. No API keys or package installation are required.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/`. After editing case-study Markdown files, run `python scripts/build-documents.py` to refresh the document reader bundle.

Public cases are abstracted; interface illustrations use synthetic content. The Prompt Diff Tracker records evaluation metrics and does not execute model evaluation.

## License and reuse boundaries

MIT covers original software and original generic documentation. Personal portraits, resumes, professional records, third-party text and trademarks are not granted for reuse by this license. The governance subproject uses independent descriptions and public reference links; no institutional source attachments or conversation exports are included.
