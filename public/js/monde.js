// Le jeu : déplacement, lumière, lieux, souvenirs, anomalies.
import { PHRASES, autres, rejoindre, renommer, parler, glisser } from "/js/ensemble.js";
import { L, H, MUSEE, STATUE, BUREAU, LAC, HORLOGE, NUAGE, peindre } from "/js/decor.js";
import { PAYSAGES } from "/js/paysages.js";
import { ciel } from "/js/ciel.js";
import { demo } from "/js/arcade.js";
import { guide } from "/js/guide.js";
import { sableMouvant, ventDesert } from "/js/desert.js";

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
// quatre mondes sur le même plan : M est celui de l'année choisie. Chacun est peint la première fois qu'on y entre
const mondeDe = (an) => Math.min(3, Math.floor((an - 2006) / 10));
const peints = [];
let M = mondeDe(memo.lire("an", 2026)), pays = PAYSAGES[M], bascule = null;
let { toile, lumieres, fenetres, moulins, chemins, masque } = (peints[M] = peindre(monde.lieux, M));
function changerMonde(m) {
  if (m === M) return;
  const avant = toile; M = m; pays = PAYSAGES[m];
  ({ toile, lumieres, fenetres, moulins, masque } = peints[m] ||= peindre(monde.lieux, m));
  if (!calme) bascule = { toile: avant, t: performance.now() }; // le nouveau monde s'étend en cercle autour de vous
}

// Défi « Bug dans la matrice ». Le détail est dans le README, à lire après la visite.
const FAUX = { x: 2300, y: 1690 };
const ANOMALIES = [
  { id: "horloge", x: MUSEE.x, y: MUSEE.y, r: 150, t: "L'horloge du musée recule.", i: "Regardez l'heure, au-dessus de l'entrée. Puis regardez encore." },
  { id: "plaque", x: STATUE.x, y: STATUE.y, r: 100, t: "Le 30 février n'existe pas.", i: "On lit rarement les plaques des statues. C'est un tort." },
  { id: "reflet", x: LAC.x, y: LAC.y - LAC.ry, r: 120, t: "Votre reflet n'est pas un robot.", i: "Au bord du lac, côté nord, penchez-vous un peu." },
  { id: "lampe", x: 1880, y: 850, r: 95, t: "Cette lampe éclaire en noir.", i: "Sur le chemin du théâtre, une lampe fait mal son travail." },
  { id: "feuilles", x: 1640, y: 1080, r: 100, t: "Les feuilles montent.", i: "À l'est de la place, l'automne se trompe de sens." },
  { id: "chat", x: 1300, y: 1420, r: 160, t: "Le même chat, deux fois.", i: "Attendez un peu sur la grande allée. Un chat passe. Comptez." },
  { id: "plan", x: FAUX.x, y: FAUX.y, r: 120, t: "Ce lieu n'existe que sur le plan.", i: "Le plan montre sept lieux. En avez-vous visité sept ?" },
];

// ---------- écran ----------
const cv = $("scene");
let g = cv.getContext("2d");
const nuit = document.createElement("canvas"), n = nuit.getContext("2d");
let dpr = 1, zoom = 1, vw = 0, vh = 0;
const cam = { x: 0, y: 0 };
let K = 1; // en 2006, gros pixels et gros caractères
function taille() {
  const pixels = document.body.dataset.perso === "0"; K = pixels ? 1.3 : 1;
  dpr = pixels ? 0.5 : Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  zoom = Math.max(innerWidth < 700 ? 0.78 : 1.08, innerWidth / L, innerHeight / H); vw = innerWidth / zoom; vh = innerHeight / zoom;
  nuit.width = Math.ceil(innerWidth / 2); nuit.height = Math.ceil(innerHeight / 2);
}
addEventListener("resize", taille); taille();

// ---------- joueur ----------
const j = { x: 1130 + Math.random() * 340, y: 1530 + Math.random() * 70, // chacun arrive à un endroit différent
  face: 1, pas: 0, bouge: false, annee: 2026, ...memo.lire("place", {}) };
// votre prénom et votre couleur, visibles par les autres
const profil = { nom: memo.lire("prenom", "") || "Visiteur", coul: memo.lire("couleur", "#f07a2b"), an: memo.lire("an", 2026) };
// un personnage par décennie : on choisit l'année où l'on veut vivre
const PERSOS = [
  { nom: "Cube", de: 2006, a: 2015, dit: "Rame un peu, n'oublie rien." },
  { nom: "Bulle", de: 2016, a: 2025, dit: "Toujours un casque sur les oreilles." },
  { nom: "Écho", de: 2026, a: 2035, dit: "Pose plus de questions qu'il n'en reçoit." },
  { nom: "Pousse", de: 2036, a: 2046, dit: "Ne touche plus terre, mais l'arrose." },
];
const modeleDe = mondeDe;
// chaque personnage voit le monde avec les yeux de son époque (styles dans monde.css)
function habiller(m) { changerMonde(m); if (document.body.dataset.perso !== String(m)) { document.body.dataset.perso = m; taille(); } }
// et laisse derrière lui la trace de son époque
const traces = [];
function tracer(t) {
  for (const p of [j, ...autres.values()]) {
    if (p.tx === undefined || Math.hypot(p.x - p.tx, p.y - p.ty) > 400) { p.tx = p.x; p.ty = p.y; }
    if (Math.hypot(p.x - p.tx, p.y - p.ty) > 27) { traces.push({ x: p.x + (traces.length % 2 ? 7 : -7), y: p.y + 2, m: modeleDe(p === j ? profil.an : p.an), c: p.coul, t, s: traces.length }); p.tx = p.x; p.ty = p.y; if (traces.length > 260) traces.shift(); }
  }
  for (const q of traces) {
    const u = Math.max(0, t - q.t) / 3200; if (u > 1) continue;
    g.globalAlpha = Math.min(1, (1 - u) * 1.6);
    if (q.m === 0) { r(q.c, q.x - 5, q.y - 5, 8, 8); r("#fff", q.x + 4, q.y - 11, 4, 4); }                                                   // pixels
    else if (q.m === 1) { const y = q.y - u * 46, a = 4 + (q.s % 3) * 2; o(q.c, q.x + Math.sin(u * 9 + q.s) * 6, y, a); o("#fff", q.x + Math.sin(u * 9 + q.s) * 6 - a / 3, y - a / 3, a / 3); } // bulles
    else if (q.m === 2) { g.strokeStyle = q.c; g.lineWidth = 2.5; g.beginPath(); g.ellipse(q.x, q.y, 4 + u * 24, 2 + u * 11, 0, 0, 7); g.stroke(); }                                          // ondes
    else { const h = Math.min(1, u * 5) * 13; ligne("#63cf98", 2.5, [q.x, q.y], [q.x, q.y - h]); o("#8ff5c0", q.x - 4, q.y - h * 0.6, 4, 2); o(q.c, q.x, q.y - h, 3 * Math.min(1, u * 5)); }     // fleurs
  }
  g.globalAlpha = 1;
}
Object.assign(j, { coul: profil.coul, annee: profil.an, x: Math.min(L - 130, Math.max(130, j.x)), y: Math.min(H - 55, Math.max(185, j.y)) });
const gardienne = { x: 1395, y: 1395, genre: "pnj", nom: "La gardienne de nuit", verbe: "Parler" };
const choses = [
  ...monde.lieux.map((l) => ({ ...l, genre: "lieu", verbe: l.projet ? "Entrer" : "Regarder", sous: l.projet ? l.projet.title : "Ce lieu attend son projet" })),
  { id: "musee", genre: "musee", nom: "Le Musée des réussites", verbe: "Entrer", sous: "Archibald vous attend", ...MUSEE },
  { id: "statue", genre: "statue", nom: "La statue de l'inventrice", verbe: "Lire la plaque", x: STATUE.x, y: STATUE.y + 24 },
  { id: "bureau", genre: "bureau", nom: "Le Bureau des anomalies", verbe: "Entrer", ...BUREAU },
  gardienne,
  { id: "nuage", genre: "nuage", nom: "Le Nuage", verbe: "Tomber dedans", sous: "Il a avalé tout un musée", x: NUAGE.x, y: NUAGE.y },
];
const film = new Image(); film.src = "/cinema.jpg"; // les images du film, sur l'écran du cinéma
const apaise = memo.lire("multivers", false);

// ---------- tout ce qui vit ----------
const eparpille = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const DITS = ["Vous avez vu le nuage ? Il a mangé mon vélo.", "Je jurerais avoir déjà croisé ce chat.", "Le théâtre ? On m'y a demandé si j'étais humain.", "En 2046, on ne dit plus « bonne nuit ». On dit « bon début ».", "Le dernier train repart toujours. C'est l'avant-dernier qui m'inquiète.", "Ce musée était éteint, hier.", "Mon ombre est en retard, ce soir.", "Il paraît que tout ça est un souvenir. Le vôtre."];
const passants = eparpille(8, (i) => { const c = chemins[[0, 2, 3, 4, 5, 0, 3, 2][i]]; return { c, u: ((i * 0.37) % 1) * (c.length - 1), sens: i % 2 ? 1 : -1, v: 2.6 + (i % 3), coul: ["#3f7fd0", "#c9443c", "#2f9d78", "#e0b03a", "#8a62c4", "#d9778f", "#4aa7b8", "#b8663a"][i], dit: DITS[i], x: 0, y: 0, face: 1 }; });
const lucioles = eparpille(70, () => ({ x: Math.random() * L, y: Math.random() * H, p: Math.random() * 9 }));
const drones = eparpille(5, (i) => ({ p: i * 1.7, rx: 500 + i * 120, ry: 260 + i * 70, v: 0.05 + i * 0.012 }));
const cometes = [];
const duvet = document.createElement("canvas"); duvet.width = duvet.height = 128; // une touffe de nuage
{ const c = duvet.getContext("2d"), d = c.createRadialGradient(64, 64, 4, 64, 64, 64); d.addColorStop(0, "rgba(255,255,255,1)"); d.addColorStop(0.45, "rgba(255,255,255,.7)"); d.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = d; c.fillRect(0, 0, 128, 128); }
const teinter = (coul) => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.drawImage(duvet, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = coul; x.fillRect(0, 0, 128, 128); return c; };
const DUVETS = (apaise ? ["#c9d8ea", "#e8eff7", "#f7fbff"] : ["#3b3566", "#6a5aa8", "#a99be0"]).map(teinter), BRUME = teinter("#a9c8d2");
let chute = 0;
let but = null, pres = null;
const etincelles = [];
const dansLac = (x, y) => ((x - LAC.x) / (LAC.rx + 4)) ** 2 + ((y - LAC.y) / (LAC.ry + 4)) ** 2 < 1;
const libre = (x, y) => x > 125 && x < L - 125 && y > 180 && y < H - 50 && !dansLac(x, y) && !(Math.abs(x - MUSEE.x) < 285 && y > 420 && y < MUSEE.y - 6);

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
  else if (e.code === "KeyP") changer();
  else if (e.code === "KeyG") ouvrirGuide();
  else if (/^Digit[1-5]$/.test(e.code)) lancer(+e.code[5] - 1);
});
addEventListener("keyup", (e) => touches.delete(e.code));
addEventListener("blur", () => touches.clear());
cv.addEventListener("click", (e) => {
  const x = cam.x + e.clientX / zoom, y = cam.y + e.clientY / zoom;
  const c = choses.find((c) => Math.abs(c.x - x) < 95 && y < c.y + 30 && y > c.y - 150);
  if (c && c === pres) return agir(c);
  aller(c ? c.x : x, c ? c.y + 26 : y);
});
// le chemin évite le lac, le musée et (sauf si on y va) le nuage en passant par un point de détour
let versNuage = false;
const traverse = (a, b) => { for (let k = 0; k <= 60; k++) { const x = a.x + ((b.x - a.x) * k) / 60, y = a.y + ((b.y - a.y) * k) / 60; if (!libre(x, y) || (!versNuage && Math.hypot(x - NUAGE.x, y - NUAGE.y) < 140)) return true; } return false; };
function aller(x, y) {
  const fin = { x, y };
  versNuage = Math.hypot(x - NUAGE.x, y - NUAGE.y) < 140;
  if (!traverse(j, fin) || !libre(x, y)) return (but = [fin]);
  const relais = [[630, 900], [630, 1190], [1090, 1190], [1090, 890], [970, 700], [970, 360], [1630, 360], [1630, 700], [690, 1470], [930, 1580], [440, 1600]].map(([x, y]) => ({ x, y }));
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
const garder = () => chute || memo.ecrire("place", { x: Math.round(j.x), y: Math.round(j.y) });
addEventListener("pagehide", garder);

const paroles = () => {
  const s = monde.souvenirs.find((s) => !trouves.has(s.id)), a = ANOMALIES.find((a) => !notees.has(a.id));
  return [
    s ? `Les lumières qui flottent sont vos souvenirs. Il en reste ${monde.souvenirs.length - trouves.size}. Chacun rallume une fenêtre du musée.` : "Vous avez tout retrouvé. Regardez, le jour se lève.",
    a ? `Entre nous, quelque chose cloche ici. ${a.i}` : "Plus aucune anomalie. C'est presque inquiétant.",
    "Vous avez choisi votre année, et le monde a suivi. Changez de personnage : ce sera le même endroit, dix ans plus tard.",
  ];
};
let tour = 0;
function tomberDansNuage(t) {
  if (chute) return;
  chute = t; but = null; touches.clear(); memo.ecrire("place", { x: NUAGE.x + 340, y: NUAGE.y - 170 });
  setTimeout(() => $("voile").classList.add("ferme"), calme ? 0 : 900);
  setTimeout(() => (location.href = "/c/bug-dans-la-matrice/"), calme ? 200 : 1350);
}
function agir(c) {
  if (c.genre === "nuage") return tomberDansNuage(performance.now());
  if (c.genre === "lieu") {
    if (c.projet) { garder(); $("voile").classList.add("ferme"); return setTimeout(() => (location.href = c.projet.href), calme ? 0 : 450); }
    return montrer(c.nom, c.texte, { sur: "En chantier", liens: [["Déposer un projet ici", "/depot?lieu=" + c.id]] });
  }
  if (c.genre === "musee") { garder(); $("voile").classList.add("ferme"); return setTimeout(() => (location.href = "/c/musee/"), calme ? 0 : 450); }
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
  // le souvenir s'envole vers sa fenêtre du musée
  const n = trouves.size, fini = n === monde.souvenirs.length;
  suite = () => { if (!calme) cometes.push({ x: s.x, y: s.y - 20, f: fenetres.find((f) => f.seuil === n), t: performance.now() }); if (fini) montrer("Le jour se lève", "Le musée est complet. Entre 2026 et 2046, il reste vingt ans. Ce que vous avez vu n'existe pas encore : quelqu'un doit commencer.", { sur: "2026", liens: [["Visiter la collection", "/collection"]] }); };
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
  // rejoindre quelqu'un
  $("liste").prepend(...[...autres.values()].map((a) => {
    const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("strong");
    s.textContent = a.nom; b.type = "button"; b.textContent = "Rejoindre"; b.setAttribute("aria-label", "Rejoindre " + a.nom); b.onclick = () => { $("carnet").close(); aller(a.vx + 62, a.vy + 4); }; li.append(s, b); return li;
  }));
  $("carnet").showModal();
}
$("ouvrir-carnet").onclick = carnet;
$("prenom").value = memo.lire("prenom", "");
// les portraits et le curseur des années
PERSOS.forEach((p, i) => {
  const b = document.createElement("button"), c = document.createElement("canvas"), n = document.createElement("strong"), d = document.createElement("span");
  b.type = "button"; c.width = 150; c.height = 170; n.textContent = p.nom; d.textContent = `${p.de}–${p.a}`; b.append(c, n, d);
  b.onclick = () => { $("an").value = Math.round((p.de + p.a) / 2); choisir(); }; $("persos").append(b);
});
function choisir() {
  const an = +$("an").value, m = modeleDe(an), coul = document.querySelector("[name=couleur]:checked").value;
  habiller(m); profil.an = an;
  $("an-lu").textContent = an; $("an-lu").style.fontVariationSettings = `"YEAR" ${an}`; $("an").setAttribute("aria-valuetext", `${an}, ${PERSOS[m].nom}`); $("perso-dit").textContent = `${PERSOS[m].nom}. ${PERSOS[m].dit}`;
  [...$("persos").children].forEach((b, i) => {
    b.setAttribute("aria-pressed", i === m); const ecran = g; g = b.firstChild.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 150, 170); g.setTransform(1.75, 0, 0, 1.75, 70, 150);
    robot(0, { x: 0, y: 0, face: 1, pas: 0, bouge: false, annee: PERSOS[i].a, coul, lanterne: true }); g = ecran;
  });
}
$("an").oninput = choisir; document.querySelectorAll("[name=couleur]").forEach((c) => (c.onchange = choisir));
function changer() { $("accueil").classList.add("retour"); $("a-titre").textContent = "Changer de personnage"; $("accueil").querySelector(".fort").textContent = "Valider"; $("accueil").showModal(); }
$("changer").onclick = changer;
const coche = document.querySelector(`[name=couleur][value="${profil.coul}"]`); if (coche) coche.checked = true;
function retenir() {
  profil.nom = $("prenom").value.trim() || "Visiteur"; profil.coul = j.coul = document.querySelector("[name=couleur]:checked").value;
  memo.ecrire("prenom", profil.nom); memo.ecrire("couleur", profil.coul);
  profil.an = +$("an").value; memo.ecrire("an", profil.an); renommer(profil);
}
// au clic aussi : l'événement « close » peut arriver tard, et un rechargement perdrait le choix
$("accueil").addEventListener("close", retenir); $("accueil").querySelector(".fort").addEventListener("click", retenir);
rejoindre(profil, () => (chute ? null : j), () => { $("n-gens").textContent = autres.size + 1; });
let monMot = "", monMotA = -1e9;
const lancer = (i) => { monMot = PHRASES[i]; monMotA = performance.now(); parler(i); $("dire").open = false; cv.focus?.(); };
PHRASES.forEach((t, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; const k = document.createElement("kbd"); k.textContent = i + 1; b.append(" ", k); b.onclick = () => lancer(i); $("phrases").append(b); });

// ---------- mise à jour ----------
function vivre(dt) {
  for (const p of passants) {
    const t = performance.now(), cote = Math.hypot(p.x - j.x, p.y - j.y) < 75;
    if (cote && !p.parle && !passants.some((q) => q.arret)) p.parle = t;          // un seul passant parle à la fois, quatre secondes
    if (!cote && p.parle && t - p.parle > 15000) p.parle = 0;
    const pres = (p.arret = cote && p.parle > 0 && t - p.parle < 4000);
    if (!pres) p.u += p.sens * p.v * dt;
    if (p.u <= 0 || p.u >= p.c.length - 1) { p.u = Math.max(0, Math.min(p.c.length - 1.001, p.u)); p.sens *= -1; }
    const i = Math.min(p.c.length - 2, Math.floor(p.u)), f = p.u - i, [a, b] = [p.c[i], p.c[i + 1]], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f + 13;
    if (pres) p.face = j.x < p.x ? -1 : 1; else if (Math.abs(x - p.x) > 0.05) p.face = x < p.x ? -1 : 1;
    p.x = x; p.y = y; p.pas = (p.pas || 0) + (pres ? 0 : dt * 9);
  }
}
function avancer(dt, t) {
  if (chute) return;
  if (j.bouge && Math.hypot(NUAGE.x - j.x, NUAGE.y - j.y) < 115) return tomberDansNuage(t);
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
  j.annee += (profil.an - j.annee) * Math.min(1, dt * 4);
  let p = null, dm = 105;
  for (const c of choses) { const e = Math.hypot(c.x - j.x, c.y - j.y) * (c.genre === "nuage" ? 0.33 : 1); if (e < dm) { dm = e; p = c; } }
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
const epoqueDuMonde = () => [2010, 2020, 2030, 2046][M];
function robot(t, p = { ...j, annee: profil.an, lanterne: true }) {
  const m = modeleDe(p.annee), s = p.bouge ? Math.sin(p.pas) : 0;
  g.save(); g.translate(p.x, p.y); if (p.tourne) { g.rotate(p.tourne); g.scale(p.taille, p.taille); } o("rgba(0,10,12,.45)", 0, 2, 17, 6); g.scale(p.face, 1); g.translate(0, p.bouge ? -Math.abs(s) * 3 : 0);
  if (m === 0) { o("#1c2326", -9, -5, 6); o("#1c2326", 9, -5, 6); r(p.coul, -15, -35, 30, 28, 3); r("#b5ad94", -15, -15, 30, 8, 2); r("#d9d1b8", -14, -59, 28, 23, 3); r("#16322b", -8, -55, 19, 14, 2); r("#7ff0b0", -3, -51, 3, 5); r("#7ff0b0", 4, -51, 3, 5); ligne("#1c2326", 2, [-8, -59], [-12, -71]); o("#ff6a4d", -12, -72, 3); }
  else if (m === 1) { ligne("#1c2326", 6, [-5, -12], [-5 + s * 6, -1]); ligne("#1c2326", 6, [5, -12], [5 - s * 6, -1]); r(p.coul, -15, -36, 30, 27, 13); r("rgba(255,255,255,.35)", -8, -22, 16, 9, 4); ligne(p.coul, 5, [12, -30], [20, -32]); o("#f7f5ec", 0, -51, 16, 15); o("#14252b", 4, -51, 10, 9); o("#8ff5e0", 1, -52, 2, 3); o("#8ff5e0", 8, -52, 2, 3); g.strokeStyle = p.coul; g.lineWidth = 4; g.beginPath(); g.arc(-1, -51, 17, 3.3, 6.1); g.stroke(); o(p.coul, -15, -49, 5, 8); }
  else if (m === 2) { ligne("#1c2326", 6, [-5, -14], [-5 + s * 7, -1]); ligne("#1c2326", 6, [5, -14], [5 - s * 7, -1]); r(p.coul, -12, -40, 24, 28, 8); r("#f7f5ec", -15, -64, 30, 23, 11); r("#14252b", -7, -59, 21, 11, 5); r("#8ff5e0", -2, -56, 4, 5, 2); r("#8ff5e0", 6, -56, 4, 5, 2); ligne("#f7f5ec", 5, [-11, -35], [-16, -22 + s * 4]); ligne("#f7f5ec", 5, [11, -35], [20, -32]); }
  else { const f = calme ? 0 : Math.sin(t / 350) * 4; g.save(); g.translate(0, -57 + f); g.rotate(-0.6); o("#3fae7c", 0, -7, 4, 9); g.rotate(1.3); o("#63cf98", 0, -8, 4, 10); g.restore(); o("#f4fffb", 0, -38 + f, 15, 20); o("#0f3a35", 4, -42 + f, 9, 7); o("#8ff5e0", 1, -42 + f, 2.5, 3.5); o("#8ff5e0", 8, -42 + f, 2.5, 3.5); g.strokeStyle = p.coul; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -30 + f, 24, 7, -0.15, 0, 7); g.stroke(); }
  if (p.lanterne) { if (m === 1) r("#fff3c9", 18, -42, 8, 13, 2); else o("#fff3c9", 22, -36, 5); } g.restore(); // la lanterne
}
function monture(t, p) { // certains passants roulent : planche, trottinette, vélo-cargo ou disque volant
  const c = p.coul; g.save(); g.translate(p.x, p.y); g.scale(p.face, 1);
  if (M === 0) { r("#7a4f2c", -22, -7, 44, 5); r("#222", -16, -3, 7, 7); r("#222", 9, -3, 7, 7); }
  else if (M === 3) { o("rgba(60,255,200,.4)", 0, 4, 25, 8); o("#fff", 0, -5, 24, 7); o(c, 0, -6, 15, 4); }
  else if (M === 2) { r("#f1f8fb", -27, -20, 54, 19, 10); r("#6ff5e4", -20, -8, 40, 3); o("#16263f", -15, 0, 5, 3); o("#16263f", 15, 0, 5, 3); o("#fff3c0", 25, -12, 3); } // capsule sans chauffeur
  else { ligne("#dfe6f5", 5, [-18, -5], [20, -5], [26, -44]); ligne("#dfe6f5", 4, [19, -44], [29, -45]); o("#0c0e1c", -18, -1, 6); o("#0c0e1c", 22, -1, 6); o("#fff3c0", 28, -38, 4); }
  g.restore();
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
const texte = (t, x, y, px, c = "#fff") => { g.font = `600 ${px * K}px ${K > 1 ? "Verdana" : "Lexend"}, sans-serif`; g.textAlign = "center"; g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "rgba(6,18,24,.85)"; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };

function bulle(t, x, y) {
  g.font = `600 ${15 * K}px ${K > 1 ? "Verdana" : "Lexend"}, sans-serif`; g.textAlign = "center"; const l = [""];
  for (const m of t.split(" ")) g.measureText(l.at(-1) + " " + m).width > 210 * K && l.at(-1) ? l.push(m) : (l[l.length - 1] += (l.at(-1) ? " " : "") + m);
  const w = Math.max(...l.map((s) => g.measureText(s).width)) + 26, h = l.length * 20 * K + 14;
  r("#f6f4ea", x - w / 2, y - h, w, h, 10); g.beginPath(); g.moveTo(x - 7, y - 1); g.lineTo(x, y + 9); g.lineTo(x + 7, y - 1); g.fill();
  g.fillStyle = "#0c1c26"; l.forEach((s, i) => g.fillText(s, x, y - h + 7 + 16 * K + i * 20 * K));
}
function dessinerTrain(t) { // il arrive, attend, repart. Comme tout le monde à la Gare
  const l = monde.lieux.find((l) => l.id === "gare"), e = pays.natif;
  const u = calme ? 9 : (t / 1000) % 24, fr = (v) => 1 - (1 - v) ** 3, x = u < 6 ? -330 + 600 * fr(u / 6) : u < 13 ? 270 : u < 19 ? 270 - 600 * ((u - 13) / 6) ** 3 : null;
  if (x === null) return null;
  const p = e === "passe", v = e === "ville", y = l.y - 24 + (p ? 32 : 22 + (calme ? 0 : Math.sin(t / 300) * 2));
  for (let w = 0; w < 2; w++) { const X = x - w * 206; r(p ? "#93a5b8" : v ? "#e9ecf7" : "#eafff8", X, y, 200, 38, p ? [4, w ? 4 : 26, 4, 4] : 19); if (p || v) r(v ? "#ff2f7e" : "#2c4f8f", X, y + 25, 200, 6); for (let i = 0; i < 6; i++) r(p ? "#ffd08a" : v ? "#8fe9ff" : "#7ff0cb", X + 14 + i * 27, y + 8, 18, 11, 3); }
  return x;
}
function ambiance(t, lueur) { // dessiné en lumière
  for (const l of monde.lieux) {
    if (calme || M === 0 || M === 3) continue; // pas de projecteurs en plein jour
    const c = { passe: "255,200,130", ville: "255,130,200", proche: "140,235,255", futur: "150,255,220" }[pays.natif];
    const faisceau = (x, y, a, long, large) => { const X = x + Math.cos(a) * long, Y = y + Math.sin(a) * long, d = g.createLinearGradient(x, y, X, Y); d.addColorStop(0, `rgba(${c},.4)`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.beginPath(); g.moveTo(x, y); g.lineTo(X - Math.sin(a) * large, Y + Math.cos(a) * large); g.lineTo(X + Math.sin(a) * large, Y - Math.cos(a) * large); g.fill(); };
    if (l.id === "theatre") for (const k of [-1, 1]) faisceau(l.x + k * 135, l.y - 130, -1.57 + k * (0.15 + 0.5 * Math.sin(t / 1700 + k)), 380, 55);
    if (l.id === "observatoire") faisceau(l.x + 62, l.y - 200, t / 2600, 460, 60);
    if (l.id === "cinema") faisceau(l.x + 185, l.y - 25, -2.45 + Math.sin(t / 90) * 0.008, 250, 85);
  }
  if (calme) return;
  if (M === 2) for (const f of lucioles) { const x = f.x + Math.sin(t / 1900 + f.p) * 40, y = f.y + Math.cos(t / 1500 + f.p * 2) * 26, a = 0.35 + 0.35 * Math.sin(t / 420 + f.p * 5); o(`rgba(215,255,130,${a * 0.35})`, x, y, 7); o(`rgba(240,255,190,${a + 0.2})`, x, y, 2); }
  if (M) for (const d of drones) { const a = t / 1000 * d.v * 6 + d.p, x = L / 2 + Math.cos(a) * d.rx * 1.6, y = H / 2 + Math.sin(a * 1.3) * d.ry * 1.7; lueur(x, y, 60, "190,230,255", 0.35); o("#fff", x, y, 3); o(Math.sin(t / 160 + d.p) > 0 ? "#ff5a4a" : "#58e08a", x + 8, y, 2.5); }
}
function nuage(t) {
  const v = calme ? 0 : t / 1000, proche = Math.max(0, 1 - Math.hypot(j.x - NUAGE.x, j.y - NUAGE.y) / 680);
  if (!calme && M === 1) for (let i = 0; i < 9; i++) { g.globalAlpha = 0.07; const x = ((i * 397 + t * 0.012 * (1 + (i % 3) * 0.4)) % (L + 900)) - 450; g.drawImage(BRUME, x - 330, 150 + i * 190, 660, 190); } // la brume qui traverse le monde
  for (let i = 0; i < 72; i++) {
    const anneau = (i % 18) / 18, a = i * 2.399 + v * (0.75 - anneau * 0.55), R = 55 + anneau * 285, q = 250 - anneau * 70 + Math.sin(v * 1.4 + i) * 20;
    g.globalAlpha = (apaise ? 0.3 : 0.62) + 0.1 * Math.sin(v + i); g.drawImage(DUVETS[i % 3], NUAGE.x + Math.cos(a) * R - q / 2, NUAGE.y - 14 + Math.sin(a) * R * 0.6 - q / 2, q, q);
  }
  g.globalAlpha = 1;
  if (!apaise) { const d = g.createRadialGradient(NUAGE.x, NUAGE.y, 0, NUAGE.x, NUAGE.y, 115); d.addColorStop(0, "#07061a"); d.addColorStop(0.6, "rgba(12,9,38,.85)"); d.addColorStop(1, "rgba(12,9,38,0)"); g.fillStyle = d; g.fillRect(NUAGE.x - 115, NUAGE.y - 115, 230, 230); }
  // des années perdues tournent dedans
  for (let i = 0; i < 6; i++) { const a = v * 0.9 + i * 1.047, R = 135 + 50 * Math.sin(v * 0.6 + i); g.save(); g.translate(NUAGE.x + Math.cos(a) * R * 1.35, NUAGE.y - 10 + Math.sin(a) * R * 0.8); g.rotate(Math.sin(v + i) * 0.5); g.globalAlpha = 0.9; g.font = '28px "Climate Crisis", sans-serif'; g.textAlign = "center"; g.fillStyle = i % 2 ? "#ffd9a8" : "#b8ffe6"; g.fillText(2006 + i * 8, 0, 0); g.restore(); }
  if (!apaise && !calme && (t % 5300 < 110 || (t % 5300 > 190 && t % 5300 < 250))) { // éclair, bref et local
    let x = NUAGE.x + Math.sin(Math.floor(t / 5300) * 3) * 170, y = NUAGE.y - 150; const pts = [[x, y]]; for (let i = 0; i < 6; i++) pts.push([(x += Math.sin(i * 7 + Math.floor(t / 5300)) * 26), (y += 30)]);
    ligne("rgba(255,245,200,.95)", 4, ...pts);
  }
  if (proche > 0.25 && !calme && !chute) for (let i = 0; i < 5; i++) { const u = (v * 0.9 + i / 5) % 1, a = Math.atan2(j.y - NUAGE.y, j.x - NUAGE.x) + (i - 2) * 0.16, R = 110 + (1 - u) * 330; o(`rgba(200,190,255,${u * proche})`, NUAGE.x + Math.cos(a + u) * R, NUAGE.y + Math.sin(a + u) * R * 0.8, 3.5); }
}

function dessiner(t) {
  const s = dpr * zoom, part = trouves.size / monde.souvenirs.length, pouls = calme ? 1 : 0.94 + 0.06 * Math.sin(t / 260);
  const repere = () => g.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
  repere(); const fond = (f) => g.drawImage(f, cam.x, cam.y, vw, vh, cam.x, cam.y, vw, vh);
  const ub = bascule ? Math.max(0, t - bascule.t) / 1100 : 1; if (ub >= 1) bascule = null;
  if (bascule) { fond(bascule.toile); g.save(); g.beginPath(); g.arc(j.x, j.y, ub * ub * Math.hypot(vw, vh), 0, 7); g.clip(); fond(toile); g.restore(); } else { fond(toile); sableMouvant(g, t, { x: cam.x, y: cam.y, w: vw, h: vh }, M, masque, calme); }
  for (const f of fenetres) {
    if (f.jeu) demo(g, f, calme ? 4000 : t);
    else if (f.ecran) { // l'écran du cinéma
      const c = f.ecran === "passe" ? ["#e7d3a8", "#b98a5e", "#7c9a8a"] : f.ecran === "proche" ? ["#6ff5e4", "#8fa8ff", "#f6d9ff"] : f.ecran === "ville" ? ["#ff5fa8", "#5fe3ff", "#ffd35f"] : ["#bff3ff", "#7fd8c8", "#f6b7a0"], k = calme ? 0 : Math.floor(t / 900);
      if (film.complete && film.naturalWidth) g.drawImage(film, (calme ? 9 : Math.floor(t / 1600) % 12) * 320, 0, 320, 154, f.x, f.y, f.w, f.h);
      else for (let i = 0; i < 3; i++) r(c[(i + k) % 3], f.x + 18 + i * 98, f.y + 20 + ((i * 37 + k * 23) % 50), 84, 70, 6);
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
  const train = dessinerTrain(t);
  passants.forEach((p, i) => { if (i > 4) monture(t, p); robot(t, { ...p, y: p.y - (i > 4 ? 7 : 0), bouge: !p.arret && i < 5, annee: epoqueDuMonde() }); });
  // gardienne
  { const { x, y } = gardienne; o("rgba(0,10,12,.4)", x, y + 2, 15, 5); r("#24405e", x - 12, y - 42, 24, 42, [10, 10, 4, 4]); o("#b9805c", x, y - 50, 9); r("#18293d", x - 11, y - 61, 22, 8, 3); o("#fff3c9", x - 17, y - 26, 5); }

  // ---------- nuit, percée de lumières ----------
  n.globalCompositeOperation = "source-over"; n.clearRect(0, 0, nuit.width, nuit.height);
  n.fillStyle = `rgba(${pays.nuit},${pays.force * (1 - 0.69 * part)})`; n.fillRect(0, 0, nuit.width, nuit.height); n.globalCompositeOperation = "destination-out";
  const q = zoom / 2;
  const trou = (x, y, ray, a) => { const X = (x - cam.x) * q, Y = (y - cam.y) * q, R = ray * q; if (!(R > 0) || X < -R || Y < -R || X > nuit.width + R || Y > nuit.height + R) return; const d = n.createRadialGradient(X, Y, 0, X, Y, R); d.addColorStop(0, `rgba(0,0,0,${a})`); d.addColorStop(0.5, `rgba(0,0,0,${a * 0.6})`); d.addColorStop(1, "rgba(0,0,0,0)"); n.fillStyle = d; n.fillRect(X - R, Y - R, 2 * R, 2 * R); };
  trou(j.x, j.y - 30, 270 * pouls, 1); trou(gardienne.x, gardienne.y - 25, 90, 0.8);
  autres.forEach((a) => trou(a.x, a.y - 30, 170, 0.95));
  passants.forEach((p) => trou(p.x, p.y - 25, 75, 0.75)); if (train !== null) trou(train + 95, 1280, 190, 0.9);
  const vives = lumieres.filter((l) => !(l.x === 1880 && l.y === 790));
  vives.forEach((l) => trou(l.x, l.y, l.r * 1.45 * pouls, l.a));
  monde.souvenirs.forEach((m) => trouves.has(m.id) || trou(m.x, m.y, 110, 0.9));
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(nuit, 0, 0, cv.width, cv.height); repere();
  g.globalCompositeOperation = "lighter";
  const lueur = (x, y, R, c, a) => { if (x < cam.x - R || x > cam.x + vw + R || y < cam.y - R || y > cam.y + vh + R) return; const d = g.createRadialGradient(x, y, 0, x, y, R); d.addColorStop(0, `rgba(${c},${a})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
  vives.forEach((l) => lueur(l.x, l.y, l.r, l.c, pays.eclat * l.a)); g.globalCompositeOperation = "source-over";
  tracer(t);
  if (chute) { const u = Math.min(1, Math.max(0, t - chute) / 1150), R = Math.hypot(j.x - NUAGE.x, j.y - NUAGE.y) * (1 - u), A = Math.atan2(j.y - NUAGE.y, j.x - NUAGE.x) + u * 7; robot(t, { ...j, annee: profil.an, lanterne: true, x: NUAGE.x + Math.cos(A) * R, y: NUAGE.y + Math.sin(A) * R, tourne: u * 9 + 0.01, taille: 1 - u * 0.9 }); } else robot(t);
  for (const a of [...autres.values()].sort((a, b) => a.y - b.y)) robot(t, { ...a, bouge: a.marche, annee: a.an, lanterne: true });
  g.globalCompositeOperation = "lighter"; ambiance(t, lueur); lueur(j.x + 22 * j.face, j.y - 36, 34, "255,225,160", 0.5); g.globalCompositeOperation = "source-over";
  { const d = g.createRadialGradient(1880, 778, 0, 1880, 778, 62); d.addColorStop(0, "rgba(0,4,8,.9)"); d.addColorStop(0.5, "rgba(0,4,8,.6)"); d.addColorStop(1, "rgba(0,4,8,0)"); g.fillStyle = d; g.fillRect(1765, 665, 230, 230); }
  if (part) { const d = g.createLinearGradient(0, cam.y + vh, 0, cam.y); d.addColorStop(0, `rgba(255,150,95,${0.16 * part})`); d.addColorStop(1, "rgba(255,200,150,0)"); g.fillStyle = d; g.fillRect(cam.x, cam.y, vw, vh); }
  ventDesert(g, t, { x: cam.x, y: cam.y, w: vw, h: vh }, M, calme);
  ciel(M, g, t, { x: cam.x, y: cam.y, w: vw, h: vh }, { lieux: monde.lieux, L, H, moulins, an: profil.an }, calme);
  nuage(t);
  // souvenirs
  for (const m of monde.souvenirs) if (!trouves.has(m.id)) {
    const y = m.y - 16 + (calme ? 0 : Math.sin(t / 500 + m.x) * 6), c = m.an > 2026 ? "140,255,215" : "255,210,120";
    lueur(m.x, y, 46, c, 0.55); o(`rgb(${c})`, m.x, y, 9); o("#fff", m.x - 2, y - 2, 4);
  }
  for (let i = etincelles.length; i--;) { const e = etincelles[i], u = Math.max(0, t - e.t) / 1000; if (u > 1) { etincelles.splice(i, 1); continue; } o(`rgba(${e.c},${1 - u})`, e.x + Math.cos(e.a) * e.v * u, e.y + Math.sin(e.a) * e.v * u, 3.5 * (1 - u) + 0.5); }
  for (let i = cometes.length; i--;) { const c = cometes[i], u = Math.max(0, t - c.t) / 1500; if (u >= 1) { eclat(c.f.x + 11, c.f.y + 20, "255,225,150"); cometes.splice(i, 1); continue; } for (let q = 0; q < 9; q++) { const v = Math.max(0, u - q * 0.022), e = v * v * (3 - 2 * v); o(`rgba(255,225,150,${1 - q / 9})`, c.x + (c.f.x + 11 - c.x) * e, c.y + (c.f.y + 20 - c.y) * e - Math.sin(e * 3.14) * 170, 8 - q * 0.8); } }
  for (const a of autres.values()) { texte(`${a.nom}, ${a.an}`, a.x, a.y + 24, 15, "#ffe9b8"); if (t - a.ditA < 4500) bulle(a.dit, a.x, a.y - 82); }
  if (autres.size && !chute) texte(`${profil.nom}, ${profil.an}`, j.x, j.y + 24, 15);
  if (t - monMotA < 4500) bulle(monMot, j.x, j.y - 82);
  for (const p of passants) if (p.arret) bulle(p.dit, p.x, p.y - 82);
  for (const c of choses) if (c !== pres && (c.genre === "lieu" || c.genre === "nuage" || c.genre === "musee" || c.genre === "bureau")) { texte(c.nom, c.x, c.y + 44, 17); if (c.projet) texte(c.projet.title, c.x, c.y + 64, 15, "#ffe27a"); }
  if (but) { const b = but.at(-1); g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.ellipse(b.x, b.y, 15, 7, 0, 0, 7); g.stroke(); }
}

// en 2046, les lumières débordent un peu
const flou = document.createElement("canvas"), fl = flou.getContext("2d");
function deborder() {
  flou.width = Math.ceil(cv.width / 10); flou.height = Math.ceil(cv.height / 10); fl.drawImage(cv, 0, 0, flou.width, flou.height);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "screen"; g.globalAlpha = 0.14; g.drawImage(flou, 0, 0, cv.width, cv.height); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
}

// ---------- plan ----------
const plan = $("plan"), pg = plan.getContext("2d"), k = plan.width / L;
function dessinerPlan() {
  pg.drawImage(toile, 0, 0, plan.width, plan.height); pg.fillStyle = `rgba(5,20,32,${pays.plan})`; pg.fillRect(0, 0, plan.width, plan.height);
  const pt = (x, y, c, w) => { pg.fillStyle = c; pg.fillRect(x * k - w / 2, y * k - w / 2, w, w); };
  [...monde.lieux, FAUX].forEach((l) => pt(l.x, l.y, "#fff", 14)); monde.souvenirs.forEach((m) => trouves.has(m.id) || pt(m.x, m.y, "#ffd278", 6));
  for (const a of [...autres.values(), j]) { pg.fillStyle = a.coul; pg.strokeStyle = "#fff"; pg.lineWidth = a === j ? 4 : 2; pg.beginPath(); pg.arc(a.x * k, a.y * k, a === j ? 9 : 7, 0, 7); pg.fill(); pg.stroke(); }
}
plan.onclick = (e) => { const b = plan.getBoundingClientRect(); aller(((e.clientX - b.left) / b.width) * L, ((e.clientY - b.top) / b.height) * H); };

const ouvrirGuide = guide({ choses, peint: () => toile, aller, L, H, moi: j, memo });
$("accueil").addEventListener("close", () => memo.lire("guide", false) || ouvrirGuide()); // la première fois, juste après le choix du personnage

let avant = performance.now(), im = 0, an = 0;
function image(t) {
  const dt = Math.min(0.05, Math.max(0, t - avant) / 1000); avant = t;
  glisser(dt);
  if (!ouvert()) { vivre(dt); avancer(dt, t); }
  dessiner(t); if (document.body.dataset.perso === "3") deborder(); if (im++ % 10 === 0) dessinerPlan();
  const v = Math.round(j.annee); if (v !== an) { an = v; const a = $("annee"); a.textContent = v; a.style.fontVariationSettings = `"YEAR" ${v}`; document.body.dataset.epoque = v < 2016 ? "passe" : v >= 2036 ? "futur" : ""; }
  requestAnimationFrame(image);
}
requestAnimationFrame(image);
addEventListener("pageshow", (e) => { $("voile").classList.remove("ferme"); if (e.persisted && chute) { chute = 0; j.x = NUAGE.x + 340; j.y = NUAGE.y - 170; } });
$("an").value = profil.an; choisir();
if (!memo.lire("an", 0)) $("accueil").showModal();
else if (location.hash === "#guide" || !memo.lire("guide", false)) ouvrirGuide();
document.body.classList.add("pret");
window.Monde = { changerMonde, j, autres, aller, choses, souvenirs: monde.souvenirs, ANOMALIES, pres: () => pres?.id, but: () => but }; // pour les tests
