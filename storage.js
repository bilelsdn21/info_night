// =============================================================
//  STORAGE — where dropped challenges + small data live.
//
//  • No DATABASE_URL (your laptop): files go in /challenges/<slug>/
//  • DATABASE_URL set (Render + free PostgreSQL): files go in the
//    database, so they SURVIVE deploys and the free plan sleeping.
//    Challenges committed in /challenges are still served (read-only).
// =============================================================
const fs = require("fs");
const path = require("path");

const CH_DIR = path.join(__dirname, "challenges");
fs.mkdirSync(CH_DIR, { recursive: true });

const safeSlug = (s) => {
  s = String(s || "").toLowerCase();
  return /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/.test(s) ? s : null;
};
// "css/style.css" -> "css/style.css" if harmless, else null
function safeRel(rel) {
  const parts = String(rel || "").replace(/\\/g, "/").split("/").filter(Boolean);
  if (!parts.length || parts.length > 12) return null;
  const ok = (p) => !p.startsWith(".") && p.length <= 120 && /^[\p{L}\p{N}_\-. ()@+,&'\[\]]+$/u.test(p);
  return parts.every(ok) ? parts.join("/") : null;
}

// ---------------- filesystem backend ----------------
function fsFull(slug, rel) {
  const base = path.join(CH_DIR, slug);
  const full = path.resolve(base, ...rel.split("/"));
  return full.startsWith(base + path.sep) ? full : null;
}
function fsList(dir, prefix = "") {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const rel = prefix + e.name;
    if (e.isDirectory()) out = out.concat(fsList(path.join(dir, e.name), rel + "/"));
    else { const st = fs.statSync(path.join(dir, e.name)); out.push({ path: rel, size: st.size, mtime: st.mtimeMs }); }
    if (out.length > 1000) break;
  }
  return out;
}
const fsStore = {
  async slugs() {
    return fs.readdirSync(CH_DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && safeSlug(d.name)).map((d) => d.name);
  },
  async get(slug) {
    const dir = path.join(CH_DIR, slug);
    if (!fs.existsSync(dir)) return null;
    let meta = {};
    try { meta = JSON.parse(fs.readFileSync(path.join(dir, "challenge.json"), "utf8")); } catch {}
    return { slug, meta, files: fsList(dir).filter((f) => f.path !== "challenge.json") };
  },
  async readFile(slug, rel) {
    const full = fsFull(slug, rel);
    if (!full || !fs.existsSync(full) || !fs.statSync(full).isFile()) return null;
    return { data: fs.readFileSync(full), mtime: fs.statSync(full).mtimeMs };
  },
  async saveMeta(slug, meta) {
    fs.mkdirSync(path.join(CH_DIR, slug), { recursive: true });
    fs.writeFileSync(path.join(CH_DIR, slug, "challenge.json"), JSON.stringify(meta, null, 2));
  },
  async saveFile(slug, rel, buf) {
    const full = fsFull(slug, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, buf);
  },
  async remove(slug) { fs.rmSync(path.join(CH_DIR, slug), { recursive: true, force: true }); },
};

// ---------------- PostgreSQL backend ----------------
function makePgStore(url) {
  const { Pool } = require("pg");
  // Neon/managed hosts give "sslmode=require": keep strict certificate checks and avoid pg's deprecation warning
  url = url.replace(/sslmode=require\b/, "sslmode=verify-full");
  // Render "Internal" URLs have no dots in the host and need no SSL; external ones do.
  const external = /@[^/]*\.[^/]*\//.test(url);
  const pool = new Pool({ connectionString: url, ssl: external ? { rejectUnauthorized: false } : false, max: 5 });
  const ready = pool.query(`
    CREATE TABLE IF NOT EXISTS ch_meta  (slug TEXT PRIMARY KEY, meta JSONB NOT NULL);
    CREATE TABLE IF NOT EXISTS ch_files (slug TEXT, path TEXT, data BYTEA NOT NULL, size INT, mtime BIGINT, PRIMARY KEY (slug, path));
    CREATE TABLE IF NOT EXISTS kv       (key TEXT PRIMARY KEY, value JSONB);`);
  const q = async (sql, args) => { await ready; return pool.query(sql, args); };
  return {
    async slugs() { return (await q("SELECT slug FROM ch_meta UNION SELECT DISTINCT slug FROM ch_files")).rows.map((r) => r.slug); },
    async get(slug) {
      const [m, f] = await Promise.all([ // in parallel: one network round trip instead of two
        q("SELECT meta FROM ch_meta WHERE slug=$1", [slug]),
        q("SELECT path, size, mtime FROM ch_files WHERE slug=$1 ORDER BY path", [slug]),
      ]);
      if (!m.rows.length && !f.rows.length) return null;
      return { slug, meta: m.rows[0]?.meta || {}, files: f.rows.map((r) => ({ path: r.path, size: r.size, mtime: Number(r.mtime) })) };
    },
    async readFile(slug, rel) {
      // bytes travel as base64 text: safe for images/fonts whatever the driver does with binary
      const r = await q("SELECT encode(data, 'base64') AS b64, mtime FROM ch_files WHERE slug=$1 AND path=$2", [slug, rel]);
      return r.rows.length ? { data: Buffer.from(r.rows[0].b64, "base64"), mtime: Number(r.rows[0].mtime) } : null;
    },
    async saveMeta(slug, meta) {
      await q("INSERT INTO ch_meta (slug, meta) VALUES ($1,$2) ON CONFLICT (slug) DO UPDATE SET meta=EXCLUDED.meta", [slug, meta]);
    },
    async saveFile(slug, rel, buf) {
      await q(`INSERT INTO ch_files (slug, path, data, size, mtime) VALUES ($1,$2,decode($3, 'base64'),$4,$5)
               ON CONFLICT (slug, path) DO UPDATE SET data=EXCLUDED.data, size=EXCLUDED.size, mtime=EXCLUDED.mtime`,
        [slug, rel, buf.toString("base64"), buf.length, Date.now()]);
    },
    async remove(slug) { await q("DELETE FROM ch_files WHERE slug=$1", [slug]); await q("DELETE FROM ch_meta WHERE slug=$1", [slug]); },
    async kvGet(key) { const r = await q("SELECT value FROM kv WHERE key=$1", [key]); return r.rows[0]?.value; },
    async kvSet(key, value) { await q("INSERT INTO kv (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value", [key, JSON.stringify(value)]); },
  };
}

// ---------------- the store the server uses ----------------
const pg = process.env.DATABASE_URL ? makePgStore(process.env.DATABASE_URL) : null;
const memKv = new Map();

const store = {
  backend: pg ? "postgres" : "files",
  async slugs() { return [...new Set([...(await fsStore.slugs()), ...(pg ? await pg.slugs() : [])])]; },
  async get(slug) { return (pg && (await pg.get(slug))) || fsStore.get(slug); },
  async readFile(slug, rel) {
    // one query: try the database, fall back to the committed challenges/ folder
    return (pg && (await pg.readFile(slug, rel))) || fsStore.readFile(slug, rel);
  },
  async saveMeta(slug, meta) { return (pg || fsStore).saveMeta(slug, meta); },
  async saveFile(slug, rel, buf) { return (pg || fsStore).saveFile(slug, rel, buf); },
  async remove(slug) { return (pg || fsStore).remove(slug); },
  async kvGet(key, fallback) { const v = pg ? await pg.kvGet(key) : memKv.get(key); return v === undefined ? fallback : v; },
  async kvSet(key, value) { return pg ? pg.kvSet(key, value) : memKv.set(key, value); },
};

module.exports = { store, safeSlug, safeRel };
