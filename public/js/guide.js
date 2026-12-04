// Le guide de la première visite : un plan numéroté et un lien direct vers chaque projet.
const $ = (id) => document.getElementById(id);
export function guide({ choses, peint, aller, L, H, moi, memo }) {
  const el = (n, p = {}, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const DITS = {
    musee: ["To IA or not to BE", "Un musée en 3D à travers 40 ans. Un hibou détective garde les portes : prouvez que vous n'êtes pas une IA.", "/c/musee/"],
    nuage: ["Musée 2046", "Une enquête : huit archives d'un musée ont été modifiées. Trouvez-les.", "/c/bug-dans-la-matrice/"],
    arcade: ["", "Un casse-briques à travers 40 ans d'inventions. Quatre thèmes à débloquer."],
    theatre: ["", "La vie d'un compte au travail, de l'arrivée au départ. Jouez les quatre rôles."],
    cinema: ["", "Trente secondes d'animation 3D, de la médina à 2046."],
    observatoire: ["", "Le cockpit d'un explorateur du désert : santé, eau, météo, GPS et carte de survie."],
  };
  // d'abord les projets ouverts, dans l'ordre conseillé ; puis les anomalies cachées dans le monde
  const ordre = ["cinema", "musee", "observatoire", "theatre", "arcade", "nuage"], rang = (c) => (ordre.indexOf(c.id) + 1 || 9);
  const ouverts = choses.filter((c) => (c.genre === "lieu" && c.projet) || c.id === "musee" || c.id === "nuage").sort((a, b) => rang(a) - rang(b));
  const fermes = choses.filter((c) => c.genre === "lieu" && !c.projet);
  const bureau = choses.find((c) => c.genre === "bureau");
  const marcher = (c) => { $("guide").close(); aller(c.x, c.y + 26); };
  const pin = (c, n) => { const b = el("button", { type: "button", className: "epingle", textContent: n, title: c.nom }); b.style.left = (c.x / L) * 100 + "%"; b.style.top = (c.y / H) * 100 + "%"; b.setAttribute("aria-label", `${n}, ${c.nom}`); b.onclick = () => { const li = $("g-liste").children[n - 1]; li.scrollIntoView({ block: "center", behavior: "smooth" }); document.querySelectorAll("#g-liste .vise").forEach((e) => e.classList.remove("vise")); li.classList.add("vise"); li.querySelector("a, button").focus({ preventScroll: true }); }; return b; };
  function ouvrir() {
    const c = $("g-plan"), g = c.getContext("2d"); c.width = 900; c.height = Math.round((900 * H) / L); g.drawImage(peint(), 0, 0, c.width, c.height);
    const x = (moi.x / L) * c.width, y = (moi.y / H) * c.height; g.fillStyle = moi.coul; g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.stroke();
    g.font = "600 24px Lexend, sans-serif"; g.textAlign = "center"; g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = "#0a1a24"; g.fillStyle = "#fff"; g.strokeText("Vous", x, y + 38); g.fillText("Vous", x, y + 38);
    const tous = [...ouverts, bureau];
    $("g-epingles").replaceChildren(...tous.map((c, i) => pin(c, i + 1)));
    $("g-liste").replaceChildren(...tous.map((c, i) => {
      const d = DITS[c.id] || ["", ""], titre = c.projet?.title || d[0] || c.nom, lien = c.projet?.href || d[2], b = el("button", { type: "button", textContent: "Y aller à pied" });
      b.onclick = () => marcher(c); b.setAttribute("aria-label", "Y aller à pied : " + c.nom);
      const a = lien && el("a", { className: "fort", href: lien, textContent: "Ouvrir" }); a && a.setAttribute("aria-label", "Ouvrir " + titre);
      return el("li", {}, el("span", { className: "num", textContent: i + 1 }), el("div", {}, el("strong", { textContent: titre }), el("small", { textContent: c.nom }),
        el("p", { textContent: c === bureau ? "Sept détails de ce monde sont faux. Approchez-vous, puis « Signaler une anomalie »." : d[1] || c.projet?.description || "" }), el("span", { className: "boutons" }, ...(a ? [a, b] : [b]))));
    }));
    $("g-fermes").textContent = fermes.length ? "Encore en chantier : " + fermes.map((c) => c.nom).join(", ") + "." : "";
    $("guide").showModal(); $("guide").scrollTop = 0;
  }
  $("ouvrir-guide").onclick = ouvrir;
  $("guide").addEventListener("close", () => memo.ecrire("guide", true));
  return ouvrir;
}
