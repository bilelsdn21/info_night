# 🪄 The Team Spellbook: Full Guide for Tonight

This guide is for **every member of the team, including beginners**. Read parts 1–3 before the start and keep part 5 open for when something breaks.

---

## 0. What's in the box

```
hogwarts-starter/
├── server.js            ← Express server: serves pages + the /api routes
├── data/spells.json     ← sample data (edit freely)
├── render.yaml          ← one-click deployment config for Render
├── package.json
└── public/              ← EVERYTHING the visitor sees
    ├── css/magic.css    ← the design system (colours, buttons, cards…)
    ├── js/magic.js      ← shared magic (navbar, sparkles, spells, toasts…)
    ├── _template.html   ← ★ copy this to make a new page
    ├── components.html  ← ★ live catalogue of components with Copy buttons
    ├── index.html       ← Great Hall (home)
    ├── sorting.html     ← house quiz
    ├── spells.html      ← search using the API
    ├── game.html        ← canvas mini-game
    ├── portrait.html    ← chatbot
    ├── 404.html, secret.html
```

**Features that come built in on every page** (free points with the jury):

| Feature | How to see it |
|---|---|
| House colours across the whole site | Do the Sorting quiz, or press Ctrl+K and type "Join Ravenclaw" |
| Lumos (light) / Nox (dark) mode | 💡 button in the navbar |
| Spell palette | **Ctrl+K** or **/**, then Lumos, Accio…, Riddikulus, Expecto Patronum, Alohomora… |
| Sparkles that follow the wand (mouse) | Move the mouse, or click |
| Easter eggs | Konami code ↑↑↓↓←→←→BA, the 404 wall, Alohomora → secret room |
| Accessibility | Skip link, visible focus, `aria-*`, keyboard support, `prefers-reduced-motion` |

---

## 0.5 🦉 The Drop Zone: how teammates hand in their work

Teammates **don't need Git or Render**. They drop their files, and the captain hosts everything.

```
challenges/                    ← one folder per challenge (created by the Drop Zone)
├── potion-mixer/
│   ├── challenge.json         ← title, author, house, type, icon, description, link
│   ├── index.html             ← main page (REQUIRED to open as a site)
│   ├── style.css
│   └── img/cat.png
├── castle-sphinx/ …           ← the 4 castle puzzles (keep them, or delete to remove)
└── example-potions/           ← the Potion Mixer puzzle (also a good example to copy)
```

| URL | What it does |
|---|---|
| `/drop` | Drag-and-drop upload page (files **or** a folder, or just a link) |
| `/challenges` | **Hall of Challenges**: every challenge as a card, with search and filters by house/type |
| `/c/<name>/` | The hosted challenge (e.g. `/c/potion-mixer/`) |

### Option A (recommended): everything hosted on Render ☁️

```
 Teammates (anywhere) ──▶ https://hogwarts-castle-xxxx.onrender.com/drop ──▶ saved in our Neon PostgreSQL database
```
The database is on **Neon** (free, outside Render, so no Render database limit). Dropped files, house points and owls are stored there, so they **survive deploys and the free plan sleeping**. Your laptop uses the **same** database (via the `.env` file), so local and online always show the same challenges.

1. Push the project to GitHub (part 2).
2. Render → **New + → Blueprint** → choose the repo. Render asks for two secrets:
   - **`DATABASE_URL`** → paste the Neon connection string (`postgresql://…neon.tech/neondb?sslmode=require…`). The captain has it.
   - **`DROP_PASSWORD`** → a password for the Drop Zone (e.g. `alohomora`).
   → **Apply**.
3. Wait until `hogwarts-castle` is green (2–4 min).
4. Check it works: `https://<your-app>.onrender.com/api/health` must say `"storage":"postgres"`.
5. Share `https://<your-app>.onrender.com/drop` + the password with the team. Done: no Git needed for them.

> 🔐 The Neon connection string is a **password**. It lives only in `.env` (ignored by Git) and in Render → Environment. Never paste it in code, `render.yaml`, Discord or a commit.
> Neon free plan: 0.5 GB, plenty for one night. Keep files small anyway (compress images).
> To close the online Drop Zone at the end (before judging): Render → Environment → delete `DROP_PASSWORD` → Save.

### Option B: drop on the captain's laptop, then push

```
 Teammates' laptops ──(same Wi-Fi)──▶ Captain's laptop ──(npm run ship)──▶ GitHub ──▶ Render (online)
   open /drop and drop files          files land in challenges/             auto-deploy in ~2 min
```

1. **Captain** runs `npm start`. The terminal prints a line like:
   `🦉 Teammates on the same Wi-Fi: http://192.168.1.181:3000/drop`
   Share **that** link with the team (Discord/WhatsApp).
   - If Windows asks *"Allow Node.js on networks?"* → tick **Private networks** → Allow.
   - If it still doesn't load on their laptops, the venue Wi-Fi may block device-to-device traffic. Use a phone hotspot, or fall back to sending the files to the captain to drop.
2. **Teammate** opens the link → fills in title, name, house, type → drags their folder → **Send it to the castle**. They immediately get their URL `…/c/their-name/` to test.
3. To update: drop again with the **same web address** (✔ *Replace my previous upload*), or click **Update** on their card in `/challenges`.
4. **Captain** puts everything online:
   ```bash
   npm run ship        # = git add + commit + pull + push → Render redeploys
   ```
   The challenge is then live at `https://your-app.onrender.com/c/their-name/`.

### Rules for the people dropping
- The main page **must be named `index.html`**.
- Inside your own site, use **relative paths**: `style.css`, `img/cat.png`, `app.js` (❌ not `/style.css`).
- You **can** reuse the castle look: `<link rel="stylesheet" href="/css/magic.css">` and `<script src="/js/magic.js"></script>` (with the leading `/`). See `challenges/example-potions/`.
- Max 25 MB per file. Avoid videos; compress images (https://squoosh.app).
- Pick a unique web address. Dropping with the same address as someone else **overwrites** their work!
- Only static files are hosted (HTML/CSS/JS/images/PDF). If your challenge needs **its own server** (Python, Node API, database), deploy it as its own Render service (part 3.2 / 3.4) and choose **"A link"** in the Drop Zone so it still appears in the Hall.

### 🏰 The home page is a game: the Castle Grounds

`/` is a playable world (`public/js/world.js` + `public/css/world.css`): you walk a little wizard around the castle grounds at night.

| Control | Keyboard | Touch |
|---|---|---|
| Move / run | `W A S D` or arrows · hold `Shift` | tap the ground |
| Enter a place | `E` (or Enter) when the prompt appears | tap the glowing orb, or **Enter** |
| Quest log (travel anywhere) | `M` | 🗺️ button |
| Spells | `Ctrl K` (`Point Me` walks you to your next chapter, `Lumos` widens your light) | 🪄 button |

- Every challenge is a **glowing orb** at its story location; the **next** one has a beam of light, and an arrow at the screen edge points to it.
- Recovering relics **lights the castle windows** and fades the night into **dawn**. Returning from a chapter makes that place shine again.
- The House Cup hourglasses fill with the real house points; the clock tower shows the real time.
- The other pages no longer have a navbar: a floating **← Grounds** button brings you back to the world.
- To move a place: edit `LOC` (story locations) or `PLACES` (site pages) at the top of `public/js/world.js`.
- **Interactive extras:** a 👻 friendly ghost wanders the grounds and gives spoken hints (walk up, press `E`); a ✨ golden orb flutters over the meadow, and catching it gives **+5 points** to your house; casting a spell (`F`, or the spell **Revelio**) deep in the Forbidden Forest reveals a 🚪 hidden door.
- **Sound & voice:** 🔊 in the HUD turns on night ambience and sound effects (all generated live, no audio files). The **narrator** reads the prologue, the chapters (🔊 Listen buttons) and the ghost's hints aloud with the browser's own voice. Both can be switched off in ⚙️ Options.

### 🧩 Castle puzzles and "earned" relics

Four puzzles belong to the castle itself and live in the repo (`challenges/castle-*` and `challenges/example-potions`). They are chapters like the others, but the relic is only given when the player **solves** them:

| Chapter | Location | The puzzle | Solution (for you, not for the professor 😉) |
|---|---|---|---|
| The Sphinx's Riddles | 📚 Library | 3 riddles (English or French answers accepted) | book · footsteps · dawn |
| Potion Mixer | ⚗️ Potions Dungeon | brew the 3 recipes of the book | 🌙🌿💧 · 🍄🐸🔥 · 🌿🔥💧 |
| The Staircase Cipher | 🪜 Moving Staircases | Caesar cipher wheel, 2 locks | wheel on 3 → ALOHOMORA · wheel on 13 → LUMOS |
| The Star Chart | 🔭 Astronomy Tower | light the stars from faintest to brightest | smallest → biggest draws ⚡ |

- The Professor's Office marks them **🏰 Castle puzzle** and leaves them out of the project statistics.
- Don't want them? Delete their folders and push; the story re-numbers itself.

**Make your own project a puzzle:** in the Drop Zone tick **🧩 Players must solve it**, and in your code, when the player wins, call:
```js
window.StoryFrame && StoryFrame.complete(); // grants this chapter's relic
```
(Until then the ribbon shows 🔒 "Solve this challenge".) See any `challenges/castle-*/app.js` for a complete example.

⚠ If your page loads `/css/magic.css` + `/js/magic.js`, don't reuse these names for your own elements: ids `sky`, `nav`, `footer`, `main`, and the class `star`. They belong to the castle (a puzzle of ours broke exactly like that).

### 📋 The Professor's Office (`/professor`)
Built for the professor / jury who evaluates the projects. It's also a building by the castle gates, and the title screen has a "I'm a professor" button.
- **Project list** with search, sorting (story order, best quality report, best rating, most files…) and keyboard navigation (`↑` `↓`, tabs `1`–`5`).
- **Preview**: the project live on desktop, tablet and phone sizes.
- **Code**: every dropped file with syntax highlighting and line numbers; images are shown.
- **Report**: an automatic quality check of each project: page title, language, phone-ready (viewport), alt text on images, one `<h1>`, **broken links to missing files**, page weight (eco-design), external scripts. Each project gets a score (%).
- **Feedback**: stars + comment; the team sees the rating on its chapter page.
- Tip for teams: open the Office yourself **before** the jury and fix every ❌ in your report!
- The old home content (House Cup, Owl Post, letter) now lives at `/hall`.

### 📜 The story: how challenges are linked together

Every dropped challenge automatically becomes a **chapter** of *“The Night the Castle Went Dark”*:

| Where | What visitors see |
|---|---|
| `/quest` | The prologue (writes itself in ink), a **parchment map** of the castle with every chapter, the trail of gold ink drawing itself, footprints walking to the next chapter, the relic shelf, and the **ending** once every relic is found |
| `/chapter/<name>` | The chapter page: the location, its story, the challenge card with an **Enter** button, and the relic. Coming back from the challenge plays the **relic ceremony**: the relic rises, flies into the 🎒 satchel, and the ink points to the next location. Keyboard ← → moves between chapters |
| `/c/<name>/` | The challenge itself + a small **story ribbon** (bottom-left) added automatically: chapter, relic found, ← Chapter · Map · Next →. It's isolated in a Shadow DOM, so it never breaks the challenge's own CSS |
| Everywhere | The sky slowly turns to **dawn** as relics are recovered. Spells: `Point Me` (go to your next chapter), `Tempus` (progress) |

- In the Drop Zone, teammates pick a **location** (Library, Potions Dungeon, Astronomy Tower…). If they don't, the next free one is used. More than 12 challenges? Extras become "Secret Passages".
- All story text is in **`data/story.json`**: edit the prologue, the ending, each location's intro/outro and relic. The changes show up immediately (no restart needed).
- A team can write its own chapter intro in the Drop Zone ("Your own chapter intro").
- Progress (relics) is saved per visitor in their browser. `Obliviate` in the spell palette resets it, which is handy before a demo to the jury.

### Drop Zone security
- **On the captain's laptop:** open to anyone on the same Wi-Fi. To add a password:
  PowerShell `$env:DROP_PASSWORD="alohomora"; npm start` (bash: `DROP_PASSWORD=alohomora npm start`).
- **On Render:** open **only if `DROP_PASSWORD` is set**; without it, nobody can upload. With the Blueprint, uploads go to PostgreSQL and are permanent. (Without a database, Render's disk is wiped on every deploy and sleep, so never rely on it.)
- Challenges committed in the `challenges/` folder are still served online too (read-only).
- File names are checked: nothing can be written outside `challenges/<name>/`.

---

## 1. Setup (10 minutes, everyone)

1. Install **Node.js LTS**: https://nodejs.org → check with `node -v`
2. Install **Git**: https://git-scm.com → check with `git --version`
3. Install **VS Code** and the **Live Share** extension (useful for pair programming)
4. Create a **GitHub** account and a **Render** account (https://render.com → *Sign up with GitHub*)

Run the project:

```bash
cd hogwarts-starter
npm install
npm run dev        # restarts automatically when you save server.js
```

Open http://localhost:3000. 🎉

> HTML/CSS/JS changes in `public/` only need a **browser refresh** (F5). No restart.

---

## 2. Working as a team with Git (beginner version)

### The captain does this once
```bash
cd hogwarts-starter
git init
git add .
git commit -m "Initial castle"
```
Then on GitHub: **New repository** → name `hogwarts-starter` → **do not** add a README → copy the 2 commands it shows:
```bash
git remote add origin https://github.com/<team>/hogwarts-starter.git
git branch -M main
git push -u origin main
```
Then **Settings → Collaborators → Add people** and add each teammate.

### Each teammate does this once
```bash
git clone https://github.com/<team>/hogwarts-starter.git
cd hogwarts-starter
npm install
```

### The routine (repeat all night)
```bash
git pull                     # 1. get your teammates' work FIRST
# ... edit your files ...
git add .
git commit -m "Add potions page"
git pull                     # 2. pull again just before pushing
git push                     # 3. send it → Render redeploys automatically
```

### Golden rules for avoiding conflicts
- **One person = one page/file.** E.g. Alice → `potions.html`, Bob → `quiz.html`.
- Only **one person** edits `magic.css`, `magic.js` and `server.js` (the "keeper of the castle").
- Commit **small and often** (every 30–45 min).
- When there's a conflict: open the file in VS Code, click *Accept Current / Incoming / Both*, save, then `git add . && git commit && git push`. If you're stuck, call the captain.

---

## 3. Hosting on Render 🚀

Render offers 3 kinds of hosting. Pick based on the challenge:

| You have… | Use on Render | Free? | Note |
|---|---|---|---|
| Only HTML/CSS/JS (no server) | **Static Site** | ✅ Yes, never sleeps | The fastest option |
| A Node/Python server (API, forms, chatbot…) | **Web Service** | ✅ Yes, sleeps after 15 min idle | 1st visit after sleep takes ~50 s |
| Data that must survive restarts | **PostgreSQL** + Web Service | ✅ free for 30 days | See 3.5 |

### 3.1 Deploy THIS project (Web Service), method A: Blueprint (easiest)
1. Push the project to GitHub (part 2).
2. Render dashboard → **New +** → **Blueprint**.
3. Connect GitHub → choose the repo → paste the Neon `DATABASE_URL` and a `DROP_PASSWORD` when asked → **Apply**.
4. Render reads `render.yaml` and creates the **web service**. Wait for **"Live"** ✅ (2–4 min).
5. Your URL: `https://hogwarts-castle-xxxx.onrender.com`. Check `/api/health` → `"storage":"postgres"`.
   Forgot the URL during setup? Render → your service → **Environment** → add `DATABASE_URL` → Save (it redeploys).

### 3.2 Method B: by hand (if the Blueprint doesn't work)
**New +** → **Web Service** → choose the repo, then fill in:

| Field | Value |
|---|---|
| Name | `hogwarts-team-name` (becomes the URL) |
| Region | Frankfurt (closest to France) |
| Branch | `main` |
| Root Directory | *(empty)*, or `hogwarts-starter` if the project is in a sub-folder of the repo |
| Runtime | **Node** |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | **Free** |

Advanced → Health Check Path: `/api/health` → **Create Web Service**.

### 3.3 A pure HTML/CSS/JS challenge (Static Site)
For a small separate challenge site (e.g. a one-page form for a partner challenge):
1. Put it in its own repo (or a sub-folder, e.g. `challenge-forms/`).
2. **New +** → **Static Site** → repo →
   - Root Directory: `challenge-forms` (or empty)
   - Build Command: *(empty)*
   - Publish Directory: `.` (or `public`)
3. Create. Done. Static sites **never sleep**, which makes them perfect for the jury.

> 💡 To reuse the Hogwarts look in a static site, copy `public/css/magic.css` and `public/js/magic.js` into it. Everything works except the `/api/...` calls.

### 3.4 A Python challenge (Flask / FastAPI)
`requirements.txt`:
```
flask
gunicorn
```
`app.py`:
```python
from flask import Flask, jsonify
app = Flask(__name__)

@app.get("/")
def home():
    return jsonify(message="Mischief managed")
```
On Render: **Web Service** → Runtime **Python 3** →
- Build Command: `pip install -r requirements.txt`
- Start Command: `gunicorn app:app` (FastAPI: `uvicorn main:app --host 0.0.0.0 --port $PORT`)

### 3.5 Database (if a challenge needs saved data)
✅ **This castle is already done:** it uses the Neon database given in `DATABASE_URL` (`.env` on the laptop, Environment on Render). Drops, house points and owls are saved there (see `storage.js`). Without `DATABASE_URL`, house points/owls live in memory and drops go to the `challenges/` folder.

For **another** challenge service that needs a database:
1. **New +** → **PostgreSQL** → Free → Create.
2. Copy the **Internal Database URL**.
3. In your Web Service → **Environment** → add `DATABASE_URL` = that URL.
4. `npm install pg`, then in `server.js`:
```js
const { Pool } = require("pg");
const db = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
// await db.query("CREATE TABLE IF NOT EXISTS owls (id SERIAL PRIMARY KEY, sender TEXT, message TEXT)");
// const { rows } = await db.query("SELECT * FROM owls ORDER BY id DESC LIMIT 20");
```

### 3.6 Secrets / API keys (environment variables)
**Never** commit keys to GitHub. In Render → your service → **Environment** → *Add Environment Variable* (`MY_KEY=...`). In Node: `process.env.MY_KEY`. Locally: create a `.env` file (already in `.gitignore`) and run `node --env-file=.env server.js`.

### 3.7 Golden rules for Render
- ✅ The server **must** listen on `process.env.PORT` (already done in `server.js`).
- ✅ Every `git push` to `main` = automatic redeploy (≈2 min). Watch the **Logs** tab.
- ✅ **Before the jury visits, open the site yourself** to wake it up (free plan = 50 s cold start).
  Even better: use https://uptimerobot.com (free) to ping `/api/health` every 5 min.
- ✅ Test on the **Render URL**, not just localhost. Paths are case-sensitive on Render (`Logo.png` ≠ `logo.png`), unlike on Windows!
- ✅ Every separate challenge = its own Render service with its own URL. Write them all down in a shared doc.
- ❌ Don't push `node_modules/` (already ignored).
- Free plan limit: 750 hours/month of Web Service time per account. If you deploy many services, split them across 2 teammates' accounts.

---

## 4. How to add things (beginner recipes)

### ➕ A new page
1. Copy `public/_template.html` → `public/potions.html`
2. It's live at `http://localhost:3000/potions`
3. Add it to the navbar: in `public/js/magic.js`, edit the `PAGES` list:
   ```js
   { href: "/potions", label: "Potions", icon: "⚗️" },
   ```
4. Grab components from **/components** (Copy button) and paste them inside `<main>`.

### ➕ A new API route (in `server.js`, before the "404" part)
```js
app.get("/api/potions", (req, res) => {
  res.json([{ name: "Felix Felicis", effect: "liquid luck" }]);
});
```
From the page:
```js
const potions = await Magic.api("/api/potions");
```
POST with data:
```js
await Magic.api("/api/owls", { method: "POST", body: { from: "Me", message: "Hi" } });
```

### ➕ Useful JS helpers (available on every page)
```js
Magic.toast("Ten points to Gryffindor!");
Magic.letter("Title", "<p>HTML inside</p>");
Magic.setHouse("slytherin");      // gryffindor | slytherin | ravenclaw | hufflepuff
Magic.setTheme("lumos");          // lumos | nox
Magic.patronus();
Magic.sparkleAt(x, y, 20);
```

### 🎨 Change the colours everywhere
Edit the variables at the top of `public/css/magic.css` (`--gold`, `--night`, house colours…).

---

## 5. When it breaks 🔥 (troubleshooting)

| Problem | Fix |
|---|---|
| `npm start` → `Cannot find module 'express'` | Run `npm install` |
| `EADDRINUSE: port 3000` | Another server is already running → close the other terminal, or `npx kill-port 3000` |
| Page is white / nothing happens | F12 → **Console** tab → read the red error (file + line) |
| My CSS change doesn't show | Ctrl+F5 (hard refresh) |
| Render: **Build failed** | Logs tab → usually a typo in `package.json`, or a wrong Root Directory |
| Render: "Application exited early" / port error | You must use `process.env.PORT` |
| Render: works locally, 404 online | Case-sensitive filenames! Check capital letters |
| Render: site takes 50 s to open | Free plan sleeping → open it before the jury / UptimeRobot |
| Data disappeared on Render | In-memory storage was reset → use PostgreSQL (3.5) |
| `git push` rejected | `git pull` first, fix any conflicts, then push |
| Images don't show | Put them in `public/img/` and use `/img/name.png` (leading slash) |

---

## 6. Challenge ideas with a Harry Potter twist 💡

Tonight's challenges can be anything. Here's how to quickly "Hogwarts-ify" common types:

| Challenge type | Magical idea | Start from |
|---|---|---|
| **Accessibility** | "Lumos for everyone": contrast toggle, font-size spell, full keyboard navigation, alt text | built-in a11y + `magic.css` tokens |
| **Eco-design / green IT** | "The Light Wand": no heavy images, SVG only, system fonts option, measure with Lighthouse / EcoIndex | the castle is pure SVG already |
| **Worst UI / absurd UX** | Phone number entered by catching orbs; a password that must be a valid spell; a form that "floats away" (Wingardium Leviosa) | `game.html`, spell palette |
| **Chatbot / AI** | Talking Portrait, Sorting Hat that answers questions | `portrait.html` + `/api/portrait` |
| **Game** | Potion-mixing puzzle, spell-typing speed game, maze of moving staircases | `game.html` canvas loop |
| **Data visualisation** | House Cup live chart, spell statistics | `/api/houses`, `/api/spells` |
| **Security / CTF-style** | Hidden pages (Room of Requirement), riddle-protected doors, a "Marauder's" login | `secret.html`, `/api/...` |
| **Easter eggs** | Already plenty: list them all in the README for the jury | `magic.js` |
| **Responsive / mobile** | Everything already adapts. Test at 375 px width in DevTools (Ctrl+Shift+M) | |
| **Form / contact** | Owl Post with a letter-folding animation | `index.html` Owl Post section |

---

## 7. Battle plan for the night 🕰️

| Time | What happens |
|---|---|
| T+0:00 | Read **all** the challenges together. Choose 1 main + 2–4 side challenges. |
| T+0:20 | Split roles (below). Captain creates the repo + first Render deploy **immediately**. |
| T+0:45 | Everyone has the project running locally and has pushed one test commit. |
| Every 1 h | `git pull` / `push`, check the Render site is still green. |
| T−2:00 | **Feature freeze.** Only bug fixes, texts, polish. |
| T−1:00 | Test everything on the **Render URL** on desktop and phone. Write the README/report. |
| T−0:15 | Wake up every Render service. Submit the URLs. Breathe. ☕ |

### Suggested roles
- 🧙 **Captain / Headmaster**: Git, Render, `server.js`, merges, submits the URLs.
- 🎨 **Designer / Charms**: `magic.css`, visual polish, images, animations.
- 📄 **Page builders / Prefects** (beginners ✔): each owns 1–2 pages built from `_template.html` + `/components`.
- 🧪 **Tester / Auror**: tests on phone, keyboard only, Lighthouse (F12 → Lighthouse), finds bugs, writes the report.

---

## 8. Final checklist ✅
- [ ] Every team challenge appears in `/challenges` and on the grounds **on the Render URL** (castle puzzles kept or deleted on purpose)
- [ ] Played the 4 castle puzzles once (solutions in the 🧩 section) so you can help the professor
- [ ] Walked through the whole story once (Chapter I → last → ending), then cast `Obliviate` before the jury arrives
- [ ] Online Drop Zone closed (`DROP_PASSWORD` removed) before judging
- [ ] Captain ran `npm run ship` after the last drop
- [ ] Every Render service is **Live** and its URL is written down
- [ ] Tested on the **online** URL (not just localhost)
- [ ] Tested on a phone (or DevTools mobile mode)
- [ ] No red errors in the F12 Console
- [ ] Lighthouse score checked (Accessibility / Performance)
- [ ] README lists the features + easter eggs for the jury
- [ ] Sites woken up just before judging

*Mischief managed.* ⚡
