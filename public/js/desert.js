// Le désert de l'Observatoire : une saison par monde (été, automne, hiver, printemps), et du sable qui avance.
export const DESERT = { x: 2130, y: 1235, rx: 405, ry: 300 };
const ZONE = { x: 1690, y: 900, w: 880, h: 670 }; // ce qu'on anime, à demi-résolution
const SAISONS = [
  { sable: "#e8bf74", clair: "#fbe3a6", creux: "#c8924a", tente: ["#c9443c", "#fff3d6"], eau: "#4a9fdd", mur: "#e0b070", ombre: "#b9844a", toit: "#b5472f", vent: "255,236,180" },
  { sable: "#a3563f", clair: "#f09a55", creux: "#622c48", tente: ["#ff3f9a", "#2a1a55"], eau: "#3b6fd0", mur: "#8a4c4a", ombre: "#5c2e48", toit: "#3a1c44", vent: "255,170,95" },
  { sable: "#8fa9c2", clair: "#eefaff", creux: "#54708f", tente: ["#eef7fb", "#6ff5e4"], eau: "#bfeaff", mur: "#c3d3df", ombre: "#8aa3b8", toit: "#1f4a86", vent: "240,252,255" },
  { sable: "#f7d2ad", clair: "#fff3de", creux: "#e2a596", tente: ["#ff8fbd", "#fffdf2"], eau: "#7fdccf", mur: "#fbe6cd", ombre: "#e5bfa5", toit: "#58bd94", vent: "255,248,225" },
];
const bord = (a) => 1 + 0.06 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5) + 0.025 * Math.sin(a * 11);
// 0 au centre du désert, 1 à sa lisière
export const dansDesert = (x, y) => { const a = (x - DESERT.x) / DESERT.rx, b = (y - DESERT.y) / DESERT.ry; return Math.hypot(a, b) / bord(Math.atan2(b, a)); };
export const murs = (m, P) => ({ ...P, mur: SAISONS[m].mur, ombre: SAISONS[m].ombre, toit: SAISONS[m].toit });
const hasard = (n) => { let s = n; return (a = 0, b = 1) => a + ((s = (s * 16807) % 2147483647) / 2147483647) * (b - a); };

// ---------- le sol ----------
export function solDesert({ g, rect, rond, trait, chemins }, m) {
  const C = SAISONS[m], al = hasard(77 + m), { x: X, y: Y, rx, ry } = DESERT;
  if (m === 0) { // un désert de blocs
    for (let x = X - rx - 60; x < X + rx + 60; x += 20) for (let y = Y - ry - 60; y < Y + ry + 60; y += 20) {
      const cx = Math.floor(x / 20) * 20, cy = Math.floor(y / 20) * 20, d = dansDesert(cx + 10, cy + 10); if (d > 0.94 + al(0, 0.12)) continue;
      const h = Math.sin(cx / 75 + Math.sin(cy / 70) * 1.6 + cy / 38); rect(h > 0.55 ? C.clair : h < -0.6 ? "#d8aa5e" : C.sable, cx, cy, 20, 20); if (h < -0.6 && h > -0.8) rect(C.creux, cx, cy, 20, 5); if (al() < 0.12) rect("rgba(140,90,40,.3)", cx + 5 * Math.floor(al(0, 4)), cy + 5 * Math.floor(al(0, 4)), 5, 5);
    }
  } else {
    for (let i = 0; i < 1500; i++) { const a = al(0, 6.283), d = bord(a) * al(0.95, 1.1); rond(i % 3 ? C.sable : C.clair, X + Math.cos(a) * rx * d, Y + Math.sin(a) * ry * d, al(1.5, 9), al(1, 5)); }
    g.save(); g.beginPath(); for (let a = 0; a < 6.283; a += 0.04) g.lineTo(X + Math.cos(a) * rx * bord(a), Y + Math.sin(a) * ry * bord(a)); g.closePath(); g.clip();
    rect(C.sable, X - 480, Y - 360, 960, 720);
    for (let k = 0; k < 17; k++) { // les dunes : une crête éclairée, un versant dans l'ombre
      const y0 = Y - 330 + k * 42, f = (x) => y0 + Math.sin(x / 118 + k * 1.9) * 20 + Math.sin(x / 47 + k) * 5;
      for (const [c, h] of [[C.creux, -20], [C.clair, 30]]) { const d = g.createLinearGradient(0, y0, 0, y0 + h * 1.6); d.addColorStop(0, c); d.addColorStop(1, c + "00"); g.globalAlpha = h < 0 ? 0.42 : 0.62; g.fillStyle = d; g.beginPath(); for (let x = X - 470; x <= X + 470; x += 12) g.lineTo(x, f(x)); for (let x = X + 470; x >= X - 470; x -= 12) g.lineTo(x, f(x) + h); g.fill(); }
      g.globalAlpha = 0.8; g.strokeStyle = C.clair; g.lineWidth = m === 2 ? 4 : 2; g.beginPath(); for (let x = X - 470; x <= X + 470; x += 12) g.lineTo(x, f(x)); g.stroke(); g.globalAlpha = 1;
    }
    if (m === 3) for (let i = 0; i < 620; i++) { const x = X + al(-rx, rx), y = Y + al(-ry, ry), v = Math.sin(x / 70) + Math.cos(y / 52); if (v > 0.5) { rond("#58bd94", x, y + 3, 2, 3); rond(["#ff8fbd", "#fff", "#c79bff", "#ffd36e"][i % 4], x, y, 4, 3.4); } } // le désert fleurit
    g.restore();
  }
  // la piste, tassée par les pas, et ses cailloux
  for (const c of chemins) {
    const p = c.filter(([x, y]) => dansDesert(x, y) < 0.97); if (p.length < 3) continue;
    g.globalAlpha = 0.38; trait(C.creux, 50, ...p); g.globalAlpha = 0.5; trait(C.clair, 34, ...p); g.globalAlpha = 1;
    p.forEach(([x, y], i) => { if (i % 2) return; const [a, b] = p[Math.min(i + 1, p.length - 1)], [q, w] = p[Math.max(i - 1, 0)], n = Math.hypot(a - q, b - w) || 1; for (const k of [-31, 31]) m ? (rond(C.creux, x - (b - w) / n * k, y + (a - q) / n * k, 6, 4), rond(C.clair, x - (b - w) / n * k - 1, y + (a - q) / n * k - 2, 4, 2)) : rect("#b98548", x - (b - w) / n * k - 5, y + (a - q) / n * k - 5, 10, 8); });
  }
}

// ---------- ce qui s'y dresse ----------
const FEU = { x: 2385, y: 1325 }, OASIS = { x: 2385, y: 1175, rx: 78, ry: 32 };
export function objetsDesert({ g, rect, poly, rond, trait, lum, poser, ombre }, m) {
  const C = SAISONS[m];
  const cactus = (x, y, s = 1) => poser(y, () => {
    const c = ["#4f9a3c", "#1d3f46", "#4d8f86", "#4fb58a"][m], f = ["#3d8030", "#5fffa8", "#3a6f70", "#8fe6bf"][m]; ombre(x + 6, y + 1, 24 * s, 6);
    if (!m) { for (const [a, b, w, h] of [[-10, -84, 20, 84], [-34, -62, 14, 30], [-34, -38, 26, 12], [20, -70, 14, 36], [8, -44, 26, 12]]) { rect(c, x + a * s, y + b * s, w * s, h * s); rect(f, x + (a + w - 5) * s, y + b * s, 5 * s, h * s); } rect("#ff6f61", x - 6 * s, y - 92 * s, 12 * s, 8 * s); return; }
    const bras = (w, q) => { trait(q, w * s, [x, y - 8 * s], [x, y - 82 * s]); trait(q, w * 0.7 * s, [x, y - 34 * s], [x - 25 * s, y - 38 * s], [x - 26 * s, y - 62 * s]); trait(q, w * 0.7 * s, [x, y - 46 * s], [x + 24 * s, y - 50 * s], [x + 25 * s, y - 74 * s]); };
    if (m === 1) { bras(25, f); bras(18, c); lum(x, y - 50, 95, "95,255,168", 0.7); } else { bras(21, c); bras(5, f); }
    if (m === 2) for (const [a, b, r] of [[0, -92, 12], [-26, -70, 9], [25, -82, 9]]) rond("#fff", x + a * s, y + b * s, r * s, 6 * s);
    if (m === 3) for (const [a, b] of [[0, -96], [-26, -72], [25, -84]]) { for (let k = 0; k < 5; k++) rond("#ff8fbd", x + a * s + Math.cos(k * 1.26) * 6, y + b * s + Math.sin(k * 1.26) * 5, 5); rond("#ffd36e", x + a * s, y + b * s, 4); }
  });
  for (const [x, y, s] of [[1768, 1120, 1], [1880, 1068, 0.8], [2275, 1030, 0.9], [2488, 1120, 1.1], [2335, 1478, 1.1], [1752, 1400, 0.75], [2462, 1400, 0.8]]) cactus(x, y, s);
  // SOS, écrit avec des pierres
  const S = [[34, 0], [0, 0], [0, 32], [34, 32], [34, 64], [0, 64]], O = [[0, 0], [34, 0], [34, 64], [0, 64], [0, 0]];
  poser(1100, () => [S, O, S].forEach((l, k) => l.slice(1).forEach(([a, b], n) => {
    const [p, q] = l[n], N = Math.max(Math.abs(a - p), Math.abs(b - q)) / 8;
    for (let e = 0; e <= N; e++) { const x = 1766 + k * 60 + p + ((a - p) * e) / N, y = 1148 + q + ((b - q) * e) / N; m ? (rond("rgba(30,15,25,.3)", x + 2, y + 4, 7, 5), rond(["", "#ffe27a", "#12304e", "#a8456f"][m], x, y, 6, 5)) : rect("#6d4020", x - 5, y - 5, 10, 10); }
  })));

  // l'oasis
  const { x: ox, y: oy, rx, ry } = OASIS;
  poser(oy - 40, () => { if (!m) for (let a = -80; a < 80; a += 20) for (let b = -40; b < 40; b += 20) { if (Math.hypot((a + 10) / rx, (b + 10) / (ry + 8)) < 1.05) rect((a + b) % 40 ? "#4a9fdd" : "#57adea", ox + a, oy + b, 20, 20); } else { rond(["", "#4c8f6c", "#fff", "#6fcaa0"][m], ox, oy, rx + 12, ry + 9); rond(C.eau, ox, oy, rx, ry); rond("rgba(255,255,255,.35)", ox - 18, oy - 9, 28, 6); } lum(ox, oy, 120, ["120,200,255", "90,150,255", "200,240,255", "150,255,235"][m], 0.6); });
  const palmier = (x, y, h, p) => poser(y, () => {
    ombre(x + 10, y, 26, 7);
    if (!m) { for (let k = 0; k < h / 12; k++) rect(k % 2 ? "#8a5a30" : "#9c6a3c", x - 6 + Math.round((p * k * k) / 60) * 4, y - 12 - k * 12, 13, 12); const X = x + p * 5, Y = y - h; for (const [a, b, w] of [[-50, 0, 100], [-38, -14, 76], [-58, 12, 22], [38, 12, 22]]) { rect("#4f9a3c", X + a, Y + b, w, 13); rect("#6bb84e", X + a, Y + b, w, 4); } return; }
    const X = x + p * 8, Y = y - h; g.strokeStyle = ["", "#4a2a4a", "#7c8ea4", "#c79a78"][m]; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - p * 2, y - h * 0.6, X, Y); g.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283 + 0.3, dx = Math.cos(a) * 56, dy = Math.sin(a) * 20; g.fillStyle = [["#2f7a6a", "#ff5fa8"], ["#5f9f9c", "#f4fcff"], ["#58bd94", "#8fe0b8"]][m - 1][k % 2]; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + dx * 0.6, Y + dy - 26, X + dx, Y + dy + 12); g.quadraticCurveTo(X + dx * 0.45, Y + dy - 8, X, Y); g.fill(); }
    if (m === 3) for (const k of [-7, 6]) rond("#ff8fbd", X + k, Y + 5, 6);
  });
  palmier(ox - 74, oy + 12, 112, -3); palmier(ox + 72, oy + 2, 130, 3); palmier(ox + 52, oy + 34, 88, 2);
  // le camp : une tente, un feu, des bidons
  poser(1300, () => {
    const x = 2446, y = 1290, [a, b] = C.tente; ombre(x + 6, y + 2, 62, 12); poly(a, [x - 56, y], [x, y - 70], [x + 56, y]); poly(b, [x - 30, y], [x, y - 70], [x - 8, y]); poly(b, [x + 20, y], [x, y - 70], [x + 38, y]); poly("#2a1c22", [x - 12, y], [x, y - 46], [x + 14, y]); trait("#6d4a30", 3, [x, y - 66], [x, y - 88]); poly(a, [x, y - 88], [x + 20, y - 81], [x, y - 74]); lum(x, y - 15, 90, "255,200,120", 0.7);
  });
  poser(FEU.y, () => { ombre(FEU.x, FEU.y, 24, 8); trait("#5a3826", 7, [FEU.x - 17, FEU.y + 3], [FEU.x + 15, FEU.y - 6]); trait("#6d4630", 7, [FEU.x + 17, FEU.y + 3], [FEU.x - 15, FEU.y - 6]); for (let k = 0; k < 8; k++) rond("#8a7f78", FEU.x + Math.cos(k * 0.785) * 24, FEU.y + 2 + Math.sin(k * 0.785) * 9, 5, 4); lum(FEU.x, FEU.y - 8, 190, "255,160,70"); });
  poser(1342, () => { for (const [x, c] of [[2318, "#c9443c"], [2338, "#3f7fd0"]]) { ombre(x, 1341, 11, 4); rect(c, x - 9, 1317, 18, 23); rect("rgba(255,255,255,.3)", x - 9, 1317, 18, 4); rect("#222", x - 4, 1312, 8, 5); } });
  // un crâne blanchi, et le sable qui monte contre l'observatoire
  poser(1395, () => { const x = 2030, y = 1378; rond("#fbf5e6", x, y, 14, 10); rect("#fbf5e6", x - 7, y + 5, 14, 9); rond("#4a3a34", x - 5, y, 3.5); rond("#4a3a34", x + 5, y, 3.5); trait("#fbf5e6", 4, [x - 12, y - 5], [x - 25, y - 12], [x - 25, y - 21]); trait("#fbf5e6", 4, [x + 12, y - 5], [x + 25, y - 12], [x + 25, y - 21]); });
  poser(1241, () => { for (const [x, w, h] of [[1948, 62, 25], [2218, 82, 40], [2182, 46, 22]]) if (m) { const d = g.createLinearGradient(x - w, 0, x + w, 0); d.addColorStop(0, C.clair); d.addColorStop(1, C.sable); rond(d, x, 1224, w, h, Math.PI, 6.2832); } else for (let k = 0; k * 10 < h; k++) rect(k % 2 ? C.sable : C.clair, x - w + k * 16, 1214 - k * 10, (w - k * 16) * 2, 10); });
}

// ---------- le sable qui avance ----------
// le masque garde le sable du sol et laisse intacts les bâtiments, les cactus et la tente
const copie = (toile) => { const c = document.createElement("canvas"); c.width = ZONE.w / 2; c.height = ZONE.h / 2; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(toile, ZONE.x, ZONE.y, ZONE.w, ZONE.h, 0, 0, c.width, c.height); return g.getImageData(0, 0, c.width, c.height); };
export function relever(toile) {
  const avant = copie(toile);
  return () => {
    const a = avant.data, d = copie(toile), b = d.data, w = d.width;
    for (let i = 0; i < b.length; i += 4) { const p = i / 4, e = dansDesert(ZONE.x + (p % w) * 2, ZONE.y + Math.floor(p / w) * 2), pareil = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 5; b[i + 3] = pareil ? Math.max(0, Math.min(1, (1 - e) * 7)) * 255 : 0; }
    const c = document.createElement("canvas"); c.width = w; c.height = d.height; c.getContext("2d").putImageData(d, 0, 0); return c;
  };
}
const T = 256, textures = [];
function texture(m, couche) { // des rides et des grains qui se répètent sans raccord
  const i = m * 2 + couche; if (textures[i]) return textures[i];
  const c = document.createElement("canvas"), g = c.getContext("2d"), C = SAISONS[m], al = hasard(31 + i); c.width = c.height = T;
  if (couche) for (let k = 0; k < 420; k++) { g.fillStyle = k % 3 ? C.clair : C.creux; g.globalAlpha = al(0.3, 0.9); const x = al(0, T), y = Math.floor(al(0, T)), w = m ? al(3, 15) : 6; g.fillRect(x, y, w, m ? 1.4 : 4); g.fillRect(x - T, y, w, m ? 1.4 : 4); }
  else for (let k = 0; k < 16; k++) for (const [q, o] of [[C.clair, 0], [C.creux, 5]]) { g.strokeStyle = q; g.globalAlpha = o ? 0.5 : 0.85; g.lineWidth = o ? 2 : 3.4; g.beginPath(); for (let x = -8; x <= T + 8; x += m ? 4 : 8) { const y = k * 16 + 4 + o + Math.sin((x / T) * 6.283 * 2 + k * 0.785) * 5 + Math.sin((x / T) * 6.283 * 5 + k * 1.571) * 2; g.lineTo(x, m ? y : Math.round(y / 4) * 4); } g.stroke(); }
  return (textures[i] = c);
}
const tampon = document.createElement("canvas"); tampon.width = ZONE.w / 2; tampon.height = ZONE.h / 2; const s = tampon.getContext("2d");
const loin = (v) => v.x > ZONE.x + ZONE.w || v.x + v.w < ZONE.x || v.y > ZONE.y + ZONE.h || v.y + v.h < ZONE.y;
const mod = (v, n) => ((v % n) + n) % n;

export function sableMouvant(g, t, v, m, masque, calme) {
  if (loin(v) || !masque) return;
  if (calme) t = 5000;
  s.globalCompositeOperation = "source-over"; s.clearRect(0, 0, tampon.width, tampon.height);
  for (const [couche, vx, vy, a] of [[0, 0.011, 0.0055, 0.5], [1, 0.062, 0.006, 0.8]]) { const x0 = mod(t * vx, T) - T, y0 = mod(t * vy + (couche ? 0 : Math.sin(t / 2600) * 3), T) - T; s.globalAlpha = a; for (let x = x0; x < tampon.width; x += T) for (let y = y0; y < tampon.height; y += T) s.drawImage(texture(m, couche), x, y); }
  s.globalAlpha = 1; s.globalCompositeOperation = "destination-in"; s.drawImage(masque, 0, 0);
  g.drawImage(tampon, ZONE.x, ZONE.y, ZONE.w, ZONE.h);
  // le feu de camp
  for (let k = 0; k < 7; k++) { const u = mod(t / 720 + k / 7, 1), r = (1 - u) * 11; g.fillStyle = ["#ff6a2d", "#ffb347", "#fff0a8"][k % 3]; g.globalAlpha = 1 - u; g.beginPath(); g.ellipse(FEU.x + Math.sin(k * 3 + t / 190) * 6 * (1 - u), FEU.y - 5 - u * 36, r * 0.75, r, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  caravane(g, t, m);
}
// trois dromadaires traversent les dunes
function caravane(g, t, m) {
  const u = mod(t / 52000, 2), sens = u < 1 ? 1 : -1, c = ["#b98248", "#d98a5a", "#8d9db0", "#d9a27e"][m], o = ["#8f5f30", "#9a5648", "#687a90", "#b57f64"][m];
  for (let k = 0; k < 3; k++) {
    const p = (u < 1 ? u : 2 - u), x = 2205 + p * 230 - sens * k * 58, y = 1425 + Math.sin(x / 60) * 8, pas = t / 190 + k; g.save(); g.translate(x, y); g.scale(sens, 1);
    g.fillStyle = "rgba(30,15,20,.25)"; g.beginPath(); g.ellipse(0, 2, 26, 6, 0, 0, 7); g.fill(); g.lineCap = "round"; g.strokeStyle = o; g.lineWidth = 4.5; for (const [a, d] of [[-13, 0], [-8, 3.1], [9, 1.6], [14, 4.7]]) { g.beginPath(); g.moveTo(a, -18); g.lineTo(a + Math.sin(pas + d) * 5, 0); g.stroke(); }
    g.fillStyle = c; g.beginPath(); if (m) { g.ellipse(0, -24, 20, 10, 0, 0, 7); g.ellipse(-1, -34, 9, 10, 0, 0, 7); } else { g.rect(-19, -33, 38, 17); g.rect(-9, -43, 17, 11); } g.fill();
    g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.moveTo(16, -26); g.quadraticCurveTo(28, -24, 28, -44); g.stroke(); g.fillRect(25, -50, 15, 8); g.fillStyle = SAISONS[m].tente[0]; g.fillRect(-12, -31, 22, 11); g.restore();
  }
}
// le vent : grains qui filent, tourbillons, et ce que la saison emporte
export function ventDesert(g, t, v, m, calme) {
  if (loin(v) || calme) return;
  const C = SAISONS[m], { x: X, y: Y, rx, ry } = DESERT; g.save(); g.lineCap = m ? "round" : "butt";
  for (let i = 0; i < 130; i++) {
    const b = ((i * 0.6180339) % 1) * 2 - 1, larg = rx * Math.sqrt(1 - b * b) * 0.97, u = mod(t * (0.00013 + (i % 5) * 0.00003) + i * 0.377, 1), x = X - larg + u * larg * 2, y = Y + b * ry * 0.95 + Math.sin(u * 14 + i) * 9 - (i % 4) * 8;
    g.strokeStyle = `rgba(${C.vent},${Math.sin(u * 3.1416) * 0.75})`; g.lineWidth = m ? 1 + (i % 3) * 0.7 : 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - (m ? 11 + (i % 4) * 9 : 7), y + (m ? 2 : 0)); g.stroke();
  }
  for (let k = 0; k < 2; k++) { // tourbillons de sable
    const x = X + Math.sin(t / (9000 + k * 2300) + k * 3) * rx * 0.72, y = Y + 70 + Math.cos(t / (7000 + k * 1700) + k * 2) * ry * 0.5;
    for (let n = 0; n < 15; n++) { const h = n / 15, w = 6 + h * h * 36, a = t / 130 + n * 0.8; g.strokeStyle = `rgba(${C.vent},${0.62 * (1 - h * 0.75)})`; g.lineWidth = 5 - h * 2; g.beginPath(); g.ellipse(x + Math.sin(t / 420 + h * 4) * 12 * h, y - h * 118, w, w * 0.26, 0, a, a + 4.2); g.stroke(); }
  }
  for (let i = 0; i < (m === 2 ? 46 : 9); i++) {
    const u = mod(t * (m === 2 ? 0.00011 : 0.00007) + i * 0.618, 1), b = ((i * 0.37) % 1) * 1.5 - 0.75, l = rx * Math.sqrt(1 - b * b) * 0.9, x = X - l + u * l * 2, y = Y + b * ry;
    g.globalAlpha = Math.min(1, Math.sin(u * 3.1416) * 2.5);
    if (m === 1 && i < 5) { const r = 13, z = y - Math.abs(Math.sin(t / 260 + i)) * 20; g.strokeStyle = "#d99a5c"; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x, z - r, r, r * 0.45, t / 170 + k * 0.63, 0, 7); g.stroke(); } } // automne : buissons qui roulent
    else if (m === 2) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y - 60 + mod(t * 0.03 + i * 31, 120), 2 + (i % 3), 0, 7); g.fill(); } // hiver : il neige sur les dunes
    else if (m === 3) { g.fillStyle = i % 2 ? "#ff8fbd" : "#fff"; g.beginPath(); g.ellipse(x, y - 30 + Math.sin(t / 400 + i) * 22, 6, 3, t / 300 + i, 0, 7); g.fill(); } // printemps : pétales
  }
  g.restore();
}
