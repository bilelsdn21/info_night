// =============================================================
//  HOGWARTS STARTER — server.js
//    1. serves everything inside /public (your pages)
//    2. a small JSON API under /api/...
//    3. the DROP ZONE + the STORY that links every challenge
//  Beginners: to add a page, just drop an .html file in /public.
// =============================================================
// Load secrets from a local .env file if there is one (e.g. DATABASE_URL). On Render, use Environment settings instead.
try { process.loadEnvFile(); } catch {}

const express = require("express");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { store, safeSlug, safeRel } = require("./storage");

const app = express();
const PORT = process.env.PORT || 3000; // Render gives us PORT automatically
const ON_RENDER = Boolean(process.env.RENDER); // Render sets RENDER=true

app.use(express.json({ limit: "200kb" }));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

// Small helper so async errors become clean 500s instead of crashes
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const spells = require("./data/spells.json");

// ---- Browsers ask for /favicon.ico on pages without an icon (e.g. dropped challenges): answer with the lightning bolt ----
app.get("/favicon.ico", (req, res) => {
  res.type("image/svg+xml").set("Cache-Control", "public, max-age=86400")
    .send(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">⚡</text></svg>`);
});

// ---- Health check (Render uses it to know the app is alive) ----
app.get("/api/health", (req, res) => res.json({ status: "Mischief managed", storage: store.backend, time: new Date() }));

// ---- Spells ----
app.get("/api/spells", (req, res) => {
  const q = (req.query.q || "").toLowerCase();
  res.json(q ? spells.filter((s) => s.name.toLowerCase().includes(q) || s.effect.toLowerCase().includes(q)) : spells);
});
app.get("/api/spells/random", (req, res) => res.json(spells[Math.floor(Math.random() * spells.length)]));

// ---- House points (saved in PostgreSQL when available) ----
const HOUSES = ["gryffindor", "slytherin", "ravenclaw", "hufflepuff"];
app.get("/api/houses", wrap(async (req, res) => {
  res.json(await store.kvGet("houses", { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 }));
}));
app.post("/api/houses/:house/points", wrap(async (req, res) => {
  const house = req.params.house.toLowerCase();
  const amount = Number(req.body.amount);
  if (!HOUSES.includes(house)) return res.status(404).json({ error: "Unknown house" });
  if (!Number.isFinite(amount) || Math.abs(amount) > 100) return res.status(400).json({ error: "amount must be between -100 and 100" });
  const pts = await store.kvGet("houses", { gryffindor: 0, slytherin: 0, ravenclaw: 0, hufflepuff: 0 });
  pts[house] += amount;
  await store.kvSet("houses", pts);
  res.json(pts);
}));

// ---- Owl Post (contact form example) ----
app.get("/api/owls", wrap(async (req, res) => res.json((await store.kvGet("owls", [])).slice(-20).reverse())));
app.post("/api/owls", wrap(async (req, res) => {
  const from = String(req.body.from || "").trim().slice(0, 60);
  const message = String(req.body.message || "").trim().slice(0, 500);
  if (!from || !message) return res.status(400).json({ error: "from and message are required" });
  const owls = await store.kvGet("owls", []);
  const owl = { id: Date.now(), from, message, sentAt: new Date().toISOString() };
  owls.push(owl);
  await store.kvSet("owls", owls.slice(-200));
  res.status(201).json(owl);
}));

// ---- Talking Portrait (rule-based chatbot, no API key needed) ----
app.post("/api/portrait", (req, res) => {
  const text = String(req.body.message || "").toLowerCase();
  const rules = [
    [/hello|hi|bonjour|salut/, "Ah, a visitor! Welcome to the castle. Mind the moving staircases."],
    [/password|mot de passe/, "Passwords? I am a portrait, not a fool. Try a riddle instead."],
    [/dark|candle|book|night|quest|relic/, "The Book of Night was torn apart at midnight… follow the silver ink on the Quest map, quickly!"],
    [/house|maison/, "Every house has its virtues. Take the Sorting quiz and let the Hat decide."],
    [/spell|sort|magic|magie/, () => { const s = spells[Math.floor(Math.random() * spells.length)]; return `Try "${s.name}": it ${s.effect}.`; }],
    [/help|aide/, "Ask me about houses, spells, the quest, or simply say hello."],
    [/castle|château|hogwarts|poudlard/, "Seven floors, a hundred and forty-two staircases, and one very grumpy caretaker."],
    [/bye|au revoir/, "Farewell! Do close the frame behind you."],
  ];
  for (const [re, answer] of rules) if (re.test(text)) return res.json({ reply: typeof answer === "function" ? answer() : answer });
  res.json({ reply: "Hmm… I have hung on this wall for 300 years and never heard such a thing." });
});

// =============================================================
//  DROP ZONE — teammates upload their challenge at /drop
//  Open on your laptop. On Render: closed unless DROP_PASSWORD is set.
// =============================================================
const DROP_PASSWORD = process.env.DROP_PASSWORD || "";
const DROP_OPEN = process.env.DROP_ENABLED === "false" ? false : ON_RENDER ? Boolean(DROP_PASSWORD) : true;
const MAX_FILE_MB = 25;

function dropGuard(req, res, next) {
  if (!DROP_OPEN) return res.status(403).json({ error: "The drop zone is closed on this server. Ask the captain." });
  if (DROP_PASSWORD && req.get("x-drop-password") !== DROP_PASSWORD) return res.status(401).json({ error: "Wrong password, the door stays shut." });
  next();
}

function summarize(c) {
  const m = c.meta || {};
  return {
    slug: c.slug,
    title: m.title || c.slug,
    author: m.author || "Unknown wizard",
    house: m.house || "",
    type: m.type || "Challenge",
    icon: m.icon || "📜",
    description: m.description || "",
    url: m.url || "",
    location: m.location || "",
    intro: m.intro || "",
    created: m.created || 0,
    hasIndex: c.files.some((f) => f.path === "index.html"),
    fileCount: c.files.length,
    size: c.files.reduce((a, f) => a + f.size, 0),
    updated: Math.max(0, m.updated || 0, ...c.files.map((f) => f.mtime)),
  };
}
async function allChallenges() {
  const list = await Promise.all((await store.slugs()).map((s) => store.get(s)));
  return list.filter(Boolean).map(summarize);
}

app.get("/api/drop/status", (req, res) =>
  res.json({ open: DROP_OPEN, needsPassword: Boolean(DROP_PASSWORD), onRender: ON_RENDER, storage: store.backend, maxFileMb: MAX_FILE_MB }));

app.get("/api/challenges", wrap(async (req, res) => res.json((await allChallenges()).sort((a, b) => b.updated - a.updated))));

app.get("/api/challenges/:slug", wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  const c = slug && (await store.get(slug));
  if (!c) return res.status(404).json({ error: "No such challenge" });
  res.json({ ...summarize(c), files: c.files });
}));

app.post("/api/drop/:slug/meta", dropGuard, wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  if (!slug) return res.status(400).json({ error: "Name must be lowercase letters, numbers and dashes" });
  const b = req.body || {};
  const str = (v, n) => String(v || "").trim().slice(0, n);
  const url = str(b.url, 300);
  if (url && !/^https?:\/\//i.test(url)) return res.status(400).json({ error: "The link must start with http:// or https://" });
  const old = (await store.get(slug))?.meta || {};
  const meta = {
    title: str(b.title, 80) || slug,
    author: str(b.author, 60),
    house: HOUSES.includes(b.house) ? b.house : "",
    type: str(b.type, 30),
    icon: str(b.icon, 8) || "📜",
    description: str(b.description, 400),
    url,
    location: str(b.location, 40),
    intro: str(b.intro, 600),
    created: old.created || Date.now(),
    updated: Date.now(),
  };
  await store.saveMeta(slug, meta);
  res.json({ slug, ...meta });
}));

// Upload ONE file: PUT /api/drop/<slug>/file?path=css/style.css  (raw bytes)
app.put("/api/drop/:slug/file", dropGuard, express.raw({ type: () => true, limit: MAX_FILE_MB + "mb" }), wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  const rel = safeRel(req.query.path);
  if (!slug || !rel) return res.status(400).json({ error: `Refused file name: ${req.query.path}` });
  if (rel === "challenge.json") return res.status(400).json({ error: "challenge.json is managed by the drop page" });
  await store.saveFile(slug, rel, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0));
  res.status(201).json({ saved: `${slug}/${rel}` });
}));

app.delete("/api/drop/:slug", dropGuard, wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  if (!slug) return res.status(400).json({ error: "Bad name" });
  await store.remove(slug);
  res.json({ deleted: slug });
}));

// =============================================================
//  THE STORY — every challenge becomes a chapter at a location.
//  Text lives in data/story.json (edit it freely, no restart needed).
// =============================================================
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"];
async function buildStory() {
  const story = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "story.json"), "utf8"));
  const locs = story.locations;
  const challenges = (await allChallenges()).sort((a, b) => (a.created || a.updated) - (b.created || b.updated));

  // 1. challenges that chose a location keep it; 2. the others take the next free one
  const claimed = new Set(challenges.map((c) => c.location).filter((id) => locs.some((l) => l.id === id)));
  const free = locs.filter((l) => !claimed.has(l.id)).map((l) => l.id);
  let overflowN = 0;
  const placed = challenges.map((c) => {
    let loc = locs.find((l) => l.id === c.location);
    if (!loc && free.length) { const id = free.shift(); loc = locs.find((l) => l.id === id); }
    if (!loc) { // more challenges than locations → secret passages along the bottom of the map
      const k = overflowN++;
      loc = { ...story.overflow, id: story.overflow.id + "-" + (k + 1), x: 610 + (k % 3) * 95, y: 650 - Math.floor(k / 3) * 70 };
    }
    return { c, loc };
  });
  placed.sort((a, b) => {
    const ia = locs.indexOf(locs.find((l) => l.id === a.loc.id)), ib = locs.indexOf(locs.find((l) => l.id === b.loc.id));
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.c.title.localeCompare(b.c.title);
  });

  const chapters = placed.map(({ c, loc }, i) => ({
    n: i + 1,
    roman: ROMAN[i + 1] || String(i + 1),
    ...c,
    href: c.url && !c.fileCount ? c.url : `/c/${c.slug}/`,
    external: Boolean(c.url && !c.fileCount),
    location: { id: loc.id, name: loc.name, icon: loc.icon, color: loc.color, x: loc.x, y: loc.y },
    intro: c.intro || loc.intro,
    outro: loc.outro,
    relic: loc.relic,
    relicIcon: loc.relicIcon,
  }));
  chapters.forEach((ch, i) => {
    ch.prev = chapters[i - 1] ? { slug: chapters[i - 1].slug, title: chapters[i - 1].title, place: chapters[i - 1].location.name } : null;
    ch.next = chapters[i + 1] ? { slug: chapters[i + 1].slug, title: chapters[i + 1].title, place: chapters[i + 1].location.name } : null;
  });
  const used = new Set(chapters.map((c) => c.location.id));
  return {
    title: story.title,
    prologue: story.prologue,
    epilogue: story.epilogue,
    chapters,
    locations: locs.map((l) => ({ id: l.id, name: l.name, icon: l.icon, x: l.x, y: l.y, color: l.color, used: used.has(l.id) })),
  };
}
app.get("/api/story", wrap(async (req, res) => res.json(await buildStory())));

// Chapter pages: /chapter/<slug> → one template, filled in by JavaScript
app.get("/chapter/:slug", (req, res) => res.sendFile(path.join(__dirname, "public", "chapter.html")));

// =============================================================
//  SERVING THE DROPPED CHALLENGES: /c/<slug>/...
//  HTML pages get the "story ribbon" injected automatically.
// =============================================================
async function serveChallenge(req, res, next) {
  const slug = safeSlug(req.params.slug);
  const c = slug && (await store.get(slug));
  if (!c) return next();
  let rel = req.params[0] || "";
  if (rel === "" || rel.endsWith("/")) rel += "index.html";
  rel = safeRel(rel);
  if (!rel || rel === "challenge.json") return next();

  let file = await store.readFile(slug, rel);
  if (!file && !path.extname(rel)) {
    file = await store.readFile(slug, rel + ".html");
    if (file) rel += ".html";
    else if (await store.readFile(slug, rel + "/index.html")) return res.redirect(301, `/c/${slug}/${req.params[0]}/`);
  }
  if (!file) {
    if (!rel.endsWith("index.html")) return next();
    const s = summarize(c);
    if (!s.fileCount && s.url) return res.redirect(s.url);
    return res.send(fileListPage(s, c.files));
  }

  res.set("Cache-Control", "no-cache");
  res.type(path.extname(rel) || "application/octet-stream");
  if (/\.html?$/i.test(rel)) {
    let html = file.data.toString("utf8");
    const tag = `<script src="/js/story-frame.js" data-slug="${slug}" defer></script>`;
    if (!html.includes("story-frame.js")) {
      const i = html.toLowerCase().lastIndexOf("</body>");
      html = i >= 0 ? html.slice(0, i) + tag + html.slice(i) : html + tag;
    }
    return res.send(html);
  }
  res.send(file.data);
}
app.get("/c/:slug/*", wrap(serveChallenge));
// "/c/name" (no slash) → "/c/name/". Paths that already end with "/" fall through to the 404 page (no redirect loop).
app.get("/c/:slug", (req, res, next) => (!req.path.endsWith("/") && safeSlug(req.params.slug) ? res.redirect(301, `/c/${req.params.slug}/`) : next()));

function fileListPage(c, files) {
  const rows = files.map((f) => `<li><a href="${f.path.split("/").map(encodeURIComponent).join("/")}">${esc(f.path)}</a> <span class="muted">${(f.size / 1024).toFixed(1)} KB</span></li>`).join("");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(c.title)}</title><link rel="stylesheet" href="/css/magic.css"></head><body>
<header id="nav"></header><main id="main" class="section"><div class="container">
<h1 class="gold-text" style="font-size:clamp(2rem,5vw,3rem)">${esc(c.icon)} ${esc(c.title)}</h1>
<p class="muted">by ${esc(c.author)}. This folder has no <code>index.html</code>, so here are its files:</p>
<div class="card"><ul>${rows || "<li>Empty folder</li>"}</ul></div>
<p style="margin-top:1.5rem"><a class="btn btn-ghost" href="/chapter/${c.slug}">← Back to the chapter</a></p>
</div></main><footer id="footer"></footer><script src="/js/magic.js"></script>
<script src="/js/story-frame.js" data-slug="${c.slug}" defer></script></body></html>`;
}

// ---- 404 ----
app.use((req, res) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "This spell does not exist" });
  res.status(404).sendFile(path.join(__dirname, "public", "404.html"));
});
// ---- errors ----
app.use((err, req, res, next) => {
  if (!err.type) console.error(err); // log real bugs only, not bad requests
  if (err.type === "entity.too.large") return res.status(413).json({ error: `File too large (max ${MAX_FILE_MB} MB)` });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "The owl could not read that (invalid JSON)" });
  res.status(500).json({ error: "A spell backfired on the server" });
});

app.listen(PORT, () => {
  console.log(`🪄  Castle open on http://localhost:${PORT}`);
  console.log(`💾  Storage: ${store.backend}   📦 Drop zone: ${DROP_OPEN ? "OPEN" : "CLOSED"}${DROP_PASSWORD ? " (password)" : ""}`);
  if (!ON_RENDER)
    for (const nets of Object.values(os.networkInterfaces()))
      for (const n of nets || []) if (n.family === "IPv4" && !n.internal) console.log(`🦉  Teammates on the same Wi-Fi: http://${n.address}:${PORT}/drop`);
});
