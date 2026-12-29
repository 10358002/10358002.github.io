# 線上預約系統

前端：`index.html`（此資料夾亦可使用 `index.htm`）

後端：Google Apps Script（`Code.gs`）

## 預約規則

- 登入欄位僅要求姓名與電話。
- 預約以一週為單位，可使用左右箭頭切換週次。
- 每個日期下方提供 09:00–10:00 至 20:00–21:00，共 12 個時段。
- 綠色圓點代表可預約、紅色代表已預約、白色灰框代表已過期。
- 預約紀錄會寫入 Google 試算表。
- 管理者通知信寄至 `10358002@gm.ptivs.tn.edu.tw`。

## GAS 部署

1. 在 Google Apps Script 建立專案，貼上 `Code.gs`。
2. 執行 `setupBookingSheet` 建立預約試算表並授權試算表存取。
3. 執行 `authorizeMailService` 以授權寄送通知郵件。
4. 在 Apps Script 專案設定時區為 `Asia/Taipei`。
5. 部署為「網頁應用程式」：執行身分選「我」，存取權選「任何人」。
6. 將部署後的 `/exec` 網址填入 `index.html` 的 `GAS_URL`。
