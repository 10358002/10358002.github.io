const ADMIN_EMAIL = '10358002@gm.ptivs.tn.edu.tw';
const SHEET_ID_PROPERTY = 'APPOINTMENT_SHEET_ID';
const SHEET_NAME = '預約紀錄';

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};
  if (params.action !== 'availability') {
    return jsonOutput({ success: true, message: '預約服務運作中' });
  }

  const callback = String(params.callback || '');
  if (!/^[A-Za-z_$][0-9A-Za-z_$]{0,80}$/.test(callback)) {
    return jsonOutput({ success: false, error: '無效的查詢參數' });
  }

  try {
    const weekStart = parseDateKey(params.weekStart);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const sheet = getBookingSheet();
    const booked = [];

    if (sheet.getLastRow() > 1) {
      const rows = sheet.getRange(2, 4, sheet.getLastRow() - 1, 2).getValues();
      rows.forEach(function (row) {
        const date = normalizeSheetDate(row[0]);
        const slot = String(row[1] || '');
        if (date >= formatDateKey(weekStart) &&
            date <= formatDateKey(weekEnd) &&
            isValidSlot(slot)) {
          booked.push(date + '|' + slot);
        }
      });
    }
    return jsonpOutput(callback, { success: true, booked: booked });
  } catch (error) {
    return jsonpOutput(callback, {
      success: false,
      error: '載入預約狀態失敗，請稍後再試'
    });
  }
}

function doPost(e) {
  const params = e && e.parameter ? e.parameter : {};
  const requestId = String(params.requestId || '').slice(0, 100);

  try {
    const name = String(params.name || '').trim();
    const phone = String(params.phone || '').trim();
    const date = parseDateKey(params.date);
    const slot = String(params.slot || '');

    if (!name || name.length > 80) throw new Error('請填寫有效姓名');
    if (!phone || phone.length > 30) throw new Error('請填寫有效電話');
    if (!isValidSlot(slot)) throw new Error('請選擇有效的預約時段');
    if (isSlotInPast(date, slot)) throw new Error('此時段已過期，請重新選擇');

    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const sheet = getBookingSheet();
      if (isSlotBooked(sheet, formatDateKey(date), slot)) {
        return bookingResult(false, requestId, '此時段剛被預約，請重新選擇');
      }
      sheet.appendRow([
        new Date(),
        name,
        phone,
        formatDateKey(date),
        slot
      ]);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }

    let mailSent = true;
    try {
      MailApp.sendEmail({
        to: ADMIN_EMAIL,
        subject: '新預約通知｜' + formatDateKey(date) + ' ' + slot,
        body: [
          '收到一筆新的預約：',
          '',
          '姓名：' + name,
          '電話：' + phone,
          '預約日期：' + formatDateKey(date),
          '預約時段：' + slot + '–' + nextHour(slot)
        ].join('\n')
      });
    } catch (mailError) {
      mailSent = false;
      console.error('預約已寫入，但通知信寄送失敗：' + mailError);
    }

    return bookingResult(true, requestId, '', mailSent);
  } catch (error) {
    return bookingResult(
      false,
      requestId,
      error && error.message ? error.message : '預約送出失敗'
    );
  }
}

function setupBookingSheet() {
  const properties = PropertiesService.getScriptProperties();
  const existingId = properties.getProperty(SHEET_ID_PROPERTY);
  if (existingId) return SpreadsheetApp.openById(existingId).getUrl();

  const spreadsheet = SpreadsheetApp.create('線上預約紀錄');
  const sheet = spreadsheet.getSheets()[0];
  sheet.setName(SHEET_NAME);
  sheet.appendRow(['送出時間', '姓名', '電話', '預約日期', '預約時段']);
  sheet.setFrozenRows(1);
  properties.setProperty(SHEET_ID_PROPERTY, spreadsheet.getId());
  return spreadsheet.getUrl();
}

function authorizeMailService() {
  return MailApp.getRemainingDailyQuota();
}

function getBookingSheet() {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty(SHEET_ID_PROPERTY);
  if (!spreadsheetId) throw new Error('預約資料尚未初始化，請先執行 setupBookingSheet');
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  const sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('找不到預約紀錄工作表');
  return sheet;
}

function isSlotBooked(sheet, dateKey, slot) {
  if (sheet.getLastRow() <= 1) return false;
  const rows = sheet.getRange(2, 4, sheet.getLastRow() - 1, 2).getValues();
  return rows.some(row =>
    normalizeSheetDate(row[0]) === dateKey && String(row[1]) === slot);
}

function isValidSlot(slot) {
  const hour = Number(String(slot).slice(0, 2));
  return /^\d{2}:00$/.test(String(slot)) && hour >= 9 && hour <= 20;
}

function nextHour(slot) {
  const hour = Number(String(slot).slice(0, 2));
  return String(hour + 1).padStart(2, '0') + ':00';
}

function isSlotInPast(date, slot) {
  const hour = Number(String(slot).slice(0, 2));
  const start = new Date(date);
  start.setHours(hour, 0, 0, 0);
  return start.getTime() <= Date.now();
}

function parseDateKey(value) {
  const text = String(value || '');
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) throw new Error('預約日期格式不正確');
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (formatDateKey(date) !== text) throw new Error('預約日期不存在');
  return date;
}

function formatDateKey(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function normalizeSheetDate(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return formatDateKey(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) ? String(value) : '';
}

function jsonOutput(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonpOutput(callback, value) {
  return ContentService.createTextOutput(
    callback + '(' + JSON.stringify(value).replace(/</g, '\\u003c') + ');'
  ).setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function bookingResult(success, requestId, error, mailSent) {
  const payload = JSON.stringify({
    type: 'appointment-result',
    success: success,
    mailSent: Boolean(mailSent),
    requestId: requestId,
    error: error || ''
  }).replace(/</g, '\\u003c');
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><script>' +
    'window.parent.postMessage(' + payload + ',"*");</script></body></html>';
  return HtmlService.createHtmlOutput(html);
}
