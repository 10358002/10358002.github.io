const ADMIN_EMAIL = '10358002@gm.ptivs.tn.edu.tw';
const SHEET_ID_PROPERTY = 'SALON_BOOKING_SHEET_ID';
const SHEET_NAME = '預約紀錄';
const SLOT_LABELS = {
  morning: '早上（09:00–12:00）',
  afternoon: '中午（13:00–17:00）',
  evening: '晚上（18:00–21:00）'
};

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};
  if (params.action !== 'availability') {
    return jsonOutput({ success: true, message: '美髮預約服務運作中' });
  }

  const callback = String(params.callback || '');
  if (!/^[A-Za-z_$][0-9A-Za-z_$]{0,80}$/.test(callback)) {
    return jsonOutput({ success: false, error: '無效的查詢回呼參數' });
  }

  try {
    const weekStart = parseDateKey(params.weekStart);
    const weekEnd = new Date(weekStart.getTime());
    weekEnd.setDate(weekEnd.getDate() + 6);
    const sheet = getBookingSheet();
    const booked = [];

    if (sheet && sheet.getLastRow() > 1) {
      const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getValues();
      rows.forEach(function (row) {
        const dateKey = normalizeSheetDate(row[4]);
        const slot = String(row[5] || '');
        if (dateKey >= formatDateKey(weekStart) &&
            dateKey <= formatDateKey(weekEnd) &&
            SLOT_LABELS[slot]) {
          booked.push(dateKey + '|' + slot);
        }
      });
    }
    return jsonpOutput(callback, { success: true, booked: booked });
  } catch (error) {
    console.error(error);
    return jsonpOutput(callback, {
      success: false,
      error: '載入預約狀態失敗，請稍後再試。'
    });
  }
}

function doPost(e) {
  const params = e && e.parameter ? e.parameter : {};
  const requestId = String(params.requestId || '').slice(0, 100);

  try {
    const customer = validateCustomer(params);
    const date = parseDateKey(params.date);
    const slot = String(params.slot || '');
    if (!SLOT_LABELS[slot]) {
      throw new Error('請選擇有效的預約時段。');
    }
    if (isSlotInPast(date, slot)) {
      throw new Error('這個時段已經過期，請重新選擇。');
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    let sheet;
    try {
      sheet = getBookingSheet();
      if (isSlotBooked(sheet, formatDateKey(date), slot)) {
        return bookingResult({
          success: false,
          requestId: requestId,
          error: '這個時段剛被其他客人預約，請重新選擇。'
        });
      }
      sheet.appendRow([
        new Date(),
        customer.name,
        customer.phone,
        customer.email,
        formatDateKey(date),
        slot,
        customer.note
      ]);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }

    let mailSent = true;
    try {
      MailApp.sendEmail({
        to: ADMIN_EMAIL,
        subject: '新美髮預約｜' + formatDateKey(date) + ' ' + SLOT_LABELS[slot],
        body: [
          '收到一筆新的美髮預約：',
          '',
          '姓名：' + customer.name,
          '電話：' + customer.phone,
          '電子郵件：' + customer.email,
          '預約日期：' + formatDateKey(date),
          '預約時段：' + SLOT_LABELS[slot],
          '備註：' + (customer.note || '（無）')
        ].join('\n'),
        replyTo: customer.email
      });
    } catch (mailError) {
      mailSent = false;
      console.error('預約已寫入，但通知信寄送失敗：' + mailError);
    }

    return bookingResult({
      success: true,
      mailSent: mailSent,
      requestId: requestId
    });
  } catch (error) {
    console.error(error);
    return bookingResult({
      success: false,
      requestId: requestId,
      error: error && error.message ? error.message : '預約送出失敗，請稍後再試。'
    });
  }
}

function setupBookingSheet() {
  const properties = PropertiesService.getScriptProperties();
  const existingId = properties.getProperty(SHEET_ID_PROPERTY);
  if (existingId) {
    const existing = SpreadsheetApp.openById(existingId);
    console.log('預約試算表已設定：' + existing.getUrl());
    return existing.getUrl();
  }

  const spreadsheet = SpreadsheetApp.create('美髮預約紀錄');
  const sheet = spreadsheet.getSheets()[0];
  sheet.setName(SHEET_NAME);
  sheet.appendRow([
    '送出時間',
    '姓名',
    '電話',
    '電子郵件',
    '預約日期',
    '時段',
    '備註'
  ]);
  sheet.setFrozenRows(1);
  properties.setProperty(SHEET_ID_PROPERTY, spreadsheet.getId());
  console.log('已建立預約試算表：' + spreadsheet.getUrl());
  return spreadsheet.getUrl();
}

function authorizeMailService() {
  const remainingQuota = MailApp.getRemainingDailyQuota();
  console.log('電子郵件服務授權完成，每日剩餘收件者額度：' + remainingQuota);
  return remainingQuota;
}

function getBookingSheet() {
  const spreadsheetId = PropertiesService.getScriptProperties()
    .getProperty(SHEET_ID_PROPERTY);
  if (!spreadsheetId) {
    throw new Error('預約資料尚未初始化，請先執行 setupBookingSheet。');
  }
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  const sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('找不到預約紀錄工作表，請重新執行 setupBookingSheet。');
  }
  return sheet;
}

function isSlotBooked(sheet, dateKey, slot) {
  if (sheet.getLastRow() <= 1) return false;
  const rows = sheet.getRange(2, 5, sheet.getLastRow() - 1, 2).getValues();
  return rows.some(function (row) {
    return normalizeSheetDate(row[0]) === dateKey && String(row[1]) === slot;
  });
}

function validateCustomer(params) {
  const customer = {
    name: String(params.name || '').trim(),
    phone: String(params.phone || '').trim(),
    email: String(params.email || '').trim(),
    note: String(params.note || '').trim()
  };
  if (!customer.name || customer.name.length > 80) {
    throw new Error('姓名為必填，且不可超過 80 個字元。');
  }
  if (!customer.phone || customer.phone.length > 30) {
    throw new Error('請填寫有效電話（最多 30 個字元）。');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) ||
      customer.email.length > 254) {
    throw new Error('請填寫有效的電子郵件地址。');
  }
  if (customer.note.length > 1000) {
    throw new Error('備註不可超過 1000 個字元。');
  }
  return customer;
}

function parseDateKey(value) {
  const text = String(value || '');
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) throw new Error('預約日期格式不正確。');
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (formatDateKey(date) !== text) throw new Error('預約日期不存在。');
  return date;
}

function isSlotInPast(date, slot) {
  const startHours = { morning: 9, afternoon: 13, evening: 18 };
  const start = new Date(date.getTime());
  start.setHours(startHours[slot], 0, 0, 0);
  return start.getTime() <= Date.now();
}

function formatDateKey(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function normalizeSheetDate(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return formatDateKey(value);
  }
  const text = String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  return '';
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

function bookingResult(value) {
  const payload = JSON.stringify({
    type: 'salon-booking-result',
    success: Boolean(value.success),
    mailSent: Boolean(value.mailSent),
    requestId: String(value.requestId || ''),
    error: String(value.error || '')
  }).replace(/</g, '\\u003c');
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body>' +
    '<script>window.parent.postMessage(' + payload + ',"*");</script>' +
    '</body></html>';
  return HtmlService.createHtmlOutput(html);
}
