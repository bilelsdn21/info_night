// Les sculptures du musée et les cinq générations du robot, en formes simples.
// Chaque sculpture est une fonction (p, c) : p pose une pièce, c est la couleur de la salle.
import * as T from "../vendor/three.module.min.js";

const ENCRE = "#14231f", BLANC = "#fbfcfa", GRIS = "#a9b3af", VERRE = "#bfe0ea";
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const sph = (r) => new T.SphereGeometry(r, 24, 16);
const cyl = (a, b, h, s = 24) => new T.CylinderGeometry(a, b, h, s);
const tor = (r, t, arc = Math.PI * 2) => new T.TorusGeometry(r, t, 12, 40, arc);
const cone = (r, h, s = 24) => new T.ConeGeometry(r, h, s);
const PI = Math.PI;

const FORMES = {
  boson(p, c) { p(sph(0.45), c, [0, 1.3, 0]); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; p(cyl(0.04, 0.04, 1.1), i % 3 ? GRIS : ENCRE, [Math.cos(a) * 0.9, 1.3 + Math.sin(a) * 0.9, 0], [0, 0, a + PI / 2]); } },
  philae(p, c) { p(new T.DodecahedronGeometry(0.95), GRIS, [0, 0.4, 0]); p(box(0.8, 0.6, 0.8), c, [0, 1.75, 0], [0, 0.4, 0.2]); for (let i = 0; i < 3; i++) { const a = i * 2.1; p(cyl(0.04, 0.04, 1), ENCRE, [Math.cos(a) * 0.5, 1.3, Math.sin(a) * 0.5], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); } },
  trounoir(p) { p(sph(0.55), "#070b0a", [0, 1.4, 0]); p(tor(0.95, 0.2), "#f07a2b", [0, 1.4, 0], [0.5, 0.2, 0]); p(tor(1.25, 0.05), "#f2b705", [0, 1.4, 0], [0.5, 0.2, 0]); },
  helico(p, c) { p(box(0.5, 0.5, 0.5), GRIS, [0, 1, 0]); p(cyl(0.04, 0.04, 1.1), ENCRE, [0, 1.6, 0]); p(box(2.4, 0.05, 0.2), c, [0, 1.8, 0], [0, 0.3, 0]); p(box(2.4, 0.05, 0.2), c, [0, 2.05, 0], [0, 1.6, 0]); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) p(cyl(0.03, 0.03, 1.1), ENCRE, [x * 0.45, 0.5, z * 0.45], [z * -0.4, 0, x * 0.4]); },
  antenne(p, c) { p(cyl(0.08, 0.25, 1.2), GRIS, [0, 0.6, 0]); p(new T.SphereGeometry(1.1, 28, 12, 0, PI * 2, 0, 1), c, [0, 2.2, 0.5], [PI + 0.5, 0, 0], T.DoubleSide); p(cyl(0.03, 0.03, 0.9), ENCRE, [0, 1.75, 0.35], [0.5, 0, 0]); },
  cellule(p, c) { p(sph(0.75), VERRE, [-0.4, 1.1, 0]); p(sph(0.75), VERRE, [0.45, 1.25, 0]); p(sph(0.3), c, [-0.5, 1.2, 0.6]); p(sph(0.3), c, [0.5, 1.35, 0.6]); },
  cellules(p, c) { p(sph(0.62), c, [0, 0.62, 0]); p(sph(0.46), GRIS, [0.15, 1.55, 0]); p(sph(0.32), c, [-0.05, 2.22, 0]); p(sph(0.2), ENCRE, [0.05, 2.68, 0]); },
  adn(p, c) { for (let i = 0; i < 11; i++) { const a = i * 0.55, y = 0.25 + i * 0.24; p(sph(0.15), c, [Math.cos(a) * 0.6, y, Math.sin(a) * 0.6]); p(sph(0.15), ENCRE, [-Math.cos(a) * 0.6, y, -Math.sin(a) * 0.6]); p(cyl(0.03, 0.03, 1.15), GRIS, [0, y, 0], [0, -a, PI / 2]); } },
  flacon(p, c) { p(cyl(0.6, 0.6, 1.4), VERRE, [0, 0.7, 0]); p(cyl(0.3, 0.5, 0.3), VERRE, [0, 1.55, 0]); p(cyl(0.36, 0.36, 0.4), ENCRE, [0, 1.85, 0]); p(cyl(0.62, 0.62, 0.6), c, [0, 0.65, 0]); },
  sifflet(p, c) { p(cyl(0.65, 0.65, 0.6), c, [0.3, 1, 0], [PI / 2, 0, 0]); p(box(1.3, 0.42, 0.6), c, [-0.6, 1.4, 0]); p(tor(0.25, 0.06), ENCRE, [1.1, 1.3, 0]); p(sph(0.2), ENCRE, [0.3, 1, 0.3]); },
  coeur(p, c) { p(sph(0.55), c, [-0.42, 1.6, 0]); p(sph(0.55), c, [0.42, 1.6, 0]); p(cone(0.9, 1.4), c, [0, 0.8, 0], [PI, 0, 0]); p(cyl(0.13, 0.13, 0.7), ENCRE, [0.2, 2.2, 0], [0, 0, -0.3]); },
  livres(p, c) { [c, ENCRE, BLANC, c, GRIS, ENCRE, c].forEach((k, i) => p(box(1.5, 0.28, 1.05), k, [Math.sin(i * 2) * 0.12, 0.16 + i * 0.3, 0], [0, Math.sin(i * 3) * 0.35, 0])); },
  ecran(p, c) { p(box(1.6, 1.25, 1), "#d9d3bf", [0, 1.15, 0]); p(box(1.25, 0.9, 0.06), ENCRE, [0, 1.2, 0.51]); for (let i = 0; i < 3; i++) p(box(0.75 - i * 0.2, 0.08, 0.04), c, [-0.15 - i * 0.1, 1.45 - i * 0.22, 0.56]); p(box(0.9, 0.25, 0.8), "#c5bfaa", [0, 0.28, 0]); p(box(1.5, 0.1, 0.5), "#d9d3bf", [0, 0.08, 0.85]); },
  carte(p, c) { p(box(2, 0.08, 1.5), BLANC, [0, 0.9, 0], [0.6, 0, 0]); for (let i = -1; i < 2; i++) { p(box(0.07, 0.1, 1.5), GRIS, [i * 0.55, 0.93, 0], [0.6, 0, 0]); p(box(2, 0.1, 0.07), GRIS, [0, 0.93 - i * 0.25, i * 0.37], [0.6, 0, 0]); } p(cone(0.22, 0.6), "#e0483e", [0.2, 1.35, 0], [PI, 0, 0]); p(sph(0.26), c, [0.2, 1.75, 0]); },
  proteine(p, c) { p(new T.TorusKnotGeometry(0.65, 0.17, 110, 10, 2, 5), c, [0, 1.25, 0]); },
  doute(p, c) { p(tor(0.55, 0.17, PI * 1.35), c, [0, 2, 0], [0, 0, -PI / 2 + 0.1]); p(cyl(0.17, 0.17, 0.5), c, [0, 1.2, 0]); p(sph(0.24), ENCRE, [0, 0.45, 0]); },
  bulles(p, c) { [[-0.5, 1.9, c], [0.55, 1.3, ENCRE], [-0.35, 0.65, BLANC]].forEach(([x, y, k], i) => { p(box(1.2, 0.62, 0.3), k, [x, y, 0]); p(cone(0.18, 0.4, 4), k, [x + (i % 2 ? 0.35 : -0.35), y - 0.42, 0], [PI, 0, 0]); }); },
  globe(p, c) { p(sph(0.9), "#2f8fb5", [0, 1.3, 0]); p(sph(0.5), c, [-0.35, 1.6, 0.42]); p(sph(0.42), c, [0.45, 0.95, 0.42]); p(tor(1.12, 0.05), ENCRE, [0, 1.3, 0], [0, 0.5, 0.4]); },
  bouteille(p, c) { p(cyl(0.5, 0.5, 1.2), VERRE, [0, 0.6, 0]); p(cone(0.5, 0.5), VERRE, [0, 1.45, 0]); p(cyl(0.18, 0.18, 0.4), ENCRE, [0, 1.75, 0]); [[0.5, 1], [0.6, 0.6], [0.3, 0.3], [0.55, 1.25]].forEach(([x, y], i) => p(sph(0.16 + i * 0.03), c, [x, y, 0.28])); },
  ozone(p, c) { p(sph(0.65), c, [0, 1.2, 0]); p(new T.SphereGeometry(1.1, 28, 20, 0, 4.7), VERRE, [0, 1.2, 0], [0.2, 0.6, 0], T.DoubleSide); },
  ville(p, c) { p(cyl(1.3, 1.3, 0.16), c, [0, 0.08, 0]); [[-0.5, -0.3, 1.5], [0.1, -0.5, 2.1], [0.6, 0, 1.2]].forEach(([x, z, h]) => { p(box(0.45, h, 0.45), BLANC, [x, h / 2, z]); p(box(0.48, 0.14, 0.48), c, [x, h, z]); }); [[-0.6, 0.6], [0, 0.5], [0.5, 0.75]].forEach(([x, z]) => { p(cyl(0.04, 0.04, 0.4), ENCRE, [x, 0.3, z]); p(sph(0.24), c, [x, 0.65, z]); }); },
  eau(p, c) { p(new T.CylinderGeometry(0.75, 0.55, 1.9, 28, 1, true), VERRE, [0, 1, 0], [0, 0, 0], T.DoubleSide); p(cyl(0.69, 0.54, 1.25), "#2f8fb5", [0, 0.66, 0]); p(cone(0.12, 1.4), c, [-0.95, 0.7, 0.3]); p(cone(0.1, 1), c, [-1.1, 0.5, -0.1]); },
  grotte(p, c) { p(tor(1.15, 0.35, PI), GRIS, [0, 0.1, -0.2]); for (let i = 0; i < 13; i++) { const x = (i % 7 - 3) * 0.24 + (i > 6 ? 0.12 : 0), z = i > 6 ? -0.1 : 0.25; p(cyl(0.07, 0.09, 0.4), i === 12 ? ENCRE : c, [x, 0.2, z]); p(sph(0.09), "#c98e62", [x, 0.48, z]); } },
  main(p, c) { p(box(0.9, 0.9, 0.3), c, [0, 1, 0]); for (let i = 0; i < 4; i++) p(new T.CapsuleGeometry(0.11, 0.7, 4, 10), c, [-0.33 + i * 0.22, 1.8 + (i === 1 || i === 2 ? 0.12 : 0), 0]); p(new T.CapsuleGeometry(0.12, 0.5, 4, 10), c, [0.65, 1.15, 0], [0, 0, -0.7]); p(cyl(0.3, 0.3, 0.6), ENCRE, [0, 0.3, 0]); },
  fauteuil(p, c) { p(tor(0.72, 0.08), ENCRE, [0, 0.8, 0.45]); p(tor(0.72, 0.08), ENCRE, [0, 0.8, -0.45]); p(tor(0.4, 0.07), c, [0, 0.8, 0.5]); p(tor(0.4, 0.07), c, [0, 0.8, -0.5]); p(box(0.95, 0.12, 0.75), c, [0.15, 1, 0]); p(box(0.12, 1, 0.75), c, [-0.35, 1.5, 0], [0, 0, 0.12]); p(tor(0.18, 0.06), ENCRE, [0.85, 0.24, 0]); p(cyl(0.04, 0.04, 0.8), GRIS, [0.75, 0.6, 0], [0, 0, 0.3]); },
  outils(p, c) { p(cyl(0.1, 0.1, 1.9), "#8d6a45", [-0.45, 1.05, 0], [0, 0, 0.35]); p(box(0.9, 0.35, 0.35), ENCRE, [-0.8, 1.95, 0], [0, 0, 0.35]); p(box(0.22, 1.5, 0.16), c, [0.45, 0.95, 0], [0, 0, -0.35]); p(tor(0.3, 0.12, 4.6), c, [0.8, 1.85, 0], [0, 0, 2]); },
  banc(p, c) { for (let i = 0; i < 3; i++) p(box(2.4, 0.1, 0.22), c, [0, 0.8, -0.25 + i * 0.27]); for (let i = 0; i < 2; i++) p(box(2.4, 0.2, 0.08), c, [0, 1.15 + i * 0.3, -0.42]); p(box(0.12, 0.8, 0.7), ENCRE, [-0.95, 0.4, 0]); p(box(0.12, 0.8, 0.7), ENCRE, [0.95, 0.4, 0]); },
  toile(p, c) { p(box(2.2, 1.7, 0.12), ENCRE, [0, 1.3, 0]); p(box(1.95, 1.45, 0.06), c, [0, 1.3, 0.06]); p(box(0.1, 0.5, 0.1), ENCRE, [0, 0.25, 0]); },
};

export function sculpture(nom, couleur) {
  const g = new T.Group(), mats = new Map();
  const p = (geo, coul, pos = [0, 0, 0], rot = [0, 0, 0], side = T.FrontSide) => {
    const cle = coul + side;
    if (!mats.has(cle)) {
      const m = new T.MeshStandardMaterial({ color: coul, roughness: coul === VERRE ? 0.15 : 0.6, side });
      m.userData.opacite = coul === VERRE ? 0.45 : 1;
      m.transparent = m.userData.opacite < 1; m.opacity = m.userData.opacite;
      mats.set(cle, m);
    }
    const mesh = new T.Mesh(geo, mats.get(cle));
    mesh.position.set(...pos); mesh.rotation.set(...rot); mesh.castShadow = coul !== VERRE;
    g.add(mesh);
  };
  FORMES[nom](p, couleur);
  g.userData.materiaux = [...mats.values()];
  return g;
}

// Le robot évolue avec l'année où l'on se trouve.
export function robots() {
  const faire = (f) => {
    const g = new T.Group();
    f((geo, coul, pos = [0, 0, 0], rot = [0, 0, 0]) => {
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: coul, roughness: 0.45, emissive: coul === "#8ff5d2" ? "#3fd6a8" : "#000" }));
      m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true; g.add(m); return m;
    });
    g.visible = false;
    return g;
  };
  return [
    [2006, faire((p) => { p(box(1, 1, 0.8), "#d9d3bf", [0, 0.95, 0]); p(box(0.85, 0.65, 0.7), "#d9d3bf", [0, 1.85, 0]); p(box(0.65, 0.42, 0.05), "#8ff5d2", [0, 1.87, 0.36]); p(cyl(0.02, 0.02, 0.5), ENCRE, [0.25, 2.4, 0]); p(sph(0.07), "#e0483e", [0.25, 2.68, 0]); for (const x of [-0.55, 0.55]) p(cyl(0.32, 0.32, 0.18), ENCRE, [x, 0.32, 0], [0, 0, PI / 2]); })],
    [2016, faire((p) => { p(new T.CapsuleGeometry(0.48, 0.6, 6, 18), BLANC, [0, 1.05, 0]); p(sph(0.46), BLANC, [0, 2, 0]); p(box(0.6, 0.36, 0.2), ENCRE, [0, 2, 0.34]); p(sph(0.06), "#8ff5d2", [-0.13, 2.02, 0.45]); p(sph(0.06), "#8ff5d2", [0.13, 2.02, 0.45]); p(sph(0.3), ENCRE, [0, 0.3, 0]); })],
    [2026, faire((p) => { p(cyl(0.45, 0.28, 0.9), "#f07a2b", [0, 1.25, 0]); p(new T.CapsuleGeometry(0.36, 0.25, 6, 18), BLANC, [0, 2.1, 0], [0, 0, PI / 2]); p(box(0.7, 0.14, 0.1), "#8ff5d2", [0, 2.12, 0.33]); for (const x of [-0.2, 0.2]) p(new T.CapsuleGeometry(0.11, 0.5, 4, 10), ENCRE, [x, 0.42, 0]); for (const x of [-0.6, 0.6]) p(new T.CapsuleGeometry(0.1, 0.5, 4, 10), BLANC, [x, 1.25, 0], [0, 0, x * 0.4]); })],
    [2036, faire((p) => { p(sph(0.6), BLANC, [0, 1.5, 0]).scale.set(1, 1.25, 1); p(tor(0.85, 0.06), "#1f9d61", [0, 1.35, 0], [PI / 2, 0, 0]); p(sph(0.14), "#8ff5d2", [-0.18, 1.75, 0.5]); p(sph(0.14), "#8ff5d2", [0.18, 1.75, 0.5]); p(sph(0.16), "#1f9d61", [0, 2.4, 0]).scale.set(0.5, 1.6, 0.5); })],
    [2046, faire((p) => { p(sph(0.38), "#8ff5d2", [0, 1.6, 0]); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; p(sph(0.34), BLANC, [Math.cos(a) * 0.6, 1.6, Math.sin(a) * 0.6], [0, -a, 0.5]).scale.set(0.3, 1.5, 0.8); } })],
  ];
}
