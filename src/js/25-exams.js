/* ============================================================
   The Exam Hall — a three-tier exam browser and paper runner
   ------------------------------------------------------------
   Tier 1: exam type (lesson by lesson / midterm / final term)
   Tier 2: lesson → skill paper
   Tier 3: the paper itself, with instant scoring and review
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.VisionExamData;
  if (!DATA || !DATA.exams || !DATA.exams.length) return;

  var SKILLS = DATA.skills;
  var EXAMS = DATA.exams;
  var BY_ID = {};
  var STORE_KEY = 'vision.exams.v1';
  var DRAFT_KEY = 'vision.exam.drafts.v1';

  EXAMS.forEach(function (exam) {
    BY_ID[exam.id] = exam;
  });

  var TYPE_META = {
    lesson: { label: 'Lesson by lesson', fa: 'درس‌به‌درس', icon: '📚', note: '7 skill papers × 4 lessons' },
    midterm: { label: 'Midterm', fa: 'میان‌ترم', icon: '📝', note: '2 cross-lesson papers' },
    final: { label: 'Final term', fa: 'پایان‌ترم', icon: '🎓', note: '1 comprehensive paper' }
  };

  var LESSON_META = {
    1: { emoji: '🐆', title: 'Saving Nature', fa: 'حفاظت از طبیعت' },
    2: { emoji: '🌌', title: 'Wonders of Creation', fa: 'شگفتی‌های آفرینش' },
    3: { emoji: '💡', title: 'The Value of Knowledge', fa: 'ارزش دانش' },
    4: { emoji: '🧭', title: 'Travel in the Earth', fa: 'سفر در زمین' }
  };

  var TYPE_LABEL = {
    mcq: 'Multiple choice',
    tf: 'True / False',
    fill: 'Fill in the blank',
    image: 'Picture question',
    desc: 'Written response'
  };

  var state = {
    hallOpen: false,
    type: 'lesson',
    lesson: 1,
    exam: null,
    index: 0,
    answers: {},
    flags: {},
    mode: 'exam',
    startedAt: 0,
    deadline: 0,
    timer: 0,
    result: null
  };

  var records = loadRecords();
  var drafts = loadDrafts();
  var confirmCallback = null;
  var resetArmed = false;
  var resetTimer = 0;

  /* ============================================================
     Small helpers
     ============================================================ */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function pad(number) {
    return String(number).padStart(2, '0');
  }

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function norm(value) {
    return String(value === null || value === undefined ? '' : value)
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/,/g, '')
      .replace(/\s+/g, ' ')
      .replace(/[.!?]+$/g, '')
      .trim();
  }

  function formatTime(seconds) {
    var safe = Math.max(0, Math.round(seconds));
    return pad(Math.floor(safe / 60)) + ':' + pad(safe % 60);
  }

  function notify(message) {
    if (window.BookVision && window.BookVision.showToast) {
      window.BookVision.showToast(message);
    }
  }

  /* ============================================================
     Storage
     ============================================================ */
  function loadRecords() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function saveRecords() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(records));
    } catch (error) {}
  }

  function loadDrafts() {
    try {
      var raw = localStorage.getItem(DRAFT_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function saveDrafts() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
    } catch (error) {}
  }

  function draftFor(id) {
    var draft = drafts[id];
    if (!draft || typeof draft !== 'object') return null;
    if (!Array.isArray(draft.answers) && typeof draft.answers !== 'object') return null;
    return draft;
  }

  function persistDraft() {
    if (!state.exam || state.mode !== 'exam') return;
    if (!hasDraftContent()) return;

    drafts[state.exam.id] = {
      answers: state.answers,
      flags: state.flags,
      index: state.index,
      startedAt: state.startedAt,
      deadline: state.deadline,
      savedAt: Date.now()
    };
    saveDrafts();
  }

  function clearDraft(id) {
    if (drafts[id]) {
      delete drafts[id];
      saveDrafts();
    }
  }

  function hasDraftContent() {
    if (!state.exam) return false;
    if (state.index > 0) return true;
    if (Object.keys(state.flags).some(function (key) { return state.flags[key]; })) return true;
    return state.exam.items.some(function (item, index) {
      var value = state.answers[index];
      if (item.type === 'fill') {
        return Array.isArray(value) && value.some(function (part) {
          return String(part === undefined || part === null ? '' : part).trim().length > 0;
        });
      }
      if (item.type === 'desc') return String(value || '').trim().length > 0;
      if (item.type === 'tf') return typeof value === 'boolean';
      return typeof value === 'number';
    });
  }

  function draftCount() {
    return Object.keys(drafts).filter(function (id) {
      return !!BY_ID[id];
    }).length;
  }

  function recordFor(id) {
    var record = records[id];
    return record && typeof record === 'object' ? record : null;
  }

  function attemptedCount() {
    return Object.keys(records).filter(function (id) {
      return !!BY_ID[id];
    }).length;
  }

  function averageBest() {
    var values = Object.keys(records).filter(function (id) {
      return !!BY_ID[id];
    }).map(function (id) {
      return Number(records[id].bestPct) || 0;
    });
    if (!values.length) return 0;
    var total = values.reduce(function (sum, value) { return sum + value; }, 0);
    return Math.round(total / values.length);
  }

  function summary() {
    var attempted = attemptedCount();
    var pending = draftCount();
    return 'Exam hall · ' + EXAMS.length + ' papers' +
      (attempted ? ' · ' + attempted + ' done' : '') +
      (pending ? ' · ' + pending + ' in progress' : '');
  }

  /* ============================================================
     Exam metrics
     ============================================================ */
  function metrics(exam) {
    var result = { questions: exam.items.length, points: 0, written: 0, types: {} };
    exam.items.forEach(function (item) {
      if (item.type === 'desc') {
        result.written += 1;
        result.types.written = true;
      } else if (item.type === 'fill') {
        result.points += item.blanks.length;
        result.types.fill = true;
      } else {
        result.points += 1;
        result.types[item.type] = true;
      }
    });
    return result;
  }

  function typeChips(info) {
    var chips = [];
    if (info.types.mcq) chips.push('MCQ');
    if (info.types.tf) chips.push('T/F');
    if (info.types.fill) chips.push('Fill');
    if (info.types.image) chips.push('Picture');
    if (info.types.written) chips.push('Written');
    return chips.map(function (chip) {
      return '<span>' + chip + '</span>';
    }).join('');
  }

  function examKicker(exam) {
    if (exam.type === 'lesson') {
      var meta = LESSON_META[exam.lesson];
      return 'Lesson ' + pad(exam.lesson) + ' · ' + meta.title;
    }
    return exam.title + ' · Lessons ' + String(exam.lesson).replace('-', '–');
  }

  function examTitle(exam) {
    if (exam.type === 'lesson') return SKILLS[exam.skill].name + ' paper';
    return exam.title;
  }

  function coveredLessons(value) {
    if (value === '1-4') return [1, 2, 3, 4];
    if (typeof value === 'string' && value.indexOf('-') >= 0) {
      return value.split('-').map(Number);
    }
    return [Number(value)];
  }

  function statusFor(record) {
    if (!record) return { text: 'Not taken', cls: '' };
    var pct = Number(record.bestPct) || 0;
    if (pct >= 70) return { text: 'Passed · ' + pct + '%', cls: 'is-pass' };
    return { text: 'Review · ' + pct + '%', cls: 'is-review' };
  }

  /* ============================================================
     Section rendering
     ============================================================ */
  function render() {
    renderTabs();
    renderDash();
    renderHallChrome();
    renderCrumbs();
    renderStage();
    updateChip();
  }

  function renderTabs() {
    var wrap = $('#examTypeTabs');
    if (!wrap) return;

    wrap.innerHTML = ['lesson', 'midterm', 'final'].map(function (type) {
      var meta = TYPE_META[type];
      var count = EXAMS.filter(function (exam) { return exam.type === type; }).length;
      var on = state.type === type;
      return '<button type="button" class="exam-tab' + (on ? ' on' : '') + '"' +
        ' data-exam-type="' + type + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' +
        '<span class="et-icon" aria-hidden="true">' + meta.icon + '</span>' +
        '<span class="et-copy"><b>' + meta.label + '</b><small>' + meta.fa + '</small></span>' +
        '<span class="et-count">' + count + '</span>' +
        '<span class="et-note">' + meta.note + '</span>' +
        '</button>';
    }).join('');
  }

  function renderDash() {
    var attempted = attemptedCount();
    var pct = Math.round(attempted / EXAMS.length * 100);
    var ring = $('#examRing');
    var radius = 26;
    var circumference = 2 * Math.PI * radius;

    if (ring) {
      ring.style.strokeDasharray = circumference.toFixed(2);
      ring.style.strokeDashoffset = (circumference * (1 - pct / 100)).toFixed(2);
    }

    var pctEl = $('#examDashPct');
    if (pctEl) pctEl.textContent = pct + '%';

    var main = $('#examDashMain');
    if (main) main.textContent = attempted + ' of ' + EXAMS.length;

    var sub = $('#examDashSub');
    if (sub) {
      sub.textContent = attempted
        ? 'Average best score ' + averageBest() + '% · saved on this device'
        : 'Your best scores and drafts are saved on this device.';
    }
  }

  function renderHallChrome() {
    var attempted = attemptedCount();
    var pending = draftCount();
    var pct = Math.round(attempted / EXAMS.length * 100);

    var pctEl = $('#hallPct');
    if (pctEl) pctEl.textContent = pct + '%';

    var main = $('#hallMain');
    if (main) {
      main.textContent = attempted + ' of ' + EXAMS.length + ' papers' +
        (pending ? ' · ' + pending + ' in progress' : '');
    }
  }

  function renderCrumbs() {
    var wrap = $('#examCrumbs');
    if (!wrap) return;

    var meta = TYPE_META[state.type];
    var parts = ['<span>Exam hall</span>', '<i aria-hidden="true">›</i>', '<span>' + meta.label + '</span>'];

    if (state.type === 'lesson') {
      var lesson = LESSON_META[state.lesson];
      parts.push('<i aria-hidden="true">›</i>');
      parts.push('<b>Lesson ' + pad(state.lesson) + ' · ' + lesson.title + '</b>');
    } else if (state.type === 'midterm') {
      parts.push('<i aria-hidden="true">›</i>');
      parts.push('<b>Lessons 01–02 &amp; 03–04</b>');
    } else {
      parts.push('<i aria-hidden="true">›</i>');
      parts.push('<b>Lessons 01–04</b>');
    }

    wrap.innerHTML = parts.join('');
  }

  function renderStage() {
    var stage = $('#examStage');
    if (!stage) return;

    if (state.type === 'lesson') {
      stage.innerHTML = renderLessonStage();
    } else {
      stage.innerHTML = renderDossierStage(state.type);
    }
  }

  function renderLessonStage() {
    var papers = EXAMS.filter(function (exam) {
      return exam.type === 'lesson' && exam.lesson === state.lesson;
    });

    var rail = [1, 2, 3, 4].map(function (id) {
      var meta = LESSON_META[id];
      var all = EXAMS.filter(function (exam) {
        return exam.type === 'lesson' && exam.lesson === id;
      });
      var done = all.filter(function (exam) { return !!recordFor(exam.id); }).length;
      var pct = all.length ? Math.round(done / all.length * 100) : 0;
      var on = state.lesson === id;
      return '<button type="button" class="exam-lesson' + (on ? ' on' : '') + '"' +
        ' data-exam-lesson="' + id + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' +
        '<span class="el-emoji" aria-hidden="true">' + meta.emoji + '</span>' +
        '<span class="el-copy"><b>' + meta.title + '</b><small>' + meta.fa + '</small></span>' +
        '<span class="el-count">' + done + '/7</span>' +
        '<span class="el-progress" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
        '</button>';
    }).join('');

    return '<div class="exam-lesson-bar" role="tablist" aria-label="Choose a lesson">' + rail + '</div>' +
      '<div class="exam-skill-grid">' + papers.map(paperCard).join('') + '</div>';
  }

  function paperCard(exam) {
    var skill = SKILLS[exam.skill];
    var info = metrics(exam);
    var record = recordFor(exam.id);
    var draft = draftFor(exam.id);
    var status = draft ? { text: 'In progress · saved', cls: 'is-draft' } : statusFor(record);
    var bestPct = record ? Number(record.bestPct) || 0 : 0;
    var paperNo = EXAMS.filter(function (item) {
      return item.type === 'lesson' && item.lesson === exam.lesson;
    }).indexOf(exam) + 1;

    return '<article class="exam-paper" style="--ep-accent:' + skill.accent + '">' +
      '<span class="ep-topline" aria-hidden="true"></span>' +
      '<div class="ep-top">' +
        '<span class="ep-icon" aria-hidden="true">' + skill.icon + '</span>' +
        '<span class="ep-kind">Paper ' + pad(paperNo) + ' · ' + skill.name + '</span>' +
        '<span class="ep-stamp ' + status.cls + '">' + esc(status.text) + '</span>' +
      '</div>' +
      '<h3>' + skill.name + '</h3>' +
      '<p class="ep-fa" dir="rtl">' + skill.fa + '</p>' +
      '<p class="ep-desc">' + skill.blurb + '</p>' +
      '<p class="ep-focus">' + esc(exam.focus) + '</p>' +
      '<div class="ep-meta">' +
        '<span>' + info.questions + ' questions</span>' +
        '<span>~' + exam.minutes + ' min</span>' +
        '<span>' + info.points + ' scored</span>' +
      '</div>' +
      '<div class="ep-types" aria-label="Question types">' + typeChips(info) + '</div>' +
      '<div class="ep-score">' +
        '<span class="ep-meter" aria-hidden="true"><i style="width:' + bestPct + '%"></i></span>' +
        '<small>' + (draft ? 'Answers kept on this device' : record ? 'Best ' + bestPct + '%' : 'No attempt yet') + '</small>' +
      '</div>' +
      '<button type="button" class="ep-start" data-exam-start="' + exam.id + '">' +
        (draft ? 'Resume paper' : record ? 'Retake paper' : 'Start paper') + ' <span aria-hidden="true">→</span>' +
      '</button>' +
    '</article>';
  }

  function renderDossierStage(type) {
    var list = EXAMS.filter(function (exam) { return exam.type === type; });
    var intro = type === 'midterm'
      ? '<div class="exam-note"><span class="en-icon" aria-hidden="true">🧭</span><div>' +
          '<b>Two checkpoints, one journey.</b>' +
          '<p>Midterm A covers Lessons 01–02. Midterm B covers Lessons 03–04. Each paper mixes vocabulary, grammar, reading, conversation and pronunciation.</p>' +
        '</div></div>'
      : '<div class="exam-note"><span class="en-icon" aria-hidden="true">🎓</span><div>' +
          '<b>The complete final.</b>' +
          '<p>All four lessons and all seven skill tracks, with 18 scored questions and 2 written responses.</p>' +
        '</div></div>';

    return intro + '<div class="exam-dossier-grid' + (type === 'final' ? ' is-final' : '') + '">' +
      list.map(function (exam) { return dossierCard(exam, type === 'final'); }).join('') +
      '</div>';
  }

  function dossierCard(exam, wide) {
    var info = metrics(exam);
    var record = recordFor(exam.id);
    var draft = draftFor(exam.id);
    var status = draft ? { text: 'In progress · saved', cls: 'is-draft' } : statusFor(record);
    var lessons = coveredLessons(exam.lesson);
    var accent = exam.type === 'final' ? '#ffd166' : (exam.id === 'mid-b' ? '#36f1cd' : '#8b5cff');
    var sealTop = exam.type === 'final' ? 'FINAL' : 'MIDTERM';
    var sealBig = exam.type === 'final' ? '04' : exam.title.slice(-1);

    var tags = lessons.map(function (id) {
      var meta = LESSON_META[id];
      return '<span class="ed-tag">' + meta.emoji + ' Lesson ' + pad(id) + ' · ' + meta.title + '</span>';
    }).join('');

    var coverage = exam.type === 'final'
      ? '<div class="ed-coverage" aria-label="Coverage">' +
          '<span><b>01</b> Saving Nature</span>' +
          '<span><b>02</b> Wonders of Creation</span>' +
          '<span><b>03</b> The Value of Knowledge</span>' +
          '<span><b>04</b> Travel in the Earth</span>' +
        '</div>'
      : '<p class="ed-focus">' + esc(exam.focus) + '</p>';

    return '<article class="exam-dossier' + (wide ? ' exam-final' : '') + '" style="--ed-accent:' + accent + '">' +
      '<div class="ed-seal" aria-hidden="true"><span>' + sealTop + '</span><b>' + sealBig + '</b></div>' +
      '<div class="ed-body">' +
        '<div class="ed-top"><span class="ed-kicker">' + (exam.type === 'final' ? 'Comprehensive paper' : 'Midterm paper ' + sealBig) + '</span>' +
          '<span class="ed-stamp ' + status.cls + '">' + esc(status.text) + '</span></div>' +
        '<h3>' + (exam.type === 'final' ? 'One book · four journeys' : 'Lessons ' + (exam.id === 'mid-a' ? '01–02' : '03–04')) + '</h3>' +
        '<p class="ed-fa" dir="rtl">' + exam.fa + '</p>' +
        '<div class="ed-tags">' + tags + '</div>' +
        coverage +
        '<div class="ed-meta">' +
          '<span>' + info.questions + ' questions</span>' +
          '<span>' + info.points + ' scored points</span>' +
          '<span>' + info.written + ' written</span>' +
          '<span>~' + exam.minutes + ' min</span>' +
        '</div>' +
        '<div class="ed-foot">' +
          '<button type="button" class="ed-start" data-exam-start="' + exam.id + '">' +
            (draft ? 'Resume ' + (exam.type === 'final' ? 'final' : 'midterm') : record ? 'Retake ' + (exam.type === 'final' ? 'final' : 'midterm') : 'Start ' + (exam.type === 'final' ? 'final' : 'midterm')) +
            ' <span aria-hidden="true">→</span>' +
          '</button>' +
          '<span class="ed-best">' + (draft ? 'Answers kept on this device' : record ? 'Best ' + (Number(record.bestPct) || 0) + '%' : 'No attempt yet') + '</span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function updateChip() {
    window.VisionExamBank = { count: EXAMS.length };
    window.VisionExamSummary = summary;

    var chip = $('#examText');
    if (chip) chip.textContent = summary();

    var stat = $('#statExams');
    if (stat) stat.textContent = EXAMS.length;
  }

  /* ============================================================
     Opening a paper
     ============================================================ */
  function openExam(id) {
    var exam = BY_ID[id];
    if (!exam) return;

    var draft = draftFor(id);
    stopTimer();
    state.exam = exam;
    state.mode = 'exam';
    state.result = null;

    if (draft) {
      state.answers = draft.answers && typeof draft.answers === 'object' ? draft.answers : {};
      state.flags = draft.flags && typeof draft.flags === 'object' ? draft.flags : {};
      state.index = Math.max(0, Math.min(exam.items.length - 1, Number(draft.index) || 0));
      state.startedAt = Number(draft.startedAt) || Date.now();
      state.deadline = Number(draft.deadline) || (Date.now() + exam.minutes * 60 * 1000);
    } else {
      state.index = 0;
      state.answers = {};
      state.flags = {};
      state.startedAt = Date.now();
      state.deadline = Date.now() + exam.minutes * 60 * 1000;
    }

    var runner = $('#examRunner');
    if (!runner) return;

    runner.classList.remove('is-result');
    runner.classList.add('open');
    runner.setAttribute('aria-hidden', 'false');
    document.body.classList.add('exam-open');

    $('#examRunnerKicker').textContent = examKicker(exam);
    $('#examRunnerTitle').textContent = examTitle(exam);
    $('#examTotalQ').textContent = exam.items.length;
    $('#examNavHint').textContent = draft ? 'Draft restored · answers saved' : 'Tap a number to jump';
    $('#examTimer').classList.remove('is-low');
    $('#examConfirm').classList.remove('on');
    $('#examConfirm').setAttribute('aria-hidden', 'true');

    renderQuestion();
    updateTimerLabel();

    if (state.remaining <= 0) {
      finalizeExam(true);
    } else {
      startTimer();
    }

    window.setTimeout(function () {
      var close = $('#examClose');
      if (close) close.focus();
    }, 60);
  }

  function startTimer() {
    stopTimer();
    state.timer = window.setInterval(function () {
      updateTimerLabel();
      if (state.remaining <= 0) {
        stopTimer();
        finalizeExam(true);
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timer) {
      window.clearInterval(state.timer);
      state.timer = 0;
    }
  }

  function updateTimerLabel() {
    var timer = $('#examTimer');
    if (!timer) return;

    if (state.mode === 'result') {
      timer.innerHTML = '<span aria-hidden="true">✓</span> Complete';
      timer.classList.remove('is-low');
      return;
    }

    state.remaining = Math.max(0, Math.round((state.deadline - Date.now()) / 1000));
    timer.innerHTML = '<span aria-hidden="true">⏱</span> ' + formatTime(state.remaining) + ' <small>left</small>';
    timer.classList.toggle('is-low', state.remaining <= 60);
  }

  /* ============================================================
     Question rendering
     ============================================================ */
  function renderQuestion() {
    var exam = state.exam;
    if (!exam) return;

    var item = exam.items[state.index];
    var html = '<div class="ex-qmeta">' +
      '<span class="ex-qno">' + pad(state.index + 1) + '</span>' +
      '<span class="ex-qtype">' + TYPE_LABEL[item.type] + '</span>' +
      '<span class="ex-qpts">' + pointsLabel(item) + '</span>' +
      (state.flags[state.index] ? '<span class="ex-flagged">⚑ Flagged</span>' : '') +
    '</div>';

    html += '<h2 class="ex-prompt" id="examPrompt">' + esc(item.prompt) + '</h2>';

    if (item.audio) html += audioBlock(item.audio);
    if (item.figure) html += figureBlock(item.figure);
    html += answerBlock(item);

    var paper = $('#examPaper');
    if (paper) {
      paper.innerHTML = html;
      paper.scrollTop = 0;
    }

    renderDots();
    updateRunnerChrome();
    persistDraft();
  }

  function pointsLabel(item) {
    if (item.type === 'desc') return 'Written · not auto-scored';
    if (item.type === 'fill') {
      return item.blanks.length + (item.blanks.length === 1 ? ' point' : ' points');
    }
    return '1 point';
  }

  function audioBlock(script) {
    return '<div class="ex-audio">' +
      '<button type="button" class="ex-play" data-ex-play="' + esc(script) + '">' +
        '<span aria-hidden="true">▶</span> Play audio' +
      '</button>' +
      '<span class="ex-audio-note">Listen, then answer. You can replay it.</span>' +
      '<details class="ex-transcript"><summary>Show transcript</summary><p>' + esc(script) + '</p></details>' +
    '</div>';
  }

  function figureBlock(figure) {
    var items = figure.items.map(function (item, index) {
      return '<div class="ex-fig-item">' +
        '<span class="ex-fig-letter">' + String.fromCharCode(65 + index) + '</span>' +
        '<span class="ex-fig-emoji" aria-hidden="true">' + item.e + '</span>' +
        '<span class="ex-fig-name">' + esc(item.n) + '</span>' +
      '</div>';
    }).join('');

    return '<figure class="ex-figure">' +
      '<div class="ex-fig-grid">' + items + '</div>' +
      (figure.caption ? '<figcaption class="ex-fig-cap">' + esc(figure.caption) + '</figcaption>' : '') +
    '</figure>';
  }

  function answerBlock(item) {
    if (item.type === 'mcq' || item.type === 'image') {
      var selected = state.answers[state.index];
      var options = item.options.map(function (option, index) {
        var label = option.indexOf(' · ') >= 0 ? option.split(' · ').slice(1).join(' · ') : option;
        var on = selected === index;
        return '<button type="button" class="ex-opt' + (on ? ' is-selected' : '') + '"' +
          ' data-ex-opt="' + index + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="ex-opt-key" aria-hidden="true">' + String.fromCharCode(65 + index) + '</span>' +
          '<span>' + esc(label) + '</span>' +
        '</button>';
      }).join('');
      return '<div class="ex-options" role="group" aria-label="Answer options">' + options + '</div>';
    }

    if (item.type === 'tf') {
      var value = state.answers[state.index];
      return '<div class="ex-options ex-tf" role="group" aria-label="True or false">' +
        [true, false].map(function (option) {
          var on = value === option;
          return '<button type="button" class="ex-opt ex-tf-opt' + (on ? ' is-selected' : '') + '"' +
            ' data-ex-tf="' + option + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
            '<span class="ex-opt-key" aria-hidden="true">' + (option ? '✓' : '✕') + '</span>' +
            '<span>' + (option ? 'True' : 'False') + '</span>' +
          '</button>';
        }).join('') +
      '</div>';
    }

    if (item.type === 'fill') {
      var stored = state.answers[state.index];
      var blanks = Array.isArray(stored) ? stored : [];
      var parts = item.prompt.split('___');
      var body = '';

      parts.forEach(function (part, index) {
        body += '<span>' + esc(part) + '</span>';
        if (index < parts.length - 1) {
          body += '<input class="ex-input" type="text" data-ex-blank="' + index + '"' +
            ' value="' + esc(blanks[index] || '') + '"' +
            ' autocomplete="off" autocapitalize="off" spellcheck="false"' +
            ' aria-label="Blank ' + (index + 1) + '">';
        }
      });

      return '<div class="ex-fill">' + body + '</div>' +
        '<p class="ex-desc-note">Type one word or short phrase in each blank. Spelling counts.</p>';
    }

    if (item.type === 'desc') {
      var text = typeof state.answers[state.index] === 'string' ? state.answers[state.index] : '';
      return '<textarea class="ex-textarea" data-ex-desc rows="6" placeholder="Write your answer in English…" aria-label="Written answer">' +
        esc(text) +
      '</textarea>' +
        '<p class="ex-desc-note">This response is saved for self-review and is not auto-scored.</p>';
    }

    return '';
  }

  function renderDots() {
    var wrap = $('#examDots');
    if (!wrap || !state.exam) return;

    wrap.innerHTML = state.exam.items.map(function (item, index) {
      var classes = ['er-dot'];
      var answered = isAnswered(item, state.answers[index]);
      if (index === state.index) classes.push('is-current');
      if (state.flags[index]) classes.push('is-flagged');
      if (answered) classes.push('is-answered');

      var label = 'Question ' + (index + 1) +
        (answered ? ', answered' : ', unanswered') +
        (state.flags[index] ? ', flagged' : '');

      return '<button type="button" class="' + classes.join(' ') + '" data-ex-dot="' + index + '"' +
        ' aria-label="' + label + '" aria-current="' + (index === state.index ? 'true' : 'false') + '">' +
        (index + 1) +
      '</button>';
    }).join('');
  }

  function updateRunnerChrome() {
    var exam = state.exam;
    if (!exam) return;

    var answered = exam.items.filter(function (item, index) {
      return isAnswered(item, state.answers[index]);
    }).length;

    var answeredEl = $('#examAnswered');
    if (answeredEl) answeredEl.textContent = answered;

    var totalEl = $('#examTotalQ');
    if (totalEl) totalEl.textContent = exam.items.length;

    var bar = $('#examBar');
    if (bar) bar.style.width = ((state.index + 1) / exam.items.length * 100) + '%';

    var prev = $('#examPrev');
    if (prev) prev.disabled = state.index === 0;

    var next = $('#examNext');
    if (next) next.disabled = state.index === exam.items.length - 1;

    var flag = $('#examFlag');
    if (flag) {
      var on = !!state.flags[state.index];
      flag.classList.toggle('is-on', on);
      flag.innerHTML = on ? '⚑ Flagged' : '⚑ Flag for review';
      flag.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function isAnswered(item, value) {
    if (item.type === 'fill') {
      return Array.isArray(value) && value.length === item.blanks.length && value.every(function (part) {
        return String(part === undefined || part === null ? '' : part).trim().length > 0;
      });
    }
    if (item.type === 'desc') return String(value || '').trim().length > 0;
    if (item.type === 'tf') return typeof value === 'boolean';
    return typeof value === 'number';
  }

  function goTo(index) {
    if (!state.exam || state.mode !== 'exam') return;
    state.index = Math.max(0, Math.min(state.exam.items.length - 1, index));
    renderQuestion();
  }

  function setAnswer(value) {
    state.answers[state.index] = value;
  }

  /* ============================================================
     Finishing and scoring
     ============================================================ */
  function unansweredCount() {
    return state.exam.items.filter(function (item, index) {
      return !isAnswered(item, state.answers[index]);
    }).length;
  }

  function blankCorrect(value, accepted) {
    var given = norm(value);
    if (!given) return false;
    return accepted.some(function (candidate) {
      return norm(candidate) === given;
    });
  }

  function gradeExam() {
    var exam = state.exam;
    var earned = 0;
    var total = 0;
    var details = [];
    var written = 0;

    exam.items.forEach(function (item, index) {
      var answer = state.answers[index];
      var detail = { item: item, earned: 0, total: 0, correct: false, text: '' };

      if (item.type === 'desc') {
        detail.total = 0;
        detail.correct = true;
        detail.text = String(answer || '').trim();
        if (detail.text) written += 1;
      } else if (item.type === 'fill') {
        var values = Array.isArray(answer) ? answer : [];
        var correctBlanks = 0;
        item.blanks.forEach(function (accepted, blankIndex) {
          if (blankCorrect(values[blankIndex], accepted)) correctBlanks += 1;
        });
        detail.total = item.blanks.length;
        detail.earned = correctBlanks;
        detail.correct = correctBlanks === item.blanks.length;
        detail.text = values.join(' / ');
        earned += correctBlanks;
        total += item.blanks.length;
      } else {
        detail.total = 1;
        detail.correct = answer === item.answer;
        detail.earned = detail.correct ? 1 : 0;
        detail.text = answerText(item, answer);
        earned += detail.earned;
        total += 1;
      }

      details.push(detail);
    });

    var pct = total ? Math.round(earned / total * 100) : 0;
    var elapsed = Math.min(
      exam.minutes * 60,
      Math.max(1, Math.round((Date.now() - state.startedAt) / 1000))
    );

    return {
      earned: earned,
      total: total,
      pct: pct,
      details: details,
      written: written,
      elapsed: elapsed
    };
  }

  function answerText(item, value) {
    if (item.type === 'mcq' || item.type === 'image') {
      return typeof value === 'number' && item.options[value] ? item.options[value] : '—';
    }
    if (item.type === 'tf') return typeof value === 'boolean' ? (value ? 'True' : 'False') : '—';
    if (item.type === 'fill') {
      return Array.isArray(value) && value.length ? value.join(' / ') : '—';
    }
    return value ? String(value) : '—';
  }

  function correctText(item) {
    if (item.type === 'mcq' || item.type === 'image') return item.options[item.answer];
    if (item.type === 'tf') return item.answer ? 'True' : 'False';
    if (item.type === 'fill') {
      return item.blanks.map(function (accepted) { return accepted[0]; }).join(' / ');
    }
    return item.model;
  }

  function finishExam() {
    if (!state.exam || state.mode !== 'exam') return;

    var missing = unansweredCount();
    if (missing > 0) {
      askConfirm(
        'Finish this paper?',
        'You have ' + missing + ' unanswered question' + (missing === 1 ? '' : 's') +
          '. Unanswered items score 0.',
        'Finish paper',
        'Keep working',
        finalizeExam
      );
      return;
    }

    finalizeExam();
  }

  function finalizeExam(auto) {
    if (!state.exam || state.mode !== 'exam') return;

    stopTimer();
    var exam = state.exam;
    var result = gradeExam();
    if (auto) result.elapsed = exam.minutes * 60;

    var previous = recordFor(exam.id);
    var attempts = previous && Number(previous.attempts) ? Number(previous.attempts) : 0;
    var isBest = !previous || result.pct >= (Number(previous.bestPct) || 0);

    records[exam.id] = {
      attempts: attempts + 1,
      bestPct: isBest ? result.pct : Number(previous.bestPct) || 0,
      bestPoints: isBest ? result.earned : Number(previous.bestPoints) || 0,
      bestTotal: isBest ? result.total : Number(previous.bestTotal) || 0,
      lastPct: result.pct,
      lastPoints: result.earned,
      lastTotal: result.total,
      lastAt: Date.now()
    };
    saveRecords();
    clearDraft(exam.id);

    state.result = result;
    state.mode = 'result';

    var runner = $('#examRunner');
    if (runner) runner.classList.add('is-result');

    renderResults(result);
    renderDash();
    renderHallChrome();
    updateChip();
    updateTimerLabel();
    renderDots();
    updateRunnerChrome();

    window.setTimeout(function () {
      var close = $('#examClose');
      if (close) close.focus();
    }, 60);
  }

  function renderResults(result) {
    var exam = state.exam;
    var record = recordFor(exam.id);
    var passed = result.pct >= 70;
    var message = result.pct >= 90
      ? 'Outstanding work — you have mastered this paper.'
      : result.pct >= 75
        ? 'A strong result. Review the notes and keep going.'
        : result.pct >= 50
          ? 'A solid start. The review below shows what to practise next.'
          : 'Keep practising. Read the notes below, then retake the paper.';

    var review = result.details.map(function (detail, index) {
      var item = detail.item;
      var cls = item.type === 'desc'
        ? 'is-written'
        : detail.correct
          ? 'is-correct'
          : 'is-wrong';

      var status = item.type === 'desc'
        ? (detail.text ? 'Written response' : 'No response')
        : detail.correct
          ? 'Correct'
          : (detail.total > 1 ? detail.earned + ' / ' + detail.total + ' blanks' : 'Incorrect');

      var user = item.type === 'desc'
        ? (detail.text || '—')
        : answerText(item, state.answers[index]);

      return '<article class="exr-item ' + cls + '">' +
        '<div class="exr-top">' +
          '<span class="exr-no">' + pad(index + 1) + '</span>' +
          '<span class="exr-type">' + TYPE_LABEL[item.type] + '</span>' +
          '<span class="exr-status">' + status + '</span>' +
        '</div>' +
        '<p class="exr-q">' + esc(item.prompt) + '</p>' +
        '<p class="exr-answer"><b>Your answer:</b> ' + esc(user) + '</p>' +
        (item.type === 'desc'
          ? '<p class="exr-model"><b>Model answer:</b> ' + esc(item.model) + '</p>'
          : '<p class="exr-answer"><b>Correct answer:</b> ' + esc(correctText(item)) + '</p>') +
        (item.explain ? '<p class="exr-explain">' + esc(item.explain) + '</p>' : '') +
      '</article>';
    }).join('');

    var singleLesson = exam.type === 'lesson' ? exam.lesson : 0;

    var html = '<div class="exr">' +
      '<div class="exr-head">' +
        '<div class="exr-ring" style="--pct:' + result.pct + '">' +
          '<b>' + result.pct + '%</b><small>score</small>' +
        '</div>' +
        '<div class="exr-head-copy">' +
          '<span class="exr-kicker">Report card · ' + esc(examKicker(exam)) + '</span>' +
          '<h2>' + esc(examTitle(exam)) + '</h2>' +
          '<p class="exr-lead">' + message + ' You scored <b>' + result.earned + ' / ' + result.total + '</b> points' +
            (result.written ? ' and wrote ' + result.written + ' response' + (result.written === 1 ? '' : 's') + '.' : '.') +
          '</p>' +
          '<div class="exr-stamps">' +
            '<span class="exr-stamp ' + (passed ? 'is-pass' : 'is-review') + '">' +
              (passed ? 'PASSED' : 'KEEP PRACTISING') +
            '</span>' +
            '<span>⏱ ' + formatTime(result.elapsed) + '</span>' +
            '<span>' + (record ? record.attempts : 1) + ' attempt' + ((record && record.attempts > 1) ? 's' : '') + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="exr-actions">' +
        '<button type="button" class="exr-primary" data-exam-retake>Retake paper <span aria-hidden="true">↻</span></button>' +
        '<button type="button" class="exr-ghost" data-exam-back>Back to the exam hall</button>' +
        (singleLesson ? '<button type="button" class="exr-ghost" data-exam-lesson="' + singleLesson + '">Open Lesson ' + pad(singleLesson) + ' →</button>' : '') +
      '</div>' +
      '<div class="exr-review-head"><b>Answer review</b><span>' + result.details.length + ' questions</span></div>' +
      '<div class="exr-review">' + review + '</div>' +
    '</div>';

    var paper = $('#examPaper');
    if (paper) {
      paper.innerHTML = html;
      paper.scrollTop = 0;
    }

    $('#examRunnerTitle').textContent = 'Report card';
    $('#examRunnerKicker').textContent = examKicker(exam);
    $('#examAnswered').textContent = result.earned;
    $('#examTotalQ').textContent = result.total;
    $('#examNavHint').textContent = 'Review your answers';
  }

  /* ============================================================
     Confirm dialog
     ============================================================ */
  function askConfirm(title, message, confirmLabel, cancelLabel, callback) {
    var box = $('#examConfirm');
    if (!box) {
      callback();
      return;
    }

    $('#ecTitle').textContent = title;
    $('#ecMessage').textContent = message;
    $('#ecYes').textContent = confirmLabel;
    $('#ecNo').textContent = cancelLabel;
    confirmCallback = callback;

    box.classList.add('on');
    box.setAttribute('aria-hidden', 'false');
    window.setTimeout(function () {
      var no = $('#ecNo');
      if (no) no.focus();
    }, 40);
  }

  function hideConfirm() {
    var box = $('#examConfirm');
    if (box) {
      box.classList.remove('on');
      box.setAttribute('aria-hidden', 'true');
    }
    confirmCallback = null;
  }

  function hasAnyAnswer() {
    if (!state.exam) return false;
    return state.exam.items.some(function (item, index) {
      var value = state.answers[index];
      if (item.type === 'fill') {
        return Array.isArray(value) && value.some(function (part) {
          return String(part === undefined || part === null ? '' : part).trim().length > 0;
        });
      }
      if (item.type === 'desc') return String(value || '').trim().length > 0;
      if (item.type === 'tf') return typeof value === 'boolean';
      return typeof value === 'number';
    });
  }

  function openHall() {
    var hall = $('#examHall');
    if (!hall) return;

    state.hallOpen = true;
    render();
    hall.classList.add('open');
    hall.setAttribute('aria-hidden', 'false');
    document.body.classList.add('exam-hall-open');

    var scroll = $('#examHallScroll');
    if (scroll) scroll.scrollTop = 0;

    window.setTimeout(function () {
      var back = $('#closeExamHall');
      if (back) back.focus();
    }, 60);
  }

  function closeHall() {
    var hall = $('#examHall');
    if (!hall || !state.hallOpen) return;

    state.hallOpen = false;
    hall.classList.remove('open');
    hall.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('exam-hall-open');
  }

  function closeRunner(force) {
    if (!state.exam) return;

    if (!force && state.mode === 'exam' && hasAnyAnswer()) {
      askConfirm(
        'Leave this exam?',
        'Your answers are saved as a draft on this device, so you can resume this paper later.',
        'Leave exam',
        'Keep working',
        function () {
          persistDraft();
          closeRunner(true);
        }
      );
      return;
    }

    if (state.mode === 'exam') persistDraft();

    stopTimer();
    var runner = $('#examRunner');
    if (runner) {
      runner.classList.remove('open', 'is-result');
      runner.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('exam-open');
    state.exam = null;
    state.mode = 'exam';
    state.result = null;
    state.answers = {};
    state.flags = {};
    state.index = 0;
    render();
  }

  /* ============================================================
     Speech
     ============================================================ */
  function speak(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      var utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.82;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    } catch (error) {}
  }

  /* ============================================================
     Events
     ============================================================ */
  function bind() {
    document.addEventListener('click', function (event) {
      if (event.target.closest('[data-exam-open]')) {
        event.preventDefault();
        openHall();
        return;
      }
      if (event.target.closest('#closeExamHall')) {
        closeHall();
      }
    });

    var tabs = $('#examTypeTabs');
    if (tabs) {
      tabs.addEventListener('click', function (event) {
        var button = event.target.closest('[data-exam-type]');
        if (!button) return;
        var type = button.dataset.examType;
        if (!TYPE_META[type] || state.type === type) return;
        state.type = type;
        render();
      });
    }

    var stage = $('#examStage');
    if (stage) {
      stage.addEventListener('click', function (event) {
        var lessonButton = event.target.closest('[data-exam-lesson]');
        if (lessonButton) {
          state.lesson = Number(lessonButton.dataset.examLesson);
          render();
          return;
        }

        var start = event.target.closest('[data-exam-start]');
        if (start) {
          openExam(start.dataset.examStart);
        }
      });
    }

    var runner = $('#examRunner');
    if (runner) {
      runner.addEventListener('click', function (event) {
        var play = event.target.closest('[data-ex-play]');
        if (play) {
          speak(play.getAttribute('data-ex-play') || '');
          return;
        }

        var option = event.target.closest('[data-ex-opt]');
        if (option) {
          if (state.mode !== 'exam') return;
          setAnswer(Number(option.dataset.exOpt));
          renderQuestion();
          return;
        }

        var truth = event.target.closest('[data-ex-tf]');
        if (truth) {
          if (state.mode !== 'exam') return;
          setAnswer(truth.dataset.exTf === 'true');
          renderQuestion();
          return;
        }

        var dot = event.target.closest('[data-ex-dot]');
        if (dot) {
          if (state.mode !== 'exam') return;
          goTo(Number(dot.dataset.exDot));
          return;
        }

        var retake = event.target.closest('[data-exam-retake]');
        if (retake) {
          var current = state.exam;
          if (current) openExam(current.id);
          return;
        }

        var back = event.target.closest('[data-exam-back]');
        if (back) {
          closeRunner(true);
          return;
        }

        var lesson = event.target.closest('[data-exam-lesson]');
        if (lesson) {
          var id = Number(lesson.dataset.examLesson);
          closeRunner(true);
          if (window.BookVision && window.BookVision.openLesson) {
            window.BookVision.openLesson(id);
          }
        }
      });

      runner.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          var box = $('#examConfirm');
          if (box && box.classList.contains('on')) {
            hideConfirm();
          } else {
            closeRunner(false);
          }
          return;
        }

        if (event.key !== 'Tab') return;
        var focusables = $$('#examRunner button, #examRunner input, #examRunner textarea, #examRunner summary')
          .filter(function (element) {
            return !element.disabled && element.offsetParent !== null;
          });
        if (!focusables.length) return;

        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
    }

    var paper = $('#examPaper');
    if (paper) {
      paper.addEventListener('input', function (event) {
        var blank = event.target.closest('[data-ex-blank]');
        if (blank) {
          var index = Number(blank.dataset.exBlank);
          var values = Array.isArray(state.answers[state.index]) ? state.answers[state.index].slice() : [];
          values[index] = blank.value;
          state.answers[state.index] = values;
          renderDots();
          updateRunnerChrome();
          persistDraft();
          return;
        }

        var area = event.target.closest('[data-ex-desc]');
        if (area) {
          state.answers[state.index] = area.value;
          renderDots();
          updateRunnerChrome();
          persistDraft();
        }
      });
    }

    var close = $('#examClose');
    if (close) close.addEventListener('click', function () { closeRunner(false); });

    var quit = $('#examQuit');
    if (quit) quit.addEventListener('click', function () { closeRunner(false); });

    var prev = $('#examPrev');
    if (prev) prev.addEventListener('click', function () { goTo(state.index - 1); });

    var next = $('#examNext');
    if (next) next.addEventListener('click', function () { goTo(state.index + 1); });

    var flag = $('#examFlag');
    if (flag) {
      flag.addEventListener('click', function () {
        if (state.mode !== 'exam') return;
        state.flags[state.index] = !state.flags[state.index];
        renderQuestion();
      });
    }

    var finish = $('#examFinish');
    if (finish) finish.addEventListener('click', finishExam);

    var yes = $('#ecYes');
    if (yes) {
      yes.addEventListener('click', function () {
        var callback = confirmCallback;
        hideConfirm();
        if (callback) callback();
      });
    }

    var no = $('#ecNo');
    if (no) no.addEventListener('click', hideConfirm);

    var reset = $('#examResetHistory');
    if (reset) {
      reset.addEventListener('click', function () {
        if (!resetArmed) {
          resetArmed = true;
          reset.classList.add('armed');
          reset.textContent = 'Tap again to reset history';
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            resetArmed = false;
            reset.classList.remove('armed');
            reset.textContent = 'Reset exam history';
          }, 3200);
          return;
        }

        resetArmed = false;
        reset.classList.remove('armed');
        reset.textContent = 'Reset exam history';
        records = {};
        drafts = {};
        saveRecords();
        saveDrafts();
        render();
        notify('Exam history cleared · تاریخ آزمون‌ها پاک شد');
      });
    }

    document.addEventListener('keydown', function (event) {
      if (!state.exam) {
        if (event.key === 'Escape' && state.hallOpen) closeHall();
        return;
      }
      if (state.mode !== 'exam') return;
      if (event.key === 'ArrowRight' && !event.target.closest('input, textarea')) {
        event.preventDefault();
        goTo(state.index + 1);
      } else if (event.key === 'ArrowLeft' && !event.target.closest('input, textarea')) {
        event.preventDefault();
        goTo(state.index - 1);
      }
    });

    window.addEventListener('pagehide', persistDraft);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') persistDraft();
    });
  }

  /* ============================================================
     Boot
     ============================================================ */
  function init() {
    if (!$('#examStage') || !$('#examRunner')) return;
    bind();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
