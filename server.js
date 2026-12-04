// Les Nuits de 2026 : un monde ouvert, 2006 ↔ 2046 (Nuit de l'Info 2026)
//   /            le jeu                         (public/)
//   /collection  tout le contenu en texte, sans JavaScript (accessibilité)
//   /depot       les équipes déposent leurs projets → un lieu du monde, servi sur /c/<nom>/
// Lieux et souvenirs : data/monde.json
try { process.loadEnvFile(); } catch {} // secrets locaux (.env) ; sur Render : Environment

const express = require("express");
const { WebSocketServer } = require("ws");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { store, safeSlug, safeRel } = require("./storage");

const app = express();
const PORT = process.env.PORT || 3000;
const ON_RENDER = Boolean(process.env.RENDER);
const DROP_PASSWORD = process.env.DROP_PASSWORD || "";
const DROP_OPEN = ON_RENDER ? Boolean(DROP_PASSWORD) : true;
const MAX_FILE_MB = 25;

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const monde = () => JSON.parse(fs.readFileSync(path.join(__dirname, "data", "monde.json"), "utf8"));

app.use("/api/desert", express.json({ limit: "2mb" })); // une fiche peut avoir une photo
app.use(express.json({ limit: "100kb" }));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

app.get("/favicon.ico", (req, res) => res.redirect(301, "/icone.svg"));
app.get("/api/health", (req, res) => res.json({ status: "ok", storage: store.backend }));

// chaque lieu avec le projet qui l'occupe (le dernier déposé)
async function carte() {
  const m = monde(), d = await projets();
  m.lieux.forEach((l) => (l.projet = d.filter((p) => p.lieu === l.id).sort((a, b) => b.updated - a.updated)[0] || null));
  return m;
}
app.get("/api/monde", wrap(async (req, res) => res.json(await carte())));

// ---------------- projets déposés par l'équipe ----------------
function summarize(c) {
  const m = c.meta || {};
  return {
    slug: c.slug, title: m.title || c.slug, author: m.author || "", type: m.type || "Défi", description: m.description || "",
    lieu: m.lieu || "", epoque: m.epoque === "passe" ? "passe" : "futur",
    url: m.url || "", fileCount: c.files.length, updated: m.updated || 0,
    href: m.url && !c.files.length ? m.url : `/c/${c.slug}/`,
  };
}
async function projets() {
  const all = await Promise.all((await store.slugs()).map((s) => store.get(s)));
  return all.filter(Boolean).map(summarize).sort((a, b) => a.title.localeCompare(b.title));
}

function guard(req, res, next) {
  if (!DROP_OPEN) return res.status(403).json({ error: "Le dépôt est fermé sur ce serveur." });
  if (DROP_PASSWORD && req.get("x-drop-password") !== DROP_PASSWORD) return res.status(401).json({ error: "Mot de passe incorrect." });
  next();
}
app.get("/api/drop/status", (req, res) => res.json({ open: DROP_OPEN, needsPassword: Boolean(DROP_PASSWORD), maxFileMb: MAX_FILE_MB }));

app.post("/api/drop/:slug/meta", guard, wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  if (!slug) return res.status(400).json({ error: "Adresse invalide : lettres minuscules, chiffres et tirets." });
  const str = (v, n) => String(v || "").trim().slice(0, n);
  const url = str(req.body.url, 300);
  if (url && !/^https?:\/\//i.test(url)) return res.status(400).json({ error: "Le lien doit commencer par https://" });
  await store.saveMeta(slug, {
    title: str(req.body.title, 80) || slug, author: str(req.body.author, 60), type: str(req.body.type, 30),
    description: str(req.body.description, 400), url,
    lieu: monde().lieux.some((l) => l.id === req.body.lieu) ? req.body.lieu : "", epoque: req.body.epoque === "passe" ? "passe" : "futur", updated: Date.now(),
  });
  res.json({ slug });
}));
app.put("/api/drop/:slug/file", guard, express.raw({ type: () => true, limit: MAX_FILE_MB + "mb" }), wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug), rel = safeRel(req.query.path);
  if (!slug || !rel || rel === "challenge.json") return res.status(400).json({ error: "Nom de fichier refusé." });
  await store.saveFile(slug, rel, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0));
  res.status(201).json({ saved: rel });
}));
app.delete("/api/drop/:slug", guard, wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  if (!slug) return res.status(400).json({ error: "Adresse invalide." });
  await store.remove(slug);
  res.json({ deleted: slug });
}));

// ---------------- Desert Guard : la carte partagée des ressources du désert ----------------
// Les fiches sont gardées dans la base. Les trajets GPS, eux, restent sur l'appareil du visiteur : ils sont refusés ici.
const desert = (async () => {
  const { Store: Desert } = require("./desert-store"), dossier = fs.mkdtempSync(path.join(os.tmpdir(), "desert-"));
  let lu = true, plus_tard = null;
  const sauve = await store.kvGet("desert").catch((e) => { lu = false; console.error("désert :", e.message); });
  if (sauve) fs.writeFileSync(path.join(dossier, "db.json"), JSON.stringify(sauve));
  const d = new Desert(dossier);
  d.save = () => { clearTimeout(plus_tard); if (lu) plus_tard = setTimeout(() => store.kvSet("desert", d.data).catch((e) => console.error("désert :", e.message)), 1500); };
  return d;
})();
let envois = 0; setInterval(() => (envois = 0), 60000).unref(); // au plus 300 envois par minute
app.get("/api/desert/health", (req, res) => res.json({ ok: true, serverTime: Date.now(), version: 1 }));
app.get("/api/desert/resources", wrap(async (req, res) => {
  const serverTime = Date.now(), bb = String(req.query.bbox || "").split(",").map(Number);
  res.set("Cache-Control", "no-store").json({ ...(await desert).resources(Number(req.query.since) || 0, bb.length === 4 && bb.every(Number.isFinite) ? bb : null), serverTime });
}));
app.post("/api/desert/sync", wrap(async (req, res) => {
  const ops = req.body?.ops, d = await desert;
  if (!Array.isArray(ops) || ops.length > 200) return res.status(400).json({ error: "ops : tableau de 1 à 200 opérations attendu." });
  if (++envois > 300 || Object.keys(d.data.resources).length > 1500) return res.status(429).json({ error: "Trop d'envois, réessayez plus tard." });
  const permis = ops.filter((o) => ["resource", "verification", "report"].includes(o?.entity));
  res.json({ results: [...d.applyOps(permis), ...ops.filter((o) => !permis.includes(o)).map((o) => ({ opId: o?.opId, status: "rejected", error: "Les trajets restent sur l'appareil." }))], serverTime: Date.now() });
}));

// un lien de retour vers le monde, ajouté aux pages des projets
function avecRetour(html) {
  const lien = `<a href="/" data-retour style="all:initial;position:fixed;left:14px;bottom:14px;z-index:99999;padding:13px 20px;border-radius:99px;background:#ffd83d;color:#17202a;font:800 17px/1.2 system-ui,sans-serif;cursor:pointer;border:3px solid #17202a;box-shadow:0 0 0 3px #fff,0 6px 18px rgba(0,0,0,.45)">← Retour au monde</a>`;
  const i = html.toLowerCase().lastIndexOf("</body>");
  return i < 0 ? html + lien : html.slice(0, i) + lien + html.slice(i);
}
app.get("/c/:slug/*", wrap(async (req, res, next) => {
  const slug = safeSlug(req.params.slug), c = slug && (await store.get(slug));
  if (!c) return next();
  let rel = req.params[0];
  if (!rel || rel.endsWith("/")) rel += "index.html";
  rel = safeRel(rel);
  if (!rel || rel === "challenge.json") return next();
  let file = await store.readFile(slug, rel);
  if (!file && !path.extname(rel)) {
    if ((file = await store.readFile(slug, rel + ".html"))) rel += ".html";
    else if (await store.readFile(slug, rel + "/index.html")) return res.redirect(301, `/c/${slug}/${req.params[0]}/`);
  }
  if (!file && c.meta?.spa && !path.extname(rel)) file = await store.readFile(slug, (rel = "index.html")); // application à plusieurs écrans : elle lit elle-même l'adresse
  if (file) {
    res.set("Cache-Control", "no-cache").type(path.extname(rel) || "application/octet-stream");
    if (/\.html?$/i.test(rel)) return res.send(avecRetour(file.data.toString("utf8")));
    // jeux Unity compressés : le navigateur doit savoir les ouvrir
    const z = rel.match(/(\.(?:js|wasm|data|json))\.(gz|br)$/i);
    if (z) return res.type(z[1]).set("Content-Encoding", z[2].toLowerCase() === "gz" ? "gzip" : "br").send(file.data);
    // vidéos : Safari et l'iPhone les demandent par morceaux
    const bouts = req.range(file.data.length);
    res.set("Accept-Ranges", "bytes");
    if (Array.isArray(bouts) && bouts.type === "bytes" && bouts.length === 1) {
      const { start, end } = bouts[0];
      return res.status(206).set("Content-Range", `bytes ${start}-${end}/${file.data.length}`).send(file.data.subarray(start, end + 1));
    }
    return res.send(file.data);
  }
  if (req.params[0]) return next();
  const s = summarize(c);
  if (!s.fileCount && s.url) return res.redirect(s.url);
  res.send(page(s.title, `<h1>${esc(s.title)}</h1><p>Ce projet n'a pas de page <code>index.html</code>. Voici ses fichiers :</p><ul>${
    c.files.map((f) => `<li><a href="${f.path.split("/").map(encodeURIComponent).join("/")}">${esc(f.path)}</a></li>`).join("")}</ul>`));
}));
app.get("/c/:slug", (req, res, next) => (!req.path.endsWith("/") && safeSlug(req.params.slug) ? res.redirect(301, `/c/${req.params.slug}/`) : next()));

// ---------------- tout le contenu en texte (aucun JavaScript nécessaire) ----------------
const page = (titre, corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)} · Les Nuits de 2026</title><link rel="icon" href="/icone.svg"><link rel="stylesheet" href="/css/monde.css"></head><body class="texte">
<a class="evitement" href="#contenu">Aller au contenu</a>
<header><a class="marque" href="/">Les Nuits de 2026</a><nav aria-label="Principale"><a href="/">Jouer</a> <a href="/collection">Version texte</a> <a href="/depot">Déposer un projet</a></nav></header>
<main id="contenu">${corps}</main></body></html>`;

app.get("/collection", wrap(async (req, res) => {
  const m = await carte();
  res.send(page("Version texte", `<h1>Le musée des réussites</h1>
<p class="chapo">Ce que l'Humanité a réussi entre 2006 et 2046. Jusqu'en 2026, tout est vrai. Après, ce sont des souvenirs du futur, que nous avons imaginés.</p>
<h2>Les lieux</h2><ul class="fiches">${m.lieux.map((l) => `<li><h3>${esc(l.nom)}</h3><p>${esc(l.texte)}</p>${l.projet ? `<p><a href="${esc(l.projet.href)}">Entrer : ${esc(l.projet.title)}</a></p>` : "<p><em>Ce lieu attend son projet.</em></p>"}</li>`).join("")}<li><h3>Le Nuage</h3><p>Il a avalé tout un musée. Dedans, huit archives ont été modifiées.</p><p><a href="/c/bug-dans-la-matrice/">Entrer : Musée 2046</a></p></li></ul>
<h2>Les souvenirs</h2><ul class="fiches">${m.souvenirs.map((s) => `<li><p class="an">${s.an}${s.an > 2026 ? " <span>imaginé</span>" : ""}</p><h3>${esc(s.titre)}</h3><p>${esc(s.texte)}</p></li>`).join("")}</ul>
<h2>Dans le musée</h2><p><a href="/c/musee/">Entrer dans le musée en 3D</a></p><ul class="fiches">${JSON.parse(fs.readFileSync(path.join(__dirname, "challenges", "musee", "musee.json"), "utf8")).oeuvres.sort((a, b) => a.an - b.an).map((s) => `<li><p class="an">${s.an}${s.an > 2026 ? " <span>imaginé</span>" : ""}</p><h3>${esc(s.titre)}</h3><p>${esc(s.texte)}</p></li>`).join("")}</ul>`));
}));

app.use((req, res) => req.path.startsWith("/api/") ? res.status(404).json({ error: "Introuvable" })
  : res.status(404).send(page("Lieu introuvable", `<h1>Ce lieu n'existe pas encore</h1><p>Peut-être en 2046. En attendant, <a href="/">retournez au monde</a>.</p>`)));
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") return res.status(413).json({ error: `Fichier trop lourd (maximum ${MAX_FILE_MB} Mo).` });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Données illisibles." });
  console.error(err);
  res.status(500).json({ error: "Erreur du serveur." });
});

const serveur = app.listen(PORT, () => console.log(`Monde ouvert : http://localhost:${PORT}  (stockage : ${store.backend})`));

// L'offre gratuite de Render endort le site après 15 minutes sans visite : il se rend visite lui-même.
if (process.env.RENDER_EXTERNAL_URL) setInterval(() => fetch(process.env.RENDER_EXTERNAL_URL + "/api/health").catch(() => {}), 10 * 60 * 1000);

// ---------------- se promener à plusieurs (positions en mémoire seulement) ----------------
const COULEURS = ["#f07a2b", "#3f7fd0", "#c9443c", "#2f9d78", "#e0b03a", "#8a62c4", "#d9778f", "#4aa7b8"];
const gens = new Map(), bouges = new Set(); // connexion → joueur
let numero = 0;
const memeSite = (req) => { try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; } };
const wss = new WebSocketServer({ server: serveur, path: "/ensemble", maxPayload: 300, verifyClient: ({ req }) => gens.size < 80 && memeSite(req) });
const atous = (m, sauf) => { const t = JSON.stringify(m); for (const c of wss.clients) if (c !== sauf && c.readyState === 1 && gens.has(c)) c.send(t); };
wss.on("connection", (ws) => {
  let jetons = 40; const recharge = setInterval(() => (jetons = 40), 1000); // au plus 40 messages par seconde
  ws.vivant = true; ws.on("pong", () => (ws.vivant = true)); ws.on("error", () => {});
  ws.on("message", (brut) => {
    if (--jetons < 0) return;
    let m; try { m = JSON.parse(brut); } catch { return; }
    if (!m || typeof m !== "object") return;
    let j = gens.get(ws);
    if (typeof m.n === "string") {
      const n = m.n.replace(/[\p{C}]/gu, "").trim().slice(0, 16) || "Visiteur", c = COULEURS.includes(m.c) ? m.c : COULEURS[0];
      if (!j) { j = { id: ++numero, n, c, a: 2026, x: 1300, y: 1560, f: 1, b: 0 }; gens.set(ws, j); ws.send(JSON.stringify({ tous: [...gens.values()].filter((g) => g !== j && !g.parti) })); }
      if (Number.isInteger(m.a)) j.a = Math.max(2006, Math.min(2046, m.a)); // l'année où il veut vivre
      Object.assign(j, { n, c }); atous({ plus: j }, ws);
    }
    if (!j) return;
    if (m.q) { if (!j.parti) { j.parti = true; atous({ moins: j.id }, ws); } return; } // au revoir
    j.vu = Date.now();
    if (j.parti) { j.parti = false; atous({ plus: j }, ws); }
    if (Array.isArray(m.p) && m.p.slice(0, 2).every(Number.isFinite)) { j.x = Math.max(0, Math.min(2600, Math.round(m.p[0]))); j.y = Math.max(0, Math.min(1900, Math.round(m.p[1]))); j.f = m.p[2] < 0 ? -1 : 1; j.b = m.p[3] ? 1 : 0; bouges.add(j); }
    if (Number.isInteger(m.d) && m.d >= 0 && m.d < 5) atous({ dit: [j.id, m.d] }, ws);
  });
  ws.on("close", () => { clearInterval(recharge); const j = gens.get(ws); gens.delete(ws); bouges.delete(j); if (j) atous({ moins: j.id }); });
});
setInterval(() => { if (bouges.size) { atous({ pos: [...bouges].map((j) => [j.id, j.x, j.y, j.f, j.b]) }); bouges.clear(); } }, 125);
// sans nouvelles depuis 9 secondes (réseau coupé, onglet en veille) : on ne l'affiche plus, il réapparaîtra au prochain signe
setInterval(() => { for (const j of gens.values()) if (!j.parti && Date.now() - j.vu > 9000) { j.parti = true; atous({ moins: j.id }); } }, 1500);
setInterval(() => { for (const c of wss.clients) { if (!c.vivant) c.terminate(); else { c.vivant = false; c.ping(); } } }, 30000);
