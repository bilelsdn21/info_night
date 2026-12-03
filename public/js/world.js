// =============================================================
//  WORLD.JS — the playable castle grounds (home page).
//
//  • The world is painted ONCE into a big offscreen canvas (ground,
//    lake, forest, castle…), then each frame we draw the visible part
//    plus the living things: player, lights, water, fireflies, markers.
//  • Every challenge (chapter) glows at its story location.
//    Recovering relics lights the castle up and brings the dawn.
//
//  Beginners: to move a place, edit LOC (chapters) or PLACES (pages).
// =============================================================
(function () {
  "use strict";
  const M = window.Magic;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const root = document.documentElement;
  const reduce = root.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(pointer: coarse)").matches;

  // ---------------------------------------------------------------
  //  WORLD LAYOUT (world units, 2400 × 1600, north = top)
  // ---------------------------------------------------------------
  const W = 2400, H = 1600;
  const SPAWN = { x: 1200, y: 1490 };
  const LAKE = { x: 470, y: 1275, rx: 360, ry: 210 };
  const DOCK = { x: 592, y: 1030, w: 32, h: 120 };

  // Where each story location's marker stands (in front of its building)
  const LOC = {
    "great-hall": [1025, 535], staircases: [1200, 480], library: [1375, 535],
    "clock-tower": [880, 385], astronomy: [1530, 355], "room-of-requirement": [1490, 640],
    potions: [930, 650], owlery: [520, 430], greenhouses: [700, 895],
    pitch: [2000, 560], forest: [1965, 1215], lake: [608, 1140],
  };

  // Pages of the site that live in the world
  const PLACES = [
    { id: "professor", name: "The Professor's Office", icon: "📋", x: 1660, y: 1490, href: "/professor", text: "For professors: inspect every project, its code and its quality report." },
    { id: "hall", name: "The House Cup", icon: "⏳", x: 1200, y: 870, href: "/hall", text: "House points, owl letters and the Owl Post board." },
    { id: "challenges", name: "The Trophy Fountain", icon: "🏆", x: 1200, y: 1150, href: "/challenges", text: "Every challenge of the night, in one hall of fame." },
    { id: "sorting", name: "The Sorting Hat", icon: "🎩", x: 930, y: 1345, href: "/sorting", text: "Let the old hat choose your house." },
    { id: "drop", name: "The Owl Post Office", icon: "🦉", x: 1470, y: 1345, href: "/drop", text: "Teams send their challenges to the castle here." },
    { id: "spells", name: "The Spellbook", icon: "📖", x: 770, y: 1110, href: "/spells", text: "Search every spell ever written." },
    { id: "portrait", name: "The Talking Portrait", icon: "🖼️", x: 1690, y: 945, href: "/portrait", text: "A grumpy painting who loves a chat." },
    { id: "game", name: "Seeker Training", icon: "✨", x: 2170, y: 835, href: "/game", text: "Catch the golden orb before time runs out." },
    { id: "workshop", name: "The Workshop", icon: "🧰", x: 300, y: 860, href: "/components", text: "The builders' tools: every UI component." },
  ];
  PLACES.forEach((p) => (p.kind = "place"));

  // Paths of the grounds (drawn as dirt roads)
  const PATHS = [
    [[1200, 1610], [1200, 1450], [1200, 1300], [1200, 1160]],
    [[1200, 965], [1200, 870], [1200, 700], [1200, 600]],
    [[1105, 1060], [980, 1085], [840, 1100], [720, 990], [690, 900]],
    [[690, 900], [630, 730], [560, 540], [520, 440]],
    [[840, 1100], [700, 1050], [608, 1035]],
    [[1200, 1330], [1070, 1335], [930, 1345]],
    [[1200, 1330], [1335, 1335], [1470, 1345]],
    [[1295, 1060], [1450, 1010], [1600, 950], [1690, 945]],
    [[1690, 945], [1800, 790], [1900, 640], [2000, 590]],
    [[1470, 1345], [1650, 1300], [1820, 1245], [1965, 1220]],
    [[1900, 640], [2050, 740], [2170, 840]],
    [[630, 730], [470, 790], [300, 865]],
    [[1200, 1470], [1420, 1490], [1660, 1500]],
  ];
  const SECRET = { x: 2290, y: 1470 };   // a hidden door, revealed by casting a spell nearby
  const GHOST_PATH = [[1080, 1210], [1320, 1190], [1380, 990], [1030, 990], [1200, 1400], [880, 1200], [1500, 1220]];

  // ---------------------------------------------------------------
  //  helpers
  // ---------------------------------------------------------------
  function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const R = rng(20261203);
  const rand = (a, b) => a + R() * (b - a);
  function smooth(pts, seg = 14) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (let s = 0; s < seg; s++) {
        const t = s / seg, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  const inLake = (x, y, pad = 0) => ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((y - LAKE.y) / (LAKE.ry + pad)) ** 2 < 1;
  const onDock = (x, y) => x > DOCK.x - 4 && x < DOCK.x + DOCK.w + 4 && y > DOCK.y - 10 && y < DOCK.y + DOCK.h + 6;
  function walkable(x, y) {
    if (x < 40 || x > W - 40 || y < 200 || y > H - 40) return false;
    if (inLake(x, y, -22) && !onDock(x, y)) return false;
    return true;
  }

  // things trees must not grow on
  const KEEP = [];
  PATHS.forEach((p) => smooth(p, 6).forEach(([x, y]) => KEEP.push([x, y, 48])));
  Object.values(LOC).forEach(([x, y]) => KEEP.push([x, y, 95]));
  PLACES.forEach((p) => KEEP.push([p.x, p.y - 30, 105]));
  const freeSpot = (x, y, r = 0) =>
    !(x > 800 && x < 1630 && y > 130 && y < 760) && !inLake(x, y, 45) && !(((x - 2000) / 300) ** 2 + ((y - 480) / 190) ** 2 < 1) &&
    !(x > 560 && x < 840 && y > 700 && y < 920) && Math.hypot(x - 520, y - 360) > 150 &&
    KEEP.every(([kx, ky, kr]) => Math.hypot(x - kx, y - ky) > kr + r);

  // dynamic things recorded while painting
  const WINDOWS = [];   // {x,y,w,h,t}
  const LANTERNS = [];  // {x,y,r,c}
  const CLOCK = { x: 880, y: 175, r: 17 };
  const HOURGLASS = [];

  // ---------------------------------------------------------------
  //  PAINT THE WORLD (once)
  // ---------------------------------------------------------------
  const big = !touch && innerWidth > 900 && (devicePixelRatio || 1) > 1;
  const SCALE = big ? 1.5 : 1;
  const world = document.createElement("canvas");
  world.width = W * SCALE; world.height = H * SCALE;
  const g = world.getContext("2d");
  g.scale(SCALE, SCALE);

  function paintGround() {
    g.fillStyle = "#16301f"; g.fillRect(0, 0, W, H);
    // meadows and dark patches
    for (let i = 0; i < 40; i++) {
      const x = rand(0, W), y = rand(150, H), r = rand(120, 420);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, R() < 0.55 ? "rgba(60,110,60,.20)" : "rgba(5,20,12,.28)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // grass strokes
    const greens = ["#2c5a33", "#356b3a", "#1f4428", "#3f7a45", "#264f2f"];
    g.lineWidth = 1.4;
    for (let i = 0; i < 11000; i++) {
      const x = rand(0, W), y = rand(150, H), l = rand(3, 8);
      g.strokeStyle = greens[i % 5]; g.globalAlpha = rand(0.25, 0.7);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(-2, 2), y - l); g.stroke();
    }
    g.globalAlpha = 1;
    // flowers
    const flowers = ["#e8d8ff", "#ffe8a3", "#ffd0dc", "#bfe3ff"];
    for (let i = 0; i < 700; i++) {
      const x = rand(0, W), y = rand(200, H);
      if (!freeSpot(x, y)) continue;
      g.fillStyle = flowers[i % 4]; g.globalAlpha = 0.55;
      g.beginPath(); g.arc(x, y, rand(1, 2.2), 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }

  function paintMountains() {
    const sky = g.createLinearGradient(0, 0, 0, 230);
    sky.addColorStop(0, "#0a1030"); sky.addColorStop(1, "#16301f");
    g.fillStyle = sky; g.fillRect(0, 0, W, 230);
    const ranges = [["#1b2342", 40, 150], ["#151c34", 90, 120], ["#11182b", 140, 90]];
    ranges.forEach(([c, base, amp], k) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 240);
      for (let x = 0; x <= W; x += 60) g.lineTo(x, base + 90 - Math.abs(Math.sin(x * 0.004 + k * 2)) * amp - rand(0, 30));
      g.lineTo(W, 240); g.closePath(); g.fill();
    });
    // snow caps highlights
    g.strokeStyle = "rgba(200,210,255,.08)"; g.lineWidth = 2;
    for (let x = 30; x < W; x += 140) { const y = rand(40, 110); g.beginPath(); g.moveTo(x - 20, y + 18); g.lineTo(x, y); g.lineTo(x + 22, y + 20); g.stroke(); }
    // stars above the mountains (the world is seen from high up at night)
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${rand(0.2, 0.8)})`; g.fillRect(rand(0, W), rand(0, 90), rand(1, 2), rand(1, 2)); }
  }

  function paintPaths() {
    PATHS.forEach((p) => {
      const pts = smooth(p);
      const line = (w, c, a = 1) => {
        g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round";
        g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      };
      line(44, "#2a2317"); line(34, "#56462f"); line(18, "#6e5a3d", 0.6);
      g.globalAlpha = 1;
      pts.forEach(([x, y], i) => { if (i % 2) return; g.fillStyle = R() < 0.5 ? "#3b3122" : "#857052"; g.beginPath(); g.arc(x + rand(-12, 12), y + rand(-12, 12), rand(1, 2.4), 0, 7); g.fill(); });
    });
    // ring path around the fountain
    g.strokeStyle = "#56462f"; g.lineWidth = 34; g.beginPath(); g.arc(1200, 1060, 96, 0, 7); g.stroke();
    g.strokeStyle = "#6e5a3d"; g.globalAlpha = 0.5; g.lineWidth = 16; g.stroke(); g.globalAlpha = 1;
  }

  function paintLake() {
    const shore = (pad, color) => {
      g.fillStyle = color; g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
        const wob = Math.sin(a * 5) * 10 + Math.sin(a * 11 + 1) * 5;
        const x = LAKE.x + Math.cos(a) * (LAKE.rx + pad + wob), y = LAKE.y + Math.sin(a) * (LAKE.ry + pad + wob * 0.6);
        a ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
    };
    shore(34, "#2f3b2a"); shore(18, "#5c5540");
    const wg = g.createRadialGradient(LAKE.x - 60, LAKE.y - 40, 20, LAKE.x, LAKE.y, LAKE.rx);
    wg.addColorStop(0, "#1a3f66"); wg.addColorStop(0.6, "#0f2a48"); wg.addColorStop(1, "#0a1c33");
    shore(0, wg);
    // reeds
    g.strokeStyle = "#1f3a24"; g.lineWidth = 1.5;
    for (let i = 0; i < 160; i++) {
      const a = rand(0, Math.PI * 2), x = LAKE.x + Math.cos(a) * (LAKE.rx + rand(-6, 12)), y = LAKE.y + Math.sin(a) * (LAKE.ry + rand(-6, 10));
      if (onDock(x, y)) continue;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(-3, 3), y - rand(6, 14)); g.stroke();
    }
    // the dock
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(DOCK.x + 5, DOCK.y + 6, DOCK.w, DOCK.h);
    g.fillStyle = "#6b4f32"; g.fillRect(DOCK.x, DOCK.y, DOCK.w, DOCK.h);
    g.strokeStyle = "#3e2c1a"; g.lineWidth = 1;
    for (let y = DOCK.y + 8; y < DOCK.y + DOCK.h; y += 8) { g.beginPath(); g.moveTo(DOCK.x, y); g.lineTo(DOCK.x + DOCK.w, y); g.stroke(); }
    LANTERNS.push({ x: DOCK.x + DOCK.w / 2, y: DOCK.y + DOCK.h - 4, r: 70, c: "255,200,120" });
  }

  function shadow(x, y, rx, ry, a = 0.35) { g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }

  function pine(x, y, s) {
    shadow(x + 6 * s, y + 2, 16 * s, 6 * s, 0.4);
    g.fillStyle = "#2b1d12"; g.fillRect(x - 2 * s, y - 8 * s, 4 * s, 10 * s);
    const tones = ["#0d2416", "#123020", "#18402a"];
    for (let k = 0; k < 3; k++) {
      const w = (22 - k * 5) * s, top = y - (18 + k * 13) * s - 14 * s, bot = y - (6 + k * 12) * s;
      g.fillStyle = tones[k]; g.beginPath(); g.moveTo(x - w, bot); g.lineTo(x, top); g.lineTo(x + w, bot); g.closePath(); g.fill();
      g.fillStyle = "rgba(140,200,160,.06)"; g.beginPath(); g.moveTo(x - w, bot); g.lineTo(x, top); g.lineTo(x - w * 0.2, bot); g.fill();
    }
  }
  function oak(x, y, s) {
    shadow(x + 8 * s, y + 3, 22 * s, 8 * s, 0.4);
    g.fillStyle = "#3a2716"; g.fillRect(x - 3 * s, y - 16 * s, 6 * s, 18 * s);
    [["#14301e", 0, -30, 22], ["#1c3f27", -9, -36, 15], ["#21492d", 8, -38, 14], ["#2b5a37", -3, -44, 10]].forEach(([c, dx, dy, r]) => {
      g.fillStyle = c; g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill();
    });
  }

  // box: a building seen from above-front. Footprint (x,y,w,d), height h.
  function box(x, y, w, d, h, o = {}) {
    const top = y - h;
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.moveTo(x + w, y + d); g.lineTo(x + w + h * 0.35, y + d - 6); g.lineTo(x + w + h * 0.35, top + d + 10); g.lineTo(x + w, top + d); g.fill();
    const fg = g.createLinearGradient(x, 0, x + w, 0);
    fg.addColorStop(0, o.f1 || "#4b506e"); fg.addColorStop(1, o.f2 || "#383c58");
    g.fillStyle = fg; g.fillRect(x, top + d, w, h);
    g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1;
    for (let yy = top + d + 10; yy < y + d; yy += 10) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
    g.fillStyle = o.roof || "#2a2d45"; g.fillRect(x, top, w, d);
    g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(x, top, w, 3);
    if (o.crenel) for (let cx = x + 2; cx < x + w - 6; cx += 13) { g.fillStyle = o.f1 || "#4b506e"; g.fillRect(cx, top + d - 8, 8, 8); }
    if (o.windows) {
      const { rows, cols } = o.windows, ww = 9, wh = 16;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const wx = x + (w / (cols + 1)) * (c + 1) - ww / 2, wy = top + d + 14 + r * ((h - 30) / rows);
        if (o.door && Math.abs(wx + ww / 2 - (x + w / 2)) < 14 && r === rows - 1) continue;
        arch(wx, wy, ww, wh, "#11131f");
        WINDOWS.push({ x: wx, y: wy, w: ww, h: wh, t: R() });
      }
    }
    if (o.door) {
      const dw = o.door, dx = x + w / 2 - dw / 2, dh = Math.min(38, h * 0.45);
      arch(dx, y + d - dh, dw, dh, o.doorColor || "#2a1a10");
      g.strokeStyle = "#8a6a3a"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx + dw / 2, y + d - dh + 6); g.lineTo(dx + dw / 2, y + d); g.stroke();
    }
  }
  function arch(x, y, w, h, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.fill(); }

  function tower(cx, base, r, h, roofH, o = {}) {
    shadow(cx + h * 0.18, base + 2, r + h * 0.15, r * 0.4, 0.3);
    const sg = g.createLinearGradient(cx - r, 0, cx + r, 0);
    sg.addColorStop(0, "#2f3350"); sg.addColorStop(0.35, o.light || "#5a6083"); sg.addColorStop(1, "#262a42");
    g.fillStyle = sg; g.fillRect(cx - r, base - h, r * 2, h);
    g.beginPath(); g.ellipse(cx, base, r, r * 0.32, 0, 0, Math.PI); g.fill();
    g.strokeStyle = "rgba(0,0,0,.16)";
    for (let yy = base - h + 10; yy < base; yy += 10) { g.beginPath(); g.moveTo(cx - r, yy); g.lineTo(cx + r, yy); g.stroke(); }
    // crenel ring
    g.fillStyle = "#3d4262"; g.beginPath(); g.ellipse(cx, base - h, r + 3, (r + 3) * 0.32, 0, 0, 7); g.fill();
    if (roofH) {
      const rg = g.createLinearGradient(cx - r, 0, cx + r, 0);
      rg.addColorStop(0, o.roof1 || "#2b2346"); rg.addColorStop(0.4, o.roof2 || "#4a3d78"); rg.addColorStop(1, o.roof1 || "#1d1833");
      g.fillStyle = rg; g.beginPath(); g.moveTo(cx - r - 6, base - h); g.lineTo(cx, base - h - roofH); g.lineTo(cx + r + 6, base - h);
      g.ellipse(cx, base - h, r + 6, (r + 6) * 0.3, 0, 0, Math.PI); g.closePath(); g.fill();
    }
    const n = Math.floor(h / 45);
    for (let k = 0; k < n; k++) {
      const wy = base - h + 22 + k * 45;
      if (o.skipWindowAt && Math.abs(wy - o.skipWindowAt) < 30) continue;
      arch(cx - 4, wy, 8, 14, "#11131f"); WINDOWS.push({ x: cx - 4, y: wy, w: 8, h: 14, t: R() });
    }
  }

  function paintCastle() {
    // courtyard paving
    g.fillStyle = "#2c2f40"; g.fillRect(845, 235, 735, 455);
    g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 1;
    for (let y = 245; y < 690; y += 16) { g.beginPath(); g.moveTo(845, y); g.lineTo(1580, y); g.stroke(); }
    for (let y = 245, k = 0; y < 690; y += 16, k++) for (let x = 845 + (k % 2) * 12; x < 1580; x += 24) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); }
    // grass tufts between stones
    for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(60,110,60,.35)"; g.fillRect(rand(850, 1575), rand(240, 685), 2, 2); }

    const props = [];
    const add = (y, fn) => props.push([y, fn]);
    // walls (thin boxes) and corner towers
    add(235, () => box(845, 210, 735, 26, 70, { crenel: true, f1: "#454a66", f2: "#363a55" }));
    add(690, () => box(845, 664, 300, 26, 62, { crenel: true }));
    add(690, () => box(1255, 664, 325, 26, 62, { crenel: true }));
    add(660, () => box(845, 236, 22, 430, 62, { f1: "#3d4260", f2: "#3d4260" }));
    add(660, () => box(1558, 236, 22, 430, 62, { f1: "#3d4260", f2: "#3d4260" }));
    [[850, 240], [1575, 240]].forEach(([x, y]) => add(y, () => tower(x, y, 26, 130, 60)));
    [[850, 694], [1575, 694]].forEach(([x, y]) => add(y + 1, () => tower(x, y, 26, 110, 50)));
    [[1140, 696], [1260, 696]].forEach(([x, y]) => add(y + 2, () => { tower(x, y, 22, 100, 46); LANTERNS.push({ x, y: y - 108, r: 80, c: "255,190,110" }); }));
    // buildings
    add(490, () => box(940, 400, 170, 90, 110, { crenel: true, windows: { rows: 2, cols: 6 }, door: 26, f1: "#555b7d", f2: "#40445f" }));   // Great Hall
    add(430, () => box(1140, 320, 120, 110, 190, { crenel: true, windows: { rows: 4, cols: 4 }, door: 22, f1: "#5b6185", f2: "#43476a" })); // Keep
    add(490, () => box(1290, 400, 170, 90, 100, { crenel: true, windows: { rows: 2, cols: 6 }, door: 22, f1: "#535878", f2: "#3e425e" }));  // Library
    add(330, () => tower(880, 330, 46, 200, 90, { skipWindowAt: 175 }));   // Clock tower
    add(300, () => tower(1530, 300, 38, 250, 110, { roof1: "#1d2340", roof2: "#36477e" }));  // Astronomy tower
    add(590, () => box(1440, 560, 100, 30, 80, { f1: "#4a4466", f2: "#38334f" }));            // Room of Requirement wall
    add(600, () => { // the Room of Requirement shimmering door (painted, glow added at runtime)
      arch(1478, 590 - 50, 24, 50, "#2a1d4a");
      g.strokeStyle = "#9d86e8"; g.lineWidth = 2; g.beginPath(); g.moveTo(1478, 590); g.lineTo(1478, 552); g.arc(1490, 552, 12, Math.PI, 0); g.lineTo(1502, 590); g.stroke();
    });
    add(615, () => { // Potions dungeon stairs going down
      g.fillStyle = "#0b0c14"; g.fillRect(900, 585, 60, 40);
      for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(90,95,120,${0.55 - k * 0.1})`; g.fillRect(900 + k * 2, 588 + k * 8, 60 - k * 4, 3); }
      g.strokeStyle = "#555b7d"; g.lineWidth = 4; g.strokeRect(898, 583, 64, 44);
      LANTERNS.push({ x: 930, y: 600, r: 60, c: "90,230,140" });
    });
    // gate arch
    add(700, () => {
      g.fillStyle = "#43476a"; g.fillRect(1162, 610, 76, 18);
      g.fillStyle = "#1a1c2b"; arch(1172, 622, 56, 48, "#1a1c2b");
    });
    props.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());

    // clock face
    g.fillStyle = "#e9dfc2"; g.beginPath(); g.arc(CLOCK.x, CLOCK.y, CLOCK.r, 0, 7); g.fill();
    g.strokeStyle = "#8a6a17"; g.lineWidth = 3; g.stroke();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.fillStyle = "#3b2a10"; g.fillRect(CLOCK.x + Math.cos(a) * 13 - 1, CLOCK.y + Math.sin(a) * 13 - 1, 2, 2); }
    // telescope on the astronomy tower
    g.strokeStyle = "#c9a14a"; g.lineWidth = 4; g.beginPath(); g.moveTo(1530, 40); g.lineTo(1552, 22); g.stroke();
  }

  function paintGrounds() {
    // owlery hill + tower
    const hill = g.createRadialGradient(520, 380, 10, 520, 380, 150);
    hill.addColorStop(0, "rgba(80,130,80,.35)"); hill.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = hill; g.beginPath(); g.ellipse(520, 380, 160, 110, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(0,0,0,.12)"; [60, 95, 130].forEach((r) => { g.beginPath(); g.ellipse(520, 385, r * 1.2, r * 0.75, 0, 0, 7); g.stroke(); });
    tower(520, 380, 34, 150, 70, { roof1: "#3b2a1e", roof2: "#6a4b33" });

    // greenhouses
    [[590, 770], [665, 760], [740, 770]].forEach(([x, y]) => {
      shadow(x + 40, y + 70, 46, 10, 0.3);
      g.fillStyle = "rgba(160,230,210,.16)"; g.fillRect(x, y, 66, 70);
      g.fillStyle = "rgba(190,250,230,.22)"; g.fillRect(x, y - 24, 66, 30);
      for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(70,150,80,.55)"; g.beginPath(); g.arc(x + 8 + k * 10, y + 58, rand(5, 9), 0, 7); g.fill(); }
      g.strokeStyle = "rgba(220,255,240,.5)"; g.lineWidth = 1.2; g.strokeRect(x, y - 24, 66, 94);
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 16.5, y - 24); g.lineTo(x + k * 16.5, y + 70); g.stroke(); }
      g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 66, y + 6); g.stroke();
      LANTERNS.push({ x: x + 33, y: y + 30, r: 55, c: "120,255,170" });
    });

    // quidditch-style pitch
    const P = { x: 2000, y: 480, rx: 250, ry: 140 };
    g.save(); g.beginPath(); g.ellipse(P.x, P.y, P.rx, P.ry, 0, 0, 7); g.clip();
    g.fillStyle = "#24512f"; g.fillRect(P.x - P.rx, P.y - P.ry, P.rx * 2, P.ry * 2);
    for (let x = P.x - P.rx; x < P.x + P.rx; x += 40) { g.fillStyle = "rgba(255,255,255,.035)"; g.fillRect(x, P.y - P.ry, 20, P.ry * 2); }
    g.restore();
    g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 2;
    g.beginPath(); g.ellipse(P.x, P.y, P.rx - 8, P.ry - 8, 0, 0, 7); g.stroke();
    g.beginPath(); g.arc(P.x, P.y, 26, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(P.x, P.y - P.ry + 8); g.lineTo(P.x, P.y + P.ry - 8); g.stroke();
    // stands in house colours
    ["#7f1d1d", "#1f5c3a", "#20407e", "#a07a12"].forEach((c, k) => {
      g.strokeStyle = c; g.lineWidth = 16; g.beginPath(); g.ellipse(P.x, P.y, P.rx + 22, P.ry + 22, 0, -Math.PI + k * (Math.PI / 4) + 0.08, -Math.PI + (k + 1) * (Math.PI / 4) - 0.08); g.stroke();
      g.beginPath(); g.ellipse(P.x, P.y, P.rx + 22, P.ry + 22, 0, k * (Math.PI / 4) + 0.08, (k + 1) * (Math.PI / 4) - 0.08); g.stroke();
    });
    // goal hoops
    [P.x - P.rx + 30, P.x + P.rx - 30].forEach((hx) => [-34, 0, 34].forEach((dy, k) => {
      const hh = k === 1 ? 70 : 52, by = P.y + dy;
      g.strokeStyle = "#d9c38a"; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, by); g.lineTo(hx, by - hh); g.stroke();
      g.beginPath(); g.ellipse(hx, by - hh - 9, 7, 9, 0, 0, 7); g.stroke();
    }));

    // forbidden forest clearing glow
    const fc = g.createRadialGradient(1965, 1205, 10, 1965, 1205, 120);
    fc.addColorStop(0, "rgba(120,160,200,.18)"); fc.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = fc; g.fillRect(1845, 1085, 240, 240);
  }

  function paintPlaces() {
    // House Cup: stone plinth with 4 hourglasses
    shadow(1210, 830, 90, 14);
    g.fillStyle = "#4a4f6b"; g.fillRect(1125, 800, 150, 30); g.fillStyle = "#5c6284"; g.fillRect(1125, 796, 150, 6);
    ["#c0392b", "#2e8b57", "#3a6fd8", "#e8b923"].forEach((c, k) => {
      const x = 1143 + k * 38, y = 796;
      HOURGLASS.push({ x, y, c });
      g.strokeStyle = "rgba(230,240,255,.55)"; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x - 10, y - 56); g.lineTo(x + 10, y - 56); g.lineTo(x + 2, y - 28); g.lineTo(x + 10, y); g.lineTo(x - 10, y); g.lineTo(x - 2, y - 28); g.closePath(); g.stroke();
      g.fillStyle = "#8a6a17"; g.fillRect(x - 12, y - 60, 24, 4); g.fillRect(x - 12, y - 2, 24, 4);
    });
    LANTERNS.push({ x: 1200, y: 760, r: 90, c: "255,210,140" });

    // Trophy fountain
    shadow(1210, 1080, 70, 18);
    g.fillStyle = "#5c6284"; g.beginPath(); g.ellipse(1200, 1062, 64, 30, 0, 0, 7); g.fill();
    g.fillStyle = "#16375a"; g.beginPath(); g.ellipse(1200, 1060, 54, 24, 0, 0, 7); g.fill();
    g.fillStyle = "#6b7194"; g.fillRect(1194, 1010, 12, 48);
    g.fillStyle = "#e0b84a"; g.beginPath(); g.moveTo(1186, 990); g.lineTo(1214, 990); g.lineTo(1206, 1008); g.lineTo(1194, 1008); g.closePath(); g.fill();
    g.fillRect(1197, 1006, 6, 6); g.strokeStyle = "#e0b84a"; g.lineWidth = 2; g.beginPath(); g.arc(1184, 996, 5, 0, 7); g.arc(1216, 996, 5, 0, 7); g.stroke();
    LANTERNS.push({ x: 1200, y: 1000, r: 90, c: "255,215,120" });

    // Sorting hat tent
    shadow(940, 1305, 60, 12);
    for (let k = 0; k < 8; k++) {
      g.fillStyle = k % 2 ? "#3d2a63" : "#c9a14a";
      g.beginPath(); g.moveTo(930, 1215); g.lineTo(880 + k * 12.5, 1300); g.lineTo(892.5 + k * 12.5, 1300); g.closePath(); g.fill();
    }
    g.fillStyle = "#1a1230"; g.beginPath(); g.moveTo(920, 1300); g.lineTo(930, 1268); g.lineTo(940, 1300); g.fill();
    g.fillStyle = "#3b2a1e"; g.beginPath(); g.moveTo(918, 1218); g.lineTo(930, 1190); g.lineTo(944, 1218); g.closePath(); g.fill();
    g.fillRect(912, 1216, 36, 4);
    LANTERNS.push({ x: 930, y: 1290, r: 70, c: "255,200,120" });

    // Owl post office (gabled hut)
    gable(1430, 1260, 84, 60, "#6b4f32", "#3e2c1a");
    g.font = "22px serif"; g.textAlign = "center"; g.fillText("🦉", 1472, 1290);
    LANTERNS.push({ x: 1472, y: 1300, r: 70, c: "255,200,120" });

    // Spellbook pedestal
    shadow(774, 1090, 26, 7);
    g.fillStyle = "#5c6284"; g.fillRect(760, 1050, 20, 38); g.fillRect(752, 1084, 36, 6); g.fillRect(754, 1046, 32, 6);
    g.fillStyle = "#f3e6c4"; g.beginPath(); g.moveTo(748, 1046); g.lineTo(770, 1040); g.lineTo(770, 1030); g.lineTo(748, 1036); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(792, 1046); g.lineTo(770, 1040); g.lineTo(770, 1030); g.lineTo(792, 1036); g.closePath(); g.fill();
    LANTERNS.push({ x: 770, y: 1036, r: 70, c: "170,200,255" });

    // Talking portrait on a ruined wall
    box(1640, 880, 100, 22, 70, { f1: "#4b506e", f2: "#3a3e57" });
    g.fillStyle = "#c9a14a"; g.fillRect(1668, 834, 44, 52);
    g.fillStyle = "#2a2140"; g.fillRect(1673, 839, 34, 42);
    g.font = "24px serif"; g.textAlign = "center"; g.fillText("🧙", 1690, 870);
    LANTERNS.push({ x: 1690, y: 860, r: 60, c: "255,210,150" });

    // Seeker training: a hoop + broom rack
    g.strokeStyle = "#d9c38a"; g.lineWidth = 3; g.beginPath(); g.moveTo(2140, 820); g.lineTo(2140, 760); g.stroke();
    g.beginPath(); g.ellipse(2140, 750, 8, 10, 0, 0, 7); g.stroke();
    g.strokeStyle = "#6b4f32"; g.lineWidth = 3; g.beginPath(); g.moveTo(2170, 822); g.lineTo(2170, 790); g.moveTo(2205, 822); g.lineTo(2205, 790); g.moveTo(2165, 795); g.lineTo(2210, 795); g.stroke();
    for (let k = 0; k < 3; k++) { g.strokeStyle = "#8a6a3a"; g.lineWidth = 2; g.beginPath(); g.moveTo(2175 + k * 12, 795); g.lineTo(2178 + k * 12, 820); g.stroke(); }

    // Workshop hut with chimney
    gable(258, 778, 84, 62, "#5b4a3a", "#2e2318");
    g.fillStyle = "#3d3d48"; g.fillRect(318, 740, 12, 28);
    g.font = "20px serif"; g.textAlign = "center"; g.fillText("⚙️", 300, 812);
    LANTERNS.push({ x: 300, y: 820, r: 65, c: "255,190,110" });

    // The Professor's Office: a little stone study with a lit window and a lectern
    box(1612, 1402, 96, 34, 70, { crenel: true, f1: "#5b6185", f2: "#43476a", door: 20 });
    arch(1626, 1384, 12, 18, "#11131f"); WINDOWS.push({ x: 1626, y: 1384, w: 12, h: 18, t: 0 });
    arch(1682, 1384, 12, 18, "#11131f"); WINDOWS.push({ x: 1682, y: 1384, w: 12, h: 18, t: 0 });
    g.fillStyle = "#6b4f32"; g.fillRect(1700, 1440, 6, 26); g.fillStyle = "#f3e6c4"; g.fillRect(1692, 1432, 22, 12);
    LANTERNS.push({ x: 1660, y: 1430, r: 90, c: "255,210,140" });

    // Gates + fence along the bottom of the world
    g.strokeStyle = "#1b1d2a"; g.lineWidth = 3;
    for (let x = 20; x < W - 10; x += 14) { if (x > 1135 && x < 1265) continue; g.beginPath(); g.moveTo(x, H - 10); g.lineTo(x, H - 38); g.stroke(); }
    g.beginPath(); g.moveTo(10, H - 32); g.lineTo(1135, H - 32); g.moveTo(1265, H - 32); g.lineTo(W - 10, H - 32); g.stroke();
    [1130, 1270].forEach((x) => { box(x - 16, H - 40, 32, 20, 70, { f1: "#5b6185", f2: "#43476a" }); LANTERNS.push({ x, y: H - 118, r: 90, c: "255,190,110" }); });
  }
  function gable(x, y, w, h, wall, roof) {
    shadow(x + w / 2 + 8, y + h, w / 2 + 6, 10);
    g.fillStyle = wall; g.fillRect(x, y, w, h);
    g.fillStyle = roof; g.beginPath(); g.moveTo(x - 8, y + 4); g.lineTo(x + w / 2, y - 30); g.lineTo(x + w + 8, y + 4); g.closePath(); g.fill();
    g.fillStyle = "#22180f"; arch(x + w / 2 - 9, y + h - 28, 18, 28, "#22180f");
    arch(x + 10, y + 16, 12, 14, "#11131f"); WINDOWS.push({ x: x + 10, y: y + 16, w: 12, h: 14, t: 0 });
  }

  function paintTrees() {
    const trees = [];
    for (let i = 0; i < 1400 && trees.length < 300; i++) { // the Forbidden Forest
      const x = rand(1630, W - 10), y = rand(880, H - 50);
      if (x < 1700 && y < 1000) continue;
      if (Math.hypot(x - 1965, y - 1205) < 125) continue;
      if (freeSpot(x, y, 4)) trees.push([y, () => pine(x, y, rand(0.9, 1.4))]);
    }
    for (let x = 20; x < W; x += rand(28, 46)) { // tree line along the mountains
      const y = rand(225, 275);
      if (freeSpot(x, y)) trees.push([y, () => pine(x, y, rand(0.8, 1.15))]);
    }
    for (let i = 0; i < 900 && trees.length < 460; i++) { // scattered trees on the grounds
      const x = rand(30, W - 30), y = rand(300, H - 70);
      if (freeSpot(x, y, 10)) trees.push([y, () => (R() < 0.6 ? oak(x, y, rand(0.8, 1.25)) : pine(x, y, rand(0.8, 1.1)))]);
    }
    trees.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());
  }

  function paintVignette() {
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.45)");
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  paintGround(); paintMountains(); paintPaths(); paintLake(); paintGrounds(); paintCastle(); paintPlaces(); paintTrees(); paintVignette();

  // ---------------------------------------------------------------
  //  SCREEN CANVAS, CAMERA, LIGHT
  // ---------------------------------------------------------------
  const cvs = $("world");
  const ctx = cvs.getContext("2d");
  const light = document.createElement("canvas");
  const lctx = light.getContext("2d");
  let dpr = 1, zoom = 1, userZoom = 1, vw = 0, vh = 0;
  const cam = { x: 0, y: 0 };
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = Math.round(innerWidth * dpr); cvs.height = Math.round(innerHeight * dpr);
    const base = innerWidth < 700 ? 0.72 : innerWidth < 1100 ? 0.88 : 1;
    zoom = Math.max(base * userZoom, innerWidth / W, innerHeight / (H - 120));
    vw = innerWidth / zoom; vh = innerHeight / zoom;
    light.width = Math.ceil(innerWidth / 2); light.height = Math.ceil(innerHeight / 2);
  }
  addEventListener("resize", resize); resize();
  const clampCam = () => { cam.x = Math.max(0, Math.min(W - vw, cam.x)); cam.y = Math.max(0, Math.min(H - vh, cam.y)); };
  const toScreen = (x, y) => [(x - cam.x) * zoom, (y - cam.y) * zoom];

  // ---------------------------------------------------------------
  //  GAME STATE
  // ---------------------------------------------------------------
  const saved = (() => { try { return JSON.parse(M.store.get("world-pos", "null")); } catch { return null; } })();
  const player = { x: SPAWN.x, y: SPAWN.y, face: 1, moving: false, walk: 0, dist: 0 };
  if (saved && walkable(saved.x, saved.y)) { player.x = saved.x; player.y = saved.y; }
  cam.x = player.x - vw / 2; cam.y = player.y - vh / 2; clampCam();

  let story = { chapters: [], title: "", prologue: "", epilogue: "" };
  let chapters = [];   // chapter items with world positions
  let items = [...PLACES];
  let trail = null;    // ink trail polyline
  let housePoints = { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 };
  const keys = {};
  let target = null, near = null, hover = null;
  let lumosUntil = 0, noxUntil = 0;
  const steps = [], sparks = [], bursts = [];
  const flies = Array.from({ length: reduce ? 0 : 46 }, () => {
    const inForest = R() < 0.55;
    return { x: inForest ? rand(1650, 2380) : rand(80, 1600), y: inForest ? rand(900, 1580) : rand(700, 1550), a: rand(0, 7), s: rand(0.4, 1) };
  });
  const owls = [0, 2.1, 4.2].map((p) => ({ p, r: rand(70, 110) }));
  const smoke = [];

  // the friendly ghost: wanders the grounds, gives spoken hints when you talk to it
  const ghost = { kind: "npc", id: "ghost", name: "The Friendly Ghost", icon: "👻", x: 1080, y: 1210, wp: 1, line: 0, bubble: "", bubbleUntil: 0 };
  // the golden orb: flies around the meadow, catch it for house points
  const orb = { x: 1500, y: 1150, vx: 50, vy: 0, t: 0, flee: 0, active: true, respawn: 0 };
  // the hidden door in the forest, revealed by casting a spell nearby (F or "Revelio")
  let secretFound = M.store.get("secret-door") === "1";
  const secretItem = { kind: "place", id: "secret", name: "A Hidden Door", icon: "🚪", x: SECRET.x, y: SECRET.y, href: "/secret", text: "A door that was not there a moment ago…" };
  function rebuildItems() { items = [...PLACES, ...chapters, ghost, ...(secretFound ? [secretItem] : [])]; }
  rebuildItems();

  const progress = () => (chapters.length ? chapters.filter((c) => M.quest.has(c.slug)).length / chapters.length : 0);

  function placeChapters() {
    const used = {};
    let overflow = 0;
    chapters = story.chapters.map((ch) => {
      let p = LOC[ch.location.id];
      if (!p) { const a = 2.6 + overflow++ * 0.75; p = [1200 + Math.cos(a) * 330, 1110 + Math.sin(a) * 150]; }
      const n = (used[p] = (used[p] || 0) + 1);
      return { kind: "chapter", ch, slug: ch.slug, x: p[0] + (n - 1) * 64, y: p[1] + (n - 1) * 10, name: ch.location.name, icon: ch.location.icon, href: "/chapter/" + ch.slug };
    });
    rebuildItems();
    // ink trail: gates → chapter I → II → …
    const pts = [[SPAWN.x, SPAWN.y - 20], ...chapters.map((c) => [c.x, c.y])];
    if (pts.length > 1) {
      const SEG = 20; // smooth() makes SEG points per segment, so node i sits at index i*SEG
      trail = { line: smooth(pts, SEG), nodes: pts.map((_, i) => i * SEG) };
    } else trail = null;
  }

  // ---------------------------------------------------------------
  //  INPUT
  // ---------------------------------------------------------------
  const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") || document.querySelector(".palette, .modal-backdrop, .intro:not([hidden])");
  addEventListener("keydown", (e) => {
    if (typing()) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", "z", "q", "shift"].includes(k)) { keys[k] = true; if (k.startsWith("arrow")) e.preventDefault(); }
    // E always works (unless typing); Enter/Space only when no button has focus (they press that button instead)
    const onBody = e.target === document.body || e.target === cvs;
    if (near && !e.repeat && (k === "e" || ((k === "enter" || k === " ") && onBody))) { e.preventDefault(); enter(near); }
    if (k === "m") togglePanel("log");
    if (k === "f" && !e.repeat) cast();
  });
  addEventListener("keyup", (e) => (keys[e.key.toLowerCase()] = false));
  addEventListener("blur", () => Object.keys(keys).forEach((k) => (keys[k] = false)));

  const worldAt = (cx, cy) => [cam.x + cx / zoom, cam.y + cy / zoom];
  function itemAt(cx, cy) {
    const [x, y] = worldAt(cx, cy);
    let best = null, bd = 46 / zoom + 10;
    for (const it of items) { const d = Math.hypot(it.x - x, it.y - 44 - y); if (d < bd) { bd = d; best = it; } }
    return best;
  }
  cvs.addEventListener("pointermove", (e) => { hover = itemAt(e.clientX, e.clientY); cvs.style.cursor = hover ? "pointer" : "crosshair"; });
  cvs.addEventListener("pointerdown", (e) => {
    document.activeElement?.blur?.();
    const it = itemAt(e.clientX, e.clientY);
    if (it) {
      if (Math.hypot(it.x - player.x, it.y - player.y) < 95) return enter(it);
      return travelTo(it);
    }
    const [x, y] = worldAt(e.clientX, e.clientY);
    target = { x, y, t: performance.now() };
  });
  cvs.addEventListener("wheel", (e) => { e.preventDefault(); userZoom = Math.max(0.65, Math.min(1.5, userZoom * (e.deltaY > 0 ? 0.92 : 1.08))); resize(); }, { passive: false });

  function travelTo(it) { target = { x: it.x, y: it.y + 30, t: performance.now(), item: it }; closePanels(); }

  // ---------------------------------------------------------------
  //  UPDATE
  // ---------------------------------------------------------------
  function update(dt, now) {
    let ix = 0, iy = 0;
    if (keys.arrowleft || keys.a || keys.q) ix -= 1;
    if (keys.arrowright || keys.d) ix += 1;
    if (keys.arrowup || keys.w || keys.z) iy -= 1;
    if (keys.arrowdown || keys.s) iy += 1;
    if (ix || iy) target = null;
    else if (target) {
      const dx = target.x - player.x, dy = target.y - player.y, d = Math.hypot(dx, dy);
      if (d < 6) target = null; else { ix = dx / d; iy = dy / d; }
    }
    const len = Math.hypot(ix, iy);
    player.moving = len > 0;
    if (len) {
      ix /= len; iy /= len;
      const sp = (keys.shift ? 1.75 : 1) * 240 * dt;
      const nx = player.x + ix * sp, ny = player.y + iy * sp;
      const ox = player.x, oy = player.y;
      if (walkable(nx, ny)) { player.x = nx; player.y = ny; }
      else if (walkable(nx, player.y)) player.x = nx;
      else if (walkable(player.x, ny)) player.y = ny;
      else target = null;
      if (ix) player.face = ix < 0 ? -1 : 1;
      player.walk += dt * (keys.shift ? 16 : 11);
      player.dist += Math.hypot(player.x - ox, player.y - oy);
      if (player.dist > 24) { player.dist = 0; steps.push({ x: player.x, y: player.y + 14, a: Math.atan2(iy, ix), side: (steps.length % 2) * 2 - 1, t: now }); if (steps.length > 70) steps.shift(); }
      if (!reduce && R() < 0.5) sparks.push({ x: player.x + player.face * 15, y: player.y - 30, vx: rand(-20, 20), vy: rand(-40, -10), t: now, life: rand(400, 800) });
    }
    // camera follows smoothly
    const tx = player.x - vw / 2, ty = player.y - vh / 2;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 5);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; clampCam();

    // nearest place
    let best = null, bd = 85;
    for (const it of items) { const d = Math.hypot(it.x - player.x, it.y - player.y); if (d < bd) { bd = d; best = it; } }
    if (best !== near) { near = best; showPrompt(near); }

    // the ghost drifts between waypoints (and waits while it talks to you)
    const talking = now < ghost.bubbleUntil || near === ghost;
    if (!talking) {
      const [gx, gy] = GHOST_PATH[ghost.wp], gdx = gx - ghost.x, gdy = gy - ghost.y, gd = Math.hypot(gdx, gdy);
      if (gd < 8) ghost.wp = (ghost.wp + 1) % GHOST_PATH.length;
      else { ghost.x += (gdx / gd) * 34 * dt; ghost.y += (gdy / gd) * 34 * dt; }
    }
    // the golden orb flutters around and flees when you come close
    if (orb.active) {
      orb.t -= dt; orb.flee -= dt;
      if (orb.t <= 0) { const a = rand(0, 7), sp = rand(30, 90); orb.vx = Math.cos(a) * sp; orb.vy = Math.sin(a) * sp; orb.t = rand(0.8, 2); }
      const odx = orb.x - player.x, ody = orb.y - player.y, od = Math.hypot(odx, ody) || 1;
      if (od < 170 && orb.flee <= 0) { orb.vx = (odx / od) * 210; orb.vy = (ody / od) * 210; orb.flee = 1.1; orb.t = 1.1; }
      orb.x += orb.vx * dt; orb.y += orb.vy * dt;
      if (orb.x < 660 || orb.x > 1760) { orb.vx *= -1; orb.x = Math.max(660, Math.min(1760, orb.x)); }
      if (orb.y < 900 || orb.y > 1520) { orb.vy *= -1; orb.y = Math.max(900, Math.min(1520, orb.y)); }
      if (inLake(orb.x, orb.y, 30)) { orb.vx = Math.abs(orb.vx) + 40; orb.x += 6; }
      if (od < 32) catchOrb(now);
    } else if (now > orb.respawn) {
      orb.active = true; orb.x = rand(900, 1650); orb.y = rand(950, 1450);
    }
    // living things
    for (const f of flies) { f.a += rand(-0.5, 0.5) * dt * 3; f.x += Math.cos(f.a) * 14 * dt; f.y += Math.sin(f.a) * 10 * dt; }
    owls.forEach((o) => (o.p += dt * 0.6));
    if (!reduce && R() < dt * 3) smoke.push({ x: 324, y: 738, t: now });
    while (smoke.length && now - smoke[0].t > 4000) smoke.shift();
    while (sparks.length && now - sparks[0].t > 900) sparks.shift();
    for (let i = bursts.length - 1; i >= 0; i--) if (now - bursts[i].t > 2600) bursts.splice(i, 1);
  }

  // ---------------------------------------------------------------
  //  DRAW
  // ---------------------------------------------------------------
  const ORB = { done: ["#fff2b0", "#d4af37"], next: ["#ffffff", "#f0c75a"], todo: ["#c9c3ff", "#4a3f8f"], place: ["#e0f2ff", "#3a6f8f"] };
  function draw(now) {
    const t = now / 1000, p = progress();
    const s = dpr * zoom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#05070f"; ctx.fillRect(0, 0, cvs.width, cvs.height);
    ctx.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(world, cam.x * SCALE, cam.y * SCALE, vw * SCALE, vh * SCALE, cam.x, cam.y, vw, vh);

    // water shimmer
    if (!reduce) for (let i = 0; i < 26; i++) {
      const a = i * 2.39, rr = 0.25 + ((i * 37) % 70) / 100;
      const x = LAKE.x + Math.cos(a) * LAKE.rx * rr * 0.9, y = LAKE.y + Math.sin(a) * LAKE.ry * rr * 0.85;
      ctx.strokeStyle = `rgba(170,210,255,${0.12 + 0.12 * Math.sin(t * 1.5 + i)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y); ctx.stroke();
    }
    // fountain ripples
    for (let k = 0; k < 3; k++) {
      const ph = ((t * 0.6 + k / 3) % 1);
      ctx.strokeStyle = `rgba(160,210,255,${0.4 * (1 - ph)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(1200, 1060, 12 + ph * 40, 5 + ph * 17, 0, 0, 7); ctx.stroke();
    }
    // hourglass sand (real house points)
    const maxPts = Math.max(100, ...Object.values(housePoints));
    HOURGLASS.forEach((h, k) => {
      const v = Object.values(housePoints)[k] / maxPts;
      ctx.fillStyle = h.c;
      const lvl = 22 * Math.min(1, Math.max(0, v));
      ctx.beginPath(); ctx.moveTo(h.x - 9 + (lvl / 22) * 0, h.y - 1); ctx.lineTo(h.x + 9, h.y - 1); ctx.lineTo(h.x + 9 - (lvl / 22) * 6, h.y - 1 - lvl); ctx.lineTo(h.x - 9 + (lvl / 22) * 6, h.y - 1 - lvl); ctx.closePath(); ctx.fill();
      const top = 22 * (1 - Math.min(1, v));
      ctx.beginPath(); ctx.moveTo(h.x - 8, h.y - 54); ctx.lineTo(h.x + 8, h.y - 54); ctx.lineTo(h.x + 2, h.y - 54 + top); ctx.lineTo(h.x - 2, h.y - 54 + top); ctx.closePath(); ctx.fill();
    });
    // clock hands = real time
    const d = new Date(), hA = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2 - Math.PI / 2, mA = d.getMinutes() / 60 * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#2b1d0e"; ctx.lineCap = "round";
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(CLOCK.x, CLOCK.y); ctx.lineTo(CLOCK.x + Math.cos(hA) * 8, CLOCK.y + Math.sin(hA) * 8); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(CLOCK.x, CLOCK.y); ctx.lineTo(CLOCK.x + Math.cos(mA) * 13, CLOCK.y + Math.sin(mA) * 13); ctx.stroke();

    // ink trail between chapters
    if (trail) {
      let reached = 0; while (reached < chapters.length && M.quest.has(chapters[reached].slug)) reached++;
      const L = trail.line;
      ctx.lineCap = "round";
      ctx.setLineDash([2, 12]); ctx.lineDashOffset = reduce ? 0 : -t * 14;
      ctx.strokeStyle = "rgba(200,210,255,.35)"; ctx.lineWidth = 3;
      ctx.beginPath(); L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.setLineDash([]);
      if (reached) {
        const end = trail.nodes[reached];
        ctx.strokeStyle = "rgba(240,200,90,.85)"; ctx.lineWidth = 3.5; ctx.shadowColor = "#d4af37"; ctx.shadowBlur = 10;
        ctx.beginPath(); for (let i = 0; i <= end; i++) i ? ctx.lineTo(L[i][0], L[i][1]) : ctx.moveTo(L[i][0], L[i][1]); ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // footprints
    for (const st of steps) {
      const age = (now - st.t) / 3500; if (age > 1) continue;
      ctx.fillStyle = `rgba(20,14,8,${0.45 * (1 - age)})`;
      ctx.save(); ctx.translate(st.x, st.y); ctx.rotate(st.a + Math.PI / 2); ctx.translate(st.side * 4, 0);
      ctx.beginPath(); ctx.ellipse(0, 0, 2.4, 4.2, 0, 0, 7); ctx.fill(); ctx.restore();
    }

    // windows (more light up as relics are recovered)
    const lit = 0.18 + 0.82 * p;
    for (const w of WINDOWS) {
      if (w.t > lit) continue;
      const fl = reduce ? 1 : 0.85 + 0.15 * Math.sin(t * 3 + w.t * 50);
      ctx.fillStyle = `rgba(255,${190 + Math.round(w.t * 40)},110,${fl})`;
      ctx.beginPath(); ctx.moveTo(w.x, w.y + w.h); ctx.lineTo(w.x, w.y + w.w / 2); ctx.arc(w.x + w.w / 2, w.y + w.w / 2, w.w / 2, Math.PI, 0); ctx.lineTo(w.x + w.w, w.y + w.h); ctx.closePath(); ctx.fill();
    }

    // chimney smoke
    for (const sm of smoke) { const a = (now - sm.t) / 4000; ctx.fillStyle = `rgba(180,180,200,${0.25 * (1 - a)})`; ctx.beginPath(); ctx.arc(sm.x + Math.sin(a * 6) * 8 + a * 20, sm.y - a * 70, 4 + a * 10, 0, 7); ctx.fill(); }

    // owls circling the owlery
    ctx.strokeStyle = "rgba(230,220,200,.8)"; ctx.lineWidth = 1.6;
    owls.forEach((o) => { const x = 520 + Math.cos(o.p) * o.r, y = 170 + Math.sin(o.p) * o.r * 0.35, f = Math.sin(t * 9 + o.p) * 3; ctx.beginPath(); ctx.moveTo(x - 6, y - f); ctx.lineTo(x, y); ctx.lineTo(x + 6, y - f); ctx.stroke(); });

    // the hidden door, once revealed
    if (secretFound) {
      const dx = SECRET.x - 14, dy = SECRET.y - 86;
      ctx.fillStyle = "#2a1d4a"; ctx.beginPath(); ctx.moveTo(dx, dy + 60); ctx.lineTo(dx, dy + 14); ctx.arc(dx + 14, dy + 14, 14, Math.PI, 0); ctx.lineTo(dx + 28, dy + 60); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(190,160,255,${0.7 + 0.3 * Math.sin(t * 3)})`; ctx.lineWidth = 2.5; ctx.stroke();
    }

    // player + wand sparks
    drawPlayer(t);
    for (const sp of sparks) { const a = (now - sp.t) / sp.life; if (a > 1) continue; ctx.fillStyle = `rgba(255,236,170,${1 - a})`; ctx.beginPath(); ctx.arc(sp.x + sp.vx * a, sp.y + sp.vy * a, 1.6, 0, 7); ctx.fill(); }

    // ---- darkness with holes of light ----
    const lw = light.width, lh = light.height, ls = 0.5;
    const dark = Math.max(0.12, 0.82 - 0.62 * p);
    lctx.globalCompositeOperation = "source-over"; lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(3,6,22,${dark})`; lctx.fillRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, a = 1) => {
      const [sx, sy] = toScreen(x, y); const rr = r * zoom * ls, cx = sx * ls, cy = sy * ls;
      if (!(rr > 0.5)) return; // a radius of 0 or less would throw and stop the game
      if (cx < -rr || cy < -rr || cx > lw + rr || cy > lh + rr) return;
      const gr = lctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.55})`); gr.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = gr; lctx.beginPath(); lctx.arc(cx, cy, rr, 0, 7); lctx.fill();
    };
    const boost = now < lumosUntil ? 1.8 : now < noxUntil ? 0.55 : 1;
    hole(player.x, player.y - 20, (210 + Math.sin(t * 2) * 6) * boost, 1);
    LANTERNS.forEach((l) => hole(l.x, l.y, l.r * (reduce ? 1 : 0.95 + 0.05 * Math.sin(t * 4 + l.x))), 0.85);
    for (const w of WINDOWS) if (w.t <= lit) hole(w.x + w.w / 2, w.y + w.h / 2, 34, 0.55);
    chapters.forEach((c) => { const st = stateOf(c); hole(c.x, c.y - 30, st === "done" ? 190 : st === "next" ? 130 : 70, st === "todo" ? 0.5 : 0.9); });
    PLACES.forEach((pl) => hole(pl.x, pl.y - 30, 60, 0.5));
    flies.forEach((f) => hole(f.x, f.y, 22, 0.6));
    hole(ghost.x, ghost.y - 34, 80, 0.55);
    if (orb.active) hole(orb.x, orb.y - 30, 70, 0.8);
    if (secretFound) hole(SECRET.x, SECRET.y - 50, 120, 0.8);
    // (bursts are stamped with performance.now(), which can be a few ms ahead of this frame's time → clamp at 0)
    bursts.forEach((b) => { const age = Math.max(0, now - b.t); hole(b.x, b.y, (b.small ? 150 : 260) * Math.min(1, age / (b.small ? 200 : 600)) * (b.small ? Math.max(0, 1 - age / 1200) : 1), 1); });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(light, 0, 0, cvs.width, cvs.height);

    // ---- glow pass (additive) ----
    ctx.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
    ctx.globalCompositeOperation = "lighter";
    const glow = (x, y, r, rgb, a) => { const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
    glow(player.x + player.face * 15, player.y - 36, 26, "255,230,160", 0.7);
    LANTERNS.forEach((l) => glow(l.x, l.y, l.r * 0.45, l.c, 0.35));
    flies.forEach((f) => glow(f.x, f.y, 7, "200,255,140", 0.5 + 0.4 * Math.sin(t * 3 + f.a * 9)));
    // light beam over the next chapter
    const nx = chapters.find((c) => stateOf(c) === "next");
    if (nx) {
      const beam = ctx.createLinearGradient(0, nx.y - 400, 0, nx.y - 30);
      beam.addColorStop(0, "rgba(255,220,140,0)"); beam.addColorStop(1, `rgba(255,220,140,${0.28 + 0.08 * Math.sin(t * 2)})`);
      ctx.fillStyle = beam; ctx.fillRect(nx.x - 18, nx.y - 400, 36, 372);
    }
    bursts.forEach((b) => { const a = Math.min(1, Math.max(0, now - b.t) / (b.small ? 1200 : 2600)); glow(b.x, b.y - 40, (b.small ? 60 : 140) + a * (b.small ? 90 : 160), b.small ? "200,190,255" : "255,210,120", 0.6 * (1 - a)); });
    ctx.globalCompositeOperation = "source-over";
    // dawn warmth
    if (p > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const dg = ctx.createLinearGradient(0, cvs.height, 0, 0);
      dg.addColorStop(0, `rgba(255,150,90,${0.16 * p})`); dg.addColorStop(0.6, `rgba(255,190,140,${0.05 * p})`); dg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = dg; ctx.fillRect(0, 0, cvs.width, cvs.height);
      ctx.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
    }

    // ---- ghost, golden orb, markers + labels (always readable, above the darkness) ----
    drawOrb(t);
    items.forEach((it) => it.kind !== "npc" && drawMarker(it, t));
    drawGhost(t, now);
    // walk-target ring
    if (target) { const a = Math.min(1, (now - target.t) / 300); ctx.strokeStyle = `rgba(240,210,120,${0.8 * a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(target.x, target.y, 14 + Math.sin(t * 6) * 2, 6, 0, 0, 7); ctx.stroke(); }

    // ---- screen-space: arrow to the next chapter when it is off screen ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (nx) {
      const [sx, sy] = toScreen(nx.x, nx.y - 40);
      const m = 56, mt = 150; // keep the arrow clear of the player card (top-left) and HUD (top)
      if (sx < m || sy < mt || sx > innerWidth - m || sy > innerHeight - m) {
        const cx = innerWidth / 2, cy = (innerHeight + mt - m) / 2, a = Math.atan2(sy - cy, sx - cx);
        const kx = (innerWidth / 2 - m) / Math.abs(Math.cos(a) || 1e-6), ky = ((innerHeight - mt - m) / 2) / Math.abs(Math.sin(a) || 1e-6), kk = Math.min(kx, ky);
        const ax = cx + Math.cos(a) * kk, ay = cy + Math.sin(a) * kk;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(a);
        ctx.fillStyle = "rgba(240,200,90,.95)"; ctx.shadowColor = "#d4af37"; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.font = "600 12px Cinzel, Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f6e7b8";
        ctx.fillText(`${nx.ch.roman} · ${Math.round(Math.hypot(nx.x - player.x, nx.y - player.y) / 10)} m`, ax - Math.cos(a) * 30, ay - Math.sin(a) * 30 + 4);
      }
    }
  }

  // ---------------------------------------------------------------
  //  GHOST, ORB, SPELLS
  // ---------------------------------------------------------------
  function ghostLines() {
    const tot = chapters.length, n = chapters.filter((c) => M.quest.has(c.slug)).length;
    const nx = chapters.find((c) => !M.quest.has(c.slug));
    const L = [];
    if (!tot) L.push("No team has sent a challenge yet. The Owl Post Office is right there, by the gates.");
    else if (nx) L.push(`The ink trail leads to ${nx.name}. Chapter ${nx.ch.roman}: ${nx.ch.title}. Follow the beam of light!`);
    else L.push("Every relic is back. Look at the sky… dawn has come, thanks to you.");
    if (tot) L.push(`You have recovered ${n} of ${tot} relics. ${n / tot < 0.5 ? "The night is still deep." : n < tot ? "I can feel the dawn coming." : "The castle is saved!"}`);
    L.push("Are you a professor? The Office by the gates shows every project, its code, and a quality report.");
    L.push("Have you seen the golden orb fluttering over the meadow? Catch it to win points for your house!");
    L.push("They say a spell cast in the deepest corner of the Forbidden Forest reveals a hidden door. Press F to cast.");
    return L;
  }
  function talk() {
    const L = ghostLines(), line = L[ghost.line++ % L.length];
    ghost.bubble = line; ghost.bubbleUntil = performance.now() + Math.max(5500, line.length * 75);
    M.sfx("click"); M.say(line);
  }
  async function catchOrb(now) {
    orb.active = false; orb.respawn = now + 40000;
    bursts.push({ x: orb.x, y: orb.y + 40, t: now });
    for (let k = 0; k < 30; k++) sparks.push({ x: orb.x, y: orb.y, vx: rand(-110, 110), vy: rand(-110, 60), t: now, life: rand(600, 1100) });
    const caught = +M.store.get("orbs-caught", 0) + 1; M.store.set("orbs-caught", caught);
    M.celebrate(30);
    const house = root.dataset.house;
    if (!house) return M.toast("✨ You caught the golden orb! Choose a house to win points with it.");
    try {
      housePoints = await M.api(`/api/houses/${house}/points`, { method: "POST", body: { amount: 5 } });
      M.toast(`✨ Golden orb caught! +5 points to ${house[0].toUpperCase() + house.slice(1)}`);
    } catch { M.toast("✨ Golden orb caught!"); }
  }
  function cast() {
    const now = performance.now();
    M.sfx("spell");
    bursts.push({ x: player.x, y: player.y, t: now, small: true });
    for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2; sparks.push({ x: player.x + player.face * 15, y: player.y - 30, vx: Math.cos(a) * 120, vy: Math.sin(a) * 90, t: now, life: 700 }); }
    if (!secretFound && Math.hypot(player.x - SECRET.x, player.y - SECRET.y) < 260) {
      secretFound = true; M.store.set("secret-door", "1"); rebuildItems();
      setTimeout(() => {
        bursts.push({ x: SECRET.x, y: SECRET.y, t: performance.now() });
        M.toast("🚪 A hidden door appears between the trees!"); M.sfx("relic");
      }, 450);
    }
  }
  document.addEventListener("magic:spell", (e) => { if (e.detail === "Revelio") cast(); });

  function wrapText(text, maxW) {
    const words = text.split(" "), lines = []; let line = "";
    for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line);
    return lines;
  }
  function drawGhost(t, now) {
    const bob = reduce ? 0 : Math.sin(t * 2.2) * 5, x = ghost.x, y = ghost.y - 34 + bob;
    const gl = ctx.createRadialGradient(x, y, 2, x, y, 46); gl.addColorStop(0, "rgba(200,225,255,.35)"); gl.addColorStop(1, "rgba(200,225,255,0)");
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 46, 0, 7); ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.85;
    const body = ctx.createLinearGradient(0, y - 22, 0, y + 22); body.addColorStop(0, "#f4f8ff"); body.addColorStop(1, "rgba(190,210,255,.2)");
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(x, y - 8, 14, Math.PI, 0); ctx.lineTo(x + 14, y + 14);
    for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(x + 14 - k * 7 - 3.5, y + 14 + (k % 2 ? -6 : 6) + Math.sin(t * 5 + k) * 2, x + 14 - (k + 1) * 7, y + 14);
    ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#1a2040"; ctx.beginPath(); ctx.ellipse(x - 5, y - 9, 2.2, 3.4, 0, 0, 7); ctx.ellipse(x + 5, y - 9, 2.2, 3.4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#1a2040"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y - 2, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    if (near !== ghost && now > ghost.bubbleUntil) label("Friendly Ghost", x, ghost.y + 2, 11, "rgba(220,235,255,.8)");
    if (now < ghost.bubbleUntil && ghost.bubble) {
      ctx.font = "15px 'Cormorant Garamond', Georgia, serif";
      const lines = wrapText(ghost.bubble, 230), lh = 18, w = 254, h = lines.length * lh + 18, bx = x - w / 2, by = y - 40 - h;
      ctx.fillStyle = "rgba(251,243,220,.96)"; ctx.strokeStyle = "#8a6a17"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, h, 10) : ctx.rect(bx, by, w, h); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 8, by + h); ctx.lineTo(x, by + h + 10); ctx.lineTo(x + 8, by + h); ctx.fill();
      ctx.fillStyle = "#2b1d0e"; ctx.textAlign = "center";
      lines.forEach((l, i) => ctx.fillText(l, x, by + 22 + i * lh));
    }
  }
  function drawOrb(t) {
    if (!orb.active) return;
    const x = orb.x, y = orb.y - 30 + (reduce ? 0 : Math.sin(t * 6) * 4), flap = reduce ? 0 : Math.sin(t * 28) * 5;
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.beginPath(); ctx.ellipse(x - 11, y - 2, 9, 3.5 + flap / 3, -0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 11, y - 2, 9, 3.5 - flap / 3, 0.4, 0, 7); ctx.fill();
    const og = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 7); og.addColorStop(0, "#fff8c4"); og.addColorStop(1, "#c9961a");
    ctx.shadowColor = "#ffd34d"; ctx.shadowBlur = 18; ctx.fillStyle = og; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }

  function stateOf(c) {
    if (M.quest.has(c.slug)) return "done";
    const firstTodo = chapters.find((k) => !M.quest.has(k.slug));
    return firstTodo === c ? "next" : "todo";
  }

  function drawPlayer(t) {
    const { x, y, face } = player;
    const bob = player.moving ? Math.abs(Math.sin(player.walk)) * 3 : Math.sin(t * 2) * 1;
    const house = { gryffindor: ["#9b1c1c", "#e5a93b"], slytherin: ["#1f6b45", "#b9c3c9"], ravenclaw: ["#2550b8", "#c8d6f2"], hufflepuff: ["#b8860b", "#3b3b3b"] }[root.dataset.house] || ["#3b2a6b", "#d4af37"];
    ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(x, y + 14, 14, 5, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y - bob); ctx.scale(face, 1);
    // legs
    const sw = player.moving ? Math.sin(player.walk) * 4 : 0;
    ctx.strokeStyle = "#1a1410"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-4 + sw, 14); ctx.moveTo(4, 6); ctx.lineTo(4 - sw, 14); ctx.stroke();
    // robe
    const rg = ctx.createLinearGradient(-12, 0, 12, 0); rg.addColorStop(0, "#14121c"); rg.addColorStop(1, "#2a2638");
    ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(8, -18); ctx.lineTo(12, 9); ctx.quadraticCurveTo(0, 12, -12, 9); ctx.closePath(); ctx.fill();
    // scarf in house colours
    ctx.fillStyle = house[0]; ctx.fillRect(-7, -19, 14, 4); ctx.fillStyle = house[1]; ctx.fillRect(-2, -19, 3, 4);
    ctx.fillStyle = house[0]; ctx.fillRect(3, -16, 4, 10);
    // head
    ctx.fillStyle = "#f1d2b0"; ctx.beginPath(); ctx.arc(0, -24, 6, 0, 7); ctx.fill();
    // hat
    ctx.fillStyle = "#1c1830"; ctx.beginPath(); ctx.moveTo(-11, -27); ctx.lineTo(11, -27); ctx.lineTo(3, -44); ctx.quadraticCurveTo(-1, -48, -4, -41); ctx.closePath(); ctx.fill();
    ctx.fillStyle = house[1]; ctx.fillRect(-8, -30, 16, 2.5);
    // arm + wand
    const wa = player.moving ? Math.sin(player.walk) * 0.2 : -0.1;
    ctx.save(); ctx.translate(7, -12); ctx.rotate(-0.9 + wa);
    ctx.strokeStyle = "#14121c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, 0); ctx.stroke();
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.fillStyle = "#fff6d0"; ctx.beginPath(); ctx.arc(22, 0, 2.6, 0, 7); ctx.fill();
    ctx.restore(); ctx.restore();
    // name
    const name = M.store.get("player-name", "");
    if (name) { label(name, x, y - 58 - bob, 11, "rgba(246,231,184,.9)"); }
  }

  function label(text, x, y, size, color, weight = 600) {
    ctx.font = `${weight} ${size}px Cinzel, Georgia, serif`; ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(5,6,15,.85)"; ctx.lineJoin = "round"; ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  function drawMarker(it, t) {
    const st = it.kind === "chapter" ? stateOf(it) : "place";
    const isHover = hover === it, isNear = near === it;
    const bob = reduce ? 0 : Math.sin(t * 2 + it.x * 0.01) * 4;
    const y0 = it.y - 46 + bob, r = (it.kind === "chapter" ? 20 : 17) * (isHover || isNear ? 1.15 : 1);
    // ground ring
    ctx.strokeStyle = st === "place" ? "rgba(170,210,255,.35)" : st === "todo" ? "rgba(180,170,255,.35)" : "rgba(240,200,90,.7)";
    ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(it.x, it.y, 22, 8, 0, 0, 7); ctx.stroke();
    if (st === "next" && !reduce) { const ph = (t * 0.8) % 1; ctx.strokeStyle = `rgba(255,220,140,${1 - ph})`; ctx.beginPath(); ctx.ellipse(it.x, it.y, 22 + ph * 30, 8 + ph * 11, 0, 0, 7); ctx.stroke(); }
    // stem
    ctx.strokeStyle = "rgba(255,255,255,.15)"; ctx.beginPath(); ctx.moveTo(it.x, it.y - 4); ctx.lineTo(it.x, y0 + r); ctx.stroke();
    // orb
    const [c1, c2] = ORB[st];
    ctx.shadowColor = c2; ctx.shadowBlur = st === "todo" || st === "place" ? 10 : 24;
    const og = ctx.createRadialGradient(it.x - r * 0.3, y0 - r * 0.3, 2, it.x, y0, r);
    og.addColorStop(0, c1); og.addColorStop(1, c2);
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(it.x, y0, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = `${Math.round(r * 1.05)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(st === "done" ? it.ch.relicIcon : it.icon, it.x, y0 + 1);
    ctx.textBaseline = "alphabetic";
    if (it.kind === "chapter") { // roman badge
      ctx.fillStyle = st === "todo" ? "#3b2f78" : "#7a1f12"; ctx.beginPath(); ctx.arc(it.x + r * 0.85, y0 - r * 0.8, 9, 0, 7); ctx.fill();
      ctx.font = "700 9px Cinzel, Georgia, serif"; ctx.fillStyle = "#fff"; ctx.fillText(it.ch.roman, it.x + r * 0.85, y0 - r * 0.8 + 3);
    }
    // labels (hidden while you stand on the place: the prompt shows it, and the wizard stays visible)
    if (isNear) return;
    const dist = Math.hypot(it.x - player.x, it.y - player.y);
    const a = isHover || isNear ? 1 : Math.max(0.35, 1 - dist / 700);
    const nm = it.kind === "chapter" ? it.name.replace(/^The /, "") : it.name.replace(/^The /, "");
    label(nm, it.x, it.y + 26, 13, `rgba(246,231,184,${a})`);
    if (it.kind === "chapter" && (isHover || isNear || dist < 260)) label(it.ch.title, it.x, it.y + 42, 11, `rgba(220,215,240,${a * 0.9})`, 400);
  }

  // ---------------------------------------------------------------
  //  HUD (DOM)
  // ---------------------------------------------------------------
  const EMO = { gryffindor: "🦁", slytherin: "🐍", ravenclaw: "🦅", hufflepuff: "🦡" };
  function renderPlate() {
    const n = chapters.filter((c) => M.quest.has(c.slug)).length, tot = chapters.length;
    $("plate-crest").textContent = EMO[root.dataset.house] || "✦";
    $("plate-name").textContent = M.store.get("player-name", "") || "Young Wizard";
    $("plate-sub").textContent = tot ? `Relics ${n} / ${tot}` : "No chapters yet";
    $("plate-dawn").style.setProperty("--v", (tot ? (n / tot) * 100 : 0) + "%");
    const nx = chapters.find((c) => !M.quest.has(c.slug));
    const obj = $("objective");
    if (!tot) { obj.innerHTML = `<span>🦉 Drop the first challenge at the Owl Post Office</span>`; obj.onclick = () => travelTo(PLACES.find((p) => p.id === "drop")); }
    else if (nx) { obj.innerHTML = `<span class="obj-k">Next</span> <span>${esc(nx.ch.roman)} · ${esc(nx.name)}</span>`; obj.onclick = () => travelTo(nx); }
    else { obj.innerHTML = `<span>🌅 Dawn has come. The castle is saved!</span>`; obj.onclick = () => showEnding(true); }
  }

  function showPrompt(it) {
    const pr = $("prompt");
    if (!it) { pr.classList.remove("show"); return; }
    $("hint").hidden = true; // the help card steps aside once you've found your first place
    let kicker, title, sub;
    if (it.kind === "chapter") {
      const got = M.quest.has(it.slug);
      kicker = `Chapter ${it.ch.roman} · ${it.name}`;
      title = it.ch.title;
      sub = `by ${it.ch.author} · ${got ? `${it.ch.relicIcon} ${it.ch.relic} recovered` : it.ch.solve ? "🧩 solve it to recover the relic" : "a relic is hidden here"}`;
    } else if (it.kind === "npc") { kicker = "A friendly ghost"; title = "Talk to the ghost"; sub = "It knows where the ink trail leads…"; }
    else { kicker = "Place"; title = it.name; sub = it.text; }
    const verb = it.kind === "npc" ? "Talk" : "Enter";
    pr.innerHTML = `<div class="p-text"><div class="p-kicker">${esc(kicker)}</div><div class="p-title">${esc(title)}</div><div class="p-sub">${esc(sub)}</div></div>
      <button class="btn btn-gold" id="enter-btn">${touch ? verb : verb + " <kbd>E</kbd>"}</button>`;
    $("enter-btn").onclick = () => enter(it);
    pr.classList.add("show");
  }

  function enter(it) {
    if (it.kind === "npc") return talk();
    M.sfx("enter");
    M.store.set("world-pos", JSON.stringify({ x: Math.round(player.x), y: Math.round(player.y) }));
    const wipe = $("wipe");
    const [sx, sy] = toScreen(player.x, player.y - 20);
    wipe.style.setProperty("--x", sx + "px"); wipe.style.setProperty("--y", sy + "px");
    wipe.classList.add("go");
    setTimeout(() => (location.href = it.href), reduce ? 0 : 520);
  }
  addEventListener("pageshow", () => $("wipe").classList.remove("go"));
  addEventListener("pagehide", () => M.store.set("world-pos", JSON.stringify({ x: Math.round(player.x), y: Math.round(player.y) })));

  // panels: quest log + relics
  function togglePanel(id) {
    const p = $(id), open = p.hidden;
    closePanels();
    if (open) { p.hidden = false; renderPanel(id); p.querySelector("button, a")?.focus(); }
  }
  function closePanels() { ["log", "bag"].forEach((id) => ($(id).hidden = true)); }
  addEventListener("keydown", (e) => { if (e.key === "Escape") closePanels(); });
  function renderPanel(id) {
    if (id === "log") {
      const rows = chapters.map((c) => {
        const st = stateOf(c);
        return `<li class="log-row ${st}"><span class="log-ic">${st === "done" ? c.ch.relicIcon : c.icon}</span>
          <span class="log-txt"><b>${esc(c.ch.roman)} · ${esc(c.name)}</b><small>${esc(c.ch.title)} · by ${esc(c.ch.author)}</small></span>
          <span class="log-act"><button class="btn btn-sm btn-ghost" data-go="${esc(c.slug)}">📍 Go</button><a class="btn btn-sm" href="${c.href}">Open</a></span></li>`;
      }).join("") || `<li class="muted">No chapter yet. Teams drop their challenges at the Owl Post Office.</li>`;
      const places = PLACES.map((p) => `<li class="log-row place"><span class="log-ic">${p.icon}</span><span class="log-txt"><b>${esc(p.name)}</b><small>${esc(p.text)}</small></span>
          <span class="log-act"><button class="btn btn-sm btn-ghost" data-go="${p.id}">📍 Go</button><a class="btn btn-sm" href="${p.href}">Open</a></span></li>`).join("");
      $("log-body").innerHTML = `<h3>📜 Chapters</h3><ul class="log-list">${rows}</ul><h3>🏰 Places</h3><ul class="log-list">${places}</ul>
        <p class="flex" style="margin-top:1rem"><button class="btn btn-sm btn-ghost" id="reread">Read the prologue again</button><a class="btn btn-sm btn-ghost" href="/quest">🗺️ Parchment map</a></p>`;
      $("log-body").querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => travelTo(items.find((i) => (i.slug || i.id) === b.dataset.go))));
      $("reread").onclick = () => { closePanels(); M.letter(esc(story.title || "The Prologue"), `<p class="drop-cap">${esc(story.prologue)}</p>`, "📜"); };
    } else {
      const n = chapters.filter((c) => M.quest.has(c.slug)).length;
      $("bag-body").innerHTML = chapters.length
        ? `<p class="muted">${n} of ${chapters.length} relics recovered. Each one relights a corner of the castle.</p><div class="bag-grid">${chapters.map((c) => {
            const ok = M.quest.has(c.slug);
            return `<button class="bag-item ${ok ? "" : "missing"}" data-go="${esc(c.slug)}" title="${ok ? esc(c.ch.relic) : "Not found yet"}"><span>${c.ch.relicIcon}</span><small>${ok ? esc(c.ch.relic) : "???"}</small></button>`;
          }).join("")}</div>`
        : `<p class="muted">Your satchel is empty. No chapter has been written yet.</p>`;
      $("bag-body").querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => travelTo(items.find((i) => i.slug === b.dataset.go))));
    }
  }

  // HUD buttons (added into the shared HUD built by magic.js)
  function addHudButtons() {
    const right = document.querySelector(".hud-right");
    if (!right) return setTimeout(addHudButtons, 30);
    const logBtn = document.createElement("button");
    logBtn.className = "hud-btn"; logBtn.textContent = "🗺️"; logBtn.setAttribute("aria-label", "Quest log (M)"); logBtn.dataset.tip = "Quest log (M)";
    logBtn.onclick = () => togglePanel("log");
    right.prepend(logBtn);
    const bag = right.querySelector(".satchel");
    if (bag) bag.addEventListener("click", (e) => { e.preventDefault(); togglePanel("bag"); });
  }

  // first visit: the title screen
  function intro() {
    const box = $("intro");
    if (M.store.get("world-intro-done")) { box.hidden = true; return false; }
    box.hidden = false;
    $("intro-title").textContent = story.title || "The Night the Castle Went Dark";
    if (story.prologue) M.ink($("intro-text"), story.prologue, { speed: 28 });
    let house = root.dataset.house || "";
    box.querySelectorAll("[data-house]").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.house === house);
      b.onclick = () => { house = b.dataset.house; box.querySelectorAll("[data-house]").forEach((x) => x.setAttribute("aria-pressed", x === b)); if (house) M.setHouse(house); };
    });
    $("intro-name").value = M.store.get("player-name", "");
    M.listen($("intro-listen"), () => story.prologue);
    $("intro-go").onclick = () => {
      const name = $("intro-name").value.trim().slice(0, 24);
      if (name) M.store.set("player-name", name);
      M.stopSay();
      if (M.soundOn) { M.sfx("chime"); M.ambient(true); M.say(`Welcome${name ? ", " + name : ""}. The castle is dark. Follow the beam of light to the first chapter.`); }
      M.store.set("world-intro-done", "1");
      box.classList.add("leaving");
      setTimeout(() => { box.hidden = true; showHint(); }, reduce ? 0 : 600);
      renderPlate();
    };
    setTimeout(() => $("intro-name").focus(), 100);
    return true;
  }
  function showHint() {
    const h = $("hint");
    h.innerHTML = touch
      ? `<b>How to play</b><span>👆 Tap the ground to walk</span><span>✨ Tap a glowing orb to visit it</span><span>👻 Tap the ghost for hints · 🗺️ log lists every place</span>`
      : `<b>How to play</b><span><kbd>W A S D</kbd> / arrows to move · <kbd>Shift</kbd> to run</span><span>🖱️ Click to walk · <kbd>E</kbd> enter / talk · <kbd>F</kbd> cast</span><span><kbd>M</kbd> quest log · <kbd>Ctrl K</kbd> spells · 🔊 sound</span>`;
    h.hidden = false;
    setTimeout(() => h.classList.add("fade"), 11000);
    setTimeout(() => (h.hidden = true), 12500);
  }

  // returning with new relics: their places light up again
  function celebrateReturns() {
    let lit = [];
    try { lit = JSON.parse(M.store.get("world-lit", "[]")) || []; } catch {}
    const fresh = chapters.filter((c) => M.quest.has(c.slug) && !lit.includes(c.slug));
    fresh.forEach((c, i) => setTimeout(() => {
      bursts.push({ x: c.x, y: c.y, t: performance.now() });
      M.toast(`✨ ${c.name} shines again! (${c.ch.relicIcon} ${c.ch.relic})`); M.sfx("chime");
      for (let k = 0; k < 30; k++) sparks.push({ x: c.x, y: c.y - 40, vx: rand(-90, 90), vy: rand(-120, 20), t: performance.now(), life: rand(700, 1200) });
    }, 700 + i * 900));
    M.store.set("world-lit", JSON.stringify(chapters.filter((c) => M.quest.has(c.slug)).map((c) => c.slug)));
    return fresh.length;
  }
  function showEnding(force) {
    if (!chapters.length || chapters.some((c) => !M.quest.has(c.slug))) return;
    if (!force && M.store.get("world-ending")) return;
    M.store.set("world-ending", "1");
    const l = M.letter("Dawn", '<p id="epi" class="drop-cap" style="min-height:10em"></p>', "☀");
    M.ink(document.getElementById("epi"), story.epilogue, { speed: 38 });
    M.celebrate(60);
  }

  // spells cast from the palette
  document.addEventListener("magic:spell", (e) => {
    const n = e.detail;
    if (n === "Lumos") { lumosUntil = performance.now() + 25000; noxUntil = 0; }
    if (n === "Nox") { noxUntil = performance.now() + 12000; lumosUntil = 0; }
  });

  // ---------------------------------------------------------------
  //  MINIMAP (bottom-left, click to walk there)
  // ---------------------------------------------------------------
  const mm = $("minimap"), mctx = mm.getContext("2d");
  const thumb = document.createElement("canvas");
  thumb.width = mm.width; thumb.height = mm.height;
  thumb.getContext("2d").drawImage(world, 0, 0, thumb.width, thumb.height);
  function drawMinimap(t) {
    const k = mm.width / W;
    mctx.drawImage(thumb, 0, 0);
    mctx.fillStyle = `rgba(3,6,22,${0.5 - 0.35 * progress()})`; mctx.fillRect(0, 0, mm.width, mm.height);
    if (trail) {
      mctx.setLineDash([3, 5]); mctx.strokeStyle = "rgba(230,210,150,.55)"; mctx.lineWidth = 2;
      mctx.beginPath(); trail.line.forEach(([x, y], i) => (i ? mctx.lineTo(x * k, y * k) : mctx.moveTo(x * k, y * k))); mctx.stroke(); mctx.setLineDash([]);
    }
    PLACES.forEach((p) => { mctx.fillStyle = "rgba(190,220,255,.85)"; mctx.beginPath(); mctx.arc(p.x * k, p.y * k, 3.5, 0, 7); mctx.fill(); });
    chapters.forEach((c) => {
      const st = stateOf(c);
      mctx.fillStyle = st === "done" ? "#f0c75a" : st === "next" ? "#fff" : "#9d8cff";
      const r = st === "next" ? 6 + Math.sin(t * 4) * 1.5 : 5;
      mctx.beginPath(); mctx.arc(c.x * k, c.y * k, r, 0, 7); mctx.fill();
    });
    mctx.fillStyle = "rgba(225,240,255,.9)"; mctx.beginPath(); mctx.arc(ghost.x * k, ghost.y * k, 3, 0, 7); mctx.fill();
    if (orb.active) { mctx.fillStyle = "#ffd34d"; mctx.beginPath(); mctx.arc(orb.x * k, orb.y * k, 3, 0, 7); mctx.fill(); }
    if (secretFound) { mctx.fillStyle = "#c9b6ff"; mctx.beginPath(); mctx.arc(SECRET.x * k, SECRET.y * k, 4, 0, 7); mctx.fill(); }
    mctx.strokeStyle = "rgba(255,255,255,.7)"; mctx.lineWidth = 2; mctx.strokeRect(cam.x * k, cam.y * k, vw * k, vh * k);
    mctx.fillStyle = "#ffe9a8"; mctx.shadowColor = "#ffd36b"; mctx.shadowBlur = 10;
    mctx.beginPath(); mctx.arc(player.x * k, player.y * k, 5, 0, 7); mctx.fill(); mctx.shadowBlur = 0;
  }
  mm.addEventListener("pointerdown", (e) => {
    const r = mm.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    const it = items.find((i) => Math.hypot(i.x - x, i.y - y) < 60);
    if (it) travelTo(it); else target = { x, y, t: performance.now() };
  });

  // ---------------------------------------------------------------
  //  LOOP
  // ---------------------------------------------------------------
  let last = performance.now(), frames = 0, fpsT = last, fps = 60, tick = 0;
  let loopErrors = 0;
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
    // a drawing error must never freeze the whole game: report it, skip the frame, keep going
    try {
      update(dt, now); draw(now);
      if (tick++ % 4 === 0) drawMinimap(now / 1000);
    } catch (err) {
      if (loopErrors++ < 3) console.warn("World frame skipped:", err);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.setLineDash([]); ctx.shadowBlur = 0;
    }
    frames++; if (now - fpsT > 1000) { fps = frames; frames = 0; fpsT = now; }
    requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------
  //  BOOT
  // ---------------------------------------------------------------
  addHudButtons();
  Promise.all([
    M.api("/api/story").catch(() => story),
    M.api("/api/houses").catch(() => housePoints),
  ]).then(([s, hp]) => {
    story = s; housePoints = hp;
    M.quest.setTotal(story.chapters);
    placeChapters();
    renderPlate();
    const first = intro();
    if (!first) {
      const fresh = celebrateReturns();
      if (!fresh) showEnding(false); else setTimeout(() => showEnding(false), 2500);
    } else M.store.set("world-lit", JSON.stringify(chapters.filter((c) => M.quest.has(c.slug)).map((c) => c.slug)));
    $("world-loading").classList.add("done");
  });
  requestAnimationFrame(loop);

  // for tests and curious wizards
  window.World = {
    get player() { return { x: player.x, y: player.y }; }, get fps() { return fps; }, get near() { return near && (near.slug || near.id); },
    get items() { return items.map((i) => ({ id: i.slug || i.id, kind: i.kind, x: i.x, y: i.y })); },
    travelTo: (id) => travelTo(items.find((i) => (i.slug || i.id) === id)),
    travelToNext: () => { const nx = chapters.find((c) => !M.quest.has(c.slug)); if (nx) travelTo(nx); return !!nx; },
    teleport: (x, y) => { player.x = x; player.y = y; },
    _orb: () => ({ active: orb.active, x: orb.x, y: orb.y }),
  };
})();
