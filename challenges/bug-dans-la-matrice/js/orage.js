/* L'orage : l'œil du Nuage, derrière tout le musée.
 * L'entrée et les années prennent le thème du monde d'où l'on tombe. Chaque salle prend celui de son époque.
 * L'Archive interdite garde le style d'origine du musée. Les décors viennent d'Anomaly Breaker (AB.mondes). */
(function () {
  'use strict';
  var M = window.M46, an = 2026;
  try { an = Number(JSON.parse(localStorage.getItem('an'))) || 2026; } catch (e) { /* rien d'enregistré */ }
  var ici = Math.max(0, Math.min(3, Math.floor((an - 2006) / 10)));
  var th, avant = null, debut = 0, salle = false;
  var VOILE = ['190,226,250', '20,9,48', '5,22,42', '225,246,236'], NUAGE = [['74,86,132', '150,166,204'], ['24,10,58', '96,48,150'], ['8,22,48', '42,86,122'], ['112,90,152', '206,186,226']], TRAIT = ['#21354a', '#150b34', '#05182c', '#0f4a38'];
  var touffes = {};

  function touffe(c) {
    if (!touffes[c]) {
      var k = touffes[c] = document.createElement('canvas'), g; k.width = k.height = 128; g = k.getContext('2d');
      for (var i = 0; i < 9; i++) { var x = 64 + Math.cos(i * 2.4) * 22, y = 64 + Math.sin(i * 2.4) * 20, d = g.createRadialGradient(x, y, 0, x, y, 40); d.addColorStop(0, 'rgba(' + c + ',.62)'); d.addColorStop(0.45, 'rgba(' + c + ',.4)'); d.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); }
    }
    return touffes[c];
  }
  function decor(g, w, h, t, i) {
    var s = Math.max(w / 800, h / 600);
    g.save(); g.translate((w - 800 * s) / 2, h - 600 * s); g.scale(s, s); AB.mondes[i].fond(g, t / 1000); g.restore(); g.globalAlpha = 1;
  }
  // l'orage mélange les mondes : des cubes, des cœurs, des anneaux, des pétales et des années
  function debris(g, i, t, w, h) {
    var u = (i / 44 + t * 0.018) % 1, r = 1.15 - u, a = (i * i * 1.93) % 6.283 + t * 0.16 + u * 5, s = 0.5 + r * 0.9, k = (i * 3 + (i >> 2)) % 5;
    g.save(); g.translate(w / 2 + Math.cos(a) * r * w * 0.6, h / 2 + Math.sin(a) * r * h * 0.62); g.rotate(a + t * 0.3); g.scale(s, s); g.globalAlpha = Math.min(1, u * 6, (1 - u) * 2.2) * (salle ? 0.5 : 0.85);
    if (k === 0) { g.fillStyle = ['#63b04a', '#d8432f', '#ffd21f'][i % 3]; g.fillRect(-9, -9, 18, 18); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-9, -9, 18, 5); }
    else if (k === 1) { g.fillStyle = '#ff5fa8'; g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(-18, -3, -9, -16, 0, -6); g.bezierCurveTo(9, -16, 18, -3, 0, 10); g.fill(); }
    else if (k === 2) { g.strokeStyle = '#6ff5e4'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 14, 6, 0, 0, 7); g.stroke(); }
    else if (k === 3) { g.fillStyle = i % 2 ? '#ff8fbd' : '#fff'; g.beginPath(); g.ellipse(0, 0, 10, 5, 0, 0, 7); g.fill(); }
    else if (r > 0.6) { g.globalAlpha *= Math.min(1, (r - 0.6) * 5); g.rotate(-a - t * 0.3 + Math.sin(t + i) * 0.3); g.font = '21px "Climate Crisis", sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = TRAIT[th]; g.fillStyle = '#fff'; g.strokeText(2006 + (i * 7) % 41, 0, 0); g.fillText(2006 + (i * 7) % 41, 0, 0); }
    g.restore();
  }

  M.orage = {
    lieu: function (r) {
      var n = r === 'archive' ? null : r.indexOf('room-') === 0 ? Number(r.slice(5)) - 1 : ici;
      salle = r.indexOf('room-') === 0;
      if (n !== th) {
        avant = th === undefined ? null : th; th = n; debut = performance.now();
        if (n === null) document.documentElement.removeAttribute('data-th'); else document.documentElement.setAttribute('data-th', n);
      }
      M.background.refresh();
    },
    /* Peint le fond. Renvoie false quand le musée doit montrer sa grille d'origine. */
    dessiner: function (g, w, h, t) {
      if (th === null || th === undefined || !window.AB || !AB.mondes) return false;
      var calme = M.reducedMotion(), u = calme || avant === null ? 1 : Math.min(1, (performance.now() - debut) / 900), i;
      if (u < 1) { decor(g, w, h, t, avant); g.save(); g.beginPath(); g.arc(w / 2, h / 2, u * u * Math.hypot(w, h) / 1.8, 0, 7); g.clip(); }
      decor(g, w, h, t, th);
      if (u < 1) g.restore();
      g.fillStyle = 'rgba(' + VOILE[th] + ',' + (salle ? 0.62 : 0.2) + ')'; g.fillRect(0, 0, w, h);
      var v = t / 1000 + (calme ? 0 : 9 * (1 - Math.exp(-t / 900))), T = Math.max(w, h); // à l'arrivée, l'orage tourne plus vite
      for (i = 0; i < 54; i++) { // un grand anneau de nuages : des gros sombres derrière, des petits clairs devant
        var devant = i > 25, a = i * 2.39996 + v * (devant ? 0.13 : 0.08), R = (devant ? 1.02 : 1.1) + 0.13 * Math.sin(i * 5 + v * 0.3), q = T * (devant ? 0.13 + 0.05 * (i % 3) : 0.36);
        g.globalAlpha = (devant ? 0.6 : 0.9) * (salle ? 0.5 : 1); g.drawImage(touffe(NUAGE[th][devant ? 1 : 0]), w / 2 + Math.cos(a) * R * w * 0.52 - q / 2, h / 2 + Math.sin(a) * R * h * 0.56 - q / 2, q, q);
      }
      g.globalAlpha = 1;
      for (i = 0; i < 44; i++) debris(g, i, v, w, h);
      var e = t % 7300; // un éclair de temps en temps, jamais plein écran
      if (!calme && e < 190) {
        var n = Math.floor(t / 7300), x = (n % 2 ? 0.1 : 0.86) * w, y = 0; g.beginPath(); g.moveTo(x, y);
        for (i = 0; i < 8; i++) g.lineTo(x += Math.sin(i * 7 + n * 3) * 30, y += h * 0.055);
        g.lineJoin = 'round'; g.strokeStyle = 'rgba(200,190,255,.5)'; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      }
      return true;
    }
  };
  // la vérité trouvée, le Nuage s'apaise dans le monde
  M.state.on(function (s, c) { if (c.type === 'archive-seen') try { localStorage.setItem('multivers', 'true'); } catch (e) { /* tant pis */ } });
})();
