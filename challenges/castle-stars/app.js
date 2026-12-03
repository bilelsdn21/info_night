// The Star Chart: light the 6 stars from the faintest (smallest) to the brightest (biggest).
// In that order they draw a lightning bolt ⚡. Then → StoryFrame.complete() grants the relic.
const NS = "http://www.w3.org/2000/svg";
// [x, y, radius] in the right order (faintest → brightest)
const BOLT = [[410, 40, 3], [345, 118, 4.5], [275, 200, 6], [375, 200, 7.5], [300, 290, 9.5], [215, 385, 12]];
const $ = (id) => document.getElementById(id);
const sky = $("chart"); // (not "sky": that id is the castle's starry background)
let next = 0, mistakes = 0;

const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };

// background stardust (decoration only)
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 140; i++) el("circle", { class: "dust", cx: rnd() * 600, cy: rnd() * 420, r: rnd() * 1.1 + 0.2, opacity: rnd() * 0.6 + 0.15 }, sky);

const links = el("g", {}, sky);
// the 6 real stars, in a shuffled DOM order so Tab order does not give the answer away
const order = [3, 0, 5, 1, 4, 2];
const stars = [];
order.forEach((idx) => {
  const [x, y, r] = BOLT[idx];
  const g = el("g", { class: "sky-star", tabindex: "0", role: "button", "aria-label": `Star of size ${idx + 1} out of 6`, "data-i": idx }, sky);
  el("circle", { class: "halo", cx: x, cy: y, r: r + 12 }, g);
  const core = el("circle", { class: "core", cx: x, cy: y, r }, g);
  core.style.opacity = 0.45 + (idx / 5) * 0.55;
  g.addEventListener("click", () => pick(idx, g));
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(idx, g); } });
  stars[idx] = g;
});

function pick(idx, g) {
  if (sky.classList.contains("done")) return;
  if (idx !== next) {
    mistakes++;
    window.Magic && Magic.sfx("click");
    $("status").textContent = mistakes > 2 ? "✖ Wrong star, the chart fades. Hint: compare their sizes…" : "✖ Not that one. The chart fades… start again.";
    const box = document.querySelector(".sky-box"); box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
    return reset(false);
  }
  g.classList.add("lit");
  window.Magic && Magic.sfx("chime");
  if (next > 0) {
    const [x1, y1] = BOLT[next - 1], [x2, y2] = BOLT[next];
    const line = el("line", { class: "link", x1, y1, x2: x1, y2: y1 }, links);
    line.animate ? line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "forwards" }) : 0;
    line.setAttribute("x2", x2); line.setAttribute("y2", y2);
  }
  next++;
  $("status").textContent = next < BOLT.length ? `✦ ${next} of ${BOLT.length} stars lit…` : "⚡ The constellation appears!";
  if (next === BOLT.length) win();
}

function reset(clearStatus = true) {
  next = 0; links.innerHTML = "";
  stars.forEach((s) => s && s.classList.remove("lit", "hint"));
  if (clearStatus) $("status").textContent = "Click the first star.";
}

$("reset").onclick = () => reset();
$("hint").onclick = () => {
  const s = stars[next]; if (!s) return;
  s.classList.remove("hint"); void s.getBoundingClientRect(); s.classList.add("hint");
  $("status").textContent = "💡 The next star is pulsing in blue.";
};
if (window.Magic) Magic.listen($("listen"), () => "Begin with the faintest whisper of light, and end with the loudest. Link them, and the sky will show you the mark of the castle.");
else $("listen").hidden = true;

function win() {
  sky.classList.add("done");
  setTimeout(() => {
    $("victory").hidden = false;
    $("victory").scrollIntoView({ behavior: "smooth", block: "center" });
    if (window.Magic) { Magic.celebrate(60); Magic.say("The mark of the castle!"); }
    // ★ this is what grants the relic in the castle quest
    window.StoryFrame && StoryFrame.complete();
  }, 900);
}
