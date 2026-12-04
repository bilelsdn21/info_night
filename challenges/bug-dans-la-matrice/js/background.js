/* MUSEUM 2046 — atmospheric canvas: faint perspective grid + drifting particles.
 * Light by design: ~50 particles, capped DPR, paused when the tab is hidden,
 * a single static frame when the visitor prefers reduced motion. */
(function () {
  'use strict';
  var M = window.M46;

  var canvas, ctx, w = 0, h = 0, dpr = 1, particles = [], raf = 0, running = false, t0 = 0;

  function reduced() { return M.reducedMotion && M.reducedMotion(); }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.round(Math.min(60, Math.max(24, (w * h) / 26000)));
    particles = [];
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.4 + 0.3,
        vx: (Math.random() - 0.5) * 0.08, vy: -(Math.random() * 0.12 + 0.02),
        a: Math.random() * 0.5 + 0.15, p: Math.random() * Math.PI * 2
      });
    }
    if (!running) draw(0);
  }

  function drawGrid(time) {
    var horizon = h * 0.62, cx = w / 2;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(34,166,213,0.07)';
    ctx.beginPath();
    for (var i = -12; i <= 12; i++) { // converging lines
      ctx.moveTo(cx + i * 18, horizon);
      ctx.lineTo(cx + i * w * 0.16, h);
    }
    var offset = reduced() ? 0 : (time * 0.00002) % 1;
    for (var j = 0; j < 10; j++) { // receding horizontals
      var k = (j + offset) / 10;
      var y = horizon + (h - horizon) * k * k;
      ctx.moveTo(0, y); ctx.lineTo(w, y);
    }
    ctx.stroke();
    var g = ctx.createLinearGradient(0, horizon - 40, 0, horizon + 60);
    g.addColorStop(0, 'rgba(9,15,28,0)'); g.addColorStop(0.5, 'rgba(34,166,213,0.05)'); g.addColorStop(1, 'rgba(9,15,28,0)');
    ctx.fillStyle = g; ctx.fillRect(0, horizon - 40, w, 100);
  }

  function draw(time) {
    ctx.clearRect(0, 0, w, h);
    if (M.orage.dessiner(ctx, w, h, reduced() ? 9000 : time)) return;
    drawGrid(time);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (!reduced()) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
        if (p.x < -5) p.x = w + 5; else if (p.x > w + 5) p.x = -5;
      }
      var tw = reduced() ? 1 : 0.65 + 0.35 * Math.sin(time * 0.001 + p.p);
      ctx.beginPath();
      ctx.fillStyle = 'rgba(34,166,213,' + (p.a * tw).toFixed(3) + ')';
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop(time) {
    if (!running) return;
    // ~30 fps is plenty for a backdrop
    if (time - t0 > 33) { draw(time); t0 = time; }
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (running || document.hidden || reduced()) { if (!running) draw(0); return; }
    running = true; raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  M.background = {
    init: function () {
      canvas = document.getElementById('bg');
      if (!canvas || !canvas.getContext) return;
      ctx = canvas.getContext('2d');
      if (!ctx) return;
      resize();
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
      start();
    },
    refresh: function () { if (!ctx) return; stop(); start(); if (!running) draw(0); }
  };
})();
