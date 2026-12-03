// Le musée en 3D. Gauche → droite : les années. Avant → fond : les salles.
import * as T from "/vendor/three.module.min.js";
import { sculpture, robots } from "/js/formes.js";

const $ = (id) => document.getElementById(id);
const PAS = 3.4;                                   // longueur d'une année dans le musée
const xAn = (an) => (an - 2026) * PAS, anX = (x) => Math.round(2026 + x / PAS);
const Z_SALLE = (i) => (i - 2) * 11, Z_DEFIS = 34;
const BORD = { x: 74, zMin: -26, zMax: 40 };
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const memoire = {
  lire() { try { return new Set(JSON.parse(localStorage.getItem("souvenirs") || "[]")); } catch { return new Set(); } },
  ecrire(s) { try { localStorage.setItem("souvenirs", JSON.stringify([...s])); } catch {} },
};
const vus = memoire.lire();

const [musee, defis] = await Promise.all([
  fetch("/api/musee").then((r) => r.json()),
  fetch("/api/defis").then((r) => r.json()).catch(() => []),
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
const CIEL = [[2006, "#e9e0cb"], [2026, "#dfe7e3"], [2046, "#bfe6dc"]].map(([a, c]) => [a, new T.Color(c)]);
scene.background = CIEL[1][1].clone();
scene.fog = new T.Fog(scene.background, 55, 110);
const camera = new T.PerspectiveCamera(42, 1, 0.5, 160);
scene.add(new T.HemisphereLight("#ffffff", "#b9c4bf", 1.55));
const soleil = new T.DirectionalLight("#fff6e8", 1.75);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
Object.assign(soleil.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 90 });
soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.04;
scene.add(soleil, soleil.target);

// ---------- textes peints ----------
await document.fonts.load('800 100px "Bricolage Grotesque"').catch(() => {});
function texte(t, { taille = 160, couleur = "#14231f", haut = 2, opacite = 1 } = {}) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), police = `800 ${taille}px "Bricolage Grotesque", sans-serif`;
  g.font = police; c.width = Math.ceil(g.measureText(t).width) + 20; c.height = Math.ceil(taille * 1.2);
  g.font = police; g.fillStyle = couleur; g.textBaseline = "middle"; g.fillText(t, 10, c.height / 2);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
  return new T.Mesh(new T.PlaneGeometry((haut * c.width) / c.height, haut), new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: opacite, depthWrite: false }));
}
const auSol = (m, x, z, y = 0.04) => { m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m; };

// ---------- bâtiment ----------
const plat = (w, d, coul, x, z, y = 0) => {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: coul, roughness: 0.95 }));
  m.receiveShadow = true; return auSol(m, x, z, y);
};
plat(260, 150, "#dfe5e1", 0, 5);
const PAPIER = new T.Color("#f4f6f3");
// chaque salle : le passé est en couleur, le futur est une page blanche que les souvenirs sauvés repeignent
for (const s of Object.values(salles)) {
  plat(BORD.x, 10.5, s.couleur, -BORD.x / 2, s.z, 0.01);
  s.futur = plat(BORD.x, 10.5, PAPIER, BORD.x / 2, s.z, 0.01).material;
  for (const x of [-60, -42.5, -25.5, -8.5]) auSol(texte(s.nom, { couleur: "#fbfcfa", haut: 1.9 }), x, s.z + 4);
  for (const x of [8.5, 25.5, 42.5, 60]) auSol(texte(s.nom, { haut: 1.9 }), x, s.z + 4);
  for (let an = 2006; an <= 2046; an += 5) auSol(texte(String(an), { haut: 1.9, opacite: an > 2026 ? 0.4 : 1 }), xAn(an), s.z + 4);
}
function repeindre() {
  for (const s of Object.values(salles)) {
    const o = futurs.filter((f) => f.salle === s.id), part = o.filter((f) => vus.has(f.id)).length / o.length;
    s.futur.color.copy(PAPIER).lerp(couleurTmp.set(s.couleur), part);
  }
}
const couleurTmp = new T.Color();
repeindre();
plat(64, 9, "#14231f", 0, Z_DEFIS, 0.02);
auSol(texte("Exposition éphémère : les défis de la nuit", { haut: 1.5 }), 0, Z_DEFIS + 5.4);
const mur = new T.Mesh(new T.BoxGeometry(260, 12, 1), new T.MeshStandardMaterial({ color: "#f4f6f3", roughness: 0.9 }));
mur.position.set(0, 6, -30); mur.receiveShadow = true; scene.add(mur);
[["On ne savait pas encore.", -60], ["On essayait tout.", -30], ["Vous êtes ici.", 0], ["On s'est souvenu.", 31], ["Il restait une place.", 62]].forEach(([t, x]) => {
  const m = texte(t, { haut: 2.3 }); m.position.set(x, 2.1, -29.4); scene.add(m);
});

// ---------- œuvres ----------
const socleGeo = new T.CylinderGeometry(1.75, 1.85, 0.9, 40);
const socleMat = new T.MeshStandardMaterial({ color: "#fbfcfa", roughness: 0.8 });
const oeuvres = [];
function exposer(o, x, z, couleur, forme) {
  const g = new T.Group(); g.position.set(x, 0, z);
  const socle = new T.Mesh(socleGeo, socleMat); socle.position.y = 0.45; socle.castShadow = socle.receiveShadow = true;
  const s = sculpture(forme, couleur); s.position.y = 0.95;
  const an = texte(String(o.an), { haut: 0.62 }); an.position.set(0, 0.5, 1.88);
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
robot.position.set(0, 0, 4);
scene.add(robot);
const anneau = new T.Mesh(new T.RingGeometry(2.1, 2.3, 48), new T.MeshBasicMaterial({ color: "#14231f" }));
auSol(anneau, 0, 0, 0.06); anneau.visible = false;

// ---------- déplacement ----------
const touches = new Set();
const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
let anAffiche = 0;
let but = null, proche = null, visite = null, modele = -1, saut = 1;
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
if ("speechSynthesis" in window) $("f-ecouter").onclick = () => {
  if (speechSynthesis.speaking) return speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(`${$("f-titre").textContent}. ${$("f-texte").textContent}`);
  u.lang = "fr-FR"; speechSynthesis.speak(u);
}; else $("f-ecouter").hidden = true;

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
let accueilVu = false; try { accueilVu = sessionStorage.getItem("accueil"); sessionStorage.setItem("accueil", "1"); } catch {}
if (!accueilVu) $("accueil").showModal();

// ---------- boucle ----------
function taille() {
  rendu.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener("resize", taille); taille();
const recul = () => (camera.aspect < 0.8 ? 1.3 : 1);
const oeil = new T.Vector3(), regard = new T.Vector3(0, 1, 4), couleur = new T.Color();
camera.position.set(0, 10.5, 19.5);
let avant = performance.now();

function avancer(dt) {
  let dx = 0, dz = 0;
  for (const t of touches) { dx += DIR[t][0]; dz += DIR[t][1]; }
  if (dx || dz) visite = null;
  let vitesse = 13;
  if (!dx && !dz && but) {
    dx = but.x - robot.position.x; dz = but.z - robot.position.z; but.t += dt;
    const d = Math.hypot(dx, dz);
    vitesse = Math.min(Math.max(13, d * 1.3), d / Math.max(dt, 0.001));
    if (d < 0.3 || but.t > 12) { const f = but.fin; but = null; dx = dz = 0; f && f(); }
  }
  const n = Math.hypot(dx, dz);
  if (!n) { robot.rotation.y *= 1 - Math.min(1, dt * 3); return false; } // à l'arrêt, il se tourne vers vous
  const p = robot.position;
  p.x = T.MathUtils.clamp(p.x + (dx / n) * vitesse * dt, -BORD.x, BORD.x);
  p.z = T.MathUtils.clamp(p.z + (dz / n) * vitesse * dt, BORD.zMin, BORD.zMax);
  for (const o of oeuvres) { // on contourne les socles
    const ex = p.x - o.x, ez = p.z - o.z, e = Math.hypot(ex, ez);
    if (e < 2.6) { const a = Math.atan2(ez, ex) + (but ? 0.06 : 0); p.x = o.x + Math.cos(a) * 2.6; p.z = o.z + Math.sin(a) * 2.6; }
  }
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
      if (m !== modele) { modele = m; saut = 0; modeles.forEach(([, g], i) => (g.visible = i === m)); document.body.dataset.epoque = modeles[m][0]; }
    }
    saut = Math.min(1, saut + dt * 4);
    robot.scale.setScalar(calme ? 1 : 0.55 + 0.45 * saut + Math.sin(saut * Math.PI) * 0.2);
    robot.position.y = calme ? 0 : bouge ? Math.abs(Math.sin(t / 90)) * 0.16 : modele > 2 ? Math.sin(t / 500) * 0.1 + 0.1 : 0;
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
window.Musee = { robot: robot.position, oeuvres, allerVoir: (id) => allerVoir(oeuvres.find((o) => o.id === id)) }; // pour les tests
