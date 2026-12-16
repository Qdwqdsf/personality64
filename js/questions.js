(function (root) {
  'use strict';

  var DIMENSIONS = [
    {
      key: 'EI',
      name: '精力方向',
      summary: '你如何為自己充電，以及把注意力投向人群還是內在世界。',
      left: {
        code: 'E',
        label: '外向',
        desc: '從互動、交流與即時回饋中獲得能量，想到就樂於表達與行動。'
      },
      right: {
        code: 'I',
        label: '內向',
        desc: '在安靜獨處與深度思索中恢復精神，習慣先整理好想法再開口。'
      },
      colorLeft: '#f59e0b',
      colorRight: '#6366f1'
    },
    {
      key: 'SN',
      name: '獲取資訊',
      summary: '面對未知事物時，你先留意眼前的具體事實還是背後的隱含線索。',
      left: {
        code: 'S',
        label: '實感',
        desc: '重視親眼所見的細節、經驗與步驟，偏好踏實、馬上能落地的資訊。'
      },
      right: {
        code: 'N',
        label: '直覺',
        desc: '容易捕捉趨勢、象徵與各種可能性，喜歡把零碎線索拼成整體藍圖。'
      },
      colorLeft: '#10b981',
      colorRight: '#8b5cf6'
    },
    {
      key: 'TF',
      name: '做出決策',
      summary: '權衡兩難選擇時，你更依賴客觀標準還是人心感受。',
      left: {
        code: 'T',
        label: '理性',
        desc: '優先考量邏輯因果、原則與效率，就事論事來找出最合理的解方。'
      },
      right: {
        code: 'F',
        label: '共情',
        desc: '自然體察他人的處境與情緒溫度，做決定時會顧及關係與內心價值。'
      },
      colorLeft: '#0ea5e9',
      colorRight: '#f43f5e'
    },
    {
      key: 'JP',
      name: '生活方式',
      summary: '安排學習、工作與日常節奏時，你偏好明確架構還是保留餘裕。',
      left: {
        code: 'J',
        label: '規劃',
        desc: '喜歡心裡有個底，先把時間表與目標定好，事情按部就班完成最安心。'
      },
      right: {
        code: 'P',
        label: '隨性',
        desc: '享受邊走邊調整的彈性，面對突發變化能快速轉彎，靈感常在當下冒出。'
      },
      colorLeft: '#14b8a6',
      colorRight: '#f97316'
    },
    {
      key: 'AO',
      name: '處事節奏',
      summary: '做決定與面對壓力時，你是俐落拍板還是會反覆斟酌。',
      left: {
        code: 'A',
        label: '果斷',
        desc: '認定方向後便乾脆推進，少為已經過去的小插曲長時間內耗。'
      },
      right: {
        code: 'O',
        label: '糾結',
        desc: '謹慎顧慮各種變數與後果，決定前後容易反覆推敲，想把每個細節都顧好。'
      },
      colorLeft: '#06b6d4',
      colorRight: '#d946ef'
    },
    {
      key: 'CH',
      name: '互動溫度',
      summary: '在日常社交與表達里，你給人的第一印象偏向親切暖意還是清冷自持。',
      left: {
        code: 'C',
        label: '溫暖',
        desc: '語氣與態度自帶親和力，善於回應別人的情緒訊號，讓人容易親近。'
      },
      right: {
        code: 'H',
        label: '高冷',
        desc: '習慣保有清晰的個人邊界，外冷內熱或保持禮貌距離，慢熱卻很真誠。'
      },
      colorLeft: '#fb7185',
      colorRight: '#60a5fa'
    }
  ];

  // 60 題原創繁體中文題目：六維度各 10 題（左向 5 題、右向 5 題），按維度交錯編排
  var QUESTIONS = [
    // Round 1: Q1 - Q6 (Left targets)
    { id: 1, dimension: 'EI', target: 'E', text: '去到陌生的聚會或新班別時，我通常會主動找身旁的人搭話破冰。' },
    { id: 2, dimension: 'SN', target: 'S', text: '學一個新技能或新遊戲規則時，我喜歡先看具體步驟與示範例子再動手。' },
    { id: 3, dimension: 'TF', target: 'T', text: '與組員意見不合時，我會先攤開證據和利弊來討論，而非先顧慮誰面子掛不住。' },
    { id: 4, dimension: 'JP', target: 'J', text: '出門旅行或準備考試前，我習慣提前列好每日行程或溫習清單才覺得踏實。' },
    { id: 5, dimension: 'AO', target: 'A', text: '買東西或點餐選好後，我很少再去後悔剛才是不是應該選另一個。' },
    { id: 6, dimension: 'CH', target: 'C', text: '看到朋友表情有點低落，我會很快開口關心或傳訊息問對方還好嗎。' },

    // Round 2: Q7 - Q12 (Right targets)
    { id: 7, dimension: 'EI', target: 'I', text: '連續參加半天熱鬧活動後，我需要一段完全安靜獨處的時間來把電充回來。' },
    { id: 8, dimension: 'SN', target: 'N', text: '聊天時，我很容易從一句平常的話聯想到背後的趨勢、隱喻或另一個全新點子。' },
    { id: 9, dimension: 'TF', target: 'F', text: '朋友向我訴苦時，即使我知道問題出在哪，我還是會先陪他消化情緒。' },
    { id: 10, dimension: 'JP', target: 'P', text: '我不太喜歡把週末時間排得太滿，留一點空白隨心情決定去哪裡更自在。' },
    { id: 11, dimension: 'AO', target: 'O', text: '送出重要訊息或交出功課後，我常常忍不住重看幾遍，擔心漏掉什麼或講錯話。' },
    { id: 12, dimension: 'CH', target: 'H', text: '剛認識新朋友時，我通常話不多、禮貌保持距離，熟了之後才會顯露真實一面。' },

    // Round 3: Q13 - Q18 (Left targets)
    { id: 13, dimension: 'EI', target: 'E', text: '遇到難題時，我喜歡一邊跟別人說出來、一邊討論，思路會越聊越清楚。' },
    { id: 14, dimension: 'SN', target: 'S', text: '比起天馬行空的假設，我更相信親眼看過、親手做過的實際經驗。' },
    { id: 15, dimension: 'TF', target: 'T', text: '做重大決定時，即使某個選項讓人心裡有點捨不得，只要合乎邏輯我仍會選它。' },
    { id: 16, dimension: 'JP', target: 'J', text: '書桌或電腦資料夾亂掉時，我會感到莫名煩躁，總想先整理歸位再開始做事。' },
    { id: 17, dimension: 'AO', target: 'A', text: '面對突發狀況或臨時上台，我能很快穩住節奏並直接做出處置。' },
    { id: 18, dimension: 'CH', target: 'C', text: '就算只是跟店員、同學打照面，我也習慣帶著笑意或友善語氣互動。' },

    // Round 4: Q19 - Q24 (Right targets)
    { id: 19, dimension: 'EI', target: 'I', text: '在群組裡我多半先默默潛水看大家聊什麼，有把握或有必要時才發言。' },
    { id: 20, dimension: 'SN', target: 'N', text: '我經常對「如果當初換個做法會怎樣」或未來幾年的畫面感到好奇。' },
    { id: 21, dimension: 'TF', target: 'F', text: '如果一個方案完全符合規定卻讓當事人很受傷，我會覺得這個決定不夠妥當。' },
    { id: 22, dimension: 'JP', target: 'P', text: '臨時有人約出門或計畫突然改期，我大多不覺得困擾，反而能順勢切換模式。' },
    { id: 23, dimension: 'AO', target: 'O', text: '面對兩個各有優缺點的選項時，我常常在心裡拉鋸很久，遲遲下不了決定。' },
    { id: 24, dimension: 'CH', target: 'H', text: '別人常誤以為我心情不好或難以接近，其實我只是在放空或保持習慣的安靜。' },

    // Round 5: Q25 - Q30 (Left targets)
    { id: 25, dimension: 'EI', target: 'E', text: '週末如果整天待在家完全沒跟人互動，我反而會覺得有點悶、提不起勁。' },
    { id: 26, dimension: 'SN', target: 'S', text: '描述一件事的經過時，我通常會照時間順序講清楚誰做了什麼、現場細節如何。' },
    { id: 27, dimension: 'TF', target: 'T', text: '別人指出我報告或作品的缺點時，只要有道理，我不會太往心裡去而是直接修改。' },
    { id: 28, dimension: 'JP', target: 'J', text: '有待辦事項還沒解決前，我心裡總是掛著一件事，做完才能真正放鬆休息。' },
    { id: 29, dimension: 'AO', target: 'A', text: '一旦做完決定，就算過程中有小波折，我也能告訴自己「邊做邊修就好」。' },
    { id: 30, dimension: 'CH', target: 'C', text: '在團體裡有人顯得格格不入時，我會想主動拉他一把、讓他覺得自己有被接住。' },

    // Round 6: Q31 - Q36 (Right targets)
    { id: 31, dimension: 'EI', target: 'I', text: '比起熱鬧的大型派對，我更享受跟一兩個知心好友慢慢聊深入的話題。' },
    { id: 32, dimension: 'SN', target: 'N', text: '重複做完全一樣的例行練習很快會讓我分心，我更想試試看有沒有新玩法。' },
    { id: 33, dimension: 'TF', target: 'F', text: '看電影或聽故事時，我很容易把角色的心情套進自己身上，甚至跟著眼眶泛紅。' },
    { id: 34, dimension: 'JP', target: 'P', text: '接近截止期限的那種緊迫感，往往更能逼出我的專注力與超常發揮。' },
    { id: 35, dimension: 'AO', target: 'O', text: '即使事情已經告一段落，我偶爾還是會在睡前回想「當時那句話是不是說得不夠好」。' },
    { id: 36, dimension: 'CH', target: 'H', text: '我不喜歡跟不熟的人太快稱兄道弟或分享私事，清晰的界線讓我更有安全感。' },

    // Round 7: Q37 - Q42 (Left targets)
    { id: 37, dimension: 'EI', target: 'E', text: '分組討論一開始冷場時，我常是那個先開口拋出話題打破沉默的人。' },
    { id: 38, dimension: 'SN', target: 'S', text: '選購新物品或挑工具時，我最在乎它的實用性、規格與耐用度。' },
    { id: 39, dimension: 'TF', target: 'T', text: '在評價一件事做得好不好時，我認為公平一致的標準比人情更重要。' },
    { id: 40, dimension: 'JP', target: 'J', text: '如果約會或開會時間沒有明確講定幾點幾分，我會覺得不太自在。' },
    { id: 41, dimension: 'AO', target: 'A', text: '被人質疑或遇到小失誤時，我的情緒通常很快就翻篇，不會一直耿耿於懷。' },
    { id: 42, dimension: 'CH', target: 'C', text: '收到朋友的貼心小舉動或禮物時，我會很直白地表達開心與感謝，不會藏著掖著。' },

    // Round 8: Q43 - Q48 (Right targets)
    { id: 43, dimension: 'EI', target: 'I', text: '要我在眾人面前即興發表意見，通常會比先讓我寫下想法再分享更消耗力氣。' },
    { id: 44, dimension: 'SN', target: 'N', text: '讀書或看簡報時，我很自然就會想先抓出背後的整套概念框架，細節晚點再補。' },
    { id: 45, dimension: 'TF', target: 'F', text: '為了維持團體的氣氛和諧，有時我寧願自己多退讓一步，也不想場面變僵。' },
    { id: 46, dimension: 'JP', target: 'P', text: '就算早就列了計畫表，當更好的臨時點子出現時，我還是會毫不猶豫改掉原訂安排。' },
    { id: 47, dimension: 'AO', target: 'O', text: '開始一件沒做過的事之前，我總會先在腦海裡預演各種可能出錯的情況。' },
    { id: 48, dimension: 'CH', target: 'H', text: '面對別人過度熱情的示好或誇獎，我的第一反應往往是客氣微笑帶過，略微抽離。' },

    // Round 9: Q49 - Q54 (Left targets)
    { id: 49, dimension: 'EI', target: 'E', text: '認識不同圈子的新朋友對我來說是件新鮮有趣的事，很少覺得是負擔。' },
    { id: 50, dimension: 'SN', target: 'S', text: '我對身邊環境的細微變化很敏銳，例如房間擺設換了位置或食物味道有差。' },
    { id: 51, dimension: 'TF', target: 'T', text: '別人找我拿主意時，我最想幫對方分析「怎樣做最有效」，而不是只說安慰的話。' },
    { id: 52, dimension: 'JP', target: 'J', text: '把長期目標拆成每週小任務並一項一項劃掉，會帶給我很大的成就感。' },
    { id: 53, dimension: 'AO', target: 'A', text: '就算手頭資訊還不是百分之百齊全，只要大方向對，我就敢先起跑再說。' },
    { id: 54, dimension: 'CH', target: 'C', text: '跟我相處過的人，多半會用「好說話」「挺照顧人」或「有溫度」來形容我。' },

    // Round 10: Q55 - Q60 (Right targets)
    { id: 55, dimension: 'EI', target: 'I', text: '心裡裝著重要心事時，我多半先自己消化整理，只會挑極少數真正信任的人傾訴。' },
    { id: 56, dimension: 'SN', target: 'N', text: '我常常對科幻設定、哲學問題或「世界底層規律」這類抽象主題特別著迷。' },
    { id: 57, dimension: 'TF', target: 'F', text: '對我來說，一件作品或一個行動背後「為什麼想這樣做」的善意，比結果本身更動人。' },
    { id: 58, dimension: 'JP', target: 'P', text: '我習慣同時開啟好幾個感興趣的小計畫，哪個當下最有感覺就先做哪個。' },
    { id: 59, dimension: 'AO', target: 'O', text: '只要事情還有優化空間，我常常很難說服自己「這樣已經夠好了」，容易一改再改。' },
    { id: 60, dimension: 'CH', target: 'H', text: '就算心裡其實很在乎某個人，我在表達關心時也往往顯得克制、含蓄，甚至有點酷。' }
  ];

  var P64 = root.P64 = root.P64 || {};
  P64.DIMENSIONS = DIMENSIONS;
  P64.QUESTIONS = QUESTIONS;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DIMENSIONS: DIMENSIONS, QUESTIONS: QUESTIONS };
  }
})(typeof window !== 'undefined' ? window : globalThis);
