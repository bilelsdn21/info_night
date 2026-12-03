// The Staircase Cipher: a Caesar cipher wheel with two locks.
// Lock I: shifted 3 steps · Lock II: shifted 13 steps ("halfway round").
// When both are open → StoryFrame.complete() grants the chapter's relic.
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const enc = (w, k) => w.replace(/[A-Z]/g, (c) => A[(A.indexOf(c) + k) % 26]);
const dec = (w, k) => w.replace(/[A-Z]/g, (c) => A[(A.indexOf(c) - k + 26) % 26]);

const LOCKS = [
  { word: "ALOHOMORA", key: 3, clue: "“When I wrote it, the staircase moved three steps forward.”",
    hints: ["Turn the wheel until the number in the middle shows 3.", "With the wheel on 3, read the green message out loud: it's an unlocking spell."] },
  { word: "LUMOS", key: 13, clue: "“This one I hid halfway round the alphabet. Light is the answer.”",
    hints: ["The alphabet has 26 letters. What is half of it?", "Turn the wheel to 13: the spell that lights the tip of a wand appears."] },
];

const $ = (id) => document.getElementById(id);
let lock = 0, shift = 0, hints = 0;
const say = (t) => { $("hint-text").textContent = t; };

// draw the wheel letters
function drawWheel() {
  const ring = (id, r, cls) => {
    $(id).innerHTML = [...A].map((c, i) => {
      const a = (i / 26) * Math.PI * 2 - Math.PI / 2;
      return `<text class="${cls}" x="${(Math.cos(a) * r).toFixed(1)}" y="${(Math.sin(a) * r).toFixed(1)}">${c}</text>`;
    }).join("");
  };
  ring("outer-letters", 131, "o-l");   // the coded letters
  ring("inner-letters", 86, "i-l");    // the real letters
}

function render() {
  const L = LOCKS[lock];
  $("clue-k").textContent = `Lock ${["I", "II"][lock]}: the portrait's note`;
  $("clue").textContent = L.clue;
  $("coded").textContent = enc(L.word, L.key);
  $("decoded").textContent = dec(enc(L.word, L.key), shift);
  $("decoded").style.color = shift === L.key ? "#1f6b3a" : "#5a4a3a";
  $("shift-label").textContent = shift;
  // the inner ring turns so that inner letter X sits under outer letter X+shift
  $("inner").style.transform = `rotate(${(shift / 26) * 360}deg)`;
  document.querySelectorAll(".lock").forEach((el, i) => { el.classList.toggle("open", i < lock); el.classList.toggle("now", i === lock); el.textContent = (i < lock ? "🔓" : "🔒") + " Lock " + ["I", "II"][i]; });
}

function turn(d) { shift = (shift + d + 26) % 26; window.Magic && Magic.sfx("click"); render(); }
$("left").onclick = () => turn(-1);
$("right").onclick = () => turn(1);
addEventListener("keydown", (e) => {
  // arrows turn the wheel, except while typing a password (then they move the text cursor)
  if (document.activeElement === $("answer") && $("answer").value) return;
  if (e.key === "ArrowLeft") turn(-1);
  if (e.key === "ArrowRight") turn(1);
});

$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const guess = $("answer").value.toUpperCase().replace(/[^A-Z]/g, "");
  if (!guess) return;
  if (guess === LOCKS[lock].word) {
    window.Magic && Magic.sfx("chime");
    lock++; hints = 0; $("answer").value = ""; say("");
    if (lock < LOCKS.length) { shift = 0; render(); return say("🔓 Click! The first lock opens. A second one remains…"); }
    return win();
  }
  say("✖ The lock doesn't move. Turn the wheel and read the green message.");
  const st = $("stage"); st.classList.remove("shake"); void st.offsetWidth; st.classList.add("shake");
});

$("hint").onclick = () => { const h = LOCKS[lock].hints; say("💡 " + h[Math.min(hints++, h.length - 1)]); };
$("how").onclick = () => window.Magic
  ? Magic.letter("The cipher wheel", `<p>Each letter of the secret message was moved a few steps forward in the alphabet (with 3 steps, <b>A</b> becomes <b>D</b>, <b>B</b> becomes <b>E</b>…).</p>
      <p>Turn the wheel with ◀ ▶ (or the arrow keys) to move the letters back. When the number in the middle is right, the green message becomes a real word.</p>
      <p><em>This is the Caesar cipher, used by Julius Caesar two thousand years ago!</em></p>`, "🗝")
  : alert("Turn the wheel until the green message becomes a real word.");

function win() {
  // every lock is open (don't call render(): there is no lock number 3 to draw)
  document.querySelectorAll(".lock").forEach((el, i) => { el.classList.add("open"); el.classList.remove("now"); el.textContent = "🔓 Lock " + ["I", "II"][i]; });
  $("stage").hidden = true; $("victory").hidden = false;
  if (window.Magic) { Magic.celebrate(50); Magic.say("The door swings open!"); }
  // ★ this is what grants the relic in the castle quest
  window.StoryFrame && StoryFrame.complete();
}

drawWheel(); render();
