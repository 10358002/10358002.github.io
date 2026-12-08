// LINE Bot webhook — Google Apps Script

const LINE_REPLY_URL = 'https://api.line.me/v2/bot/message/reply';
const LINE_CHANNEL_ACCESS_TOKEN_PROPERTY = 'l7wmYDldqPFmM6U2XClNu3CLU7CLYLkWX081IGO1HOw6WuD7TazUZV9Pj0tQdYeED5PL1+Cd77yVvrEtBXhzE4+G8x8cDoMzZsea7HeB2AJZk5BgKL4tNfdXsEqps10aRvI0AR86Qn9Vsk4CFbquKgdB04t89/1O/w1cDnyilFU=';

function doPost(e) {
  const rawBody = e && e.postData && e.postData.contents
    ? e.postData.contents
    : '';

  if (!rawBody) {
    return jsonResponse({ success: false, error: '缺少 LINE Webhook 資料' });
  }

  try {
    const payload = JSON.parse(rawBody);
    const events = Array.isArray(payload.events) ? payload.events : [];

    events.forEach(function (event) {
      if (!event || !event.replyToken || event.type !== 'message') {
        return;
      }

      const receivedText = getMessageText(event.message);
      const historicalFact = getHistoricalFact(receivedText);
      replyToLine(
        event.replyToken,
        '機器人讀到：' + receivedText + '\n\n歷史知識：' + historicalFact
      );
    });

    return jsonResponse({ success: true });
  } catch (error) {
    console.error(error);
    return jsonResponse({
      success: false,
      error: '處理 LINE 訊息失敗',
      details: String(error)
    });
  }
}

function doGet() {
  return jsonResponse({
    success: true,
    message: 'LINE 歷史知識機器人正常運作'
  });
}

function getMessageText(message) {
  if (!message) {
    return '（沒有訊息內容）';
  }

  if (message.type === 'text') {
    return message.text || '（空白文字）';
  }

  const messageTypes = {
    sticker: '貼圖',
    image: '圖片',
    video: '影片',
    audio: '語音',
    file: '檔案',
    location: '位置'
  };

  return messageTypes[message.type] || '其他類型訊息';
}

function getHistoricalFact(text) {
  const topics = [
    {
      keywords: ['台灣', '臺灣', '鄭成功'],
      fact: '鄭成功於 1661 年率軍攻臺，隔年迫使荷蘭東印度公司撤離臺灣。'
    },
    {
      keywords: ['二二八', '228'],
      fact: '二二八事件發生於 1947 年，起因與查緝私菸引發的衝突有關，之後擴大為全臺事件。'
    },
    {
      keywords: ['甲午', '馬關'],
      fact: '甲午戰爭於 1894 至 1895 年間發生，清朝戰敗後與日本簽訂《馬關條約》。'
    },
    {
      keywords: ['秦始皇', '秦朝'],
      fact: '秦始皇於西元前 221 年統一中國，並推行文字、度量衡等制度的統一。'
    },
    {
      keywords: ['絲路', '絲綢之路'],
      fact: '絲綢之路是連結中國、中亞與歐亞其他地區的貿易路線，也促進了文化交流。'
    },
    {
      keywords: ['羅馬'],
      fact: '西羅馬帝國通常以西元 476 年滅亡作為古代歐洲史的一個重要分界。'
    },
    {
      keywords: ['二戰', '第二次世界大戰', '世界大戰'],
      fact: '第二次世界大戰於 1939 年爆發，至 1945 年結束，是歷史上影響深遠的全球性戰爭。'
    },
    {
      keywords: ['文藝復興'],
      fact: '文藝復興約於 14 世紀起源於義大利，重視古典文化、人文思想與藝術創新。'
    }
  ];

  const normalizedText = String(text || '').toLowerCase();
  for (let i = 0; i < topics.length; i += 1) {
    if (topics[i].keywords.some(function (keyword) {
      return normalizedText.indexOf(keyword.toLowerCase()) !== -1;
    })) {
      return topics[i].fact;
    }
  }

  return '活字印刷術由北宋的畢昇於 11 世紀發明，比古騰堡在歐洲推廣金屬活字印刷早數百年。';
}

function replyToLine(replyToken, text) {
  const accessToken = PropertiesService.getScriptProperties()
    .getProperty(LINE_CHANNEL_ACCESS_TOKEN_PROPERTY);

  if (!accessToken) {
    throw new Error(
      '請在 Apps Script 指令碼屬性設定 ' +
      LINE_CHANNEL_ACCESS_TOKEN_PROPERTY
    );
  }

  const response = UrlFetchApp.fetch(LINE_REPLY_URL, {
    method: 'post',
    muteHttpExceptions: true,
    headers: {
      Authorization: 'Bearer ' + accessToken,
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
    throw new Error(
      'LINE Reply API 錯誤 HTTP ' + status + '：' +
      response.getContentText()
    );
  }
}

function verifyLineChannelAccessToken() {
  const accessToken = PropertiesService.getScriptProperties()
    .getProperty(LINE_CHANNEL_ACCESS_TOKEN_PROPERTY);

  if (!accessToken) {
    throw new Error(
      '請在 Apps Script 指令碼屬性設定 ' +
      LINE_CHANNEL_ACCESS_TOKEN_PROPERTY
    );
  }

  const response = UrlFetchApp.fetch('https://api.line.me/v2/bot/info', {
    method: 'get',
    muteHttpExceptions: true,
    headers: {
      Authorization: 'Bearer ' + accessToken
    }
  });

  const status = response.getResponseCode();
  if (status < 200 || status >= 300) {
    throw new Error(
      'LINE Channel access token 驗證失敗，HTTP ' + status + '：' +
      response.getContentText()
    );
  }

  console.log('LINE Channel access token 驗證成功');
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
