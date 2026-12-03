const INGREDIENTS = { "🍄": "#8b5cf6", "🌿": "#22c55e", "🐸": "#84cc16", "🌙": "#93c5fd", "🔥": "#f97316", "💧": "#38bdf8" };
const RECIPES = {
  "🌙🌿💧": "Draught of Peaceful Sleep",
  "🍄🐸🔥": "Boil-Cure Potion",
  "🌿🔥💧": "Liquid Luck (almost)",
};
let pot = [];
const $ = (id) => document.getElementById(id);

Object.entries(INGREDIENTS).forEach(([emoji, color]) => {
  const b = document.createElement("button");
  b.className = "btn btn-ghost";
  b.textContent = emoji;
  b.style.fontSize = "1.8rem";
  b.setAttribute("aria-label", "Add ingredient " + emoji);
  b.onclick = () => {
    if (pot.length >= 3) return Magic.toast("The cauldron is full!");
    pot.push(emoji);
    $("cauldron").style.setProperty("--brew", color + "88");
    $("mix").textContent = "In the cauldron: " + pot.join(" ");
  };
  $("ingredients").appendChild(b);
});

$("brew").onclick = () => {
  if (pot.length < 3) return Magic.toast("You need three ingredients.");
  const key = [...pot].sort().join("");
  const found = Object.entries(RECIPES).find(([r]) => [...r].sort().join("") === key);
  $("cauldron").classList.add("bubbling");
  setTimeout(() => {
    $("cauldron").classList.remove("bubbling");
    if (found) Magic.letter("Success!", `<p style="text-align:center">You brewed <strong>${found[1]}</strong>.</p>`, "⚗");
    else { Magic.toast("💥 It exploded. Try another mix."); document.body.classList.add("shake"); setTimeout(() => document.body.classList.remove("shake"), 450); }
    pot = [];
    $("mix").textContent = "Cauldron is empty.";
  }, 1200);
};
$("empty").onclick = () => { pot = []; $("mix").textContent = "Cauldron is empty."; };
