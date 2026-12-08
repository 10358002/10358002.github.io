# LINE 歷史知識機器人（Google Apps Script）

收到 LINE 訊息時，機器人會回覆讀到的文字，以及一則相關的歷史知識。支援台灣史、秦朝、絲路、羅馬、二戰、文藝復興等關鍵字；沒有符合關鍵字時，會回覆一則通用歷史知識。

## 設定與部署

1. 在 Google Apps Script 建立專案，將 `8/Code.gs` 貼入程式碼編輯器。
2. 開啟「專案設定」→「指令碼屬性」，新增：
   - `LINE_CHANNEL_ACCESS_TOKEN`：LINE Developers 的 Messaging API Channel access token。
3. 選擇 `verifyLineChannelAccessToken` 並執行，依提示授權外部連線；成功時會在執行記錄看到驗證成功。
4. 選擇「部署」→「新增部署項目」→「網頁應用程式」，執行身分選「我」，存取權限選「任何人」，完成部署並複製網址。
5. 在 LINE Developers 的 Messaging API 設定貼上網址作為 Webhook URL，並開啟「使用 Webhook」。
6. 使用 LINE Developers 的 Webhook 測試功能確認部署成功。

不要將 Channel access token 寫在程式碼或提交到版本控制；若 token 曾經公開，請在 LINE Developers 撤銷並重新發行。

## 回覆範例

傳送「秦始皇」時，機器人會回覆：

```text
機器人讀到：秦始皇

歷史知識：秦始皇於西元前 221 年統一中國，並推行文字、度量衡等制度的統一。
```
