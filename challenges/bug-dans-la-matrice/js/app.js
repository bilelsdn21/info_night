/* MUSEUM 2046 — hash router, screen transitions, toasts, dialogs, glitch effects. */
(function () {
  'use strict';
  var M = window.M46;

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  M.reducedMotion = function () { return !!(mq && mq.matches); };

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function $(id) { return document.getElementById(id); }

  /* ─────────────── focus holding (modals, drawer, overlays) ─────────────── */
  var holds = [];
  var layers = [];
  function applyInert() {
    var top = holds[holds.length - 1];
    layers.forEach(function (el) {
      if (!el) return;
      var off = !!top && el !== top.el && !el.contains(top.el);
      if (off) el.setAttribute('inert', ''); else el.removeAttribute('inert');
    });
  }
  function holdFocus(el, onEscape) {
    var h = { el: el, onEscape: onEscape, prev: document.activeElement };
    holds.push(h);
    applyInert();
    return function release() {
      var i = holds.indexOf(h);
      if (i !== -1) holds.splice(i, 1);
      applyInert();
    };
  }
  document.addEventListener('keydown', function (e) {
    var top = holds[holds.length - 1];
    if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); if (top.onEscape) top.onEscape(); return; }
    if (e.key === 'Tab') { // keep focus inside even where `inert` is unsupported
      var f = Array.prototype.filter.call(top.el.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!top.el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  /* ─────────────── toasts ─────────────── */
  function toast(text, opts) {
    opts = opts || {};
    var box = $('toasts');
    var t = document.createElement('div');
    t.className = 'toast' + (opts.tone ? ' toast--' + opts.tone : '');
    t.textContent = text;
    box.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-in'); });
    setTimeout(function () {
      t.classList.remove('is-in');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400);
    }, opts.duration || 2800);
  }

  /* ─────────────── confirm dialog (no window.confirm) ─────────────── */
  var confirmResolve = null, confirmRelease = null;
  function confirmDialog(o) {
    var d = $('confirmDialog');
    if (confirmResolve) finishConfirm(false);
    d.querySelector('[data-c="title"]').textContent = o.title;
    d.querySelector('[data-c="body"]').textContent = o.body;
    d.querySelector('[data-c="ok"]').textContent = o.confirmLabel || 'Confirmer';
    d.hidden = false;
    requestAnimationFrame(function () { d.classList.add('is-open'); });
    confirmRelease = holdFocus(d, function () { finishConfirm(false); });
    d.querySelector('[data-c="cancel"]').focus();
    return new Promise(function (res) { confirmResolve = res; });
  }
  function finishConfirm(ok) {
    var d = $('confirmDialog');
    d.classList.remove('is-open');
    d.hidden = true;
    if (confirmRelease) { confirmRelease(); confirmRelease = null; }
    var r = confirmResolve; confirmResolve = null;
    if (!ok) { var j = document.querySelector('#journal [data-action="reset"]'); if (j && M.journal.isOpen()) j.focus(); }
    if (r) r(ok);
  }

  /* ─────────────── effects ─────────────── */
  var fx = {
    glitch: function (ms) {
      ms = M.reducedMotion() ? Math.min(ms, 250) : ms;
      document.body.classList.add('fx-glitch');
      return wait(ms).then(function () { document.body.classList.remove('fx-glitch'); });
    },
    redFlash: function () {
      var f = $('flash');
      f.classList.remove('is-on'); void f.offsetWidth; f.classList.add('is-on');
      document.body.classList.add('fx-shake');
      setTimeout(function () { document.body.classList.remove('fx-shake'); }, 420);
    },
    corrupt: function (ms) {
      if (M.reducedMotion()) ms = 300;
      document.body.classList.add('fx-corrupt');
      return wait(ms).then(function () { document.body.classList.remove('fx-corrupt'); });
    },
    /* Types lines one by one into `el`. Resolves when done (or immediately if reduced motion). */
    typeLines: function (el, lines, opts) {
      opts = opts || {};
      var red = opts.redLines || [], speed = opts.speed || 32;
      var alive = opts.alive || function () { return true; };
      el.innerHTML = '';
      if (M.reducedMotion()) {
        lines.forEach(function (l, i) {
          var p = document.createElement('p'); p.className = 'seq-line' + (red.indexOf(i) !== -1 ? ' is-red' : ''); p.textContent = l; el.appendChild(p);
        });
        return Promise.resolve();
      }
      return lines.reduce(function (chain, line, i) {
        return chain.then(function () {
          if (!alive()) return;
          var p = document.createElement('p');
          p.className = 'seq-line is-typing' + (red.indexOf(i) !== -1 ? ' is-red' : '');
          el.appendChild(p);
          return new Promise(function (res) {
            var k = 0;
            (function tick() {
              if (!alive()) return res();
              p.textContent = line.slice(0, ++k);
              if (k < line.length) setTimeout(tick, speed);
              else { p.classList.remove('is-typing'); setTimeout(res, 480); }
            })();
          });
        });
      }, Promise.resolve());
    }
  };

  /* ─────────────── investigation trigger ─────────────── */
  var triggerRelease = null, triggering = false;
  function triggerInvestigation() {
    if (triggering || M.state.get().investigationUnlocked) return;
    triggering = true;
    M.state.update(function (s) { s.investigationUnlocked = true; }, { type: 'investigation' });
    M.timeline.closePanel(false);
    var ov = $('triggerOverlay'), lines = ov.querySelector('.overlay__lines'), go = ov.querySelector('[data-action="investigate"]');
    go.hidden = true;
    fx.glitch(900).then(function () {
      ov.hidden = false;
      requestAnimationFrame(function () { ov.classList.add('is-open'); });
      triggerRelease = holdFocus(ov, function () { /* the mission cannot be dismissed */ });
      ov.querySelector('.overlay__panel').focus();
      return fx.typeLines(lines, [
        'Quelque chose cloche dans la chronologie.',
        'Plusieurs archives historiques se contredisent.',
        'Votre mission : découvrir ce qui a été modifié.'
      ], { redLines: [0] });
    }).then(function () {
      go.hidden = false;
      go.focus();
    });
  }
  function closeTrigger() {
    var ov = $('triggerOverlay');
    if (ov.hidden) return;
    ov.classList.remove('is-open');
    ov.hidden = true;
    ov.querySelector('[data-action="investigate"]').hidden = true;
    if (triggerRelease) { triggerRelease(); triggerRelease = null; }
    triggering = false;
  }

  /* ─────────────── museum nav ─────────────── */
  function renderNav() {
    var st = M.state.get(), req = M.config.REQUIRED_ANOMALIES, n = Math.min(st.found.length, req);
    var nav = $('museumNav');
    nav.hidden = !st.investigationUnlocked;
    document.body.classList.toggle('has-nav', st.investigationUnlocked);
    var items = [{ href: '#timeline', num: '', label: 'Les années' }].concat(M.data.rooms.map(function (r) {
      if (r.id === 'archive') {
        return { href: '#archive', num: r.numeral, label: st.archiveUnlocked ? r.title : 'ACCÈS REFUSÉ — ' + n + '/' + req + ' anomalies', locked: !st.archiveUnlocked };
      }
      if (!M.state.isRoomOpen(r.id)) {
        return { href: '#' + r.id, num: r.numeral, label: 'Scellée', locked: true, aria: 'Salle ' + r.numeral + ', ' + r.title + ', scellée' };
      }
      return { href: '#' + r.id, num: r.numeral, label: r.title };
    }));
    nav.querySelector('ul').innerHTML = items.map(function (it) {
      return '<li><a class="navlink' + (it.locked ? ' is-locked' : '') + '" href="' + it.href + '"' + (it.aria ? ' aria-label="' + it.aria + '"' : '') + '>' +
        (it.num ? '<span class="navlink__num">' + it.num + '</span>' : '') + '<span class="navlink__label">' + it.label + '</span></a></li>';
    }).join('');
    markNav();
  }
  function markNav() {
    var cur = '#' + (currentRoute || '');
    Array.prototype.forEach.call(document.querySelectorAll('#museumNav a'), function (a) {
      if (a.getAttribute('href') === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ─────────────── intro: resume or start over (shared demo PCs) ─────────────── */
  function hasProgress(s) { return s.visitedYears.length > 0 || s.examined.length > 0 || s.found.length > 0; }
  function renderIntro() {
    var s = M.state.get(), saved = hasProgress(s);
    var q = function (k) { return document.querySelector('[data-intro="' + k + '"]'); };
    q('enter').hidden = saved;
    q('resume').hidden = !saved;
    q('new').hidden = !saved;
    var note = document.querySelector('[data-intro-note]');
    note.hidden = !saved;
    if (saved) {
      note.textContent = 'Enquête enregistrée sur cet appareil : ' + Math.min(s.found.length, M.config.REQUIRED_ANOMALIES) + '/' + M.config.REQUIRED_ANOMALIES +
        ' anomalies, ' + s.visitedYears.length + (s.visitedYears.length > 1 ? ' années explorées.' : ' année explorée.');
    }
  }
  function resumeTarget() {
    var s = M.state.get();
    if (!s.investigationUnlocked) return '#timeline';
    if (s.archiveUnlocked) return '#archive';
    return '#room-' + M.state.openEra();
  }

  /* ─────────────── router ─────────────── */
  var ROUTES = ['intro', 'timeline', 'room-1', 'room-2', 'room-3', 'room-4', 'archive', 'journal'];
  var screens = {}, currentScreen = null, currentRoute = null, journalPushed = false, firstRoute = true;

  function showScreen(name, routeChanged) {
    var next = screens[name];
    var instant = M.reducedMotion();
    if (currentScreen === next) {
      if (routeChanged && !instant) { // same screen, new content (room → room)
        next.classList.remove('is-active'); void next.offsetWidth; next.classList.add('is-active');
      }
    } else {
      if (currentScreen) {
        var prev = currentScreen;
        prev.classList.remove('is-active');
        prev.classList.add('is-leaving');
        setTimeout(function () {
          prev.classList.remove('is-leaving');
          if (!prev.classList.contains('is-active')) prev.hidden = true;
        }, instant ? 0 : 450);
      }
      next.hidden = false;
      void next.offsetWidth;
      next.classList.add('is-active');
      currentScreen = next;
    }
    document.body.setAttribute('data-screen', name);
    if (!firstRoute) {
      var h = next.querySelector('h1');
      if (h) setTimeout(function () { if (!M.ui.overlayOpen()) h.focus({ preventScroll: true }); }, instant ? 0 : 60);
      window.scrollTo(0, 0);
    }
  }

  function route() {
    var r = (location.hash || '').replace(/^#/, '') || 'intro';
    var st = M.state.get();
    if (ROUTES.indexOf(r) === -1) { location.replace('#intro'); return; }
    if (r === 'journal' && !st.investigationUnlocked) { location.replace('#timeline'); return; }

    if (M.rooms.isModalOpen()) M.rooms.closeExhibit();
    if (confirmResolve) finishConfirm(false);
    if (r !== 'timeline') closeTrigger();

    if (r === 'journal') {
      journalPushed = currentRoute !== null;
      if (!currentScreen) go(st.investigationUnlocked ? 'timeline' : 'intro', true);
      M.journal.open();
      firstRoute = false;
      return;
    }
    if (M.journal.isOpen()) M.journal.close();
    go(r, r !== currentRoute);
    firstRoute = false;
  }

  function go(r, changed) {
    if (currentRoute === 'timeline' && r !== 'timeline') M.timeline.stop();
    if (currentRoute === 'archive' && r !== 'archive') M.rooms.stopArchive();
    currentRoute = r;
    M.orage.lieu(r);
    if (r.indexOf('room-') === 0) { M.rooms.render(r); showScreen('room', changed); }
    else if (r === 'archive') { M.rooms.renderArchive(); showScreen('archive', changed); }
    else if (r === 'timeline') { showScreen('timeline', changed); M.timeline.start(); }
    else { renderIntro(); showScreen('intro', changed); }
    markNav();
  }

  M.ui = {
    toast: toast,
    confirm: confirmDialog,
    holdFocus: holdFocus,
    overlayOpen: function () { return holds.length > 0; }
  };
  M.fx = fx;
  M.app = {
    triggerInvestigation: triggerInvestigation,
    closeJournalRoute: function () {
      if (journalPushed) history.back();
      else location.replace('#' + (currentRoute || 'timeline'));
    }
  };

  function init() {
    var v = $('villageLink');
    v.setAttribute('href', M.config.VILLAGE_URL);
    v.setAttribute('target', M.config.VILLAGE_TARGET || '_self');

    Array.prototype.forEach.call(document.querySelectorAll('[data-screen]'), function (s) {
      if (s.tagName !== 'SECTION') return;
      screens[s.getAttribute('data-screen')] = s;
      s.hidden = true; // the router reveals exactly one screen, whatever the entry route
    });
    layers = [$('topbar'), $('main'), $('journalFab'), $('journal'), $('exhibitModal'), $('triggerOverlay'), $('confirmDialog')];

    $('confirmDialog').addEventListener('click', function (e) {
      if (e.target.closest('[data-c="ok"]')) finishConfirm(true);
      else if (e.target.closest('[data-c="cancel"]') || e.target === this) finishConfirm(false);
    });
    screens.intro.addEventListener('click', function (e) {
      if (e.target.closest('[data-intro="resume"]')) { location.hash = resumeTarget(); return; }
      if (e.target.closest('[data-intro="new"]')) {
        confirmDialog({
          title: 'Commencer une nouvelle enquête ?',
          body: 'L’enquête enregistrée sur cet appareil (anomalies, preuves, années visitées) sera effacée.',
          confirmLabel: 'Recommencer'
        }).then(function (ok) {
          if (!ok) { var n = document.querySelector('[data-intro="new"]'); if (n) n.focus(); return; }
          M.state.reset({ loopCount: 0 });
          location.hash = '#timeline';
        });
      }
    });
    $('triggerOverlay').querySelector('[data-action="investigate"]').addEventListener('click', function () {
      closeTrigger();
      location.hash = '#room-1';
    });

    M.background.init();
    M.timeline.init();
    M.rooms.init();
    M.journal.init();
    renderNav();
    M.state.on(function (s, c) {
      if (c.type === 'found' || c.type === 'investigation' || c.type === 'archive-unlocked' || c.type === 'reset') renderNav();
      if (c.type === 'reset') renderIntro();
    });
    if (mq && mq.addEventListener) mq.addEventListener('change', function () { M.background.refresh(); });

    window.addEventListener('hashchange', route);
    route();
    document.documentElement.classList.add('is-ready');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
