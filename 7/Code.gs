// LINE Bot webhook — Google Apps Script

const LINE_REPLY_URL = 'https://api.line.me/v2/bot/message/reply';
const LINE_CHANNEL_ACCESS_TOKEN = 'l7wmYDldqPFmM6U2XClNu3CLU7CLYLkWX081IGO1HOw6WuD7TazUZV9Pj0tQdYeED5PL1+Cd77yVvrEtBXhzE4+G8x8cDoMzZsea7HeB2AJZk5BgKL4tNfdXsEqps10aRvI0AR86Qn9Vsk4CFbquKgdB04t89/1O/w1cDnyilFU=';

function doPost(e) {
  const rawBody = e && e.postData && e.postData.contents
    ? e.postData.contents
    : '';

  try {
    if (!rawBody) {
      return jsonResponse({ success: false, error: '缺少 LINE Webhook 資料' });
    }

    // 可選：在 Script Properties 設定 LINE_CHANNEL_SECRET 後啟用簽章驗證
    const channelSecret = PropertiesService.getScriptProperties()
      .getProperty('LINE_CHANNEL_SECRET');

    if (channelSecret) {
      const signature = e && e.headers
        ? (e.headers['x-line-signature'] || e.headers['X-Line-Signature'])
        : '';

      if (!isValidLineSignature(rawBody, signature, channelSecret)) {
        return jsonResponse({ success: false, error: 'LINE簽章驗證失敗' });
      }
    }

    const payload = JSON.parse(rawBody);
    const events = Array.isArray(payload.events) ? payload.events : [];

    events.forEach(function (event) {
      if (!event || !event.replyToken) {
        return;
      }

      if (event.type === 'message') {
        replyToLine(event.replyToken, '機器人讀到：' + getMessageText(event.message));
      }
    });

    return jsonResponse({ success: true });
  } catch (error) {
    console.error(error);
    return jsonResponse({
      success: false,
      error: '處理失敗',
      details: String(error)
    });
  }
}

function doGet() {
  return jsonResponse({
    success: true,
    message: 'LINE Bot GAS 正在運作，請把此網址設為 LINE Webhook URL'
  });
}

function getMessageText(message) {
  if (!message) {
    return '（沒有訊息內容）';
  }

  if (message.type === 'text') {
    return message.text || '（空白文字）';
  }

  if (message.type === 'sticker') {
    return '貼圖（packageId=' + (message.packageId || '') + '、stickerId=' + (message.stickerId || '') + '）';
  }

  if (message.type === 'image') {
    return '圖片';
  }

  if (message.type === 'video') {
    return '影片';
  }

  if (message.type === 'audio') {
    return '語音';
  }

  if (message.type === 'file') {
    return '檔案（' + (message.fileName || '未命名') + '）';
  }

  if (message.type === 'location') {
    return '位置（' + (message.address || '') + '）';
  }

  return '不支援的訊息類型：' + message.type;
}

function replyToLine(replyToken, text) {
  const accessToken = LINE_CHANNEL_ACCESS_TOKEN;

  if (!accessToken || accessToken === 'PASTE_NEW_LINE_CHANNEL_ACCESS_TOKEN_HERE') {
    throw new Error('請先在程式碼中填入 LINE_CHANNEL_ACCESS_TOKEN');
  }

  const response = UrlFetchApp.fetch(LINE_REPLY_URL, {
    method: 'post',
    muteHttpExceptions: true,
    headers: {
      'Authorization': 'Bearer ' + accessToken,
      'Content-Type': 'application/json'
    },
    payload: JSON.stringify({
      replyToken: replyToken,
      messages: [{
        type: 'text',
        text: text
      }]
    })
  });

  const status = response.getResponseCode();
  if (status < 200 || status >= 300) {
    throw new Error('LINE Reply API 錯誤 HTTP ' + status + '：' + response.getContentText());
  }
}

function isValidLineSignature(body, signature, secret) {
  if (!signature) {
    return false;
  }

  const digest = Utilities.computeHmacSha256Signature(body, secret);
  const expected = Utilities.base64Encode(digest);
  return signature === expected;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
