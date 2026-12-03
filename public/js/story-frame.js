// =============================================================
//  STORY FRAME — injected automatically by the server into every
//  page of a dropped challenge (/c/<slug>/...). Teammates do nothing.
//  • grants the chapter's relic to the visitor
//      - normal challenge: as soon as the page is visited
//      - "must be solved" challenge: only when the page calls
//            StoryFrame.complete();
//  • shows a small ribbon: chapter, relic, ← chapter · grounds · next →
//  Lives in a Shadow DOM so it never clashes with the challenge's CSS.
// =============================================================
(function () {
  "use strict";
  const me = document.currentScript;
  const slug = me && me.dataset.slug;

  // Always defined, so challenge code can call it safely (even in previews)
  let pendingWin = false, onWin = null;
  window.StoryFrame = window.StoryFrame || {
    slug,
    complete() { if (onWin) onWin(); else pendingWin = true; }, // the player solved the challenge
  };

  if (!slug || window.__storyFrame) return;
  // inside a preview (chapter "peek" or the Professor's Office): no relic, no ribbon
  try { if (window.self !== window.top) return; } catch { return; }
  window.__storyFrame = true;

  const ls = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const has = () => { try { return (JSON.parse(ls.get("quest-relics", "[]")) || []).includes(slug); } catch { return false; } };

  function collect() {
    if (window.Magic && window.Magic.quest) return window.Magic.quest.collect(slug);
    let l = [];
    try { l = JSON.parse(ls.get("quest-relics", "[]")) || []; } catch {}
    if (l.includes(slug)) return false;
    l.push(slug);
    ls.set("quest-relics", JSON.stringify(l));
    return true;
  }

  fetch("/api/story").then((r) => r.json()).then((story) => {
    const ch = story.chapters.find((c) => c.slug === slug);
    if (!ch) return;
    ls.set("quest-total", String(story.chapters.length));
    ls.set("quest-chapters", JSON.stringify(story.chapters.map((c) => c.slug)));

    const locked = ch.solve && !has();          // a riddle not solved yet
    const isNew = locked ? false : collect();   // normal challenge: the visit is enough

    const host = document.createElement("div");
    host.setAttribute("data-story-frame", "");
    document.body.appendChild(host);
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        .wrap { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; font-family: "Cinzel", Georgia, serif; color: #2b1d0e; max-width: calc(100vw - 32px); }
        .pill { display: flex; align-items: center; gap: 8px; cursor: pointer; border: 1px solid #8a6a17; border-radius: 999px; padding: 8px 14px 8px 10px;
          background: linear-gradient(135deg, #fbf1d3, #e6d3a3); box-shadow: 0 8px 24px rgba(0,0,0,.35), 0 0 0 3px rgba(212,175,55,.25);
          font: 600 13px/1.2 "Cinzel", Georgia, serif; letter-spacing: .04em; color: #3b230a; transition: transform .2s; }
        .pill:hover { transform: translateY(-2px); }
        .pill:focus-visible, a:focus-visible, button:focus-visible { outline: 3px solid #c0392b; outline-offset: 2px; }
        .pill .ic { font-size: 18px; }
        .panel { position: absolute; left: 0; bottom: calc(100% + 10px); width: 300px; max-width: calc(100vw - 32px); padding: 16px 16px 14px; border-radius: 12px;
          background: radial-gradient(circle at 20% 10%, #fffaf0, #f3e6c4 50%, #e6d3a3); border: 1px solid #8a6a17;
          box-shadow: inset 0 0 40px rgba(120,80,20,.3), 0 14px 40px rgba(0,0,0,.4);
          transform-origin: bottom left; transition: transform .35s cubic-bezier(.2,.9,.3,1.2), opacity .25s; }
        .panel[hidden] { display: block; opacity: 0; transform: scale(.85) translateY(8px); pointer-events: none; visibility: hidden; }
        .k { font-size: 11px; letter-spacing: .25em; text-transform: uppercase; color: #7a5c12; }
        h3 { margin: 4px 0 2px; font-size: 17px; }
        .place { font: italic 15px "Cormorant Garamond", Georgia, serif; margin: 0 0 10px; }
        .found { display: flex; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 8px; background: rgba(212,175,55,.25); margin-bottom: 12px;
          font: 15px "Cormorant Garamond", Georgia, serif; }
        .found.lock { background: rgba(60,40,90,.12); }
        .found .r { font-size: 28px; ${reduce ? "" : "animation: glow 1.6s ease-in-out infinite alternate;"} }
        .found.lock .r { animation: none; filter: grayscale(1) brightness(.55); }
        @keyframes glow { to { filter: drop-shadow(0 0 10px #d4af37); transform: scale(1.1); } }
        .row { display: flex; gap: 6px; flex-wrap: wrap; }
        a.b { flex: 1; text-align: center; text-decoration: none; font: 600 12px "Cinzel", Georgia, serif; padding: 8px 6px; border-radius: 8px;
          border: 1px solid #8a6a17; color: #3b230a; background: rgba(255,255,255,.4); white-space: nowrap; }
        a.b.main { background: linear-gradient(180deg, #f7e08a, #c99a2e); }
        a.b:hover { filter: brightness(1.05); }
        .x { position: absolute; top: 6px; right: 8px; border: 0; background: none; font-size: 16px; cursor: pointer; color: #7a5c12; }
        .burst { animation: burst .9s ease-out 2; }
        @keyframes burst { 0% { box-shadow: 0 0 0 0 rgba(212,175,55,.9), 0 8px 24px rgba(0,0,0,.35); } 100% { box-shadow: 0 0 0 26px rgba(212,175,55,0), 0 8px 24px rgba(0,0,0,.35); } }
      </style>
      <div class="wrap">
        <div class="panel" id="panel" hidden role="dialog" aria-label="Story chapter">
          <button class="x" id="x" aria-label="Hide the story ribbon">✕</button>
          <div class="k">Chapter ${esc(ch.roman)} of ${story.chapters.length}</div>
          <h3>${esc(ch.title)}</h3>
          <p class="place">${esc(ch.location.icon)} ${esc(ch.location.name)}</p>
          <div class="found" id="state" role="status"></div>
          <div class="row">
            <a class="b" href="/chapter/${esc(ch.slug)}">← Chapter</a>
            <a class="b" href="/">🏰 Grounds</a>
            ${ch.next ? `<a class="b main" href="/chapter/${esc(ch.next.slug)}" title="${esc(ch.next.title)}">${esc(ch.next.place.replace(/^The /, ""))} →</a>`
                      : `<a class="b main" href="/">🌅 Dawn →</a>`}
          </div>
        </div>
        <button class="pill" id="pill" aria-expanded="false" aria-controls="panel">
          <span class="ic" id="pill-ic" aria-hidden="true"></span>
          <span>${esc(ch.roman)} · ${esc(ch.location.name.replace(/^The /, ""))}</span>
        </button>
      </div>`;

    const pill = root.getElementById("pill"), panel = root.getElementById("panel"), state = root.getElementById("state");
    const toggle = (open) => { panel.hidden = !open; pill.setAttribute("aria-expanded", open); };
    function render(lockedNow, fresh) {
      state.className = "found" + (lockedNow ? " lock" : "");
      state.innerHTML = lockedNow
        ? `<span class="r" aria-hidden="true">${esc(ch.relicIcon)}</span><span>🧩 Solve this challenge to recover the <strong>${esc(ch.relic)}</strong>.</span>`
        : `<span class="r" aria-hidden="true">${esc(ch.relicIcon)}</span><span>${fresh ? "You found the" : "You hold the"} <strong>${esc(ch.relic)}</strong>!</span>`;
      root.getElementById("pill-ic").textContent = lockedNow ? "🔒" : ch.relicIcon;
    }
    render(locked, isNew);
    pill.addEventListener("click", () => toggle(panel.hidden));
    root.getElementById("x").addEventListener("click", () => { ss.set("frame-hidden", "1"); host.style.display = "none"; });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
    if (ss.get("frame-hidden")) host.style.display = "none";

    // the challenge reports a win → the relic is earned
    onWin = () => {
      if (!ch.solve || has()) return;
      collect();
      host.style.display = "";
      render(false, true);
      toggle(true); pill.classList.remove("burst"); void pill.offsetWidth; pill.classList.add("burst");
      if (window.Magic && window.Magic.toast) window.Magic.toast(`${ch.relicIcon} ${ch.relic} recovered!`);
      setTimeout(() => toggle(false), 9000);
    };
    if (pendingWin) { pendingWin = false; onWin(); }

    if (isNew) { // first visit of a normal challenge: celebrate briefly, then fold away
      setTimeout(() => { toggle(true); pill.classList.add("burst"); }, 600);
      setTimeout(() => toggle(false), 6500);
    } else if (locked) { // a riddle: show the goal once, then fold away
      setTimeout(() => toggle(true), 700);
      setTimeout(() => toggle(false), 5000);
    }
  }).catch(() => {});
})();
