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
    solve: Boolean(m.solve),   // relic only when the challenge calls StoryFrame.complete()
    castle: Boolean(m.castle), // a puzzle of the castle itself (not a team project)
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
    solve: Boolean(b.solve) && !url, // a link-only challenge can't report a win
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

// =============================================================
//  PROFESSOR'S OFFICE — tools for whoever evaluates the projects
// =============================================================
const TEXT_EXT = /\.(html?|css|js|mjs|json|md|txt|svg|xml|py|ts|jsx|tsx|csv|yml|yaml|php|java|c|cpp|h|sh|sql)$/i;

// Raw source of a dropped text file (no story ribbon injected), for the code viewer
app.get("/api/source/:slug", wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug), rel = safeRel(req.query.path);
  if (!slug || !rel || !TEXT_EXT.test(rel)) return res.status(400).json({ error: "Only text files can be viewed" });
  const f = await store.readFile(slug, rel);
  if (!f) return res.status(404).json({ error: "No such file" });
  if (f.data.length > 400 * 1024) return res.status(413).json({ error: "File too big to display (over 400 KB)" });
  res.type("text/plain; charset=utf-8").send(f.data.toString("utf8"));
}));

// Automatic quality report of a dropped project (accessibility, responsive, eco, broken links)
app.get("/api/inspect/:slug", wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  const c = slug && (await store.get(slug));
  if (!c) return res.status(404).json({ error: "No such challenge" });
  const s = summarize(c);
  const checks = [];
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail });
  if (!s.fileCount) {
    add("hosted", "Hosted elsewhere", "info", s.url ? `This project lives at ${s.url}` : "No files were dropped.");
    return res.json({ ...s, files: c.files, checks });
  }
  const kb = (n) => (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
  const total = s.size;
  add("size", "Page weight (eco-design)", total < 1048576 ? "ok" : total < 3145728 ? "warn" : "bad",
    `${kb(total)} in ${s.fileCount} file(s)${total < 1048576 ? ": light, good for the planet" : total < 3145728 ? ": a bit heavy, compress images" : ": heavy, compress images and remove unused files"}`);
  const index = s.hasIndex ? (await store.readFile(slug, "index.html")).data.toString("utf8") : "";
  if (!index) {
    add("index", "Main page (index.html)", "bad", "No index.html: visitors only see a list of files.");
    return res.json({ ...s, files: c.files, checks });
  }
  add("index", "Main page (index.html)", "ok", "Found.");
  const title = (index.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.trim();
  add("title", "Page title", title ? "ok" : "bad", title ? `“${title.slice(0, 80)}”` : "Missing <title>: browser tabs and screen readers show nothing.");
  const lang = (index.match(/<html[^>]*\slang=["']?([\w-]+)/i) || [])[1];
  add("lang", "Language declared", lang ? "ok" : "warn", lang ? `lang="${lang}"` : 'Add lang="en" (or "fr") to <html> so screen readers pronounce it correctly.');
  const viewport = /<meta[^>]+name=["']viewport["']/i.test(index);
  add("viewport", "Ready for phones", viewport ? "ok" : "bad", viewport ? "Has a viewport meta tag." : 'Missing <meta name="viewport" content="width=device-width, initial-scale=1">: the page will look tiny on phones.');
  const imgs = index.match(/<img\b[^>]*>/gi) || [];
  const noAlt = imgs.filter((t) => !/\salt\s*=/i.test(t)).length;
  add("alt", "Images have alt text", !imgs.length ? "info" : noAlt ? "warn" : "ok", !imgs.length ? "No images on the main page." : noAlt ? `${noAlt} of ${imgs.length} image(s) without alt text.` : `All ${imgs.length} image(s) have alt text.`);
  const h1 = (index.match(/<h1\b/gi) || []).length;
  add("h1", "One main heading", h1 === 1 ? "ok" : "warn", h1 === 1 ? "Exactly one <h1>." : h1 ? `${h1} <h1> headings: one is best.` : "No <h1>: add a main heading.");
  const desc = /<meta[^>]+name=["']description["']/i.test(index);
  add("desc", "Description for search engines", desc ? "ok" : "info", desc ? "Has a meta description." : "Optional: add a meta description.");
  // broken references: relative links must point to dropped files
  const files = new Set(c.files.map((f) => f.path));
  const refs = [...index.matchAll(/\s(?:src|href)\s*=\s*["']([^"'#?]+)/gi)].map((m) => m[1].trim()).filter(Boolean);
  const broken = [], absolute = [];
  for (const r of new Set(refs)) {
    if (/^(https?:|\/\/|mailto:|tel:|data:|javascript:)/i.test(r)) continue;
    if (r.startsWith("/")) { if (!/^\/(css|js|c|chapter|quest|challenges|drop|hall|favicon\.ico)?(\/|$)/.test(r)) absolute.push(r); continue; }
    let p = decodeURIComponent(r).replace(/^\.\//, "");
    if (p.endsWith("/")) p += "index.html";
    if (!files.has(p) && !files.has(p + ".html") && !files.has(p + "/index.html")) broken.push(r);
  }
  add("links", "Links and files found", broken.length ? "bad" : absolute.length ? "warn" : "ok",
    broken.length ? `Missing: ${broken.slice(0, 6).join(", ")}${broken.length > 6 ? "…" : ""}` : absolute.length ? `Paths starting with "/" may break: ${absolute.slice(0, 4).join(", ")} (use relative paths)` : `All ${refs.length} reference(s) point to existing files.`);
  const cdn = (index.match(/<script[^>]+src=["']https?:/gi) || []).length;
  add("scripts", "External scripts", cdn > 4 ? "warn" : "info", cdn ? `${cdn} script(s) loaded from other sites.` : "No external scripts.");
  const big = [...c.files].sort((a, b) => b.size - a.size)[0];
  if (big && big.size > 512 * 1024) add("big", "Largest file", "warn", `${big.path} is ${kb(big.size)}: compress it.`);
  res.json({ ...s, files: c.files, checks });
}));

// Feedback ("owls to the team"): star rating + comment, visible to everyone
app.get("/api/feedback/:slug", wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  if (!slug) return res.status(400).json({ error: "Bad name" });
  res.json((await store.kvGet("feedback:" + slug, [])).slice().reverse());
}));
app.post("/api/feedback/:slug", wrap(async (req, res) => {
  const slug = safeSlug(req.params.slug);
  if (!slug || !(await store.get(slug))) return res.status(404).json({ error: "No such challenge" });
  const name = String(req.body.name || "").trim().slice(0, 40);
  const comment = String(req.body.comment || "").trim().slice(0, 800);
  const stars = Math.round(Number(req.body.stars));
  if (!name) return res.status(400).json({ error: "Please give your name" });
  if (!(stars >= 1 && stars <= 5)) return res.status(400).json({ error: "Stars must be between 1 and 5" });
  const list = await store.kvGet("feedback:" + slug, []);
  const fb = { id: Date.now(), name, stars, comment, at: new Date().toISOString() };
  list.push(fb);
  await store.kvSet("feedback:" + slug, list.slice(-100));
  res.status(201).json(fb);
}));
app.get("/api/feedback-summary", wrap(async (req, res) => {
  const out = {};
  for (const s of await store.slugs()) {
    const l = await store.kvGet("feedback:" + s, []);
    if (l.length) out[s] = { count: l.length, avg: +(l.reduce((a, f) => a + f.stars, 0) / l.length).toFixed(1) };
  }
  res.json(out);
}));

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
