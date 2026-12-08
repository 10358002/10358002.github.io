# LINE Bot Google Apps Script

## 安裝步驟

1. 在 Google Apps Script 新增專案。
2. 把 `7/Code.gs` 的內容貼到 `程式碼.gs`。
3. 在 `Code.gs` 最上方的 `LINE_CHANNEL_ACCESS_TOKEN` 常數中，貼上 LINE Developers 新發行的 Channel access token。
   - 若要啟用 Webhook 簽章驗證，另在指令碼屬性新增 `LINE_CHANNEL_SECRET`。
4. 選擇 `doPost` 並執行一次授權；此後點「部署」→「新增部署項目」→「Web應用程式」。
5. 存取權限設為「任何人」，執行身分設為「我」，部署後複製網址。
6. 到 LINE Developers 的 Messaging API 設定，將網址貼到「Webhook URL」，並開啟「使用 Webhook」。

收到文字訊息後，機器人會回覆：

```text
機器人讀到：使用者傳送的內容
```

貼圖、圖片、影片、語音、檔案與位置訊息也會回覆對應的訊息類型。

請勿將含有真實 token 的程式碼提交至公開版本控制或分享；若 token 曾經公開，請先在 LINE Developers 撤銷並重新發行。
