# LINE Bot Google Apps Script

## 安裝步驟

1. 在 Google Apps Script 新增專案。
2. 把 `7/Code.gs` 的內容貼到 `程式碼.gs`。
3. 在 Apps Script 左側選「專案設定」，找到「指令碼內容」→「指令碼屬性」，新增：
   - `LINE_CHANNEL_ACCESS_TOKEN`：LINE Developers 頻道的 Channel access token（長效或短效皆可）
   - `LINE_CHANNEL_SECRET`：LINE 頻道密鑰（建議設定，可驗證 Webhook）
4. 選擇 `doPost` 並執行一次授權；此後點「部署」→「新增部署項目」→「Web應用程式」。
5. 存取權限設為「任何人」，執行身分設為「我」，部署後複製網址。
6. 到 LINE Developers 的 Messaging API 設定，將網址貼到「Webhook URL」，並開啟「使用 Webhook」。

收到文字訊息後，機器人會回覆：

```text
機器人讀到：使用者傳送的內容
```

貼圖、圖片、影片、語音、檔案與位置訊息也會回覆對應的訊息類型。
