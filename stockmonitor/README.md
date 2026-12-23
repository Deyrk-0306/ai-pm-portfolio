# StockMonitor

在自己電腦上執行的台股、美股監控儀表板，2026 年 6 月開始的個人專案。

[看架構圖與設計說明](https://deyrk-0306.github.io/ai-pm-portfolio/stockmonitor/)

## 分工

- 余政襄：提需求、決定功能取捨、驗收。
- Hermes Agent：撰寫程式、產出架構圖初稿。2026 年 10 月起改由 Codex 接手開發。

## 架構

1. 啟動時，Python 程式從 Yahoo Finance 抓行情，算好技術指標後存成本機 JSON。
2. 本機 API Server 提供報價、K 線、股利與 AI 對話。
3. 瀏覽器儀表板向 API Server 查詢並顯示資料。
4. AI 顧問把問題和整理好的資料交給本機 Ollama 模型，回覆一次。它不會自己規劃步驟或呼叫工具。

## 公開範圍

只公開架構與設計說明，不含程式碼、持股或帳務資料，也不提供投資建議。
