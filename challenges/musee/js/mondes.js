// Le musée traverse quatre mondes, comme le reste des « Nuits de 2026 » : on change d'époque en marchant.
import * as T from "../vendor/three.module.min.js";

export const BORNES = [-74, -35.7, -1.7, 32.3, 74]; // 2006, 2016, 2026, 2036, 2046
export const PHRASES = [-56, -19, 7, 24, 54]; // place des phrases du mur
export const zone = (x) => (x < BORNES[1] ? 0 : x < BORNES[2] ? 1 : x < BORNES[3] ? 2 : 3);
export const MONDES = [
  { police: '"Jersey 10"', texte: "#fffbe8", mur: "#fff6dc", ciel: "#8fd0f5", hemi: ["#ffffff", "#8a7a50", 2.1], soleil: ["#fff0c8", 2.3], nuit: 0, tapis: ["#4f9a3c", "#c2603f", "#3f7fc4", "#b98548", "#7c8894"] },
  { police: '"Fredoka"', texte: "#ffffff", mur: "#ffffff", ciel: "#1c0f3f", hemi: ["#d9c2ff", "#5a1f6a", 1.7], soleil: ["#ff9fd6", 1.6], nuit: 1, tapis: ["#6a2390", "#b02470", "#2747a8", "#4a2fa6", "#1f7590"] },
  { police: '"Exo 2"', texte: "#12304e", mur: "#12304e", ciel: "#0b3450", hemi: ["#e2f8ff", "#2f6f80", 1.9], soleil: ["#d5fbff", 1.7], nuit: 1, tapis: ["#a9dcea", "#c6d2ff", "#a8ecd8", "#dcecf5", "#9fc6ea"] },
  { police: '"Quicksand"', texte: "#0f4a38", mur: "#0f4a38", ciel: "#ffd3e2", hemi: ["#fff4f8", "#8fd0b0", 2.1], soleil: ["#fff3d6", 2.1], nuit: 0, tapis: ["#ffc2d8", "#b9ecc9", "#ffe7a8", "#d9c6ff", "#aee8e0"] },
];

const ech = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const au = (n = 1, b = 0) => b + Math.random() * n;
const rond = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

// motif discret des tapis : la couleur vient du matériau
export const motifs = (toile) => [
  toile(128, 128, (g) => { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) ech(g, (a + b) % 2 ? "#fff" : "#e4e4e4", a * 32, b * 32, 32, 32); }, 10, 3),
  toile(128, 128, (g) => { ech(g, "#e2e2e2", 0, 0, 128, 128); ech(g, "#fff", 0, 0, 128, 4); ech(g, "#fff", 0, 0, 4, 128); }, 9, 3),
  toile(128, 128, (g) => { ech(g, "#fff", 0, 0, 128, 128); g.strokeStyle = "#d3e4ee"; g.lineWidth = 3; for (const [x, y] of [[0, 0], [64, 64], [128, 0], [0, 128], [128, 128]]) { g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(x + Math.cos(k * 1.0472) * 42, y + Math.sin(k * 1.0472) * 42); g.stroke(); } }, 10, 3),
  toile(256, 256, (g) => { ech(g, "#fff", 0, 0, 256, 256); for (let k = 0; k < 34; k++) { g.fillStyle = k % 2 ? "#eadfe6" : "#e3f0e6"; g.beginPath(); g.ellipse(au(256), au(256), 8, 4, au(6), 0, 7); g.fill(); } }, 5, 2),
];

export function batir({ scene, toile, calme }) {
  const bouge = []; // ce qui s'anime : (t) => …
  const mat = (c, e) => new T.MeshStandardMaterial({ color: c, roughness: 0.75, emissive: e || "#000", emissiveIntensity: e ? 0.9 : 0 });
  const mesh = (geo, m, x, y, z, p = scene, ombre = false) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = ombre; p.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), sph = (r) => new T.SphereGeometry(r, 20, 14), cyl = (a, b, h, s = 16) => new T.CylinderGeometry(a, b, h, s);

  // ---------- les sols et les murs ----------
  const sols = [
    (g) => { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { ech(g, (a + b) % 2 ? "#83bd4f" : "#76ae45", a * 64, b * 64, 64, 64); for (let k = 0; k < 5; k++) ech(g, "#5f9838", a * 64 + Math.floor(au(7)) * 8, b * 64 + Math.floor(au(7)) * 8, 8, 8); } },
    (g) => { ech(g, "#1a1038", 0, 0, 256, 256); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) ech(g, (a + b) % 2 ? "#23154a" : "#1d1140", a * 64 + 2, b * 64 + 2, 60, 60); ech(g, "#ff3f9a", 0, 0, 256, 3); ech(g, "#5fe3ff", 0, 0, 3, 256); },
    (g) => { ech(g, "#6f95a8", 0, 0, 256, 256); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) ech(g, "#83a9bb", a * 128 + 4, b * 128 + 4, 120, 120); ech(g, "#8ff8ee", 126, 0, 4, 256); },
    (g) => { ech(g, "#8fdcb6", 0, 0, 256, 256); for (let k = 0; k < 60; k++) { ech(g, "#6fc79d", au(256), au(256), 3, 9); if (k % 2) rond(g, ["#fff", "#ff8fbd", "#ffe08a", "#cda6ff"][k % 4], au(256), au(256), 4); } },
  ];
  const murs = [
    (g) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const c = b < 1 ? "#6fae40" : b < 2 ? "#9c6a3c" : ["#b9764c", "#a9663f", "#c4835a"][(a * 3 + b * 5) % 3]; ech(g, c, a * 32, b * 32, 32, 32); ech(g, "rgba(255,255,255,.2)", a * 32, b * 32, 32, 4); ech(g, "rgba(0,0,0,.2)", a * 32, b * 32 + 28, 32, 4); } },
    (g) => { ech(g, "#2a1758", 0, 0, 256, 256); for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) ech(g, au() < 0.3 ? ["#ff5fa8", "#5fe3ff", "#ffd35f"][Math.floor(au(2.99))] : "#1c0f3f", a * 32 + 8, 18 + b * 28, 16, 16); ech(g, "#ff3f9a", 0, 0, 256, 7); },
    (g) => { ech(g, "#dcebf3", 0, 0, 256, 256); for (let a = 0; a < 2; a++) { ech(g, "#2f6fd0", a * 128 + 8, 14, 112, 44); for (let k = 1; k < 5; k++) ech(g, "#79b4ff", a * 128 + 8 + k * 22, 14, 2, 44); ech(g, "#b5ccd9", a * 128, 0, 3, 256); } ech(g, "#6ff5e4", 0, 66, 256, 5); },
    (g) => { ech(g, "#c9f0d8", 0, 0, 256, 256); for (let k = 0; k < 150; k++) rond(g, ["#58bd94", "#7fdcb2", "#a4ecc2"][k % 3], au(256), au(90), au(12, 8)); for (let k = 0; k < 26; k++) rond(g, ["#ff8fbd", "#fff", "#ffe08a"][k % 3], au(256), au(90), 6); },
  ];
  for (let i = 0; i < 4; i++) {
    const a = i ? BORNES[i] : -130, b = i < 3 ? BORNES[i + 1] : 130, l = b - a, x = (a + b) / 2;
    const s = mesh(new T.PlaneGeometry(l, 150), new T.MeshStandardMaterial({ map: toile(256, 256, sols[i], l / 8, 150 / 8), roughness: i === 1 ? 0.35 : 0.95 }), x, 0, 5); s.rotation.x = -Math.PI / 2; s.receiveShadow = true;
    const t = toile(256, 256, murs[i], l / 5, 1), m = new T.MeshStandardMaterial({ map: t, roughness: 0.9 }); if (i === 1) { m.emissiveMap = t; m.emissive.set("#ffffff"); m.emissiveIntensity = 0.75; }
    mesh(box(l, 5, 1), m, x, 2.5, -30).receiveShadow = true;
  }
  // les portes du temps, entre deux mondes
  const portes = ["#ff3f9a", "#6ff5e4", "#ff8fbd"].map((c) => new T.MeshBasicMaterial({ color: c }));
  for (let k = 0; k < 3; k++) {
    const raie = mesh(new T.PlaneGeometry(0.5, 64), portes[k], BORNES[k + 1], 0.05, 2); raie.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 5; i++) { const o = mesh(new T.TorusGeometry(4.7, 0.16, 10, 40, Math.PI), portes[k], BORNES[k + 1], 0, (i - 2) * 11); o.rotation.y = Math.PI / 2; }
  }

  // ---------- ce qui pousse le long du mur, et l'horizon ----------
  const tronc = mat("#7a5230"), feuille = [mat("#4f9a3c"), mat("#e08a32")], blanc = mat("#f1f8fb"), panneau = mat("#2f6fd0"), ecorce = mat("#e8d5c4"), fleurs = [mat("#ff9dc4"), mat("#7fdcb2"), mat("#cda6ff")];
  const neon = ["#ff3f9a", "#5fe3ff", "#ffd35f"].map((c) => mat(c, c)), sombre = mat("#1a1038"), lueur = mat("#8ff8ee", "#6ff5e4");
  for (let x = -71, n = 0; x < 74; x += 4.6, n++) {
    if (PHRASES.some((p) => Math.abs(p - x) < 9.6)) continue;
    const z = -26.6, i = zone(x), g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    if (i === 0) { mesh(box(0.8, 2.4, 0.8), tronc, 0, 1.2, 0, g); mesh(box(3, 2.6, 2.6), feuille[n % 2], 0, 3.6, 0, g, true); }
    if (i === 1) { mesh(cyl(0.12, 0.12, 4.4), sombre, 0, 2.2, 0, g); mesh(box(2.6, 1.7, 0.2), sombre, 0, 4.6, 0, g); mesh(box(2.2, 1.3, 0.24), neon[n % 3], 0, 4.6, 0, g); }
    if (i === 2) { mesh(cyl(0.12, 0.18, 4.2), blanc, 0, 2.1, 0, g); mesh(new T.ConeGeometry(1.9, 0.8, 8), panneau, 0, 4.5, 0, g, true).rotation.x = Math.PI; mesh(sph(0.22), lueur, 0, 3.9, 0, g); }
    if (i === 3) { mesh(cyl(0.2, 0.3, 2.6), ecorce, 0, 1.3, 0, g); for (const [a, b, r] of [[-0.9, 3, 1.1], [0.9, 3, 1.1], [0, 4, 1.4]]) mesh(sph(r), fleurs[n % 3], a, b, 0, g, true); }
  }
  const fenetres = toile(128, 256, (g) => { ech(g, "#24104c", 0, 0, 128, 256); for (let a = 0; a < 6; a++) for (let b = 0; b < 14; b++) if (au() < 0.4) ech(g, ["#ff5fa8", "#5fe3ff", "#ffd35f"][Math.floor(au(2.99))], a * 21 + 5, b * 18 + 5, 10, 9); });
  for (let x = -112; x < 114; x += 9) {
    const i = zone(x), h = 17 + Math.abs(Math.sin(x * 1.7)) * 15, z = -50;
    if (i === 0) { const t = Math.round((h * 0.75) / 3) * 3; mesh(box(9, t, 9), mat("#8a6238"), x, t / 2, z); mesh(box(9, 1.5, 9), mat("#78b147"), x, t + 0.7, z); }
    if (i === 1) mesh(box(7, h, 6), new T.MeshBasicMaterial({ map: fenetres }), x, h / 2, z);
    if (i === 2) { mesh(new T.CapsuleGeometry(2.4, h, 6, 16), mat("#b7d3e0", "#2f5a70"), x, h / 2, z); mesh(cyl(4.4, 3, 0.5, 20), panneau, x, h + 4, z); }
    if (i === 3) { mesh(cyl(0.7, 1.2, h * 0.7), ecorce, x, h * 0.35, z); mesh(sph(5.6), fleurs[Math.abs(Math.round(x / 9)) % 3], x, h * 0.8, z); }
  }

  // ---------- ce qui flotte ----------
  const coeur = new T.Shape(); coeur.moveTo(0, -0.7); coeur.bezierCurveTo(-1.4, 0.3, -0.7, 1.2, 0, 0.5); coeur.bezierCurveTo(0.7, 1.2, 1.4, 0.3, 0, -0.7);
  const geoCoeur = new T.ShapeGeometry(coeur), petale = new T.CircleGeometry(0.28, 8), nuage = new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.85 });
  const roses = ["#ff8fbd", "#ffffff", "#ffc2da"].map((c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
  const flotter = (x0, l, n, faire, haut = 0) => { for (let k = 0; k < n; k++) { const g = new T.Group(); faire(g, k); scene.add(g); const z = haut ? -25 - (k % 3) * 3 : -24 + ((k * 17) % 60), y = haut || 5 + ((k * 7) % 5), x = (k * 0.618 % 1) * l; bouge.push((t) => g.position.set(x0 + ((x + t * (0.25 + (k % 3) * 0.15)) % l), y + Math.sin(t * 0.8 + k) * 0.4, z)); g.userData.k = k; } };
  flotter(-74, 36, 7, (g) => { mesh(box(4, 1, 2), nuage, 0, 0, 0, g); mesh(box(2, 0.8, 1.6), nuage, 0.2, 0.8, 0, g); }, 9.5);
  flotter(-35, 32, 16, (g, k) => { const s = 0.4 + (k % 3) * 0.2; mesh(geoCoeur, new T.MeshBasicMaterial({ color: k % 2 ? "#ff5fa8" : "#b98bff", side: T.DoubleSide, transparent: true, opacity: 0.85 }), 0, 0, 0, g).scale.setScalar(s); bouge.push((t) => (g.rotation.y = Math.sin(t + k) * 0.6)); });
  flotter(-1, 32, 8, (g) => { mesh(box(1, 0.4, 0.7), blanc, 0, 0, 0, g); mesh(sph(0.14), lueur, 0, -0.3, 0, g); for (const a of [-0.8, 0.8]) { const h = mesh(box(1, 0.05, 0.14), panneau, a, 0.3, 0, g); bouge.push((t) => (h.rotation.y = t * 22)); } });
  for (let k = 0; k < 60; k++) { const p = mesh(petale, roses[k % 3], 0, 0, 0), x = 33 + (k * 0.618 % 1) * 41, z = -26 + ((k * 23) % 66); bouge.push((t) => { p.position.set(x + Math.sin(t * 0.7 + k) * 1.4, 10 - ((t * 0.7 + k * 1.3) % 10), z); p.rotation.set(t + k, t * 0.6, 0); }); }
  { // la baleine volante de 2046
    const b = new T.Group(), bleu = mat("#8c9bd8"), clair = mat("#dfe6ff"); scene.add(b); mesh(sph(1), bleu, 0, 0, 0, b).scale.set(3.4, 1.35, 1.5); mesh(sph(1), clair, 0.5, -0.55, 0, b).scale.set(2.5, 0.9, 1.3);
    const q = new T.Group(); q.position.x = -3.1; b.add(q); mesh(sph(1), bleu, -0.7, 0, 0, q).scale.set(1.2, 0.35, 0.4); for (const s of [-1, 1]) { const n = mesh(sph(1), bleu, -1.7, 0, s * 0.8, q); n.scale.set(0.5, 0.14, 1); n.rotation.y = s * 0.5; mesh(sph(0.11), mat("#26305c"), 2.6, 0.15, s * 0.95, b); }
    for (const [x, c] of [[-0.6, "#ff8fbd"], [0.2, "#fff"], [0.9, "#ffe08a"]]) mesh(sph(0.3), mat(c), x, 1.4, 0, b);
    bouge.push((t) => { b.position.set(53 + Math.cos(t * 0.16) * 18, 8.5 + Math.sin(t * 0.6) * 0.8, -17 + Math.sin(t * 0.16) * 6); b.rotation.y = -t * 0.16 - Math.PI / 2; q.rotation.z = Math.sin(t * 2) * 0.25; });
  }
  bouge.forEach((f) => f(20));
  return (t) => { if (!calme) for (const f of bouge) f(20 + t / 1000); };
}
