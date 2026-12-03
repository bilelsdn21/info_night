// Se promener à plusieurs. Chacun envoie sa position, le serveur la répète aux autres. Rien n'est enregistré.
export const PHRASES = ["Salut !", "Par ici !", "J'ai trouvé un truc bizarre.", "Attendez-moi !", "Bravo !"];
export const autres = new Map(); // id → { nom, coul, x, y, face, bouge, vx, vy (cible), dit, ditA }
let ws = null, essai = 0, profil = null, position = () => null, dernier = "", change = () => {};

export function rejoindre(p, ouJeSuis, quandChange) { profil = p; position = ouJeSuis; change = quandChange; connecter(); }
export function renommer(p) { profil = p; envoyer({ n: p.nom, c: p.coul, a: p.an }); }
let envoye = 0;
const envoyer = (m) => { if (ws?.readyState === 1) { ws.send(JSON.stringify(m)); envoye = Date.now(); } };
addEventListener("pagehide", () => envoyer({ q: 1 })); // disparaître tout de suite en partant
export const parler = (i) => envoyer({ d: i });

function connecter() {
  ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ensemble`);
  ws.onopen = () => { essai = 0; dernier = ""; envoyer({ n: profil.nom, c: profil.coul, a: profil.an }); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.tous) { autres.clear(); m.tous.forEach(ajouter); }
    if (m.plus) ajouter(m.plus);
    if (m.moins) autres.delete(m.moins);
    if (m.dit) { const a = autres.get(m.dit[0]); if (a) { a.dit = PHRASES[m.dit[1]]; a.ditA = performance.now(); } }
    if (m.pos) for (const [id, x, y, face, bouge] of m.pos) { const a = autres.get(id); if (a) Object.assign(a, { vx: x, vy: y, face, bouge: !!bouge }); }
    if (m.tous || m.plus || m.moins) change();
  };
  ws.onclose = () => { autres.clear(); change(); setTimeout(connecter, Math.min(15000, 1000 * 2 ** essai++)); };
}
function ajouter(a) { const v = autres.get(a.id); autres.set(a.id, { x: a.x, y: a.y, face: 1, pas: 0, ...v, vx: a.x, vy: a.y, id: a.id, nom: a.n, coul: a.c, an: a.a }); }

setInterval(() => { // huit fois par seconde, seulement si l'on a bougé
  if (Date.now() - envoye > 2500) envoyer({ v: 1 }); // « je suis toujours là »
  const p = position(); if (!p) return;
  const m = [Math.round(p.x), Math.round(p.y), p.face, p.bouge ? 1 : 0], cle = m.join();
  if (cle !== dernier && ws?.readyState === 1) { dernier = cle; envoyer({ p: m }); }
}, 125);

export function glisser(dt) { // adoucit le mouvement entre deux nouvelles
  for (const a of autres.values()) {
    const dx = a.vx - a.x, dy = a.vy - a.y, d = Math.hypot(dx, dy), k = d > 500 ? 1 : Math.min(1, dt * 9);
    a.x += dx * k; a.y += dy * k; a.marche = a.bouge || d > 6; if (a.marche) a.pas += dt * 12;
  }
}
