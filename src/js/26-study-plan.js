(function () {
  'use strict';

  var STORE_KEY = 'vision.studyPlan.v1';
  var LESSON_IDS = [1, 2, 3, 4];

  /* Every section of the book belongs to exactly one phase. */
  var PHASES = [
    { no: '01', icon: '🌱', en: 'Warm up', fa: 'آماده‌سازی', indices: [0, 1] },
    { no: '02', icon: '🔎', en: 'Read & discover', fa: 'خواندن و کشف', indices: [2, 3, 4, 5] },
    { no: '03', icon: '🧩', en: 'Grammar lab', fa: 'کارگاه دستور زبان', indices: [6, 7] },
    { no: '04', icon: '🎧', en: 'Listen & speak', fa: 'شنیدن و صحبت کردن', indices: [8, 9] },
    { no: '05', icon: '✍️', en: 'Write & review', fa: 'نوشتن و مرور', indices: [10, 11, 12, 13] },
    { no: '06', icon: '🏁', en: 'Prove it', fa: 'سنجش پایانی', indices: [14] }
  ];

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

  function loadDone() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function saveDone() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(done));
    } catch (error) {}
  }

  function lessons() {
    return (window.BookVision && window.BookVision.lessons) || {};
  }

  function notify(message) {
    if (window.BookVision && window.BookVision.showToast) {
      window.BookVision.showToast(message);
    }
  }

  var done = loadDone();
  var resetArmed = false;
  var resetTimer = 0;
  var tree = null;
  var state = { pageOpen: false };

  /* ============================================================
     Render
     ============================================================ */
  function sectionKey(lesson, index) {
    return 'l' + lesson + '-s' + index;
  }

  function branchHtml(lesson, meta) {
    var phases = PHASES.map(function (phase) {
      return phaseHtml(lesson, meta.sections, phase);
    }).join('');

    return '<details class="sp-branch" data-sp-branch="' + lesson + '"' + (lesson === 1 ? ' open' : '') + '>' +
      '<summary class="sp-branch-head">' +
        '<span class="sp-branch-node" aria-hidden="true">' + meta.animal + '</span>' +
        '<span class="sp-branch-copy">' +
          '<span class="sp-branch-kicker" lang="fa">درس ' + pad(lesson) + ' · ۱۵ بخش</span>' +
          '<b lang="fa" dir="rtl">' + esc(meta.fa) + '</b>' +
          '<small lang="en" dir="ltr">' + esc(meta.title) + '</small>' +
        '</span>' +
        '<span class="sp-branch-meter" aria-hidden="true"><i></i></span>' +
        '<span class="sp-branch-count">0/15</span>' +
        '<span class="sp-branch-chevron" aria-hidden="true">▾</span>' +
      '</summary>' +
      '<div class="sp-branch-body">' + phases + '</div>' +
    '</details>';
  }

  function phaseHtml(lesson, sections, phase) {
    var leaves = phase.indices.map(function (index) {
      return leafHtml(lesson, sections[index], index);
    }).join('');

    return '<div class="sp-phase" data-sp-phase="' + lesson + '-' + phase.no + '">' +
      '<div class="sp-phase-head">' +
        '<span class="sp-phase-node" aria-hidden="true">' + phase.icon + '</span>' +
        '<span class="sp-phase-copy">' +
          '<span class="sp-phase-no" lang="fa">مرحله ' + phase.no + '</span>' +
          '<b lang="fa" dir="rtl">' + phase.fa + '</b>' +
          '<small lang="en" dir="ltr">' + phase.en + '</small>' +
        '</span>' +
        '<span class="sp-phase-count">0/' + phase.indices.length + '</span>' +
      '</div>' +
      '<ul class="sp-leaves">' + leaves + '</ul>' +
    '</div>';
  }

  function leafHtml(lesson, section, index) {
    if (!section) return '';
    var key = sectionKey(lesson, index);
    var isDone = !!done[key];
    var action = isDone ? 'برداشتن علامت انجام' : 'علامت‌گذاری به‌عنوان انجام‌شده';

    return '<li class="sp-leaf' + (isDone ? ' is-done' : '') + '" data-sp-leaf="' + key + '">' +
      '<button type="button" class="sp-check" data-sp-check="' + key + '"' +
        ' data-sp-name="' + esc(section.fa) + ' / ' + esc(section.en) + '"' +
        ' aria-pressed="' + (isDone ? 'true' : 'false') + '"' +
        ' aria-label="' + action + ': ' + esc(section.fa) + '"></button>' +
      '<button type="button" class="sp-leaf-main" data-sp-open="' + lesson + '" data-sp-page="' + index + '">' +
        '<span class="sp-leaf-icon" aria-hidden="true">' + section.icon + '</span>' +
        '<span class="sp-leaf-copy">' +
          '<b lang="fa" dir="rtl">' + esc(section.fa) + '</b>' +
          '<small lang="en" dir="ltr">' + esc(section.en) + '</small>' +
        '</span>' +
        '<span class="sp-leaf-go" aria-hidden="true">→</span>' +
      '</button>' +
    '</li>';
  }

  function render() {
    tree = $('#studyPlanTree');
    if (!tree) return;

    var books = lessons();
    var html = '<div class="sp-root">' +
      '<span class="sp-root-icon" aria-hidden="true">🌳</span>' +
      '<span class="sp-root-copy">' +
        '<b lang="fa" dir="rtl">مسیر یادگیری انگلیسی · کتاب ویژن ۱</b>' +
        '<small lang="en" dir="ltr">Vision 1 · English learning path</small>' +
      '</span>' +
      '<span class="sp-root-meta" lang="fa">۴ درس · ۶ مرحله · ۶۰ بخش</span>' +
    '</div><div class="sp-branches">';

    LESSON_IDS.forEach(function (id) {
      if (books[id]) html += branchHtml(id, books[id]);
    });

    html += '</div>';
    tree.innerHTML = html;
    refresh();
    updateExpandButton();
  }

  /* ============================================================
     Progress
     ============================================================ */
  function totalSections() {
    var books = lessons();
    return LESSON_IDS.reduce(function (sum, id) {
      return sum + (books[id] ? books[id].sections.length : 0);
    }, 0);
  }

  function validDoneCount() {
    var books = lessons();
    return Object.keys(done).filter(function (key) {
      var match = /^l(\d+)-s(\d+)$/.exec(key);
      if (!match) return false;
      var id = Number(match[1]);
      var index = Number(match[2]);
      return !!books[id] && index >= 0 && index < books[id].sections.length;
    }).length;
  }

  function refresh() {
    var books = lessons();
    var total = totalSections();
    var complete = validDoneCount();
    var pct = total ? Math.round(complete / total * 100) : 0;

    var pctEl = $('#spPct');
    if (pctEl) pctEl.textContent = pct + '%';

    var doneEl = $('#spDone');
    if (doneEl) doneEl.textContent = complete;

    var totalEl = $('#spTotal');
    if (totalEl) totalEl.textContent = total;

    var ring = $('#spRing');
    if (ring) {
      var radius = 26;
      var circumference = 2 * Math.PI * radius;
      ring.style.strokeDasharray = circumference.toFixed(2);
      ring.style.strokeDashoffset = (circumference * (1 - pct / 100)).toFixed(2);
    }

    var pagePct = $('#spPagePct');
    if (pagePct) pagePct.textContent = pct + '%';

    var pageBar = $('#spPageBar');
    if (pageBar) pageBar.style.width = pct + '%';

    var completeLessons = LESSON_IDS.filter(function (id) {
      var meta = books[id];
      if (!meta) return false;
      return meta.sections.every(function (section, index) {
        return !!done[sectionKey(id, index)];
      });
    }).length;

    var pageMain = $('#spPageMain');
    if (pageMain) {
      pageMain.textContent = complete + ' از ' + total + ' بخش · ' +
        completeLessons + ' از ۴ درس';
    }

    LESSON_IDS.forEach(function (id) {
      var meta = books[id];
      if (!meta) return;
      var branch = $('[data-sp-branch="' + id + '"]', tree);
      if (!branch) return;

      var lessonDone = meta.sections.reduce(function (sum, section, index) {
        return sum + (done[sectionKey(id, index)] ? 1 : 0);
      }, 0);

      var count = $('.sp-branch-count', branch);
      if (count) count.textContent = lessonDone + '/' + meta.sections.length;

      var meter = $('.sp-branch-meter i', branch);
      if (meter) meter.style.width = Math.round(lessonDone / meta.sections.length * 100) + '%';

      branch.classList.toggle('is-complete', lessonDone === meta.sections.length);

      PHASES.forEach(function (phase) {
        var phaseEl = $('[data-sp-phase="' + id + '-' + phase.no + '"]', branch);
        if (!phaseEl) return;
        var phaseDone = phase.indices.reduce(function (sum, index) {
          return sum + (done[sectionKey(id, index)] ? 1 : 0);
        }, 0);
        var phaseCount = $('.sp-phase-count', phaseEl);
        if (phaseCount) phaseCount.textContent = phaseDone + '/' + phase.indices.length;
        phaseEl.classList.toggle('is-complete', phaseDone === phase.indices.length);
      });
    });

    var lessonEl = $('#spLessons');
    if (lessonEl) lessonEl.textContent = completeLessons;
  }

  function updateExpandButton() {
    var button = $('#spExpand');
    if (!button || !tree) return;
    var branches = $$('.sp-branch', tree);
    var allOpen = branches.length > 0 && branches.every(function (branch) { return branch.open; });
    button.textContent = allOpen ? 'بستن همه' : 'باز کردن همه';
  }

  /* ============================================================
     The study tree page
     ============================================================ */
  function openPage() {
    var page = $('#studyPlanPage');
    if (!page) return;

    if (!tree || !tree.children.length) render();
    state.pageOpen = true;
    page.classList.add('open');
    page.setAttribute('aria-hidden', 'false');
    document.body.classList.add('study-plan-open');

    var scroll = $('#studyPageScroll');
    if (scroll) scroll.scrollTop = 0;

    window.setTimeout(function () {
      var back = $('#closeStudyPage');
      if (back) back.focus();
    }, 60);
  }

  function closePage() {
    var page = $('#studyPlanPage');
    if (!page || !state.pageOpen) return;

    state.pageOpen = false;
    page.classList.remove('open');
    page.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('study-plan-open');

    var opener = $('#openStudyPlan');
    if (opener) {
      try { opener.focus({ preventScroll: true }); } catch (error) {}
    }
  }

  /* ============================================================
     Events
     ============================================================ */
  function bind() {
    var page = $('#studyPlanPage');
    if (!page || !tree) return;

    document.addEventListener('click', function (event) {
      if (event.target.closest('[data-study-open]')) {
        event.preventDefault();
        openPage();
        return;
      }
      if (event.target.closest('#closeStudyPage')) {
        closePage();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !state.pageOpen) return;
      if (document.querySelector('#reader.open') ||
          document.querySelector('#examRunner.open') ||
          document.querySelector('#examHall.open')) return;
      closePage();
    }, true);

    page.addEventListener('click', function (event) {
      var check = event.target.closest('[data-sp-check]');
      if (check) {
        var key = check.dataset.spCheck;
        if (done[key]) delete done[key];
        else done[key] = true;
        saveDone();
        var leaf = check.closest('.sp-leaf');
        if (leaf) leaf.classList.toggle('is-done', !!done[key]);
        check.setAttribute('aria-pressed', done[key] ? 'true' : 'false');
        check.setAttribute('aria-label', (done[key] ? 'برداشتن علامت انجام' : 'علامت‌گذاری به‌عنوان انجام‌شده') + ': ' + check.dataset.spName);
        refresh();
        return;
      }

      var open = event.target.closest('[data-sp-open]');
      if (open && window.BookVision && window.BookVision.openLesson) {
        window.BookVision.openLesson(Number(open.dataset.spOpen), Number(open.dataset.spPage));
        return;
      }

      var expand = event.target.closest('#spExpand');
      if (expand) {
        var branches = $$('.sp-branch', tree);
        var allOpen = branches.length > 0 && branches.every(function (branch) { return branch.open; });
        branches.forEach(function (branch) { branch.open = !allOpen; });
        updateExpandButton();
        return;
      }

      var reset = event.target.closest('#spReset');
      if (reset) {
        if (!resetArmed) {
          resetArmed = true;
          reset.classList.add('armed');
          reset.textContent = 'برای بازنشانی دوباره بزنید';
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            resetArmed = false;
            reset.classList.remove('armed');
            reset.textContent = 'بازنشانی';
          }, 3200);
          return;
        }

        resetArmed = false;
        reset.classList.remove('armed');
        reset.textContent = 'بازنشانی';
        done = {};
        saveDone();
        $$('.sp-leaf', tree).forEach(function (leaf) {
          leaf.classList.remove('is-done');
          var check = $('.sp-check', leaf);
          if (check) {
            check.setAttribute('aria-pressed', 'false');
            check.setAttribute('aria-label', 'علامت‌گذاری به‌عنوان انجام‌شده: ' + check.dataset.spName);
          }
        });
        refresh();
        notify('برنامهٔ مطالعه بازنشانی شد');
      }
    });

    page.addEventListener('toggle', function (event) {
      if (event.target.classList && event.target.classList.contains('sp-branch')) updateExpandButton();
    }, true);

    window.addEventListener('pagehide', saveDone);
  }

  function init() {
    if (!$('#studyPlanCard') || !$('#studyPlanPage')) return;
    render();
    bind();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.VisionStudyPlan = {
    refresh: refresh,
    total: totalSections,
    done: function () { return validDoneCount(); },
    open: openPage,
    close: closePage
  };
})();
