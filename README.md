# ⚡ Hogwarts Starter

A magical starter platform: HTML/CSS/JS + a small Express API, ready to deploy on Render.

```bash
npm install
npm run dev      # → http://localhost:3000
```

- **The Quest:** every challenge is a chapter of one story (`/quest` map → `/chapter/<name>` → challenge → relic). Text in `data/story.json`.
- **Render:** `render.yaml` creates the site + free PostgreSQL (drops survive deploys). See GUIDE.md §0.5.
- **Drop Zone:** teammates upload their challenge at `/drop` → hosted at `/c/<name>/` → listed at `/challenges`. Captain runs `npm run ship` to publish.
- **Pages:** Great Hall `/`, Sorting `/sorting`, Spellbook `/spells`, Seeker game `/game`, Talking Portrait `/portrait`, UI Kit `/components`
- **New page:** copy `public/_template.html`
- **Components:** open `/components` and click **Copy**
- **Full team guide + Render hosting:** see [GUIDE.md](GUIDE.md)

Fan-made project for a coding night. Not affiliated with any studio or publisher.
