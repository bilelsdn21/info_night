// Les quatre mondes : même plan, quatre époques. Chaque paysage peint son sol, ses lampes et ce qui y pousse.
// « o » contient les outils de dessin de decor.js.
const choix = (o, t) => t[Math.floor(o.alea(0, t.length - 0.001))];
const PLACE = { x: 1300, y: 960, rx: 150, ry: 108 };
const dans = (e, x, y, m = 0) => ((x - e.x) / (e.rx + m)) ** 2 + ((y - e.y) / (e.ry + m)) ** 2;

// ---------- 2006 : un monde de blocs, en fin d'après-midi ----------
const cubes = {
  natif: "passe", nuit: "150,62,20", force: 0.13, eclat: 0.1, plan: 0.1,
  musee: { mur: "#e6c990", ombre: "#c79f67", toit: "#b5472f", trait: "#fff3d6", lum: "255,200,110", dome: "#d9693c", style: "brique" },
  bureau: { mur: "#7d62b0", ombre: "#5e468c", toit: "#e0b03a", trait: "#fff3d6", lum: "255,200,110", style: "brique" },
  sol({ rect, alea, L, H, LAC, chemins }) {
    const T = 20, pres = new Map(); // distance de chaque case au chemin le plus proche
    for (const [a, b] of chemins.flat()) for (let x = Math.floor(a / T) - 3; x < a / T + 3; x++) for (let y = Math.floor(b / T) - 3; y < b / T + 3; y++) { const k = x * 1000 + y, d = Math.hypot(x * T + 10 - a, y * T + 10 - b); if (d < (pres.get(k) ?? 99)) pres.set(k, d); }
    for (let x = 0; x < L; x += T) for (let y = 0; y < H; y += T) {
      const cx = x + 10, cy = y + 10, k = (Math.floor(x / 40) + Math.floor(y / 40)) % 2, f = ((x + y) / T) % 2;
      const d = pres.get((x / T) * 1000 + y / T) ?? 99;
      let c = k ? "#83bd4f" : "#78b147";
      if (d < 40) c = "#a9804a"; if (d < 29) c = f ? "#e6c98f" : "#dcbc7f";
      if (dans(PLACE, cx, cy) < 1) c = f ? "#f0e2bd" : "#d99b6a";
      const l = dans(LAC, cx, cy, 18); if (l < 1) c = "#ead08f"; if (dans(LAC, cx, cy) < 1) c = k ? "#4a9fdd" : "#57adea";
      rect(c, x, y, T, T);
      if (d > 45 && l > 1.2 && dans(PLACE, cx, cy) > 1.2) {
        if (alea() < 0.1) { rect("#5f9838", x + 4, y + 8, 4, 8); rect("#5f9838", x + 12, y + 4, 4, 12); }
        else if (alea() < 0.045) { const F = ["#fff", "#ffd83d", "#ff6f61", "#c98be0"][Math.floor(alea(0, 3.99))]; rect("#4d8430", x + 8, y + 10, 4, 8); rect(F, x + 4, y + 4, 12, 4); rect(F, x + 8, y, 4, 12); rect("#f2a51e", x + 8, y + 4, 4, 4); }
      }
    }
  },
  lampe(o, x, y) { o.rect("#3a2a22", x - 3, y - 64, 6, 64); o.rect("#3a2a22", x - 9, y - 4, 18, 6); o.rect("#3a2a22", x - 10, y - 86, 20, 5); o.rect("#ffe08a", x - 8, y - 81, 16, 17); o.lum(x, y - 60, 95, "255,200,110", 0.6); },
  nature(o) {
    const { rect, poly, semer, alea } = o;
    semer(330, 190, 0.15, (x, y, s) => {
      const bord = x < 120 || x > o.L - 120 || y < 190;
      if (bord && alea() < 0.2) { // petite maison
        poly("rgba(40,30,10,.28)", [x - 36, y], [x + 36, y], [x + 84, y - 22], [x + 40, y - 30]);
        rect("#f0d9ae", x - 36, y - 46, 72, 46); rect("#d9bd8a", x + 14, y - 46, 22, 46); for (let k = 0; k < 5; k++) rect(k % 2 ? "#c4472f" : "#d8573a", x - 46 + k * 9, y - 54 - k * 9, 92 - k * 18, 9);
        rect("#8a4a2c", x + 16, y - 96, 10, 28); rect("#6d4326", x - 8, y - 28, 16, 28); rect("#8fd0f0", x - 29, y - 34, 14, 14); rect("#8fd0f0", x + 17, y - 34, 14, 14); return;
      }
      const w = Math.round(22 * s) * 2, h = Math.round(20 * s) * 2, [c, d, e] = choix(o, [["#4f9a3c", "#3d8030", "#6bb84e"], ["#5aa544", "#458a35", "#7cc65c"], ["#3f8a48", "#31713a", "#5aa860"], ["#e08a32", "#c27024", "#f2a84c"], ["#d9633a", "#b84e2c", "#ee8052"]]);
      poly("rgba(40,30,10,.28)", [x - 8, y], [x + w / 2, y], [x + w + 22, y - 18], [x + w / 2, y - 22]);
      rect("#7a4f2c", x - 5, y - 24, 10, 24); rect(c, x - w / 2, y - 18 - h, w, h); rect(d, x + w / 2 - 10, y - 18 - h, 10, h); rect(d, x - w / 2, y - 24, w, 6); rect(e, x - w / 2, y - 30 - h, w, 13);
      for (let k = 0; k < 5; k++) rect(k % 2 ? e : d, x - w / 2 + alea(2, w - 16), y - 18 - alea(12, h), 6, 6);
    });
  },
};

// ---------- 2016 : la ville, la pluie, les néons ----------
const NEONS = [["#ff5fa8", "255,80,165"], ["#5fe3ff", "80,215,255"], ["#b98bff", "170,120,255"], ["#ffd35f", "255,200,90"]];
const ville = {
  natif: "ville", nuit: "8,6,34", force: 0.62, eclat: 0.36, plan: 0.2,
  musee: { mur: "#56639c", ombre: "#39437a", toit: "#232a56", trait: "#8fe9ff", lum: "110,225,255", dome: "#e0408f", style: "verre" },
  bureau: { mur: "#6a3f8f", ombre: "#4c2b6c", toit: "#ff5fa8", trait: "#ffd35f", lum: "255,200,90", style: "verre" },
  sol({ g, rect, rond, trait, halo, alea, L, H, LAC, chemins }) {
    rect("#3a4058", 0, 0, L, H);
    for (let x = 0; x < L; x += 52) for (let y = 0; y < H; y += 34) rect(["#3d445e", "#363c54", "#414966", "#394059"][Math.floor(alea(0, 3.99))], x + 1, y + 1, 50, 32);
    for (let i = 0; i < 95; i++) { // flaques où se reflètent les enseignes
      const x = alea(0, L), y = alea(0, H), w = alea(20, 62), c = NEONS[i % 4][1]; rond("#2b3150", x, y, w, w * 0.3);
      g.save(); g.beginPath(); g.ellipse(x, y, w, w * 0.32, 0, 0, 7); g.clip(); halo(x + w * 0.3, y, w * 0.8, c, 0.4, 0.5); rond("rgba(225,235,255,.3)", x - w * 0.35, y - w * 0.12, w * 0.3, 2); g.restore();
    }
    for (const [w, c] of [[74, "#8990a8"], [66, "#5a6180"], [54, "#1b1f30"]]) chemins.forEach((p) => trait(c, w, ...p));
    g.setLineDash([22, 24]); chemins.forEach((p) => trait("#e9ecf7", 3.5, ...p)); g.setLineDash([]);
    for (const [x, y] of [[1300, 1180], [1300, 1430], [1300, 790]]) for (let k = -2; k <= 2; k++) rect("#e9ecf7", x - 4 + k * 11, y - 20, 7, 40); // passages piétons
    for (const [x, y] of [[1050, 1330], [1560, 1330]]) for (let k = -2; k <= 2; k++) rect("#e9ecf7", x - 20, y - 3 + k * 10, 40, 6);
    rond("#8990a8", PLACE.x, PLACE.y, 156, 113); rond("#262c46", PLACE.x, PLACE.y, 148, 106);
    for (let k = 0; k < 4; k++) { g.strokeStyle = NEONS[k][0]; g.lineWidth = 4; g.beginPath(); g.ellipse(PLACE.x, PLACE.y, 138 - k * 24, (138 - k * 24) * 0.7, 0, 0, 7); g.stroke(); }
    rond("#8990a8", LAC.x, LAC.y, LAC.rx + 16, LAC.ry + 14); rond("#4b5272", LAC.x, LAC.y + 4, LAC.rx + 8, LAC.ry + 6); rond("#1a2350", LAC.x, LAC.y, LAC.rx, LAC.ry);
    g.save(); g.beginPath(); g.ellipse(LAC.x, LAC.y, LAC.rx, LAC.ry, 0, 0, 7); g.clip(); for (let k = 0; k < 26; k++) rect(`rgba(${NEONS[k % 4][1]},.28)`, LAC.x + alea(-160, 160), LAC.y - 100, alea(4, 16), alea(60, 190)); g.restore();
  },
  lampe(o, x, y) { const [c, l] = NEONS[Math.abs(Math.round(x + y)) % 2]; o.trait("#11142a", 5, [x, y], [x, y - 78]); o.trait(c, 6, [x - 13, y - 76], [x + 13, y - 76]); o.lum(x, y - 60, 135, l, 0.9); },
  nature(o) {
    const { g, rect, rond, trait, alea, poser, semer, lum, ombre, L, H } = o;
    const tour = (x, y, w, h) => poser(y, () => { // immeuble
      const [c, l] = choix(o, NEONS), f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); f.addColorStop(0, choix(o, ["#39426c", "#423a68", "#2f4668"])); f.addColorStop(1, "#1d2240");
      ombre(x, y + 3, w / 2 + 12, 10); rect(f, x - w / 2, y - h, w, h); rect("#141830", x - w / 2 - 3, y - h - 8, w + 6, 10);
      for (let a = x - w / 2 + 9; a < x + w / 2 - 12; a += 17) for (let b = y - h + 12; b < y - 22; b += 19) rect(alea() < 0.55 ? choix(o, ["#ffe2a0", "#ffd07a", "#bfeaff", "#ffb3d6"]) : "#161b35", a, b, 10, 11);
      rect(c, x - w / 2, y - 15, w, 4); lum(x, y - 12, 80, l, 0.6); trait("#141830", 3, [x + w / 4, y - h - 8], [x + w / 4, y - h - 30]); rond("#ff5a4a", x + w / 4, y - h - 31, 3);
      if (alea() < 0.5) { const mot = choix(o, ["WIFI", "LIVE", "24/7", "SUSHI", "CAFÉ", "TAXI"]), e = 17; rect("#0e1126", x - w / 2 - 4, y - h + 14, e + 7, mot.length * e + 8); g.fillStyle = c; g.font = "600 16px Lexend, sans-serif"; g.textAlign = "center"; [...mot].forEach((m, i) => g.fillText(m, x - w / 2 + 8, y - h + 32 + i * e)); lum(x - w / 2 + 8, y - h + 45, 75, l, 0.7); }
    });
    for (let x = 50; x < L; x += 104) tour(x, 165 + alea(-8, 8), alea(84, 100), alea(95, 150));
    for (let y = 300; y < H; y += 132) for (const x of [56, L - 56]) if (!(x < 100 && y > 1225 && y < 1480)) tour(x + alea(-5, 5), y, 104, alea(90, 150));
    for (let x = 50; x < L; x += 108) if (Math.abs(x - 1300) > 80) tour(x, H + 62, alea(88, 104), alea(78, 100));
    semer(120, 0, 0.09, (x, y, s) => {
      if (alea() < 0.3) { // voiture garée
        const c = choix(o, ["#d8dce8", "#c81e5b", "#2f7fd0", "#e0b03a"]); ombre(x, y + 2, 34, 8); rond("#0c0e1c", x - 18, y - 2, 7); rond("#0c0e1c", x + 18, y - 2, 7); g.fillStyle = c; g.beginPath(); g.roundRect(x - 32, y - 20, 64, 17, 7); g.roundRect(x - 19, y - 33, 38, 18, 8); g.fill(); rect("#10152c", x - 14, y - 29, 13, 10); rect("#10152c", x + 2, y - 29, 13, 10); rect("#fff3c0", x + 28, y - 16, 4, 5); lum(x + 42, y - 10, 46, "255,235,180", 0.6); return;
      }
      ombre(x, y, 20, 6); rect("#767e9c", x - 15, y - 14, 30, 14); rect("#3b2f2c", x - 2, y - 34, 5, 20); // arbre en bac, guirlande comprise
      rond("#2b6b62", x, y - 50 * s, 23 * s); rond("#38877a", x - 6, y - 56 * s, 15 * s); for (let k = 0; k < 9; k++) rond(NEONS[k % 4][0], x + Math.cos(k * 2.4) * 17 * s, y - 50 * s + Math.sin(k * 2.4) * 16 * s, 2.2); lum(x, y - 50, 55, "255,200,170", 0.5);
    });
  },
};

// ---------- 2031 : la ville a éteint ses lampes, le ciel est revenu ----------
const solaire = {
  natif: "proche", nuit: "9,12,48", force: 0.55, eclat: 0.3, plan: 0.1,
  musee: { mur: "#e3edf2", ombre: "#a9bfce", toit: "#1f4a86", trait: "#ffffff", lum: "255,215,145", dome: "#3f9fc4", style: "solaire" },
  bureau: { mur: "#8a78c9", ombre: "#6656a3", toit: "#1f4a86", trait: "#d7f6ff", lum: "170,235,255", style: "solaire" },
  sol({ g, rect, halo, trait, rond, alea, L, H, LAC, chemins }) {
    rect("#2a5563", 0, 0, L, H);
    for (let i = 0; i < 70; i++) halo(alea(0, L), alea(0, H), alea(120, 360), ["70,140,120", "60,80,150", "40,110,130"][i % 3], 0.35);
    // les anciens parkings : des pavés hexagonaux où la prairie repousse
    for (let n = 0; n < 34; n++) { const X = alea(100, L - 100), Y = alea(150, H - 100); for (let k = 0; k < 26; k++) { const q = (k % 6) - 3, l = Math.floor(k / 6) - 2, x = X + q * 33 + (l % 2) * 16, y = Y + l * 20; if (alea() < 0.3) continue; g.fillStyle = k % 3 ? "#46707c" : "#527f88"; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(x + Math.cos(a * 1.047 + 0.52) * 17, y + Math.sin(a * 1.047 + 0.52) * 11.5); g.fill(); } }
    for (let i = 0; i < 9000; i++) { const x = alea(0, L), y = alea(0, H); g.globalAlpha = alea(0.3, 0.75); if (i % 9) trait(["#4f9483", "#3b7a78", "#6fb593"][i % 3], 1.5, [x, y], [x + alea(-3, 3), y - alea(4, 10)]); else rond(["#bfe9ff", "#d9c6ff", "#fff2b8"][i % 3], x, y, alea(1.3, 2.6)); }
    g.globalAlpha = 1;
    for (const [w, c] of [[66, "#7fe9e0"], [60, "#16263f"], [52, "#1c3150"]]) chemins.forEach((p) => trait(c, w, ...p));
    // des galets qui se chargent le jour et brillent la nuit, en tourbillons
    chemins.forEach((c) => c.forEach(([x, y], i) => { for (let k = 0; k < 9; k++) { const a = i * 0.55 + k * 0.7, d = 5 + k * 2.3; rond(["#6ff5e4", "#a9ff9e", "#59c8ff", "#e9fffb"][(i + k) % 4], x + Math.cos(a) * d, y + Math.sin(a) * d, 1.2 + (k % 3) * 0.7); } }));
    rond("#7fe9e0", PLACE.x, PLACE.y, 156, 113); rond("#16263f", PLACE.x, PLACE.y, 151, 108);
    for (let k = 0; k < 620; k++) { const a = k * 0.16, r = 40 + (k / 620) * 104; rond(["#6ff5e4", "#a9ff9e", "#59c8ff", "#fff"][k % 4], PLACE.x + Math.cos(a * 2.4) * r, PLACE.y + Math.sin(a * 2.4) * r * 0.71, 1 + (k % 4) * 0.55); } // la place est une galaxie
    rond("#122039", LAC.x, LAC.y + 4, LAC.rx + 18, LAC.ry + 15); rond("#c99a6b", LAC.x, LAC.y, LAC.rx + 11, LAC.ry + 9); for (let a = 0; a < 6.28; a += 0.11) trait("#9a7048", 2, [LAC.x + Math.cos(a) * LAC.rx, LAC.y + Math.sin(a) * LAC.ry], [LAC.x + Math.cos(a) * (LAC.rx + 10), LAC.y + Math.sin(a) * (LAC.ry + 8)]);
    rond("#122a5c", LAC.x, LAC.y, LAC.rx, LAC.ry); g.save(); g.beginPath(); g.ellipse(LAC.x, LAC.y, LAC.rx, LAC.ry, 0, 0, 7); g.clip(); // la Voie lactée s'y reflète
    for (let k = 0; k < 26; k++) halo(LAC.x - 150 + k * 12, LAC.y + 62 - k * 5 + alea(-12, 12), alea(26, 52), ["150,120,255", "90,200,255", "255,170,220"][k % 3], 0.22);
    for (let k = 0; k < 260; k++) { const u = alea(-160, 160), v = k % 3 ? -u * 0.42 + alea(-26, 26) : alea(-100, 100); rond("#fff", LAC.x + u, LAC.y + v, alea(0.5, k % 17 ? 1.5 : 2.8)); } g.restore();
  },
  lampe(o, x, y) { // fleur solaire : elle suit le soleil, puis éclaire vers le bas
    o.ombre(x, y, 12, 4); o.trait("#e6f4fa", 5, [x, y], [x, y - 66]); for (let k = 0; k < 5; k++) { const a = Math.PI + (k * Math.PI) / 4; o.poly(k % 2 ? "#2a62ad" : "#1f4a86", [x, y - 68], [x + Math.cos(a - 0.3) * 27, y - 70 + Math.sin(a - 0.3) * 18], [x + Math.cos(a + 0.3) * 27, y - 70 + Math.sin(a + 0.3) * 18]); } o.rond("#e9fffb", x, y - 67, 8, 5); o.lum(x, y - 60, 120, "150,240,255", 0.8); },
  nature(o) {
    const { g, rect, poly, rond, trait, ombre, alea, semer, lum } = o;
    semer(300, 185, 0.14, (x, y, s) => {
      const q = alea(), bord = x < 125 || x > o.L - 125 || y < 190;
      if (bord && q < 0.3) { // ferme verticale
        const h = alea(95, 135), w = 64; ombre(x, y + 2, w / 2 + 10, 9); rect("#c99a6b", x - w / 2, y - h, w, h); for (let b = y - h + 8; b < y - 16; b += 24) { rect("#17324f", x - w / 2 + 5, b, w - 10, 15); rect("#f3a6ff", x - w / 2 + 5, b, w - 10, 2); for (let a = 0; a < 5; a++) rond(["#63cf98", "#8fe8a0", "#3fa07c"][a % 3], x - w / 2 + 12 + a * 10, b + 13, 6, 5); }
        poly("#1f4a86", [x - w / 2 - 6, y - h], [x - w / 2 + 8, y - h - 18], [x + w / 2 + 8, y - h - 18], [x + w / 2 + 4, y - h]); lum(x, y - h / 2, 90, "225,150,255", 0.6); return;
      }
      if (q > 0.94) { // navette en charge
        ombre(x, y + 2, 30, 7); g.fillStyle = "#f1f8fb"; g.beginPath(); g.roundRect(x - 29, y - 36, 58, 35, 15); g.fill(); g.fillStyle = "#17324f"; g.beginPath(); g.roundRect(x - 22, y - 31, 44, 15, 8); g.fill(); rect("#6ff5e4", x - 22, y - 10, 44, 3); trait("#e6f4fa", 4, [x + 40, y], [x + 40, y - 30]); rond("#a9ff9e", x + 40, y - 32, 4); lum(x, y - 10, 65, "110,245,230", 0.7); return;
      }
      ombre(x + 6, y, 24 * s, 7 * s); rect("#5d4636", x - 3 * s, y - 24 * s, 6 * s, 26 * s);
      const [a, b, c] = choix(o, [["#1f6a66", "#2c8378", "#48a48f"], ["#2a5a7c", "#37749a", "#5a9dbd"], ["#2d7358", "#3f9170", "#68b98f"]]);
      if (q < 0.5) for (let k = 0; k < 3; k++) poly([a, b, c][k], [x - (26 - k * 6) * s, y - (14 + k * 16) * s], [x, y - (54 + k * 16) * s], [x + (26 - k * 6) * s, y - (14 + k * 16) * s]);
      else [[a, 0, -38, 26], [b, -10, -46, 18], [b, 11, -48, 16], [c, -2, -56, 12]].forEach(([k, dx, dy, r]) => rond(k, x + dx * s, y + dy * s, r * s));
      for (let k = 0; k < 6; k++) rond("#c9fff4", x + Math.cos(k * 2.4) * 14 * s, y - 40 * s + Math.sin(k * 2.4) * 15 * s, 1.6); // sève lumineuse
    });
  },
};

// ---------- 2046 : la ville est devenue un jardin, à l'aube ----------
const jardin = {
  natif: "futur", nuit: "150,70,140", force: 0.1, eclat: 0.12, plan: 0.05,
  musee: { mur: "#fbfdf6", ombre: "#d3e9de", toit: "#5cb592", trait: "#ffffff", lum: "255,215,140", dome: "#86dcb8", style: "vivant" },
  bureau: { mur: "#e7d3f5", ombre: "#c7a9e0", toit: "#9a6fc4", trait: "#ffffff", lum: "230,190,255", style: "vivant" },
  sol({ g, rect, halo, trait, rond, alea, lisser, L, H, LAC, chemins }) {
    rect("#8fd0b4", 0, 0, L, H);
    for (let i = 0; i < 80; i++) halo(alea(0, L), alea(0, H), alea(120, 330), ["245,190,215", "190,245,215", "90,175,165", "255,232,180"][i % 4], 0.42);
    for (let i = 0; i < 34; i++) { let x = alea(0, L), y = alea(0, H), a = alea(0, 6.3); const p = [[x, y]]; for (let k = 0; k < 6; k++) { a += alea(-0.8, 0.8); p.push([(x += Math.cos(a) * 80), (y += Math.sin(a) * 56)]); } g.globalAlpha = 0.5; trait("#e9fff5", 3, ...lisser(p, 8)); } // racines lumineuses
    for (let i = 0; i < 7000; i++) { const x = alea(0, L), y = alea(0, H); g.globalAlpha = alea(0.3, 0.8); if (i % 3) trait(["#5fae92", "#b9f0d6"][i % 2], 1.6, [x, y], [x + alea(-3, 3), y - alea(4, 10)]); else rond(["#ff9fc6", "#fff", "#c99bf0", "#ffd36e"][i % 4], x, y, alea(1.8, 4)); }
    g.globalAlpha = 1;
    for (const [w, c] of [[64, "#62b397"], [52, "#fdfbf0"], [34, "#e9f5e6"]]) chemins.forEach((p) => trait(c, w, ...p));
    g.setLineDash([2, 18]); chemins.forEach((p) => trait("#4fd3a6", 6, ...p)); g.setLineDash([]);
    rond("#62b397", PLACE.x, PLACE.y, 158, 115); rond("#fdfbf0", PLACE.x, PLACE.y, 150, 108); // une place en forme de fleur
    for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.save(); g.translate(PLACE.x + Math.cos(a) * 88, PLACE.y + Math.sin(a) * 62); g.scale(1, 0.7); g.rotate(a); rond(k % 2 ? "#ffbfd8" : "#b9f0d6", 0, 0, 42, 17); g.restore(); }
    rond("#ffe19a", PLACE.x, PLACE.y, 42, 30);
    rond("#62b397", LAC.x, LAC.y + 3, LAC.rx + 18, LAC.ry + 15); rond("#fdf3d0", LAC.x, LAC.y, LAC.rx + 9, LAC.ry + 8);
    const eau = g.createLinearGradient(0, LAC.y - LAC.ry, 0, LAC.y + LAC.ry); eau.addColorStop(0, "#ffc9d9"); eau.addColorStop(0.5, "#7fd9dd"); eau.addColorStop(1, "#35a9bd"); rond(eau, LAC.x, LAC.y, LAC.rx, LAC.ry);
    for (let k = 0; k < 11; k++) { const a = k * 2.4, x = LAC.x + Math.cos(a) * 122, y = LAC.y + 12 + Math.sin(a) * 70; rond("#3f9f78", x, y, 16, 8, 0.4, 6.2); if (k % 2) { rond("#ff8fbd", x, y - 5, 7, 5); rond("#fff", x, y - 7, 3); } }
  },
  lampe(o, x, y) { o.ombre(x, y, 12, 4); o.trait("#fdfbf0", 7, [x, y], [x + 2, y - 40], [x, y - 64]); o.rond("#ff8fbd", x, y - 66, 23, 18, Math.PI, 0); o.rond("#ffe6f0", x, y - 66, 23, 5); for (const k of [-12, 0, 11]) o.rond("#fff", x + k, y - 73 - (k ? 0 : 5), 3); o.lum(x, y - 60, 100, "255,190,220", 0.7); }, // champignon lampe
  nature(o) {
    const { g, rect, rond, trait, ombre, alea, semer, lum, moulins } = o;
    semer(250, 190, 0.14, (x, y, s) => {
      const q = alea();
      if (q < 0.08) { ombre(x, y, 16, 5); trait("#fff", 7, [x, y], [x, y - 120]); moulins.push({ x, y: y - 120 }); return; }              // éolienne
      if (q < 0.2) { // serre
        ombre(x, y + 2, 46, 10); rond("rgba(225,255,245,.75)", x, y, 42, 46, Math.PI, 0); for (let k = 0; k < 6; k++) rond(["#3f9f78", "#63cf98", "#ff9fc6"][k % 3], x - 28 + k * 11, y - 9 - (k % 3) * 5, 8);
        g.strokeStyle = "#fff"; g.lineWidth = 3; for (const w of [42, 20]) { g.beginPath(); g.ellipse(x, y, w, 46, 0, Math.PI, 0); g.stroke(); } trait("#fff", 3, [x - 42, y], [x + 42, y]); lum(x, y - 15, 70, "190,255,225", 0.5); return;
      }
      const [a, b, c] = choix(o, [["#ef86b4", "#f9a9ca", "#ffd0e2"], ["#3fa886", "#5cc7a1", "#9be8c8"], ["#a67fd6", "#bf9de8", "#dfc8f8"], ["#3fa886", "#63cf98", "#c5f7da"]]), S = s * 1.25;
      ombre(x + 5, y, 26 * S, 7 * S); trait("#fbf3e4", 7 * S, [x, y], [x - 4 * S, y - 22 * S], [x + 2 * S, y - 46 * S]); trait("#fbf3e4", 4 * S, [x - 2 * S, y - 26 * S], [x + 14 * S, y - 46 * S]);
      [[a, 0, -54, 27], [a, 20, -48, 17], [a, -20, -47, 17], [b, -8, -62, 19], [b, 13, -60, 15], [c, -3, -69, 11]].forEach(([k, dx, dy, r]) => rond(k, x + dx * S, y + dy * S, r * S));
    });
  },
};
export const PAYSAGES = [cubes, ville, solaire, jardin];
