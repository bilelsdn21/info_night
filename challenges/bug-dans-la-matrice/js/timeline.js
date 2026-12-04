/* MUSEUM 2046 — the floating year cloud.
 * 41 real <button>s placed on a slowly rotating pseudo-3D ellipsoid.
 * Depth drives scale, opacity, blur and stacking. Hover/focus pauses rotation;
 * focusing or selecting a year swings it to the front. */
(function () {
  'use strict';
  var M = window.M46;
  var TAU = Math.PI * 2;

  var stage, panel, hint, points = [], raf = 0, running = false, last = 0;
  var angle = 0.6, targetAngle = null, tilt = 0, yaw = 0, ptrX = 0, ptrY = 0;
  var hoverPause = false, focusPause = false, selected = null, glitchTimer = 0, triggerTimer = 0;
  var rx = 300, ry = 200, cx = 0, cy = 0;
  var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  function reduced() { return M.reducedMotion(); }

  function build() {
    var years = M.data.years, n = years.length, golden = Math.PI * (3 - Math.sqrt(5));
    var frag = document.createDocumentFragment();
    years.forEach(function (y, i) {
      var py = 1 - (i / (n - 1)) * 2;            // top (2006) → bottom (2046)
      var r = Math.sqrt(Math.max(0, 1 - py * py));
      r = 0.35 + r * 0.65;                         // keep the poles from collapsing
      var phi = i * golden;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'year';
      b.textContent = String(y.year);
      b.setAttribute('data-year', y.year);
      b.setAttribute('aria-label', 'Année ' + y.year);
      b.setAttribute('aria-pressed', 'false');
      frag.appendChild(b);
      points.push({ el: b, data: y, x: Math.cos(phi) * r, y: py, z: Math.sin(phi) * r, phi: phi, r: r });
    });
    stage.appendChild(frag);
  }

  function measure() {
    var rect = stage.getBoundingClientRect();
    cx = rect.width / 2; cy = rect.height / 2;
    rx = Math.max(110, rect.width * 0.42);
    ry = Math.max(150, rect.height * 0.42);
  }

  function nearestAngle(target) {
    var d = ((target - angle) % TAU + TAU * 1.5) % TAU - Math.PI;
    return angle + d;
  }
  function bringToFront(p) { targetAngle = nearestAngle(p.phi - Math.PI / 2); if (reduced()) { angle = targetAngle; targetAngle = null; } }

  function frame(time) {
    var dt = last ? Math.min(64, time - last) : 16; last = time;
    var paused = hoverPause || focusPause || selected !== null || reduced();
    if (targetAngle !== null) {
      angle += (targetAngle - angle) * Math.min(1, dt * 0.006);
      if (Math.abs(targetAngle - angle) < 0.001) { angle = targetAngle; targetAngle = null; }
    } else if (!paused) {
      angle += dt * 0.00009;
    }
    var k = reduced() ? 1 : Math.min(1, dt * 0.004);
    tilt += (ptrY * -0.28 - tilt) * k;
    yaw += (ptrX * 0.35 - yaw) * k;
    render();
    if (running) raf = requestAnimationFrame(frame);
  }

  function render() {
    var a = angle + yaw, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      var x1 = p.x * ca + p.z * sa;
      var z1 = -p.x * sa + p.z * ca;
      var y1 = p.y * ct - z1 * st;
      var z2 = p.y * st + z1 * ct;
      var depth = (z2 + 1) / 2;                   // 0 back … 1 front
      var persp = 1 / (1.9 - depth * 0.9);        // mild perspective
      var scale = 0.5 + depth * 0.62;
      var isSel = selected === p.data.year;
      var isFocus = p.el === document.activeElement;
      var op = isSel || isFocus ? 1 : (0.22 + depth * 0.78) * (p.sealed ? 0.55 : 1);
      // Blur is a repaint, not a compositor property: use 3 fixed steps so it only changes when a year
      // crosses a depth band, and skip it entirely on touch devices (usually weaker GPUs).
      var blurStep = isSel || isFocus || depth > 0.4 || coarse ? 0 : depth > 0.2 ? 1 : 2;
      var sx = cx + x1 * rx * persp;
      var sy = cy + y1 * ry * persp;
      var tf = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + (isSel ? Math.max(scale, 1.15) : scale).toFixed(3) + ')';
      var o = op.toFixed(2);
      var z = isSel || isFocus ? '200' : String(Math.round(depth * 20));
      // write only what changed: style writes are the main per-frame cost
      if (p._tf !== tf) { p.el.style.transform = tf; p._tf = tf; }
      if (p._o !== o) { p.el.style.opacity = o; p._o = o; }
      if (p._b !== blurStep) { p.el.style.filter = blurStep ? 'blur(' + (blurStep * 1.1) + 'px)' : 'none'; p._b = blurStep; }
      if (p._z !== z) { p.el.style.zIndex = z; p._z = z; }
    }
  }

  /* ── year panel ── */
  var glyphs = '▓▒░#%&@$*01';
  function glitchYear(el, text) {
    clearInterval(glitchTimer);
    el.classList.add('is-glitch');
    if (reduced()) {
      el.textContent = text;
      glitchTimer = setTimeout(function () { el.classList.remove('is-glitch'); }, 500);
      return;
    }
    var ticks = 0;
    glitchTimer = setInterval(function () {
      ticks++;
      if (ticks > 12) {
        clearInterval(glitchTimer);
        el.textContent = text;
        el.classList.remove('is-glitch');
        return;
      }
      el.innerHTML = text.split('').map(function (c) {
        return Math.random() < 0.45 ? '<span class="glitch-char">' + glyphs[Math.floor(Math.random() * glyphs.length)] + '</span>' : c;
      }).join('');
    }, 55);
  }

  function select(year, opts) {
    var p = null;
    for (var i = 0; i < points.length; i++) if (points[i].data.year === year) p = points[i];
    if (!p) return;
    selected = year;
    points.forEach(function (q) { q.el.setAttribute('aria-pressed', q === p ? 'true' : 'false'); q.el.classList.toggle('is-selected', q === p); });
    bringToFront(p);

    var d = p.data, room = M.data.room(d.room);
    var yEl = panel.querySelector('[data-yp="year"]');
    var eEl = panel.querySelector('[data-yp="event"]');
    var rEl = panel.querySelector('[data-yp="room"]');
    var open = panel.querySelector('[data-yp="open"]');
    var st = M.state.get();
    clearInterval(glitchTimer);
    yEl.classList.remove('is-glitch');
    yEl.textContent = String(d.year);
    panel.classList.toggle('is-sealed', p.sealed);

    if (p.sealed) {
      // Sealed era: no record, no glitch, does not count as explored.
      var blocker = M.data.room(M.state.blockingRoom(d.room));
      eEl.textContent = 'ARCHIVE SCELLÉE';
      eEl.classList.remove('is-restoring');
      rEl.textContent = 'S’ouvrira quand toutes les anomalies de la salle ' + blocker.numeral + ' (' + blocker.title + ') seront trouvées.';
      if (st.investigationUnlocked) {
        open.textContent = 'Aller à la salle ' + blocker.numeral;
        open.setAttribute('data-room', blocker.id);
        open.setAttribute('aria-label', 'Aller à la salle ' + blocker.numeral + ', ' + blocker.title);
      } else {
        open.textContent = 'Fermer';
        open.setAttribute('data-room', '');
        open.setAttribute('aria-label', 'Fermer l’archive scellée');
      }
      showPanel();
      if (opts && opts.focusPanel) open.focus();
      return;
    }

    if (d.suspicious) glitchYear(yEl, String(d.year));
    eEl.textContent = d.event;
    eEl.classList.toggle('is-restoring', d.restoring);
    rEl.textContent = 'Salle ' + room.numeral + ' · ' + room.title + ' (' + room.from + '–' + room.to + ')';
    open.textContent = 'Ouvrir la salle';
    open.setAttribute('data-room', d.room);
    open.setAttribute('aria-label', 'Ouvrir la salle ' + room.numeral + ', ' + room.title);
    showPanel();

    if (st.visitedYears.indexOf(year) === -1) {
      M.state.update(function (s) { s.visitedYears.push(year); }, { type: 'year' });
    }
    updateHint();
    scheduleTrigger(1100);
    if (opts && opts.focusPanel) panel.querySelector('[data-yp="open"]').focus();
  }

  /* Start the investigation once enough years were explored. Re-checked on every
   * return to the timeline, because leaving the screen cancels a pending trigger. */
  function scheduleTrigger(delay) {
    var st = M.state.get();
    if (st.investigationUnlocked || st.visitedYears.length < M.config.REQUIRED_YEARS) return;
    clearTimeout(triggerTimer);
    triggerTimer = setTimeout(function () { if (running) M.app.triggerInvestigation(); }, delay);
  }

  function showPanel() {
    if (!panel.hidden) return;
    panel.hidden = false;
    requestAnimationFrame(function () { panel.classList.add('is-open'); });
  }

  /* Mark years outside the open era as sealed (live: called on every state change). */
  function refreshSealed() {
    points.forEach(function (p) {
      p.sealed = !M.state.isYearOpen(p.data.year);
      p.el.classList.toggle('is-sealed', p.sealed);
      p.el.setAttribute('aria-label', 'Année ' + p.data.year + (p.sealed ? ', scellée' : ''));
    });
    if (!running) render();
  }

  function closePanel(returnFocus) {
    if (panel.hidden) return;
    var prev = selected;
    selected = null;
    points.forEach(function (q) { q.el.setAttribute('aria-pressed', 'false'); q.el.classList.remove('is-selected'); });
    panel.classList.remove('is-open');
    setTimeout(function () { if (!panel.classList.contains('is-open')) panel.hidden = true; }, 280);
    if (returnFocus && prev) {
      var b = stage.querySelector('[data-year="' + prev + '"]');
      if (b) b.focus();
    }
  }

  function updateHint() {
    var st = M.state.get();
    var era = M.state.gatingActive() ? M.state.openEra() : 4, last = M.data.room('room-' + era);
    var openText = ' · Époque ouverte : 2006–' + last.to;
    if (!st.investigationUnlocked) {
      hint.textContent = 'Archives explorées : ' + Math.min(st.visitedYears.length, M.config.REQUIRED_YEARS) + '/' + M.config.REQUIRED_YEARS + openText;
    } else {
      hint.textContent = 'Archives consultées : ' + st.visitedYears.length + '/' + M.data.years.length + openText;
    }
  }

  function onPointer(e) {
    var rect = stage.getBoundingClientRect();
    ptrX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    ptrY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    ptrX = Math.max(-1, Math.min(1, ptrX)); ptrY = Math.max(-1, Math.min(1, ptrY));
  }

  M.timeline = {
    init: function () {
      stage = document.getElementById('cloud');
      panel = document.getElementById('yearPanel');
      hint = document.getElementById('tlHint');
      build();
      refreshSealed();
      measure();
      render();
      updateHint();

      stage.addEventListener('click', function (e) {
        var b = e.target.closest('.year');
        if (b) select(Number(b.getAttribute('data-year')), { focusPanel: e.detail === 0 });
      });
      stage.addEventListener('pointerover', function (e) { if (e.target.closest('.year')) hoverPause = true; });
      stage.addEventListener('pointerout', function (e) { if (e.target.closest('.year')) hoverPause = false; });
      stage.addEventListener('focusin', function (e) {
        var b = e.target.closest('.year');
        if (!b) return;
        focusPause = true;
        var y = Number(b.getAttribute('data-year'));
        for (var i = 0; i < points.length; i++) if (points[i].data.year === y) bringToFront(points[i]);
        if (!running) render();
      });
      stage.addEventListener('focusout', function () { focusPause = false; });
      stage.addEventListener('pointermove', onPointer);
      stage.addEventListener('pointerleave', function () { ptrX = 0; ptrY = 0; hoverPause = false; });

      panel.querySelector('[data-yp="close"]').addEventListener('click', function () { closePanel(true); });
      panel.querySelector('[data-yp="open"]').addEventListener('click', function () {
        var r = this.getAttribute('data-room');
        if (r) location.hash = '#' + r; else closePanel(true);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && running && !panel.hidden && !M.ui.overlayOpen()) closePanel(true);
      });
      window.addEventListener('resize', function () { measure(); if (!running) render(); });
      M.state.on(function (s, c) {
        if (c.type === 'reset') closePanel(false);
        if (c.type === 'reset' || c.type === 'found' || c.type === 'investigation') refreshSealed();
        updateHint();
      });
    },
    start: function () {
      if (running) return;
      running = true; last = 0;
      measure();
      raf = requestAnimationFrame(frame);
      scheduleTrigger(900);
    },
    stop: function () {
      running = false;
      cancelAnimationFrame(raf);
      clearTimeout(triggerTimer);
    },
    closePanel: closePanel
  };
})();
