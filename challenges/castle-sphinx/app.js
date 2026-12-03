// The Sphinx's Riddles: three riddles, hints, tolerant answers (English or French).
// When all three are solved → StoryFrame.complete() grants the chapter's relic.
const RIDDLES = [
  {
    text: "I have a spine but no bones, leaves but no branches, and I speak a thousand words without making a single sound. What am I?",
    answers: ["book", "books", "livre", "livres", "grimoire", "spellbook"],
    hints: ["You are standing in a library…", "Students carry me to every class."],
  },
  {
    text: "The more of them you make, the more you leave behind you. What are they?",
    answers: ["footsteps", "footstep", "steps", "step", "footprints", "footprint", "pas", "traces", "empreintes"],
    hints: ["Look behind you when you walk on the castle grounds.", "Your feet leave them in the mud."],
  },
  {
    text: "I am always on my way, but I never arrive while the night lasts. Tonight, the whole castle is waiting for me. What am I?",
    answers: ["dawn", "the dawn", "sunrise", "morning", "tomorrow", "sun", "daybreak", "aube", "aurore", "matin", "demain", "lever du soleil", "soleil"],
    hints: ["When I come, the candles are no longer needed.", "The story ends when I rise."],
  },
];
const WRONG = ["“No.” The sphinx yawns.", "“Wrong. Think, young wizard.”", "“The stone grows impatient…”", "“Ha! Not even close.”", "“Try again. I have all night.”"];

const $ = (id) => document.getElementById(id);
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z ]/g, " ")
  .replace(/\b(a|an|the|le|la|les|un|une|des|my|your)\b/g, " ").replace(/\s+/g, " ").trim();

let i = 0, hintsUsed = 0, wrong = 0;
const sphinx = document.querySelector(".sphinx");

function show() {
  const r = RIDDLES[i];
  hintsUsed = 0;
  $("r-num").textContent = `Riddle ${["I", "II", "III"][i]} of 3`;
  $("r-text").textContent = r.text;
  $("hint-text").textContent = "";
  $("answer").value = "";
  document.querySelectorAll(".seals li").forEach((li, k) => { li.classList.toggle("done", k < i); li.classList.toggle("now", k === i); });
  setTimeout(() => sphinx.classList.add("awake"), 300);
}

$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const guess = norm($("answer").value);
  if (!guess) return;
  const ok = RIDDLES[i].answers.some((a) => norm(a) === guess);
  if (ok) {
    window.Magic && Magic.sfx("chime");
    sphinx.classList.remove("angry");
    $("says").textContent = ["“Correct… The first seal breaks.”", "“Hmm. Correct again.”", "“…Correct.”"][i];
    i++;
    if (i < RIDDLES.length) return show();
    return win();
  }
  wrong++;
  window.Magic && Magic.sfx("click");
  $("says").textContent = WRONG[wrong % WRONG.length];
  sphinx.classList.add("angry"); setTimeout(() => sphinx.classList.remove("angry"), 900);
  const box = $("riddle-box"); box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
  if (wrong % 3 === 0 && hintsUsed === 0) $("hint-text").textContent = "Stuck? Ask the sphinx for a hint.";
});

$("hint").addEventListener("click", () => {
  const h = RIDDLES[i].hints;
  $("hint-text").textContent = "💡 " + h[Math.min(hintsUsed, h.length - 1)];
  hintsUsed++;
});

if (window.Magic) Magic.listen($("listen"), () => RIDDLES[i].text);
else $("listen").hidden = true;

function win() {
  document.querySelectorAll(".seals li").forEach((li) => { li.classList.add("done"); li.classList.remove("now"); });
  $("riddle-box").hidden = true;
  $("victory").hidden = false;
  $("says").textContent = "“Three seals are broken. The way is open.”";
  if (window.Magic) { Magic.celebrate(50); Magic.say("Wise you are. Take what you came for."); }
  // ★ this is what grants the relic in the castle quest
  window.StoryFrame && StoryFrame.complete();
}

show();
