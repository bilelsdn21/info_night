// Ce qui passe dans l'air de chaque monde : nuages cubiques, pluie et cœurs, brume, baleine volante.
const rond = (g, c, x, y, a, b = a, d = 0, f = 7) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, d, f); g.fill(); };

function cubes(g, t, v, L, H) {
  for (let i = 0; i < 7; i++) {
    const x = ((i * 463 + t * (0.014 + (i % 3) * 0.004)) % (L + 700)) - 350, y = 130 + ((i * 617) % (H - 250));
    if (x > v.x + v.w + 300 || x < v.x - 300 || y > v.y + v.h + 250 || y < v.y - 120) continue;
    const blocs = [[-100, 0, 200, 40], [-60, -30, 110, 30], [20, 40, 100, 20]];
    g.fillStyle = "rgba(40,40,10,.13)"; for (const [a, b, w, h] of blocs) g.fillRect(x + a + 60, y + b + 130, w, h);
    g.fillStyle = "rgba(255,250,235,.5)"; for (const [a, b, w, h] of blocs) g.fillRect(x + a, y + b, w, h);
  }
  for (let i = 0; i < 46; i++) { // papillons
    const x = ((i * 337) % L) + Math.sin(t / 900 + i) * 50, y = ((i * 571) % H) + Math.cos(t / 700 + i * 2) * 34, w = Math.sin(t / 70 + i) > 0 ? 6 : 3;
    g.fillStyle = ["#fff", "#ffd83d", "#ff8a7a"][i % 3]; g.fillRect(x - w - 1, y - 4, w, 7); g.fillRect(x + 2, y - 4, w, 7);
  }
}
function pluie(g, t, v) {
  g.strokeStyle = "rgba(190,215,255,.42)"; g.lineWidth = 1.6; g.beginPath();
  for (let i = 0; i < 190; i++) { const y = v.y + ((i * 97.3 + t * 0.95) % (v.h + 60)) - 30, x = v.x + ((((i * 61.7 - t * 0.16 - v.x * 0.6) % (v.w + 60)) + v.w + 60) % (v.w + 60)) - 30; g.moveTo(x, y); g.lineTo(x - 5, y + 25); }
  g.stroke();
  for (let i = 0; i < 46; i++) { // ronds dans l'eau
    const u = (t / 750 + i * 0.37) % 1, s = Math.floor(t / 750 + i * 0.37), x = v.x + ((i * 173 + s * 311) % Math.ceil(v.w)), y = v.y + ((i * 229 + s * 127) % Math.ceil(v.h));
    g.strokeStyle = `rgba(200,220,255,${0.45 * (1 - u)})`; g.beginPath(); g.ellipse(x, y, 2 + u * 13, 1 + u * 6, 0, 0, 7); g.stroke();
  }
}
function coeurs(g, t, lieux) { // les « j'aime » s'échappent des écrans
  for (const l of lieux) for (let i = 0; i < 4; i++) {
    const u = (t / 4200 + i / 4) % 1, x = l.x - 210 + Math.sin(u * 7 + i * 2) * 20, y = l.y - 235 - u * 130, s = 1 - u * 0.4;
    g.globalAlpha = Math.sin(u * 3.14); g.fillStyle = ["#ff5fa8", "#fff", "#ff8fc2"][i % 3]; g.beginPath(); g.moveTo(x, y + 9 * s); g.bezierCurveTo(x - 17 * s, y - 2, x - 7 * s, y - 13 * s, x, y - 4 * s); g.bezierCurveTo(x + 7 * s, y - 13 * s, x + 17 * s, y - 2, x, y + 9 * s); g.fill();
  }
  g.globalAlpha = 1;
}
function baleine(g, t, L, H) { // elle traverse le ciel, son ombre traverse le jardin
  const u = (t / 52000 + 0.3) % 1, x = -500 + u * (L + 1000), y = H * 0.5 + Math.sin(u * 8) * 330, b = Math.sin(t / 900), a = Math.cos(u * 8) * 0.3;
  const corps = (plein) => {
    const c = (k) => (plein ? k : "rgba(40,30,70,.2)");
    rond(g, c("#6f8fd6"), 0, 0, 150, 52); g.fillStyle = c("#6f8fd6"); g.beginPath(); g.moveTo(-110, -18); g.quadraticCurveTo(-190, -10 + b * 10, -215, -52 + b * 26); g.quadraticCurveTo(-232, -8 + b * 22, -262, -20 + b * 30); g.quadraticCurveTo(-225, 34 + b * 12, -105, 26); g.fill();
    if (!plein) return;
    rond(g, "#dfeaff", 28, 20, 112, 29); g.strokeStyle = "#a9bfe8"; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(20 + k * 5, 14 + k * 6); g.lineTo(122 - k * 9, 14 + k * 6); g.stroke(); }
    g.fillStyle = "#587ac4"; g.beginPath(); g.moveTo(18, 16); g.quadraticCurveTo(-10, 60 + b * 22, -52, 70 + b * 30); g.quadraticCurveTo(-34, 34, -14, 12); g.fill();
    rond(g, "#16254a", 106, 0, 5); rond(g, "#fff", 108, -2, 1.8);
    for (let k = 0; k < 9; k++) rond(g, ["#3fa07c", "#63cf98", "#ff9fc6"][k % 3], -66 + k * 16, -46 + Math.abs(k - 4) * 2.6, 13, 10); // un jardin sur le dos
  };
  g.save(); g.translate(x + 60, y + 210); g.rotate(a); g.scale(0.9, 0.6); corps(false); g.restore();
  g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = 0.93; corps(true); g.restore();
}
function petales(g, t, v) {
  for (let i = 0; i < 60; i++) {
    const x = v.x + ((((i * 131 + t * 0.03 * (1 + (i % 3) * 0.5) - v.x) % (v.w + 40)) + v.w + 40) % (v.w + 40)) - 20, y = v.y + ((((i * 79 + t * 0.022 * (1 + (i % 4) * 0.3) - v.y) % (v.h + 40)) + v.h + 40) % (v.h + 40)) - 20;
    g.save(); g.translate(x, y); g.rotate(t / 700 + i); rond(g, ["#ff9fc6", "#fff", "#ffd0e2"][i % 3], 0, 0, 5, 2.4); g.restore();
  }
}
export function ciel(m, g, t, v, { lieux, L, H, moulins }, calme) {
  for (const w of moulins) { // les éoliennes tournent
    if (w.x < v.x - 60 || w.x > v.x + v.w + 60 || w.y < v.y - 60 || w.y > v.y + v.h + 60) continue;
    for (let k = 0; k < 3; k++) { g.save(); g.translate(w.x, w.y); g.rotate((calme ? 0 : t / 900 + w.x) + k * 2.094); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(-6, -26, 0, -52); g.lineTo(4, 0); g.fill(); g.restore(); }
    rond(g, "#ffd36e", w.x, w.y, 5);
  }
  if (calme) return;
  if (m === 0) cubes(g, t, v, L, H);
  if (m === 1) { pluie(g, t, v); coeurs(g, t, lieux); }
  if (m === 3) { petales(g, t, v); baleine(g, t, L, H); }
}
