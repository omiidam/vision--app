(function () {
  'use strict';

  /* ============================================================
     Helpers
     ============================================================ */
  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };

  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pad(number) {
    return String(number).padStart(2, '0');
  }

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (error) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {}
    }
  };

  /* ============================================================
     The library
     ============================================================ */
  var LESSONS = {
    1: {
      number: 1,
      title: 'Saving Nature',
      fa: 'حفاظت از طبیعت',
      kicker: 'Lesson 01 · Saving Nature',
      animal: '🐆',
      desc: 'Meet the Iranian cheetah, discover the future tense, and practise the words that help us protect the wild.',
      examTotal: 20,
      sections: [
        { icon: '🌍', en: 'Start', fa: 'شروع' },
        { icon: '🖼️', en: 'Get Ready', fa: 'آماده شویم' },
        { icon: '💬', en: 'Conversation', fa: 'گفتگو' },
        { icon: '📚', en: 'New Words and Expressions', fa: 'واژه‌ها و عبارت‌ها' },
        { icon: '📖', en: 'Reading: Endangered Animals', fa: 'خواندن: حیوانات در معرض خطر' },
        { icon: '✅', en: 'Reading Comprehension', fa: 'درک مطلب' },
        { icon: '⏭️', en: 'Grammar: Simple Future (will)', fa: 'دستور: آینده ساده' },
        { icon: '🔮', en: 'See Also: be going to', fa: 'همچنین ببینید: be going to' },
        { icon: '🎧', en: 'Listening and Speaking', fa: 'شنیدن و صحبت کردن' },
        { icon: '🔊', en: 'Pronunciation: Falling Intonation', fa: 'تلفظ: آهنگ نزولی' },
        { icon: '✍️', en: 'Writing: Nouns', fa: 'نوشتن: اسم' },
        { icon: '⚠️', en: 'Common Mistakes', fa: 'اشتباهات رایج' },
        { icon: '📒', en: 'Glossary', fa: 'واژه‌نامه' },
        { icon: '🇮🇷', en: 'Study Guide for Iranian Students', fa: 'راهنمای مطالعه برای دانش‌آموزان ایرانی' },
        { icon: '🏆', en: 'Final Exam · 20 questions', fa: 'آزمون نهایی · ۲۰ سوال' }
      ]
    },
    2: {
      number: 2,
      title: 'Wonders of Creation',
      fa: 'شگفتی‌های آفرینش',
      kicker: 'Lesson 02 · Wonders of Creation',
      animal: '🌌',
      desc: 'Follow a drop of water through the body, the ocean, and the sky — then learn the adjectives that make the world vivid.',
      examTotal: 20,
      sections: [
        { icon: '🌌', en: 'Start', fa: 'شروع' },
        { icon: '🖼️', en: 'Get Ready', fa: 'آماده شویم' },
        { icon: '💬', en: 'Conversation', fa: 'گفتگو' },
        { icon: '📚', en: 'New Words and Expressions', fa: 'واژه‌ها و عبارت‌ها' },
        { icon: '📖', en: 'Reading: A Wonderful Liquid', fa: 'خواندن: مایعی شگفت‌انگیز' },
        { icon: '✅', en: 'Reading Comprehension', fa: 'درک مطلب' },
        { icon: '🔤', en: 'Grammar: Adjectives', fa: 'دستور: صفت' },
        { icon: '⚖️', en: 'See Also: more / the most', fa: 'همچنین ببینید: more / the most' },
        { icon: '🎧', en: 'Listening and Speaking', fa: 'شنیدن و صحبت کردن' },
        { icon: '🔊', en: 'Pronunciation: Rising Intonation', fa: 'تلفظ: آهنگ صعودی' },
        { icon: '✍️', en: 'Writing: Adjectives', fa: 'نوشتن: صفت' },
        { icon: '📒', en: 'Glossary', fa: 'واژه‌نامه' },
        { icon: '🇮🇷', en: 'Study Guide for Iranian Students', fa: 'راهنمای دانش‌آموزان ایرانی' },
        { icon: '⚠️', en: 'Common Mistakes', fa: 'اشتباهات رایج' },
        { icon: '🏆', en: 'Final Exam · 20 questions', fa: 'آزمون نهایی · ۲۰ سوال' }
      ]
    },
    3: {
      number: 3,
      title: 'The Value of Knowledge',
      fa: 'ارزش دانش',
      kicker: 'Lesson 03 · The Value of Knowledge',
      animal: '💡',
      desc: 'Follow inventors and scientists through hard-won discoveries, then master the past progressive and the pronouns that put the emphasis on you.',
      examTotal: 20,
      sections: [
        { icon: '🔬', en: 'Start', fa: 'شروع' },
        { icon: '🖼️', en: 'Get Ready', fa: 'آماده شویم' },
        { icon: '💬', en: 'Conversation', fa: 'گفتگو' },
        { icon: '📚', en: 'New Words and Expressions', fa: 'واژه‌ها و عبارت‌ها' },
        { icon: '📖', en: 'Reading: No Pain No Gain', fa: 'خواندن: نابرده رنج گنج میسر نمی‌شود' },
        { icon: '✅', en: 'Reading Comprehension', fa: 'درک مطلب' },
        { icon: '⏮️', en: 'Grammar: Past Progressive', fa: 'دستور: گذشته استمراری' },
        { icon: '🪞', en: 'See Also: Self Pronouns', fa: 'همچنین ببینید: ضمایر انعکاسی' },
        { icon: '🎧', en: 'Listening and Speaking', fa: 'شنیدن و صحبت کردن' },
        { icon: '🔊', en: 'Pronunciation: Emphatic Stress', fa: 'تلفظ: تکیه تأکیدی' },
        { icon: '✍️', en: 'Writing: Verbs', fa: 'نوشتن: فعل' },
        { icon: '📒', en: 'Glossary', fa: 'واژه‌نامه' },
        { icon: '🇮🇷', en: 'Study Guide for Iranian Students', fa: 'راهنمای دانش‌آموزان ایرانی' },
        { icon: '⚠️', en: 'Common Mistakes', fa: 'اشتباهات رایج' },
        { icon: '🏆', en: 'Final Exam · 20 questions', fa: 'آزمون نهایی · ۲۰ سوال' }
      ]
    },
    4: {
      number: 4,
      title: 'Travel in the Earth',
      fa: 'سفر در زمین',
      kicker: 'Lesson 04 · Travel in the Earth',
      animal: '🧭',
      desc: 'Travel from Madrid to Mashhad, discover the modals that guide a journey, and learn the prepositions and adverbs that describe the way.',
      examTotal: 20,
      sections: [
        { icon: '🧭', en: 'Start', fa: 'شروع' },
        { icon: '🖼️', en: 'Get Ready', fa: 'آماده شویم' },
        { icon: '💬', en: 'Conversation', fa: 'گفتگو' },
        { icon: '📚', en: 'New Words and Expressions', fa: 'واژه‌ها و عبارت‌ها' },
        { icon: '📖', en: 'Reading: Iran, a True Paradise', fa: 'خواندن: ایران، بهشتی واقعی' },
        { icon: '✅', en: 'Reading Comprehension', fa: 'درک مطلب' },
        { icon: '🔑', en: 'Grammar: Modals', fa: 'دستور: افعال کمکی' },
        { icon: '📍', en: 'See Also: Prepositions', fa: 'همچنین ببینید: حروف اضافه' },
        { icon: '🎧', en: 'Listening and Speaking', fa: 'شنیدن و صحبت کردن' },
        { icon: '🔊', en: 'Pronunciation: Contrastive Stress', fa: 'تلفظ: تکیه تقابلی' },
        { icon: '✍️', en: 'Writing: Adverbs', fa: 'نوشتن: قید' },
        { icon: '📒', en: 'Glossary', fa: 'واژه‌نامه' },
        { icon: '🇮🇷', en: 'Study Guide for Iranian Students', fa: 'راهنمای دانش‌آموزان ایرانی' },
        { icon: '⚠️', en: 'Common Mistakes', fa: 'اشتباهات رایج' },
        { icon: '🏆', en: 'Final Exam · 20 questions', fa: 'آزمون نهایی · ۲۰ سوال' }
      ]
    }
  };

  var OPEN_LESSONS = [1, 2, 3, 4];
  var LAST_LESSON_KEY = 'vision.lastLesson';
  var THEME_KEY = { aurora: 'aurora', solar: 'sunset', forest: 'forest' };
  var THEME_COLOR = { aurora: '#0b0520', solar: '#21051d', forest: '#031a17' };

  function lessonId(value) {
    var id = Number(value);
    return LESSONS[id] ? id : 0;
  }

  function lessonPrefix(id) {
    return 'vision.lesson.' + id + '.';
  }

  /* ============================================================
     Per-lesson state, with a migration path from the v1 app
     ============================================================ */
  function readLessonState(id) {
    var meta = LESSONS[id];
    var prefix = lessonPrefix(id);

    var read = function (name, fallback) {
      var key = prefix + name;
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (error) {}
      if (raw !== null) return store.get(key, fallback);
      if (id === 1) return store.get('vision.' + name, fallback);
      return fallback;
    };

    var sections = meta.sections.length;
    var page = clamp(Number(read('page', 0)) || 0, 0, sections - 1);

    var done = read('done', []);
    if (!Array.isArray(done)) done = [];
    done = done.filter(function (n) {
      return Number.isInteger(n) && n >= 0 && n < sections;
    });

    var visited = read('visited', [0]);
    if (!Array.isArray(visited)) visited = [0];
    visited = new Set(visited.filter(function (n) {
      return Number.isInteger(n) && n >= 0 && n < sections;
    }));
    if (!visited.size) visited.add(page);

    var exam = read('exam', null);
    if (!exam || typeof exam.score !== 'number') exam = null;

    return { page: page, done: done, visited: visited, exam: exam };
  }

  var LESSON_STATE = {
    1: readLessonState(1),
    2: readLessonState(2),
    3: readLessonState(3),
    4: readLessonState(4)
  };

  var state = {
    palette: store.get('vision.palette', 'aurora'),
    lang: store.get('vision.lang', 'mix'),
    lesson: lessonId(store.get(LAST_LESSON_KEY, 1)) || 1,
    frameReady: false,
    readerOpen: false,
    tocOpen: false,
    pendingReset: false
  };

  function currentState() {
    return LESSON_STATE[state.lesson];
  }

  function currentMeta() {
    return LESSONS[state.lesson];
  }

  function currentSections() {
    return currentMeta().sections;
  }

  function persist(name, value) {
    store.set(lessonPrefix(state.lesson) + name, value);
  }

  Object.defineProperties(state, {
    page: {
      get: function () { return currentState().page; },
      set: function (value) {
        currentState().page = value;
        persist('page', value);
      }
    },
    done: {
      get: function () { return currentState().done; },
      set: function (value) {
        currentState().done = value;
        persist('done', value);
      }
    },
    visited: {
      get: function () { return currentState().visited; },
      set: function (value) {
        currentState().visited = value;
        persist('visited', Array.from(value));
      }
    },
    exam: {
      get: function () { return currentState().exam; },
      set: function (value) {
        currentState().exam = value;
        persist('exam', value);
      }
    },
    total: {
      get: function () { return currentSections().length; }
    }
  });

  store.set(LAST_LESSON_KEY, state.lesson);

  /* ============================================================
     DOM references
     ============================================================ */
  var reader = $('#reader');
  var book = $('#book');
  var toc = $('#toc');
  var scrim = $('#tocScrim');
  var toast = $('#toast');
  var lessonPayload = $('#lessonPayload');
  var homeRing = $('#homeRing');
  var topbar = $('#topbar');
  var frame = null;
  var closeTimer = 0;
  var flipTimer = 0;
  var toastTimer = 0;
  var lastFocus = null;
  var payloadCache = null;
  var sourceCache = {};

  var ringLength = 2 * Math.PI * 52;
  if (homeRing) {
    homeRing.style.strokeDasharray = ringLength.toFixed(2);
    homeRing.style.strokeDashoffset = ringLength.toFixed(2);
  }

  function readPayloads() {
    if (payloadCache) return payloadCache;
    try {
      payloadCache = JSON.parse((lessonPayload && lessonPayload.textContent) || '{}');
    } catch (error) {
      payloadCache = {};
    }
    return payloadCache;
  }

  /* ============================================================
     Preferences
     ============================================================ */
  function setPalette(name, options) {
    var opts = options || {};
    if (!THEME_KEY[name]) name = 'aurora';
    state.palette = name;
    document.documentElement.dataset.palette = name;

    $$('.palette [data-palette]').forEach(function (button) {
      var on = button.dataset.palette === name;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLOR[name]);

    store.set('vision.palette', name);

    if (opts.broadcast !== false) {
      sendToLesson({ type: 'theme', value: THEME_KEY[name] });
    }
  }

  function setLang(value, options) {
    var opts = options || {};
    if (['en', 'mix', 'fa'].indexOf(value) === -1) value = 'mix';
    state.lang = value;

    $$('.lang-seg [data-lang]').forEach(function (button) {
      var on = button.dataset.lang === value;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    store.set('vision.lang', value);

    if (opts.broadcast !== false) {
      sendToLesson({ type: 'lang', value: value });
    }
  }

  /* ============================================================
     Bridge
     ============================================================ */
  function sendToLesson(message) {
    if (!state.frameReady || !frame || !frame.contentWindow) return;
    var payload = Object.assign({ source: 'vision-shell' }, message);
    try {
      frame.contentWindow.postMessage(payload, '*');
    } catch (error) {}
  }

  /* ============================================================
     Toasts
     ============================================================ */
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('on');
    }, 2800);
  }

  /* ============================================================
     Progress display
     ============================================================ */
  function doneFor(id) {
    var meta = LESSONS[id];
    var values = LESSON_STATE[id].done.filter(function (n) {
      return n >= 0 && n < meta.sections.length;
    });
    return new Set(values).size;
  }

  function percentFor(id) {
    return Math.round(doneFor(id) / LESSONS[id].sections.length * 100);
  }

  function overallProgress() {
    var done = 0;
    var total = 0;
    var explored = 0;

    OPEN_LESSONS.forEach(function (id) {
      done += doneFor(id);
      total += LESSONS[id].sections.length;
      explored += LESSON_STATE[id].visited.size;
    });

    return {
      done: done,
      total: total,
      explored: explored,
      percent: total ? Math.round(done / total * 100) : 0
    };
  }

  function actionLabel(id, page) {
    return (page > 0 ? 'Continue Lesson ' : 'Open Lesson ') + pad(id);
  }

  function updateLessonRow(id) {
    var meta = LESSONS[id];
    var pct = percentFor(id);
    var pctEl = $('#plPct' + id);
    var barEl = $('#plBar' + id);
    var row = $('.progress-lesson[data-open-lesson="' + id + '"]');

    if (pctEl) pctEl.textContent = pct + '%';
    if (barEl) barEl.style.width = pct + '%';
    if (row) {
      row.setAttribute('aria-label', 'Open ' + meta.title + ' progress');
      row.classList.toggle('is-active', state.lesson === id);
    }
  }

  function updateProgressUI() {
    var overview = overallProgress();
    var offset = ringLength * (1 - overview.percent / 100);
    var meta = currentMeta();
    var done = doneFor(state.lesson);

    if (homeRing) homeRing.style.strokeDashoffset = offset.toFixed(2);

    var pct = $('#homePct');
    if (pct) pct.textContent = overview.percent + '%';

    var pctSub = $('#homePctSub');
    if (pctSub) pctSub.textContent = 'of ' + overview.total + ' pages';

    var doneStat = $('#doneStat');
    if (doneStat) doneStat.textContent = overview.done;

    var visitedStat = $('#visitedStat');
    if (visitedStat) visitedStat.textContent = overview.explored;

    var statPages = $('#statPages');
    if (statPages) statPages.textContent = overview.total;

    var statLessons = $('#statLessons');
    if (statLessons) statLessons.textContent = OPEN_LESSONS.length;

    var statExams = $('#statExams');
    if (statExams) {
      var exams = 0;
      OPEN_LESSONS.forEach(function (id) { exams += LESSONS[id].examTotal; });
      statExams.textContent = exams;
    }

    var tocPct = $('#tocPct');
    if (tocPct) tocPct.textContent = Math.round(done / state.total * 100) + '%';

    var tocMeter = $('#tocMeter');
    if (tocMeter) tocMeter.style.width = (done / state.total * 100) + '%';

    var tocDone = $('#tocDone');
    if (tocDone) tocDone.textContent = done + ' of ' + state.total + ' sections complete';

    var resumeNote = $('#resumeNote');
    if (resumeNote) {
      var p1 = LESSON_STATE[1].page;
      resumeNote.textContent = p1 > 0
        ? 'Resume at page ' + pad(p1 + 1) + ' · ' + LESSONS[1].sections[p1].en
        : 'Start from page 01';
    }

    var cardOpen = $('#cardOpen');
    if (cardOpen) {
      var p1Label = LESSON_STATE[1].page > 0 ? 'Continue lesson' : 'Open lesson';
      cardOpen.innerHTML = p1Label + ' <span>→</span>';
    }

    var resumeNote2 = $('#resumeNote2');
    if (resumeNote2) {
      var p2 = LESSON_STATE[2].page;
      resumeNote2.textContent = p2 > 0
        ? 'Resume at page ' + pad(p2 + 1) + ' · ' + LESSONS[2].sections[p2].en
        : 'Start from page 01';
    }

    var resumeNote3 = $('#resumeNote3');
    if (resumeNote3) {
      var p3 = LESSON_STATE[3].page;
      resumeNote3.textContent = p3 > 0
        ? 'Resume at page ' + pad(p3 + 1) + ' · ' + LESSONS[3].sections[p3].en
        : 'Start from page 01';
    }

    var resumeNote4 = $('#resumeNote4');
    if (resumeNote4) {
      var p4 = LESSON_STATE[4].page;
      resumeNote4.textContent = p4 > 0
        ? 'Resume at page ' + pad(p4 + 1) + ' · ' + LESSONS[4].sections[p4].en
        : 'Start from page 01';
    }

    var examText = $('#examText');
    if (examText) {
      examText.textContent = state.exam
        ? 'Lesson ' + pad(state.lesson) + ' exam · ' + state.exam.score + ' / ' + state.exam.total + ' · retake'
        : 'Lesson ' + pad(state.lesson) + ' final exam · ' + meta.examTotal + ' questions';
    }

    var openLesson = $('#openLesson');
    if (openLesson) {
      openLesson.innerHTML = actionLabel(state.lesson, state.page) + ' <span class="btn-arrow">↗</span>';
    }

    var navOpen = $('#navOpen');
    if (navOpen) {
      navOpen.innerHTML = actionLabel(state.lesson, state.page) + ' <span>→</span>';
    }

    var resumeOpen = $('#resumeOpen');
    if (resumeOpen) {
      var resumeLabel = state.page > 0 ? 'Continue Lesson ' + pad(state.lesson) : 'Start Lesson ' + pad(state.lesson);
      resumeOpen.innerHTML = resumeLabel + ' <span>→</span>';
    }

    var lessonTwoOpen = $('#lessonTwoOpen');
    if (lessonTwoOpen) {
      var p2Label = LESSON_STATE[2].page > 0 ? 'Continue lesson' : 'Open lesson';
      lessonTwoOpen.innerHTML = p2Label + ' <span>→</span>';
    }

    var lessonThreeOpen = $('#lessonThreeOpen');
    if (lessonThreeOpen) {
      var p3Label = LESSON_STATE[3].page > 0 ? 'Continue lesson' : 'Open lesson';
      lessonThreeOpen.innerHTML = p3Label + ' <span>→</span>';
    }

    var lessonFourOpen = $('#lessonFourOpen');
    if (lessonFourOpen) {
      var p4Label = LESSON_STATE[4].page > 0 ? 'Continue lesson' : 'Open lesson';
      lessonFourOpen.innerHTML = p4Label + ' <span>→</span>';
    }

    updateLessonRow(1);
    updateLessonRow(2);
    updateLessonRow(3);
    updateLessonRow(4);
  }

  function updateTopbarState() {
    if (!topbar) return;
    topbar.classList.toggle('scrolled', window.scrollY > 18);
  }
