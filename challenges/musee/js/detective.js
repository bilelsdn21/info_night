// Archibald, le Hibou Détective : interface du chat. La logique d'enquête est dans detective-engine.js.
import { MAX_TURNS, START_SUSPICION, QUESTIONS, analyze, react, verdict, clamp } from "./detective-engine.js";

const state = { turn: 0, suspicion: START_SUSPICION, signals: [], answers: [], finished: false, busy: false, pasted: false, asked: 0 };
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith("aria") ? n.setAttribute("aria-" + k.slice(4).toLowerCase(), v) : (n[k] = v);
  n.append(...kids);
  return n;
};

const LEVELS = {
  machine: { icon: "🤖", color: "#ff8a7a" }, "probable-machine": { icon: "🤖", color: "#ff8a7a" },
  doute: { icon: "⚖️", color: "#f0c75e" },
  "probable-humain": { icon: "🧑", color: "#7fdc9f" }, humain: { icon: "🧑", color: "#7fdc9f" },
};

function mount() {
  const root = document.createElement("div");
  root.innerHTML = `
    <button type="button" class="owl-launcher" id="owl-open" aria-controls="owl" hidden>
      <span class="ico" aria-hidden="true">🦉</span>
      <span><b>Archibald</b><small>Il garde les portes du temps</small></span>
    </button>
    <section class="owl closed" id="owl" role="complementary" aria-label="Interrogatoire d'Archibald, le hibou détective" inert>
      <header class="owl-head">
        <div class="owl-avatar" aria-hidden="true">🦉</div>
        <div class="owl-id"><h2>Archibald • To IA or not to BE</h2><p id="owl-status">Détective, très méfiant</p></div>
        <button type="button" class="owl-close" id="owl-close" aria-label="Réduire l'interrogatoire">×</button>
      </header>
      <div class="owl-meter">
        <div class="owl-steps"><span>Question <strong id="owl-n">1</strong> sur ${MAX_TURNS}</span><span class="owl-dots" id="owl-dots" aria-hidden="true">${"<i></i>".repeat(MAX_TURNS)}</span></div>
        <div class="owl-gauge" id="owl-gauge" role="meter" aria-label="Soupçon que tu sois une machine" aria-valuemin="0" aria-valuemax="100"><span class="pin" id="owl-pin"></span></div>
        <div class="owl-scale"><span>Humain</span><strong id="owl-pct"></strong><span>Machine</span></div>
      </div>
      <div class="owl-log" id="owl-log" role="log" aria-live="polite" aria-label="Conversation avec Archibald"></div>
      <footer class="owl-foot">
        <div class="owl-input">
          <label for="owl-text" class="cache">Ta réponse</label>
          <textarea id="owl-text" rows="1" maxlength="700" placeholder="Écris ta défense…" autocomplete="off"></textarea>
          <button type="button" class="owl-send" id="owl-send" aria-label="Envoyer">➤</button>
        </div>
        <div class="owl-links">
          <button type="button" id="owl-quit">Quitter l'interrogatoire</button>
          <span class="hint">Entrée pour envoyer</span>
          <button type="button" id="owl-restart">Recommencer</button>
        </div>
      </footer>
    </section>`;
  document.body.append(...root.children);
  bind();
  start(true);
  $("owl-open").hidden = false;
}

// ---------- affichage ----------
function scroll() { const l = $("owl-log"); l.scrollTop = l.scrollHeight; }
function sayUser(text) { $("owl-log").append(el("div", { className: "row user" }, el("div", { className: "bubble", textContent: text }))); scroll(); }
function sayOwl(reaction, ask) {
  const b = el("div", { className: "bubble" });
  if (reaction) b.append(el("p", { className: "react", textContent: reaction }));
  b.append(el("p", { className: "ask", textContent: ask }));
  $("owl-log").append(el("div", { className: "row owl-msg" }, el("div", { className: "mini", textContent: "🦉", ariaHidden: "true" }), b));
  scroll();
}
function note(text) { $("owl-log").append(el("p", { className: "note", textContent: text })); }
function typing() {
  const r = el("div", { className: "row owl-msg", ariaLabel: "Archibald réfléchit" }, el("div", { className: "mini", textContent: "🦉" }),
    el("div", { className: "bubble" }, el("span", { className: "typing" }, el("i"), el("i"), el("i"))));
  $("owl-log").append(r); scroll(); return r;
}

function setSuspicion(v, status) {
  state.suspicion = clamp(v);
  $("owl-pin").style.left = `${state.suspicion}%`;
  $("owl-pct").textContent = `Soupçon : ${state.suspicion} %`;
  $("owl-gauge").setAttribute("aria-valuenow", state.suspicion);
  if (status) $("owl-status").textContent = status;
}
function setProgress() {
  const shown = Math.min(state.turn + 1, MAX_TURNS);
  $("owl-n").textContent = String(shown);
  [...$("owl-dots").children].forEach((d, i) => { d.className = i < state.turn ? "done" : i === state.turn && !state.finished ? "now" : ""; });
}
function lock(on) {
  state.busy = on;
  const off = on || state.finished;
  $("owl-text").disabled = off; $("owl-send").disabled = off;
}
function fit() { const t = $("owl-text"); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 110) + "px"; }

// ---------- déroulé ----------
// un visiteur déjà reconnu humain n'est pas interrogé à chaque visite
const connu = () => { try { return !!localStorage.getItem("archibald.portes"); } catch { return false; } };
function start(arrivee) {
  Object.assign(state, { turn: 0, signals: [], answers: [], finished: false, busy: false, pasted: false });
  $("owl-log").replaceChildren();
  $("owl-text").value = ""; fit();
  setProgress(); lock(false);
  setSuspicion(START_SUSPICION, "Détective, très méfiant");
  if (arrivee !== true || !connu()) dispatchEvent(new CustomEvent("archibald:verdict", { detail: { human: false } })); // (re)verrouille le musée
  note(`Réponds toi-même, ou fais répondre une IA pour tenter de me tromper. ${MAX_TURNS} questions, et je rends mon verdict.`);
  attendre("Je garde les trois portes du temps. À chacune, deux questions. Avance, je t'y attends.");
}

// entre deux portes, il se tait : on marche. On peut aussi continuer sans bouger.
function attendre(texte) {
  state.attente = true; lock(true);
  const b = el("button", { type: "button", className: "suite", textContent: "Répondre tout de suite" });
  b.addEventListener("click", () => { interroger("Pressé ? Ça aussi, je le note."); $("owl-text").focus(); });
  sayOwl("", texte); $("owl-log").append(b); scroll();
}
function interroger(intro) {
  if (!state.attente || state.finished) return;
  state.attente = false; document.querySelectorAll("#owl-log .suite").forEach((b) => b.remove());
  sayOwl(intro, QUESTIONS[state.turn]); state.asked = Date.now(); lock(false);
}
// le robot bute sur une porte fermée
addEventListener("archibald:halte", (e) => {
  const { an, derniere } = e.detail;
  if (state.finished) { start(); interroger(`Encore toi, devant la porte de ${an}. On reprend depuis le début.`); }
  else interroger(derniere ? `Halte ! Dernière porte, celle de ${an}. Après tes deux réponses, je tranche.` : `Halte ! Porte de ${an}. Deux réponses, et je t'ouvre.`);
  openPanel(innerWidth > 700);
});

function send() {
  if (state.finished || state.busy) return;
  const input = $("owl-text");
  const text = input.value.trim();
  if (!text) return;
  input.value = ""; fit();

  const ctx = { turn: state.turn, ms: Date.now() - state.asked, pasted: state.pasted, answers: state.answers.slice() };
  state.pasted = false;
  sayUser(text);
  const result = analyze(text, ctx);
  const { pique, thought } = react(text, result, ctx);
  state.answers.push(text);
  state.signals.push(...result.signals);
  state.turn++;
  setSuspicion(state.suspicion + result.delta, thought);
  setProgress();
  lock(true);

  const dots = typing();
  setTimeout(() => {
    dots.remove();
    const porte = {}; // deux réponses : une porte s'ouvre (sauf la dernière, qui attend le verdict)
    if (state.turn < MAX_TURNS && state.turn % 2 === 0) dispatchEvent(new CustomEvent("archibald:porte", { detail: porte }));
    if (porte.ouverte) {
      sayOwl("", pique);
      attendre("Ça passe, pour cette fois. Je t'attends à la prochaine porte.");
      document.activeElement?.blur(); clearTimeout(state.range); state.range = setTimeout(() => state.attente && closePanel(), 5200);
    } else if (state.turn < MAX_TURNS) {
      sayOwl(pique, QUESTIONS[state.turn]);
      state.asked = Date.now();
      lock(false);
      input.focus();
    } else conclude(pique);
  }, 700);
}

function conclude(lastPique) {
  state.finished = true; lock(false); setProgress();
  const v = verdict(state.suspicion, state.signals);
  const lv = LEVELS[v.level];
  const evid = (cls, titre, items, vide) => el("div", { className: `evid ${cls}` }, el("h4", { textContent: titre }),
    items.length ? el("ul", {}, ...items.map((t) => el("li", { textContent: t }))) : el("p", { className: "none", textContent: vide }));

  sayOwl("", lastPique);
  const card = el("div", { className: "verdict", tabIndex: -1, ariaLabel: `Verdict : ${v.title}` },
    el("div", { className: "vh" },
      el("div", { className: "vicon", textContent: lv.icon, ariaHidden: "true" }),
      el("div", {}, el("h3", { textContent: v.title }), el("div", { className: "score", textContent: `Soupçon final : ${state.suspicion} % machine` }))),
    el("p", { className: "sum", textContent: v.summary }),
    el("div", { className: "conf" }, `Confiance dans mon verdict : ${v.confidence} %`, el("div", { className: "bar" }, el("i", { style: `width:${Math.max(v.confidence, 4)}%` }))),
    evid("m", "Ce qui sonnait machine", v.machine, "Aucun indice sérieux."),
    evid("h", "Ce qui sonnait humain", v.humain, "Aucun indice franc."),
    el("p", { className: "doubt" }, el("b", { textContent: "Mon doute : " }), v.doubt),
  );
  card.style.setProperty("--lv", lv.color);
  const again = el("button", { type: "button", className: "again", textContent: "Rejouer l'interrogatoire" });
  again.addEventListener("click", () => { start(); $("owl-text").focus(); });
  $("owl-log").append(card, again);
  const log = $("owl-log");
  log.scrollTop += card.getBoundingClientRect().top - log.getBoundingClientRect().top - 12; // titre du verdict en haut
  $("owl-status").textContent = v.title;
  const human = v.level === "humain" || v.level === "probable-humain"; // « doute » reste verrouillé
  dispatchEvent(new CustomEvent("archibald:verdict", { detail: { human, level: v.level, suspicion: state.suspicion } }));
}

// ---------- ouverture / fermeture / clavier ----------
function openPanel(focus = true) {
  const p = $("owl"); p.classList.remove("closed"); p.inert = false; $("owl-open").hidden = true; dispatchEvent(new Event("archibald:panneau"));
  if (focus) $("owl-text").focus();
}
function closePanel() {
  const p = $("owl"); p.classList.add("closed"); p.inert = true; $("owl-open").hidden = false; dispatchEvent(new Event("archibald:panneau"));
}

function bind() {
  // Le musée écoute W/A/S/D/Z/Q, les flèches et E sur toute la page et bloque la frappe :
  // on garde ces touches dans le panneau (et sur le bouton flottant).
  $("owl").addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") closePanel(); });
  $("owl-open").addEventListener("keydown", (e) => e.stopPropagation());

  const input = $("owl-text");
  input.addEventListener("paste", () => { state.pasted = true; });
  input.addEventListener("input", () => { if (!input.value) state.pasted = false; fit(); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  $("owl-send").addEventListener("click", send);
  $("owl-close").addEventListener("click", closePanel);
  $("owl-quit").addEventListener("click", closePanel);
  $("owl-open").addEventListener("click", () => openPanel());
  $("owl-restart").addEventListener("click", () => { dispatchEvent(new Event("archibald:fermer")); start(); });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();