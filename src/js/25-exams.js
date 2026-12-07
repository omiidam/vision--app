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
    lesson: { label: 'Lesson by lesson', fa: 'درس‌به‌درس', icon: '📚', note: '۷ برگهٔ مهارت × ۴ درس', noteFa: 'هفت برگه برای هر درس' },
    midterm: { label: 'Midterm', fa: 'میان‌ترم', icon: '📝', note: '۲ برگهٔ جامع', noteFa: 'دو برگهٔ جامع' },
    final: { label: 'Final term', fa: 'پایان‌ترم', icon: '🎓', note: '۱ برگهٔ جامع', noteFa: 'یک برگهٔ جامع' }
  };

  var LESSON_META = {
    1: { emoji: '🐆', title: 'Saving Nature', fa: 'حفاظت از طبیعت', number: 1 },
    2: { emoji: '🌌', title: 'Wonders of Creation', fa: 'شگفتی‌های آفرینش', number: 2 },
    3: { emoji: '💡', title: 'The Value of Knowledge', fa: 'ارزش دانش', number: 3 },
    4: { emoji: '🧭', title: 'Travel in the Earth', fa: 'سفر در زمین', number: 4 },
    5: { emoji: '🌿', title: 'Having a Healthier and Longer Life', fa: 'زندگی سالم‌تر و طولانی‌تر', number: 2 }
  };

  function currentBook() {
    return (window.BookVision && window.BookVision.getBook) ? window.BookVision.getBook() : 1;
  }

  function lessonMeta(id) {
    var catalog = (window.BookVision && window.BookVision.lessons) || {};
    var meta = catalog[id] || LESSON_META[id];
    if (!meta) return { emoji: '📘', title: '', fa: '', number: id };
    return {
      emoji: meta.emoji || meta.animal || '📘',
      title: meta.title || '',
      fa: meta.fa || '',
      number: meta.number || id
    };
  }

  function lessonNo(id) {
    return pad(lessonMeta(id).number);
  }

  function bookExams(book) {
    var target = book || currentBook();
    return EXAMS.filter(function (exam) {
      return (exam.book || 1) === target;
    });
  }

  function bookLessonIds() {
    if (window.BookVision && window.BookVision.lessonsForBook) {
      return window.BookVision.lessonsForBook(currentBook());
    }
    return [1, 2, 3, 4];
  }

  var TYPE_LABEL = {
    mcq: 'چندگزینه‌ای',
    tf: 'درست / نادرست',
    fill: 'جای خالی',
    image: 'پرسش تصویری',
    desc: 'پاسخ نوشتاری'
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
    var ids = {};
    bookExams().forEach(function (exam) { ids[exam.id] = true; });
    return Object.keys(drafts).filter(function (id) {
      return !!ids[id];
    }).length;
  }

  function recordFor(id) {
    var record = records[id];
    return record && typeof record === 'object' ? record : null;
  }

  function attemptedCount() {
    var ids = {};
    bookExams().forEach(function (exam) { ids[exam.id] = true; });
    return Object.keys(records).filter(function (id) {
      return !!ids[id];
    }).length;
  }

  function averageBest() {
    var ids = {};
    bookExams().forEach(function (exam) { ids[exam.id] = true; });
    var values = Object.keys(records).filter(function (id) {
      return !!ids[id];
    }).map(function (id) {
      return Number(records[id].bestPct) || 0;
    });
    if (!values.length) return 0;
    var total = values.reduce(function (sum, value) { return sum + value; }, 0);
    return Math.round(total / values.length);
  }

  function summary(book) {
    var target = book || currentBook();
    var count = EXAMS.filter(function (exam) { return (exam.book || 1) === target; }).length;
    var attempted = attemptedCount();
    var pending = draftCount();
    return 'سالن آزمون · ' + count + ' برگه' +
      (attempted ? ' · ' + attempted + ' انجام‌شده' : '') +
      (pending ? ' · ' + pending + ' در جریان' : '');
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
    if (info.types.mcq) chips.push('چندگزینه‌ای');
    if (info.types.tf) chips.push('درست / نادرست');
    if (info.types.fill) chips.push('جای خالی');
    if (info.types.image) chips.push('تصویری');
    if (info.types.written) chips.push('نوشتاری');
    return chips.map(function (chip) {
      return '<span>' + chip + '</span>';
    }).join('');
  }

  function examKicker(exam) {
    if (exam.type === 'lesson') {
      var meta = lessonMeta(exam.lesson);
      return 'درس ' + lessonNo(exam.lesson) + ' · ' + meta.fa;
    }
    var covered = coveredLessons(exam.lesson).map(lessonNo);
    return exam.fa + ' · درس' + (covered.length > 1 ? '‌های ' : ' ') + covered.join('–');
  }

  function examTitle(exam) {
    if (exam.type === 'lesson') return 'برگهٔ ' + SKILLS[exam.skill].fa;
    return exam.fa;
  }

  function coveredLessons(value) {
    if (value === '1-4') return [1, 2, 3, 4];
    if (typeof value === 'string' && value.indexOf('-') >= 0) {
      return value.split('-').map(Number);
    }
    return [Number(value)];
  }

  function statusFor(record) {
    if (!record) return { text: 'شرکت نکرده', cls: '' };
    var pct = Number(record.bestPct) || 0;
    if (pct >= 70) return { text: 'قبول · ' + pct + '%', cls: 'is-pass' };
    return { text: 'نیاز به مرور · ' + pct + '%', cls: 'is-review' };
  }

  /* ============================================================
     Section rendering
     ============================================================ */
  function syncBook() {
    var ids = bookLessonIds();
    var list = bookExams();
    if (ids.indexOf(state.lesson) === -1) state.lesson = ids[0];
    if (!list.some(function (exam) { return exam.type === state.type; })) {
      state.type = list.some(function (exam) { return exam.type === 'lesson'; }) ? 'lesson' : 'final';
    }
    if (state.type === 'lesson' && !list.some(function (exam) {
      return exam.type === 'lesson' && exam.lesson === state.lesson;
    })) {
      state.lesson = ids[0];
    }
  }

  function render() {
    syncBook();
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

    var list = bookExams();
    var notes = {
      lesson: list.length + ' برگهٔ مهارت',
      midterm: 'برگه‌های جامع',
      final: 'برگهٔ جامع پایانی'
    };

    wrap.innerHTML = ['lesson', 'midterm', 'final'].filter(function (type) {
      return list.some(function (exam) { return exam.type === type; });
    }).map(function (type) {
      var meta = TYPE_META[type];
      var count = list.filter(function (exam) { return exam.type === type; }).length;
      var on = state.type === type;
      return '<button type="button" class="exam-tab' + (on ? ' on' : '') + '"' +
        ' data-exam-type="' + type + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' +
        '<span class="et-icon" aria-hidden="true">' + meta.icon + '</span>' +
        '<span class="et-copy"><b lang="fa">' + meta.fa + '</b><small lang="en">' + meta.label + '</small></span>' +
        '<span class="et-count">' + count + '</span>' +
        '<span class="et-note" lang="fa">' + notes[type] + '</span>' +
        '</button>';
    }).join('');
  }

  function renderDash() {
    var total = bookExams().length;
    var attempted = attemptedCount();
    var pct = total ? Math.round(attempted / total * 100) : 0;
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
    if (main) main.textContent = attempted + ' از ' + total;

    var sub = $('#examDashSub');
    if (sub) {
      sub.textContent = attempted
        ? 'میانگین بهترین نمره ' + averageBest() + '% · ذخیره‌شده روی این دستگاه'
        : 'بهترین نمرات و پیش‌نویس‌ها روی این دستگاه ذخیره می‌شوند.';
    }
  }

  function renderHallChrome() {
    var total = bookExams().length;
    var attempted = attemptedCount();
    var pending = draftCount();
    var pct = total ? Math.round(attempted / total * 100) : 0;

    var pctEl = $('#hallPct');
    if (pctEl) pctEl.textContent = pct + '%';

    var main = $('#hallMain');
    if (main) {
      main.textContent = attempted + ' از ' + total + ' برگه' +
        (pending ? ' · ' + pending + ' در جریان' : '');
    }
  }

  function renderCrumbs() {
    var wrap = $('#examCrumbs');
    if (!wrap) return;

    var meta = TYPE_META[state.type];
    var parts = ['<span lang="fa">سالن آزمون</span>', '<i aria-hidden="true">›</i>', '<span lang="fa">' + meta.fa + '</span>'];

    if (state.type === 'lesson') {
      var lesson = lessonMeta(state.lesson);
      parts.push('<i aria-hidden="true">›</i>');
      parts.push('<b lang="fa">درس ' + lessonNo(state.lesson) + ' · ' + lesson.fa + '</b>');
    } else if (state.type === 'midterm') {
      parts.push('<i aria-hidden="true">›</i>');
      parts.push('<b lang="fa">درس‌های ' + bookLessonIds().map(function (id) {
        return lessonNo(id);
      }).join('–') + '</b>');
    } else {
      parts.push('<i aria-hidden="true">›</i>');
      parts.push('<b lang="fa">درس‌های ' + bookLessonIds().map(function (id) {
        return lessonNo(id);
      }).join('–') + '</b>');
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
    var papers = bookExams().filter(function (exam) {
      return exam.type === 'lesson' && exam.lesson === state.lesson;
    });

    var rail = bookLessonIds().map(function (id) {
      var meta = lessonMeta(id);
      var all = bookExams().filter(function (exam) {
        return exam.type === 'lesson' && exam.lesson === id;
      });
      var done = all.filter(function (exam) { return !!recordFor(exam.id); }).length;
      var pct = all.length ? Math.round(done / all.length * 100) : 0;
      var on = state.lesson === id;
      return '<button type="button" class="exam-lesson' + (on ? ' on' : '') + '"' +
        ' data-exam-lesson="' + id + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' +
        '<span class="el-emoji" aria-hidden="true">' + meta.emoji + '</span>' +
        '<span class="el-copy"><b lang="fa">' + meta.fa + '</b><small lang="en">' + meta.title + '</small></span>' +
        '<span class="el-count">' + done + '/' + all.length + '</span>' +
        '<span class="el-progress" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
        '</button>';
    }).join('');

    return '<div class="exam-lesson-bar" role="tablist" aria-label="انتخاب درس">' + rail + '</div>' +
      '<div class="exam-skill-grid">' + papers.map(paperCard).join('') + '</div>';
  }

  function paperCard(exam) {
    var skill = SKILLS[exam.skill];
    var info = metrics(exam);
    var record = recordFor(exam.id);
    var draft = draftFor(exam.id);
    var status = draft ? { text: 'در جریان · ذخیره‌شده', cls: 'is-draft' } : statusFor(record);
    var bestPct = record ? Number(record.bestPct) || 0 : 0;
    var paperNo = bookExams().filter(function (item) {
      return item.type === 'lesson' && item.lesson === exam.lesson;
    }).indexOf(exam) + 1;

    return '<article class="exam-paper" style="--ep-accent:' + skill.accent + '">' +
      '<span class="ep-topline" aria-hidden="true"></span>' +
      '<div class="ep-top">' +
        '<span class="ep-icon" aria-hidden="true">' + skill.icon + '</span>' +
        '<span class="ep-kind" lang="fa">برگهٔ ' + pad(paperNo) + ' · ' + skill.fa + '</span>' +
        '<span class="ep-stamp ' + status.cls + '">' + esc(status.text) + '</span>' +
      '</div>' +
      '<h3 lang="fa" dir="rtl">' + skill.fa + '</h3>' +
      '<p class="ep-fa" lang="en" dir="ltr">' + skill.name + '</p>' +
      '<p class="ep-desc" lang="fa" dir="rtl">' + skill.blurbFa + '</p>' +
      '<p class="ep-focus" lang="fa" dir="rtl">' + esc(exam.focusFa) + '</p>' +
      '<div class="ep-meta">' +
        '<span lang="fa">' + info.questions + ' پرسش</span>' +
        '<span lang="fa">~' + exam.minutes + ' دقیقه</span>' +
        '<span lang="fa">' + info.points + ' نمره</span>' +
      '</div>' +
      '<div class="ep-types" aria-label="انواع پرسش">' + typeChips(info) + '</div>' +
      '<div class="ep-score">' +
        '<span class="ep-meter" aria-hidden="true"><i style="width:' + bestPct + '%"></i></span>' +
        '<small lang="fa">' + (draft ? 'پاسخ‌ها روی این دستگاه نگه داشته شده' : record ? 'بهترین ' + bestPct + '%' : 'هنوز تلاشی نشده') + '</small>' +
      '</div>' +
      '<button type="button" class="ep-start" data-exam-start="' + exam.id + '" lang="fa">' +
        (draft ? 'ادامهٔ برگه' : record ? 'آزمون دوباره' : 'شروع برگه') + ' <span aria-hidden="true">→</span>' +
      '</button>' +
    '</article>';
  }

  function renderDossierStage(type) {
    var list = bookExams().filter(function (exam) { return exam.type === type; });
    var intro = type === 'midterm'
      ? '<div class="exam-note"><span class="en-icon" aria-hidden="true">🧭</span><div>' +
          '<b lang="fa">ایستگاه‌های میانی.</b>' +
          '<p lang="fa">برگه‌های میان‌ترم، درس‌های خوانده‌شده را با واژه، دستور، خواندن، گفت‌وگو و تلفظ ترکیب می‌کنند.</p>' +
        '</div></div>'
      : '<div class="exam-note"><span class="en-icon" aria-hidden="true">🎓</span><div>' +
          '<b lang="fa">آزمون پایانی کامل.</b>' +
          '<p lang="fa">' + (currentBook() === 2
            ? 'درس ۲ ویژن ۲ با پرسش‌های نمره‌دار و پاسخ‌های نوشتاری، همهٔ مهارت‌های درس را می‌سنجد.'
            : 'هر چهار درس و هر هفت مهارت، با ۱۸ پرسش نمره‌دار و ۲ پاسخ نوشتاری.') + '</p>' +
        '</div></div>';

    return intro + '<div class="exam-dossier-grid' + (type === 'final' ? ' is-final' : '') + '">' +
      list.map(function (exam) { return dossierCard(exam, type === 'final'); }).join('') +
      '</div>';
  }

  function dossierCard(exam, wide) {
    var info = metrics(exam);
    var record = recordFor(exam.id);
    var draft = draftFor(exam.id);
    var status = draft ? { text: 'در جریان · ذخیره‌شده', cls: 'is-draft' } : statusFor(record);
    var lessons = coveredLessons(exam.lesson);
    var accent = exam.type === 'final' ? '#ffd166' : (exam.id === 'mid-b' ? '#36f1cd' : '#8b5cff');
    var sealTop = exam.type === 'final' ? 'پایان' : 'میان‌ترم';
    var sealBig = exam.type === 'final' ? lessonNo(exam.lesson) : exam.title.slice(-1);

    var tags = lessons.map(function (id) {
      var meta = lessonMeta(id);
      return '<span class="ed-tag" lang="fa">' + meta.emoji + ' درس ' + lessonNo(id) + ' · ' + meta.fa + '</span>';
    }).join('');

    var coverage = exam.type === 'final'
      ? '<div class="ed-coverage" aria-label="پوشش درس‌ها">' +
          lessons.map(function (id) {
            var meta = lessonMeta(id);
            return '<span lang="fa"><b>' + lessonNo(id) + '</b> ' + meta.fa + '</span>';
          }).join('') +
        '</div>'
      : '<p class="ed-focus" lang="fa" dir="rtl">' + esc(exam.focusFa) + '</p>';

    var dossierTitle = exam.type === 'final'
      ? (currentBook() === 2 ? 'یک درس · یک مسیر' : 'یک کتاب · چهار سفر')
      : 'درس‌های ' + lessons.map(lessonNo).join('–');

    return '<article class="exam-dossier' + (wide ? ' exam-final' : '') + '" style="--ed-accent:' + accent + '">' +
      '<div class="ed-seal" aria-hidden="true"><span>' + sealTop + '</span><b>' + sealBig + '</b></div>' +
      '<div class="ed-body">' +
        '<div class="ed-top"><span class="ed-kicker" lang="fa">' + (exam.type === 'final' ? 'برگهٔ جامع' : 'برگهٔ میان‌ترم ' + sealBig) + '</span>' +
          '<span class="ed-stamp ' + status.cls + '">' + esc(status.text) + '</span></div>' +
        '<h3 lang="fa" dir="rtl">' + dossierTitle + '</h3>' +
        '<p class="ed-fa" dir="rtl">' + exam.fa + '</p>' +
        '<div class="ed-tags">' + tags + '</div>' +
        coverage +
        '<div class="ed-meta">' +
          '<span lang="fa">' + info.questions + ' پرسش</span>' +
          '<span lang="fa">' + info.points + ' نمره</span>' +
          '<span lang="fa">' + info.written + ' نوشتاری</span>' +
          '<span lang="fa">~' + exam.minutes + ' دقیقه</span>' +
        '</div>' +
        '<div class="ed-foot">' +
          '<button type="button" class="ed-start" data-exam-start="' + exam.id + '" lang="fa">' +
            (draft ? 'ادامهٔ ' : record ? 'آزمون دوبارهٔ ' : 'شروع ') + (exam.type === 'final' ? 'پایان‌ترم' : 'میان‌ترم') +
            ' <span aria-hidden="true">→</span>' +
          '</button>' +
          '<span class="ed-best" lang="fa">' + (draft ? 'پاسخ‌ها روی این دستگاه نگه داشته شده' : record ? 'بهترین ' + (Number(record.bestPct) || 0) + '%' : 'هنوز تلاشی نشده') + '</span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function updateChip() {
    window.VisionExamBank = {
      count: EXAMS.length,
      countFor: function (book) { return bookExams(book).length; },
      examsFor: function (book) { return bookExams(book); }
    };
    window.VisionExamSummary = summary;

    var chip = $('#examText');
    if (chip) chip.textContent = summary();

    var stat = $('#statExams');
    if (stat) stat.textContent = bookExams().length;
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
    $('#examNavHint').textContent = draft ? 'پیش‌نویس بازیابی شد · پاسخ‌ها ذخیره شده‌اند' : 'برای رفتن، روی شماره بزنید';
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
      timer.innerHTML = '<span aria-hidden="true">✓</span> <span lang="fa">پایان</span>';
      timer.classList.remove('is-low');
      return;
    }

    state.remaining = Math.max(0, Math.round((state.deadline - Date.now()) / 1000));
    timer.innerHTML = '<span aria-hidden="true">⏱</span> ' + formatTime(state.remaining) + ' <small lang="fa">باقی‌مانده</small>';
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
      (state.flags[state.index] ? '<span class="ex-flagged" lang="fa">⚑ نشان‌شده</span>' : '') +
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
    if (item.type === 'desc') return 'نوشتاری · بدون نمرهٔ خودکار';
    if (item.type === 'fill') {
      return item.blanks.length + ' نمره';
    }
    return '۱ نمره';
  }

  function audioBlock(script) {
    return '<div class="ex-audio">' +
      '<button type="button" class="ex-play" data-ex-play="' + esc(script) + '">' +
        '<span aria-hidden="true">▶</span> <span lang="fa">پخش صدا</span>' +
      '</button>' +
      '<span class="ex-audio-note" lang="fa">گوش کنید، سپس پاسخ دهید. می‌توانید دوباره پخش کنید.</span>' +
      '<details class="ex-transcript"><summary lang="fa">نمایش متن</summary><p dir="ltr">' + esc(script) + '</p></details>' +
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
      return '<div class="ex-options" role="group" aria-label="گزینه‌های پاسخ">' + options + '</div>';
    }

    if (item.type === 'tf') {
      var value = state.answers[state.index];
      return '<div class="ex-options ex-tf" role="group" aria-label="درست یا نادرست">' +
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
            ' aria-label="جای خالی ' + (index + 1) + '">';
        }
      });

      return '<div class="ex-fill">' + body + '</div>' +
        '<p class="ex-desc-note" lang="fa">در هر جای خالی یک واژه یا عبارت کوتاه بنویسید. املا مهم است.</p>';
    }

    if (item.type === 'desc') {
      var text = typeof state.answers[state.index] === 'string' ? state.answers[state.index] : '';
      return '<textarea class="ex-textarea" data-ex-desc rows="6" placeholder="پاسخ خود را به انگلیسی بنویسید…" aria-label="پاسخ نوشتاری">' +
        esc(text) +
      '</textarea>' +
        '<p class="ex-desc-note" lang="fa">این پاسخ برای مرور خودتان ذخیره می‌شود و نمرهٔ خودکار ندارد.</p>';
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

      var label = 'پرسش ' + (index + 1) +
        (answered ? '، پاسخ‌داده' : '، بی‌پاسخ') +
        (state.flags[index] ? '، نشان‌شده' : '');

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
      flag.innerHTML = on ? '<span lang="fa">⚑ نشان‌شده</span>' : '<span lang="fa">⚑ نشان برای مرور</span>';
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
        'این برگه تمام شود؟',
        'شما ' + missing + ' پرسش بی‌پاسخ دارید. پرسش‌های بی‌پاسخ نمرهٔ صفر می‌گیرند.',
        'پایان برگه',
        'ادامهٔ کار',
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
      ? 'عالی بود — این برگه را کامل یاد گرفتید.'
      : result.pct >= 75
        ? 'نتیجهٔ خوبی است. یادداشت‌ها را مرور کنید و ادامه دهید.'
        : result.pct >= 50
          ? 'شروع محکمی است. مرور زیر نشان می‌دهد بعد چه چیزی را تمرین کنید.'
          : 'به تمرین ادامه دهید. یادداشت‌های زیر را بخوانید و بعد دوباره آزمون بدهید.';

    var review = result.details.map(function (detail, index) {
      var item = detail.item;
      var cls = item.type === 'desc'
        ? 'is-written'
        : detail.correct
          ? 'is-correct'
          : 'is-wrong';

      var status = item.type === 'desc'
        ? (detail.text ? 'پاسخ نوشتاری' : 'بدون پاسخ')
        : detail.correct
          ? 'درست'
          : (detail.total > 1 ? detail.earned + ' / ' + detail.total + ' جای خالی' : 'نادرست');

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
        '<p class="exr-answer"><b lang="fa">پاسخ شما:</b> ' + esc(user) + '</p>' +
        (item.type === 'desc'
          ? '<p class="exr-model"><b lang="fa">پاسخ نمونه:</b> ' + esc(item.model) + '</p>'
          : '<p class="exr-answer"><b lang="fa">پاسخ درست:</b> ' + esc(correctText(item)) + '</p>') +
        (item.explain ? '<p class="exr-explain">' + esc(item.explain) + '</p>' : '') +
      '</article>';
    }).join('');

    var singleLesson = exam.type === 'lesson' ? exam.lesson : 0;

    var html = '<div class="exr">' +
      '<div class="exr-head">' +
        '<div class="exr-ring" style="--pct:' + result.pct + '">' +
          '<b>' + result.pct + '%</b><small lang="fa">نمره</small>' +
        '</div>' +
        '<div class="exr-head-copy">' +
          '<span class="exr-kicker" lang="fa">کارنامه · ' + esc(examKicker(exam)) + '</span>' +
          '<h2 lang="fa" dir="rtl">' + esc(examTitle(exam)) + '</h2>' +
          '<p class="exr-lead" lang="fa" dir="rtl">' + message + ' شما <b>' + result.earned + ' از ' + result.total + '</b> نمره گرفتید' +
            (result.written ? ' و ' + result.written + ' پاسخ نوشتاری نوشتید.' : '.') +
          '</p>' +
          '<div class="exr-stamps">' +
            '<span class="exr-stamp ' + (passed ? 'is-pass' : 'is-review') + '" lang="fa">' +
              (passed ? 'قبول' : 'نیاز به تمرین') +
            '</span>' +
            '<span>⏱ ' + formatTime(result.elapsed) + '</span>' +
            '<span lang="fa">' + (record ? record.attempts : 1) + ' تلاش</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="exr-actions">' +
        '<button type="button" class="exr-primary" data-exam-retake lang="fa">آزمون دوباره <span aria-hidden="true">↻</span></button>' +
        '<button type="button" class="exr-ghost" data-exam-back lang="fa">بازگشت به سالن آزمون</button>' +
        (singleLesson ? '<button type="button" class="exr-ghost" data-exam-lesson="' + singleLesson + '" lang="fa">باز کردن درس ' + lessonNo(singleLesson) + ' →</button>' : '') +
      '</div>' +
      '<div class="exr-review-head"><b lang="fa">مرور پاسخ‌ها</b><span lang="fa">' + result.details.length + ' پرسش</span></div>' +
      '<div class="exr-review">' + review + '</div>' +
    '</div>';

    var paper = $('#examPaper');
    if (paper) {
      paper.innerHTML = html;
      paper.scrollTop = 0;
    }

    $('#examRunnerTitle').textContent = 'کارنامه';
    $('#examRunnerKicker').textContent = examKicker(exam);
    $('#examAnswered').textContent = result.earned;
    $('#examTotalQ').textContent = result.total;
    $('#examNavHint').textContent = 'پاسخ‌های خود را مرور کنید';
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
        'از این آزمون خارج می‌شوید؟',
        'پاسخ‌های شما به‌صورت پیش‌نویس روی این دستگاه ذخیره می‌شود تا بعداً بتوانید برگه را ادامه دهید.',
        'خروج از آزمون',
        'ادامهٔ کار',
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
    document.addEventListener('vision:book', function () {
      syncBook();
      updateChip();
      if (state.hallOpen) render();
    });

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
          reset.textContent = 'برای بازنشانی تاریخچه دوباره بزنید';
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            resetArmed = false;
            reset.classList.remove('armed');
            reset.textContent = 'بازنشانی تاریخچهٔ آزمون';
          }, 3200);
          return;
        }

        resetArmed = false;
        reset.classList.remove('armed');
        reset.textContent = 'بازنشانی تاریخچهٔ آزمون';
        records = {};
        drafts = {};
        saveRecords();
        saveDrafts();
        render();
        notify('تاریخچهٔ آزمون‌ها پاک شد');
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

  window.VisionExamHall = {
    refresh: function () {
      syncBook();
      updateChip();
      if (state.hallOpen) render();
    },
    countFor: function (book) { return bookExams(book).length; },
    open: openHall,
    close: closeHall
  };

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
