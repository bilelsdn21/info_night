// Potion Mixer: brew the 3 recipes of the book (order of ingredients does not matter).
// When all 3 are brewed → StoryFrame.complete() grants the chapter's relic.
const INGREDIENTS = { "🍄": ["Mushroom", "#8b5cf6"], "🌿": ["Herb", "#22c55e"], "🐸": ["Toad", "#84cc16"], "🌙": ["Moonbeam", "#93c5fd"], "🔥": ["Fire", "#f97316"], "💧": ["Water", "#38bdf8"] };
const RECIPES = [
  { name: "Draught of Peaceful Sleep", icon: "😴", mix: "🌙🌿💧", clue: "Calm as the night sky, green as the meadow, and wet as the lake." },
  { name: "Boil-Cure Potion", icon: "🩹", mix: "🍄🐸🔥", clue: "Something that grows in the dark, something that croaks, and something that burns." },
  { name: "Liquid Luck (almost)", icon: "🍀", mix: "🌿🔥💧", clue: "Luck needs life, a spark… and a drop of what the spark fears most." },
];
const $ = (id) => document.getElementById(id);
const key = (s) => [...s].filter((c) => INGREDIENTS[c]).sort().join("");
let pot = [], brewed = new Set();

function renderBook() {
  $("recipes").innerHTML = RECIPES.map((r, i) => `<li class="${brewed.has(i) ? "done" : ""}"><b>${r.icon} ${r.name}</b>${r.clue}</li>`).join("");
  $("vials").innerHTML = RECIPES.map((r, i) => `<span class="vial ${brewed.has(i) ? "full" : ""}" title="${r.name}" aria-label="${r.name}: ${brewed.has(i) ? "brewed" : "not yet"}">${r.icon}</span>`).join("");
}

Object.entries(INGREDIENTS).forEach(([emoji, [name, color]]) => {
  const b = document.createElement("button");
  b.className = "btn btn-ghost"; b.textContent = emoji; b.title = name;
  b.setAttribute("aria-label", "Add " + name);
  b.onclick = () => {
    if (pot.length >= 3) return window.Magic && Magic.toast("The cauldron is full: brew or empty it.");
    if (pot.includes(emoji)) return window.Magic && Magic.toast(`There is already ${name.toLowerCase()} in it.`);
    pot.push(emoji); b.setAttribute("aria-pressed", "true");
    $("cauldron").style.setProperty("--brew", color + "88");
    $("mix").textContent = "In the cauldron: " + pot.map((e) => INGREDIENTS[e][0]).join(" + ");
    window.Magic && Magic.sfx("click");
  };
  $("ingredients").appendChild(b);
});

function empty() {
  pot = [];
  document.querySelectorAll("#ingredients .btn").forEach((b) => b.removeAttribute("aria-pressed"));
  $("mix").textContent = "The cauldron is empty. Pick three ingredients.";
}
$("empty").onclick = empty;

$("brew").onclick = () => {
  if (pot.length < 3) return window.Magic && Magic.toast("You need three ingredients.");
  const i = RECIPES.findIndex((r) => key(r.mix) === key(pot.join("")));
  $("cauldron").classList.add("bubbling");
  setTimeout(() => {
    $("cauldron").classList.remove("bubbling");
    if (i >= 0 && !brewed.has(i)) {
      brewed.add(i); renderBook();
      window.Magic && (Magic.sfx("chime"), Magic.toast(`${RECIPES[i].icon} You brewed ${RECIPES[i].name}! (${brewed.size} of 3)`));
      if (brewed.size === RECIPES.length) win();
    } else if (i >= 0) {
      window.Magic && Magic.toast(`You already brewed ${RECIPES[i].name}. Try another recipe.`);
    } else {
      window.Magic && Magic.toast("💥 It exploded! Read the recipe book again.");
      document.body.classList.add("shake"); setTimeout(() => document.body.classList.remove("shake"), 450);
    }
    empty();
  }, 1100);
};

function win() {
  $("victory").hidden = false;
  $("victory").scrollIntoView({ behavior: "smooth", block: "center" });
  if (window.Magic) { Magic.celebrate(50); Magic.say("All three potions are brewed!"); }
  // ★ this is what grants the relic in the castle quest
  window.StoryFrame && StoryFrame.complete();
}

renderBook();
