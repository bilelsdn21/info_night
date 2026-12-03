// Musée des réussites de l'Humanité, 2006 → 2046 (Nuit de l'Info 2026)
//   /            le musée en 3D            (public/)
//   /collection  la même collection en texte, sans JavaScript (accessibilité)
//   /depot       les équipes y déposent leurs défis → exposés dans le musée, servis sur /c/<nom>/
// Le contenu des œuvres est dans data/musee.json.
try { process.loadEnvFile(); } catch {} // secrets locaux (.env) ; sur Render : Environment

const express = require("express");
const path = require("path");
const fs = require("fs");
const { store, safeSlug, safeRel } = require("./storage");

const app = express();
const PORT = process.env.PORT || 3000;
const ON_RENDER = Boolean(process.env.RENDER);
const DROP_PASSWORD = process.env.DROP_PASSWORD || "";
const DROP_OPEN = ON_RENDER ? Boolean(DROP_PASSWORD) : true;
const MAX_FILE_MB = 25;

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const musee = () => JSON.parse(fs.readFileSync(path.join(__dirname, "data", "musee.json"), "utf8"));

app.use(express.json({ limit: "100kb" }));
app.use("/vendor", express.static(path.join(__dirname, "public", "vendor"), { maxAge: "30d" }));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

app.get("/favicon.ico", (req, res) => res.redirect(301, "/icone.svg"));
app.get("/api/health", (req, res) => res.json({ status: "ok", storage: store.backend }));
app.get("/api/musee", (req, res) => res.json(musee()));

// ---------------- défis déposés par les équipes ----------------
function summarize(c) {
  const m = c.meta || {};
  return {
    slug: c.slug, title: m.title || c.slug, author: m.author || "", type: m.type || "Défi", description: m.description || "",
    url: m.url || "", fileCount: c.files.length, updated: m.updated || 0,
    href: m.url && !c.files.length ? m.url : `/c/${c.slug}/`,
  };
}
async function defis() {
  const all = await Promise.all((await store.slugs()).map((s) => store.get(s)));
  return all.filter(Boolean).map(summarize).sort((a, b) => a.title.localeCompare(b.title));
}
app.get("/api/defis", wrap(async (req, res) => res.json(await defis())));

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
    description: str(req.body.description, 400), url, updated: Date.now(),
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
  if (file) return res.set("Cache-Control", "no-cache").type(path.extname(rel) || "application/octet-stream").send(file.data);
  if (req.params[0]) return next();
  const s = summarize(c);
  if (!s.fileCount && s.url) return res.redirect(s.url);
  res.send(page(s.title, `<h1>${esc(s.title)}</h1><p>Ce défi n'a pas de page <code>index.html</code>. Voici ses fichiers :</p><ul>${
    c.files.map((f) => `<li><a href="${f.path.split("/").map(encodeURIComponent).join("/")}">${esc(f.path)}</a></li>`).join("")}</ul>`));
}));
app.get("/c/:slug", (req, res, next) => (!req.path.endsWith("/") && safeSlug(req.params.slug) ? res.redirect(301, `/c/${req.params.slug}/`) : next()));

// ---------------- la collection en texte (aucun JavaScript nécessaire) ----------------
const page = (titre, corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)} · Musée des réussites</title><meta name="description" content="Musée des réussites de l'Humanité, de 2006 à 2046.">
<link rel="icon" href="/icone.svg"><link rel="stylesheet" href="/css/musee.css"></head><body class="texte">
<a class="evitement" href="#contenu">Aller au contenu</a>
<header class="bandeau"><a class="enseigne" href="/">Musée des réussites</a><nav aria-label="Principale"><a href="/">Visite en 3D</a> <a href="/collection">Collection</a> <a href="/depot">Exposer un défi</a></nav></header>
<main id="contenu">${corps}</main></body></html>`;

app.get("/collection", wrap(async (req, res) => {
  const m = musee(), d = await defis();
  const oeuvre = (o) => `<article id="${o.id}" class="cartel"><p class="an">${o.an}${o.an > 2026 ? ' <span class="futur">Souvenir du futur, imaginé</span>' : ""}</p><h3>${esc(o.titre)}</h3><p>${esc(o.texte)}</p></article>`;
  res.send(page("La collection", `<h1>La collection</h1>
<p class="chapo">Ce que l'Humanité a réussi entre 2006 et 2046. Jusqu'en 2026, tout est vrai. Après 2026, ce sont des souvenirs rapportés du futur : nous les avons imaginés.</p>
<nav class="sommaire" aria-label="Salles"><ul>${m.salles.map((s) => `<li><a href="#salle-${s.id}" style="--c:${s.couleur}">${esc(s.nom)}</a></li>`).join("")}<li><a href="#defis">Exposition éphémère</a></li></ul></nav>
${m.salles.map((s) => `<section id="salle-${s.id}" class="salle" style="--c:${s.couleur}"><h2>${esc(s.nom)}</h2><p>${esc(s.resume)}</p><div class="cartels">${
    m.oeuvres.filter((o) => o.salle === s.id).sort((a, b) => a.an - b.an).map(oeuvre).join("")}</div></section>`).join("")}
<section id="defis" class="salle"><h2>Exposition éphémère</h2><p>Les défis réalisés par l'équipe pendant la Nuit de l'Info 2026.</p>${
    d.length ? `<div class="cartels">${d.map((x) => `<article class="cartel"><p class="an">2026</p><h3><a href="${esc(x.href)}">${esc(x.title)}</a></h3><p>${esc(x.description)}</p><p>${esc(x.author)}</p></article>`).join("")}</div>` : "<p>Les œuvres sont en cours d'accrochage.</p>"}</section>`));
}));

app.use((req, res) => req.path.startsWith("/api/") ? res.status(404).json({ error: "Introuvable" })
  : res.status(404).send(page("Salle introuvable", `<h1>Cette salle n'existe pas encore</h1><p>Peut-être en 2046. En attendant, <a href="/">retournez au musée</a> ou parcourez <a href="/collection">la collection</a>.</p>`)));
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") return res.status(413).json({ error: `Fichier trop lourd (maximum ${MAX_FILE_MB} Mo).` });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Données illisibles." });
  console.error(err);
  res.status(500).json({ error: "Erreur du serveur." });
});

app.listen(PORT, () => console.log(`Musée ouvert : http://localhost:${PORT}  (stockage : ${store.backend})`));
