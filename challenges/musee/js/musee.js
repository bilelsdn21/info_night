// Le musée en 3D. Gauche → droite : les années. Avant → fond : les salles.
import * as T from "../vendor/three.module.min.js";
import { sculpture, robots } from "./formes.js";
import { BORNES, MONDES, PHRASES, zone, motifs, batir } from "./mondes.js";

const ORIGINE = new URLSearchParams(location.search).get("style") === "origine";
const depart = (() => { try { return Math.max(2006, Math.min(2046, Number(JSON.parse(localStorage.getItem("an"))) || 2026)); } catch { return 2026; } })(); // l'année où vit le visiteur

const $ = (id) => document.getElementById(id);
const PAS = 3.4;                                   // longueur d'une année dans le musée
const xAn = (an) => (an - 2026) * PAS, anX = (x) => Math.round(2026 + x / PAS);
const Z_SALLE = (i) => (i - 2) * 11, Z_DEFIS = 34;
const BORD = { x: 74, zMin: -26, zMax: 40 };
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const memoire = {
  lire() { try { return new Set(JSON.parse(localStorage.getItem("musee3d") || "[]")); } catch { return new Set(); } },
  ecrire(s) { try { localStorage.setItem("musee3d", JSON.stringify([...s])); } catch {} },
};
const vus = memoire.lire();

const [musee, defis] = await Promise.all([
  fetch("musee.json").then((r) => r.json()),
  fetch("/api/monde").then((r) => r.json()).then((m) => [...m.lieux.filter((l) => l.projet).map((l) => l.projet), { slug: "nuage", title: "Musée 2046", description: "Dans l'œil du Nuage, un autre musée, dont huit archives ont été modifiées.", href: "/c/bug-dans-la-matrice/" }]).catch(() => []),
]);
const salles = Object.fromEntries(musee.salles.map((s, i) => [s.id, { ...s, z: Z_SALLE(i) }]));
const futurs = musee.oeuvres.filter((o) => o.an > 2026);

// ---------- rendu ----------
let rendu;
try { rendu = new T.WebGLRenderer({ canvas: $("scene"), antialias: true }); }
catch { location.replace("/collection"); throw new Error("WebGL indisponible : version texte"); }
rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = T.PCFSoftShadowMap;

const scene = new T.Scene();
const CIEL = [[2006, "#2b2250"], [2026, "#10122e"], [2046, "#0e2a3a"]].map(([a, c]) => [a, new T.Color(c)]);
scene.background = CIEL[1][1].clone();
scene.fog = new T.Fog(scene.background, 55, 110);
const camera = new T.PerspectiveCamera(42, 1, 0.5, 160);
scene.add(new T.HemisphereLight("#cfd6ff", "#3a2f5c", 1.35));
const ambiance = scene.children.at(-1);
const soleil = new T.DirectionalLight("#ffe2b0", 1.5);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 90 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.04;
scene.add(soleil, soleil.target);

// ---------- textes peints ----------
await document.fonts.load('700 100px "Cinzel Decorative"').catch(() => {});
if (!ORIGINE) await Promise.all(MONDES.map((m) => document.fonts.load(`700 100px ${m.police}`, "É2").catch(() => {})));
function texte(t, { taille = 160, couleur = "#f5e6c8", haut = 2, opacite = 1, famille = '"Cinzel Decorative"' } = {}) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), police = `700 ${taille}px ${famille}, Georgia, serif`;
  g.font = police; c.width = Math.ceil(g.measureText(t).width) + 20; c.height = Math.ceil(taille * 1.2);
  g.font = police; g.fillStyle = couleur; g.textBaseline = "middle"; g.fillText(t, 10, c.height / 2);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  return new T.Mesh(new T.PlaneGeometry((haut * c.width) / c.height, haut), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: opacite, depthWrite: false }));
}
const auSol = (m, x, z, y = 0.04) => { m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };

// ---------- textures peintes : parquet, briques, quai 9¾ ----------
function toile(l, h, dessiner, rx = 1, ry = 1) {
  const c = document.createElement("canvas"); c.width = l; c.height = h;
  dessiner(c.getContext("2d"), l, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
const bois = toile(256, 256, (g, l, h) => {
  g.fillStyle = "#1b0f0a"; g.fillRect(0, 0, l, h);
  for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${18 + Math.random() * 8}, 45%, ${16 + Math.random() * 7}%)`; g.fillRect(i * 32 + 1, 0, 30, h); }
}, 26, 15);
const briques = toile(256, 128, (g) => {
  g.fillStyle = "#3b2a26"; g.fillRect(0, 0, 256, 128);
  for (let r = 0; r < 4; r++) for (let b = -1; b < 4; b++) {
    g.fillStyle = `hsl(${8 + Math.random() * 8}, ${45 + Math.random() * 15}%, ${26 + Math.random() * 10}%)`;
    g.fillRect(b * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
  }
}, 40, 3.75);
const panneau = toile(256, 256, (g) => {
  g.fillStyle = "#1c130e"; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.fillStyle = "#f6efe0"; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill();
  g.fillStyle = "#1c130e"; g.font = '700 120px "Cinzel Decorative", Georgia, serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("9¾", 128, 138);
});

// ---------- bâtiment ----------
const plat = (w, d, coul, x, z, y = 0) => {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: coul, roughness: 0.95 }));
  m.receiveShadow = true; return auSol(m, x, z, y);
};
if (ORIGINE) plat(260, 150, "#ffffff", 0, 5).material.map = bois; // parquet
const animer = ORIGINE ? () => {} : batir({ scene, toile, calme }), motif = ORIGINE ? [] : motifs(toile);
const encre = (x, o, t = "") => (ORIGINE ? o : { ...o, haut: Math.min(o.haut, 22 / (t.length || 1)), couleur: MONDES[zone(x)].texte, famille: MONDES[zone(x)].police, opacite: 1 });
const PAPIER = new T.Color("#d9c9a0"); // le futur est un parchemin vierge
const MUET = new T.Color("#1a1840");
const MAISONS = ["#8c1d1d", "#1f6a43", "#23408f", "#c79a1e", "#5a2a7a"]; // rouge, vert, bleu, jaune, violet
const teinte = (c) => new T.Color(c).lerp(MUET, 0.3); // couleurs de salle assombries, façon vitrail
const couleurTmp = new T.Color();
// chaque salle : le passé est en couleur, le futur est une page blanche que les souvenirs sauvés repeignent
for (const s of Object.values(salles)) {
  s.teinte = new T.Color(MAISONS[(Math.round(s.z / 11) + 2) % MAISONS.length]); // une couleur de "maison" par salle
  if (ORIGINE) {
    plat(BORD.x, 10.5, s.teinte, -BORD.x / 2, s.z, 0.01);
    s.futur = [[plat(BORD.x, 10.5, PAPIER, BORD.x / 2, s.z, 0.01).material, s.teinte]];
  } else s.futur = MONDES.map((m, i) => { // un tapis par monde ; ceux du futur se colorent avec les souvenirs sauvés
    const c = new T.Color(m.tapis[Math.round(s.z / 11) + 2]), t = plat(BORNES[i + 1] - BORNES[i], 10.5, c, (BORNES[i] + BORNES[i + 1]) / 2, s.z, 0.01).material;
    t.map = motif[i]; return [t, c, new T.Color(i === 2 ? "#7895a6" : "#cfe6d8")];
  }).slice(2);
  for (const x of [-60, -42.5, -25.5, -8.5]) auSol(texte(s.nom, encre(x, { couleur: "#fff3d6", haut: 1.9 }, s.nom)), x, s.z + 4);
  for (const x of [8.5, 25.5, 42.5, 60]) auSol(texte(s.nom, encre(x, { couleur: "#3b2a1c", haut: 1.9 }, s.nom)), x, s.z + 4);
  for (let an = 2006; an <= 2046; an += 5) auSol(texte(String(an), encre(xAn(an), { couleur: an > 2026 ? "#3b2a1c" : "#f3e7c9", haut: 1.9, opacite: an > 2026 ? 0.5 : 1 })), xAn(an), s.z + 4);
}
function repeindre() {
  for (const s of Object.values(salles)) {
    const o = futurs.filter((f) => f.salle === s.id);
    const part = o.length ? o.filter((f) => vus.has(f.id)).length / o.length : 0; // évite NaN si la salle n'a pas d'œuvre future
    for (const [m, c, p = PAPIER] of s.futur) m.color.copy(p).lerp(couleurTmp.copy(c), part);
  }
}
repeindre();
plat(64, 9, "#2a1b45", 0, Z_DEFIS, 0.02);
const avantDecor = scene.children.length;
auSol(texte("Exposition éphémère : les défis de la nuit", ORIGINE ? { haut: 1.5 } : { haut: 1.5, famille: MONDES[1].police }), 0, Z_DEFIS + 5.4).userData.garder = true;
const mur = new T.Mesh(new T.BoxGeometry(260, 12, 1), new T.MeshStandardMaterial({ map: briques, roughness: 0.9 }));
mur.position.set(0, 6, ORIGINE ? -30 : -60); mur.receiveShadow = true; scene.add(mur);
[["On ne savait pas encore.", -60], ["On essayait tout.", -30], ["Vous êtes ici.", 0], ["On s'est souvenu.", 31], ["Il restait une place.", 62]].forEach(([t, x], i) => {
  if (!ORIGINE) x = PHRASES[i];
  const m = texte(t, ORIGINE ? { haut: 2.3 } : { haut: 2.3, couleur: MONDES[zone(x)].mur, famille: MONDES[zone(x)].police }); m.userData.garder = true; m.position.set(x, 2.1, -29.4); scene.add(m);
});

// ---------- quai 9¾ et bannières de maisons ----------
{
  const pan = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshBasicMaterial({ map: panneau, transparent: true }));
  pan.position.set(0, 8.6, -29.45); scene.add(pan);
  const f = new T.Shape(); f.moveTo(-1.1, 0); f.lineTo(1.1, 0); f.lineTo(1.1, -5); f.lineTo(0, -6.4); f.lineTo(-1.1, -5); f.closePath();
  const geo = new T.ShapeGeometry(f), or = new T.MeshBasicMaterial({ color: "#e8c068" });
  [-91, -65, -39, -13, 13, 39, 65, 91].forEach((x, i) => {
    const b = new T.Group(); b.position.set(x, 11.6, -29.45);
    b.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color: MAISONS[i % 4], roughness: 0.8, side: T.DoubleSide })));
    const barre = new T.Mesh(new T.PlaneGeometry(2.5, 0.25), or); barre.position.set(0, 0.05, 0.02);
    const ecu = new T.Mesh(new T.CircleGeometry(0.5, 20), or); ecu.position.set(0, -2.4, 0.02);
    b.add(barre, ecu); scene.add(b);
  });
}

// ---------- ciel étoilé et bougies flottantes ----------
const etoiles = (() => {
  const n = 900, pos = new Float32Array(n * 3), R = 120;
  for (let i = 0; i < n; i++) {
    const th = Math.random() * Math.PI * 2, ph = Math.random() * 1.3, r = R * Math.sin(ph);
    pos.set([r * Math.cos(th), R * Math.cos(ph), r * Math.sin(th)], i * 3);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3));
  const e = new T.Points(g, new T.PointsMaterial({ color: "#fff3d6", size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false }));
  e.frustumCulled = false; scene.add(e); return e;
})();
const bougies = [];
{
  const cire = new T.MeshStandardMaterial({ color: "#f3e7c9", roughness: 0.7 });
  const flamme = new T.MeshBasicMaterial({ color: "#ffd36b" });
  const gc = new T.CylinderGeometry(0.12, 0.12, 0.7, 12), gf = new T.ConeGeometry(0.11, 0.3, 10), gv = new T.SphereGeometry(0.6, 16, 12);
  const verre = new T.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.16, depthWrite: false });
  for (let i = 0; i < 40; i++) {
    const g = new T.Group(), f = new T.Mesh(gf, flamme), v = new T.Mesh(gv, verre);
    f.position.y = 0.5; v.position.y = 0.3; g.add(new T.Mesh(gc, cire), f, v);
    g.position.set((Math.random() * 2 - 1) * BORD.x, 4 + Math.random() * 4, BORD.zMin + Math.random() * (BORD.zMax - BORD.zMin));
    g.userData = { y: g.position.y, ph: Math.random() * Math.PI * 2 };
    scene.add(g); bougies.push(g);
  }
}

// ---------- le vif d'or ----------
const vif = new T.Group();
{
  const dore = new T.MeshBasicMaterial({ color: "#ffd24a" }), aile = new T.MeshBasicMaterial({ color: "#fff6dc", side: T.DoubleSide, transparent: true, opacity: 0.85 });
  vif.add(new T.Mesh(new T.SphereGeometry(0.22, 16, 12), dore));
  for (const sens of [-1, 1]) { const a = new T.Mesh(new T.PlaneGeometry(0.9, 0.22), aile); a.position.x = sens * 0.55; a.userData.sens = sens; vif.add(a); }
  scene.add(vif);
}

// ---------- château au loin ----------
{
  const pierre = new T.MeshBasicMaterial({ color: "#0b0a22" }), fen = new T.MeshBasicMaterial({ color: "#ffd36b" });
  const tours = [[-96, 22, 3], [-78, 32, 2.6], [-58, 18, 3.2], [-36, 38, 2.8], [-14, 24, 3], [12, 42, 3.4], [34, 26, 2.8], [58, 34, 3], [80, 20, 3.2], [98, 30, 2.6]];
  for (const [x, h, r] of tours) {
    const g = new T.Group(); g.position.set(x, 0, -56);
    const fut = new T.Mesh(new T.CylinderGeometry(r, r * 1.15, h, 14), pierre); fut.position.y = h / 2;
    const toit = new T.Mesh(new T.ConeGeometry(r * 1.35, r * 3.2, 14), pierre); toit.position.y = h + r * 1.6;
    g.add(fut, toit);
    for (let k = 0; k < 3; k++) { const f = new T.Mesh(new T.PlaneGeometry(0.7, 1.3), fen); f.position.set(0, h * (0.45 + k * 0.17), r + 0.05); g.add(f); }
    scene.add(g);
  }
}

if (!ORIGINE) for (const o of scene.children.slice(avantDecor)) if (o !== vif && o !== etoiles && !o.userData.garder && !o.userData.rangee) o.visible = false; // le décor d'origine laisse place aux quatre mondes

// ---------- œuvres ----------
const socleGeo = new T.CylinderGeometry(1.75, 1.85, 0.9, 40);
const socleMat = new T.MeshStandardMaterial({ color: "#d9c9a3", roughness: 0.8 });
const oeuvres = [];
function exposer(o, x, z, couleur, forme) {
  const g = new T.Group(); g.position.set(x, 0, z);
  const socle = new T.Mesh(socleGeo, socleMat); socle.position.y = 0.45; socle.castShadow = socle.receiveShadow = true;
  const s = sculpture(forme, couleur); s.position.y = 0.95;
  const an = texte(String(o.an), { couleur: "#1c130e", haut: 0.62 }); an.position.set(0, 0.5, 1.88);
  g.add(socle, s, an); scene.add(g);
  const it = { ...o, x, z, s, couleur };
  oeuvres.push(it);
  if (o.an > 2026 && !o.defi && !vus.has(o.id)) it.efface = true;
}
for (const s of Object.values(salles)) {
  let libre = -Infinity; // deux œuvres trop proches dans le temps sont un peu écartées
  for (const o of musee.oeuvres.filter((o) => o.salle === s.id).sort((a, b) => a.an - b.an)) {
    const x = Math.max(xAn(o.an), libre); libre = x + 5.6;
    exposer(o, x, s.z - 1, s.couleur, o.forme);
  }
}
const COUL = musee.salles.map((s) => s.couleur);
(defis.length ? defis.map((d) => ({ id: "defi-" + d.slug, titre: d.title, texte: [d.description, d.author && `Par ${d.author}.`].filter(Boolean).join(" "), lien: d.href, bouton: "Ouvrir le défi" }))
  : [{ id: "defi-vide", titre: "Une place pour votre défi", texte: "Les défis réalisés pendant la nuit seront accrochés ici.", lien: "/depot", bouton: "Exposer un défi" }])
  .forEach((d, i, t) => exposer({ ...d, an: 2026, defi: true }, (i - (t.length - 1) / 2) * Math.min(6, 58 / t.length), Z_DEFIS, COUL[i % 5], "toile"));
function nettete(it, k) {
  for (const m of it.s.userData.materiaux) { const o = m.userData.opacite * k; m.opacity = o; const tr = o < 1; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } }
}

// ---------- le robot ----------
const robot = new T.Group(), modeles = robots();
modeles.forEach(([, g]) => robot.add(g));
robot.position.set(ORIGINE ? 0 : xAn(depart), 0, 4);
scene.add(robot);
const anneau = new T.Mesh(new T.RingGeometry(2.1, 2.3, 48), new T.MeshBasicMaterial({ color: "#ffd97d" }));
auSol(anneau, 0, 0, 0.06); anneau.visible = false;

// ---------- déplacement ----------
const touches = new Set();
const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
let anAffiche = 0;
let but = null, proche = null, visite = null, modele = -1, saut = 1;
// Archibald garde les trois portes du temps. Deux réponses ouvrent une porte ; la dernière attend son verdict.
const AN_PORTE = [2016, 2026, 2036];
let humain = false, passe = false; try { const a = localStorage.getItem("archibald.portes"); passe = !!a; humain = a === "humain"; } catch {}
const portes = AN_PORTE.map((an, k) => {
  const t = toile(128, 256, (g) => { for (let x = 0; x < 4; x++) { const d = g.createLinearGradient(x * 32, 0, x * 32 + 32, 0); d.addColorStop(0, "rgba(255,255,255,0)"); d.addColorStop(0.5, "rgba(255,255,255,1)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(x * 32, 0, 32, 256); } g.fillStyle = "rgba(255,255,255,.5)"; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 128, 3); }, 12, 1);
  const v = new T.Mesh(new T.PlaneGeometry(72, 7), new T.MeshBasicMaterial({ map: t, color: ["#ff3f9a", "#6ff5e4", "#ff8fbd"][k], transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false }));
  v.rotation.y = Math.PI / 2; v.position.set(BORNES[k + 1], 3.5, 6); scene.add(v);
  return { an, x: BORNES[k + 1], v, t, ouverte: passe };
});
let devant = null; // la porte fermée contre laquelle on s'arrête
function etatPortes() { const n = portes.filter((p) => p.ouverte).length; $("portes").textContent = n === 3 ? "Les 3 portes sont ouvertes" : `Portes du temps : ${n} sur 3`; $("badge").hidden = !humain; }
function ouvrirPorte(p) { if (!p || p.ouverte) return; p.ouverte = true; devant = null; etatPortes(); const d = $("porte-dit"); d.textContent = `La porte de ${p.an} s'ouvre`; d.classList.add("vu"); setTimeout(() => d.classList.remove("vu"), 2600); }
const plusProche = () => devant || portes.filter((p) => !p.ouverte).sort((a, b) => Math.abs(a.x - robot.position.x) - Math.abs(b.x - robot.position.x))[0];
addEventListener("archibald:porte", (e) => { if (portes.filter((p) => !p.ouverte).length > 1) { ouvrirPorte(plusProche()); e.detail.ouverte = true; } });
addEventListener("archibald:fermer", () => { portes.forEach((p) => (p.ouverte = false)); humain = false; devant = null; try { localStorage.removeItem("archibald.portes"); } catch {} etatPortes(); }); // tout recommencer
addEventListener("archibald:verdict", (e) => {
  if (!e.detail?.level) return;
  humain = e.detail.human; if (e.detail.level !== "machine") { portes.forEach(ouvrirPorte); try { localStorage.setItem("archibald.portes", humain ? "humain" : "doute"); } catch {} }
  etatPortes();
});
etatPortes();
// on bute sur une porte fermée : Archibald arrive
function buter(p, avantX) {
  for (const d of p.x > avantX ? portes : [...portes].reverse()) {
    if (d.ouverte) continue;
    const s = avantX < d.x ? -1 : 1; if ((p.x - d.x) * s >= 1) continue;
    p.x = d.x + s; but = null; visite = null; guide = null;
    if (devant !== d) { devant = d; dispatchEvent(new CustomEvent("archibald:halte", { detail: { an: d.an, derniere: portes.filter((q) => !q.ouverte).length === 1 } })); }
    return;
  }
  if (devant && Math.abs(p.x - devant.x) > 2.5) devant = null;
}
const ouvert = () => document.querySelector("dialog[open]");
addEventListener("keydown", (e) => {
  if (ouvert() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (DIR[e.code]) { touches.add(e.code); but = null; e.preventDefault(); }
  else if (proche && (e.code === "KeyE" || (e.code === "Enter" && !e.target.closest("button, a")))) { e.preventDefault(); regarder(proche); }
});
addEventListener("keyup", (e) => touches.delete(e.code));
addEventListener("blur", () => touches.clear());
const aller = (x, z, fin) => { but = { x: T.MathUtils.clamp(x, -BORD.x, BORD.x), z: T.MathUtils.clamp(z, BORD.zMin, BORD.zMax), fin, t: 0 }; };
const allerVoir = (it) => aller(it.x - 2.4, it.z + 2.2, () => regarder(it));

const rayon = new T.Raycaster(), sol = new T.Plane(new T.Vector3(0, 1, 0), 0), point = new T.Vector3();
// maintenir le doigt ou la souris : le robot suit
let guide = null;
const toucherSol = (e) => { rayon.setFromCamera(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera); return rayon.ray.intersectPlane(sol, point); };
$("scene").addEventListener("pointerdown", (e) => { if (document.activeElement?.blur) document.activeElement.blur(); guide = { e, t: performance.now() }; });
addEventListener("pointermove", (e) => { if (guide) guide.e = e; });
for (const f of ["pointerup", "pointercancel"]) addEventListener(f, () => (guide = null));
// la croix de déplacement, pour la souris et le doigt
document.querySelectorAll("#croix [data-dir]").forEach((b) => {
  const c = b.dataset.dir, fin = () => touches.delete(c);
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); but = null; touches.add(c); });
  for (const f of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(f, fin);
  b.addEventListener("keydown", (e) => { if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); but = null; touches.add(c); } }); b.addEventListener("keyup", fin); b.addEventListener("blur", fin);
});
$("scene").addEventListener("click", (e) => {
  rayon.setFromCamera(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  // une œuvre touchée : on vérifie sa hauteur, plus large que ses pièces
  const vise = oeuvres.find((o) => rayon.ray.distanceSqToPoint(point.set(o.x, 1.7, o.z)) < 3);
  if (vise) return allerVoir(vise);
  if (rayon.ray.intersectPlane(sol, point)) aller(point.x, point.z);
});

// ---------- regarder une œuvre ----------
const fiche = $("fiche");
function regarder(it) {
  proche = it; $("annee").textContent = it.an;
  fiche.style.setProperty("--c", it.couleur);
  $("f-an").textContent = it.defi ? "Exposition éphémère" : it.an;
  $("f-futur").hidden = it.defi || it.an <= 2026;
  $("f-titre").textContent = it.titre;
  $("f-texte").textContent = it.texte;
  $("f-lien").hidden = !it.lien;
  if (it.lien) { $("f-lien").href = it.lien; $("f-lien").textContent = it.bouton; }
  $("f-suite").hidden = !visite;
  if (visite) $("f-suite").textContent = visite.i + 1 < visite.etapes.length ? `Étape suivante (${visite.i + 1} sur ${visite.etapes.length})` : "Terminer la visite";
  question(it);
  if (!fiche.open) fiche.showModal();
}
function question(it) {
  const q = $("f-question"); q.replaceChildren();
  if (!it.question) return;
  const p = document.createElement("p"); p.className = "consigne"; q.append(p);
  if (!it.efface) { p.textContent = "Ce souvenir est sauvé."; return; }
  p.textContent = "Ce souvenir s'efface. Répondez pour le sauver : " + it.question;
  it.choix.forEach((c, i) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = c;
    b.onclick = () => {
      if (i !== it.bonne) { b.disabled = true; p.textContent = "Pas tout à fait. Relisez le texte : " + it.question; return; }
      it.efface = false; nettete(it, 1); vus.add(it.id); memoire.ecrire(vus); compter(); repeindre(); question(it);
      $("f-fermer").focus();
    };
    q.append(b);
  });
}
function compter() {
  const n = futurs.filter((o) => vus.has(o.id)).length;
  $("compte").textContent = `${n} sur ${futurs.length}`;
  $("jauge").value = n; $("jauge").max = futurs.length;
  return n === futurs.length;
}
let finVue = compter();
fiche.addEventListener("close", () => {
  anAffiche = 0; // le compteur reprend l'année du robot
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  if (!finVue && compter()) { finVue = true; $("fin").showModal(); }
});
fiche.addEventListener("cancel", () => (visite = null)); // touche Échap
$("f-fermer").onclick = () => { visite = null; fiche.close(); };
$("f-suite").onclick = () => { fiche.close(); visite.i++; etape(); };
if ("speechSynthesis" in window) {
  $("f-ecouter").onclick = () => {
    if (speechSynthesis.speaking) return speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`${$("f-titre").textContent}. ${$("f-texte").textContent}`);
    u.lang = "fr-FR"; speechSynthesis.speak(u);
  };
} else $("f-ecouter").hidden = true;

// ---------- visites guidées ----------
function etape() {
  const id = visite.etapes[visite.i];
  if (!id) { visite = null; return; }
  allerVoir(oeuvres.find((o) => o.id === id));
}
musee.visites.forEach((v) => {
  const b = document.createElement("button"); b.type = "button";
  const t = document.createElement("strong"); t.textContent = v.nom;
  b.append(t, " " + v.resume);
  b.onclick = () => { $("visites").close(); visite = { etapes: v.etapes, i: 0 }; etape(); };
  $("liste-visites").append(b);
});
$("ouvrir-visites").onclick = () => $("visites").showModal();
document.querySelectorAll("dialog [data-fermer]").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
document.querySelectorAll("[data-annee]").forEach((b) => (b.onclick = () => { visite = null; aller(xAn(+b.dataset.annee), robot.position.z); }));
$("regarder").onclick = () => proche && regarder(proche);
let accueilVu = false; try { accueilVu = sessionStorage.getItem("accueil3d"); sessionStorage.setItem("accueil3d", "1"); } catch {}
if (!accueilVu) $("accueil").showModal();

// ---------- boucle ----------
function taille() {
  rendu.setSize(innerWidth, innerHeight, false);
  const large = innerWidth > 900 && document.querySelector(".owl:not(.closed)"); // quand Archibald parle, le robot reste au milieu de ce qui se voit
  if (large) camera.setViewOffset(innerWidth, innerHeight, 205, 0, innerWidth, innerHeight); else camera.clearViewOffset();
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener("resize", taille); addEventListener("archibald:panneau", taille); taille();
const recul = () => (camera.aspect < 0.8 ? 1.3 : 1);
const oeil = new T.Vector3(), regard = new T.Vector3(robot.position.x, 1.4, 0), couleur = new T.Color();
camera.position.set(robot.position.x, 10.5, 19.5);
if (ORIGINE) { $("style").textContent = "Les quatre mondes"; $("style").href = "./"; }
const tmpA = new T.Color(), doux = { hemi: 1.9, soleil: 1.8, nuit: 0 }; let th = null;
function habiller(x, dt) { // ciel, lumière et interface du monde que l'on traverse
  const i = zone(x), m = MONDES[i], k = th === null ? 1 : 1 - Math.exp(-dt * 3);
  if (i !== th) { th = i; document.documentElement.dataset.th = i; document.querySelectorAll("[data-annee]").forEach((b) => b.classList.toggle("ici", Math.min(3, (b.dataset.annee - 2006) / 10) === i && b.dataset.annee !== "2046")); }
  scene.background.lerp(tmpA.set(m.ciel), k); scene.fog.color.copy(scene.background);
  ambiance.color.lerp(tmpA.set(m.hemi[0]), k); ambiance.groundColor.lerp(tmpA.set(m.hemi[1]), k); soleil.color.lerp(tmpA.set(m.soleil[0]), k);
  doux.hemi += (m.hemi[2] - doux.hemi) * k; doux.soleil += (m.soleil[1] - doux.soleil) * k; doux.nuit += (m.nuit - doux.nuit) * k;
  ambiance.intensity = doux.hemi; soleil.intensity = doux.soleil; etoiles.material.opacity = doux.nuit * 0.85;
}
if (!ORIGINE) habiller(robot.position.x, 1);
let avant = performance.now();

function avancer(dt) {
  if (guide && performance.now() - guide.t > 220 && toucherSol(guide.e)) aller(point.x, point.z);
  let dx = 0, dz = 0;
  for (const t of touches) { dx += DIR[t][0]; dz += DIR[t][1]; }
  if (dx || dz) visite = null;
  let vitesse = humain ? 25 : 19;
  if (!dx && !dz && but) {
    dx = but.x - robot.position.x; dz = but.z - robot.position.z; but.t += dt;
    const d = Math.hypot(dx, dz);
    vitesse = Math.min(Math.max(vitesse, d * 1.6), d / Math.max(dt, 0.001));
    if (d < 0.3 || but.t > 12) { const f = but.fin; but = null; dx = dz = 0; f && f(); }
  }
  const n = Math.hypot(dx, dz);
  if (!n) { robot.rotation.y *= 1 - Math.min(1, dt * 3); return false; } // à l'arrêt, il se tourne vers vous
  const p = robot.position, avantX = p.x;
  p.x = T.MathUtils.clamp(p.x + (dx / n) * vitesse * dt, -BORD.x, BORD.x);
  p.z = T.MathUtils.clamp(p.z + (dz / n) * vitesse * dt, BORD.zMin, BORD.zMax);
  for (const o of oeuvres) { // on contourne les socles
    const ex = p.x - o.x, ez = p.z - o.z, e = Math.hypot(ex, ez);
    if (e < 2.6) { const a = Math.atan2(ez, ex) + (but ? 0.06 : 0); p.x = o.x + Math.cos(a) * 2.6; p.z = o.z + Math.sin(a) * 2.6; }
  }
  buter(p, avantX);
  const cap = Math.atan2(dx, dz) - robot.rotation.y;
  robot.rotation.y += Math.atan2(Math.sin(cap), Math.cos(cap)) * Math.min(1, dt * 10);
  return true;
}

function image(t) {
  const dt = Math.min(0.05, (t - avant) / 1000); avant = t;
  if (!ouvert() || fiche.open) {
    const bouge = !fiche.open && avancer(dt), p = robot.position, an = anX(p.x);
    // l'époque change le robot et l'interface
    if (an !== anAffiche) {
      anAffiche = an; $("annee").textContent = Math.min(2046, Math.max(2006, an));
      const m = modeles.reduce((b, [a], i) => (Math.abs(a - an) < Math.abs(modeles[b][0] - an) ? i : b), 0);
      if (m !== modele) { if (modele >= 0) saut = 0; modele = m; modeles.forEach(([, g], i) => (g.visible = i === m)); document.body.dataset.epoque = modeles[m][0]; }
    }
    saut = Math.min(1, saut + dt * 4);
    robot.scale.setScalar(calme ? 1 : 0.55 + 0.45 * saut + Math.sin(saut * Math.PI) * 0.2);
    robot.position.y = calme ? 0 : bouge ? Math.abs(Math.sin(t / 90)) * 0.16 : modele > 2 ? Math.sin(t / 500) * 0.1 + 0.1 : 0;
    for (const b of bougies) b.position.y = b.userData.y + (calme ? 0 : Math.sin(t / 900 + b.userData.ph) * 0.35);
    etoiles.position.set(p.x, 0, p.z);
    const tv = calme ? 0 : t; // le vif d'or file autour du robot
    vif.position.set(p.x + Math.cos(tv / 700) * 7, 5 + Math.sin(tv / 430) * 1.6, p.z + Math.sin(tv / 900) * 5 - 2);
    vif.children.forEach((a, i) => { if (i) a.rotation.z = a.userData.sens * Math.sin(tv / 45) * 0.6; });
    // l'œuvre la plus proche
    let pres = null, d = 4.6;
    for (const o of oeuvres) { const e = Math.hypot(o.x - p.x, o.z - p.z); if (e < d) { d = e; pres = o; } }
    if (pres !== proche && !fiche.open) {
      proche = pres; $("invite").hidden = !pres; anneau.visible = !!pres;
      if (pres) { $("invite-titre").textContent = pres.titre; anneau.position.set(pres.x, 0.06, pres.z); anneau.material.color.set(pres.couleur); }
    }
    for (const o of oeuvres) if (o.efface) nettete(o, calme ? 0.35 : 0.3 + 0.16 * Math.sin(t / 700 + o.x));
    // caméra, lumière, teinte de l'époque
    const r = recul(), k = calme ? 1 : 1 - Math.exp(-dt * 4);
    const haut = camera.aspect < 0.8; // écran en hauteur
    if (fiche.open) { // on s'approche de l'œuvre, la fiche reste à côté (ou dessous sur téléphone)
      const c = haut ? 0 : 3.4;
      camera.position.lerp(oeil.set(proche.x + c, haut ? 8 : 5, proche.z + (haut ? 17 : 10.5)), k);
      regard.lerp(oeil.set(proche.x + c, haut ? -2.5 : 1.7, proche.z), k);
    } else {
      camera.position.lerp(oeil.set(p.x, 10.5 * r, p.z + 15.5 * r), k);
      regard.lerp(oeil.set(p.x, 1.4, p.z - 4), k);
    }
    camera.lookAt(regard);
    soleil.position.set(p.x - 14, 30, p.z + 12); soleil.target.position.set(p.x, 0, p.z - 4);
    animer(t);
    for (const q of portes) { const o = q.ouverte ? 0 : 0.8 + 0.15 * Math.sin(t / 300); q.v.material.opacity += (o - q.v.material.opacity) * Math.min(1, dt * 3); q.v.visible = q.v.material.opacity > 0.02; if (!calme) q.t.offset.y = -t / 2600; }
    if (!ORIGINE) { habiller(p.x, dt); rendu.render(scene, camera); return requestAnimationFrame(image); }
    const [a, b] = an < 2026 ? [0, 1] : [1, 2];
    couleur.lerpColors(CIEL[a][1], CIEL[b][1], T.MathUtils.clamp((an - CIEL[a][0]) / 20, 0, 1));
    scene.background.copy(couleur); scene.fog.color.copy(couleur);
    rendu.render(scene, camera);
  }
  requestAnimationFrame(image);
}
modeles[2][1].visible = true;
camera.lookAt(regard); rendu.render(scene, camera);
requestAnimationFrame(image);
document.body.classList.add("pret");
window.Musee = { portes, robot: robot.position, oeuvres, allerVoir: (id) => allerVoir(oeuvres.find((o) => o.id === id)) }; // pour les tests