// Ce qui passe dans l'air de chaque monde : nuages cubiques, pluie et cœurs, drones et aurore, baleine volante.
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
// les drones écrivent dans le ciel : votre année, un cœur, un oiseau
const formes = new Map();
function forme(cle) {
  if (formes.has(cle)) return formes.get(cle);
  const c = document.createElement("canvas"); c.width = 340; c.height = 120; const x = c.getContext("2d", { willReadFrequently: true }), pts = [];
  x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 9; x.lineCap = "round";
  if (cle === "coeur") { x.beginPath(); x.moveTo(170, 108); x.bezierCurveTo(70, 50, 125, -8, 170, 36); x.bezierCurveTo(215, -8, 270, 50, 170, 108); x.stroke(); }
  else if (cle === "oiseau") { x.beginPath(); x.moveTo(50, 46); x.quadraticCurveTo(120, 2, 170, 72); x.quadraticCurveTo(220, 2, 290, 46); x.moveTo(170, 72); x.lineTo(170, 104); x.stroke(); }
  else { x.font = "600 118px Lexend, sans-serif"; x.fillText(cle, 170, 66); }
  const d = x.getImageData(0, 0, 340, 120).data; for (let b = 4; b < 120; b += 5) for (let a = 4; a < 340; a += 5) if (d[(b * 340 + a) * 4 + 3] > 120) pts.push([a - 170, b - 60]);
  const N = 170, out = Array.from({ length: N }, (_, i) => pts[Math.floor((i * pts.length) / N)]); formes.set(cle, out); return out;
}
function essaim(g, t, v, an) {
  const cx = 1585, cy = 1215; if (cx < v.x - 300 || cx > v.x + v.w + 300 || cy < v.y - 150 || cy > v.y + v.h + 150) return;
  const suite = [String(an), "coeur", String(an), "oiseau"], p = t / 6500, n = Math.floor(p), u = Math.min(1, (p - n) * 4), e = u * u * (3 - 2 * u), A = forme(suite[n % 4]), B = forme(suite[(n + 1) % 4]);
  for (let i = 0; i < A.length; i++) {
    const s = Math.sin(e * 3.14) * 40, x = cx + A[i][0] + (B[i][0] - A[i][0]) * e + Math.cos(i * 2.4) * s + Math.sin(t / 700 + i) * 1.2, y = cy + A[i][1] + (B[i][1] - A[i][1]) * e + Math.sin(i * 2.4) * s + Math.cos(t / 600 + i) * 1.2, c = ["120,245,255", "190,170,255", "170,255,190"][n % 3];
    rond(g, `rgba(${c},.28)`, x, y, 5); rond(g, "#fff", x, y, 2);
  }
}
const voile = document.createElement("canvas"); voile.width = voile.height = 128; // une nappe de lumière
function aurore(g, t, v) { // son reflet glisse sur le sol
  if (!voile.pret) { voile.pret = 1; const x = voile.getContext("2d"); ["70,255,190", "130,110,255"].forEach((c, i) => { const d = x.createRadialGradient(64, 32 + i * 64, 0, 64, 32 + i * 64, 31); d.addColorStop(0, `rgba(${c},.3)`); d.addColorStop(0.5, `rgba(${c},.13)`); d.addColorStop(1, `rgba(${c},0)`); x.fillStyle = d; x.fillRect(32, i * 64, 64, 64); }); }
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.4;
  for (let i = 0; i < 14; i++) { const l = v.w * 0.75, h = 230, x = v.x + (v.w * (i % 7)) / 6 - l / 2 + Math.sin(t / 3500 + i) * 70, y = v.y + v.h * (i < 7 ? 0.2 : 0.68) + Math.sin(t / 2900 + i * 0.9) * 60 - h / 2; g.drawImage(voile, 32, i < 7 ? 0 : 64, 64, 64, x, y, l, h); }
  g.restore();
}
function livreurs(g, t, v, L, H) { // drones de livraison
  for (let i = 0; i < 7; i++) {
    const sens = i % 2 ? 1 : -1, u = ((t * (0.05 + i * 0.006) + i * 611) % (L + 300)) - 150, x = sens > 0 ? u : L - u, y = 220 + ((i * 743) % (H - 420)) + Math.sin(t / 900 + i) * 9; if (x < v.x - 60 || x > v.x + v.w + 60 || y < v.y - 60 || y > v.y + v.h + 90) continue;
    rond(g, "rgba(0,8,24,.3)", x, y + 62, 14, 5); g.fillStyle = "#c99a6b"; g.fillRect(x - 9, y + 5, 18, 14); g.fillStyle = "#a9ff9e"; g.fillRect(x - 2, y + 5, 4, 14);
    g.fillStyle = "#f1f8fb"; g.beginPath(); g.roundRect(x - 13, y - 5, 26, 10, 5); g.fill(); for (const a of [-21, 21]) { g.fillRect(x + Math.min(a, 0), y - 3, 21, 2); rond(g, "rgba(220,245,255,.55)", x + a, y - 6, 4 + 9 * Math.abs(Math.sin(t / 28 + i)), 2); } rond(g, "#6ff5e4", x + sens * 9, y, 2.4);
  }
}
export function ciel(m, g, t, v, { lieux, L, H, moulins, an }, calme) {
  for (const w of moulins) { // les éoliennes tournent
    if (w.x < v.x - 60 || w.x > v.x + v.w + 60 || w.y < v.y - 60 || w.y > v.y + v.h + 60) continue;
    for (let k = 0; k < 3; k++) { g.save(); g.translate(w.x, w.y); g.rotate((calme ? 0 : t / 900 + w.x) + k * 2.094); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(-6, -26, 0, -52); g.lineTo(4, 0); g.fill(); g.restore(); }
    rond(g, "#ffd36e", w.x, w.y, 5);
  }
  if (calme) return;
  if (m === 0) cubes(g, t, v, L, H);
  if (m === 1) { pluie(g, t, v); coeurs(g, t, lieux); }
  if (m === 2) { aurore(g, t, v); livreurs(g, t, v, L, H); essaim(g, t, v, an); }
  if (m === 3) { petales(g, t, v); baleine(g, t, L, H); }
}
