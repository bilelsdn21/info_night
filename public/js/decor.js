// Peint une seule fois tout le décor du monde dans une grande image.
// Chaque lieu a trois visages : vide (2026, en chantier), passé (2006) ou futur (2046).
export const L = 2600, H = 1900;
export const MUSEE = { x: 1300, y: 640 }, STATUE = { x: 1300, y: 960 }, BUREAU = { x: 960, y: 1400 };
export const LAC = { x: 905, y: 1040, rx: 160, ry: 100 };
export const HORLOGE = { x: 1300, y: 318, r: 30 };

const EPOQUES = {
  vide:  { mur: "#46545c", ombre: "#35424a", toit: "#2b363d", trait: "#8fb3c4", lum: "170,210,230", sol: "90,110,120" },
  passe: { mur: "#9a5f45", ombre: "#7a4834", toit: "#4b2f28", trait: "#e8b27a", lum: "255,170,80", sol: "170,105,60" },
  futur: { mur: "#d7e9e2", ombre: "#a5c8bd", toit: "#3f8f7a", trait: "#f4fffb", lum: "120,255,205", sol: "60,160,130" },
};
export const etat = (lieu) => (lieu.projet ? lieu.projet.epoque : "vide");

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

export function peindre(lieux) {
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
  rect("#1d3a33", 0, 0, L, H);
  for (let i = 0; i < 60; i++) halo(alea(0, L), alea(0, H), alea(120, 380), alea() < 0.5 ? "70,120,90" : "8,28,30", 0.2);
  for (let i = 0; i < 13000; i++) { const x = alea(0, L), y = alea(0, H); g.globalAlpha = alea(0.2, 0.6); trait(["#3d6d54", "#2b5545", "#4c7f5c"][i % 3], 1.3, [x, y], [x + alea(-2, 2), y - alea(3, 8)]); }
  g.globalAlpha = 1;

  const chemins = [
    [[1300, H], [1300, 1500], [1300, 1250], [1300, 1060]], [[1300, 860], [1300, 660]],
    [[1200, 960], [1000, 860], [760, 700], [540, 590]], [[1400, 960], [1620, 840], [1850, 690], [2060, 590]],
    [[1300, 1330], [1100, 1330], [800, 1310], [460, 1270]], [[1300, 1330], [1500, 1330], [1800, 1310], [2080, 1270]],
    [[1120, 1330], [960, 1430]], [[2080, 1290], [2230, 1500], [2300, 1660]],
  ].map((c) => lisser(c));
  for (const [w, c] of [[58, "#172b29"], [46, "#5a665f"], [26, "#6d7a71"]]) chemins.forEach((p) => trait(c, w, ...p));
  chemins.flat().forEach(([x, y]) => { for (let k = 0; k < 2; k++) rond(alea() < 0.5 ? "#47524c" : "#87948a", x + alea(-18, 18), y + alea(-18, 18), alea(1, 3)); });
  rond("#5a665f", 1300, 960, 150, 108); rond("#6d7a71", 1300, 960, 128, 90);
  for (let r = 40; r < 130; r += 22) { g.strokeStyle = "#57635c"; g.lineWidth = 2; g.beginPath(); g.ellipse(1300, 960, r, r * 0.7, 0, 0, 7); g.stroke(); }

  // le sol de chaque lieu prend la couleur de son époque
  for (const l of lieux) {
    const e = etat(l), P = EPOQUES[e], y = l.y - 20;
    halo(l.x, y, 340, P.sol, 0.75);
    for (let i = 0; i < 260; i++) {
      const a = alea(0, 6.28), d = Math.sqrt(alea()) * 290, x = l.x + Math.cos(a) * d, yy = y + Math.sin(a) * d * 0.68;
      g.globalAlpha = 0.3 * (1 - d / 330);
      if (e === "passe") rect("#e9a866", Math.round(x / 14) * 14, Math.round(yy / 10) * 10, 13, 9);           // gros pixels de 2006
      else if (e === "futur") { g.strokeStyle = "#b9ffe9"; g.lineWidth = 2; g.beginPath(); g.arc(x, yy, alea(6, 20), 0, alea(2, 6)); g.stroke(); } // racines lumineuses
      else trait("#bfe0ee", 1.5, [x - 14, yy], [x + 14, yy]);                                                  // traits de plan
    }
    g.globalAlpha = 1;
  }

  // ---------- lac ----------
  rond("#142826", LAC.x, LAC.y + 4, LAC.rx + 20, LAC.ry + 16); rond("#8b8a6d", LAC.x, LAC.y, LAC.rx + 9, LAC.ry + 8);
  const eau = g.createLinearGradient(0, LAC.y - LAC.ry, 0, LAC.y + LAC.ry); eau.addColorStop(0, "#1b5a70"); eau.addColorStop(1, "#0e3346");
  rond(eau, LAC.x, LAC.y, LAC.rx, LAC.ry);

  // ---------- briques de construction ----------
  const ombre = (x, y, rx, ry = rx * 0.25) => rond("rgba(0,10,12,.4)", x, y, rx, ry);
  function bloc(x, y, w, h, d, P) { // x : centre, y : pied de la façade
    ombre(x + 14, y + 3, w / 2 + 14, 14);
    const f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); f.addColorStop(0, P.mur); f.addColorStop(1, P.ombre);
    rect(f, x - w / 2, y - h, w, h); rect(P.toit, x - w / 2 - 4, y - h - d, w + 8, d + 4); rect("rgba(255,255,255,.12)", x - w / 2 - 4, y - h - d, w + 8, 3);
  }
  function fenetre(x, y, w, h, c, seuil = 0) { rect("#101c22", x, y, w, h); fenetres.push({ x, y, w, h, c, seuil }); }
  const porte = (x, y, P, w = 34, h = 52) => { rond(P.trait, x, y - h, w / 2 + 4, w / 2 + 4, Math.PI, 0); rect(P.trait, x - w / 2 - 4, y - h, w + 8, h); rond("#0f1a20", x, y - h, w / 2, w / 2, Math.PI, 0); rect("#0f1a20", x - w / 2, y - h, w, h); lum(x, y - 10, 110, P.lum); };
  function echafaudage(x, y, w, h) {
    g.globalAlpha = 0.85;
    for (let k = 0; k <= 4; k++) trait("#d6b15a", 3, [x - w / 2 + (w * k) / 4, y + 4], [x - w / 2 + (w * k) / 4, y - h]);
    for (let k = 1; k <= 3; k++) trait("#d6b15a", 4, [x - w / 2 - 6, y - (h * k) / 3], [x + w / 2 + 6, y - (h * k) / 3]);
    trait("#d6b15a", 2, [x - w / 2, y], [x - w / 4, y - h / 3], [x, y]); g.globalAlpha = 1;
  }

  // ---------- les cinq lieux ----------
  const BATIMENTS = {
    gare(x, y, P, e) {
      rect("#3a4443", x - 260, y + 46, 520, 34); for (let k = -255; k < 255; k += 20) rect("#6b5a45", x + k, y + 42, 8, 42);
      trait("#b8c2c0", 3, [x - 262, y + 52], [x + 262, y + 52]); trait("#b8c2c0", 3, [x - 262, y + 74], [x + 262, y + 74]);
      bloc(x, y, 300, 92, 26, P); rond(P.mur, x, y - 92, 96, 78, Math.PI, 0); rond("#12242b", x, y - 92, 78, 62, Math.PI, 0);
      for (let k = -2; k <= 2; k++) trait(P.trait, 3, [x, y - 92], [x + k * 32, y - 92 - Math.sqrt(1 - (k * 32 / 78) ** 2) * 62]);
      for (const k of [-118, -82, 62, 98]) fenetre(x + k, y - 66, 20, 34, P.lum);
      porte(x, y, P, 44, 50);
      if (e === "vide") return;
      const c = e === "passe" ? "#8f9fb0" : "#eafff8"; // le train
      g.fillStyle = c; g.beginPath(); g.roundRect(x - 250, y + (e === "passe" ? 34 : 24), 190, 36, e === "passe" ? [24, 4, 4, 4] : 18); g.fill();
      for (let k = 0; k < 6; k++) fenetre(x - 212 + k * 24, y + (e === "passe" ? 41 : 32), 15, 11, P.lum);
      if (e === "passe") rect("#2c4f8f", x - 248, y + 58, 186, 5);
    },
    theatre(x, y, P, e) {
      bloc(x, y, 270, 110, 34, P); poly(P.mur, [x - 148, y - 110], [x, y - 186], [x + 148, y - 110]); poly(P.ombre, [x - 112, y - 116], [x, y - 172], [x + 112, y - 116]);
      rond(P.trait, x - 17, y - 134, 12, 14); rond(P.trait, x + 17, y - 130, 12, 14); trait("#1c2a2e", 2.5, [x - 23, y - 129], [x - 17, y - 125], [x - 11, y - 129]); trait("#1c2a2e", 2.5, [x + 11, y - 122], [x + 17, y - 126], [x + 23, y - 122]);
      for (const k of [-112, -66, 52, 98]) { rect(P.trait, x + k, y - 106, 15, 104); rect("rgba(0,0,0,.18)", x + k + 10, y - 106, 5, 104); }
      rect("#14181d", x - 46, y - 92, 92, 92); poly("#c23b34", [x - 46, y - 92], [x - 6, y - 92], [x - 34, y]  , [x - 46, y]); poly("#a42f2a", [x + 46, y - 92], [x + 6, y - 92], [x + 34, y], [x + 46, y]);
      rect("#d8d2c0", x - 70, y, 140, 8); rect("#b9b4a4", x - 84, y + 8, 168, 8); lum(x, y - 30, 150, P.lum);
      if (e !== "vide") for (let k = -5; k <= 5; k++) lum(x + k * 26, y - 112, 26, P.lum, 0.7);
    },
    observatoire(x, y, P, e) {
      bloc(x - 70, y, 130, 72, 24, P); fenetre(x - 118, y - 50, 22, 26, P.lum); fenetre(x - 86, y - 50, 22, 26, P.lum); porte(x - 34, y, P, 26, 40);
      bloc(x + 60, y, 118, 138, 0, P); rond(P.toit, x + 60, y - 136, 72, 70, Math.PI, 0); poly("#0f1a20", [x + 46, y - 138], [x + 74, y - 138], [x + 84, y - 198], [x + 62, y - 205]);
      trait(P.trait, 9, [x + 62, y - 150], [x + 108, y - 226]); trait("#1c2a2e", 4, [x + 103, y - 218], [x + 112, y - 232]);
      for (const k of [28, 78]) for (const j of [104, 62]) fenetre(x + k, y - j, 16, 22, P.lum);
      trait(P.trait, 3, [x - 110, y - 94], [x - 110, y - 160]); rond(e === "vide" ? "#8fa2aa" : "#ff6a4d", x - 110, y - 163, 5); if (e !== "vide") lum(x - 110, y - 163, 50, "255,110,80");
    },
    cinema(x, y, P, e) {
      trait("#2a363b", 10, [x - 130, y - 40], [x - 130, y - 190]); trait("#2a363b", 10, [x + 130, y - 40], [x + 130, y - 190]);
      rect(P.toit, x - 172, y - 222, 344, 178); rect(e === "vide" ? "#55656c" : "#eef3ea", x - 160, y - 210, 320, 154); ombre(x, y - 34, 180, 16);
      if (e !== "vide") { lum(x, y - 130, 250, e === "passe" ? "255,225,180" : "190,240,255"); fenetres.push({ x: x - 160, y: y - 210, w: 320, h: 154, ecran: e }); }
      bloc(x + 190, y + 20, 62, 58, 14, P); fenetre(x + 172, y - 22, 36, 18, P.lum); lum(x, y + 10, 90, P.lum, 0.6);
      for (let r = 0; r < 2; r++) for (let k = -3; k <= 3; k++) { if (!k) continue; const cx = x + k * 38, cy = y + 22 + r * 30; ombre(cx, cy + 3, 15, 5); g.fillStyle = e === "passe" ? ["#8a3b35", "#36557e", "#9a8f5a"][(k + 3) % 3] : P.ombre; g.beginPath(); g.roundRect(cx - 13, cy - 14, 26, 16, 5); g.fill(); }
    },
    parcelle(x, y, P, e) {
      for (let k = 0; k < 7; k++) { trait("#a98a5c", 5, [x - 180 + k * 22, y + 14], [x - 180 + k * 22, y - 12]); trait("#a98a5c", 5, [x + 48 + k * 22, y + 14], [x + 48 + k * 22, y - 12]); }
      trait("#a98a5c", 4, [x - 182, y], [x - 46, y]); trait("#a98a5c", 4, [x + 46, y], [x + 182, y]);
      if (e === "vide") return;
      bloc(x, y - 20, 170, 70, 0, P); poly(P.toit, [x - 100, y - 88], [x, y - 150], [x + 100, y - 88]); fenetre(x - 66, y - 70, 26, 26, P.lum); fenetre(x + 40, y - 70, 26, 26, P.lum); porte(x, y - 20, P, 30, 40);
    },
  };
  for (const l of lieux) {
    const e = etat(l), P = EPOQUES[e];
    poser(l.y, () => { BATIMENTS[l.id](l.x, l.y - 24, P, e); if (e === "vide" && l.id !== "parcelle") echafaudage(l.x, l.y - 24, 250, 120); });
    // le mobilier de l'époque, autour
    for (const [dx, dy] of [[-250, 40], [250, 30], [-210, -130], [215, -125], [-120, 110], [135, 112]]) {
      const x = l.x + dx, y = l.y + dy;
      poser(y, () => {
        ombre(x, y, 14, 5);
        if (e === "passe") { trait("#2a2422", 5, [x, y], [x, y - 78], [x + 16, y - 86]); rond("#ffd9a0", x + 19, y - 82, 7, 5); lum(x + 18, y - 60, 120, "255,165,75"); if (dy < 0) { rect("#2d5fa8", x - 46, y - 52, 24, 52); rect("#bcd9ee", x - 42, y - 46, 16, 26); } }   // réverbère, cabine
        else if (e === "futur") { trait("#e8fff7", 5, [x, y], [x + 3, y - 46]); for (let k = 0; k < 7; k++) rond(["#7ff0cb", "#4fcfa7", "#c9fff0"][k % 3], x + Math.cos(k) * 17, y - 58 + Math.sin(k * 2) * 13, 12); lum(x, y - 50, 115, "110,245,200", 0.8); }             // arbre lumineux
        else { poly("#e07a3a", [x - 10, y], [x, y - 26], [x + 10, y]); rect("#f2efe4", x - 6, y - 13, 12, 5); }                                                                                                                // cône de chantier
      });
    }
  }

  // ---------- musée, statue, bureau ----------
  const pierre = { mur: "#a9b5ad", ombre: "#7f8d86", toit: "#44564f", trait: "#dfe7df", lum: "255,220,150" };
  poser(MUSEE.y, () => {
    const { x, y } = MUSEE;
    bloc(x, y - 20, 560, 150, 50, pierre); bloc(x, y - 14, 240, 190, 60, pierre); rond("#4f8a7a", x, y - 262, 92, 78, Math.PI, 0); trait("#dfe7df", 5, [x, y - 338], [x, y - 372]);
    rond("#f3ecd6", HORLOGE.x, HORLOGE.y + 46, HORLOGE.r); HORLOGE.yy = HORLOGE.y + 46; lum(HORLOGE.x, HORLOGE.yy, 75, pierre.lum, 0.8);
    let n = 0; for (const c of [-1, 1]) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) fenetre(x + c * (160 + k * 44) - 11, y - 150 + j * 62, 22, 40, pierre.lum, ++n);
    for (let k = 0; k < 6; k++) { const cx = x - 100 + k * 40; rect(k === 2 || k === 3 ? pierre.trait : pierre.trait, cx - 7, y - 120, 14, 106); rect("rgba(0,0,0,.15)", cx + 2, y - 120, 5, 106); }
    porte(x, y - 14, pierre, 30, 70); for (let k = 0; k < 3; k++) rect(["#c4cec6", "#b2bdb5", "#a0aca4"][k], x - 130 - k * 12, y - 14 + k * 7, 260 + k * 24, 8);
  });
  poser(STATUE.y, () => { const { x, y } = STATUE; ombre(x, y, 34, 10); rect("#8e9c95", x - 22, y - 36, 44, 36); rect("#aab6af", x - 26, y - 40, 52, 7); poly("#5f9484", [x - 13, y - 40], [x - 8, y - 88], [x + 8, y - 88], [x + 13, y - 40]); rond("#5f9484", x, y - 98, 9); trait("#5f9484", 6, [x + 6, y - 80], [x + 24, y - 108]); rond("#ffe7a8", x + 26, y - 113, 5); lum(x + 26, y - 110, 150, "255,225,150"); });
  poser(BUREAU.y, () => { const { x, y } = BUREAU; const P = { ...EPOQUES.vide, mur: "#5d4b6e", ombre: "#463755", toit: "#c9543f" }; bloc(x, y - 12, 96, 58, 16, P); fenetre(x - 34, y - 56, 30, 24, "255,215,150"); porte(x + 22, y - 12, P, 20, 34); });
  // les lampes du parc. L'une d'elles éclaire à l'envers (voir monde.js)
  for (const [x, y] of [[1180, 1120], [1420, 1120], [1180, 1500], [1430, 1480], [700, 840], [1880, 850], [1060, 800], [1560, 800]]) poser(y, () => { ombre(x, y, 10, 4); trait("#26343a", 5, [x, y], [x, y - 70]); rond("#fff0c4", x, y - 74, 8); lum(x, y - 60, 125, "255,225,160", 0.8); });

  // ---------- arbres ----------
  const libre = (x, y) => chemins.every((c) => c.every(([a, b]) => Math.hypot(a - x, b - y) > 62)) && lieux.every((l) => Math.hypot(l.x - x, (l.y - 60 - y) * 1.25) > 330) &&
    ((x - LAC.x) / (LAC.rx + 45)) ** 2 + ((y - LAC.y) / (LAC.ry + 45)) ** 2 > 1 && !(Math.abs(x - 1300) < 340 && y > 220 && y < 730) && Math.hypot(x - 1300, y - 960) > 190 && Math.hypot(x - BUREAU.x, y - BUREAU.y) > 110;
  function arbre(x, y, s) {
    ombre(x + 6, y, 22 * s, 7 * s); rect("#3b3027", x - 3 * s, y - 22 * s, 6 * s, 24 * s);
    if (alea() < 0.45) for (let k = 0; k < 3; k++) poly(["#153a36", "#1c4a41", "#25594b"][k], [x - (26 - k * 6) * s, y - (14 + k * 16) * s], [x, y - (52 + k * 16) * s], [x + (26 - k * 6) * s, y - (14 + k * 16) * s]);
    else [["#1a443b", 0, -36, 25], ["#245548", -11, -44, 17], ["#2c6250", 10, -46, 16], ["#39755b", -3, -54, 11]].forEach(([c, dx, dy, r]) => rond(c, x + dx * s, y + dy * s, r * s));
  }
  for (let i = 0, n = 0; i < 5000 && n < 430; i++) { const x = alea(10, L - 10), y = alea(30, H - 10), bord = Math.min(x, L - x, y, H - y); if ((bord < 170 || alea() < 0.13) && libre(x, y)) { const s = alea(0.85, 1.4); n++; poser(y, () => arbre(x, y, s)); } }

  objets.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  return { toile, lumieres, fenetres };
}
