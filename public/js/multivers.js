// Le multivers : on photographie un vrai projet de l'équipe, on en fait une copie, et on y glisse des anomalies.
// Fonctionne avec n'importe quel projet déposé (les projets hébergés ailleurs ne peuvent pas être copiés).
const $ = (id) => document.getElementById(id);
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasard = (t) => t[Math.floor(Math.random() * t.length)];
const melange = (t) => t.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const petit = innerWidth <= 760, W = petit ? 400 : 900, H = petit ? 430 : 640;

// ---------- la chute : on traverse les années ----------
const toile = $("chute"), g = toile.getContext("2d");
let tombe = false;
async function tomber(duree) {
  toile.classList.remove("fini");
  if (calme) return;
  tombe = true; toile.width = innerWidth; toile.height = innerHeight;
  await Promise.race([document.fonts.load('40px "Climate Crisis"'), attendre(800)]);
  const ans = Array.from({ length: 46 }, (_, i) => ({ t: String(2006 + ((i * 7) % 41)), a: i * 2.4, z: i / 46 })), t0 = performance.now();
  (function image(t) {
    if (!tombe) return;
    const u = (t - t0) / 1000, cx = toile.width / 2, cy = toile.height / 2;
    g.fillStyle = "#0b0f24"; g.fillRect(0, 0, toile.width, toile.height); g.textAlign = "center"; g.textBaseline = "middle";
    for (const n of ans.map((n) => ({ ...n, p: (n.z + u * 0.55) % 1 })).sort((a, b) => a.p - b.p)) {
      const e = n.p ** 3 * 6, r = 90 * e + 20, an = n.a + u * 0.5;
      g.save(); g.translate(cx + Math.cos(an) * r * 1.5, cy + Math.sin(an) * r); g.rotate(an + 1.57); g.scale(e, e);
      g.globalAlpha = Math.min(1, n.p * 2) * (n.p > 0.9 ? (1 - n.p) * 10 : 1); g.fillStyle = +n.t < 2020 ? "#ffbe78" : +n.t > 2032 ? "#8ff5d2" : "#fff"; g.font = '40px "Climate Crisis", sans-serif'; g.fillText(n.t, 0, 0); g.restore();
    }
    requestAnimationFrame(image);
  })(t0);
  await attendre(duree);
}
const atterrir = () => { toile.classList.add("fini"); setTimeout(() => (tombe = false), 600); };

// ---------- photographier une page, sans ses scripts ----------
async function photographier(href) {
  const f = document.createElement("iframe");
  f.sandbox = "allow-scripts allow-same-origin"; f.tabIndex = -1;
  f.style.cssText = `position:fixed;left:-9999px;top:0;width:${W}px;height:${H}px;border:0`;
  f.src = href; document.body.append(f);
  try {
    await Promise.race([new Promise((r) => (f.onload = r)), attendre(9000)]);
    await attendre(1100); // laisse le projet s'afficher
    const doc = f.contentDocument, copie = doc.documentElement.cloneNode(true), toiles = doc.querySelectorAll("canvas");
    copie.querySelectorAll("canvas").forEach((c, i) => { const o = toiles[i], im = doc.createElement("img"); try { im.src = o.toDataURL(); } catch {} im.className = c.className; im.id = c.id; im.style.cssText = `${c.style.cssText};width:${o.clientWidth}px;height:${o.clientHeight}px`; c.replaceWith(im); });
    copie.querySelectorAll("script, noscript, base, [data-retour], meta[http-equiv]").forEach((e) => e.remove());
    const base = doc.createElement("base"); base.href = doc.baseURI; copie.querySelector("head").prepend(base);
    const st = doc.createElement("style"); st.textContent = "html,body{overflow:hidden!important}*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;animation-fill-mode:both!important;transition:none!important;caret-color:transparent!important}";
    copie.querySelector("head").append(st);
    return "<!doctype html>" + copie.outerHTML;
  } finally { f.remove(); }
}
async function afficher(vitre, html) {
  const f = vitre.querySelector("iframe");
  f.style.width = W + "px"; f.style.height = H + "px";
  const charge = new Promise((r) => (f.onload = r)); f.srcdoc = html; await Promise.race([charge, attendre(8000)]);
  return f.contentDocument;
}
let ech = 1;
function ajuster() { for (const v of [$("vrai"), $("double")]) { ech = v.clientWidth / W; v.style.height = H * ech + "px"; v.querySelector("iframe").style.transform = `scale(${ech})`; } }
addEventListener("resize", ajuster);

// ---------- les anomalies possibles ----------
const texteSeul = (e) => e.childNodes.length && [...e.childNodes].every((n) => n.nodeType === 3) && e.textContent.trim().length > 2;
function alterer(e) {
  const t = e.textContent.trim(), bloc = getComputedStyle(e).display !== "inline", f = [];
  if (texteSeul(e)) {
    const mot = t.split(/\s+/).filter((m) => m.length > 3).sort((a, b) => b.length - a.length)[0];
    if (mot && mot !== [...mot].reverse().join("")) f.push(() => { e.textContent = e.textContent.replace(mot, [...mot].reverse().join("")); return `« ${mot} » s'écrit à l'envers.`; });
    if (/\d/.test(t)) f.push(() => { e.textContent = e.textContent.replace(/\d(?!.*\d)/, (c) => (+c + 3) % 10); return "Un chiffre a changé."; });
    if (bloc) f.push(() => { e.style.transform = "scaleX(-1)"; return "Un texte est passé de l'autre côté du miroir."; });
  } else f.push(() => { e.style.transform = "scaleY(-1)"; return "Une image a la tête en bas."; });
  f.push(() => { e.style.visibility = "hidden"; return "Quelque chose a disparu."; });
  return hasard(f.length > 2 ? f.slice(0, -1) : f)();
}
function glisser(doc, combien) {
  const pris = [];
  for (const e of melange([...doc.body.querySelectorAll("*")])) {
    if (pris.length === combien) break;
    if (!texteSeul(e) && !/^(img|svg)$/i.test(e.tagName)) continue;
    const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (r.width < 22 || r.height < 10 || r.width * r.height > W * H * 0.3 || r.top < 0 || r.left < 0 || r.right > W || r.bottom > H) continue;
    const dessus = doc.elementFromPoint(x, y); if (!dessus || !(dessus === e || e.contains(dessus) || dessus.contains(e))) continue;
    if (pris.some((p) => Math.abs(p.x - x) < (p.w + r.width) / 2 + 12 && Math.abs(p.y - y) < (p.h + r.height) / 2 + 12)) continue;
    const quoi = alterer(e), z = doc.createRange(); // la zone à cliquer épouse le texte, pas toute sa ligne
    z.selectNodeContents(e); const b = texteSeul(e) ? z.getBoundingClientRect() : r;
    pris.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, quoi });
  }
  return pris;
}

// ---------- une partie ----------
const { lieux } = await fetch("/api/monde").then((r) => r.json());
const projets = melange(lieux.filter((l) => l.projet?.href.startsWith("/c/")).map((l) => ({ nom: l.projet.title, href: l.projet.href })));
const secours = [{ nom: "Les archives", href: "/collection" }, { nom: "Le guichet", href: "/depot" }, { nom: "Les archives, encore", href: "/collection" }];
const file = [...projets, ...secours], TOTAL = 3;
let manche = 0, cibles = [], trouvees = 0, erreurs = 0;
const dire = (t) => ($("etat").textContent = t);

async function univers() {
  if (manche === TOTAL || !file.length) return finir();
  const chute = tomber(manche ? 1500 : 2600), p = file.shift();
  try {
    const html = await photographier(p.href);
    ajuster(); await afficher($("vrai"), html);
    cibles = glisser(await afficher($("double"), html), manche + 1);
  } catch (e) { console.warn(p.href, e); cibles = []; }
  if (!cibles.length) return univers(); // page vide ou impossible à copier : univers suivant
  manche++; $("calque").querySelectorAll(".marque-ok, .indice").forEach((m) => m.remove());
  $("titre").textContent = `Univers ${manche} sur ${TOTAL} : ${p.nom}`;
  dire(cibles.length > 1 ? `${cibles.length} anomalies à trouver.` : "Une anomalie à trouver.");
  await chute; atterrir();
}
function poser(classe, x, y, d) { const m = document.createElement("span"); m.className = classe; m.style.cssText = `left:${x * ech}px;top:${y * ech}px;width:${d * ech}px;height:${d * ech}px`; $("calque").append(m); return m; }
function verifier(x, y) {
  const c = cibles.find((c) => !c.vu && Math.abs(c.x - x) < c.w / 2 + 14 && Math.abs(c.y - y) < c.h / 2 + 14);
  if (!c) {
    erreurs++; dire("Non, c'est pareil des deux côtés.");
    const d = $("double"); d.classList.remove("secoue"); void d.offsetWidth; d.classList.add("secoue"); return;
  }
  c.vu = true; trouvees++; poser("marque-ok", c.x, c.y, Math.min(170, Math.max(52, c.w + 20)));
  const reste = cibles.filter((c) => !c.vu).length;
  dire(reste ? `Trouvé ! ${c.quoi} Encore ${reste}.` : `Trouvé ! ${c.quoi} L'univers se referme…`);
  if (!reste) setTimeout(univers, 2200);
}
const calque = $("calque"), viseur = { x: W / 2, y: H / 2 };
const viser = () => { $("viseur").style.left = viseur.x * ech + "px"; $("viseur").style.top = viseur.y * ech + "px"; };
calque.onfocus = viser;
calque.onclick = (e) => { const r = calque.getBoundingClientRect(); verifier((e.clientX - r.left) / ech, (e.clientY - r.top) / ech); };
calque.onkeydown = (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { e.preventDefault(); viseur.x = Math.max(0, Math.min(W, viseur.x + d[0] * 22)); viseur.y = Math.max(0, Math.min(H, viseur.y + d[1] * 22)); viser(); }
  if (e.key === "Enter") verifier(viseur.x, viseur.y);
};
$("aide").onclick = () => { const c = cibles.find((c) => !c.vu); if (!c) return; const m = poser("indice", c.x + (Math.random() - 0.5) * 120, c.y + (Math.random() - 0.5) * 80, 260); setTimeout(() => m.remove(), 4200); dire("C'est quelque part par là."); };
$("passer").onclick = () => univers();
function finir() {
  try { localStorage.setItem("multivers", "true"); } catch {}
  atterrir(); $("jeu").hidden = true; $("fin").hidden = false; scrollTo(0, 0);
  $("bilan").textContent = `${trouvees} ${trouvees > 1 ? "anomalies trouvées" : "anomalie trouvée"}, ${erreurs} ${erreurs > 1 ? "fausses pistes" : "fausse piste"}.`;
  $("fin").querySelector("a").focus();
}
window.Multivers = { cibles: () => cibles, ech: () => ech }; // pour les tests
univers();
