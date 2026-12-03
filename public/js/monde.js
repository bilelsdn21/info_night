// Le jeu : déplacement, lumière, lieux, souvenirs, anomalies.
import { L, H, MUSEE, STATUE, BUREAU, LAC, HORLOGE, peindre, lisser, etat } from "/js/decor.js";

const $ = (id) => document.getElementById(id);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const memo = {
  lire(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const monde = await fetch("/api/monde").then((r) => r.json());
const trouves = new Set(memo.lire("souvenirs", []).filter((id) => monde.souvenirs.some((s) => s.id === id)));
const notees = new Set(memo.lire("anomalies", []));
await document.fonts.load('600 20px "Lexend"').catch(() => {});
const { toile, lumieres, fenetres } = peindre(monde.lieux);

// Défi « Bug dans la matrice ». Le détail est dans le README, à lire après la visite.
const FAUX = { x: 2300, y: 1690 };
const ANOMALIES = [
  { id: "horloge", x: MUSEE.x, y: MUSEE.y, r: 150, t: "L'horloge du musée recule.", i: "Regardez l'heure, au-dessus de l'entrée. Puis regardez encore." },
  { id: "plaque", x: STATUE.x, y: STATUE.y, r: 100, t: "Le 30 février n'existe pas.", i: "On lit rarement les plaques des statues. C'est un tort." },
  { id: "reflet", x: LAC.x, y: LAC.y - LAC.ry, r: 120, t: "Votre reflet n'est pas un robot.", i: "Au bord du lac, côté nord, penchez-vous un peu." },
  { id: "lampe", x: 1880, y: 850, r: 95, t: "Cette lampe éclaire en noir.", i: "Sur le chemin du théâtre, une lampe fait mal son travail." },
  { id: "feuilles", x: 1640, y: 1080, r: 100, t: "Les feuilles montent.", i: "À l'est de la place, l'automne se trompe de sens." },
  { id: "chat", x: 1300, y: 1420, r: 160, t: "Le même chat, deux fois.", i: "Attendez un peu sur la grande allée. Un chat passe. Comptez." },
  { id: "plan", x: FAUX.x, y: FAUX.y, r: 120, t: "Ce lieu n'existe que sur le plan.", i: "Le plan montre six lieux. En avez-vous visité six ?" },
];

// ---------- écran ----------
const cv = $("scene"), g = cv.getContext("2d"), nuit = document.createElement("canvas"), n = nuit.getContext("2d");
let dpr = 1, zoom = 1, vw = 0, vh = 0;
const cam = { x: 0, y: 0 };
function taille() {
  dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  zoom = Math.max(innerWidth < 700 ? 0.78 : 1.08, innerWidth / L, innerHeight / H); vw = innerWidth / zoom; vh = innerHeight / zoom;
  nuit.width = Math.ceil(innerWidth / 2); nuit.height = Math.ceil(innerHeight / 2);
}
addEventListener("resize", taille); taille();

// ---------- joueur ----------
const j = { x: 1300, y: 1560, face: 1, pas: 0, bouge: false, annee: 2026, ...memo.lire("place", {}) };
const gardienne = { x: 1395, y: 1395, genre: "pnj", nom: "La gardienne de nuit", verbe: "Parler" };
const choses = [
  ...monde.lieux.map((l) => ({ ...l, genre: "lieu", verbe: l.projet ? "Entrer" : "Regarder", sous: l.projet ? l.projet.title : "Ce lieu attend son projet" })),
  { id: "musee", genre: "musee", nom: "Le Musée des réussites", verbe: "Entrer", ...MUSEE },
  { id: "statue", genre: "statue", nom: "La statue de l'inventrice", verbe: "Lire la plaque", x: STATUE.x, y: STATUE.y + 24 },
  { id: "bureau", genre: "bureau", nom: "Le Bureau des anomalies", verbe: "Entrer", ...BUREAU },
  gardienne,
];
let but = null, pres = null;
const etincelles = [];
const dansLac = (x, y) => ((x - LAC.x) / (LAC.rx + 4)) ** 2 + ((y - LAC.y) / (LAC.ry + 4)) ** 2 < 1;
const libre = (x, y) => x > 40 && x < L - 40 && y > 60 && y < H - 30 && !dansLac(x, y) && !(Math.abs(x - MUSEE.x) < 285 && y > 420 && y < MUSEE.y - 6);

// ---------- commandes ----------
const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const touches = new Set(), ouvert = () => document.querySelector("dialog[open]");
addEventListener("keydown", (e) => {
  if (ouvert() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (DIR[e.code]) { touches.add(e.code); but = null; e.preventDefault(); }
  else if (e.repeat) return;
  else if (e.code === "KeyE" && pres) agir(pres);
  else if (e.code === "KeyF") signaler();
  else if (e.code === "KeyC") carnet();
});
addEventListener("keyup", (e) => touches.delete(e.code));
addEventListener("blur", () => touches.clear());
cv.addEventListener("click", (e) => {
  const x = cam.x + e.clientX / zoom, y = cam.y + e.clientY / zoom;
  const c = choses.find((c) => Math.abs(c.x - x) < 95 && y < c.y + 30 && y > c.y - 150);
  if (c && c === pres) return agir(c);
  aller(c ? c.x : x, c ? c.y + 26 : y);
});
// le chemin évite le lac et le musée en passant par un point de détour
const traverse = (a, b) => { for (let k = 0; k <= 60; k++) if (!libre(a.x + ((b.x - a.x) * k) / 60, a.y + ((b.y - a.y) * k) / 60)) return true; return false; };
function aller(x, y) {
  const fin = { x, y };
  if (!traverse(j, fin) || !libre(x, y)) return (but = [fin]);
  const relais = [[630, 900], [630, 1190], [1090, 1190], [1090, 890], [970, 700], [970, 360], [1630, 360], [1630, 700]].map(([x, y]) => ({ x, y }));
  let mieux = null, dm = Infinity;
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (const r of relais) {
    if (traverse(j, r)) continue;
    if (!traverse(r, fin)) { const k = d(j, r) + d(r, fin); if (k < dm) { dm = k; mieux = [r, fin]; } }
    else for (const q of relais) if (q !== r && !traverse(r, q) && !traverse(q, fin)) { const k = d(j, r) + d(r, q) + d(q, fin); if (k < dm) { dm = k; mieux = [r, q, fin]; } }
  }
  but = mieux || [fin];
}

// ---------- fenêtres ----------
const carte = $("carte");
function montrer(titre, texte, { sur = "", liens = [], ecouter = false } = {}) {
  $("c-sur").textContent = sur; $("c-sur").hidden = !sur; $("c-titre").textContent = titre; $("c-texte").textContent = texte;
  $("c-ecouter").hidden = !ecouter || !("speechSynthesis" in window);
  $("c-liens").replaceChildren(...liens.map(([t, u]) => { const a = document.createElement("a"); a.href = u; a.textContent = t; a.className = "fort"; return a; }));
  if (!carte.open) carte.showModal();
}
$("c-ecouter").onclick = () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(`${$("c-titre").textContent}. ${$("c-texte").textContent}`); u.lang = "fr-FR"; speechSynthesis.speak(u); };
let suite = null;
carte.addEventListener("close", () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); const f = suite; suite = null; f && f(); });
document.querySelectorAll("[data-fermer]").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
const dire = (t) => { $("annonce").textContent = t; $("annonce").classList.add("vu"); clearTimeout(dire.t); dire.t = setTimeout(() => $("annonce").classList.remove("vu"), 4500); };
const garder = () => memo.ecrire("place", { x: Math.round(j.x), y: Math.round(j.y) });
addEventListener("pagehide", garder);

const paroles = () => {
  const s = monde.souvenirs.find((s) => !trouves.has(s.id)), a = ANOMALIES.find((a) => !notees.has(a.id));
  return [
    s ? `Les lumières qui flottent sont vos souvenirs. Il en reste ${monde.souvenirs.length - trouves.size}. Chacun rallume une fenêtre du musée.` : "Vous avez tout retrouvé. Regardez, le jour se lève.",
    a ? `Entre nous, quelque chose cloche ici. ${a.i}` : "Plus aucune anomalie. C'est presque inquiétant.",
    "Chaque lieu vit à son époque. À l'approche, vous changez aussi. Ne vous en faites pas.",
  ];
};
let tour = 0;
function agir(c) {
  if (c.genre === "lieu") {
    if (c.projet) { garder(); $("voile").classList.add("ferme"); return setTimeout(() => (location.href = c.projet.href), calme ? 0 : 450); }
    return montrer(c.nom, c.texte, { sur: "En chantier", liens: [["Déposer un projet ici", "/depot?lieu=" + c.id]] });
  }
  if (c.genre === "musee") return montrer(c.nom, `${trouves.size} souvenirs sur ${monde.souvenirs.length} sont accrochés. Le musée garde ce que l'Humanité a réussi entre 2006 et 2046.`, { liens: [["Visiter la collection", "/collection"]] });
  if (c.genre === "statue") return montrer("À l'inventrice inconnue", "« Elle n'avait ni diplôme, ni budget, ni permission. » Statue inaugurée le 30 février 2019.", { sur: "Plaque" });
  if (c.genre === "bureau") return montrer(c.nom, notees.size === ANOMALIES.length ? "Dossier clos. Sept anomalies, une seule explication : ce monde est un souvenir, et les souvenirs se trompent. La huitième anomalie, c'est vous. Vous vous rappelez un futur qui n'a pas eu lieu." : `Ce monde est reconstruit de mémoire, et la mémoire fait des erreurs. Quand un détail vous paraît faux, approchez-vous et signalez-le. Dossier : ${notees.size} sur ${ANOMALIES.length}.`);
  montrer(c.nom, paroles()[tour++ % 3], { ecouter: true });
}
$("agir").onclick = () => pres && agir(pres);

function signaler() {
  const a = ANOMALIES.find((a) => !notees.has(a.id) && Math.hypot(a.x - j.x, a.y - j.y) < a.r);
  if (!a) return dire(ANOMALIES.some((a) => Math.hypot(a.x - j.x, a.y - j.y) < a.r) ? "Déjà signalé." : "Rien d'anormal ici. Enfin, rien de plus que d'habitude.");
  notees.add(a.id); memo.ecrire("anomalies", [...notees]); compter(); eclat(j.x, j.y - 30, "255,110,90");
  dire(`Anomalie confirmée. ${a.t}`);
  if (notees.size === ANOMALIES.length) setTimeout(() => dire("Les sept anomalies sont notées. Le Bureau vous attend."), 4700);
}
$("signaler").onclick = signaler;
function ramasser(s) {
  trouves.add(s.id); memo.ecrire("souvenirs", [...trouves]); compter(); but = null; touches.clear(); eclat(s.x, s.y, "255,225,150");
  if (trouves.size === monde.souvenirs.length) suite = () => montrer("Le jour se lève", "Le musée est complet. Entre 2026 et 2046, il reste vingt ans. Ce que vous avez vu n'existe pas encore : quelqu'un doit commencer.", { sur: "2026", liens: [["Visiter la collection", "/collection"]] });
  montrer(s.titre, s.texte, { sur: s.an > 2026 ? `${s.an}, souvenir du futur (imaginé)` : String(s.an), ecouter: true });
}
function compter() { $("n-souvenirs").textContent = `${trouves.size} / ${monde.souvenirs.length}`; $("n-anomalies").textContent = `${notees.size} / ${ANOMALIES.length}`; }
compter();
function eclat(x, y, c) { if (!calme) for (let k = 0; k < 34; k++) etincelles.push({ x, y, a: Math.random() * 6.3, v: 40 + Math.random() * 130, c, t: performance.now() }); }

function carnet() {
  $("liste").replaceChildren(...choses.filter((c) => c.genre !== "statue").map((c) => {
    const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("span");
    b.type = "button"; b.textContent = "Y aller"; b.setAttribute("aria-label", "Aller : " + c.nom); b.onclick = () => { $("carnet").close(); aller(c.x, c.y + 26); };
    s.innerHTML = "<strong></strong><br>"; s.firstChild.textContent = c.nom; s.append(c.sous || ""); li.append(s, b); return li;
  }));
  $("carnet").showModal();
}
$("ouvrir-carnet").onclick = carnet;
if (!memo.lire("accueil", false)) { $("accueil").showModal(); memo.ecrire("accueil", true); }

// ---------- mise à jour ----------
function avancer(dt, t) {
  let dx = 0, dy = 0;
  for (const k of touches) { dx += DIR[k][0]; dy += DIR[k][1]; }
  if (!dx && !dy && but) { dx = but[0].x - j.x; dy = but[0].y - j.y; if (Math.hypot(dx, dy) < 7) { but.shift(); if (!but.length) but = null; dx = dy = 0; } }
  const d = Math.hypot(dx, dy); j.bouge = d > 0;
  if (d) {
    const v = 285 * dt, x = j.x + (dx / d) * v, y = j.y + (dy / d) * v, ox = j.x, oy = j.y;
    if (libre(x, y)) { j.x = x; j.y = y; } else if (libre(x, j.y)) j.x = x; else if (libre(j.x, y)) j.y = y;
    if (Math.hypot(j.x - ox, j.y - oy) < v * 0.1) but = null;
    if (Math.abs(dx) > 1) j.face = dx < 0 ? -1 : 1;
    j.pas += dt * 12;
  }
  // l'époque des lieux proches déteint sur vous
  let vise = 2026;
  for (const l of monde.lieux) if (l.projet) vise += (etat(l) === "passe" ? -20 : 20) * Math.min(1, Math.max(0, 1 - (Math.hypot(l.x - j.x, l.y - j.y) - 130) / 300));
  j.annee += (vise - j.annee) * Math.min(1, dt * 4);
  let p = null, dm = 105;
  for (const c of choses) { const e = Math.hypot(c.x - j.x, c.y - j.y); if (e < dm) { dm = e; p = c; } }
  if (p !== pres) { pres = p; $("invite").hidden = !p; if (p) { $("i-nom").textContent = p.nom; $("i-sous").textContent = p.sous || ""; $("i-verbe").textContent = p.verbe; } }
  const s = monde.souvenirs.find((s) => !trouves.has(s.id) && Math.hypot(s.x - j.x, s.y - j.y) < 42);
  if (s) ramasser(s);
  const k = calme ? 1 : 1 - Math.exp(-dt * 5);
  cam.x += (j.x - vw / 2 - cam.x) * k; cam.y += (j.y - 40 - vh / 2 - cam.y) * k;
  borner();
}
function borner() { cam.x = Math.max(0, Math.min(L - vw, cam.x)); cam.y = Math.max(0, Math.min(H - vh, cam.y)); }
cam.x = j.x - vw / 2; cam.y = j.y - vh / 2; borner();

// ---------- dessin ----------
const r = (c, x, y, w, h, q = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); };
const o = (c, x, y, a, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
const ligne = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
function robot(t) {
  const m = j.annee < 2014 ? 0 : j.annee > 2038 ? 2 : 1, s = j.bouge ? Math.sin(j.pas) : 0;
  g.save(); g.translate(j.x, j.y); o("rgba(0,10,12,.45)", 0, 2, 17, 6); g.scale(j.face, 1); g.translate(0, j.bouge ? -Math.abs(s) * 3 : 0);
  if (m === 0) { o("#1c2326", -9, -5, 6); o("#1c2326", 9, -5, 6); r("#cfc7ae", -15, -35, 30, 28, 3); r("#b5ad94", -15, -15, 30, 8, 2); r("#d9d1b8", -14, -59, 28, 23, 3); r("#16322b", -8, -55, 19, 14, 2); r("#7ff0b0", -3, -51, 3, 5); r("#7ff0b0", 4, -51, 3, 5); ligne("#1c2326", 2, [-8, -59], [-12, -71]); o("#ff6a4d", -12, -72, 3); }
  else if (m === 1) { ligne("#1c2326", 6, [-5, -14], [-5 + s * 7, -1]); ligne("#1c2326", 6, [5, -14], [5 - s * 7, -1]); r("#f07a2b", -12, -40, 24, 28, 8); r("#f7f5ec", -15, -64, 30, 23, 11); r("#14252b", -7, -59, 21, 11, 5); r("#8ff5e0", -2, -56, 4, 5, 2); r("#8ff5e0", 6, -56, 4, 5, 2); ligne("#f7f5ec", 5, [-11, -35], [-16, -22 + s * 4]); ligne("#f7f5ec", 5, [11, -35], [20, -32]); }
  else { const f = calme ? 0 : Math.sin(t / 350) * 4; o("#f4fffb", 0, -38 + f, 15, 20); o("#0f3a35", 4, -42 + f, 9, 7); o("#8ff5e0", 1, -42 + f, 2.5, 3.5); o("#8ff5e0", 8, -42 + f, 2.5, 3.5); g.strokeStyle = "#7ff0cb"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -30 + f, 24, 7, -0.15, 0, 7); g.stroke(); }
  o("#fff3c9", 22, -36, 5); g.restore(); // la lanterne
}
function humain() { // le reflet
  g.save(); g.translate(j.x, j.y + 4); g.scale(j.face, -1); g.globalAlpha = 0.75; ligne("#243b5c", 6, [-4, -16], [-5, -2]); ligne("#243b5c", 6, [4, -16], [6, -2]); r("#c9443c", -10, -42, 20, 28, 6); o("#d9a27e", 0, -51, 9); o("#4b2c20", -1, -56, 10, 7); o("#fff3c9", 18, -36, 4); g.restore();
}
function chat(t) { // deux passages identiques toutes les dix secondes
  for (const retard of [0, 1500]) {
    const u = ((t - retard + 10000) % 10000) / 3200; if (u > 1) continue;
    const x = 1170 + u * 260, y = 1420 - Math.max(0, Math.sin((u - 0.4) * 10)) * (u > 0.4 && u < 0.72 ? 26 : 0), s = Math.sin(u * 46) * 4;
    o("rgba(0,10,12,.4)", x, 1428, 13, 4); ligne("#0c1216", 3, [x - 7, y], [x - 7 + s, y + 8]); ligne("#0c1216", 3, [x + 7, y], [x + 7 - s, y + 8]); o("#0c1216", x, y - 2, 12, 6); o("#0c1216", x + 13, y - 8, 6); ligne("#0c1216", 3, [x - 11, y - 3], [x - 19, y - 15]); o("#ffe27a", x + 15, y - 9, 1.6);
  }
}
const texte = (t, x, y, px, c = "#fff") => { g.font = `600 ${px}px Lexend, sans-serif`; g.textAlign = "center"; g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "rgba(6,18,24,.85)"; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };

function dessiner(t) {
  const s = dpr * zoom, part = trouves.size / monde.souvenirs.length, pouls = calme ? 1 : 0.94 + 0.06 * Math.sin(t / 260);
  const repere = () => g.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
  repere(); g.drawImage(toile, cam.x, cam.y, vw, vh, cam.x, cam.y, vw, vh);
  for (const f of fenetres) {
    if (f.ecran) { // l'écran du cinéma
      const c = f.ecran === "passe" ? ["#e7d3a8", "#b98a5e", "#7c9a8a"] : ["#bff3ff", "#7fd8c8", "#f6b7a0"], k = calme ? 0 : Math.floor(t / 900);
      for (let i = 0; i < 3; i++) r(c[(i + k) % 3], f.x + 18 + i * 98, f.y + 20 + ((i * 37 + k * 23) % 50), 84, 70, 6);
    } else if (!f.seuil || f.seuil <= trouves.size) r(`rgba(${f.c},.95)`, f.x, f.y, f.w, f.h, 2);
  }
  // horloge du musée
  const a = -t / (calme ? 60000 : 3500), hx = HORLOGE.x, hy = HORLOGE.yy; for (let k = 0; k < 12; k++) o("#2b3a38", hx + Math.sin(k / 1.91) * 24, hy + Math.cos(k / 1.91) * 24, 1.8);
  ligne("#2b3a38", 4, [hx, hy], [hx + Math.cos(a / 12 - 1) * 14, hy + Math.sin(a / 12 - 1) * 14]); ligne("#c9443c", 2.5, [hx, hy], [hx + Math.cos(a) * 22, hy + Math.sin(a) * 22]);
  // lac
  g.save(); g.beginPath(); g.ellipse(LAC.x, LAC.y, LAC.rx, LAC.ry, 0, 0, 7); g.clip(); humain();
  for (let k = 0; k < 16; k++) { const x = LAC.x - 160 + ((k * 73) % 320), y = LAC.y - 84 + ((k * 41) % 170); ligne(`rgba(190,235,245,${0.14 + (calme ? 0 : 0.12 * Math.sin(t / 600 + k))})`, 2, [x - 14, y], [x + 14, y]); }
  g.restore();
  if (!calme) for (let k = 0; k < 12; k++) { const u = (t / 5200 + k / 12) % 1; g.globalAlpha = Math.sin(u * 3.14); o(["#e0894a", "#d9b24f", "#b9553d"][k % 3], 1640 + Math.sin(u * 9 + k) * 34, 1095 - u * 125, 5, 3); } g.globalAlpha = 1;
  chat(t);
  // gardienne
  { const { x, y } = gardienne; o("rgba(0,10,12,.4)", x, y + 2, 15, 5); r("#24405e", x - 12, y - 42, 24, 42, [10, 10, 4, 4]); o("#b9805c", x, y - 50, 9); r("#18293d", x - 11, y - 61, 22, 8, 3); o("#fff3c9", x - 17, y - 26, 5); }

  // ---------- nuit, percée de lumières ----------
  n.globalCompositeOperation = "source-over"; n.clearRect(0, 0, nuit.width, nuit.height);
  n.fillStyle = `rgba(5,17,32,${0.8 - 0.55 * part})`; n.fillRect(0, 0, nuit.width, nuit.height); n.globalCompositeOperation = "destination-out";
  const q = zoom / 2;
  const trou = (x, y, ray, a) => { const X = (x - cam.x) * q, Y = (y - cam.y) * q, R = ray * q; if (!(R > 0) || X < -R || Y < -R || X > nuit.width + R || Y > nuit.height + R) return; const d = n.createRadialGradient(X, Y, 0, X, Y, R); d.addColorStop(0, `rgba(0,0,0,${a})`); d.addColorStop(0.5, `rgba(0,0,0,${a * 0.6})`); d.addColorStop(1, "rgba(0,0,0,0)"); n.fillStyle = d; n.fillRect(X - R, Y - R, 2 * R, 2 * R); };
  trou(j.x, j.y - 30, 270 * pouls, 1); trou(gardienne.x, gardienne.y - 25, 90, 0.8);
  const vives = lumieres.filter((l) => !(l.x === 1880 && l.y === 790));
  vives.forEach((l) => trou(l.x, l.y, l.r * 1.45 * pouls, l.a));
  monde.souvenirs.forEach((m) => trouves.has(m.id) || trou(m.x, m.y, 110, 0.9));
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(nuit, 0, 0, cv.width, cv.height); repere();
  g.globalCompositeOperation = "lighter";
  const lueur = (x, y, R, c, a) => { if (x < cam.x - R || x > cam.x + vw + R || y < cam.y - R || y > cam.y + vh + R) return; const d = g.createRadialGradient(x, y, 0, x, y, R); d.addColorStop(0, `rgba(${c},${a})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
  vives.forEach((l) => lueur(l.x, l.y, l.r, l.c, 0.26 * l.a)); g.globalCompositeOperation = "source-over"; robot(t);
  g.globalCompositeOperation = "lighter"; lueur(j.x + 22 * j.face, j.y - 36, 34, "255,225,160", 0.5); g.globalCompositeOperation = "source-over";
  { const d = g.createRadialGradient(1880, 778, 0, 1880, 778, 62); d.addColorStop(0, "rgba(0,4,8,.9)"); d.addColorStop(0.5, "rgba(0,4,8,.6)"); d.addColorStop(1, "rgba(0,4,8,0)"); g.fillStyle = d; g.fillRect(1765, 665, 230, 230); }
  if (part) { const d = g.createLinearGradient(0, cam.y + vh, 0, cam.y); d.addColorStop(0, `rgba(255,150,95,${0.16 * part})`); d.addColorStop(1, "rgba(255,200,150,0)"); g.fillStyle = d; g.fillRect(cam.x, cam.y, vw, vh); }
  // souvenirs
  for (const m of monde.souvenirs) if (!trouves.has(m.id)) {
    const y = m.y - 16 + (calme ? 0 : Math.sin(t / 500 + m.x) * 6), c = m.an > 2026 ? "140,255,215" : "255,210,120";
    lueur(m.x, y, 46, c, 0.55); o(`rgb(${c})`, m.x, y, 9); o("#fff", m.x - 2, y - 2, 4);
  }
  for (let i = etincelles.length; i--;) { const e = etincelles[i], u = Math.max(0, t - e.t) / 1000; if (u > 1) { etincelles.splice(i, 1); continue; } o(`rgba(${e.c},${1 - u})`, e.x + Math.cos(e.a) * e.v * u, e.y + Math.sin(e.a) * e.v * u, 3.5 * (1 - u) + 0.5); }
  for (const c of choses) if (c !== pres && (c.genre === "lieu" || c.genre === "musee" || c.genre === "bureau")) texte(c.nom, c.x, c.y + 44, 17);
  if (but) { const b = but.at(-1); g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.ellipse(b.x, b.y, 15, 7, 0, 0, 7); g.stroke(); }
}

// ---------- plan ----------
const plan = $("plan"), pg = plan.getContext("2d"), k = plan.width / L;
function dessinerPlan() {
  pg.drawImage(toile, 0, 0, plan.width, plan.height); pg.fillStyle = "rgba(5,20,32,.45)"; pg.fillRect(0, 0, plan.width, plan.height);
  const pt = (x, y, c, w) => { pg.fillStyle = c; pg.fillRect(x * k - w / 2, y * k - w / 2, w, w); };
  [...monde.lieux, FAUX].forEach((l) => pt(l.x, l.y, "#fff", 14)); monde.souvenirs.forEach((m) => trouves.has(m.id) || pt(m.x, m.y, "#ffd278", 6));
  pg.fillStyle = "#f07a2b"; pg.beginPath(); pg.arc(j.x * k, j.y * k, 9, 0, 7); pg.fill();
}
plan.onclick = (e) => { const b = plan.getBoundingClientRect(); aller(((e.clientX - b.left) / b.width) * L, ((e.clientY - b.top) / b.height) * H); };

let avant = performance.now(), im = 0, an = 0;
function image(t) {
  const dt = Math.min(0.05, Math.max(0, t - avant) / 1000); avant = t;
  if (!ouvert()) avancer(dt, t);
  dessiner(t); if (im++ % 10 === 0) dessinerPlan();
  const v = Math.round(j.annee); if (v !== an) { an = v; const a = $("annee"); a.textContent = v; a.style.fontVariationSettings = `"YEAR" ${v}`; document.body.dataset.epoque = v < 2016 ? "passe" : v > 2036 ? "futur" : ""; }
  requestAnimationFrame(image);
}
requestAnimationFrame(image);
addEventListener("pageshow", () => $("voile").classList.remove("ferme"));
document.body.classList.add("pret");
window.Monde = { j, aller, choses, souvenirs: monde.souvenirs, ANOMALIES, pres: () => pres?.id, but: () => but }; // pour les tests
