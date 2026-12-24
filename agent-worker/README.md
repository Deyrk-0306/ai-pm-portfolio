# 作品集問答 Agent

首頁的「問問我的經歷」視窗。只根據 6 份公開文件回答用人主管與技術面試官的問題，每個答案附原文引句、出處與數據限制。

## 架構

```text
GitHub Pages 視窗 → Cloudflare Worker → Gemini 3.5 Flash-Lite（免費額度）
                                      ↘ Claude Haiku 5.5（付費備援，可不設）
```

每題呼叫模型兩次：第一次作答，第二次獨立審稿。

## 防注入

前提是提示詞一定擋不完，所以安全不依賴模型聽話，也不依賴提示詞保密。

| 風險 | 作法 |
| --- | --- |
| 模型被說服去做別的事 | 沒有工具、沒有網路、沒有私密資料；除「可回答」外，一律丟棄模型文字，改用固定回覆 |
| 編造經歷 | 引句必須逐字存在於公開文件，由程式比對後才顯示 |
| 編造數字 | 文件沒出現過的數字，由程式擋下 |
| 誇大成果 | 第二次模型審稿；重要數字由程式強制附上限制 |
| 偽造前文 | 每輪對話以 HMAC 簽章並串接，竄改、拼接、過期都拒收 |
| 隱藏字元、假標籤 | 移除零寬與方向控制字元，跳脫角括號 |
| 惡意連結或 HTML | 後端擋下，前端只以純文字顯示 |
| 盜刷 | 每人每分鐘 5 題、每天 20 題；全站每天 200 題；計數失敗時停止服務 |

已知限制：引文與數字檢查無法證明整句正確，審稿模型也可能看錯。數字若以國字書寫，不會經過數字檢查。來源網域檢查只擋瀏覽器，擋不住腳本，成本由額度限制。

## 隱私

- 紀錄只有結果代碼、供應商與輪次，不記問題、回答或 IP。額度計數使用每日更換的 IP 雜湊。
- Gemini 免費層的內容會用於改進 Google 產品，也可能由人員審閱，視窗內已告知。
- Google 條款規定，服務 EEA、瑞士、英國的使用者只能用付費服務，因此這些地區與無法判斷地區的訪客直接走 Claude；沒設 Claude 金鑰時，顯示 Email。

## 上線

```bash
cd agent-worker
npm install
GEMINI_API_KEY=你的金鑰 npm run eval        # 30 題驗收，約 7 分鐘
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put SIGNING_KEY         # 貼上 openssl rand -hex 32 的結果
npx wrangler secret put ANTHROPIC_API_KEY   # 選用
npm run deploy
```

把部署後的網址貼到 `index.html` 的 `data-endpoint`。留空時按鈕不會出現。

更新公開文件後，執行 `python scripts/build-agent-knowledge.py` 與 `python scripts/build-documents.py`，再重新部署 Worker。CI 會檢查兩者是否同步。
