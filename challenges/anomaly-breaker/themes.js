// Les quatre thèmes d'Anomaly Breaker, un par monde des « Nuits de 2026 ».
// Le jeu lit l'année où vit le joueur (la clé « an » du monde) : y jouer débloque le thème de cette époque.
(() => {
'use strict';
const W = 800, H = 600, lire = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- outils ----------
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const A = (g, c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const O = (g, c, x, y, a, b = a, n = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, n, 0, 7); g.fill(); };
const vert = (g, y0, y1, ...c) => { const d = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => d.addColorStop(i / (c.length - 1), k)); return d; };
const halo = (g, x, y, r, c) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(${c})`); d.addColorStop(1, `rgba(${c.replace(/[^,]+$/, '0')})`); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); };
const mod = (v, n) => ((v % n) + n) % n;
// le décor fixe de chaque monde n'est peint qu'une fois
const peint = (f) => { let c; return (g) => { if (!c) { c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const k = c.getContext('2d'); k.scale(2, 2); let s = 7; f(k, (a, b) => a + (s = (s * 16807) % 2147483647) / 2147483647 * (b - a)); } g.drawImage(c, 0, 0, W, H); }; };

// ---------- 2006 : Cube ----------
const solCube = peint((g, al) => {
  R(g, vert(g, 0, 460, '#4d9fe6', '#a9dcfb'), 0, 0, W, H); R(g, '#fff2a8', 640, 80, 70, 70); R(g, '#ffe14d', 648, 88, 54, 54);
  for (const [y0, amp, c, d] of [[430, 36, '#7fb7a0', '#6ea58f'], [490, 24, '#78b147', '#8a6238']]) for (let x = 0; x < W; x += 20) {
    const y = Math.round((y0 + Math.sin(x / 95 + y0) * amp + Math.sin(x / 37) * 9) / 20) * 20;
    R(g, d, x, y, 20, H); R(g, c, x, y, 20, y0 > 450 ? 20 : H); if (y0 > 450) { R(g, '#8fca5b', x, y, 20, 5); for (let k = 0; k < 5; k++) R(g, 'rgba(60,35,15,.25)', x + Math.floor(al(0, 4)) * 5, y + 25 + Math.floor(al(0, 16)) * 5, 5, 5); }
    if (y0 > 450 && al(0, 1) < 0.16 && (x < 180 || x > 600)) { const v = al(0, 1) < 0.5 ? ['#4f9a3c', '#6bb84e'] : ['#e08a32', '#f2a84c']; R(g, '#7a5230', x + 5, y - 40, 10, 40); R(g, v[0], x - 20, y - 90, 60, 55); R(g, v[1], x - 20, y - 90, 60, 14); }
  }
});
// ---------- 2016 : Bulle ----------
const solBulle = peint((g, al) => {
  R(g, vert(g, 0, H, '#150b34', '#3b1763', '#8c2a86'), 0, 0, W, H); halo(g, 130, 420, 320, '255,63,154,.35'); halo(g, 690, 380, 320, '70,200,255,.3');
  for (const [b, c] of [[250, '#2c1658'], [175, '#1c0e3f']]) for (let x = -10; x < W;) { const w = al(44, 92), h = al(b * 0.45, b), y = H - 34 - h; R(g, c, x, y, w - 4, h); for (let a = x + 8; a < x + w - 14; a += 13) for (let k = y + 10; k < H - 52; k += 17) if (al(0, 1) < 0.3) { g.globalAlpha = b > 200 ? 0.35 : 0.7; R(g, ['#ff5fa8', '#5fe3ff', '#ffd35f'][Math.floor(al(0, 2.99))], a, k, 6, 8); g.globalAlpha = 1; } x += w; }
  R(g, vert(g, H - 36, H, '#4a1a68', '#150a30'), 0, H - 36, W, 36);
  for (const [x, y, c, s] of [[92, 372, '#ff3f9a', '♥'], [704, 350, '#5fe3ff', '▶']]) { A(g, c, x - 40, y - 26, 80, 52, 10); A(g, '#1a1038', x - 35, y - 21, 70, 42, 7); g.fillStyle = c; g.font = '28px sans-serif'; g.textAlign = 'center'; g.fillText(s, x, y + 10); }
});
// ---------- 2026 : Écho ----------
const solEcho = peint((g, al) => {
  R(g, vert(g, 0, H, '#041226', '#0a3350', '#12646f'), 0, 0, W, H); for (let k = 0; k < 130; k++) { g.globalAlpha = al(0.2, 0.9); R(g, '#dff6ff', al(0, W), al(50, 420), 1.6, 1.6); } g.globalAlpha = 1;
  halo(g, 400, 520, 380, '110,245,228,.28');
  for (let i = 0; i < 13; i++) { // tours blanches et corolles solaires
    const x = i * 66 + al(-12, 12), h = al(70, 190) * (Math.abs(x - 400) < 190 ? 0.5 : 1), y = H - 40 - h, w = al(26, 40);
    A(g, '#7fa9bd', x - w / 2, y, w, h + 40, [w / 2, w / 2, 0, 0]); A(g, '#a8ccdb', x - w / 2, y, w * 0.55, h + 40, [w / 2, 0, 0, 0]);
    for (let k = y + 22; k < H - 46; k += 18) R(g, '#8ff8ee', x - w / 2 + 5, k, w - 10, 3); O(g, '#2f6fd0', x, y - 6, w * 0.8, 5); O(g, '#79b4ff', x, y - 8, w * 0.7, 3);
  }
  R(g, '#0a2b40', 0, H - 40, W, 40); g.strokeStyle = 'rgba(143,248,238,.45)'; g.lineWidth = 1; for (let k = -14; k < 15; k++) { g.beginPath(); g.moveTo(400 + k * 30, H - 40); g.lineTo(400 + k * 90, H); g.stroke(); } for (const y of [40, 30, 17]) { g.beginPath(); g.moveTo(0, H - y); g.lineTo(W, H - y); g.stroke(); }
});
const voiles = [], voile = (i) => { if (!voiles[i]) { const c = voiles[i] = document.createElement('canvas'), g = c.getContext('2d'), q = ['70,255,200', '110,130,255'][i]; c.width = 1; c.height = 64; R(g, vert(g, 0, 64, `rgba(${q},0)`, `rgba(${q},.08)`, `rgba(${q},.24)`, `rgba(${q},0)`), 0, 0, 1, 64); } return voiles[i]; };
// ---------- 2036 : Pousse ----------
const solPousse = peint((g, al) => {
  R(g, vert(g, 0, H, '#f7b9d3', '#ffe0d6', '#b9ece0', '#7fcdb6'), 0, 0, W, H); halo(g, 400, 330, 330, '255,250,215,.9');
  const arbre = (x, y, s, c) => { R(g, '#f1dfd0', x - 3 * s, y - 40 * s, 6 * s, 42 * s); for (const [a, b, r] of [[-15, -46, 17], [15, -46, 17], [0, -62, 21]]) O(g, c[0], x + a * s, y + b * s, r * s); O(g, c[1], x - 6 * s, y - 68 * s, 9 * s); };
  for (const [x, y, w] of [[105, 372, 88], [700, 352, 98], [565, 292, 46]]) { // îles flottantes
    g.fillStyle = '#b89ac0'; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.3, y + w * 0.5, x, y + w * 0.75); g.quadraticCurveTo(x + w * 0.35, y + w * 0.45, x + w, y); g.fill(); O(g, '#6fcaa0', x, y, w, w * 0.17); O(g, '#94e2b8', x, y - 3, w * 0.9, w * 0.12);
    arbre(x - w * 0.35, y, w / 80, ['#ff9dc4', '#ffc9de']); arbre(x + w * 0.4, y, w / 105, ['#58bd94', '#8fe0b8']);
  }
  for (const [y, c] of [[520, '#8fdcc0'], [556, '#5dba97']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x / 120 + y) * 15); g.lineTo(W, H); g.fill(); }
  for (let k = 0; k < 70; k++) { const x = al(0, W), y = al(566, H); O(g, ['#fff', '#ff8fbd', '#ffe08a'][k % 3], x, y, 3); }
  arbre(40, 575, 1.2, ['#58bd94', '#8fe0b8']); arbre(752, 578, 1.25, ['#ff9dc4', '#ffc9de']);
});
const baleine = (g, x, y, s, t) => { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin(t) * 0.06); g.fillStyle = '#8c9bd8'; g.beginPath(); g.ellipse(0, 0, 62, 25, 0, 0, 7); g.moveTo(-50, -6); g.quadraticCurveTo(-82, -8, -100, -30 + Math.sin(t * 2) * 7); g.quadraticCurveTo(-94, -6, -106, 10 + Math.sin(t * 2) * 7); g.quadraticCurveTo(-80, 6, -50, 12); g.fill(); O(g, '#dfe6ff', 12, 13, 44, 11); O(g, '#7c8bca', 2, 22, 22, 7, 0.5 + Math.sin(t * 2) * 0.2); O(g, '#26305c', 42, -2, 2.8); for (const [a, b] of [[-14, '#ff8fbd'], [2, '#fff'], [16, '#ffd06e']]) O(g, b, a, -24, 6); g.restore(); };

// couleurs des briques : n ordinaire (variées), s secrète, c bug, l échafaudage, i invention, p portail, e et ev : ce qui évolue
const M = [
  { nom: 'CUBE', ans: '2006–2015', son: 'square', clair: true, gros: 1.35, trait: '#21354a', hud: 'rgba(43,29,18,.93)', mus: '#5b3a2a', vide: '#33231b', font: '"Jersey 10","Courier New",monospace',
    pal: { INK: '#2b1d12', CREAM: '#fff6dc', MINT: '#b6f06a', AMB: '#ffd21f', RED: '#ff5a44', GOLD: '#8a5a1c' },
    b: { n: ['#8bd05f', '#c3cbd2', '#e2b878'], c: '#ff7460', l: '#8a5a1c', i: '#c9a6ff', p: '#2f7de0', e: '#ffc933', ev: '#6ff0c0' }, ico: '#2b1d12',
    fond(g, t) { solCube(g); for (const [x, y, v, s] of [[0, 265, 9, 1], [330, 330, 14, 0.7], [620, 205, 6, 1.2]]) { const X = Math.round((mod(x + t * v, W + 220) - 200) / 4) * 4; g.globalAlpha = 0.8; R(g, '#fff', X, y, 160 * s, 28 * s); R(g, '#fff', X + 30 * s, y - 24 * s, 80 * s, 24 * s); g.globalAlpha = 1; } },
    brique(g, k, c) { const { x, y, w, h } = k; R(g, '#2b1d12', x - 1, y - 1, w + 2, h + 2); R(g, c, x, y, w, h); R(g, 'rgba(255,255,255,.5)', x, y, w, 4); R(g, 'rgba(255,255,255,.3)', x, y, 4, h); R(g, 'rgba(0,0,0,.28)', x, y + h - 5, w, 5); R(g, 'rgba(0,0,0,.2)', x + w - 4, y, 4, h); for (const [a, b] of [[8, 8], [44, 15], [13, 17], [48, 7]]) R(g, 'rgba(0,0,0,.14)', x + a, y + b, 4, 4); },
    balle(g, b, c) { R(g, '#2b1d12', b.x - 10, b.y - 10, 20, 20); R(g, c, b.x - 8, b.y - 8, 16, 16); R(g, '#fff', b.x - 8, b.y - 8, 12, 4); R(g, '#fff', b.x - 8, b.y - 8, 4, 12); },
    raquette(g, x, y, w) { R(g, '#2b1d12', x - w / 2 - 2, y - 2, w + 4, 18); const n = Math.round(w / 18), p = w / n; for (let i = 0; i < n; i++) { R(g, i % 2 ? '#d8432f' : '#ffd21f', x - w / 2 + i * p, y, p, 14); R(g, 'rgba(255,255,255,.45)', x - w / 2 + i * p, y, p, 4); } } },

  { nom: 'BULLE', ans: '2016–2025', son: 'triangle', trait: '#150b34', hud: 'rgba(18,8,44,.92)', mus: '#4b2280', vide: '#24104c', font: '"Fredoka","Baloo 2",system-ui,sans-serif',
    pal: { INK: '#1d1140', CREAM: '#ffffff', MINT: '#7fe9ff', AMB: '#ffd35f', RED: '#ff5576', GOLD: '#d9a6ff' },
    b: { n: ['#5fe3ff', '#ff9bd0', '#8fb6ff'], c: '#ff5a6e', l: '#d9a6ff', i: '#c08bff', p: '#6cc3ff', e: '#ffd35f', ev: '#7dffbe' }, ico: '#1d1140',
    fond(g, t) {
      solBulle(g); g.strokeStyle = 'rgba(190,220,255,.35)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 70; i++) { const y = mod(i * 97 + t * 520, H + 30) - 20, x = mod(i * 131 - y * 0.18, W); g.moveTo(x, y); g.lineTo(x - 3, y + 15); } g.stroke();
      for (let i = 0; i < 9; i++) { const u = mod(t * 0.07 + i / 9, 1), x = 60 + i * 86 + Math.sin(t + i * 2) * 16, y = H - u * 380, s = 0.7 + (i % 3) * 0.25; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = (1 - u) * 0.75; g.fillStyle = i % 2 ? '#ff5fa8' : '#b98bff'; g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-14, -2, -7, -13, 0, -5); g.bezierCurveTo(7, -13, 14, -2, 0, 8); g.fill(); g.restore(); }
    },
    brique(g, k, c) { const { x, y, w, h } = k; g.globalAlpha = 0.28; A(g, c, x - 3, y - 3, w + 6, h + 6, 16); g.globalAlpha = 1; A(g, c, x, y, w, h, [13, 13, 13, 3]); A(g, 'rgba(255,255,255,.55)', x + 8, y + 3, w - 16, 6, 3); A(g, 'rgba(60,10,110,.16)', x + 4, y + h - 7, w - 8, 5, 3); },
    balle(g, b, c, t) { halo(g, b.x, b.y, 30, '255,95,168,.75'); O(g, '#fff', b.x, b.y, 9); O(g, c, b.x, b.y, 6.5); O(g, '#fff', b.x - 2.5, b.y - 3, 2.4); },
    raquette(g, x, y, w) { halo(g, x, y + 8, w * 0.7, '255,63,154,.3'); const d = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); d.addColorStop(0, '#ff3f9a'); d.addColorStop(1, '#5fe3ff'); A(g, '#fff', x - w / 2 - 2, y - 2, w + 4, 18, 9); A(g, d, x - w / 2, y, w, 14, 7); A(g, 'rgba(255,255,255,.6)', x - w / 2 + 8, y + 2, w - 16, 3, 2); } },

  { nom: 'ÉCHO', ans: '2026–2035', son: 'sine', trait: '#05182c', hud: 'rgba(5,22,40,.92)', mus: '#d3eaf2', vide: '#6f95a8', font: '"Exo 2",system-ui,sans-serif',
    pal: { INK: '#0d2a44', CREAM: '#f1faff', MINT: '#8ff8ee', AMB: '#ffdf8f', RED: '#ff7f70', GOLD: '#9fb8ff' },
    b: { n: ['#f3fbff', '#d3f4f6', '#dfe6ff'], c: '#ff8f80', l: '#9fb8ff', i: '#c5a8ff', p: '#6cc3ff', e: '#ffdf8f', ev: '#7df9c8' }, ico: '#0d2a44',
    fond(g, t) {
      solEcho(g); g.save(); g.globalCompositeOperation = 'lighter'; // l'aurore
      for (const [i, y, v] of [[0, 190, 0.35], [1, 245, -0.26]]) for (let x = 0; x < W; x += 4) { const k = y + Math.sin(x / 110 + t * v) * 42, h = 130 + Math.sin(x / 47 + t * v * 2) * 40; g.drawImage(voile(i), 0, 0, 1, 64, x, k - h, 4, h + 14); } g.restore();
      for (let i = 0; i < 4; i++) { const x = mod(i * 240 + t * (22 + i * 6), W + 60) - 30, y = 320 + i * 33 + Math.sin(t * 1.6 + i) * 8; A(g, '#e8f6fb', x - 9, y - 4, 18, 8, 4); R(g, '#9fc4d4', x - 17, y - 7, 12, 2); R(g, '#9fc4d4', x + 5, y - 7, 12, 2); O(g, ['#8ff8ee', '#ffdf8f'][i % 2], x, y + 5, 2.5); }
    },
    brique(g, k, c) { const { x, y, w, h } = k, f = (d) => { g.beginPath(); g.moveTo(x + 9 - d, y - d); g.lineTo(x + w - 9 + d, y - d); g.lineTo(x + w + d, y + h / 2); g.lineTo(x + w - 9 + d, y + h + d); g.lineTo(x + 9 - d, y + h + d); g.lineTo(x - d, y + h / 2); g.closePath(); }; f(3); g.fillStyle = 'rgba(143,248,238,.25)'; g.fill(); f(0); g.fillStyle = c; g.fill(); g.fillStyle = 'rgba(13,42,68,.1)'; g.fillRect(x + 8, y + h / 2, w - 16, h / 2); g.strokeStyle = '#8ff8ee'; g.lineWidth = 1.3; f(0); g.stroke(); },
    balle(g, b, c, t) { halo(g, b.x, b.y, 32, '143,248,238,.8'); O(g, '#fff', b.x, b.y, 8); O(g, c, b.x, b.y, 4); g.strokeStyle = '#8ff8ee'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(b.x, b.y, 15, 5, t * 3, 0, 7); g.stroke(); },
    raquette(g, x, y, w, t) { halo(g, x, y + 18, w * 0.6, `111,245,228,${0.4 + Math.sin(t * 4) * 0.08}`); A(g, '#b9d0de', x - w / 2, y + 2, w, 13, 7); A(g, '#fff', x - w / 2, y, w, 11, 6); A(g, '#0fb5ad', x - w / 2 + 12, y + 4, w - 24, 3, 2); for (const k of [-1, 1]) A(g, '#8ff8ee', x + k * (w / 2 - 14) - 8, y + 16, 16, 3, 2); } },

  { nom: 'POUSSE', ans: '2036–2046', son: 'sine', clair: true, trait: '#0f4a38', hud: 'rgba(10,66,52,.93)', mus: '#fffaf0', vide: '#a9cfc0', font: '"Quicksand",system-ui,sans-serif',
    pal: { INK: '#0f4a38', CREAM: '#fffdf2', MINT: '#b8ffd6', AMB: '#ffd86e', RED: '#ff7d70', GOLD: '#8a5fb0' },
    b: { n: ['#a4ecc2', '#fffdf2', '#ffbfd8'], c: '#ff8174', l: '#8a5fb0', i: '#cda6ff', p: '#4a8fe0', e: '#ffd465', ev: '#55e0ae' }, ico: '#0f4a38',
    fond(g, t) {
      solPousse(g); baleine(g, mod(t * 17 + 330, W + 300) - 130, 300 + Math.sin(t * 0.7) * 18, 0.85, t);
      for (let i = 0; i < 26; i++) { const y = mod(i * 71 + t * (22 + i % 5 * 5), H + 20) - 10, x = mod(i * 127 + Math.sin(t * 0.8 + i) * 34 + t * 9, W); O(g, ['#ff8fbd', '#fff', '#ffc2da'][i % 3], x, y, 5, 2.6, t + i); }
    },
    brique(g, k, c) { const { x, y, w, h } = k, r = [15, 4, 15, 4]; A(g, 'rgba(15,74,56,.4)', x - 1, y + 2, w + 2, h + 1, r); A(g, c, x, y, w, h, r); g.strokeStyle = 'rgba(15,74,56,.75)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); g.strokeStyle = 'rgba(15,74,56,.2)'; g.beginPath(); g.moveTo(x + 6, y + h - 5); g.quadraticCurveTo(x + w / 2, y + h / 2, x + w - 5, y + 5); g.stroke(); O(g, '#2f9d74', x + w - 5, y - 1, 6, 3, -0.6); },
    balle(g, b, c, t) { O(g, '#0f4a38', b.x, b.y, 12.5); for (let i = 0; i < 6; i++) O(g, i % 2 ? '#fff' : '#ff8fbd', b.x + Math.cos(i * 1.047 + t * 4) * 6.4, b.y + Math.sin(i * 1.047 + t * 4) * 6.4, 5); O(g, c, b.x, b.y, 4.6); },
    raquette(g, x, y, w, t) { A(g, '#0f4a38', x - w / 2 - 2, y - 2, w + 4, 17, [14, 5, 14, 5]); A(g, '#4fc795', x - w / 2, y, w, 13, [12, 4, 12, 4]); A(g, '#a4f0c6', x - w / 2 + 10, y + 2, w - 20, 3, 2); for (const k of [-1, 1]) O(g, '#2f9d74', x + k * (w / 2 - 4), y - 3, 11, 4.5, k * -0.5); } },
];

// ---------- ce qui est débloqué ----------
const an = Number(new URLSearchParams(location.search).get('an')) || lire('an', 2026), ici = Math.max(0, Math.min(3, Math.floor((an - 2006) / 10)));
const gagnes = new Set((Array.isArray(lire('themes', [])) ? lire('themes', []) : []).filter((i) => M[i]));
let choix = ici, T = null; // choix : 0 à 3, « o » (l'original) ou « m » (le multivers)
const ouvert = (c) => c === 'o' || c === ici || (c === 'm' ? gagnes.size === 4 : gagnes.has(c));
const AB = window.AB = {
  mondes: M, ici, calme, get T() { return T; }, change() {},
  poser(i) { const n = M[i] || null; if (n === T && AB.pret) return; AB.pret = true; T = n; if (n) document.documentElement.dataset.th = i; else delete document.documentElement.dataset.th; AB.change(); },
  choisir(c) { choix = c; AB.poser(c === 'm' ? ici : c); },
  // dans le multivers, chaque ère se joue dans un autre monde, et le boss les traverse tous
  ere(lv, t) { if (choix === 'm') AB.poser(lv < 4 ? lv : Math.floor(t / 7) % 4); },
  ailleurs(an) { const i = Math.min(3, Math.floor((an - 2006) / 10)); return M[i] === T ? M[(i + 1) % 4] : M[i]; },
  // appelé quand une partie commence
  jouer() {
    if (gagnes.has(ici)) return; gagnes.add(ici); try { localStorage.setItem('themes', JSON.stringify([...gagnes])); } catch {}
    const e = document.getElementById('gain'); e.textContent = gagnes.size === 4 ? `${M[ici].nom} débloqué. 4 mondes sur 4 : le MULTIVERS s’ouvre !` : `Thème débloqué : ${M[ici].nom} · ${gagnes.size}/4`;
    setTimeout(() => (e.textContent = ''), 4500); return true;
  },
  menu() {
    const b = (c, n, s) => `<button class="th${ouvert(c) ? '' : ' lk'}" data-c="${c}" aria-pressed="${c === choix}">${n}<small>${ouvert(c) ? s : 'verrouillé'}</small></button>`;
    return `<div class="ths" role="group" aria-label="Thème">${b('o', 'ORIGINAL', 'le premier style')}${M.map((m, i) => b(i, m.nom, m.ans)).join('')}${b('m', 'MULTIVERS', 'les 4 mondes')}</div><p id="thd" role="status">${gagnes.has(ici) ? `Thèmes débloqués : ${gagnes.size} sur 4.` : `Vous êtes dans le monde de ${M[ici].nom}. Jouez pour débloquer son thème.`}</p>`;
  },
  brancher(rafraichir) {
    document.querySelectorAll('.th').forEach((e) => (e.onclick = () => {
      const c = e.dataset.c > '' && M[e.dataset.c] ? +e.dataset.c : e.dataset.c;
      if (ouvert(c)) { AB.choisir(c); rafraichir(); document.querySelector(`.th[data-c="${c}"]`)?.focus(); }
      else document.getElementById('thd').textContent = c === 'm' ? `Jouez dans les 4 mondes pour ouvrir le Multivers (${gagnes.size}/4).` : `Choisissez une année entre ${M[c].ans.replace('–', ' et ')} dans le monde ouvert, puis revenez jouer ici.`;
    }));
  },
};
})();
