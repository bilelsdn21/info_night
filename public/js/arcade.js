// L'écran de la grande borne : une démo différente à chaque époque, et une pièce qui tourne au-dessus.
const DEMOS = {
  passe(g, w, h, t) { // un serpent de pixels, comme sur les vieux téléphones
    const C = 8, L = Math.floor(w / C), H = Math.floor(h / C), n = Math.floor(t / 95), N = L * H, place = (k) => { k = ((k % N) + N) % N; const y = Math.floor(k / L), x = k % L; return [y % 2 ? L - 1 - x : x, y]; };
    g.fillStyle = "#b7cf8a"; g.fillRect(0, 0, w, h); g.fillStyle = "#26381c";
    for (let k = 0; k < 17; k++) { const [x, y] = place(n - k); g.fillRect(x * C + 1, y * C + 1, C - 1, C - 1); }
    const [x, y] = place((Math.floor(n / 46) + 1) * 46); g.fillStyle = "#c0392b"; g.fillRect(x * C + 1, y * C + 1, C - 1, C - 1);
  },
  ville(g, w, h, t) { // un jeu de rythme
    g.fillStyle = "#140b30"; g.fillRect(0, 0, w, h); const C = ["#ff3f9a", "#5fe3ff", "#ffd35f", "#b98bff"], p = w / 4;
    for (let k = 0; k < 4; k++) { g.fillStyle = C[k]; g.globalAlpha = 0.16; g.fillRect(k * p + 2, 0, p - 4, h); g.globalAlpha = 1; g.fillRect(k * p + 5, h - 13, p - 10, 3); }
    for (let i = 0; i < 9; i++) { const u = (t / 2300 + i / 9) % 1, k = (i * 7 + Math.floor(t / 2300 + i / 9) * 3) % 4, y = u * (h + 12) - 12; g.fillStyle = C[k]; g.beginPath(); g.roundRect(k * p + 5, y, p - 10, 9, 4); g.fill(); }
  },
  proche(g, w, h, t) { // un vaisseau dans un tunnel
    g.fillStyle = "#071a30"; g.fillRect(0, 0, w, h); const cx = w / 2 + Math.sin(t / 1300) * 14, cy = h / 2 + Math.cos(t / 1700) * 8;
    for (let i = 0; i < 9; i++) { const u = (t / 3600 + i / 9) % 1, s = u * u * 1.3; g.save(); g.translate(cx, cy); g.rotate(u * 0.9 + t / 5000); g.strokeStyle = i % 2 ? "#6ff5e4" : "#8fa8ff"; g.globalAlpha = u; g.lineWidth = 1 + u * 2; g.strokeRect(-w * s / 2, -h * s / 2, w * s, h * s); g.restore(); }
    const x = w / 2 + Math.sin(t / 800) * 30, y = h - 16; g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 11, y + 5); g.lineTo(x, y); g.lineTo(x - 11, y + 5); g.fill();
  },
  futur(g, w, h, t) { // une baleine saute dans des anneaux de fleurs
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#ffd0e2"); f.addColorStop(1, "#8fe3df"); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const haut = (x) => h / 2 + Math.sin(x / 26) * 17, d = t / 26;
    for (let k = 0; k < 4; k++) { const X = ((k * 46 - d) % 184 + 184) % 184 - 20; for (let a = 0; a < 8; a++) { g.fillStyle = a % 2 ? "#ff7fb2" : "#fff"; g.beginPath(); g.arc(X + Math.cos(a * 0.785) * 8, haut(X + d) + Math.sin(a * 0.785) * 15, 3.4, 0, 7); g.fill(); } }
    const y = haut(40 + d), p = Math.cos((40 + d) / 26) * 0.5; g.save(); g.translate(40, y); g.rotate(p); g.fillStyle = "#5f7fca"; g.beginPath(); g.ellipse(0, 0, 14, 7, 0, 0, 7); g.moveTo(-11, 0); g.lineTo(-22, -7); g.lineTo(-19, 0); g.lineTo(-22, 6); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(8, -1, 1.6, 0, 7); g.fill(); g.restore();
  },
};
// les thèmes d'Anomaly Breaker déjà débloqués : une étoile au-dessus de la petite borne de leur génération
let themes = [], lu = -1e9;
function etoiles(g, f, t) {
  if (t - lu > 1000) { lu = t; try { themes = JSON.parse(localStorage.getItem("themes")) || []; } catch { themes = []; } }
  [-150, -112, 110, 148].forEach((k, i) => {
    if (!themes.includes?.(i)) return;
    const x = f.x + 72 + k, y = f.y + 138 + Math.sin(t / 350 + i) * 3; g.beginPath();
    for (let n = 0; n < 10; n++) { const a = n * 0.6283 - 1.5708, r = n % 2 ? 6 : 13; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.closePath(); g.lineJoin = "round"; g.lineWidth = 5; g.strokeStyle = "#1d2a36"; g.stroke(); g.fillStyle = "#ffd83d"; g.fill();
  });
}
export function demo(g, f, t) {
  etoiles(g, f, t);
  g.save(); g.translate(f.x, f.y); g.beginPath(); g.rect(0, 0, f.w, f.h); g.clip(); DEMOS[f.jeu](g, f.w, f.h, t);
  if (t % 2400 < 1300) { g.font = "600 24px Lexend, sans-serif"; g.textAlign = "center"; g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "#0a0f1e"; g.strokeText("JOUEZ !", f.w / 2, f.h / 2 + 9); g.fillStyle = "#fff"; g.fillText("JOUEZ !", f.w / 2, f.h / 2 + 9); }
  g.restore();
  const l = Math.abs(Math.cos(t / 420)) * 13 + 2, x = f.x + f.w / 2, y = f.y - 148 + Math.sin(t / 500) * 5; // la pièce
  for (const [c, k] of [["#b97a10", 1], ["#ffd83d", 0.82], ["#fff1a8", 0.4]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, l * k, 15 * k, 0, 0, 7); g.fill(); }
}
