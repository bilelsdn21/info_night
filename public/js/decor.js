// Peint tout le décor d'un monde dans une grande image. Il y a quatre mondes, un par époque (voir paysages.js).
import { PAYSAGES } from "/js/paysages.js";
import { dansDesert, murs, solDesert, objetsDesert, relever } from "/js/desert.js";
export const L = 2600, H = 1900;
export const MUSEE = { x: 1300, y: 640 }, STATUE = { x: 1300, y: 960 }, BUREAU = { x: 960, y: 1400 };
export const LAC = { x: 905, y: 1040, rx: 160, ry: 100 };
export const NUAGE = { x: 690, y: 1690 };
export const HORLOGE = { x: 1300, y: 318, r: 30 };

const EPOQUES = {
  proche: { mur: "#d3a274", ombre: "#a87a50", toit: "#1f4a86", trait: "#e6fbff", lum: "170,235,255", sol: "70,130,150", style: "solaire" },
  passe: { mur: "#9a5f45", ombre: "#7a4834", toit: "#4b2f28", trait: "#e8b27a", lum: "255,170,80", sol: "170,105,60", style: "brique" },
  futur: { mur: "#d7e9e2", ombre: "#a5c8bd", toit: "#3f8f7a", trait: "#f4fffb", lum: "120,255,205", sol: "60,160,130", style: "vivant" },
  ville: { mur: "#4a5488", ombre: "#323a66", toit: "#1c2142", trait: "#ff5fa8", lum: "255,90,170", sol: "90,60,140", style: "verre" },
};

let graine = 2026;
const alea = (a = 0, b = 1) => { graine = (graine * 16807) % 2147483647; return a + ((graine - 1) / 2147483646) * (b - a); };
export function lisser(pts, n = 12) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    for (let s = 0; s < n; s++) { const t = s / n; out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3))); }
  }
  return [...out, pts.at(-1)];
}

export function peindre(lieux, m) {
  const pays = PAYSAGES[m], moulins = []; graine = 2026;
  const toile = document.createElement("canvas"); toile.width = L; toile.height = H;
  const g = toile.getContext("2d");
  const lumieres = [], fenetres = [], objets = []; // objets : dessinés du fond vers l'avant
  const lum = (x, y, r, c, a = 0.9) => lumieres.push({ x, y, r, c, a });
  const poser = (y, f) => objets.push([y, f]);
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const rond = (c, x, y, rx, ry = rx, a = 0, b = 7) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, a, b); g.fill(); };
  const trait = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const halo = (x, y, r, c, a, e = 0.7) => { g.save(); g.translate(x, y); g.scale(1, e); const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, `rgba(${c},${a})`); d.addColorStop(0.6, `rgba(${c},${a * 0.7})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };

  // ---------- sol ----------
  const chemins = [
    [[1300, H], [1300, 1500], [1300, 1250], [1300, 1060]], [[1300, 860], [1300, 660]],
    [[1200, 960], [1000, 860], [760, 700], [540, 590]], [[1400, 960], [1620, 840], [1850, 690], [2060, 590]],
    [[1300, 1330], [1100, 1330], [800, 1310], [460, 1270]], [[1300, 1330], [1500, 1330], [1800, 1310], [2080, 1270]],
    [[1120, 1330], [960, 1430], [860, 1530], [780, 1620]], [[2080, 1290], [2230, 1500], [2300, 1660]],
    [[1300, 1560], [1470, 1630], [1660, 1705], [1870, 1715]],
  ].map((c) => lisser(c));
  const ombre = (x, y, rx, ry = rx * 0.25) => rond("rgba(0,10,12,.4)", x, y, rx, ry);
  const outils = { g, alea, rect, poly, rond, trait, halo, lum, poser, ombre, lisser, chemins, moulins, L, H, LAC };
  pays.sol(outils); solDesert(outils, m); const masquer = relever(toile);


  // ---------- briques de construction ----------
  function bloc(x, y, w, h, d, P) { // x : centre, y : pied de la façade
    ombre(x + 14, y + 3, w / 2 + 14, 14);
    const f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); f.addColorStop(0, P.mur); f.addColorStop(1, P.ombre);
    rect(f, x - w / 2, y - h, w, h); rect(P.toit, x - w / 2 - 4, y - h - d, w + 8, d + 4); rect("rgba(255,255,255,.12)", x - w / 2 - 4, y - h - d, w + 8, 3);
    const x0 = x - w / 2, x1 = x + w / 2, haut = y - h;
    if (P.style === "brique") {
      for (let b = haut + 9, i = 0; b < y; b += 10, i++) { rect("rgba(60,20,0,.2)", x0, b, w, 2); for (let a = x0 + (i % 2) * 11; a < x1; a += 22) rect("rgba(60,20,0,.2)", a, b - 8, 2, 8); }
      for (let a = x0 - 4; a < x1 + 4; a += 24) rect("rgba(255,200,140,.18)", a, haut - d, Math.min(12, x1 + 4 - a), d + 4);
    } else if (P.style === "verre") {
      for (let a = x0 + 18; a < x1; a += 20) rect("rgba(170,200,255,.16)", a, haut, 2, h); for (let b = haut + 18; b < y; b += 20) rect("rgba(170,200,255,.16)", x0, b, w, 2);
      poly("rgba(200,225,255,.13)", [x0 + w * 0.2, haut], [x0 + w * 0.42, haut], [x0 + w * 0.22, y], [x0, y]); rect(P.trait, x0 - 4, haut - 1, w + 8, 5); lum(x0, haut, 70, P.lum, 0.7); lum(x1, haut, 70, P.lum, 0.7);
    } else if (P.style === "solaire") { // bardage en bois et toit solaire
      for (let a = x0 + 7; a < x1; a += 8) rect("rgba(40,25,30,.16)", a, haut, 2, h);
      for (let a = x0 - 2; a < x1; a += 19) { rect("#2f6fc0", a, haut - d + 4, Math.min(16, x1 + 2 - a), d - 5); rect("rgba(200,235,255,.5)", a, haut - d + 4, Math.min(16, x1 + 2 - a), 2); }
      rect("#aef6ff", x0 - 4, haut + 1, w + 8, 3); for (let a = x0 + 8; a < x1; a += 26) { rond("#4fa58a", a, y, alea(6, 11), 7); rond("#7fd0a8", a + 8, y, 6, 5); } lum(x, haut, w * 0.5, P.lum, 0.45);
    } else if (P.style === "vivant") {
      for (let a = x0; a <= x1; a += 13) { const t = alea(8, 16); rond(["#3fa07c", "#58bd94", "#7fdcb2"][Math.floor(alea(0, 2.99))], a, haut - d + 3, t, t * 0.8); if (alea() < 0.2) rond("#ff9fc6", a, haut - d - 6, 4); if (alea() < 0.45) trait("#58bd94", 3, [a, haut], [a + alea(-4, 4), haut + alea(10, h * 0.45)]); }
    }
  }
  function fenetre(x, y, w, h, c, seuil = 0) { rect("#101c22", x, y, w, h); fenetres.push({ x, y, w, h, c, seuil }); }
  const porte = (x, y, P, w = 34, h = 52) => { rond(P.trait, x, y - h, w / 2 + 4, w / 2 + 4, Math.PI, 0); rect(P.trait, x - w / 2 - 4, y - h, w + 8, h); rond("#0f1a20", x, y - h, w / 2, w / 2, Math.PI, 0); rect("#0f1a20", x - w / 2, y - h, w, h); lum(x, y - 10, 110, P.lum); };

  // ---------- les cinq lieux ----------
  const BATIMENTS = {
    gare(x, y, P, e) {
      rect("#3a4443", -10, y + 46, x + 270, 34); for (let k = -x; k < 255; k += 20) rect("#6b5a45", x + k, y + 42, 8, 42);
      trait("#b8c2c0", 3, [-5, y + 52], [x + 262, y + 52]); trait("#b8c2c0", 3, [-5, y + 74], [x + 262, y + 74]);
      bloc(x, y, 300, 92, 26, P); rond(P.mur, x, y - 92, 96, 78, Math.PI, 0); rond("#12242b", x, y - 92, 78, 62, Math.PI, 0);
      for (let k = -2; k <= 2; k++) trait(P.trait, 3, [x, y - 92], [x + k * 32, y - 92 - Math.sqrt(1 - (k * 32 / 78) ** 2) * 62]);
      for (const k of [-118, -82, 62, 98]) fenetre(x + k, y - 66, 20, 34, P.lum);
      porte(x, y, P, 44, 50);
    },
    theatre(x, y, P, e) {
      bloc(x, y, 270, 110, 34, P); poly(P.mur, [x - 148, y - 110], [x, y - 186], [x + 148, y - 110]); poly(P.ombre, [x - 112, y - 116], [x, y - 172], [x + 112, y - 116]);
      rond(P.trait, x - 17, y - 134, 12, 14); rond(P.trait, x + 17, y - 130, 12, 14); trait("#1c2a2e", 2.5, [x - 23, y - 129], [x - 17, y - 125], [x - 11, y - 129]); trait("#1c2a2e", 2.5, [x + 11, y - 122], [x + 17, y - 126], [x + 23, y - 122]);
      for (const k of [-112, -66, 52, 98]) { rect(P.trait, x + k, y - 106, 15, 104); rect("rgba(0,0,0,.18)", x + k + 10, y - 106, 5, 104); }
      rect("#14181d", x - 46, y - 92, 92, 92); poly("#c23b34", [x - 46, y - 92], [x - 6, y - 92], [x - 34, y]  , [x - 46, y]); poly("#a42f2a", [x + 46, y - 92], [x + 6, y - 92], [x + 34, y], [x + 46, y]);
      rect("#d8d2c0", x - 70, y, 140, 8); rect("#b9b4a4", x - 84, y + 8, 168, 8); lum(x, y - 30, 150, P.lum);
      for (let k = -5; k <= 5; k++) lum(x + k * 26, y - 112, 26, P.lum, 0.7);
    },
    observatoire(x, y, P, e) {
      bloc(x - 70, y, 130, 72, 24, P); fenetre(x - 118, y - 50, 22, 26, P.lum); fenetre(x - 86, y - 50, 22, 26, P.lum); porte(x - 34, y, P, 26, 40);
      bloc(x + 60, y, 118, 138, 0, P); rond(P.toit, x + 60, y - 136, 72, 70, Math.PI, 0); poly("#0f1a20", [x + 46, y - 138], [x + 74, y - 138], [x + 84, y - 198], [x + 62, y - 205]);
      trait(P.trait, 9, [x + 62, y - 150], [x + 108, y - 226]); trait("#1c2a2e", 4, [x + 103, y - 218], [x + 112, y - 232]);
      for (const k of [28, 78]) for (const j of [104, 62]) fenetre(x + k, y - j, 16, 22, P.lum);
      trait(P.trait, 3, [x - 110, y - 94], [x - 110, y - 160]); rond("#ff6a4d", x - 110, y - 163, 5); lum(x - 110, y - 163, 50, "255,110,80");
    },
    cinema(x, y, P, e) {
      trait("#2a363b", 10, [x - 130, y - 40], [x - 130, y - 190]); trait("#2a363b", 10, [x + 130, y - 40], [x + 130, y - 190]);
      rect(P.toit, x - 172, y - 222, 344, 178); rect("#eef3ea", x - 160, y - 210, 320, 154); ombre(x, y - 34, 180, 16);
      { lum(x, y - 130, 250, e === "passe" ? "255,225,180" : "190,240,255"); fenetres.push({ x: x - 160, y: y - 210, w: 320, h: 154, ecran: e }); }
      bloc(x + 190, y + 20, 62, 58, 14, P); fenetre(x + 172, y - 22, 36, 18, P.lum); lum(x, y + 10, 90, P.lum, 0.6);
      for (let r = 0; r < 2; r++) for (let k = -3; k <= 3; k++) { if (!k) continue; const cx = x + k * 38, cy = y + 22 + r * 30; ombre(cx, cy + 3, 15, 5); g.fillStyle = e === "passe" ? ["#8a3b35", "#36557e", "#9a8f5a"][(k + 3) % 3] : P.ombre; g.beginPath(); g.roundRect(cx - 13, cy - 14, 26, 16, 5); g.fill(); }
    },
    parcelle(x, y, P, e, projet) {
      for (let k = 0; k < 7; k++) { trait("#a98a5c", 5, [x - 180 + k * 22, y + 14], [x - 180 + k * 22, y - 12]); trait("#a98a5c", 5, [x + 48 + k * 22, y + 14], [x + 48 + k * 22, y - 12]); }
      trait("#a98a5c", 4, [x - 182, y], [x - 46, y]); trait("#a98a5c", 4, [x + 46, y], [x + 182, y]);
      if (!projet) return;
      bloc(x, y - 20, 170, 70, 0, P); poly(P.toit, [x - 100, y - 88], [x, y - 150], [x + 100, y - 88]); fenetre(x - 66, y - 70, 26, 26, P.lum); fenetre(x + 40, y - 70, 26, 26, P.lum); porte(x, y - 20, P, 30, 40);
    },
  };
  // ---------- l'Arcade : une borne géante où l'on entre, et quatre petites, une par génération ----------
  const boite = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  BATIMENTS.arcade = (x, y, P, e) => {
    const S = { // corps, flanc, enseigne, lettres, accent, arrondi
      passe: ["#e0483a", "#b0332a", "#ffd83d", "#7a2b12", "#4a9fdd", 0], ville: ["#1a1438", "#0e0a24", "#ff3f9a", "#ffffff", "#5fe3ff", 10],
      proche: ["#eef7fb", "#b9d0de", "#12304e", "#8ff8ee", "#6ff5e4", 34], futur: ["#fdfbf0", "#cfe8d6", "#ff8fbd", "#ffffff", "#58bd94", 74],
    }[e], [corps, flanc, ens, lettres, vif, R] = S, l = { passe: "255,215,90", ville: "255,70,160", proche: "110,245,235", futur: "255,180,215" }[e];
    // piste de danse devant l'entrée
    for (let a = 0; a < 12; a++) for (let b = 0; b < 3; b++) { g.globalAlpha = 0.85; boite([vif, ens, corps, flanc][(a + b * 3) % 4], x - 168 + a * 28, y + 8 + b * 17, 25, 14, e === "passe" ? 0 : 5); } g.globalAlpha = 1;
    bloc(x, y, 350, 84, 20, P); for (const k of [-160, -124, 100, 136]) fenetre(x + k, y - 58, 24, 28, P.lum);
    // la grande borne
    ombre(x + 12, y + 3, 110, 14); boite(flanc, x - 92, y - 246, 196, 246, [R, R, 4, 4]); boite(corps, x - 98, y - 246, 190, 246, [R, R, 4, 4]);
    boite(ens, x - 86, y - 236, 166, 38, e === "passe" ? 0 : [Math.min(R, 30), Math.min(R, 30), 6, 6]); g.fillStyle = lettres; g.font = "600 29px Lexend, sans-serif"; g.textAlign = "center"; g.fillText("ARCADE", x - 3, y - 206);
    boite("#0a0f1e", x - 80, y - 192, 154, 96, e === "passe" ? 0 : 12); fenetres.push({ x: x - 72, y: y - 184, w: 138, h: 80, jeu: e });
    poly(flanc, [x - 98, y - 88], [x + 92, y - 88], [x + 106, y - 60], [x - 112, y - 60]); // pupitre
    trait("#1c2326", 7, [x - 62, y - 74], [x - 70, y - 98]); rond(ens, x - 71, y - 101, 10); ["#ff5a4a", "#ffd83d", "#4fd38a", "#59a8ff"].forEach((c, k) => { rond("rgba(0,0,0,.35)", x + 12 + k * 20, y - 72, 8, 6); rond(c, x + 12 + k * 20, y - 75, 8, 6); });
    porte(x - 3, y, { trait: vif, lum: l }, 40, 34);
    for (const k of [-62, 56]) { boite("#1c2326", x + k - 9, y - 42, 18, 26, 3); boite("#ffd83d", x + k - 2, y - 36, 4, 12, 1); } // fentes à pièces
    lum(x, y - 145, 210, l); lum(x, y - 215, 130, l, 0.8); lum(x, y + 30, 150, l, 0.35);
    if (e === "passe") { const M = ["..#...#..", "...###...", ".#######.", "##.###.##", "#########", "#.#...#.#"]; M.forEach((r, b) => [...r].forEach((c, a) => c === "#" && rect("#63cf58", x - 39 + a * 8, y - 298 + b * 8, 8, 8))); }
    if (e === "ville") { g.lineWidth = 5; for (const [c, d] of [["#ff3f9a", 0], ["#5fe3ff", 5]]) { g.strokeStyle = c; g.beginPath(); g.roundRect(x - 98 + d, y - 246 + d, 190 - d * 2, 246 - d * 2, 10); g.stroke(); } boite("#5fe3ff", x - 46, y - 292, 86, 40, 20); boite("#1a1438", x - 41, y - 287, 76, 30, 15); trait("#5fe3ff", 5, [x - 32, y - 272], [x - 16, y - 272]); trait("#5fe3ff", 5, [x - 24, y - 280], [x - 24, y - 264]); rond("#ff3f9a", x + 12, y - 268, 5); rond("#ffd35f", x + 23, y - 276, 5); lum(x, y - 272, 100, "80,215,255"); }
    if (e === "proche") { boite("#12304e", x - 48, y - 286, 90, 36, 16); boite("#8ff8ee", x - 38, y - 279, 70, 14, 7); g.strokeStyle = "#8ff8ee"; g.lineWidth = 3; for (const k of [124, 142]) { g.beginPath(); g.ellipse(x - 3, y - 150, k, k * 0.3, -0.12, 0.35, 2.8); g.stroke(); } lum(x, y - 270, 100, l); } // casque et anneaux
    if (e === "futur") { trait("#58bd94", 7, [x - 3, y - 244], [x - 8, y - 270]); for (let k = 0; k < 7; k++) rond(k % 2 ? "#ffbfd8" : "#ff8fbd", x - 8 + Math.cos(k * 0.9) * 19, y - 282 + Math.sin(k * 0.9) * 15, 13, 11); rond("#ffd36e", x - 8, y - 282, 11); for (let k = 0; k < 12; k++) rond(["#58bd94", "#7fdcb2"][k % 2], x - 106 + (k % 2) * 8, y - 14 - k * 13, 10, 7); for (let k = 0; k < 10; k++) rond(["#7fdcb2", "#58bd94"][k % 2], x + 96 - (k % 2) * 7, y - 10 - k * 14, 10, 7); }
    // les quatre générations, côte à côte
    [[-150, "#d9d1b8", "#8d8570", "#7ff0b0"], [-112, "#2a1a55", "#ff3f9a", "#ff8fc8"], [110, "#f1f8fb", "#6ff5e4", "#9ffcff"], [148, "#7fdcb2", "#ff8fbd", "#fff1a8"]].forEach(([k, c, d, s], i) => {
      const X = x + k, Y = y + 30, r = [0, 4, 13, [16, 16, 8, 8]][i]; ombre(X, Y + 1, 19, 5); boite(c, X - 15, Y - 58, 30, 58, r); boite(d, X - 15, Y - 25, 30, 7, 2); boite("#0a0f1e", X - 11, Y - 51, 22, 20, i ? 4 : 0); boite(s, X - 8, Y - 48, 16, 14, i ? 3 : 0); boite("#0a0f1e", X - 4, Y - 44, 3, 4, 0); boite("#0a0f1e", X + 3, Y - 44, 3, 4, 0); rond(i === 1 ? "#5fe3ff" : "#ff5a4a", X + 7, Y - 22, 3); trait("#1c2326", 2.5, [X - 6, Y - 21], [X - 8, Y - 29]); lum(X, Y - 38, 46, l, 0.6);
    });
  };
  for (const l of lieux) {
    const e = pays.natif, P = l.id === "observatoire" ? murs(m, EPOQUES[e]) : EPOQUES[e];
    poser(l.y, () => { BATIMENTS[l.id](l.x, l.y - 24, P, e, l.projet); });
    if (l.id === "observatoire") { objetsDesert(outils, m); continue; } // lui, c'est le désert qui l'entoure
    // le mobilier de l'époque, autour
    for (const [dx, dy] of [[-250, 40], [250, 30], [-210, -130], [215, -125], [-120, 110], [135, 112]]) {
      const x = l.x + dx, y = l.y + dy;
      poser(y, () => {
        ombre(x, y, 14, 5);
        if (e === "passe") { trait("#2a2422", 5, [x, y], [x, y - 78], [x + 16, y - 86]); rond("#ffd9a0", x + 19, y - 82, 7, 5); lum(x + 18, y - 60, 120, "255,165,75"); if (dy < 0) { rect("#2d5fa8", x - 46, y - 52, 24, 52); rect("#bcd9ee", x - 42, y - 46, 16, 26); } }   // réverbère, cabine
        else if (e === "proche") { // hologrammes, et panneaux en corolle
          if (dy < 0) {
            rond("#e6f4fa", x, y, 26, 9); rond("#17324f", x, y - 2, 20, 6); const f = g.createLinearGradient(0, y, 0, y - 130); f.addColorStop(0, "rgba(120,245,255,.6)"); f.addColorStop(1, "rgba(120,245,255,.05)"); poly(f, [x - 15, y - 3], [x - 46, y - 125], [x + 46, y - 125], [x + 15, y - 3]);
            g.strokeStyle = "#c9fbff"; g.lineWidth = 2.5; if (dx < 0) { for (const k of [30, 18, 6]) { g.beginPath(); g.ellipse(x, y - 88, k, 30, 0, 0, 7); g.stroke(); } g.beginPath(); g.ellipse(x, y - 88, 48, 11, -0.3, 0, 7); g.stroke(); } // une planète
            else { trait("#c9fbff", 3, [x, y - 52], [x, y - 92]); for (const [a, b, r] of [[0, -102, 18], [-17, -88, 13], [17, -88, 13]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.stroke(); } }                                                                                    // un arbre
            lum(x, y - 70, 140, "110,235,255");
          } else pays.lampe(outils, x, y);
        }
        else if (e === "ville") { // écran publicitaire ou distributeur
          const c = dx < 0 ? "#ff5fa8" : "#5fe3ff", q = dx < 0 ? "255,80,165" : "80,215,255";
          if (dy < 0) { trait("#11142a", 7, [x, y], [x, y - 40]); rect("#11142a", x - 50, y - 108, 100, 70); rect(c, x - 45, y - 103, 90, 60); g.fillStyle = "#fff"; g.beginPath(); if (dx < 0) { g.moveTo(x, y - 52); g.bezierCurveTo(x - 44, y - 78, x - 18, y - 106, x, y - 86); g.bezierCurveTo(x + 18, y - 106, x + 44, y - 78, x, y - 52); } else { g.moveTo(x - 13, y - 92); g.lineTo(x + 18, y - 73); g.lineTo(x - 13, y - 54); } g.fill(); lum(x, y - 70, 150, q); }
          else { rect("#1b2042", x - 17, y - 56, 34, 56); rect(c, x - 13, y - 52, 26, 34); for (let k = 0; k < 6; k++) rect("#fff", x - 10 + (k % 3) * 8, y - 48 + Math.floor(k / 3) * 14, 5, 9); lum(x, y - 34, 95, q); }
        }
        else if (e === "futur") { trait("#e8fff7", 5, [x, y], [x + 3, y - 46]); for (let k = 0; k < 7; k++) rond(["#7ff0cb", "#4fcfa7", "#c9fff0"][k % 3], x + Math.cos(k) * 17, y - 58 + Math.sin(k * 2) * 13, 12); lum(x, y - 50, 115, "110,245,200", 0.8); }             // arbre lumineux
      });
    }
  }

  // ---------- musée, statue, bureau ----------
  const pierre = pays.musee;
  poser(MUSEE.y, () => {
    const { x, y } = MUSEE;
    bloc(x, y - 20, 560, 150, 50, pierre); bloc(x, y - 14, 240, 190, 60, pierre); rond(pierre.dome, x, y - 262, 92, 78, Math.PI, 0); trait("#dfe7df", 5, [x, y - 338], [x, y - 372]);
    rond("#f3ecd6", HORLOGE.x, HORLOGE.y + 46, HORLOGE.r); HORLOGE.yy = HORLOGE.y + 46; lum(HORLOGE.x, HORLOGE.yy, 75, pierre.lum, 0.8);
    let n = 0; for (const c of [-1, 1]) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) fenetre(x + c * (160 + k * 44) - 11, y - 150 + j * 62, 22, 40, pierre.lum, ++n);
    for (let k = 0; k < 6; k++) { const cx = x - 100 + k * 40; rect(k === 2 || k === 3 ? pierre.trait : pierre.trait, cx - 7, y - 120, 14, 106); rect("rgba(0,0,0,.15)", cx + 2, y - 120, 5, 106); }
    porte(x, y - 14, pierre, 30, 70); for (let k = 0; k < 3; k++) rect(["#c4cec6", "#b2bdb5", "#a0aca4"][k], x - 130 - k * 12, y - 14 + k * 7, 260 + k * 24, 8);
  });
  poser(STATUE.y, () => { const { x, y } = STATUE; ombre(x, y, 34, 10); rect("#8e9c95", x - 22, y - 36, 44, 36); rect("#aab6af", x - 26, y - 40, 52, 7); poly("#5f9484", [x - 13, y - 40], [x - 8, y - 88], [x + 8, y - 88], [x + 13, y - 40]); rond("#5f9484", x, y - 98, 9); trait("#5f9484", 6, [x + 6, y - 80], [x + 24, y - 108]); rond("#ffe7a8", x + 26, y - 113, 5); lum(x + 26, y - 110, 150, "255,225,150"); });
  poser(BUREAU.y, () => { const { x, y } = BUREAU; const P = pays.bureau; bloc(x, y - 12, 96, 58, 16, P); fenetre(x - 34, y - 56, 30, 24, "255,215,150"); porte(x + 22, y - 12, P, 20, 34); });
  // les lampes du parc. L'une d'elles éclaire à l'envers (voir monde.js)
  const lampes = [[1180, 1120], [1420, 1120], [1180, 1500], [1430, 1480], [700, 840], [1880, 850], [1060, 800], [1560, 800]];
  for (const [x, y] of lampes) poser(y, () => pays.lampe(outils, x, y));

  // ---------- ce qui pousse ----------
  const libre = (x, y) => dansDesert(x, y) > (x > 2300 ? 1.32 : 1.12) && chemins.every((c) => c.every(([a, b]) => Math.hypot(a - x, b - y) > 62 && Math.hypot(a - x, b - y + 45) > 58)) && lampes.every(([a, b]) => Math.hypot(a - x, b - y) > 85) && lieux.every((l) => Math.hypot(l.x - x, (l.y - 60 - y) * 1.25) > 330) &&
    ((x - LAC.x) / (LAC.rx + 45)) ** 2 + ((y - LAC.y) / (LAC.ry + 45)) ** 2 > 1 && !(Math.abs(x - 1300) < 340 && y > 220 && y < 730) && Math.hypot(x - 1300, y - 960) > 190 && Math.hypot(x - BUREAU.x, y - BUREAU.y) > 110 && Math.hypot(x - NUAGE.x, y - NUAGE.y) > 300 && !(x < 480 && Math.abs(y - 1282) < 45);
  // bande : largeur boisée au bord du monde ; part : densité ailleurs
  outils.semer = (max, bande, part, f) => { for (let i = 0, n = 0; i < 5000 && n < max; i++) { const x = alea(10, L - 10), y = alea(30, H - 10), bord = Math.min(x, L - x, y, H - y); if ((bord < bande || (alea() < part && (bande || bord > 190))) && libre(x, y)) { const s = alea(0.85, 1.4); n++; poser(y, () => f(x, y, s)); } } };
  pays.nature(outils);

  objets.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  return { toile, lumieres, fenetres, chemins, moulins, masque: masquer() };
}
