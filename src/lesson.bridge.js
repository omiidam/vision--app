(function () {
  'use strict';

  function post(type, data) {
    try {
      parent.postMessage(Object.assign({ source: 'vision-lesson', type: type }, data || {}), '*');
    } catch (err) {}
  }

  function snapshot() {
    return {
      page: typeof c === 'number' ? c : 0,
      total: typeof P !== 'undefined' && P.length ? P.length : 15,
      done: Array.isArray(DN) ? DN.slice() : []
    };
  }

  function announcePage() {
    post('page', snapshot());
  }

  /* Keep the shell in sync when the lesson flips a page itself. */
  var nativeGo = go;
  go = function (n) {
    nativeGo(n);
    announcePage();
  };

  var nativeMark = mark;
  mark = function (i) {
    nativeMark(i);
    announcePage();
  };

  function setLang(value) {
    document.body.dataset.l = value;
    var buttons = document.querySelectorAll('#lg button');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('on', buttons[i].dataset.v === value);
    }
    try { localStorage.setItem('lg', value); } catch (e) {}
  }

  function setTheme(value) {
    /* Vision 1 calls its themes sunset/forest while Vision 2 calls them
       ocean/coral/lavender. Translate the shell palette to the local family. */
    var family = document.body.dataset.visionTheme === 'v2';
    var map = family
      ? { aurora: 'ocean', solar: 'coral', forest: 'lavender', sunset: 'coral', ocean: 'ocean', coral: 'coral', lavender: 'lavender' }
      : { aurora: '', solar: 'sunset', forest: 'forest', ocean: '', coral: 'sunset', lavender: 'forest' };
    var local = Object.prototype.hasOwnProperty.call(map, value) ? map[value] : value;

    if (local) document.body.dataset.t = local;
    else document.body.removeAttribute('data-t');

    try { localStorage.setItem('th', local || 'ocean'); } catch (e) {}
  }

  function resetProgress(key) {
    DN = [];
    /* Every lesson keeps its own completion key: dn, dn2… or lesson2done. */
    try { localStorage.removeItem(key || 'dn'); } catch (e) {}
    if (typeof rd === 'function') rd();
    if (typeof mountExam === 'function') {
      try { mountExam(); } catch (e) {}
    }
    announcePage();
  }

  window.addEventListener('message', function (event) {
    var d = event.data;
    if (!d || d.source !== 'vision-shell') return;

    switch (d.type) {
      case 'goto':
        if (typeof d.page === 'number') go(d.page);
        break;
      case 'next':
        go(c + 1);
        break;
      case 'prev':
        go(c - 1);
        break;
      case 'lang':
        setLang(d.value);
        break;
      case 'theme':
        setTheme(d.value);
        break;
      case 'reset':
        resetProgress(d.key);
        break;
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') post('escape');
  });

  /* Horizontal swipe flips a page; vertical scroll stays untouched. */
  var startX = 0;
  var startY = 0;
  var startT = 0;

  document.addEventListener('touchstart', function (event) {
    if (event.touches.length !== 1) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    startT = Date.now();
  }, { passive: true });

  document.addEventListener('touchend', function (event) {
    if (!event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - startX;
    var dy = event.changedTouches[0].clientY - startY;
    if (Date.now() - startT > 650) return;
    if (Math.abs(dx) < 76 || Math.abs(dx) < Math.abs(dy) * 1.55) return;
    if (event.target.closest && event.target.closest('input,textarea,table,.o,.fcs,button,.w')) return;
    go(dx < 0 ? c + 1 : c - 1);
  }, { passive: true });

  /* Send the exam score to the library once all 20 questions are answered.
     The lesson rebuilds #an when the exam restarts, so observe the page rather
     than a single element. */
  if (window.MutationObserver) {
    var lastExam = '';

    var reportExam = function () {
      var scoreEl = document.getElementById('sc');
      var answeredEl = document.getElementById('an');

      /* Both lessons remove the #an counter once the exam is complete,
         so fall back to the lesson's own counters. */
      var answered = answeredEl
        ? (parseInt(answeredEl.textContent, 10) || 0)
        : (typeof an === 'number' ? an : 0);
      var score = scoreEl
        ? (parseInt(scoreEl.textContent, 10) || 0)
        : (typeof sc === 'number' ? sc : 0);

      if (answered < 20) {
        lastExam = '';
        return;
      }

      var signature = score + '/' + answered;
      if (signature === lastExam) return;
      lastExam = signature;
      post('exam', { score: score, answered: answered });
    };

    new MutationObserver(reportExam).observe(document.body, {
      childList: true, subtree: true, characterData: true
    });
  }

  announcePage();
  post('ready', snapshot());
})();
