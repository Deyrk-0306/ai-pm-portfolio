# 技術設計筆記

補充 [語音轉表單案例](../case-studies/voice-to-form-agent.md) 的通用設計與驗證方法。以下為設計建議，並非已部署系統或實測成效的證明；具體實作需另以公開或合成資料驗證。

| 筆記 | 重點 |
|---|---|
| [語音管線與架構取捨](./voice-pipeline.md) | VAD、ASR、LLM、人工確認與降級設計 |
| [安全驗收設計](./security-validation.md) | 提示注入、欄位約束、個資邊界與資源限制 |
| [依賴與模型盤點範本](./dependency-inventory.md) | 來源、版本、授權檔、漏洞與審查證據 |
