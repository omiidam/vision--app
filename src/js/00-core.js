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
      book: 1,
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
      book: 1,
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
      book: 1,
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
      book: 1,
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
    },
    5: {
      number: 2,
      book: 2,
      title: 'Having a Healthier and Longer Life',
      fa: 'زندگی سالم‌تر و طولانی‌تر',
      kicker: 'Vision 2 · Lesson 02 · A Healthy Life',
      animal: '🌿',
      desc: 'عادت‌های سالم، خواندن دقیق، پیشوند و پسوند، زمان حال کامل، افعال چندبخشی و اسم مصدر را در یک درس کشف کنید.',
      examTotal: 20,
      phases: [
        { no: '01', icon: '🌱', en: 'Warm up', fa: 'آماده‌سازی', indices: [0, 1] },
        { no: '02', icon: '🔎', en: 'Read & discover', fa: 'خواندن و کشف', indices: [2, 3, 4, 5, 6] },
        { no: '03', icon: '🧱', en: 'Word lab', fa: 'کارگاه واژه', indices: [7, 8] },
        { no: '04', icon: '⏳', en: 'Grammar lab', fa: 'کارگاه دستور زبان', indices: [9, 10, 11] },
        { no: '05', icon: '🗣️', en: 'Speak & write', fa: 'گفتن و نوشتن', indices: [12, 13, 14, 15] },
        { no: '06', icon: '🏁', en: 'Review & prove', fa: 'مرور و سنجش', indices: [16, 17] }
      ],
      sections: [
        { icon: '🌿', en: 'Having a Healthier and Longer Life', fa: 'داشتن زندگی سالم‌تر و طولانی‌تر' },
        { icon: '🧩', en: 'Get Ready', fa: 'آماده شویم' },
        { icon: '💬', en: 'Conversation · A healthier lifestyle', fa: 'گفتگو · سبک زندگی سالم‌تر' },
        { icon: '📘', en: 'New Words and Expressions · A', fa: 'واژه‌ها و عبارت‌های جدید · الف' },
        { icon: '📗', en: 'New Words and Expressions · B', fa: 'واژه‌ها و عبارت‌های جدید · ب' },
        { icon: '📖', en: 'Reading · Having a Healthier and Longer Life', fa: 'خواندن · داشتن زندگی سالم‌تر و طولانی‌تر' },
        { icon: '🔎', en: 'Reading Strategy · Skimming and Scanning', fa: 'راهبرد خواندن · مرور سریع و یافتن اطلاعات' },
        { icon: '🧱', en: 'Prefixes and Suffixes', fa: 'پیشوندها و پسوندها' },
        { icon: '💻', en: 'Technology · Two sides of the story', fa: 'فناوری · دو روی یک سکه' },
        { icon: '⏳', en: 'Grammar · Present Perfect Tense', fa: 'دستور زبان · زمان حال کامل' },
        { icon: '🧯', en: 'Grammar in Context · A Firefighter’s Life', fa: 'دستور زبان در متن · زندگی یک آتش‌نشان' },
        { icon: '🔗', en: 'Phrasal Verbs', fa: 'افعال چندبخشی' },
        { icon: '🗣️', en: 'Speaking Strategy · Talking about Past Experiences', fa: 'راهبرد گفتاری · صحبت درباره تجربه‌های گذشته' },
        { icon: '🔊', en: 'Pronunciation · Sentence Stress', fa: 'تلفظ · تکیه جمله' },
        { icon: '✍️', en: 'Grammar · Gerunds', fa: 'دستور زبان · اسم مصدر' },
        { icon: '📝', en: 'Gerunds · Practice and Production', fa: 'اسم مصدر · تمرین و تولید جمله' },
        { icon: '📚', en: 'Lesson 2 · Glossary', fa: 'واژه‌نامه درس ۲' },
        { icon: '🏆', en: 'Final Exam · 20 Questions', fa: 'آزمون نهایی · ۲۰ سؤال' }
      ]
    }
  };

  var BOOKS = {
    1: {
      id: 1,
      name: 'VISION 1',
      fa: 'ویژن ۱',
      grade: 'دهم',
      subtitle: 'خوانندهٔ شیشه‌ای',
      lessons: [1, 2, 3, 4]
    },
    2: {
      id: 2,
      name: 'VISION 2',
      fa: 'ویژن ۲',
      grade: 'یازدهم',
      subtitle: 'خوانندهٔ شیشه‌ای',
      lessons: [5]
    }
  };

  var BOOK_IDS = [1, 2];
  var LAST_LESSON_KEY = 'vision.lastLesson';
  var BOOK_KEY = 'vision.book';
  var THEME_KEY = { aurora: 'aurora', solar: 'sunset', forest: 'forest' };
  var THEME_COLOR = { aurora: '#0b0520', solar: '#21051d', forest: '#031a17' };

  function lessonId(value) {
    var id = Number(value);
    return LESSONS[id] ? id : 0;
  }

  function lessonsForBook(book) {
    var meta = BOOKS[book] || BOOKS[1];
    return meta.lessons.slice();
  }

  function bookForLesson(id) {
    return LESSONS[id] ? LESSONS[id].book : 1;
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
    4: readLessonState(4),
    5: readLessonState(5)
  };

  var initialLesson = lessonId(store.get(LAST_LESSON_KEY, 1)) || 1;
  var savedBook = Number(store.get(BOOK_KEY, bookForLesson(initialLesson)));
  if (!BOOKS[savedBook]) savedBook = bookForLesson(initialLesson);
  if (bookForLesson(initialLesson) !== savedBook) initialLesson = BOOKS[savedBook].lessons[0];

  var state = {
    palette: store.get('vision.palette', 'aurora'),
    lang: store.get('vision.lang', 'mix'),
    lesson: initialLesson,
    book: bookForLesson(initialLesson),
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

  function rememberLesson(id) {
    state.lesson = id;
    store.set(LAST_LESSON_KEY, id);
    store.set('vision.lastLesson.' + bookForLesson(id), id);
  }

  function setBook(value, options) {
    var opts = options || {};
    var book = Number(value);
    if (!BOOKS[book] || book === state.book) return;

    var previousLesson = state.lesson;
    state.book = book;
    store.set(BOOK_KEY, book);

    var list = lessonsForBook(book);
    var remembered = lessonId(store.get('vision.lastLesson.' + book, 0));
    if (!remembered || bookForLesson(remembered) !== book) remembered = 0;

    rememberLesson(remembered || list[0]);

    var lessonChanged = state.lesson !== previousLesson;
    if (lessonChanged) {
      /* A preloaded frame for the previous book would otherwise keep showing
         the wrong lesson until the reader is reopened. */
      teardownFrame();
      resetLoader();
      if (state.readerOpen) ensureFrame();
    }

    buildToc();
    updateReaderUI();
    updateProgressUI();

    document.dispatchEvent(new CustomEvent('vision:book', { detail: { book: book } }));

    if (!opts.silent) {
      showToast(BOOKS[book].fa + ' · ' + (state.readerOpen ? 'درس ' + pad(currentMeta().number) : 'کتابخانه'));
    }
  }

  rememberLesson(state.lesson);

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

    lessonsForBook(state.book).forEach(function (id) {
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

  function lessonNo(id) {
    return pad((LESSONS[id] || {}).number || id);
  }

  function actionLabel(id, page) {
    return (page > 0 ? 'ادامهٔ درس ' : 'باز کردن درس ') + lessonNo(id);
  }

  var CARD_IDS = {
    1: { open: '#cardOpen', note: '#resumeNote' },
    2: { open: '#lessonTwoOpen', note: '#resumeNote2' },
    3: { open: '#lessonThreeOpen', note: '#resumeNote3' },
    4: { open: '#lessonFourOpen', note: '#resumeNote4' },
    5: { open: '#lessonFiveOpen', note: '#resumeNote5' }
  };

  function updateLessonRow(id) {
    var meta = LESSONS[id];
    var pct = percentFor(id);
    var pctEl = $('#plPct' + id);
    var barEl = $('#plBar' + id);
    var row = $('.progress-lesson[data-open-lesson="' + id + '"]');

    if (pctEl) pctEl.textContent = pct + '%';
    if (barEl) barEl.style.width = pct + '%';
    if (row) {
      row.setAttribute('aria-label', 'پیشرفت درس ' + meta.fa);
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
    if (pctSub) pctSub.textContent = 'از ' + overview.total + ' صفحه';

    var doneStat = $('#doneStat');
    if (doneStat) doneStat.textContent = overview.done;

    var visitedStat = $('#visitedStat');
    if (visitedStat) visitedStat.textContent = overview.explored;

    var statPages = $('#statPages');
    if (statPages) statPages.textContent = overview.total;

    var statLessons = $('#statLessons');
    if (statLessons) statLessons.textContent = lessonsForBook(state.book).length;

    var statExams = $('#statExams');
    if (statExams) {
      statExams.textContent = (window.VisionExamBank && window.VisionExamBank.countFor)
        ? window.VisionExamBank.countFor(state.book)
        : (state.book === 2 ? 8 : 31);
    }

    var tocPct = $('#tocPct');
    if (tocPct) tocPct.textContent = Math.round(done / state.total * 100) + '%';

    var tocMeter = $('#tocMeter');
    if (tocMeter) tocMeter.style.width = (done / state.total * 100) + '%';

    var tocDone = $('#tocDone');
    if (tocDone) tocDone.textContent = done + ' از ' + state.total + ' بخش کامل';

    lessonsForBook(state.book).forEach(function (id) {
      var card = CARD_IDS[id];
      if (!card) return;

      var lessonPage = LESSON_STATE[id].page;
      var note = $(card.note);
      if (note) {
        note.textContent = lessonPage > 0
          ? 'ادامه از صفحهٔ ' + pad(lessonPage + 1) + ' · ' + LESSONS[id].sections[lessonPage].en
          : 'از صفحهٔ ۰۱ شروع کنید';
      }

      var open = $(card.open);
      if (open) {
        open.innerHTML = (lessonPage > 0 ? 'ادامهٔ درس' : 'باز کردن درس') + ' <span>→</span>';
      }
    });

    var examText = $('#examText');
    if (examText) {
      examText.textContent = (window.VisionExamSummary && window.VisionExamSummary(state.book)) ||
        'سالن آزمون · ' + (state.book === 2 ? 8 : 31) + ' برگه';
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
      var resumeLabel = state.page > 0 ? 'ادامهٔ درس ' + lessonNo(state.lesson) : 'شروع درس ' + lessonNo(state.lesson);
      resumeOpen.innerHTML = resumeLabel + ' <span>→</span>';
    }

    lessonsForBook(state.book).forEach(updateLessonRow);
  }

  function updateTopbarState() {
    if (!topbar) return;
    topbar.classList.toggle('scrolled', window.scrollY > 18);
  }
