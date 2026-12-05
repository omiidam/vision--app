
  /* ============================================================
     Library interactions
     ============================================================ */
  function openReaderToc() {
    if (!state.readerOpen) openReader(state.page);
    window.setTimeout(function () {
      if (state.readerOpen) openToc();
    }, reducedMotion ? 80 : 1050);
  }

  function bindClick(selector, handler) {
    var element = $(selector);
    if (!element) return;
    element.addEventListener('click', handler);
  }

  bindClick('#openLesson', function () { openReader(state.page); });
  bindClick('#navOpen', function () { openReader(state.page); });
  bindClick('#footerOpen', function () { openReader(state.page); });
  bindClick('#resumeOpen', function () { openReader(state.page); });
  bindClick('#cardOpen', function () { openLesson(1); });
  bindClick('#lessonTwoOpen', function () { openLesson(2); });
  bindClick('#lessonThreeOpen', function () { openLesson(3); });
  bindClick('#lessonFourOpen', function () { openLesson(4); });
  bindClick('#browseToc', openReaderToc);

  var examChip = $('#examChip');
  if (examChip) {
    examChip.addEventListener('click', function () {
      var exams = $('#exams');
      if (exams) {
        exams.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start'
        });
      } else {
        openReader(state.total - 1);
      }
    });
  }

  $$('[data-open-lesson]').forEach(function (row) {
    row.addEventListener('click', function () {
      openLesson(row.dataset.openLesson);
    });
  });

  function bindLessonCard(selector, id) {
    var card = $(selector);
    if (!card) return;

    card.addEventListener('click', function (event) {
      if (event.target.closest('button, a')) return;
      openLesson(id);
    });

    card.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.target.closest('button, a')) return;
      event.preventDefault();
      openLesson(id);
    });
  }

  bindLessonCard('#lessonOneCard', 1);
  bindLessonCard('#lessonTwoCard', 2);
  bindLessonCard('#lessonThreeCard', 3);
  bindLessonCard('#lessonFourCard', 4);

  var nextLessonButton = $('#tocNextLesson');
  if (nextLessonButton) {
    nextLessonButton.addEventListener('click', function () {
      var id = nextLessonId();
      if (id) switchLesson(id, { closeToc: true });
    });
  }

  $$('[data-soon]').forEach(function (card) {
    var notice = function () {
      showToast('درس ' + card.dataset.soon + ' به‌زودی آماده می‌شود.');
    };

    card.addEventListener('click', notice);
    card.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      notice();
    });
  });

  /* Theme, language and lesson switches (delegated) */
  document.addEventListener('click', function (event) {
    var paletteButton = event.target.closest('.palette [data-palette]');
    if (paletteButton) {
      setPalette(paletteButton.dataset.palette);
      return;
    }

    var langButton = event.target.closest('.lang-seg [data-lang]');
    if (langButton) {
      setLang(langButton.dataset.lang);
      return;
    }

    var lessonButton = event.target.closest('[data-lesson-switch]');
    if (lessonButton) {
      switchLesson(lessonButton.dataset.lessonSwitch);
    }
  });

  /* Smooth section links */
  document.addEventListener('click', function (event) {
    var link = event.target.closest('[data-scroll]');
    if (!link) return;

    var target = $(link.dataset.scroll);
    if (!target) return;

    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start'
    });
  });

  /* ============================================================
     Reader controls
     ============================================================ */
  var closeReaderButton = $('#closeReader');
  if (closeReaderButton) closeReaderButton.addEventListener('click', closeReader);

  var openTocButton = $('#openToc');
  if (openTocButton) openTocButton.addEventListener('click', openToc);

  var closeTocButton = $('#closeToc');
  if (closeTocButton) closeTocButton.addEventListener('click', function () { closeToc(); });

  if (scrim) {
    scrim.addEventListener('click', function () { closeToc(); });
  }

  var prevPage = $('#prevPage');
  if (prevPage) {
    prevPage.addEventListener('click', function () {
      navigate(state.page - 1);
    });
  }

  var nextPage = $('#nextPage');
  if (nextPage) {
    nextPage.addEventListener('click', function () {
      navigate(state.page + 1);
    });
  }

  document.addEventListener('keydown', function (event) {
    var tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (!state.readerOpen) return;

    if (event.key === 'Escape') {
      if (state.tocOpen) closeToc();
      else closeReader();
      return;
    }

    if (state.tocOpen) return;

    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault();
      navigate(state.page + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      navigate(state.page - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      navigate(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      navigate(state.total - 1);
    }
  });

  /* ============================================================
     Reset lesson progress (two-step, no native dialog)
     ============================================================ */
  var resetButton = $('#resetProgress');
  var resetArmed = false;
  var resetTimer = 0;

  function disarmReset() {
    resetArmed = false;
    window.clearTimeout(resetTimer);
    if (!resetButton) return;
    resetButton.classList.remove('armed');
    resetButton.textContent = resetLabel();
  }

  function clearCurrentLessonProgress() {
    var key = lessonStorageKey(state.lesson);

    state.done = [];
    state.exam = null;
    state.visited = new Set([state.page]);

    if (state.frameReady) {
      state.pendingReset = false;
      sendToLesson({ type: 'reset', key: key });
    } else {
      state.pendingReset = state.lesson;
    }

    updateProgressUI();
    updateToc();
    showToast('پیشرفت درس ' + pad(state.lesson) + ' پاک شد');
  }

  if (resetButton) {
    resetButton.addEventListener('click', function () {
      if (!resetArmed) {
        resetArmed = true;
        resetButton.classList.add('armed');
        resetButton.textContent = 'برای بازنشانی دوباره بزنید';
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(disarmReset, 3200);
        return;
      }

      disarmReset();
      clearCurrentLessonProgress();
    });
  }

  /* ============================================================
     Home motion: tilt, spotlight, reveal
     ============================================================ */
  var bookFloat = $('#bookFloat');
  var book3d = $('#book3d');
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  if (bookFloat && book3d && finePointer && !reducedMotion) {
    bookFloat.addEventListener('pointermove', function (event) {
      var rect = bookFloat.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      book3d.style.setProperty('--ry', (-16 + x * 15).toFixed(2) + 'deg');
      book3d.style.setProperty('--rx', (6 - y * 11).toFixed(2) + 'deg');
    });

    bookFloat.addEventListener('pointerleave', function () {
      book3d.style.setProperty('--ry', '-16deg');
      book3d.style.setProperty('--rx', '6deg');
    });
  }

  var spotlight = $('#spotlight');
  if (spotlight && finePointer && !reducedMotion) {
    var spotFrame = 0;
    var spotX = 0;
    var spotY = 0;

    window.addEventListener('pointermove', function (event) {
      spotX = event.clientX;
      spotY = event.clientY;

      if (spotFrame) return;
      spotFrame = window.requestAnimationFrame(function () {
        spotFrame = 0;
        spotlight.style.setProperty('--mx', spotX + 'px');
        spotlight.style.setProperty('--my', spotY + 'px');
      });
    }, { passive: true });
  }

  function initReveal() {
    var items = $$('.reveal');

    if (reducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('in'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    items.forEach(function (item) { observer.observe(item); });
  }

  /* ============================================================
     Animated quote — Lesson 01 → 02 → 03 → 04
     ============================================================ */
  function initQuoteRotator() {
    var section = $('#quote');
    var inner = $('#quoteInner');
    if (!section || !inner) return;

    var enEl = $('#quoteEn');
    var faEl = $('#quoteFa');
    var creditEl = $('#quoteCredit');
    var lessonEl = $('#quoteLesson');
    var dots = $$('#quoteDots [data-quote]');

    var QUOTES = [
      {
        en: 'We made from water<br>every living thing.',
        fa: '«و هر چیز زنده‌ای را از آب پدید آوردیم»',
        credit: 'انبیا · ۳۰',
        lesson: 'درس ۰۱ · حفاظت از طبیعت'
      },
      {
        en: 'And of Allah’s Signs of Power is<br>the creation of the heavens and the Earth.',
        fa: '«و از نشانه‌های او آفرینش آسمان‌ها و زمین است»',
        credit: 'روم · ۲۲',
        lesson: 'درس ۰۲ · شگفتی‌های آفرینش'
      },
      {
        en: 'Seek knowledge from<br>the cradle to the grave.',
        fa: '«از گهواره تا گور دانش بجویید»',
        credit: 'پیامبر اکرم (ص)',
        lesson: 'درس ۰۳ · ارزش دانش'
      },
      {
        en: 'And see how He makes<br>the first creation.',
        fa: '«و به آفرینش نخستین بنگرید»',
        credit: 'عنکبوت · ۲۰',
        lesson: 'درس ۰۴ · سفر در زمین'
      }
    ];

    var index = 0;
    var rotateTimer = 0;
    var swapTimer = 0;
    var visible = true;

    function paint(i) {
      index = i;
      var quote = QUOTES[i];
      enEl.innerHTML = quote.en;
      faEl.textContent = quote.fa;
      creditEl.textContent = quote.credit;
      lessonEl.textContent = quote.lesson;
      dots.forEach(function (dot, d) {
        var on = d === i;
        dot.classList.toggle('on', on);
        if (on) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    }

    function show(i) {
      index = i;
      if (reducedMotion) {
        paint(i);
        return;
      }
      window.clearTimeout(swapTimer);
      inner.classList.add('swap');
      swapTimer = window.setTimeout(function () {
        paint(i);
        inner.classList.remove('swap');
      }, 420);
    }

    function next() {
      show((index + 1) % QUOTES.length);
    }

    function start() {
      if (reducedMotion || rotateTimer || !visible) return;
      rotateTimer = window.setInterval(next, 6200);
    }

    function stop() {
      window.clearInterval(rotateTimer);
      rotateTimer = 0;
    }

    dots.forEach(function (dot, d) {
      dot.addEventListener('click', function () {
        stop();
        show(d);
        start();
      });
    });

    section.addEventListener('mouseenter', stop);
    section.addEventListener('mouseleave', start);
    section.addEventListener('focusin', stop);
    section.addEventListener('focusout', start);

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start();
        else stop();
      }, { threshold: 0.25 });
      observer.observe(section);
    }

    paint(0);
    start();
  }

  /* ============================================================
     Roadmap — four lessons, nine milestones each
     ============================================================ */
  var ROADMAP = [
    {
      id: 1,
      pages: 'صص. ۱۵–۴۱',
      theme: 'آیندهٔ ساده (will) · همچنین: be going to',
      rows: [
        ['آماده شویم', 'مقدمهٔ درس'],
        ['گفتگو', 'بازدید از موزهٔ طبیعت و حیات وحش'],
        ['واژه‌های تازه', 'یادگیری واژه‌های خواندن و عبارت‌ها'],
        ['خواندن', 'حیوانات در معرض خطر', ['درک مطلب']],
        ['دستور', 'آیندهٔ ساده (will)', ['همچنین: be going to']],
        ['شنیدن و صحبت کردن', 'گفت‌وگو دربارهٔ برنامه‌ها'],
        ['تلفظ', 'آهنگ نزولی'],
        ['نوشتن', 'اسم', ['اسم مفرد و جمع', 'نشانه‌های اسم']],
        ['آنچه آموختید', 'مرور درس ۱']
      ]
    },
    {
      id: 2,
      pages: 'صص. ۴۳–۶۹',
      theme: 'صفت‌ها · همچنین: صفت‌های برتر و برترین',
      rows: [
        ['آماده شویم', 'مقدمهٔ درس'],
        ['گفتگو', 'بازدید از رصدخانهٔ ملی ایران'],
        ['واژه‌های تازه', 'یادگیری واژه‌های خواندن و عبارت‌ها'],
        ['خواندن', 'یک مایع شگفت‌انگیز', ['درک مطلب']],
        ['دستور', 'صفت‌ها', ['همچنین: صفت‌های برتر و برترین']],
        ['شنیدن و صحبت کردن', 'پرسیدن دربارهٔ جزئیات'],
        ['تلفظ', 'آهنگ صعودی'],
        ['نوشتن', 'صفت', ['انواع صفت', 'جای صفت', 'نکته‌های املایی']],
        ['آنچه آموختید', 'مرور درس ۲']
      ]
    },
    {
      id: 3,
      pages: 'صص. ۷۱–۹۵',
      theme: 'گذشتهٔ استمراری · همچنین: ضمایر تأکیدی',
      rows: [
        ['آماده شویم', 'مقدمهٔ درس'],
        ['گفتگو', 'گفت‌وگو دربارهٔ دانشمندان نامدار ایرانی'],
        ['واژه‌های تازه', 'یادگیری واژه‌های خواندن و عبارت‌ها'],
        ['خواندن', 'نابرده رنج گنج میسر نمی‌شود', ['درک مطلب']],
        ['دستور', 'گذشتهٔ استمراری', ['همچنین: ضمایر تأکیدی']],
        ['شنیدن و صحبت کردن', 'روایت یک داستان'],
        ['تلفظ', 'تکیهٔ تأکیدی'],
        ['نوشتن', 'فعل', ['فعل کنشی و حالتی', 'فعل ساده و استمراری']],
        ['آنچه آموختید', 'مرور درس ۳']
      ]
    },
    {
      id: 4,
      pages: 'صص. ۹۷–۱۱۹',
      theme: 'افعال کمکی · همچنین: حروف اضافه',
      rows: [
        ['آماده شویم', 'مقدمهٔ درس'],
        ['گفتگو', 'یافتن مقصد گردشگری مناسب'],
        ['واژه‌های تازه', 'یادگیری واژه‌های خواندن و عبارت‌ها'],
        ['خواندن', 'ایران: بهشتی واقعی', ['درک مطلب']],
        ['دستور', 'افعال کمکی', ['همچنین: حروف اضافه']],
        ['شنیدن و صحبت کردن', 'پرسیدن دربارهٔ وظایف و ضرورت‌ها'],
        ['تلفظ', 'تکیهٔ تقابلی'],
        ['نوشتن', 'قید', ['ساخت قیدهای -ly', 'قیدهای بی‌قاعده']],
        ['آنچه آموختید', 'مرور درس ۴']
      ]
    }
  ];

  function roadmapRow(row) {
    var tags = row[2] || [];
    return '<li><span class="rd-stage" lang="fa">' + row[0] + '</span>' +
      '<span class="rd-what" lang="fa">' + row[1] +
      (tags.length
        ? '<span class="rd-tags">' + tags.map(function (tag) {
            return '<span>' + tag + '</span>';
          }).join('') + '</span>'
        : '') +
      '</span></li>';
  }

  function initRoadmap() {
    var detail = $('#roadmapDetail');
    var map = $('#roadmapMap');
    if (!detail || !map) return;

    var stops = $$('.map-stop', map);
    if (!stops.length) return;

    var current = 0;

    function select(index, moveFocus) {
      current = (index + stops.length) % stops.length;
      var stop = stops[current];
      var id = Number(stop.dataset.roadmapLesson);
      var meta = LESSONS[id];
      var data = null;

      ROADMAP.forEach(function (item) {
        if (item.id === id) data = item;
      });
      if (!meta || !data) return;

      stops.forEach(function (item, i) {
        var on = i === current;
        item.classList.toggle('is-active', on);
        if (on) item.setAttribute('aria-current', 'true');
        else item.removeAttribute('aria-current');
      });

      detail.innerHTML =
        '<div class="rd">' +
          '<div class="rd-top"><span>ایستگاه ' + pad(id) + ' / ۰۴</span>' +
            '<span class="rd-pages">' + data.pages + '</span></div>' +
          '<div class="rd-head">' +
            '<span class="rd-icon" aria-hidden="true">' + meta.animal + '</span>' +
            '<div class="rd-head-copy">' +
              '<h3 class="rd-title" lang="fa" dir="rtl">' + meta.fa + '</h3>' +
              '<p class="rd-fa en-sub" lang="en" dir="ltr">' + meta.title + '</p>' +
            '</div>' +
          '</div>' +
          '<p class="rd-theme">' + data.theme + '</p>' +
          '<ul class="rd-stages">' + data.rows.map(roadmapRow).join('') + '</ul>' +
          '<p class="rd-foot-note" lang="fa">۹ گام · ۱۵ بخش کتاب · ۳۱ برگهٔ آزمون</p>' +
          '<button type="button" class="rd-open" data-roadmap-open="' + id + '">' +
            'باز کردن درس ' + pad(id) + ' <span>→</span></button>' +
        '</div>';

      if (moveFocus) stop.focus();
    }

    stops.forEach(function (stop, index) {
      stop.addEventListener('click', function () {
        select(index);
      });
    });

    map.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        select(current + 1, true);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        select(current - 1, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        select(0, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        select(stops.length - 1, true);
      }
    });

    detail.addEventListener('click', function (event) {
      var button = event.target.closest('[data-roadmap-open]');
      if (!button) return;
      openLesson(Number(button.dataset.roadmapOpen));
    });

    var startIndex = stops.findIndex(function (stop) {
      return Number(stop.dataset.roadmapLesson) === state.lesson;
    });
    select(startIndex >= 0 ? startIndex : 0);
  }

  /* ============================================================
     Public bridge for the exam hall
     ============================================================ */
  window.BookVision = {
    openLesson: openLesson,
    showToast: showToast,
    lessons: LESSONS,
    pad: pad
  };

  /* ============================================================
     Boot
     ============================================================ */
  buildToc();
  setPalette(state.palette, { broadcast: false });
  setLang(state.lang, { broadcast: false });
  updateReaderUI();
  updateProgressUI();
  updateTopbarState();
  initReveal();
  initQuoteRotator();
  initRoadmap();

  window.addEventListener('scroll', updateTopbarState, { passive: true });

  var preload = function () {
    ensureFrame();
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(preload, { timeout: 2400 });
  } else {
    window.setTimeout(preload, 1500);
  }
})();
