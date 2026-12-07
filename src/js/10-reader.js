
  /* ============================================================
     Table of contents
     ============================================================ */
  function buildToc() {
    var list = $('#tocList');
    if (!list) return;

    list.innerHTML = '';

    currentSections().forEach(function (section, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'toc-item';
      button.dataset.page = String(index);
      button.setAttribute('aria-label', 'رفتن به ' + section.fa);
      button.innerHTML =
        '<span class="toc-icon">' + section.icon + '</span>' +
        '<span class="toc-copy"><b lang="fa">' + section.fa + '</b><small lang="en">' + section.en + '</small></span>' +
        '<span class="toc-num">' + pad(index + 1) + '</span>';

      button.addEventListener('click', function () {
        navigate(index, { closeToc: true });
      });

      list.appendChild(button);
    });

    updateToc();
  }

  function updateToc() {
    $$('.toc-item').forEach(function (button, index) {
      var on = index === state.page;
      var done = state.done.indexOf(index) !== -1;
      button.classList.toggle('on', on);
      button.classList.toggle('done', done);

      if (on) {
        button.setAttribute('aria-current', 'true');
      } else {
        button.removeAttribute('aria-current');
      }
    });
  }

  function nextLessonId() {
    var list = lessonsForBook(state.book);
    var index = list.indexOf(state.lesson);
    if (index === -1 || index >= list.length - 1) return 0;
    return list[index + 1];
  }

  function resetLabel() {
    return 'بازنشانی پیشرفت درس ' + lessonNo(state.lesson);
  }

  function lessonStorageKey(id) {
    /* Each lesson keeps its own completion list. */
    if (id === 5) return 'lesson2done';
    return id === 4 ? 'dn4' : id === 3 ? 'dn3' : id === 2 ? 'dn2' : 'dn';
  }

  function renderLessonSwitches() {
    var list = lessonsForBook(state.book);

    var compact = $('#readerLessonSwitch');
    if (compact) {
      compact.innerHTML = list.map(function (id) {
        var on = id === state.lesson;
        return '<button type="button" data-lesson-switch="' + id + '"' +
          (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' +
          lessonNo(id) + '</button>';
      }).join('');
    }

    var full = $('#tocLessonSwitch');
    if (full) {
      full.innerHTML = list.map(function (id) {
        var meta = LESSONS[id];
        var on = id === state.lesson;
        return '<button type="button" data-lesson-switch="' + id + '"' +
          (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' +
          '<b>' + lessonNo(id) + '</b><small lang="fa">' + meta.fa + '</small></button>';
      }).join('');
    }
  }

  /* ============================================================
     Reader UI
     ============================================================ */
  function updateLessonSwitches() {
    $$('[data-lesson-switch]').forEach(function (button) {
      var on = Number(button.dataset.lessonSwitch) === state.lesson;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function updateReaderUI() {
    var meta = currentMeta();
    var pages = currentSections();
    var section = pages[state.page] || pages[0];

    if (reader) {
      reader.dataset.lesson = String(state.lesson);
      reader.dataset.book = String(state.book);
      reader.setAttribute('aria-label', meta.fa + ' — خوانندهٔ درس');
    }

    var turnSheet = $('#turnSheet');
    if (turnSheet) turnSheet.dataset.label = BOOKS[state.book].name + ' · درس ' + lessonNo(state.lesson);

    var readerKicker = $('#readerKicker');
    if (readerKicker) {
      readerKicker.textContent = 'درس ' + lessonNo(state.lesson) + ' · ' + meta.fa;
      readerKicker.title = BOOKS[state.book].fa + ' · ' + meta.title;
    }

    var readerSection = $('#readerSection');
    if (readerSection) {
      readerSection.textContent = section.fa;
      readerSection.title = section.en;
    }

    var dockSection = $('#dockSection');
    if (dockSection) dockSection.textContent = section.fa;

    var pageNow = $('#pageNow');
    if (pageNow) pageNow.textContent = pad(state.page + 1);

    var pageTotal = $('#pageTotal');
    if (pageTotal) pageTotal.textContent = pad(pages.length);

    var dockBar = $('#dockBar');
    if (dockBar) dockBar.style.width = ((state.page + 1) / pages.length * 100) + '%';

    var prev = $('#prevPage');
    if (prev) prev.disabled = state.page <= 0;

    var next = $('#nextPage');
    if (next) next.disabled = state.page >= pages.length - 1;

    var loaderTitle = $('#loaderTitle');
    if (loaderTitle) loaderTitle.textContent = 'در حال باز کردن ' + meta.fa;

    var loaderSub = $('#loaderSub');
    if (loaderSub) loaderSub.textContent = 'آماده‌سازی ' + pages.length + ' صفحهٔ شیشه‌ای…';

    var tocTitle = $('#tocTitle');
    if (tocTitle) tocTitle.textContent = meta.fa;

    var tocFa = $('#tocFa');
    if (tocFa) {
      /* Persian title leads above; the English lesson name is the quiet second line. */
      tocFa.textContent = meta.title;
      tocFa.setAttribute('lang', 'en');
      tocFa.setAttribute('dir', 'ltr');
    }

    var openTocButton = $('#openToc');
    if (openTocButton) openTocButton.setAttribute('aria-label', 'فهرست مطالب ' + meta.fa);

    var nextButton = $('#tocNextLesson');
    if (nextButton) {
      var nextId = nextLessonId();
      nextButton.hidden = !nextId;
      if (nextId) {
        var nextName = nextButton.querySelector('b');
        if (nextName) nextName.textContent = LESSONS[nextId].fa;
      }
    }

    var resetButton = $('#resetProgress');
    if (resetButton && !resetButton.classList.contains('armed')) {
      resetButton.textContent = resetLabel();
    }

    renderLessonSwitches();
    updateLessonSwitches();
    updateToc();
  }

  function setPage(next, options) {
    var opts = options || {};
    var target = clamp(Math.round(Number(next)), 0, state.total - 1);

    if (!Number.isFinite(target)) return;

    var previous = state.page;
    var changed = target !== previous;

    state.page = target;
    state.visited.add(target);
    state.visited = state.visited;

    updateReaderUI();
    updateProgressUI();

    if (changed && opts.animate !== false) {
      pageFlip(target > previous ? 1 : -1);
    }
  }

  function pageFlip(direction) {
    if (reducedMotion || !book) return;

    var wash = $('#flipWash');
    if (wash) {
      wash.classList.remove('run', 'right');
      void wash.offsetWidth;
      wash.classList.add('run');
      if (direction < 0) wash.classList.add('right');
    }

    book.classList.add('turning');
    window.clearTimeout(flipTimer);
    flipTimer = window.setTimeout(function () {
      book.classList.remove('turning');
    }, 640);
  }

  function navigate(target, options) {
    var opts = options || {};
    var page = clamp(Math.round(Number(target)), 0, state.total - 1);

    if (!Number.isFinite(page)) return;

    if (!state.readerOpen) {
      openReader(page);
      return;
    }

    if (state.frameReady) sendToLesson({ type: 'goto', page: page });
    setPage(page, { animate: true });

    if (opts.closeToc) {
      closeToc(false);
      if (frame) {
        try { frame.focus(); } catch (error) {}
      }
    }
  }

  /* ============================================================
     Opening, closing and switching lessons
     ============================================================ */
  function openReader(target) {
    var page = clamp(
      Number.isFinite(Number(target)) ? Number(target) : state.page,
      0,
      state.total - 1
    );

    if (state.readerOpen) {
      navigate(page);
      return;
    }

    if (!reader) return;

    state.readerOpen = true;
    lastFocus = document.activeElement;
    window.clearTimeout(closeTimer);
    window.clearTimeout(flipTimer);

    if (!frame) ensureFrame();

    reader.classList.remove('revealed');
    reader.classList.add('open');
    reader.setAttribute('aria-hidden', 'false');
    document.body.classList.add('reading');

    setPage(page, { animate: false });
    updateReaderUI();
    updateProgressUI();

    /* Force the page-edge transform to be committed before the turn starts.
       A short timeout is a safety net for browsers that throttle rAF. */
    void reader.offsetWidth;
    reader.classList.add('revealed');
    window.setTimeout(function () {
      if (state.readerOpen) reader.classList.add('revealed');
    }, 120);

    window.setTimeout(function () {
      if (!state.readerOpen) return;
      var closeButton = $('#closeReader');
      if (closeButton) closeButton.focus({ preventScroll: true });
    }, reducedMotion ? 40 : 500);

    if (state.frameReady) {
      sendToLesson({ type: 'goto', page: page });
      if (page > 0) {
        showToast('درس ' + lessonNo(state.lesson) + ' ادامه یافت · ' + currentSections()[page].fa);
      }
    }
  }

  function openLesson(value, page) {
    var id = lessonId(value) || lessonsForBook(state.book)[0];

    if (state.lesson !== id) {
      switchLesson(id, { silent: true, closeToc: true });
    }

    var target = Number.isFinite(Number(page)) ? Number(page) : LESSON_STATE[id].page;
    openReader(clamp(target, 0, state.total - 1));
  }

  function switchLesson(value, options) {
    var opts = options || {};
    var id = lessonId(value);
    if (!id) return;

    var targetBook = bookForLesson(id);
    if (targetBook !== state.book) setBook(targetBook, { silent: true });

    if (id !== state.lesson) {
      rememberLesson(id);
      teardownFrame();
      buildToc();
      updateReaderUI();
      updateProgressUI();
    }

    if (state.readerOpen) {
      resetLoader();
      ensureFrame();
    }

    if (opts.closeToc) closeToc(false);

    if (!opts.silent) {
      showToast('درس ' + lessonNo(id) + ' · ' + LESSONS[id].fa);
    }

    if (opts.open) {
      openReader(LESSON_STATE[id].page);
    }
  }

  function closeReader() {
    if (!state.readerOpen) return;

    state.readerOpen = false;
    closeToc(false);
    reader.classList.remove('revealed');
    document.body.classList.remove('reading');

    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(function () {
      reader.classList.remove('open');
      reader.setAttribute('aria-hidden', 'true');
      if (lastFocus && typeof lastFocus.focus === 'function') {
        try { lastFocus.focus({ preventScroll: true }); } catch (error) {}
      }
    }, reducedMotion ? 20 : 900);

    updateProgressUI();
  }

  /* ============================================================
     Table of contents drawer
     ============================================================ */
  function openToc() {
    if (!state.readerOpen || !toc || !reader) return;
    state.tocOpen = true;
    reader.classList.add('toc-open');
    toc.setAttribute('aria-hidden', 'false');
    if (scrim) scrim.tabIndex = 0;
    updateToc();

    window.setTimeout(function () {
      var close = $('#closeToc');
      if (close) close.focus({ preventScroll: true });
    }, 60);
  }

  function closeToc(restoreFocus) {
    if (!state.tocOpen || !reader || !toc) return;
    state.tocOpen = false;
    reader.classList.remove('toc-open');
    toc.setAttribute('aria-hidden', 'true');
    if (scrim) scrim.tabIndex = -1;

    if (restoreFocus !== false && state.readerOpen) {
      var open = $('#openToc');
      if (open) open.focus({ preventScroll: true });
    }
  }

  /* ============================================================
     The embedded lesson
     ============================================================ */
  function decodeLesson(id) {
    id = lessonId(id) || state.lesson;
    if (sourceCache[id]) return sourceCache[id];

    var payloads = readPayloads();
    var raw = (payloads[String(id)] || '').replace(/\s+/g, '');
    if (!raw) throw new Error('Missing lesson payload ' + id);

    var binary = window.atob(raw);
    var bytes = new Uint8Array(binary.length);

    for (var i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    sourceCache[id] = new TextDecoder('utf-8').decode(bytes);
    return sourceCache[id];
  }

  function resetLoader() {
    var loader = $('#readerLoader');
    if (!loader) return;

    loader.dataset.hinted = '';
    $$('.loader-retry', loader).forEach(function (button) { button.remove(); });

    var sub = $('#loaderSub');
    if (sub) sub.textContent = 'آماده‌سازی صفحه‌های شیشه‌ای…';
  }

  function ensureFrame(force) {
    var wrap = $('#frameWrap');
    if (!wrap || !lessonPayload) return;

    if (frame && !force) return;
    if (frame) {
      try { frame.remove(); } catch (error) {}
      frame = null;
    }

    state.frameReady = false;
    if (reader) reader.classList.remove('loaded');
    resetLoader();

    var meta = currentMeta();
    var loaderTitle = $('#loaderTitle');
    if (loaderTitle) loaderTitle.textContent = 'در حال باز کردن ' + meta.fa;
    var loaderSub = $('#loaderSub');
    if (loaderSub) loaderSub.textContent = 'آماده‌سازی ' + meta.sections.length + ' صفحهٔ شیشه‌ای…';

    frame = document.createElement('iframe');
    frame.id = 'lessonFrame';
    frame.className = 'lesson-frame';
    frame.title = meta.fa + ' · درس تعاملی';
    frame.setAttribute('allow', 'autoplay');

    wrap.appendChild(frame);

    try {
      frame.srcdoc = decodeLesson(state.lesson);
    } catch (error) {
      if (loaderTitle) loaderTitle.textContent = 'درس قابل بازگشایی نبود';
      if (loaderSub) loaderSub.textContent = 'صفحه را دوباره بارگذاری کنید.';
      return;
    }

    window.clearTimeout(frameHintTimer);
    frameHintTimer = window.setTimeout(function () {
      if (!state.frameReady) showFrameHint();
    }, 8000);
  }

  function teardownFrame() {
    window.clearTimeout(frameHintTimer);
    if (frame) {
      try { frame.remove(); } catch (error) {}
      frame = null;
    }
    state.frameReady = false;
    if (reader) reader.classList.remove('loaded');
    resetLoader();
  }

  function showFrameHint() {
    if (state.frameReady) return;

    var loader = $('#readerLoader');
    if (!loader || loader.dataset.hinted === '1') return;

    loader.dataset.hinted = '1';
    var sub = loader.querySelector('small');
    if (sub) sub.textContent = 'بیش از حد معمول طول کشیده است.';

    var retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn-ghost small loader-retry';
    retry.style.marginTop = '10px';
    retry.textContent = 'تلاش دوباره';
    retry.addEventListener('click', retryFrame);
    loader.appendChild(retry);
  }

  function retryFrame() {
    resetLoader();
    ensureFrame(true);
  }

  /* ============================================================
     Messages from the lesson
     ============================================================ */
  var frameHintTimer = 0;
  var lastExamSignature = '';

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.source !== 'vision-lesson') return;
    if (!frame || event.source !== frame.contentWindow) return;

    if (data.type === 'ready') {
      state.frameReady = true;

      var resetPending = state.pendingReset === state.lesson;

      if (!resetPending && Array.isArray(data.done)) {
        state.done = data.done.filter(function (n) {
          return Number.isInteger(n) && n >= 0 && n < state.total;
        });
      }

      setPalette(state.palette, { broadcast: false });
      setLang(state.lang, { broadcast: false });
      sendToLesson({ type: 'theme', value: THEME_KEY[state.palette] });
      sendToLesson({ type: 'lang', value: state.lang });

      if (resetPending) {
        sendToLesson({ type: 'reset', key: lessonStorageKey(state.lesson) });
        state.pendingReset = false;
      }

      var target = clamp(state.page, 0, state.total - 1);
      sendToLesson({ type: 'goto', page: target });

      window.clearTimeout(frameHintTimer);
      window.setTimeout(function () {
        if (reader) reader.classList.add('loaded');
      }, 260);

      updateReaderUI();
      updateProgressUI();

      if (state.readerOpen && target > 0) {
        showToast('درس ' + lessonNo(state.lesson) + ' ادامه یافت · ' + currentSections()[target].fa);
      }
      return;
    }

    if (data.type === 'page') {
      if (!state.frameReady) return;

      if (typeof data.page === 'number') {
        setPage(data.page);
      }

      if (Array.isArray(data.done)) {
        state.done = data.done.filter(function (n) {
          return Number.isInteger(n) && n >= 0 && n < state.total;
        });
        updateProgressUI();
        updateToc();
      }
      return;
    }

    if (data.type === 'exam') {
      var total = currentMeta().examTotal;

      if (typeof data.score === 'number' && data.answered >= total) {
        var signature = state.lesson + ':' + data.score + '/' + total;
        if (signature === lastExamSignature) return;

        lastExamSignature = signature;
        state.exam = { score: data.score, total: total, date: Date.now() };
        updateProgressUI();
        showToast('آزمون درس ' + lessonNo(state.lesson) + ' ذخیره شد · ' + data.score + ' / ' + total);
      }
      return;
    }

    if (data.type === 'escape') {
      if (state.tocOpen) closeToc();
      else closeReader();
    }
  });
