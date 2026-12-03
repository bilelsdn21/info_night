// =============================================================
//  MAGIC.JS — shared behaviour for every page.
//  Add to any page (at the end of <body>):
//    <script src="/js/magic.js"></script>
//
//  It automatically:
//    • fills <header id="nav"> and <footer id="footer">
//    • draws a starry sky, sparkles that follow the wand (mouse)
//    • remembers the visitor's house colours + Lumos/Nox theme
//    • opens the Spell Palette with Ctrl+K (or "/")
//    • hides easter eggs (Konami code, secret spells…)
//
//  Helpers you can call from your own scripts:
//    Magic.toast("Ten points to Gryffindor!")
//    Magic.letter("Title", "<p>html content</p>")
//    Magic.setHouse("ravenclaw")
//    Magic.setTheme("lumos" | "nox")
//    Magic.candles(containerElement, 8)
//    Magic.api("/api/spells")              -> fetch JSON
// =============================================================
(function () {
  "use strict";

  // ---------- safe storage (works even in private mode) ----------
  const store = {
    get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    clear() { try { localStorage.clear(); } catch {} },
  };

  const root = document.documentElement;
  // ---------- visitor options (⚙️ panel): text size, motion, contrast, sparkles ----------
  const OPTS = { text: "md", motion: "auto", contrast: "normal", sparkles: "on", sound: "off", narrator: "on" };
  for (const k in OPTS) OPTS[k] = store.get("opt-" + k, OPTS[k]);
  function applyOptions() {
    root.dataset.text = OPTS.text;
    root.dataset.contrast = OPTS.contrast;
    if (OPTS.motion === "reduce") root.dataset.motion = "reduce"; else delete root.dataset.motion;
  }
  applyOptions();
  const reduceMotion = OPTS.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- every page of the castle (used by the spell palette "Accio …") ----------
  const PAGES = [
    { href: "/", label: "The Grounds", icon: "🏰" },
    { href: "/hall", label: "Great Hall", icon: "⏳" },
    { href: "/professor", label: "Professor's Office", icon: "📋" },
    { href: "/quest", label: "Parchment Map", icon: "🗺️" },
    { href: "/challenges", label: "Challenges", icon: "🏆" },
    { href: "/sorting", label: "Sorting", icon: "🎩" },
    { href: "/drop", label: "Drop Zone", icon: "🦉" },
    { href: "/spells", label: "Spellbook", icon: "📖" },
    { href: "/game", label: "Seeker Game", icon: "✨" },
    { href: "/portrait", label: "Portrait", icon: "🖼️" },
    { href: "/components", label: "UI Kit", icon: "🧰" },
  ];
  const isWorld = () => document.body && document.body.hasAttribute("data-world");

  // ---------- quest progress (relics collected by THIS visitor) ----------
  const readList = (k) => { try { return JSON.parse(store.get(k, "[]")) || []; } catch { return []; } };
  const quest = {
    // only relics of chapters that still exist count (a deleted challenge must not inflate the satchel)
    relics: () => { const all = readList("quest-relics"), live = readList("quest-chapters"); return live.length ? all.filter((s) => live.includes(s)) : all; },
    has: (slug) => readList("quest-relics").includes(slug),
    collect(slug) {
      const l = readList("quest-relics");
      if (l.includes(slug)) return false;
      l.push(slug); store.set("quest-relics", JSON.stringify(l));
      updateSatchel(true); updateDawn(); sfx("relic");
      return true;
    },
    seen: (slug) => readList("quest-seen").includes(slug),
    markSeen(slug) { const l = readList("quest-seen"); if (!l.includes(slug)) { l.push(slug); store.set("quest-seen", JSON.stringify(l)); } },
    // pass the list of chapters (objects with .slug, or slugs); a plain number still works
    setTotal(x) {
      if (Array.isArray(x)) { store.set("quest-chapters", JSON.stringify(x.map((c) => (typeof c === "string" ? c : c.slug)))); x = x.length; }
      store.set("quest-total", String(x)); updateDawn(); updateSatchel();
    },
    total: () => +store.get("quest-total", 0),
    reset() { ["quest-relics", "quest-seen"].forEach((k) => store.set(k, "[]")); updateSatchel(); updateDawn(); },
  };
  function updateDawn() {
    const t = quest.total();
    root.style.setProperty("--dawn", t ? Math.min(1, quest.relics().length / t).toFixed(3) : 0);
  }
  function updateSatchel(bump) {
    const c = document.querySelector(".satchel .count");
    if (!c) return;
    const n = quest.relics().length;
    c.textContent = n;
    c.hidden = !n;
    if (bump) { const s = document.querySelector(".satchel"); s.classList.remove("bump"); void s.offsetWidth; s.classList.add("bump"); }
  }
  updateDawn();

  // ---------- theme + house ----------
  function setTheme(t) {
    root.dataset.theme = t;
    store.set("theme", t);
    const btn = document.getElementById("theme-btn");
    if (btn) { btn.textContent = t === "lumos" ? "🌙" : "💡"; btn.setAttribute("aria-label", t === "lumos" ? "Cast Nox (dark mode)" : "Cast Lumos (light mode)"); }
  }
  function setHouse(h) {
    if (h) { root.dataset.house = h; store.set("house", h); }
    else { delete root.dataset.house; }
  }
  setTheme(store.get("theme", "nox"));
  setHouse(store.get("house", ""));

  // ---------- the floating game HUD (replaces the old navbar + footer) ----------
  //  left: "← Grounds" (back to the world)   right: options · relics · spells · light/dark
  function buildNav() {
    const nav = document.getElementById("nav");
    if (!nav) return;
    let framed = false; try { framed = window.self !== window.top; } catch { framed = true; }
    if (framed) { nav.hidden = true; const f = document.getElementById("footer"); if (f) f.hidden = true; return; } // clean previews
    const crest = { gryffindor: "🦁", slytherin: "🐍", ravenclaw: "🦅", hufflepuff: "🦡" }[root.dataset.house] || "🏰";
    document.body.classList.add("has-hud");
    nav.className = "hud";
    nav.innerHTML = `
      <a class="skip-link" href="#main">Skip to content</a>
      ${isWorld() ? "<span></span>" : `<a class="hud-home" href="/" aria-label="Back to the castle grounds"><span class="crest-dot" aria-hidden="true">${crest}</span><span class="hud-home-label">Grounds</span></a>`}
      <nav class="hud-right" aria-label="Game menu">
        <button class="hud-btn" id="opt-btn" aria-label="Options: text size, animations, contrast" data-tip="Options" aria-expanded="false">⚙️</button>
        <a class="hud-btn satchel" href="/quest" aria-label="Your relics" data-tip="Relics">🎒<span class="count" hidden>0</span></a>
        <button class="hud-btn" id="spell-btn" aria-label="Cast a spell (Ctrl+K)" data-tip="Spells · Ctrl K">🪄</button>
        <button class="hud-btn" id="sound-btn"></button>
        <button class="hud-btn" id="theme-btn"></button>
      </nav>`;
    document.getElementById("sound-btn").onclick = () => setSound(OPTS.sound === "on" ? "off" : "on");
    setSound(OPTS.sound === "on" ? "on" : "off", true);
    document.getElementById("theme-btn").onclick = () => {
      const next = root.dataset.theme === "lumos" ? "nox" : "lumos";
      setTheme(next);
      toast(next === "lumos" ? "✨ Lumos!" : "🌑 Nox.");
      document.dispatchEvent(new CustomEvent("magic:spell", { detail: next === "lumos" ? "Lumos" : "Nox" }));
    };
    document.getElementById("spell-btn").onclick = openPalette;
    document.getElementById("opt-btn").onclick = toggleOptions;
    setTheme(root.dataset.theme);
    updateSatchel();
    const foot = document.getElementById("footer");
    if (foot) foot.hidden = true; // open space: no footer
  }

  // ---------- starry sky ----------
  function sky() {
    if (document.getElementById("sky") || isWorld()) return;
    const s = document.createElement("div");
    s.id = "sky";
    s.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 120; i++) {
      const st = document.createElement("span");
      st.className = "star";
      st.style.left = Math.random() * 100 + "%";
      st.style.top = Math.random() * 100 + "%";
      st.style.setProperty("--d", 2 + Math.random() * 4 + "s");
      st.style.animationDelay = Math.random() * 4 + "s";
      s.appendChild(st);
    }
    document.body.prepend(s);
  }

  // ---------- floating candles ----------
  function candles(container, n = 8) {
    if (!container) return;
    container.setAttribute("aria-hidden", "true");
    container.style.overflow = "hidden"; // a candle's glow near the edge must never widen the page
    for (let i = 0; i < n; i++) {
      const c = document.createElement("span");
      c.className = "candle";
      c.style.left = 5 + Math.random() * 90 + "%";
      c.style.top = 6 + Math.random() * 28 + "%";
      c.style.animationDelay = -Math.random() * 6 + "s";
      c.style.transform = `scale(${0.6 + Math.random() * 0.6})`;
      container.appendChild(c);
    }
  }

  // ---------- wand sparkles following the mouse ----------
  let last = 0;
  function sparkleAt(x, y, n = 1) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span");
      p.className = "sparkle";
      p.style.left = x + "px";
      p.style.top = y + "px";
      p.style.setProperty("--dx", (Math.random() - 0.5) * 60 + "px");
      p.style.setProperty("--dy", Math.random() * 50 + 10 + "px");
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 800);
    }
  }
  if (!reduceMotion && OPTS.sparkles === "on") {
    addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (now - last < 40 || isWorld()) return; // the world has its own wand sparks
      last = now;
      sparkleAt(e.clientX, e.clientY);
    });
    addEventListener("click", (e) => { if (!isWorld()) sparkleAt(e.clientX, e.clientY, 10); });
  }

  // ---------- toast ----------
  function toast(msg) {
    let zone = document.querySelector(".toast-zone");
    if (!zone) {
      zone = document.createElement("div");
      zone.className = "toast-zone";
      zone.setAttribute("role", "status");
      zone.setAttribute("aria-live", "polite");
      document.body.appendChild(zone);
    }
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    zone.appendChild(t);
    setTimeout(() => t.remove(), 4100);
  }

  // ---------- owl letter modal ----------
  function letter(title, html, seal = "H") {
    const back = document.createElement("div");
    back.className = "modal-backdrop";
    back.innerHTML = `
      <div class="letter parchment" role="dialog" aria-modal="true" aria-labelledby="letter-title">
        <div class="seal" aria-hidden="true">${seal}</div>
        <h2 id="letter-title" style="text-align:center;margin-top:.8rem">${title}</h2>
        <div>${html}</div>
        <p style="text-align:center;margin:1.5rem 0 0"><button class="btn btn-gold" data-close>Close the letter</button></p>
      </div>`;
    const prevFocus = document.activeElement;
    const close = () => { back.remove(); prevFocus && prevFocus.focus(); };
    back.addEventListener("click", (e) => { if (e.target === back || e.target.closest("[data-close]")) close(); });
    back.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    document.body.appendChild(back);
    back.querySelector("[data-close]").focus();
    return { close };
  }

  // ---------- reveal on scroll ----------
  function reveals() {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
    }), { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  }

  // ---------- tabs (any .tabs with .tab[aria-controls]) ----------
  function tabs() {
    document.querySelectorAll(".tabs").forEach((bar) => {
      const btns = [...bar.querySelectorAll(".tab")];
      btns.forEach((b) => b.addEventListener("click", () => {
        btns.forEach((x) => { x.setAttribute("aria-selected", x === b); document.getElementById(x.getAttribute("aria-controls")).hidden = x !== b; });
      }));
    });
  }

  // ---------- footprints walking across an element ----------
  function footprints(el) {
    if (!el || reduceMotion) return;
    el.style.position ||= "relative";
    let i = 0;
    const walk = setInterval(() => {
      if (i > 24) return clearInterval(walk);
      const f = document.createElement("span");
      f.className = "footprint";
      f.textContent = "👣";
      f.style.left = 4 + i * 3.8 + "%";
      f.style.top = 60 + Math.sin(i / 2) * 15 + (i % 2 ? 4 : -4) + "%";
      f.style.transform = "rotate(90deg)";
      el.appendChild(f);
      setTimeout(() => f.remove(), 4000);
      i++;
    }, 250);
  }

  // ---------- ink: text that writes itself word by word ----------
  //   await Magic.ink(element, "Some text…", { speed: 45 })
  //   Click the text to finish instantly.
  function ink(el, text, { speed = 45 } = {}) {
    el.classList.remove("ink-done");
    el.textContent = "";
    const words = text.split(/(\s+)/);
    let i = 0;
    for (const w of words) {
      if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(w)); continue; }
      const s = document.createElement("span");
      s.className = "ink-word";
      s.textContent = w;
      s.style.animationDelay = (reduceMotion ? 0 : i++ * speed) + "ms";
      el.appendChild(s);
    }
    const total = reduceMotion ? 0 : i * speed + 700;
    return new Promise((resolve) => {
      const finish = () => { el.classList.add("ink-done"); clearTimeout(t); el.removeEventListener("click", finish); resolve(); };
      const t = setTimeout(finish, total);
      el.addEventListener("click", finish);
    });
  }

  // ---------- tilt: subtle 3D tilt + light sheen on [data-tilt] ----------
  function tilt(scope = document) {
    if (reduceMotion || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    scope.querySelectorAll("[data-tilt]:not([data-tilt-on])").forEach((el) => {
      el.dataset.tiltOn = "1";
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(800px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 9}deg) translateY(-4px)`;
        el.style.setProperty("--mx", x * 100 + "%");
        el.style.setProperty("--my", y * 100 + "%");
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  // ---------- flyTo: an emoji flies from an element to another (e.g. into the satchel) ----------
  function flyTo(fromEl, emoji, toEl = document.querySelector(".satchel")) {
    return new Promise((resolve) => {
      if (!fromEl || !toEl || reduceMotion) return resolve();
      const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
      const s = document.createElement("span");
      s.className = "flying-relic";
      s.textContent = emoji;
      s.style.left = a.left + a.width / 2 - 24 + "px";
      s.style.top = a.top + a.height / 2 - 24 + "px";
      document.body.appendChild(s);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      s.animate([
        { transform: "translate(0,0) scale(1) rotate(0)", opacity: 1 },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 140}px) scale(1.5) rotate(-20deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.35) rotate(15deg)`, opacity: 0.6 },
      ], { duration: 1100, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => {
        s.remove();
        sparkleAt(b.left + b.width / 2, b.top + b.height / 2, 14);
        resolve();
      };
    });
  }

  // ---------- options panel ----------
  let optEl = null;
  function toggleOptions() {
    const btn = document.getElementById("opt-btn");
    if (optEl) { optEl.remove(); optEl = null; btn && btn.setAttribute("aria-expanded", "false"); return; }
    const seg = (key, choices) => `<span class="seg" role="group">${choices.map(([v, label]) =>
      `<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${(key === "theme" ? root.dataset.theme : key === "house" ? (root.dataset.house || "") : OPTS[key]) === v}">${label}</button>`).join("")}</span>`;
    optEl = document.createElement("div");
    optEl.className = "options-panel";
    optEl.setAttribute("role", "dialog");
    optEl.setAttribute("aria-label", "Options");
    optEl.innerHTML = `
      <h3>⚙️ Options <button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Close options">✕</button></h3>
      <div class="opt"><span>Theme</span>${seg("theme", [["nox", "🌙 Nox"], ["lumos", "💡 Lumos"]])}</div>
      <div class="opt"><span>Text size</span>${seg("text", [["md", "A"], ["lg", "A+"], ["xl", "A++"]])}</div>
      <div class="opt"><span>Animations</span>${seg("motion", [["auto", "On"], ["reduce", "Off"]])}</div>
      <div class="opt"><span>Contrast</span>${seg("contrast", [["normal", "Normal"], ["high", "High"]])}</div>
      <div class="opt"><span>Wand sparkles</span>${seg("sparkles", [["on", "On"], ["off", "Off"]])}</div>
      <div class="opt"><span>Sound & ambience</span>${seg("sound", [["on", "On"], ["off", "Off"]])}</div>
      <div class="opt"><span>Narrator voice</span>${seg("narrator", [["on", "On"], ["off", "Off"]])}</div>
      <div class="opt" style="border:0"><span>House</span>${seg("house", [["", "—"], ["gryffindor", "🦁"], ["slytherin", "🐍"], ["ravenclaw", "🦅"], ["hufflepuff", "🦡"]])}</div>
      <p class="muted" style="font-size:.85rem;margin:.6rem 0 0">Saved in this browser. Animation & sparkle changes apply fully after reload.</p>`;
    optEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) return toggleOptions();
      const b = e.target.closest("button[data-k]");
      if (!b) return;
      const { k, v } = b.dataset;
      if (k === "theme") setTheme(v);
      else if (k === "house") { setHouse(v); if (!v) store.set("house", ""); }
      else if (k === "sound") setSound(v);
      else { OPTS[k] = v; store.set("opt-" + k, v); applyOptions(); if (k === "narrator" && v === "off") stopSay(); }
      b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    });
    optEl.addEventListener("keydown", (e) => e.key === "Escape" && toggleOptions());
    document.body.appendChild(optEl);
    btn && btn.setAttribute("aria-expanded", "true");
    optEl.querySelector("button[data-k]").focus();
  }

  // ---------- countUp: <span data-count="1250">0</span> animates when visible ----------
  function countUps(scope = document) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, to = +el.dataset.count, dur = reduceMotion ? 0 : 1600, t0 = performance.now();
      const fmt = (n) => Math.round(n).toLocaleString();
      if (!dur) return (el.textContent = fmt(to));
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: 0.4 });
    scope.querySelectorAll("[data-count]").forEach((el) => io.observe(el));
  }

  // ---------- countdown: <div class="countdown" data-countdown="2026-12-04T08:00"></div> ----------
  function countdowns(scope = document) {
    scope.querySelectorAll("[data-countdown]:not([data-cd-on])").forEach((el) => {
      el.dataset.cdOn = "1";
      const end = new Date(el.dataset.countdown).getTime();
      el.setAttribute("role", "timer");
      const tick = () => {
        let s = Math.max(0, Math.floor((end - Date.now()) / 1000));
        const parts = [["d", 86400], ["h", 3600], ["m", 60], ["s", 1]].map(([u, n]) => { const v = Math.floor(s / n); s -= v * n; return [u, v]; });
        const labels = { d: "days", h: "hours", m: "minutes", s: "seconds" };
        el.innerHTML = parts.map(([u, v]) => `<div class="unit"><b>${String(v).padStart(2, "0")}</b><small>${labels[u]}</small></div>`).join("");
        if (end - Date.now() <= 0) { clearInterval(timer); el.dispatchEvent(new CustomEvent("countdown-end")); }
      };
      const timer = setInterval(tick, 1000);
      tick();
    });
  }

  // ---------- confirm: if (await Magic.confirm("Sure?", "This can't be undone")) {...} ----------
  function confirmBox(title, text = "", { yes = "Yes", no = "Cancel" } = {}) {
    return new Promise((resolve) => {
      const back = document.createElement("div");
      back.className = "modal-backdrop";
      back.innerHTML = `<div class="letter parchment" role="alertdialog" aria-modal="true" aria-labelledby="cf-t" style="text-align:center">
        <div class="seal" aria-hidden="true">?</div>
        <h2 id="cf-t" style="margin-top:.8rem">${title}</h2><p>${text}</p>
        <div class="flex" style="justify-content:center"><button class="btn btn-gold" data-v="1">${yes}</button><button class="btn btn-ghost" data-v="0" style="color:var(--ink)!important;border-color:#8a6a17">${no}</button></div></div>`;
      const done = (v) => { back.remove(); resolve(v); };
      back.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) done(b.dataset.v === "1"); else if (e.target === back) done(false); });
      back.addEventListener("keydown", (e) => e.key === "Escape" && done(false));
      document.body.appendChild(back);
      back.querySelector("[data-v='1']").focus();
    });
  }

  // ---------- celebrate: golden confetti rain ----------
  function celebrate(n = 40) {
    sfx("catch");
    if (reduceMotion) return toast("🎉 Brilliant!");
    const bits = ["✦", "✧", "★", "⚡", "✨", "🪶"];
    for (let i = 0; i < n; i++) {
      const c = document.createElement("span");
      c.className = "confetti";
      c.textContent = bits[i % bits.length];
      c.style.left = Math.random() * 100 + "vw";
      c.style.color = ["#d4af37", "#f0d77a", "#c0392b", "#3a6fd8", "#2e8b57"][i % 5];
      document.body.appendChild(c);
      c.animate([
        { transform: "translateY(0) rotate(0)", opacity: 1 },
        { transform: `translate(${(Math.random() - 0.5) * 200}px, ${innerHeight + 40}px) rotate(${Math.random() * 720}deg)`, opacity: 0.8 },
      ], { duration: 2200 + Math.random() * 1600, delay: Math.random() * 400, easing: "cubic-bezier(.3,.6,.6,1)" }).onfinish = () => c.remove();
    }
  }

  // =============================================================
  //  SOUND — every effect is synthesised live (no audio files).
  //  Off by default; the 🔊 button or Options turns it on.
  //    Magic.sfx("chime" | "relic" | "enter" | "hoot" | "catch" | "click")
  // =============================================================
  const audio = { ctx: null, master: null, amb: null };
  function ac() {
    if (!audio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain(); audio.master.gain.value = 0.55;
      audio.master.connect(audio.ctx.destination);
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }
  function tone(f, t0, dur, { type = "sine", gain = 0.15, attack = 0.01, to = null } = {}) {
    const c = audio.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(audio.master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, { from = 400, to = 3000, gain = 0.12, q = 1.5 } = {}) {
    const c = audio.ctx, len = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(audio.master); src.start(t0); src.stop(t0 + dur);
  }
  const SFX = {
    click: (t) => tone(1400, t, 0.06, { gain: 0.05, type: "triangle" }),
    chime: (t) => [0, 4, 7, 12].forEach((s, i) => tone(880 * 2 ** (s / 12), t + i * 0.07, 1.3, { gain: 0.08 })),
    relic: (t) => { [0, 4, 7, 11, 14, 19].forEach((s, i) => tone(523 * 2 ** (s / 12), t + i * 0.09, 1.8, { gain: 0.09 })); tone(1046, t + 0.6, 2.2, { gain: 0.04, type: "triangle" }); },
    catch: (t) => [0, 7, 12, 16, 19, 24].forEach((s, i) => tone(660 * 2 ** (s / 12), t + i * 0.045, 0.5, { gain: 0.07, type: "triangle" })),
    enter: (t) => { noise(t, 0.6, { from: 300, to: 4000, gain: 0.1 }); tone(220, t, 0.6, { gain: 0.05, to: 660 }); },
    hoot: (t) => { tone(410, t, 0.35, { gain: 0.07, to: 380, attack: 0.05 }); tone(400, t + 0.45, 0.6, { gain: 0.07, to: 360, attack: 0.05 }); },
    spell: (t) => { noise(t, 0.35, { from: 2000, to: 6000, gain: 0.06, q: 4 }); [0, 5, 9].forEach((s, i) => tone(1200 * 2 ** (s / 12), t + i * 0.05, 0.6, { gain: 0.05 })); },
  };
  function sfx(name) {
    if (OPTS.sound !== "on" || !SFX[name] || !ac()) return;
    try { SFX[name](audio.ctx.currentTime + 0.01); } catch {}
  }
  // night ambience for the world: a soft drone, crickets, an owl now and then
  function ambient(on) {
    if (!on) { if (audio.amb) { audio.amb.stop(); audio.amb = null; } return; }
    if (audio.amb || OPTS.sound !== "on" || !ac()) return;
    const c = audio.ctx, out = c.createGain(); out.gain.value = 0; out.connect(audio.master);
    out.gain.linearRampToValueAtTime(1, c.currentTime + 3);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600; lp.connect(out);
    const oscs = [110, 164.8, 220.5].map((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i === 2 ? "sine" : "triangle"; o.frequency.value = f; g.gain.value = i === 2 ? 0.006 : 0.014; o.connect(g); g.connect(lp); o.start(); return o; });
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.4; lfo.connect(lg); lg.connect(out.gain); lfo.start();
    const cricket = setInterval(() => {
      if (Math.random() < 0.55) return;
      const t = c.currentTime;
      for (let k = 0; k < 3; k++) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 4300 + Math.random() * 300; g.gain.setValueAtTime(0.0001, t + k * 0.06); g.gain.exponentialRampToValueAtTime(0.012, t + k * 0.06 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + k * 0.06 + 0.04); o.connect(g); g.connect(out); o.start(t + k * 0.06); o.stop(t + k * 0.06 + 0.05); }
    }, 700);
    const owl = setInterval(() => Math.random() < 0.35 && sfx("hoot"), 14000);
    audio.amb = { stop() { clearInterval(cricket); clearInterval(owl); out.gain.linearRampToValueAtTime(0, c.currentTime + 0.8); setTimeout(() => { oscs.forEach((o) => o.stop()); lfo.stop(); out.disconnect(); }, 900); } };
  }
  function setSound(v, init) {
    OPTS.sound = v; store.set("opt-sound", v);
    const b = document.getElementById("sound-btn");
    if (b) { b.textContent = v === "on" ? "🔊" : "🔇"; b.setAttribute("aria-label", v === "on" ? "Sound on (click to mute)" : "Sound off (click to turn on)"); b.dataset.tip = v === "on" ? "Sound on" : "Sound off"; }
    if (init) {
      // browsers only allow audio after the visitor interacts: wait for the first click / key
      if (v === "on") {
        const arm = () => { removeEventListener("pointerdown", arm, true); removeEventListener("keydown", arm, true); ac(); if (isWorld()) ambient(true); };
        addEventListener("pointerdown", arm, true); addEventListener("keydown", arm, true);
      }
      return;
    }
    if (v === "on") { ac(); sfx("chime"); if (isWorld()) ambient(true); } else ambient(false);
  }

  // =============================================================
  //  NARRATOR — reads the story aloud with the browser's own voice.
  //    Magic.say("text")   Magic.listen(button, () => "text")
  // =============================================================
  let voice = null;
  const canSpeak = "speechSynthesis" in window;
  function pickVoice() {
    if (!canSpeak) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => /en-GB/i.test(v.lang) && /(george|ryan|daniel|arthur|male|libby|sonia)/i.test(v.name)) || vs.find((v) => /en-GB/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
  }
  if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; addEventListener("pagehide", () => speechSynthesis.cancel()); }
  let speakingBtn = null;
  function say(text, { onend } = {}) {
    if (!canSpeak || OPTS.narrator === "off" || !text) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (!voice) pickVoice();
    if (voice) u.voice = voice;
    u.lang = (voice && voice.lang) || "en-GB"; u.rate = 0.94; u.pitch = 0.88;
    u.onend = u.onerror = () => { onend && onend(); };
    speechSynthesis.speak(u);
    return true;
  }
  function stopSay() { if (canSpeak) speechSynthesis.cancel(); }
  // Turns any button into a "🔊 Listen / ■ Stop" toggle
  function listen(btn, getText) {
    if (!btn) return;
    if (!canSpeak) { btn.hidden = true; return; }
    const idle = btn.innerHTML;
    btn.addEventListener("click", () => {
      if (speakingBtn === btn) { stopSay(); btn.innerHTML = idle; speakingBtn = null; return; }
      if (speakingBtn) speakingBtn.innerHTML = speakingBtn.dataset.idle;
      btn.dataset.idle = idle;
      if (OPTS.narrator === "off") { OPTS.narrator = "on"; store.set("opt-narrator", "on"); }
      const ok = say(typeof getText === "function" ? getText() : getText, { onend: () => { btn.innerHTML = idle; if (speakingBtn === btn) speakingBtn = null; } });
      if (ok) { speakingBtn = btn; btn.innerHTML = "■ Stop"; }
    });
  }

  // ---------- JSON fetch helper ----------
  async function api(url, options = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options,
      body: options.body && typeof options.body !== "string" ? JSON.stringify(options.body) : options.body,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || res.statusText);
    return data;
  }

  // ---------- SPELLS: the command palette ----------
  const SPELLS = [
    { name: "Lumos", hint: "light mode", run: () => { setTheme("lumos"); toast("✨ Lumos!"); } },
    { name: "Nox", hint: "dark mode", run: () => { setTheme("nox"); toast("🌑 Nox."); } },
    ...PAGES.map((p) => ({ name: "Accio " + p.label, hint: "go to page", run: () => (location.href = p.href) })),
    { name: "Wingardium Leviosa", hint: "make the page float", run: () => {
      document.body.style.transition = "transform 1.2s cubic-bezier(.3,1.4,.5,1)";
      document.body.style.transform = "translateY(-30px) rotate(-1deg)";
      setTimeout(() => (document.body.style.transform = ""), 1800);
      toast("It's Levi-O-sa, not Levio-SAR!");
    } },
    { name: "Expelliarmus", hint: "shake everything", run: () => { document.body.classList.add("shake"); setTimeout(() => document.body.classList.remove("shake"), 450); } },
    { name: "Riddikulus", hint: "make it ridiculous", run: () => {
      document.body.style.fontFamily = "'Comic Sans MS', cursive";
      document.body.style.filter = "hue-rotate(180deg)";
      setTimeout(() => { document.body.style.fontFamily = ""; document.body.style.filter = ""; }, 4000);
      toast("😂 Riddikulus!");
    } },
    { name: "Expecto Patronum", hint: "summon a guardian", run: patronus },
    { name: "Alohomora", hint: "unlock something…", run: () => (location.href = "/secret") },
    { name: "Revelio", hint: "reveal hidden things nearby", run: () => { if (!isWorld()) toast("✨ Revelio! …nothing is hidden on this page."); } },
    { name: "Obliviate", hint: "forget everything (house, theme, relics)", run: () => { store.clear(); setHouse(""); setTheme("nox"); updateSatchel(); updateDawn(); toast("🌀 Your memory has been wiped."); } },
    { name: "Tempus", hint: "how long until dawn?", run: () => {
      const n = quest.relics().length, t = quest.total();
      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      toast(`🕰️ ${time}. ${t ? `${n} of ${t} relics recovered${n >= t ? ", dawn has come!" : "."}` : "Begin the quest to find out."}`);
    } },
    { name: "Point Me", hint: "go to your next chapter", run: async () => {
      if (window.World && window.World.travelToNext()) return toast("🧭 The wand points the way…");
      const s = await api("/api/story");
      const next = s.chapters.find((c) => !quest.has(c.slug));
      location.href = next ? "/chapter/" + next.slug : "/quest";
    } },
    ...["gryffindor", "slytherin", "ravenclaw", "hufflepuff"].map((h) => ({ name: "Join " + h[0].toUpperCase() + h.slice(1), hint: "house colours", run: () => { setHouse(h); toast("You now wear " + h + " colours!"); } })),
  ];

  function patronus() {
    const p = document.createElement("div");
    p.setAttribute("aria-hidden", "true");
    p.textContent = "🦌";
    Object.assign(p.style, {
      position: "fixed", left: "-120px", top: "40%", fontSize: "6rem", zIndex: 500, pointerEvents: "none",
      filter: "drop-shadow(0 0 20px #bfe9ff) drop-shadow(0 0 40px #bfe9ff) grayscale(1) brightness(2.2)",
      transition: "left 3s linear, opacity 3s", opacity: 0.95,
    });
    document.body.appendChild(p);
    requestAnimationFrame(() => { p.style.left = "110vw"; p.style.opacity = 0.2; });
    setTimeout(() => p.remove(), 3200);
    toast("🦌 Expecto Patronum!");
  }

  let paletteEl = null;
  function openPalette() {
    if (paletteEl) return;
    paletteEl = document.createElement("div");
    paletteEl.className = "palette";
    paletteEl.innerHTML = `
      <label class="sr-only" for="spell-input">Type a spell</label>
      <input id="spell-input" class="input" placeholder="Cast a spell… (try Lumos, Accio, Riddikulus)" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="spell-list">
      <ul id="spell-list" role="listbox"></ul>`;
    document.body.appendChild(paletteEl);
    const input = paletteEl.querySelector("input");
    const list = paletteEl.querySelector("ul");
    let sel = 0, items = SPELLS;
    const render = () => {
      const q = input.value.toLowerCase().trim();
      items = SPELLS.filter((s) => s.name.toLowerCase().includes(q));
      sel = Math.min(sel, Math.max(0, items.length - 1));
      list.innerHTML = items.length
        ? items.map((s, i) => `<li role="option" aria-selected="${i === sel}" data-i="${i}"><span>${s.name}</span><kbd>${s.hint}</kbd></li>`).join("")
        : `<li>No such spell… check your spelling, young wizard.</li>`;
    };
    // every cast is announced, so pages (like the world) can react to it
    const cast = (s) => { closePalette(); if (!s) return; s.run(); document.dispatchEvent(new CustomEvent("magic:spell", { detail: s.name })); };
    input.addEventListener("input", () => { sel = 0; render(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { sel = (sel + 1) % items.length; render(); e.preventDefault(); }
      if (e.key === "ArrowUp") { sel = (sel - 1 + items.length) % items.length; render(); e.preventDefault(); }
      // stopPropagation: the key that casts a spell must not also act on the page (e.g. enter a place)
      if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); cast(items[sel]); }
      if (e.key === "Escape") { e.stopPropagation(); closePalette(); }
    });
    list.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) cast(items[+li.dataset.i]); });
    setTimeout(() => document.addEventListener("click", outside), 0);
    render();
    input.focus();
  }
  function outside(e) { if (paletteEl && !paletteEl.contains(e.target)) closePalette(); }
  function closePalette() { if (!paletteEl) return; paletteEl.remove(); paletteEl = null; document.removeEventListener("click", outside); }

  addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); openPalette(); }
  });

  // ---------- Easter egg: Konami code ----------
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let k = 0;
  addEventListener("keydown", (e) => {
    k = e.key === KONAMI[k] ? k + 1 : e.key === KONAMI[0] ? 1 : 0;
    if (k === KONAMI.length) {
      k = 0;
      letter("I solemnly swear that I am up to no good", "<p>You found the hidden passage! The secret word for the jury is <strong>MISCHIEF</strong>.</p>", "⚡");
    }
  });

  // ---------- boot ----------
  function boot() {
    buildNav();
    sky();
    reveals();
    tabs();
    tilt();
    countUps();
    countdowns();
    // flip cards also flip on tap / Enter (touch screens + keyboard)
    document.addEventListener("click", (e) => { const f = e.target.closest(".flip"); if (f) f.classList.toggle("flipped"); });
    document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList && e.target.classList.contains("flip")) e.target.classList.toggle("flipped"); });
    // closable alerts: <button class="alert-close">
    document.addEventListener("click", (e) => { const x = e.target.closest(".alert-close"); if (x) x.closest(".alert").remove(); });
    document.querySelectorAll("[data-candles]").forEach((el) => candles(el, +el.dataset.candles || 8));
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();

  window.Magic = { toast, letter, setHouse, setTheme, candles, sparkleAt, footprints, api, patronus, openPalette, store, quest, ink, tilt, flyTo, reveals,
    confirm: confirmBox, celebrate, countUps, countdowns, options: toggleOptions,
    sfx, ambient, say, stopSay, listen, get soundOn() { return OPTS.sound === "on"; },
    // a challenge calls this when the player wins (same as StoryFrame.complete())
    complete: () => window.StoryFrame && window.StoryFrame.complete() };
})();
