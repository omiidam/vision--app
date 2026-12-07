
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
  bindClick('#lessonFiveOpen', function () { openLesson(5); });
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
  bindLessonCard('#lessonFiveCard', 5);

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
    var bookButton = event.target.closest('.book-seg [data-book]');
    if (bookButton) {
      setBook(bookButton.dataset.book);
      return;
    }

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
    showToast('پیشرفت درس ' + lessonNo(state.lesson) + ' پاک شد');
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

    var QUOTES_BY_BOOK = {
      1: [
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
      ],
      2: [
        {
          en: 'The greatest wealth<br>is health.',
          fa: '«بزرگ‌ترین ثروت، سلامتی است»',
          credit: 'ویرژیل',
          lesson: 'درس ۰۲ · زندگی سالم‌تر و طولانی‌تر'
        },
        {
          en: 'Laughter is the best<br>medicine for your health.',
          fa: '«خنده بهترین دارو برای سلامتی شماست»',
          credit: 'درس ۲ · زندگی سالم',
          lesson: 'درس ۰۲ · زندگی سالم‌تر و طولانی‌تر'
        }
      ]
    };

    var quotes = QUOTES_BY_BOOK[state.book] || QUOTES_BY_BOOK[1];
    var dotsWrap = $('#quoteDots');
    var index = 0;
    var rotateTimer = 0;
    var swapTimer = 0;
    var visible = true;

    function buildDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = quotes.map(function (quote, i) {
        return '<button type="button" data-quote="' + i + '"' +
          (i === 0 ? ' class="on" aria-current="true"' : '') +
          ' aria-label="نقل‌قول ' + (i + 1) + '"></button>';
      }).join('');
      dots = $$('#quoteDots [data-quote]');
      dots.forEach(function (dot, d) {
        dot.addEventListener('click', function () {
          stop();
          show(d);
          start();
        });
      });
    }

    function paint(i) {
      index = i;
      var quote = quotes[i];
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
      show((index + 1) % quotes.length);
    }

    function start() {
      if (reducedMotion || rotateTimer || !visible) return;
      rotateTimer = window.setInterval(next, 6200);
    }

    function stop() {
      window.clearInterval(rotateTimer);
      rotateTimer = 0;
    }

    document.addEventListener('vision:book', function () {
      quotes = QUOTES_BY_BOOK[state.book] || QUOTES_BY_BOOK[1];
      stop();
      buildDots();
      paint(0);
      start();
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

    buildDots();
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
    },
    {
      id: 5,
      pages: 'درس ۲ · ۱۸ بخش',
      theme: 'حال کامل · پیشوند و پسوند · اسم مصدر',
      rows: [
        ['آماده شویم', 'مقدمهٔ درس و اهداف یادگیری'],
        ['گفتگو', 'سبک زندگی سالم‌تر · سینا و بهزاد'],
        ['واژه‌های تازه', 'واژه‌ها و عبارت‌های جدید · الف و ب'],
        ['خواندن', 'زندگی سالم‌تر و طولانی‌تر', ['درک مطلب', 'مرور سریع و یافتن اطلاعات']],
        ['دستور', 'زمان حال کامل', ['حال کامل در متن']],
        ['واژه‌سازی', 'پیشوندها و پسوندها', ['افعال چندبخشی']],
        ['شنیدن و صحبت کردن', 'صحبت دربارهٔ تجربه‌های گذشته'],
        ['تلفظ و نوشتن', 'تکیهٔ جمله', ['اسم مصدر', 'تمرین اسم مصدر']],
        ['آنچه آموختید', 'واژه‌نامه و آزمون پایانی']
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

    var stops = $$('.map-stop[data-roadmap-lesson]', map);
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
          '<div class="rd-top"><span>ایستگاه ' + lessonNo(id) + ' / ' + pad(lessonsForBook(state.book).length) + '</span>' +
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
          '<p class="rd-foot-note" lang="fa">۹ گام · ' + meta.sections.length + ' بخش کتاب · ' +
            ((window.VisionExamBank && window.VisionExamBank.countFor) ? window.VisionExamBank.countFor(state.book) : (state.book === 2 ? 8 : 31)) +
            ' برگهٔ آزمون</p>' +
          '<button type="button" class="rd-open" data-roadmap-open="' + id + '">' +
            'باز کردن درس ' + lessonNo(id) + ' <span>→</span></button>' +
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

    map.addEventListener('click', function (event) {
      var soon = event.target.closest('[data-roadmap-soon]');
      if (!soon) return;
      showToast('درس ' + soon.dataset.roadmapSoon + ' ویژن ۲ به‌زودی آماده می‌شود.');
    });

    document.addEventListener('vision:book', function () {
      var nextIndex = stops.findIndex(function (stop) {
        return bookForLesson(Number(stop.dataset.roadmapLesson)) === state.book;
      });
      select(nextIndex >= 0 ? nextIndex : 0);
    });

    var startIndex = stops.findIndex(function (stop) {
      return Number(stop.dataset.roadmapLesson) === state.lesson;
    });
    select(startIndex >= 0 ? startIndex : 0);
  }

  /* ============================================================
     Book chrome — the landing page follows the selected grade
     ============================================================ */
  var BOOK_CHROME = {
    1: {
      brand: 'BOOK VISION 1',
      brandSub: 'خوانندهٔ شیشه‌ای',
      heroEyebrow: 'کتاب اول · درس‌های ۰۱ تا ۰۴',
      heroTitle: 'دنیا را بخوان.<br><span class="grad-text">شگفتی‌هایش را کشف کن.</span>',
      coverBook: 'VISION 1',
      coverGhost: '1–4',
      coverAnimal: '🐆 🌌 💡 🧭',
      coverTitle: 'خوانندهٔ<br><em>شیشه‌ای</em>',
      coverFa: 'کتاب ۱ · درس ۱ تا ۴',
      coverFoot: '۶۰ بخش تعاملی',
      libraryTitle: 'سفر شما در ویژن ۱',
      roadmapKicker: 'کتاب ویژن ۱ · اطلس درس‌ها',
      roadmapTitle: 'یک کتاب، چهار سفر',
      roadmapSub: 'از حفاظت از طبیعت تا سفر در زمین — هر ایستگاه یک درس کامل است.',
      roadmapScale: 'صفحات ۱۵–۱۱۹',
      roadmapLabel: 'نقشهٔ چهار درس کتاب ویژن ۱',
      studyDesc: 'مسیر کامل و دوزبانهٔ هر چهار درس — درخت مطالعه را باز کنید تا هر مرحله و بخش را به ترتیب ببینید.',
      examTitle: '۳۱ برگه. یک مسیر روشن.',
      browse: 'کاوش در چهار درس',
      studyKicker: 'کتاب ویژن ۱ · برنامهٔ مطالعه',
      examKicker: 'کتاب ویژن ۱ · میز آزمون',
      docTitle: 'ویژن ۱ · خوانندهٔ شیشه‌ای | کتاب انگلیسی برای فارسی‌زبانان',
      metaDesc: 'خوانندهٔ دوزبانه و شیشه‌ای کتاب ویژن ۱ برای فارسی‌زبانان: چهار درس، شصت بخش تعاملی، صدای واژه‌ها و سی‌ویک برگهٔ آزمون.'
    },
    2: {
      brand: 'BOOK VISION 2',
      brandSub: 'پایهٔ یازدهم · خوانندهٔ شیشه‌ای',
      heroEyebrow: 'کتاب دوم · درس ۰۲ · زندگی سالم',
      heroTitle: 'سالم زندگی کن.<br><span class="grad-text">طولانی‌تر بمان.</span>',
      coverBook: 'VISION 2',
      coverGhost: '02',
      coverAnimal: '🌿 🥗 🏃 ❤️',
      coverTitle: 'زندگی<br><em>سالم</em>',
      coverFa: 'کتاب ۲ · درس ۲',
      coverFoot: '۱۸ بخش تعاملی',
      libraryTitle: 'سفر شما در ویژن ۲',
      roadmapKicker: 'کتاب ویژن ۲ · اطلس درس‌ها',
      roadmapTitle: 'یک کتاب، یک سفر',
      roadmapSub: 'درس ۲ اکنون باز است؛ ایستگاه‌های دیگر ویژن ۲ به‌زودی به مسیر اضافه می‌شوند.',
      roadmapScale: 'درس ۲ · ۱۸ بخش',
      roadmapLabel: 'نقشهٔ درس‌های کتاب ویژن ۲',
      studyDesc: 'درخت مطالعهٔ درس ۲ با شش مرحلهٔ روشن، از آماده‌سازی تا سنجش پایانی — همراه با واژه‌نامه و آزمون.',
      examTitle: '۸ برگه. یک مسیر روشن.',
      browse: 'کاوش در درس ۲',
      studyKicker: 'کتاب ویژن ۲ · برنامهٔ مطالعه',
      examKicker: 'کتاب ویژن ۲ · میز آزمون',
      docTitle: 'ویژن ۲ · زندگی سالم‌تر و طولانی‌تر | خوانندهٔ شیشه‌ای',
      metaDesc: 'درس ۲ کتاب ویژن ۲ پایهٔ یازدهم با هجده بخش تعاملی، واژه‌نامهٔ دوزبانه، درخت مطالعه و هشت برگهٔ آزمون.'
    }
  };

  function applyBookChrome() {
    var chrome = BOOK_CHROME[state.book] || BOOK_CHROME[1];
    var book = BOOKS[state.book];

    document.body.dataset.book = String(state.book);
    document.documentElement.dataset.book = String(state.book);

    $$('[data-book-only]').forEach(function (el) {
      el.hidden = Number(el.dataset.bookOnly) !== state.book;
    });

    $$('.book-seg [data-book]').forEach(function (button) {
      var on = Number(button.dataset.book) === state.book;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    var brandMark = $('#brandMark');
    if (brandMark) brandMark.innerHTML = 'V<span>' + state.book + '</span>';
    var brandName = $('#brandName');
    if (brandName) brandName.textContent = chrome.brand;
    var brandSub = $('#brandSub');
    if (brandSub) brandSub.textContent = chrome.brandSub;

    var heroEyebrow = $('#heroEyebrow');
    if (heroEyebrow) heroEyebrow.innerHTML = '<span class="pulse"></span> ' + chrome.heroEyebrow;
    var heroTitle = $('#heroTitle');
    if (heroTitle) heroTitle.innerHTML = chrome.heroTitle;
    var browseToc = $('#browseToc');
    if (browseToc) browseToc.textContent = chrome.browse;

    document.title = chrome.docTitle;
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', chrome.metaDesc);

    var coverBook = $('#coverBook');
    if (coverBook) coverBook.textContent = chrome.coverBook;
    var coverGhost = $('#coverGhost');
    if (coverGhost) coverGhost.textContent = chrome.coverGhost;
    var coverAnimal = $('#coverAnimal');
    if (coverAnimal) coverAnimal.textContent = chrome.coverAnimal;
    var coverTitle = $('#coverTitle');
    if (coverTitle) coverTitle.innerHTML = chrome.coverTitle;
    var coverFa = $('#coverFa');
    if (coverFa) coverFa.textContent = chrome.coverFa;
    var coverFoot = $('#coverFoot');
    if (coverFoot) coverFoot.textContent = chrome.coverFoot;

    var libraryTitle = $('#libraryTitle');
    if (libraryTitle) libraryTitle.textContent = chrome.libraryTitle;
    var roadmapKicker = $('#roadmapKicker');
    if (roadmapKicker) roadmapKicker.textContent = chrome.roadmapKicker;
    var roadmapTitle = $('#roadmapTitle');
    if (roadmapTitle) roadmapTitle.textContent = chrome.roadmapTitle;
    var roadmapSub = $('#roadmapSub');
    if (roadmapSub) roadmapSub.textContent = chrome.roadmapSub;
    var roadmapScale = $('#roadmapScale');
    if (roadmapScale) roadmapScale.textContent = chrome.roadmapScale;
    var roadmapMap = $('#roadmapMap');
    if (roadmapMap) roadmapMap.setAttribute('aria-label', chrome.roadmapLabel);

    var studyDesc = $('#studyPlanDesc');
    if (studyDesc) studyDesc.textContent = chrome.studyDesc;
    var spPageKicker = $('#spPageKicker');
    if (spPageKicker) spPageKicker.textContent = chrome.studyKicker;

    var examsTitle = $('#examsTitle');
    if (examsTitle) examsTitle.textContent = chrome.examTitle;
    var examHallKicker = $('#examHallKicker');
    if (examHallKicker) examHallKicker.textContent = chrome.examKicker;

    var footerBrand = $('#footerBrand');
    if (footerBrand) footerBrand.innerHTML = '<span class="brand-mark">V<span>' + state.book + '</span></span> ' + book.fa;

    var footerText = $('#footerText');
    if (footerText) {
      footerText.textContent = state.book === 2
        ? 'ساخته‌شده برای کتاب ویژن ۲ پایهٔ یازدهم · درس ۲: زندگی سالم‌تر و طولانی‌تر · ۱۸ بخش تعاملی'
        : 'ساخته‌شده برای کتاب ویژن ۱ · درس‌های ۱ تا ۴ · حفاظت از طبیعت، شگفتی‌های آفرینش، ارزش دانش و سفر در زمین';
    }

    var list = lessonsForBook(state.book);
    var sections = list.reduce(function (sum, id) { return sum + LESSONS[id].sections.length; }, 0);
    var phaseCount = (LESSONS[list[0]] && LESSONS[list[0]].phases) ? LESSONS[list[0]].phases.length : 6;
    var examCount = (window.VisionExamBank && window.VisionExamBank.countFor)
      ? window.VisionExamBank.countFor(state.book)
      : (state.book === 2 ? 8 : 31);

    var statLessons = $('#statLessons');
    if (statLessons) statLessons.textContent = list.length;
    var statPages = $('#statPages');
    if (statPages) statPages.textContent = sections;
    var floatLessons = $('#floatLessons');
    if (floatLessons) floatLessons.textContent = list.length;

    var spFactLessons = $('#spFactLessons');
    if (spFactLessons) spFactLessons.textContent = list.length;
    var spFactPhases = $('#spFactPhases');
    if (spFactPhases) spFactPhases.textContent = phaseCount;
    var spFactSections = $('#spFactSections');
    if (spFactSections) spFactSections.textContent = sections;
    var spLessonsTotal = $('#spLessonsTotal');
    if (spLessonsTotal) spLessonsTotal.textContent = list.length;
    var spPageEyebrow = $('#spPageEyebrow');
    if (spPageEyebrow) spPageEyebrow.textContent = list.length + ' درس · ' + phaseCount + ' مرحله · ' + sections + ' بخش · دوزبانه';

    var examFactPapers = $('#examFactPapers');
    if (examFactPapers) examFactPapers.textContent = examCount;
    var examFactLessons = $('#examFactLessons');
    if (examFactLessons) examFactLessons.textContent = list.length;
    var hallTitle = $('#hallTitle');
    if (hallTitle) hallTitle.textContent = examCount + ' برگه. یک مسیر روشن.';

    var roadmapFoot = $('#roadmapFoot');
    if (roadmapFoot) {
      roadmapFoot.textContent = '۹ گام در هر درس · ' + sections + ' بخش کتاب · سالن آزمون با ' + examCount + ' برگه';
    }

    var quoteDots = $('#quoteDots');
    if (quoteDots) {
      quoteDots.setAttribute('aria-label', state.book === 2
        ? 'نقل‌قول‌هایی از درس ۲ ویژن ۲'
        : 'نقل‌قول‌هایی از درس‌های ۱ تا ۴');
    }

    if (window.VisionStudyPlan && window.VisionStudyPlan.refresh) window.VisionStudyPlan.refresh();
    if (window.VisionExamHall && window.VisionExamHall.refresh) window.VisionExamHall.refresh();
  }

  document.addEventListener('vision:book', applyBookChrome);

  /* ============================================================
     Public bridge for the exam hall
     ============================================================ */
  window.BookVision = {
    openLesson: openLesson,
    showToast: showToast,
    lessons: LESSONS,
    books: BOOKS,
    bookIds: BOOK_IDS,
    pad: pad,
    lessonNo: lessonNo,
    getBook: function () { return state.book; },
    lessonsForBook: lessonsForBook,
    setBook: setBook
  };

  /* ============================================================
     Boot
     ============================================================ */
  applyBookChrome();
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
