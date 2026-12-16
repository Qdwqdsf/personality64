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
      suffixAoBadge: document.getElementById('suffix-ao-badge'),
      suffixAoDesc: document.getElementById('suffix-ao-desc'),
      suffixChBadge: document.getElementById('suffix-ch-badge'),
      suffixChDesc: document.getElementById('suffix-ch-desc'),
      portraitStrengths: document.getElementById('portrait-strengths'),
      portraitBlindspots: document.getElementById('portrait-blindspots'),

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

    function renderResult(result) {
      state.currentResult = result;
      var baseInfo = TYPES[result.baseType];
      var groupInfo = baseInfo ? GROUPS[baseInfo.group] : null;
      var aoInfo = SUFFIXES[result.suffixes[0]];
      var chInfo = SUFFIXES[result.suffixes[1]];
      var accentColor = groupInfo ? groupInfo.color : '#8b5cf6';

      els.resultEmblem.innerHTML = buildConstellationSvg(result, accentColor);

      els.resultGroup.textContent = groupInfo ? groupInfo.name : '星軌類型';
      els.resultGroup.style.backgroundColor = accentColor;

      els.resultAoPill.textContent = aoInfo ? aoInfo.badge : result.suffixes[0];
      els.resultChPill.textContent = chInfo ? chInfo.badge : result.suffixes[1];

      els.resultCode.textContent = result.code;
      els.resultTitle.textContent = baseInfo
        ? baseInfo.title + '（' + (aoInfo ? aoInfo.label : result.suffixes[0]) + ' · ' + (chInfo ? chInfo.label : result.suffixes[1]) + '）'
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

      // 填充「基本畫像」分頁
      if (baseInfo) {
        els.portraitSummaryText.textContent =
          baseInfo.summary +
          (groupInfo ? ' 作為「' + groupInfo.name + '」一員，你天然帶著「' + groupInfo.desc + '」的底色。' : '');

        els.portraitStrengths.innerHTML = '';
        baseInfo.strengths.forEach(function (item) {
          var li = document.createElement('li');
          var strong = document.createElement('strong');
          strong.textContent = item.title;
          var span = document.createElement('span');
          span.textContent = item.desc;
          li.appendChild(strong);
          li.appendChild(span);
          els.portraitStrengths.appendChild(li);
        });

        els.portraitBlindspots.innerHTML = '';
        baseInfo.blindSpots.forEach(function (item) {
          var li = document.createElement('li');
          var strong = document.createElement('strong');
          strong.textContent = item.title;
          var span = document.createElement('span');
          span.textContent = item.desc;
          li.appendChild(strong);
          li.appendChild(span);
          els.portraitBlindspots.appendChild(li);
        });
      }

      if (aoInfo) {
        els.suffixAoBadge.textContent = aoInfo.badge;
        els.suffixAoDesc.textContent = aoInfo.shortDesc;
      }
      if (chInfo) {
        els.suffixChBadge.textContent = chInfo.badge;
        els.suffixChDesc.textContent = chInfo.shortDesc;
      }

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
