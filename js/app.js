(function (root) {
  'use strict';

  var STORAGE_KEY = 'personality64_result_v1';

  /**
   * 根據 60 題 1..5 答案計算六維度百分比與 64 型代碼。
   * 規則：每題分數範圍 1..5。若題目 target === left.code，左向得 (v - 1)、右向得 (5 - v)；
   * 若 target === right.code，右向得 (v - 1)、左向得 (5 - v)。
   * 每維度 10 題（5 左 5 右），總點數恆為 40，兩端百分比加總為 100%。
   * 若恰好 50% / 50% 同分，採左向優先（E / S / T / J / A / C）以確保結果可重現。
   */
  function calculateResult(answers, questions, dimensions) {
    var P64Ref = root.P64 || {};
    var qs = questions || P64Ref.QUESTIONS;
    var dims = dimensions || P64Ref.DIMENSIONS;

    if (!Array.isArray(qs) || !Array.isArray(dims) || qs.length === 0) {
      throw new Error('題庫或維度設定無效。');
    }
    if (!Array.isArray(answers) || answers.length !== qs.length) {
      throw new Error('答案數量與題數不符，尚有未作答題目。');
    }

    for (var idx = 0; idx < answers.length; idx += 1) {
      var val = answers[idx];
      if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > 5) {
        throw new Error('第 ' + (idx + 1) + ' 題答案無效，請完成所有題目後再提交。');
      }
    }

    var dimScores = {};
    for (var d = 0; d < dims.length; d += 1) {
      var dim = dims[d];
      dimScores[dim.key] = {
        key: dim.key,
        name: dim.name,
        leftCode: dim.left.code,
        leftLabel: dim.left.label,
        rightCode: dim.right.code,
        rightLabel: dim.right.label,
        leftScore: 0,
        rightScore: 0
      };
    }

    for (var qIndex = 0; qIndex < qs.length; qIndex += 1) {
      var q = qs[qIndex];
      var ans = answers[qIndex];
      var bucket = dimScores[q.dimension];
      if (!bucket) {
        throw new Error('未知維度：' + q.dimension);
      }

      if (q.target === bucket.leftCode) {
        bucket.leftScore += (ans - 1);
        bucket.rightScore += (5 - ans);
      } else if (q.target === bucket.rightCode) {
        bucket.rightScore += (ans - 1);
        bucket.leftScore += (5 - ans);
      } else {
        throw new Error('題目目標極性與維度不符：ID ' + q.id);
      }
    }

    var dimensionResults = {};
    for (var k = 0; k < dims.length; k += 1) {
      var meta = dims[k];
      var entry = dimScores[meta.key];
      var total = entry.leftScore + entry.rightScore;
      var leftPct = total > 0 ? Math.round((entry.leftScore / total) * 100) : 50;
      var rightPct = 100 - leftPct;
      var isBalanced = entry.leftScore === entry.rightScore;
      var winner = entry.leftScore >= entry.rightScore ? entry.leftCode : entry.rightCode;

      dimensionResults[meta.key] = {
        key: meta.key,
        name: meta.name,
        leftCode: entry.leftCode,
        leftLabel: entry.leftLabel,
        rightCode: entry.rightCode,
        rightLabel: entry.rightLabel,
        leftScore: entry.leftScore,
        rightScore: entry.rightScore,
        leftPct: leftPct,
        rightPct: rightPct,
        winner: winner,
        isBalanced: isBalanced
      };
    }

    var baseType =
      dimensionResults.EI.winner +
      dimensionResults.SN.winner +
      dimensionResults.TF.winner +
      dimensionResults.JP.winner;
    var aoWinner = dimensionResults.AO.winner;
    var chWinner = dimensionResults.CH.winner;
    var fullCode = baseType + '-' + aoWinner + '-' + chWinner;

    return {
      version: 1,
      completedAt: new Date().toISOString(),
      code: fullCode,
      baseType: baseType,
      suffixes: [aoWinner, chWinner],
      dimensions: dimensionResults,
      answers: answers.slice()
    };
  }

  /**
   * 組合適合複製分享的結果摘要文字
   */
  function formatCopyText(result, types, suffixes, dimensions) {
    var P64Ref = root.P64 || {};
    var typeMap = types || P64Ref.TYPES || {};
    var suffixMap = suffixes || P64Ref.SUFFIXES || {};
    var dimList = dimensions || P64Ref.DIMENSIONS || [];

    var baseInfo = typeMap[result.baseType] || { title: result.baseType, tagline: '' };
    var aoInfo = suffixMap[result.suffixes[0]] || { label: result.suffixes[0] };
    var chInfo = suffixMap[result.suffixes[1]] || { label: result.suffixes[1] };

    var lines = [
      '【星軌心譜｜64 型人格測驗結果】',
      '類型代碼：' + result.code,
      '專屬稱號：' + baseInfo.title + '（' + aoInfo.label + ' · ' + chInfo.label + '）',
      baseInfo.tagline ? '一句話畫像：' + baseInfo.tagline : '',
      '',
      '六維度傾向：'
    ];

    for (var i = 0; i < dimList.length; i += 1) {
      var dim = dimList[i];
      var stat = result.dimensions[dim.key];
      if (!stat) {
        continue;
      }
      lines.push(
        '・' + dim.name + '：' +
        stat.leftLabel + '(' + stat.leftCode + ') ' + stat.leftPct + '% ／ ' +
        stat.rightLabel + '(' + stat.rightCode + ') ' + stat.rightPct + '%'
      );
    }

    return lines.filter(function (line) {
      return line !== null && line !== undefined;
    }).join('\n');
  }

  function validateSavedResult(data, types) {
    if (!data || typeof data !== 'object') {
      return false;
    }
    if (data.version !== 1 || typeof data.code !== 'string' || typeof data.baseType !== 'string') {
      return false;
    }
    if (!Array.isArray(data.suffixes) || data.suffixes.length !== 2) {
      return false;
    }
    if (!data.dimensions || typeof data.dimensions !== 'object') {
      return false;
    }
    if (types && !types[data.baseType]) {
      return false;
    }
    var requiredKeys = ['EI', 'SN', 'TF', 'JP', 'AO', 'CH'];
    for (var i = 0; i < requiredKeys.length; i += 1) {
      var item = data.dimensions[requiredKeys[i]];
      if (!item || typeof item.leftPct !== 'number' || typeof item.rightPct !== 'number') {
        return false;
      }
    }
    return true;
  }

  var P64 = root.P64 = root.P64 || {};
  P64.STORAGE_KEY = STORAGE_KEY;
  P64.calculateResult = calculateResult;
  P64.formatCopyText = formatCopyText;
  P64.validateSavedResult = validateSavedResult;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      STORAGE_KEY: STORAGE_KEY,
      calculateResult: calculateResult,
      formatCopyText: formatCopyText,
      validateSavedResult: validateSavedResult
    };
  }

  // 以下為瀏覽器介面控制邏輯，於 Node 環境中略過執行
  if (typeof document === 'undefined') {
    return;
  }

  function initBrowserApp() {
    var QUESTIONS = P64.QUESTIONS || [];
    var DIMENSIONS = P64.DIMENSIONS || [];
    var TYPES = P64.TYPES || {};
    var GROUPS = P64.GROUPS || {};
    var SUFFIXES = P64.SUFFIXES || {};
    var CONTENT = P64.CONTENT || {};
    var COGNITIVE_FUNCTIONS = P64.COGNITIVE_FUNCTIONS || {};
    var SUFFIX_MODIFIERS = P64.SUFFIX_MODIFIERS || {};
    var SUFFIX_COMBOS = P64.SUFFIX_COMBOS || {};
    var MATCH_RULES = P64.MATCH_RULES || [];

    var state = {
      answers: new Array(QUESTIONS.length).fill(null),
      currentIndex: 0,
      advanceTimer: null,
      toastTimer: null,
      currentResult: null
    };

    var els = {
      brandLink: document.getElementById('brand-link'),
      viewHome: document.getElementById('view-home'),
      viewQuiz: document.getElementById('view-quiz'),
      viewResult: document.getElementById('view-result'),
      btnStart: document.getElementById('btn-start'),
      savedCard: document.getElementById('saved-result-card'),
      savedCode: document.getElementById('saved-result-code'),
      savedTitle: document.getElementById('saved-result-title'),
      savedMeta: document.getElementById('saved-result-meta'),
      btnViewLast: document.getElementById('btn-view-last'),
      dimensionsGrid: document.getElementById('dimensions-grid'),

      btnQuitQuiz: document.getElementById('btn-quit-quiz'),
      quizCounter: document.getElementById('quiz-counter'),
      quizPercent: document.getElementById('quiz-percent'),
      quizProgressBar: document.getElementById('quiz-progressbar'),
      quizProgressFill: document.getElementById('quiz-progress-fill'),
      questionBadge: document.getElementById('question-badge'),
      questionText: document.getElementById('question-text'),
      optionsList: document.getElementById('options-list'),
      btnPrev: document.getElementById('btn-prev'),
      btnNext: document.getElementById('btn-next'),
      quizAnsweredNote: document.getElementById('quiz-answered-note'),

      resultEmblem: document.getElementById('result-emblem'),
      resultGroup: document.getElementById('result-group'),
      resultAoPill: document.getElementById('result-ao-pill'),
      resultChPill: document.getElementById('result-ch-pill'),
      resultCode: document.getElementById('result-code'),
      resultTitle: document.getElementById('result-title'),
      resultTagline: document.getElementById('result-tagline'),
      resultShortIntro: document.getElementById('result-short-intro'),
      btnCopyResult: document.getElementById('btn-copy-result'),
      btnRetake: document.getElementById('btn-retake'),
      btnHome: document.getElementById('btn-home'),
      resultBars: document.getElementById('result-bars'),

      tabButtons: Array.prototype.slice.call(document.querySelectorAll('.tab-btn')),
      tabPanels: Array.prototype.slice.call(document.querySelectorAll('.tab-panel')),
      portraitSummaryText: document.getElementById('portrait-summary-text'),
      portraitExtraBox: document.getElementById('portrait-extra-box'),
      portraitExtraText: document.getElementById('portrait-extra-text'),
      portraitComboCard: document.getElementById('portrait-combo-card'),
      portraitComboBadge: document.getElementById('portrait-combo-badge'),
      portraitComboTitle: document.getElementById('portrait-combo-title'),
      portraitComboDesc: document.getElementById('portrait-combo-desc'),
      suffixAoBadge: document.getElementById('suffix-ao-badge'),
      suffixAoDesc: document.getElementById('suffix-ao-desc'),
      suffixChBadge: document.getElementById('suffix-ch-badge'),
      suffixChDesc: document.getElementById('suffix-ch-desc'),
      portraitStrengths: document.getElementById('portrait-strengths'),
      portraitBlindspots: document.getElementById('portrait-blindspots'),
      jungContent: document.getElementById('jung-content'),
      careerContent: document.getElementById('career-content'),
      loveContent: document.getElementById('love-content'),

      toast: document.getElementById('toast')
    };

    function showToast(message) {
      if (!els.toast) {
        return;
      }
      if (state.toastTimer) {
        clearTimeout(state.toastTimer);
      }
      els.toast.textContent = message;
      els.toast.hidden = false;
      state.toastTimer = setTimeout(function () {
        els.toast.hidden = true;
      }, 2600);
    }

    function switchView(viewName) {
      var map = {
        home: els.viewHome,
        quiz: els.viewQuiz,
        result: els.viewResult
      };

      Object.keys(map).forEach(function (key) {
        var el = map[key];
        var active = key === viewName;
        el.hidden = !active;
        el.classList.toggle('is-active', active);
      });

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function loadSavedResult() {
      try {
        var raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return null;
        }
        var parsed = JSON.parse(raw);
        if (!validateSavedResult(parsed, TYPES)) {
          return null;
        }
        return parsed;
      } catch (err) {
        return null;
      }
    }

    function saveResult(result) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      } catch (err) {
        // 若處於無痕或限制儲存空間環境，仍可正常顯示當前結果
      }
    }

    function formatDateTime(isoString) {
      if (!isoString) {
        return '';
      }
      var date = new Date(isoString);
      if (isNaN(date.getTime())) {
        return '';
      }
      var y = date.getFullYear();
      var m = String(date.getMonth() + 1).padStart(2, '0');
      var d = String(date.getDate()).padStart(2, '0');
      var hh = String(date.getHours()).padStart(2, '0');
      var mm = String(date.getMinutes()).padStart(2, '0');
      return y + '/' + m + '/' + d + ' ' + hh + ':' + mm;
    }

    function renderHomeDimensions() {
      if (!els.dimensionsGrid) {
        return;
      }
      els.dimensionsGrid.innerHTML = '';

      DIMENSIONS.forEach(function (dim) {
        var card = document.createElement('article');
        card.className = 'glass-card dim-card';

        var header = document.createElement('div');
        header.className = 'dim-card__header';

        var title = document.createElement('h3');
        title.className = 'dim-card__name';
        title.textContent = dim.name;

        var pair = document.createElement('span');
        pair.className = 'dim-card__pair';
        pair.textContent = dim.left.code + ' / ' + dim.right.code;

        header.appendChild(title);
        header.appendChild(pair);

        var summary = document.createElement('p');
        summary.className = 'dim-card__summary';
        summary.textContent = dim.summary;

        var poles = document.createElement('div');
        poles.className = 'dim-poles';

        [
          { side: dim.left, color: dim.colorLeft },
          { side: dim.right, color: dim.colorRight }
        ].forEach(function (entry) {
          var pole = document.createElement('div');
          pole.className = 'dim-pole';

          var poleHead = document.createElement('div');
          poleHead.className = 'dim-pole__head';

          var badge = document.createElement('span');
          badge.className = 'dim-badge';
          badge.style.backgroundColor = entry.color;
          badge.textContent = entry.side.code;

          var label = document.createElement('span');
          label.className = 'dim-pole__label';
          label.textContent = entry.side.label;

          poleHead.appendChild(badge);
          poleHead.appendChild(label);

          var desc = document.createElement('p');
          desc.className = 'dim-pole__desc';
          desc.textContent = entry.side.desc;

          pole.appendChild(poleHead);
          pole.appendChild(desc);
          poles.appendChild(pole);
        });

        card.appendChild(header);
        card.appendChild(summary);
        card.appendChild(poles);
        els.dimensionsGrid.appendChild(card);
      });
    }

    function refreshSavedBanner() {
      var saved = loadSavedResult();
      if (!saved) {
        els.savedCard.hidden = true;
        return;
      }
      var typeInfo = TYPES[saved.baseType];
      var aoInfo = SUFFIXES[saved.suffixes[0]];
      var chInfo = SUFFIXES[saved.suffixes[1]];

      els.savedCode.textContent = saved.code;
      els.savedTitle.textContent = typeInfo
        ? typeInfo.title + '（' + (aoInfo ? aoInfo.label : saved.suffixes[0]) + ' · ' + (chInfo ? chInfo.label : saved.suffixes[1]) + '）'
        : saved.baseType;

      var timeText = formatDateTime(saved.completedAt);
      els.savedMeta.textContent = timeText ? '完成時間：' + timeText : '已保存於此瀏覽器';
      els.savedCard.hidden = false;
    }

    function countAnswered() {
      var count = 0;
      for (var i = 0; i < state.answers.length; i += 1) {
        if (state.answers[i] !== null) {
          count += 1;
        }
      }
      return count;
    }

    function renderQuestion() {
      var total = QUESTIONS.length;
      var q = QUESTIONS[state.currentIndex];
      var currentAns = state.answers[state.currentIndex];
      var answered = countAnswered();
      var pct = Math.round((answered / total) * 100);

      els.quizCounter.textContent = '第 ' + (state.currentIndex + 1) + ' / ' + total + ' 題';
      els.quizPercent.textContent = '已完成 ' + pct + '%';
      els.quizProgressBar.setAttribute('aria-valuenow', String(pct));
      els.quizProgressFill.style.width = pct + '%';

      els.questionBadge.textContent = '題目 ' + String(state.currentIndex + 1).padStart(2, '0');
      els.questionText.textContent = q.text;

      var optionBtns = els.optionsList.querySelectorAll('.option-btn');
      Array.prototype.forEach.call(optionBtns, function (btn) {
        var val = Number(btn.getAttribute('data-value'));
        var selected = val === currentAns;
        btn.classList.toggle('is-selected', selected);
        btn.setAttribute('aria-checked', selected ? 'true' : 'false');
      });

      els.btnPrev.disabled = state.currentIndex === 0;
      var canGoNext = currentAns !== null && state.currentIndex < total - 1;
      els.btnNext.hidden = !canGoNext;

      if (currentAns !== null) {
        els.quizAnsweredNote.textContent = '已記錄選擇，可重選修改或前往下一題';
      } else {
        els.quizAnsweredNote.textContent = '點選選項將自動前往下一題';
      }
    }

    function startQuiz() {
      if (state.advanceTimer) {
        clearTimeout(state.advanceTimer);
        state.advanceTimer = null;
      }
      state.answers = new Array(QUESTIONS.length).fill(null);
      state.currentIndex = 0;
      switchView('quiz');
      renderQuestion();
    }

    function handleAnswerSelect(value) {
      if (state.advanceTimer) {
        clearTimeout(state.advanceTimer);
        state.advanceTimer = null;
      }

      state.answers[state.currentIndex] = value;
      renderQuestion();

      var isLast = state.currentIndex === QUESTIONS.length - 1;
      state.advanceTimer = setTimeout(function () {
        state.advanceTimer = null;
        if (!isLast) {
          state.currentIndex += 1;
          renderQuestion();
          return;
        }

        // 防漏答檢查：若前面曾跳題或未填，跳回第一題漏答題目
        var firstMissing = state.answers.findIndex(function (v) {
          return v === null;
        });
        if (firstMissing !== -1) {
          state.currentIndex = firstMissing;
          renderQuestion();
          showToast('尚有題目未作答，已帶你回到第 ' + (firstMissing + 1) + ' 題');
          return;
        }

        var result = calculateResult(state.answers, QUESTIONS, DIMENSIONS);
        state.currentResult = result;
        saveResult(result);
        refreshSavedBanner();
        renderResult(result);
        switchView('result');
      }, 180);
    }

    function buildConstellationSvg(result, accentColor) {
      var cx = 60;
      var cy = 60;
      var maxR = 42;
      var minR = 14;
      var keys = ['EI', 'SN', 'TF', 'JP', 'AO', 'CH'];
      var points = [];
      var vertexDots = [];

      for (var i = 0; i < keys.length; i += 1) {
        var dim = result.dimensions[keys[i]];
        var dominantPct = dim ? Math.max(dim.leftPct, dim.rightPct) : 50;
        var ratio = (dominantPct - 50) / 50; // 0..1
        var r = minR + ratio * (maxR - minR);
        var angle = (-90 + i * 60) * (Math.PI / 180);
        var x = (cx + r * Math.cos(angle)).toFixed(1);
        var y = (cy + r * Math.sin(angle)).toFixed(1);
        points.push(x + ',' + y);

        var ox = (cx + maxR * Math.cos(angle)).toFixed(1);
        var oy = (cy + maxR * Math.sin(angle)).toFixed(1);
        vertexDots.push({ x: x, y: y, ox: ox, oy: oy });
      }

      var axesLines = vertexDots.map(function (pt) {
        return '<line x1="' + cx + '" y1="' + cy + '" x2="' + pt.ox + '" y2="' + pt.oy + '" stroke="rgba(148,163,184,0.28)" stroke-width="1"/>';
      }).join('');

      var dotsMarkup = vertexDots.map(function (pt) {
        return '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="3.2" fill="#f8fafc" stroke="' + accentColor + '" stroke-width="1.5"/>';
      }).join('');

      return (
        '<svg viewBox="0 0 120 120" fill="none">' +
          '<circle cx="60" cy="60" r="46" stroke="rgba(148,163,184,0.18)" stroke-width="1" stroke-dasharray="3 4"/>' +
          '<circle cx="60" cy="60" r="28" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>' +
          axesLines +
          '<polygon points="' + points.join(' ') + '" fill="' + accentColor + '" fill-opacity="0.24" stroke="' + accentColor + '" stroke-width="2"/>' +
          dotsMarkup +
          '<circle cx="60" cy="60" r="3" fill="#38bdf8"/>' +
        '</svg>'
      );
    }

    function activateTab(tabKey) {
      els.tabButtons.forEach(function (btn) {
        var isMatch = btn.getAttribute('data-tab') === tabKey;
        btn.classList.toggle('is-active', isMatch);
        btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });

      els.tabPanels.forEach(function (panel) {
        var isMatch = panel.id === 'panel-' + tabKey;
        panel.hidden = !isMatch;
        panel.classList.toggle('is-active', isMatch);
      });
    }

    function createEl(tag, className, text) {
      var el = document.createElement(tag);
      if (className) {
        el.className = className;
      }
      if (text !== undefined && text !== null) {
        el.textContent = text;
      }
      return el;
    }

    var ICONS = {
      orbit: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" fill="currentColor"/><ellipse cx="12" cy="12" rx="9.5" ry="4.4" transform="rotate(-28 12 12)" stroke="currentColor" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="9.5" ry="4.4" transform="rotate(34 12 12)" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="2.5 2"/></svg>',
      pulse: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.5L19.5 8.2V15.8L12 20.5L4.5 15.8V8.2L12 3.5Z" stroke="currentColor" stroke-width="1.6"/><path d="M7.5 12.5H10L11.5 9.2L13.5 15L15 12.5H16.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      compass: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6"/><polygon points="15.5,8.5 13.4,13.4 8.5,15.5 10.6,10.6" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="currentColor" fill-opacity="0.2"/></svg>',
      briefcase: '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="7" width="17" height="12.5" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M8.5 7V5.5C8.5 4.4 9.4 3.5 10.5 3.5H13.5C14.6 3.5 15.5 4.4 15.5 5.5V7" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 12H20.5" stroke="currentColor" stroke-opacity="0.6" stroke-width="1.5"/></svg>',
      alert: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 4L20.5 19H3.5L12 4Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 10V13.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1" fill="currentColor"/></svg>',
      twinStars: '<svg viewBox="0 0 24 24" fill="none"><circle cx="9.2" cy="12" r="5.5" stroke="currentColor" stroke-width="1.6"/><circle cx="14.8" cy="12" r="5.5" stroke="currentColor" stroke-opacity="0.7" stroke-width="1.6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
      spark: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.5L14 9.5L20 11.5L14 13.5L12 19.5L10 13.5L4 11.5L10 9.5L12 3.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="18.5" cy="5.5" r="1.3" fill="currentColor"/></svg>',
      bridge: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 16C6.5 9.5 17.5 9.5 20 16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M7.5 12.2V17M12 11V17M16.5 12.2V17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="6.5" r="1.6" fill="currentColor"/></svg>',
      tune: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" stroke-opacity="0.55" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15.5" cy="12" r="2.2" fill="currentColor"/><circle cx="10.5" cy="17" r="2.2" fill="currentColor"/></svg>'
    };

    function createIconBadge(iconKey, toneClass) {
      var span = createEl('span', 'icon-badge icon-badge--' + (toneClass || 'cyan'));
      span.setAttribute('aria-hidden', 'true');
      span.innerHTML = ICONS[iconKey] || ICONS.orbit;
      return span;
    }

    function createIntroBanner(iconKey, toneClass, eyebrow, title, desc) {
      var banner = createEl('div', 'panel-intro-banner panel-intro-banner--' + toneClass);
      var iconWrap = createIconBadge(iconKey, toneClass);
      iconWrap.classList.add('icon-badge--lg');
      var body = createEl('div', 'panel-intro-banner__body');
      body.appendChild(createEl('span', 'panel-intro-banner__eyebrow', eyebrow));
      body.appendChild(createEl('h3', 'panel-intro-banner__title', title));
      body.appendChild(createEl('p', 'panel-intro-banner__desc', desc));
      banner.appendChild(iconWrap);
      banner.appendChild(body);
      return banner;
    }

    function createModifierBand(headingText, aoMod, chMod, sectionKey) {
      var wrap = createEl('div', 'modifier-band');
      var head = createEl('div', 'panel-heading-row');
      head.appendChild(createIconBadge('tune', 'cyan'));
      head.appendChild(createEl('h4', 'panel-heading panel-heading--sm', headingText));
      wrap.appendChild(head);

      var grid = createEl('div', 'modifier-grid');
      [aoMod, chMod].forEach(function (mod) {
        if (!mod || !mod[sectionKey]) {
          return;
        }
        var data = mod[sectionKey];
        var card = createEl('article', 'modifier-card modifier-card--' + mod.code.toLowerCase());
        var tag = createEl('span', 'modifier-card__tag', data.tag);
        card.appendChild(tag);
        card.appendChild(createEl('h5', 'modifier-card__title', data.title));
        card.appendChild(createEl('p', 'modifier-card__desc', data.desc));
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
      return wrap;
    }

    function createBulletBox(iconKey, toneClass, title, items, itemRenderer) {
      var box = createEl('section', 'insight-card insight-card--' + toneClass);
      var head = createEl('div', 'panel-heading-row');
      head.appendChild(createIconBadge(iconKey, toneClass));
      head.appendChild(createEl('h4', 'panel-heading', title));
      box.appendChild(head);

      var list = createEl('ul', 'insight-list');
      items.forEach(function (item) {
        list.appendChild(itemRenderer(item));
      });
      box.appendChild(list);
      return box;
    }

    function computeFunctionStrength(fnCode, idx, baseStrength, result) {
      var ranges = [
        [86, 97],
        [70, 82],
        [46, 60],
        [20, 34]
      ];
      var bounds = ranges[idx] || [20, 95];
      var axisPct = 50;
      if (result && result.dimensions) {
        if ((fnCode === 'Si' || fnCode === 'Se') && result.dimensions.SN) {
          axisPct = result.dimensions.SN.leftPct;
        } else if ((fnCode === 'Ni' || fnCode === 'Ne') && result.dimensions.SN) {
          axisPct = result.dimensions.SN.rightPct;
        } else if ((fnCode === 'Ti' || fnCode === 'Te') && result.dimensions.TF) {
          axisPct = result.dimensions.TF.leftPct;
        } else if ((fnCode === 'Fi' || fnCode === 'Fe') && result.dimensions.TF) {
          axisPct = result.dimensions.TF.rightPct;
        }
      }
      var delta = Math.round(((axisPct - 50) / 50) * 4);
      var raw = baseStrength + delta;
      return Math.max(bounds[0], Math.min(bounds[1], raw));
    }

    function renderPortraitTab(result, baseInfo, groupInfo, aoInfo, chInfo, typeContent, aoMod, chMod) {
      if (baseInfo) {
        els.portraitSummaryText.textContent =
          baseInfo.summary +
          (groupInfo ? ' 作為「' + groupInfo.name + '」一員，你天然帶著「' + groupInfo.desc + '」的底色。' : '');

        els.portraitStrengths.innerHTML = '';
        baseInfo.strengths.forEach(function (item) {
          var li = document.createElement('li');
          li.appendChild(createEl('strong', '', item.title));
          li.appendChild(createEl('span', '', item.desc));
          els.portraitStrengths.appendChild(li);
        });

        els.portraitBlindspots.innerHTML = '';
        baseInfo.blindSpots.forEach(function (item) {
          var li = document.createElement('li');
          li.appendChild(createEl('strong', '', item.title));
          li.appendChild(createEl('span', '', item.desc));
          els.portraitBlindspots.appendChild(li);
        });
      }

      if (els.portraitExtraBox && els.portraitExtraText) {
        var extraText = typeContent && typeContent.portraitExtra ? typeContent.portraitExtra : '';
        els.portraitExtraText.textContent = extraText;
        els.portraitExtraBox.hidden = !extraText;
      }

      var comboKey = (result.suffixes[0] || '') + (result.suffixes[1] || '');
      var comboInfo = SUFFIX_COMBOS[comboKey];
      if (els.portraitComboCard && comboInfo) {
        els.portraitComboBadge.textContent = result.code + ' 專屬微調';
        els.portraitComboTitle.textContent = comboInfo.title;
        els.portraitComboDesc.textContent = comboInfo.desc;
        els.portraitComboCard.hidden = false;
      } else if (els.portraitComboCard) {
        els.portraitComboCard.hidden = true;
      }

      if (aoInfo) {
        els.suffixAoBadge.textContent = aoInfo.badge;
        els.suffixAoDesc.textContent = aoMod && aoMod.portrait ? aoMod.portrait : aoInfo.shortDesc;
      }
      if (chInfo) {
        els.suffixChBadge.textContent = chInfo.badge;
        els.suffixChDesc.textContent = chMod && chMod.portrait ? chMod.portrait : chInfo.shortDesc;
      }
    }

    function renderJungTab(result, baseInfo, typeContent, aoMod, chMod) {
      if (!els.jungContent || !typeContent || !typeContent.jung) {
        return;
      }
      els.jungContent.innerHTML = '';
      var jung = typeContent.jung;

      els.jungContent.appendChild(
        createIntroBanner(
          'orbit',
          'violet',
          '榮格認知功能堆疊',
          result.baseType + ' 專屬四階心智順序',
          '依你的核心性格軸線排序主導、輔助、第三與劣勢功能，顯示平時最仰賴的思維通道與壓力切換點。'
        )
      );

      // 功能順序膠囊鏈
      var chainCard = createEl('div', 'jung-chain');
      jung.stack.forEach(function (item, idx) {
        var fnMeta = COGNITIVE_FUNCTIONS[item.fn] || { code: item.fn, name: '', color: '#8b5cf6' };
        var chip = createEl('div', 'jung-chain__chip');
        var dot = createEl('span', 'jung-chain__dot');
        dot.style.backgroundColor = fnMeta.color;
        chip.appendChild(dot);
        chip.appendChild(createEl('strong', 'jung-chain__code', item.fn));
        chip.appendChild(createEl('span', 'jung-chain__role', item.role.replace('功能', '')));
        chainCard.appendChild(chip);

        if (idx < jung.stack.length - 1) {
          chainCard.appendChild(createEl('span', 'jung-chain__arrow', '→'));
        }
      });
      els.jungContent.appendChild(chainCard);

      // 四階功能強弱條形圖卡
      var stackList = createEl('div', 'jung-stack-list');
      jung.stack.forEach(function (item, idx) {
        var fnMeta = COGNITIVE_FUNCTIONS[item.fn] || { code: item.fn, name: item.fn, attitude: '', color: '#8b5cf6', brief: '' };
        var strength = computeFunctionStrength(item.fn, idx, item.baseStrength, result);

        var card = createEl('article', 'jung-card jung-card--' + item.roleKey);
        var top = createEl('div', 'jung-card__top');

        var identity = createEl('div', 'jung-card__identity');
        var orb = createEl('span', 'jung-orb', item.fn);
        orb.style.borderColor = fnMeta.color;
        orb.style.color = fnMeta.color;
        orb.style.boxShadow = '0 0 18px ' + fnMeta.color + '33';

        var titleWrap = createEl('div', 'jung-card__titles');
        var titleRow = createEl('div', 'jung-card__name-row');
        titleRow.appendChild(createEl('h4', 'jung-card__name', fnMeta.name));
        if (fnMeta.attitude) {
          titleRow.appendChild(createEl('span', 'jung-card__attitude', fnMeta.attitude));
        }
        titleWrap.appendChild(titleRow);
        titleWrap.appendChild(createEl('span', 'jung-card__brief', fnMeta.brief));

        identity.appendChild(orb);
        identity.appendChild(titleWrap);

        var meterMeta = createEl('div', 'jung-card__meta');
        meterMeta.appendChild(createEl('span', 'jung-role-pill jung-role-pill--' + item.roleKey, item.role));
        meterMeta.appendChild(createEl('span', 'jung-score-num', strength + '%'));

        top.appendChild(identity);
        top.appendChild(meterMeta);

        var barTrack = createEl('div', 'jung-bar-track');
        barTrack.setAttribute('role', 'progressbar');
        barTrack.setAttribute('aria-valuemin', '0');
        barTrack.setAttribute('aria-valuemax', '100');
        barTrack.setAttribute('aria-valuenow', String(strength));

        var barFill = createEl('div', 'jung-bar-fill');
        barFill.style.width = strength + '%';
        barFill.style.background = 'linear-gradient(90deg, ' + fnMeta.color + 'cc 0%, ' + fnMeta.color + ' 100%)';
        barTrack.appendChild(barFill);

        var expr = createEl('p', 'jung-card__expr', item.expr);

        card.appendChild(top);
        card.appendChild(barTrack);
        card.appendChild(expr);
        stackList.appendChild(card);
      });
      els.jungContent.appendChild(stackList);

      // 劣勢功能壓力狀態卡
      var stress = jung.stress;
      var inferiorFn = jung.stack[3] ? jung.stack[3].fn : '';
      var stressCard = createEl('section', 'stress-card');
      var stressHead = createEl('div', 'panel-heading-row');
      stressHead.appendChild(createIconBadge('alert', 'rose'));
      var stressTitleBox = createEl('div', 'stress-card__head-text');
      stressTitleBox.appendChild(createEl('span', 'stress-card__eyebrow', '壓力狀態 · 劣勢功能 ' + inferiorFn + ' 反噬訊號'));
      stressTitleBox.appendChild(createEl('h4', 'stress-card__title', stress.title));
      stressHead.appendChild(stressTitleBox);
      stressCard.appendChild(stressHead);
      stressCard.appendChild(createEl('p', 'stress-card__trigger', '常見觸發情境：' + stress.trigger));
      stressCard.appendChild(createEl('p', 'stress-card__desc', stress.desc));
      els.jungContent.appendChild(stressCard);

      // 後綴對八維節奏的微調
      if (aoMod || chMod) {
        var modWrap = createEl('div', 'modifier-band');
        var modHead = createEl('div', 'panel-heading-row');
        modHead.appendChild(createIconBadge('tune', 'cyan'));
        modHead.appendChild(createEl('h4', 'panel-heading panel-heading--sm', result.code + ' 認知節奏後綴微調'));
        modWrap.appendChild(modHead);

        var modGrid = createEl('div', 'modifier-grid');
        [aoMod, chMod].forEach(function (mod) {
          if (!mod) {
            return;
          }
          var card = createEl('article', 'modifier-card modifier-card--' + mod.code.toLowerCase());
          card.appendChild(createEl('span', 'modifier-card__tag', mod.badge));
          card.appendChild(createEl('p', 'modifier-card__desc', mod.jung));
          modGrid.appendChild(card);
        });
        modWrap.appendChild(modGrid);
        els.jungContent.appendChild(modWrap);
      }
    }

    function renderCareerTab(result, baseInfo, typeContent, aoMod, chMod) {
      if (!els.careerContent || !typeContent || !typeContent.career) {
        return;
      }
      els.careerContent.innerHTML = '';
      var career = typeContent.career;

      els.careerContent.appendChild(
        createIntroBanner(
          'compass',
          'teal',
          '職場與學習定位',
          (baseInfo ? baseInfo.title : result.baseType) + ' 的主場優勢',
          career.summary
        )
      );

      // 適合角色 3 卡
      var rolesSection = createEl('section', 'sub-section');
      var rolesHead = createEl('div', 'panel-heading-row');
      rolesHead.appendChild(createIconBadge('briefcase', 'cyan'));
      rolesHead.appendChild(createEl('h4', 'panel-heading', '最適合發光的角色方向'));
      rolesSection.appendChild(rolesHead);

      var rolesGrid = createEl('div', 'career-roles-grid');
      career.roles.forEach(function (role, idx) {
        var card = createEl('article', 'role-card');
        card.appendChild(createEl('span', 'role-card__num', '0' + (idx + 1)));
        card.appendChild(createEl('h5', 'role-card__name', role.name));
        card.appendChild(createEl('p', 'role-card__why', role.why));
        rolesGrid.appendChild(card);
      });
      rolesSection.appendChild(rolesGrid);
      els.careerContent.appendChild(rolesSection);

      // 工作風格 & 注意位雙欄卡
      var dualGrid = createEl('div', 'insight-grid');
      dualGrid.appendChild(
        createBulletBox('spark', 'emerald', '日常工作風格', career.style, function (item) {
          var li = document.createElement('li');
          li.appendChild(createEl('strong', '', item.title));
          li.appendChild(createEl('span', '', item.desc));
          return li;
        })
      );
      dualGrid.appendChild(
        createBulletBox('alert', 'amber', '協作注意位', career.watchouts, function (item) {
          var li = document.createElement('li');
          li.appendChild(createEl('strong', '', item.title));
          li.appendChild(createEl('span', '', item.desc));
          return li;
        })
      );
      els.careerContent.appendChild(dualGrid);

      // 64 型後綴職場風格微調
      els.careerContent.appendChild(
        createModifierBand(result.code + ' 職場節奏與互動溫度', aoMod, chMod, 'career')
      );
    }

    function renderLoveTab(result, baseInfo, typeContent, aoMod, chMod) {
      if (!els.loveContent || !typeContent || !typeContent.love) {
        return;
      }
      els.loveContent.innerHTML = '';
      var love = typeContent.love;

      els.loveContent.appendChild(
        createIntroBanner(
          'twinStars',
          'pink',
          '親密關係星軌',
          (baseInfo ? baseInfo.title : result.baseType) + ' 的戀愛寫照',
          love.summary
        )
      );

      // 相處模式 / 心動位 / 磨合位三張分色卡
      var loveGrid = createEl('div', 'insight-grid insight-grid--three');
      var renderTraitItem = function (item) {
        var li = document.createElement('li');
        li.appendChild(createEl('strong', '', item.title));
        li.appendChild(createEl('span', '', item.desc));
        return li;
      };
      loveGrid.appendChild(createBulletBox('orbit', 'cyan', '相處模式', love.pattern, renderTraitItem));
      loveGrid.appendChild(createBulletBox('spark', 'pink', '心動訊號', love.sparks, renderTraitItem));
      loveGrid.appendChild(createBulletBox('bridge', 'amber', '磨合關鍵位', love.friction, renderTraitItem));
      els.loveContent.appendChild(loveGrid);

      // 64 型後綴戀愛風格微調（A/O + C溫暖/H高冷）
      els.loveContent.appendChild(
        createModifierBand(result.code + ' 戀愛節奏與情感溫度', aoMod, chMod, 'love')
      );

      // 系統化星軌戀愛配對推薦
      var matchSection = createEl('section', 'sub-section match-section');
      var matchHead = createEl('div', 'panel-heading-row');
      matchHead.appendChild(createIconBadge('twinStars', 'violet'));
      var matchTitleWrap = createEl('div', 'match-section__head-text');
      matchTitleWrap.appendChild(createEl('h4', 'panel-heading', '星軌戀愛配對推薦'));
      matchTitleWrap.appendChild(
        createEl(
          'p',
          'match-section__rule-note',
          '依系統化互補原則推導：結合認知頻道同頻（黃金互補）、氣場節奏呼應（靈魂共振）與視角鏡像激盪（跨維啟發）。'
        )
      );
      matchHead.appendChild(matchTitleWrap);
      matchSection.appendChild(matchHead);

      var matchGrid = createEl('div', 'match-grid');
      love.matches.forEach(function (match) {
        var targetInfo = TYPES[match.code] || { code: match.code, title: match.code, group: '' };
        var targetGroup = GROUPS[targetInfo.group];
        var glowColor = targetGroup ? targetGroup.color : '#a78bfa';

        var card = createEl('article', 'match-card');
        card.style.setProperty('--match-accent', glowColor);

        var top = createEl('div', 'match-card__top');
        var codeBox = createEl('div', 'match-card__identity');
        codeBox.appendChild(createEl('span', 'match-card__code', match.code));
        codeBox.appendChild(createEl('span', 'match-card__title', targetInfo.title));

        var relPill = createEl('span', 'match-card__rel', match.relation);
        top.appendChild(codeBox);
        top.appendChild(relPill);

        var metaRow = createEl('div', 'match-card__meta');
        if (targetGroup) {
          var groupChip = createEl('span', 'match-card__group', targetGroup.name);
          groupChip.style.color = glowColor;
          groupChip.style.borderColor = glowColor + '55';
          metaRow.appendChild(groupChip);
        }
        metaRow.appendChild(createEl('span', 'match-card__axes', match.axes));

        var reason = createEl('p', 'match-card__reason', match.reason);

        card.appendChild(top);
        card.appendChild(metaRow);
        card.appendChild(reason);
        matchGrid.appendChild(card);
      });
      matchSection.appendChild(matchGrid);
      els.loveContent.appendChild(matchSection);

      if (MATCH_RULES.length > 0) {
        var rulesFoot = createEl('div', 'match-rules-legend');
        MATCH_RULES.forEach(function (rule) {
          var pill = createEl('span', 'match-rule-chip');
          pill.appendChild(createEl('strong', '', rule.label));
          pill.appendChild(createEl('span', '', '：' + rule.desc));
          rulesFoot.appendChild(pill);
        });
        els.loveContent.appendChild(rulesFoot);
      }
    }

    function renderResult(result) {
      state.currentResult = result;
      var baseInfo = TYPES[result.baseType];
      var groupInfo = baseInfo ? GROUPS[baseInfo.group] : null;
      var aoCode = result.suffixes[0];
      var chCode = result.suffixes[1];
      var aoInfo = SUFFIXES[aoCode];
      var chInfo = SUFFIXES[chCode];
      var typeContent = CONTENT[result.baseType];
      var aoMod = SUFFIX_MODIFIERS[aoCode];
      var chMod = SUFFIX_MODIFIERS[chCode];
      var accentColor = groupInfo ? groupInfo.color : '#8b5cf6';

      els.resultEmblem.innerHTML = buildConstellationSvg(result, accentColor);

      els.resultGroup.textContent = groupInfo ? groupInfo.name : '星軌類型';
      els.resultGroup.style.backgroundColor = accentColor;

      els.resultAoPill.textContent = aoInfo ? aoInfo.badge : aoCode;
      els.resultChPill.textContent = chInfo ? chInfo.badge : chCode;

      els.resultCode.textContent = result.code;
      els.resultTitle.textContent = baseInfo
        ? baseInfo.title + '（' + (aoInfo ? aoInfo.label : aoCode) + ' · ' + (chInfo ? chInfo.label : chCode) + '）'
        : result.code;
      els.resultTagline.textContent = baseInfo ? baseInfo.tagline : '';
      els.resultShortIntro.textContent = baseInfo ? baseInfo.summary : '';

      // 渲染六維百分比條
      els.resultBars.innerHTML = '';
      DIMENSIONS.forEach(function (dim) {
        var stat = result.dimensions[dim.key];
        if (!stat) {
          return;
        }

        var row = document.createElement('div');
        row.className = 'bar-row';

        var head = document.createElement('div');
        head.className = 'bar-row__head';

        var nameSpan = document.createElement('span');
        nameSpan.className = 'bar-row__name';
        nameSpan.textContent = dim.name;

        var winnerSpan = document.createElement('span');
        winnerSpan.className = 'bar-row__winner';
        if (stat.isBalanced) {
          winnerSpan.textContent = '雙向均衡 · 判定 ' + stat.winner;
        } else {
          var winLabel = stat.winner === stat.leftCode ? stat.leftLabel : stat.rightLabel;
          var winPct = stat.winner === stat.leftCode ? stat.leftPct : stat.rightPct;
          winnerSpan.textContent = winLabel + ' ' + stat.winner + ' · ' + winPct + '%';
        }

        head.appendChild(nameSpan);
        head.appendChild(winnerSpan);

        var labels = document.createElement('div');
        labels.className = 'bar-row__labels';

        var leftPole = document.createElement('span');
        leftPole.className = 'bar-pole' + (stat.winner === stat.leftCode ? ' is-winner' : '');
        leftPole.textContent = stat.leftLabel + ' ' + stat.leftCode + ' · ' + stat.leftPct + '%';

        var rightPole = document.createElement('span');
        rightPole.className = 'bar-pole' + (stat.winner === stat.rightCode ? ' is-winner' : '');
        rightPole.textContent = stat.rightPct + '% · ' + stat.rightCode + ' ' + stat.rightLabel;

        labels.appendChild(leftPole);
        labels.appendChild(rightPole);

        var track = document.createElement('div');
        track.className = 'bar-track';

        var leftFill = document.createElement('div');
        leftFill.className = 'bar-fill';
        leftFill.style.width = stat.leftPct + '%';
        leftFill.style.background = dim.colorLeft;
        leftFill.style.opacity = stat.winner === stat.leftCode ? '0.95' : '0.35';

        var rightFill = document.createElement('div');
        rightFill.className = 'bar-fill';
        rightFill.style.width = stat.rightPct + '%';
        rightFill.style.background = dim.colorRight;
        rightFill.style.opacity = stat.winner === stat.rightCode ? '0.95' : '0.35';

        track.appendChild(leftFill);
        track.appendChild(rightFill);

        row.appendChild(head);
        row.appendChild(labels);
        row.appendChild(track);
        els.resultBars.appendChild(row);
      });

      // 填充四個分頁真內容
      renderPortraitTab(result, baseInfo, groupInfo, aoInfo, chInfo, typeContent, aoMod, chMod);
      renderJungTab(result, baseInfo, typeContent, aoMod, chMod);
      renderCareerTab(result, baseInfo, typeContent, aoMod, chMod);
      renderLoveTab(result, baseInfo, typeContent, aoMod, chMod);

      activateTab('portrait');
    }

    function copyResultText() {
      if (!state.currentResult) {
        return;
      }
      var text = formatCopyText(state.currentResult, TYPES, SUFFIXES, DIMENSIONS);

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () {
          showToast('已複製完整結果文字，快分享給朋友吧！');
        }).catch(function () {
          fallbackCopy(text);
        });
      } else {
        fallbackCopy(text);
      }
    }

    function fallbackCopy(text) {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        if (ok) {
          showToast('已複製完整結果文字！');
        } else {
          showToast('複製失敗，請手動選取結果文字');
        }
      } catch (err) {
        showToast('瀏覽器未允許自動複製，請手動選取文字');
      }
    }

    // 綁定事件
    els.brandLink.addEventListener('click', function (e) {
      e.preventDefault();
      if (state.advanceTimer) {
        clearTimeout(state.advanceTimer);
        state.advanceTimer = null;
      }
      refreshSavedBanner();
      switchView('home');
    });

    els.btnStart.addEventListener('click', startQuiz);

    els.btnViewLast.addEventListener('click', function () {
      var saved = loadSavedResult();
      if (!saved) {
        refreshSavedBanner();
        showToast('找不到上次測驗紀錄，請先完成測驗');
        return;
      }
      renderResult(saved);
      switchView('result');
    });

    els.btnQuitQuiz.addEventListener('click', function () {
      if (state.advanceTimer) {
        clearTimeout(state.advanceTimer);
        state.advanceTimer = null;
      }
      refreshSavedBanner();
      switchView('home');
    });

    els.optionsList.addEventListener('click', function (e) {
      var btn = e.target.closest('.option-btn');
      if (!btn) {
        return;
      }
      var val = Number(btn.getAttribute('data-value'));
      if (val >= 1 && val <= 5) {
        handleAnswerSelect(val);
      }
    });

    els.btnPrev.addEventListener('click', function () {
      if (state.advanceTimer) {
        clearTimeout(state.advanceTimer);
        state.advanceTimer = null;
      }
      if (state.currentIndex > 0) {
        state.currentIndex -= 1;
        renderQuestion();
      }
    });

    els.btnNext.addEventListener('click', function () {
      if (state.advanceTimer) {
        clearTimeout(state.advanceTimer);
        state.advanceTimer = null;
      }
      if (state.answers[state.currentIndex] !== null && state.currentIndex < QUESTIONS.length - 1) {
        state.currentIndex += 1;
        renderQuestion();
      }
    });

    els.btnCopyResult.addEventListener('click', copyResultText);
    els.btnRetake.addEventListener('click', startQuiz);
    els.btnHome.addEventListener('click', function () {
      refreshSavedBanner();
      switchView('home');
    });

    els.tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateTab(btn.getAttribute('data-tab'));
      });
    });

    document.addEventListener('keydown', function (e) {
      if (els.viewQuiz.hidden) {
        return;
      }
      if (e.key >= '1' && e.key <= '5') {
        handleAnswerSelect(Number(e.key));
      } else if (e.key === 'ArrowLeft' && state.currentIndex > 0) {
        state.currentIndex -= 1;
        renderQuestion();
      }
    });

    // 暴露瀏覽器渲染介面，便於直接測試不同類型與相容性檢查
    P64.renderResult = renderResult;
    P64.showResultView = function (result) {
      if (!validateSavedResult(result, TYPES)) {
        throw new Error('無效的結果資料結構');
      }
      renderResult(result);
      switchView('result');
    };

    // 初始化首頁
    renderHomeDimensions();
    refreshSavedBanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBrowserApp);
  } else {
    initBrowserApp();
  }
})(typeof window !== 'undefined' ? window : globalThis);
