/* Plan en deux dimensions : dessin, doigts, accrochage. */
import { boite, bougerNoeuds, chevauche, clamp, coinsObjet, dansPoly, dirMur, dist, groupeAligne, infoOuv, lon, nomPiece, projSeg, r1, TYPES_PIECE, uid, dimsPiece } from "./modele.js";
import { dessinerSymbole } from "./meubles.js";
import { couleurDe } from "./matieres.js";
import { collerMur, creerMeuble, poserOuv, solDe } from "./outils.js";
import { REG } from "./stock.js";
import { dessusModele, estPerso } from "./modeles3d.js";
export const THEMES_PLAN = {
  atelier: { fond: "#f6f3ec", grille: "#e6e0d2", grille2: "#d6cdb9", mur: "#26313d", cloison: "#4d5a67", trait: "#26313d", cote: "#8a5a34", nom: "#1d2731", sel: "#c2571a", aide: "#1f7a8c", ombre: "#9aa3ab", voisin: "#ddd6c8", terrain: "#dfe6cf" },
  nuit: { fond: "#131a22", grille: "#1d2732", grille2: "#293645", mur: "#e8dcc3", cloison: "#b9ad95", trait: "#e8dcc3", cote: "#e0a368", nom: "#f4eee0", sel: "#ff9a4d", aide: "#5ec5d6", ombre: "#56626f", voisin: "#222d38", terrain: "#1a2a22", sombre: 1 },
  bleu: { fond: "#123a63", grille: "#1a4876", grille2: "#24588a", mur: "#ffffff", cloison: "#d7e6f5", trait: "#ffffff", cote: "#ffd27d", nom: "#ffffff", sel: "#ffb347", aide: "#8be0ff", ombre: "#6d93b8", voisin: "#1b4a78", terrain: "#164a63", sombre: 1 },
};
export const metre = (v, d = 2) => (v / 100).toFixed(d).replace(".", ",");
export const m2 = (v) => v.toFixed(v >= 10 ? 1 : 2).replace(".", ",") + " m²";
/* Dessin d’une ouverture : ctx déjà placé au centre de l’ouverture, x le long du mur. */
export function symboleOuv(g, o, ep, T, inv) {
  const i = infoOuv(o.type), l = o.l / 2, e = ep / 2; g.fillStyle = T.fond; g.fillRect(-l, -e - 0.6, o.l, ep + 1.2); g.strokeStyle = T.trait; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-l, -e); g.lineTo(-l, e); g.moveTo(l, -e); g.lineTo(l, e); g.stroke();
  const sy = (o.sens & 1) !== (inv ? 1 : 0) ? -1 : 1, sx = o.sens & 2 ? -1 : 1; g.lineWidth = 1.2; g.beginPath();
  if (i.vitre) { g.rect(-l, -e * 0.35, o.l, ep * 0.7 * 0.5 + 1); g.moveTo(-l, -e); g.lineTo(l, -e); g.moveTo(-l, e); g.lineTo(l, e); }
  if (i.rendu === "battant" || i.rendu === "fenetre") {
    const n = i.v === 1 ? 1 : 2, w = i.v === 3 ? o.l / 3 : o.l / n, y0 = sy * e; const vant = (px, s) => { g.moveTo(px, y0); g.lineTo(px, y0 + sy * w); g.moveTo(px, y0 + sy * w); g.arc(px, y0, w, (sy * Math.PI) / 2, s > 0 ? 0 : Math.PI, (s > 0) === (sy > 0)); };
    if (n === 1) vant(-l * sx, sx); else { vant(-l, 1); vant(l, -1); }
  } else if (i.rendu === "galandage") { g.moveTo(-l, 0); g.lineTo(l * 0.1, 0); g.setLineDash([5, 4]); g.moveTo(l * sx, -2); g.lineTo(l * sx + o.l * sx * 0.95, -2); g.moveTo(l * sx, 2); g.lineTo(l * sx + o.l * sx * 0.95, 2); }
  else if (i.rendu === "baie") { for (let k = 0; k < i.v; k++) { const w = o.l / i.v, y = k % 2 ? e * 0.35 : -e * 0.35; g.moveTo(-l + k * w - (k ? 4 : 0), y); g.lineTo(-l + (k + 1) * w, y); } }
  else if (i.rendu === "garage") { g.rect(-l, -e * 0.3, o.l, e * 0.6); g.setLineDash([8, 6]); g.moveTo(-l, sy * e); g.lineTo(-l, sy * (e + 60)); g.lineTo(l, sy * (e + 60)); g.lineTo(l, sy * e); }
  else if (i.rendu === "vide") { g.setLineDash([6, 5]); g.moveTo(-l, -e); g.lineTo(l, -e); g.moveTo(-l, e); g.lineTo(l, e); }
  g.stroke(); g.setLineDash([]);
}
export function dessinerEsc(g, e, T, nb, haut) {
  g.save(); g.translate(e.x, e.y); g.rotate((e.r * Math.PI) / 180); g.strokeStyle = T.trait; g.fillStyle = T.sombre ? "#ffffff18" : "#ffffffb0"; g.lineWidth = 1.2; const L = e.l / 2, P = e.p / 2, w = e.larg, lig = (a, b, c, d) => { g.moveTo(a, b); g.lineTo(c, d); };
  g.beginPath(); const fl = [];
  if (e.forme === "helice") { g.arc(0, 0, L, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, 8, 0, 7); for (let i = 0; i < nb; i++) { const a = -Math.PI / 2 + (i / nb) * Math.PI * 1.84; lig(Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * L, Math.sin(a) * L); if (i < nb - 1) fl.push([Math.cos(a + 0.2) * L * 0.62, Math.sin(a + 0.2) * L * 0.62]); } }
  else if (e.forme === "droit") { g.rect(-L, -P, e.l, e.p); g.fill(); for (let i = 1; i < nb - 1; i++) lig(-L, P - (e.p * i) / (nb - 1), L, P - (e.p * i) / (nb - 1)); fl.push([0, P - 5], [0, -P + 14]); }
  else if (e.forme === "quart") { g.moveTo(-L, P); g.lineTo(-L, -P); g.lineTo(L, -P); g.lineTo(L, -P + w); g.lineTo(-L + w, -P + w); g.lineTo(-L + w, P); g.closePath(); g.fill(); const a = e.p - w, b = e.l - w, n1 = Math.max(2, Math.round(((nb - 4) * a) / (a + b))), n2 = Math.max(1, nb - 4 - n1); for (let i = 0; i <= n1; i++) lig(-L, P - (a * i) / n1, -L + w, P - (a * i) / n1); lig(-L + w, -P + w, -L, -P + w * 0.42); lig(-L + w, -P + w, -L + w * 0.42, -P); for (let i = 0; i <= n2; i++) lig(-L + w + (b * i) / n2, -P, -L + w + (b * i) / n2, -P + w); fl.push([-L + w / 2, P - 5], [-L + w / 2, -P + w / 2], [L - 12, -P + w / 2]); }
  else { g.rect(-L, -P, e.l, e.p); g.fill(); const a = e.p - w, n1 = Math.floor((nb - 2) / 2); for (let i = 0; i <= n1; i++) { lig(-L, P - (a * i) / n1, -L + w, P - (a * i) / n1); lig(L - w, P - (a * i) / n1, L, P - (a * i) / n1); } lig(-L + w, P, -L + w, -P + w); lig(L - w, P, L - w, -P + w); fl.push([-L + w / 2, P - 5], [-L + w / 2, -P + w / 2], [L - w / 2, -P + w / 2], [L - w / 2, P - 12]); }
  g.stroke(); g.strokeStyle = T.cote; g.lineWidth = 2; g.beginPath(); fl.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); if (fl.length > 1) { const a = fl[fl.length - 2], b = fl[fl.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]); g.moveTo(b[0] - Math.cos(an - 0.5) * 14, b[1] - Math.sin(an - 0.5) * 14); g.lineTo(...b); g.lineTo(b[0] - Math.cos(an + 0.5) * 14, b[1] - Math.sin(an + 0.5) * 14); } g.stroke(); void haut; g.restore();
}
const chemin = (g, P) => { P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
/* Dessine un niveau complet dans un contexte en centimètres. o : options (couleurs, cotes, meubles, noms, travaux, k = pixels par cm). */
export function dessinerNiveau(g, p, i, An, T, o) {
  const n = p.niveaux[i], A = An[i], k = o.k || 1;
  n.zones.forEach((z) => { g.beginPath(); chemin(g, z.pts); g.fillStyle = (couleurDe(z.mat) || "#ccc") + (T.sombre ? "88" : "cc"); g.fill(); g.strokeStyle = T.ombre; g.lineWidth = 1.2; g.stroke(); if (o.noms) { const [a, b, c, d] = boite(z.pts); g.fillStyle = T.nom; g.font = `600 ${Math.min(26, 13 / k)}px ArchiTexte, sans-serif`; g.textAlign = "center"; g.fillText(z.nom || "", (a + c) / 2, (b + d) / 2); } });
  A.pieces.forEach((q) => { g.beginPath(); chemin(g, q.pts); q.trous.forEach((t) => chemin(g, t)); const c = o.sols ? couleurDe(solDe(q)) : (TYPES_PIECE[q.etiq.type] || TYPES_PIECE.piece).coul; g.globalAlpha = T.sombre ? 0.28 : o.fondVu ? 0.45 : 0.85; g.fillStyle = c; g.fill("evenodd"); g.globalAlpha = 1; if (q.etiq.type === "vide") { const [a, b, c2, d] = boite(q.pts); g.strokeStyle = T.ombre; g.lineWidth = 1; g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.moveTo(c2, b); g.lineTo(a, d); g.stroke(); } });
  if (o.escBas && i) p.niveaux[i - 1].esc.forEach((e) => { g.globalAlpha = 0.6; dessinerEsc(g, e, T, e.nb || 15); g.globalAlpha = 1; });
  n.esc.forEach((e) => dessinerEsc(g, e, T, e.nb || 15));
  if (o.meubles !== false) n.meubles.slice().sort((a, b) => a.alt - b.alt).forEach((m) => { g.save(); g.translate(m.x, m.y); g.rotate((m.r * Math.PI) / 180); if (m.miroir) g.scale(-1, 1); if (m.alt > 130) g.globalAlpha = 0.65; const dm = estPerso(m.type) ? dessusModele(m.type.slice(6)) : null; if (dm) { g.drawImage(dm, -m.l / 2, -m.p / 2, m.l, m.p); g.strokeStyle = T.trait; g.lineWidth = Math.max(1, 0.9 / k); g.setLineDash([4 / k, 3 / k]); g.strokeRect(-m.l / 2, -m.p / 2, m.l, m.p); g.setLineDash([]); } else try { dessinerSymbole(g, Object.assign({}, m, { trait: T.trait, ep: Math.max(1, 0.9 / k), remplissage: T.sombre ? "#ffffff1c" : "#fffdf8" })); } catch (e) { g.strokeRect(-m.l / 2, -m.p / 2, m.l, m.p); } g.restore(); });
  n.murs.forEach((m) => { const G = A.G[m.id]; if (!G) return; g.beginPath(); chemin(g, G.poly); g.fillStyle = o.travaux && m.etat === "demolir" ? "#e8c21f" : o.travaux && m.etat === "creer" ? "#c8332b" : m.type === "ext" || m.type === "porteur" ? T.mur : T.cloison; if (m.type === "muret") g.globalAlpha = 0.45; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; g.stroke(); g.globalAlpha = 1; });
  n.ouv.forEach((v) => { const m = n.murs.find((q) => q.id === v.mur); if (!m) return; const d = dirMur(m); g.save(); g.translate(m.x1 + d[0] * v.t, m.y1 + d[1] * v.t); g.rotate(Math.atan2(d[1], d[0])); symboleOuv(g, v, m.ep, T); g.restore(); });
  if (o.cotes) coter(g, n, A, T, k);
  n.cotes.forEach((c) => ligneCote(g, [c.x1, c.y1], [c.x2, c.y2], 0, T, k, T.aide));
  if (o.noms !== false) A.pieces.forEach((q) => { const [x, y] = q.centre, [a, , c] = boite(q.pts), nm = nomPiece(q); let f = clamp(12.5 / k, 9, 62); g.font = `600 ${f}px ArchiTexte, sans-serif`; const w = g.measureText(nm).width, W = (c - a) * 0.94; if (w > W) { f = Math.max(6, (f * W) / w); g.font = `600 ${f}px ArchiTexte, sans-serif`; } g.textAlign = "center"; g.lineWidth = f / 3.2; g.lineJoin = "round"; g.strokeStyle = T.fond + "cc"; g.strokeText(nm, x, y); g.fillStyle = T.nom; g.fillText(nm, x, y); g.font = `400 ${f * 0.86}px ArchiTexte, sans-serif`; g.strokeText(m2(q.aire), x, y + f * 1.15); g.fillText(m2(q.aire), x, y + f * 1.15); });
  n.textes.forEach((t) => { g.font = `500 ${t.t || 18}px ArchiTexte, sans-serif`; g.textAlign = "center"; g.fillStyle = T.nom; String(t.txt).split("\n").forEach((l, j) => g.fillText(l, t.x, t.y + j * (t.t || 18) * 1.2)); });
}
export function ligneCote(g, a, b, dec, T, k, coul) {
  const L = dist(a, b); if (L < 25) return; const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1] * dec, d[0] * dec], A = [a[0] + n[0], a[1] + n[1]], B = [b[0] + n[0], b[1] + n[1]], f = clamp(10.5 / k, 8, 46);
  g.strokeStyle = coul || T.cote; g.lineWidth = Math.max(0.7, 1 / k); g.beginPath(); g.moveTo(...A); g.lineTo(...B); [A, B].forEach((p) => { const u = [(d[0] - d[1]) * f * 0.35, (d[1] + d[0]) * f * 0.35]; g.moveTo(p[0] - u[0], p[1] - u[1]); g.lineTo(p[0] + u[0], p[1] + u[1]); }); if (dec) { g.moveTo(...a); g.lineTo(...A); g.moveTo(...b); g.lineTo(...B); } g.stroke();
  let an = Math.atan2(d[1], d[0]); if (an > Math.PI / 2 + 0.01 || an <= -Math.PI / 2 + 0.01) an += Math.PI; g.save(); g.translate((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); g.rotate(an); g.font = `500 ${f}px ArchiTexte, sans-serif`; g.textAlign = "center"; const s = metre(L), w = g.measureText(s).width; if (w < L * 1.1) { g.fillStyle = T.fond + "dd"; g.fillRect(-w / 2 - 2, -f * 0.62, w + 4, f * 1.1); g.fillStyle = coul || T.cote; g.fillText(s, 0, f * 0.34); } g.restore();
}
/* Cotes automatiques : tour de la maison, et largeur / longueur dans chaque pièce rectangulaire. */
function coter(g, n, A, T, k) {
  const e = clamp(26 / k, 28, 70);
  A.contours.forEach((C) => { const P = []; C.forEach((q, i) => { const a = C[(i + C.length - 1) % C.length], b = C[(i + 1) % C.length]; if (Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 0.01 * dist(a, q) * dist(q, b)) P.push(q); }); P.forEach((q, i) => ligneCote(g, P[(i + 1) % P.length], q, e, T, k)); });
  A.pieces.forEach((q) => { const D = dimsPiece(q); if (!D || q.aire < 2.2 || Math.min(D.l, D.p) * k < 95) return; const [a, b, c, d] = boite(q.pts), m = clamp(9 / k, 10, 24); if (Math.abs(c - a - D.l) > 3) return; ligneCote(g, [a, d - m], [c, d - m], 0, T, k); ligneCote(g, [a + m, b], [a + m, d], 0, T, k); });
}

export class Plan {
  constructor(cv, app) {
    this.cv = cv; this.app = app; this.g = cv.getContext("2d"); this.k = 0.5; this.ox = 0; this.oy = 0; this.outil = "choisir"; this.pt = new Map(); this.guides = []; this.sel = null; this.fonds = {}; this.dep = null;
    cv.addEventListener("pointerdown", (e) => this.bas(e)); cv.addEventListener("pointermove", (e) => this.bouge(e)); ["pointerup", "pointercancel"].forEach((t) => cv.addEventListener(t, (e) => this.haut(e)));
    cv.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * 0.0014), e.offsetX, e.offsetY); }, { passive: false });
    new ResizeObserver(() => this.taille()).observe(cv); this.taille();
  }
  taille() { const r = this.cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(3, window.devicePixelRatio || 1); const dx = this.w ? (r.width - this.w) / 2 : 0, dy = this.h ? (r.height - this.h) / 2 : 0; this.d = d; this.w = r.width; this.h = r.height; this.cv.width = r.width * d; this.cv.height = r.height * d; this.ox += dx; this.oy += dy; if (this.aCadrer) this.cadrer(); this.dessiner(); }
  get n() { return this.app.niv(); } get A() { return this.app.An[this.app.i]; }
  versPlan(x, y) { return [(x - this.ox) / this.k, (y - this.oy) / this.k]; }
  versEcran(x, y) { return [x * this.k + this.ox, y * this.k + this.oy]; }
  zoom(f, x = this.w / 2, y = this.h / 2) { const k = clamp(this.k * f, 0.03, 6); f = k / this.k; this.ox = x - (x - this.ox) * f; this.oy = y - (y - this.oy) * f; this.k = k; this.dessiner(); }
  cadrer() {
    if (!this.w) { this.aCadrer = 1; return; } this.aCadrer = 0; const n = this.n, P = n.murs.flatMap((m) => [[m.x1, m.y1], [m.x2, m.y2]]).concat(n.zones.flatMap((z) => z.pts)); if (n.fond && !P.length) P.push([n.fond.x, n.fond.y], [n.fond.x + n.fond.l, n.fond.y + n.fond.h]); if (!P.length) P.push([-400, -300], [400, 300]);
    const [a, b, c, d] = boite(P), m = REG.cotes ? 50 : 24; this.k = clamp(Math.min((this.w - 2 * m) / (c - a + 40), (this.h - 2 * m - 60) / (d - b + 40)), 0.03, 2); this.ox = this.w / 2 - ((a + c) / 2) * this.k; this.oy = this.h / 2 - ((b + d) / 2) * this.k; this.dessiner();
  }
  dessiner() { if (this.att) return; this.att = requestAnimationFrame(() => { this.att = 0; this.rendre(); }); }
  rendre() {
    const g = this.g, T = THEMES_PLAN[REG.theme] || THEMES_PLAN.atelier, k = this.k, p = this.app.p; if (!p || !this.w) return; const n = this.n, A = this.A;
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.fillStyle = T.fond; g.fillRect(0, 0, this.w, this.h);
    [[k > 0.35 ? 50 : 0, T.grille], [k > 0.12 ? 100 : 0, T.grille], [500, T.grille2]].forEach(([s, c]) => { if (!s) return; g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); const [a, b] = this.versPlan(0, 0), [e, f] = this.versPlan(this.w, this.h); for (let x = Math.ceil(a / s) * s; x < e; x += s) { const X = Math.round(x * k + this.ox) + 0.5; g.moveTo(X, 0); g.lineTo(X, this.h); } for (let y = Math.ceil(b / s) * s; y < f; y += s) { const Y = Math.round(y * k + this.oy) + 0.5; g.moveTo(0, Y); g.lineTo(this.w, Y); } g.stroke(); });
    g.setTransform(this.d * k, 0, 0, this.d * k, this.d * this.ox, this.d * this.oy);
    if (p.lieu && REG.exterieur && this.app.i === 0) { if (p.lieu.parcelle) { g.beginPath(); chemin(g, p.lieu.parcelle.pts); g.fillStyle = T.terrain; g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1; g.strokeStyle = T.aide; g.lineWidth = 2 / k; g.setLineDash([12 / k, 5 / k]); g.stroke(); g.setLineDash([]); } (p.lieu.voisins || []).forEach((v) => { g.beginPath(); chemin(g, v.pts); g.fillStyle = T.voisin; g.fill(); g.strokeStyle = T.ombre; g.lineWidth = 1 / k; g.stroke(); }); }
    if (this.app.dessinDessous) { g.save(); this.app.dessinDessous(g, T, k); g.restore(); }
    if (n.fond && !n.fond.cache) { const im = this.app.image(n.fond.id); if (im) { g.globalAlpha = n.fond.op ?? 0.55; g.drawImage(im, n.fond.x, n.fond.y, n.fond.l, n.fond.h); g.globalAlpha = 1; } }
    if (this.app.i > 0) { const b = p.niveaux[this.app.i - 1], B = this.app.An[this.app.i - 1]; g.globalAlpha = 0.28; b.murs.forEach((m) => { const G = B.G[m.id]; if (!G) return; g.beginPath(); chemin(g, G.poly); g.fillStyle = T.ombre; g.fill(); }); g.globalAlpha = 1; }
    dessinerNiveau(g, p, this.app.i, this.app.An, T, { k, cotes: REG.cotes, meubles: REG.meubles, noms: REG.noms, sols: 0, travaux: this.app.travaux, fondVu: n.fond && !n.fond.cache, escBas: 1 });
    if (this.app.dessinPlus) { g.save(); this.app.dessinPlus(g, T, k); g.restore(); }
    this.selection(g, T, k, n, A); this.apercu(g, T, k);
    g.setTransform(this.d, 0, 0, this.d, 0, 0); this.boussole(g, T, p); this.loupe(g, T);
  }
  selection(g, T, k, n, A) {
    const s = this.sel; if (!s) return; g.strokeStyle = T.sel; g.fillStyle = T.sel + "30"; g.lineWidth = 2.5 / k; const poignee = (x, y) => { g.beginPath(); g.arc(x, y, 8 / k, 0, 7); g.fillStyle = "#fff"; g.fill(); g.stroke(); };
    const o = this.app.objet(s); if (!o) return;
    if (s.t === "mur") { const G = A.G[o.id]; if (!G) return; g.beginPath(); chemin(g, G.poly); g.fill(); g.stroke(); const d = dirMur(o), L = lon(o); ligneCote(g, [o.x1, o.y1], [o.x2, o.y2], (o.ep / 2 + 22 / k) * (Math.abs(d[0]) > 0.5 ? -Math.sign(d[0] || 1) : 1), T, k, T.sel); void L; poignee(o.x1, o.y1); poignee(o.x2, o.y2); }
    else if (s.t === "piece") { const q = A.pieces.find((x) => x.id === s.id); if (q) { g.beginPath(); chemin(g, q.pts); g.fill(); g.stroke(); } }
    else if (s.t === "ouv") { const m = n.murs.find((x) => x.id === o.mur), d = dirMur(m), x = m.x1 + d[0] * o.t, y = m.y1 + d[1] * o.t; g.beginPath(); chemin(g, coinsObjet({ x, y, r: (Math.atan2(d[1], d[0]) * 180) / Math.PI, l: o.l, p: m.ep + 14 / k })); g.fill(); g.stroke(); const dec = m.ep / 2 + 16 / k; ligneCote(g, [m.x1, m.y1], [x - (d[0] * o.l) / 2, y - (d[1] * o.l) / 2], dec, T, k, T.aide); ligneCote(g, [x + (d[0] * o.l) / 2, y + (d[1] * o.l) / 2], [m.x2, m.y2], dec, T, k, T.aide); }
    else if (s.t === "meuble" || s.t === "esc") { const C = coinsObjet(o); g.beginPath(); chemin(g, C); g.fill(); g.stroke(); const h = this.poigneeRot(o); g.beginPath(); g.moveTo((C[2][0] + C[3][0]) / 2, (C[2][1] + C[3][1]) / 2); g.lineTo(...h); g.stroke(); poignee(...h); if (s.t === "meuble") this.distances(g, T, k, o); }
    else if (s.t === "zone") { g.beginPath(); chemin(g, o.pts); g.fill(); g.stroke(); o.pts.forEach((q) => poignee(...q)); }
    else if (s.t === "texte") { g.strokeRect(o.x - 60, o.y - 24, 120, 40); } else if (s.t === "cote") { poignee(o.x1, o.y1); poignee(o.x2, o.y2); }
  }
  poigneeRot(o) { const a = (o.r * Math.PI) / 180, d = o.p / 2 + 30 / this.k; return [o.x - Math.sin(a) * d, o.y + Math.cos(a) * d]; }
  /* distances libres entre l’objet choisi et les murs */
  distances(g, T, k, o) { const q = this.A.pieces.find((x) => dansPoly(x.axe, o.x, o.y)); if (!q) return; const a = (o.r * Math.PI) / 180; [[1, 0, o.l / 2], [-1, 0, o.l / 2], [0, 1, o.p / 2], [0, -1, o.p / 2]].forEach(([u, v, e]) => { const d = [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)]; let b = 1e9; [q.pts, ...q.trous].forEach((P) => P.forEach((p, i) => { const s = P[(i + 1) % P.length], ex = s[0] - p[0], ey = s[1] - p[1], D = d[0] * ey - d[1] * ex; if (Math.abs(D) < 1e-6) return; const t = ((p[0] - o.x) * ey - (p[1] - o.y) * ex) / D, w = ((p[0] - o.x) * d[1] - (p[1] - o.y) * d[0]) / D; if (t > 0 && w >= 0 && w <= 1) b = Math.min(b, t); })); if (b < 1e8 && b - e > 6) ligneCote(g, [o.x + d[0] * e, o.y + d[1] * e], [o.x + d[0] * b, o.y + d[1] * b], 0, T, k, T.aide); }); }
  apercu(g, T, k) {
    this.guides.forEach((l) => { g.strokeStyle = T.aide; g.lineWidth = 1 / k; g.setLineDash([6 / k, 4 / k]); g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); g.setLineDash([]); });
    const a = this.dep, b = this.cur; if (b && this.outil !== "choisir") { g.beginPath(); g.arc(b[0], b[1], 6 / k, 0, 7); g.fillStyle = T.sel; g.fill(); }
    if (a && b) {
      if (this.outil === "mur") { const e = this.app.ep(); g.strokeStyle = T.sel; g.globalAlpha = 0.6; g.lineWidth = e; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.globalAlpha = 1; ligneCote(g, a, b, e / 2 + 18 / k, T, k, T.sel); }
      else if (this.outil === "piece" || this.outil === "zone") { g.strokeStyle = T.sel; g.lineWidth = 3 / k; g.fillStyle = T.sel + "28"; const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]); g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); ligneCote(g, [x, y], [x + w, y], -18 / k, T, k, T.sel); ligneCote(g, [x, y], [x, y + h], 18 / k, T, k, T.sel); g.font = `700 ${16 / k}px ArchiTexte, sans-serif`; g.textAlign = "center"; g.fillStyle = T.sel; if (w > 30 && h > 30) g.fillText(m2((w * h) / 1e4), x + w / 2, y + h / 2); }
      else if (this.outil === "cote" || this.outil === "echelle") ligneCote(g, a, b, 0, T, k, T.sel);
    }
    if (this.fant) { const { m, t, type } = this.fant, d = dirMur(m); g.save(); g.translate(m.x1 + d[0] * t, m.y1 + d[1] * t); g.rotate(Math.atan2(d[1], d[0])); symboleOuv(g, { type, l: infoOuv(type).l, sens: 0 }, m.ep, Object.assign({}, T, { trait: T.sel })); g.restore(); }
  }
  boussole(g, T, p) { const x = this.w - 30, y = 30; g.save(); g.translate(x, y); g.rotate(((p.nord || 0) * Math.PI) / 180); g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fillStyle = T.fond; g.fill(); g.strokeStyle = T.ombre; g.lineWidth = 1; g.stroke(); g.beginPath(); g.moveTo(0, -15); g.lineTo(5, 3); g.lineTo(0, 0); g.lineTo(-5, 3); g.closePath(); g.fillStyle = T.sel; g.fill(); g.fillStyle = T.nom; g.font = "700 9px ArchiTexte, sans-serif"; g.textAlign = "center"; g.fillText("N", 0, 13); g.restore(); const u = [1, 2, 5, 10, 20].find((v) => v * 100 * this.k > 45) || 50; g.fillStyle = T.nom; g.fillRect(12, 14, u * 100 * this.k, 2); g.fillRect(12, 10, 1.5, 10); g.fillRect(12 + u * 100 * this.k, 10, 1.5, 10); g.font = "600 11px ArchiTexte, sans-serif"; g.textAlign = "left"; g.fillText(u + " m", 14, 31); }
  loupe(g, T) { if (!this.doigt || !this.enDessin || !this.cur) return; const [x, y] = this.versEcran(...this.cur), R = 52, X = x < this.w / 2 ? this.w - R - 14 : R + 14, Y = R + 52; g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip(); const z = 1.8, d = this.d; g.drawImage(this.cv, (x - R / z) * d, (y - R / z) * d, ((2 * R) / z) * d, ((2 * R) / z) * d, X - R, Y - R, 2 * R, 2 * R); g.restore(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.strokeStyle = T.sel; g.lineWidth = 3; g.stroke(); }
  /* ---------- accrochage ---------- */
  accroche(x, y, o = {}) {
    const n = this.n, k = this.k, R = 13 / k; this.guides = []; let P = []; n.murs.forEach((m) => { if (o.sauf && o.sauf(m)) return; P.push([m.x1, m.y1], [m.x2, m.y2]); }); if (this.app.i > 0) this.app.p.niveaux[this.app.i - 1].murs.forEach((m) => P.push([m.x1, m.y1], [m.x2, m.y2]));
    let b = null, bd = R; P.forEach((p) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = p; } }); if (b) return [b[0], b[1]];
    let dirv = null; if (o.dep) { const a = Math.atan2(y - o.dep[1], x - o.dep[0]), L = Math.hypot(x - o.dep[0], y - o.dep[1]), s = (Math.round((a * 180) / Math.PI / 45) * Math.PI) / 4; if (L > 5 && Math.abs(Math.sin(a - s)) * L < Math.max(R * 1.4, L * 0.09)) { dirv = [Math.cos(s), Math.sin(s)]; const t = (x - o.dep[0]) * dirv[0] + (y - o.dep[1]) * dirv[1]; x = o.dep[0] + dirv[0] * t; y = o.dep[1] + dirv[1] * t; } }
    /* sur un mur */
    let mm = null, md = R; n.murs.forEach((m) => { if (o.sauf && o.sauf(m)) return; if (dirv) { const d = dirMur(m), D = dirv[0] * d[1] - dirv[1] * d[0]; if (Math.abs(D) < 0.1) return; const t = ((m.x1 - o.dep[0]) * d[1] - (m.y1 - o.dep[1]) * d[0]) / D, X = o.dep[0] + dirv[0] * t, Y = o.dep[1] + dirv[1] * t, j = projSeg(X, Y, m.x1, m.y1, m.x2, m.y2), e = Math.hypot(X - x, Y - y); if (j.d < 1 && e < md) { md = e; mm = [X, Y]; } } else { const j = projSeg(x, y, m.x1, m.y1, m.x2, m.y2); if (j.d < md) { md = j.d; mm = [j.x, j.y]; } } });
    if (mm) return [r1(mm[0]), r1(mm[1])];
    /* alignements */
    let ax = null, ay = null, dx = R * 0.8, dy = R * 0.8; P.forEach((p) => { if (Math.abs(p[0] - x) < dx) { dx = Math.abs(p[0] - x); ax = p; } if (Math.abs(p[1] - y) < dy) { dy = Math.abs(p[1] - y); ay = p; } });
    const G = REG.grille || 1, arr = (v) => Math.round(v / G) * G; let X = x, Y = y;
    if (dirv && o.dep) { const hz = Math.abs(dirv[1]) < 0.01, vt = Math.abs(dirv[0]) < 0.01; if (hz) { X = ax ? ax[0] : o.dep[0] + arr(x - o.dep[0]); Y = o.dep[1]; if (ax) this.guides.push([X, ax[1], X, Y]); } else if (vt) { Y = ay ? ay[1] : o.dep[1] + arr(y - o.dep[1]); X = o.dep[0]; if (ay) this.guides.push([ay[0], Y, X, Y]); } return [r1(X), r1(Y)]; }
    if (ax) { X = ax[0]; this.guides.push([X, ax[1], X, y]); } else X = arr(x); if (ay) { Y = ay[1]; this.guides.push([ay[0], Y, x, Y]); } else Y = arr(y); return [r1(X), r1(Y)];
  }
  toucher(x, y) {
    const n = this.n, A = this.A, R = 14 / this.k; const s = this.sel;
    if (REG.meubles) { const L = n.meubles.filter((o) => { const c = coinsObjet(Object.assign({}, o, { l: Math.max(o.l, R * 1.4), p: Math.max(o.p, R * 1.4) })); return dansPoly(c, x, y); }).sort((a, b) => (a.type === "tapis" ? 1 : 0) - (b.type === "tapis" ? 1 : 0) || a.l * a.p - b.l * b.p); if (L.length) return { t: "meuble", id: L[0].id }; }
    for (const o of n.ouv) { const m = n.murs.find((q) => q.id === o.mur), d = dirMur(m), c = coinsObjet({ x: m.x1 + d[0] * o.t, y: m.y1 + d[1] * o.t, r: (Math.atan2(d[1], d[0]) * 180) / Math.PI, l: o.l, p: Math.max(m.ep, R * 1.7) }); if (dansPoly(c, x, y)) return { t: "ouv", id: o.id }; }
    let b = null, bd = 1e9; n.murs.forEach((m) => { const d = projSeg(x, y, m.x1, m.y1, m.x2, m.y2).d - m.ep / 2; if (d < bd) { bd = d; b = m; } }); if (b && bd < R * 0.65) return { t: "mur", id: b.id };
    const e = n.esc.find((o) => dansPoly(coinsObjet(o), x, y)); if (e) return { t: "esc", id: e.id }; const tx = n.textes.find((o) => Math.abs(o.x - x) < 70 && Math.abs(o.y - y) < 30); if (tx) return { t: "texte", id: tx.id }; const c = n.cotes.find((o) => projSeg(x, y, o.x1, o.y1, o.x2, o.y2).d < R); if (c) return { t: "cote", id: c.id };
    const q = A.pieces.find((p) => dansPoly(p.pts, x, y) && !p.trous.some((t) => dansPoly(t, x, y))); if (q) return { t: "piece", id: q.id }; const z = n.zones.find((o) => dansPoly(o.pts, x, y)); void s; return z ? { t: "zone", id: z.id } : null;
  }
  /* ---------- gestes ---------- */
  pos(e) { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  bas(e) {
    if (!this.app.p) return; try { this.cv.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } const q = this.pos(e); this.pt.set(e.pointerId, q); this.doigt = e.pointerType !== "mouse";
    if (this.pt.size === 2) { const [a, b] = [...this.pt.values()]; this.pince = { d: dist(a, b), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; if (this.act && this.act.annule) this.act.annule(); this.act = null; if (this.enDessin && this.outil !== "mur") this.dep = null; this.enDessin = false; this.fant = null; this.dessiner(); return; }
    if (this.pt.size > 2) return; const [x, y] = this.versPlan(...q); this.q0 = q; this.boug = false; const u = this.outil;
    if (e.button === 1 || e.button === 2) { this.act = this.actPan(q); return; }
    if (u === "choisir" || u === "gomme") { this.act = u === "gomme" ? { fin: () => { const s = this.boug ? null : this.toucher(x, y); if (s && s.t !== "piece") this.app.supprimer(s); }, va: null, pan: 1 } : this.prendre(x, y, q); if (u === "gomme") { const pn = this.actPan(q); this.act.va = pn.va; } return; }
    if (u === "ouverture") { this.enDessin = true; this.fantome(x, y); return; }
    this.enDessin = true; const a = this.accroche(x, y, { dep: u === "mur" || u === "cote" ? this.dep : null }); this.cur = a;
    if (u === "piece" || u === "zone" || u === "echelle") this.dep = a; else if (!this.dep) { this.dep = a; this.neuf = 1; } this.dessiner();
  }
  actPan(q) { let [a, b] = q; return { va: (x, y, s) => { this.ox += s[0] - a; this.oy += s[1] - b; [a, b] = s; this.dessiner(); }, fin: () => {} }; }
  prendre(x, y, q) {
    const s = this.sel, o = s && this.app.objet(s), n = this.n, R = 20 / this.k; const debut = JSON.stringify(n); const annule = () => { this.app.remettre(debut); };
    const simple = (va, sel) => ({ va: (X, Y) => { va(X, Y); this.app.recalc(); this.dessiner(); }, fin: () => { this.guides = []; if (this.boug) this.app.valider(); else if (sel) this.app.choisir(sel); }, annule });
    if (o && (s.t === "meuble" || s.t === "esc")) { const h = this.poigneeRot(o); if (Math.hypot(h[0] - x, h[1] - y) < R) return simple((X, Y) => { let a = (Math.atan2(-(X - o.x), Y - o.y) * 180) / Math.PI; const c = Math.round(a / 45) * 45; if (Math.abs(a - c) < 6) a = c; o.r = (Math.round(a) + 360) % 360; }); }
    if (o && s.t === "mur") for (const b of [1, 2]) if (Math.hypot(o["x" + b] - x, o["y" + b] - y) < R) { const kx = o["x" + b], ky = o["y" + b]; let cx = kx, cy = ky; const lies = []; n.murs.forEach((m) => [1, 2].forEach((c) => { if (Math.abs(m["x" + c] - kx) < 0.3 && Math.abs(m["y" + c] - ky) < 0.3) lies.push([m, c]); })); const ids = new Set(lies.map((l) => l[0])); return simple((X, Y) => { const v = this.accroche(X, Y, { sauf: (m) => ids.has(m), dep: lies.length === 1 ? [o["x" + (3 - b)], o["y" + (3 - b)]] : null }); lies.forEach(([m, c]) => { m["x" + c] = v[0]; m["y" + c] = v[1]; }); n.ouv.forEach((w) => { const m = n.murs.find((z) => z.id === w.mur); if (ids.has(m)) w.t = clamp(w.t, w.l / 2, Math.max(w.l / 2, lon(m) - w.l / 2)); }); this.cur = v; void cx; void cy; }); }
    if (o && s.t === "zone") { const j = o.pts.findIndex((p) => Math.hypot(p[0] - x, p[1] - y) < R); if (j >= 0) return simple((X, Y) => { const v = this.accroche(X, Y), N = o.pts.length, a = o.pts[j].slice(); if (N === 4 && o.pts.every((p, i) => { const r = o.pts[(i + 1) % 4]; return Math.abs(p[0] - r[0]) < 1 || Math.abs(p[1] - r[1]) < 1; })) o.pts.forEach((p, i) => { if (i === j) return; if (Math.abs(p[0] - a[0]) < 1) p[0] = v[0]; if (Math.abs(p[1] - a[1]) < 1) p[1] = v[1]; }); o.pts[j] = v; }); }
    const t = this.toucher(x, y), pan = this.actPan(q); if (!t) return { va: pan.va, fin: () => { if (!this.boug) this.app.choisir(null); } };
    const memes = s && t && s.t === t.t && s.id === t.id, w = this.app.objet(t);
    /* un meuble, une porte ou un escalier se glisse directement ; un mur seulement une fois choisi */
    if (t.t === "meuble" || t.t === "esc") { const dx = w.x - x, dy = w.y - y, r0 = w.r; return simple((X, Y) => { if (!memes && this.sel !== t) { this.app.choisir(t, 1); } w.x = r1(X + dx); w.y = r1(Y + dy); w.r = r0; if (t.t === "meuble") { const c = this.app.cat(w.type); if (c && (c.pose === "mur" || c.pose === "sol")) collerMur(this.A, w, c.pose === "mur" ? 40 : 16 / this.k); } else collerMur(this.A, w, 14 / this.k); }, t); }
    if (t.t === "ouv") return simple((X, Y) => { if (!memes) this.app.choisir(t, 1); let b = null, bd = 60 / this.k; n.murs.forEach((m) => { if (lon(m) < w.l + 4) return; const j = projSeg(X, Y, m.x1, m.y1, m.x2, m.y2); if (j.d < bd) { bd = j.d; b = [m, j.t * lon(m)]; } }); if (!b) return; const L = lon(b[0]); let u = clamp(b[1], w.l / 2 + 1, L - w.l / 2 - 1); if (Math.abs(u - L / 2) < 8 / this.k) u = L / 2; else u = Math.round(u); if (n.ouv.some((v) => v !== w && v.mur === b[0].id && Math.abs(v.t - u) < (v.l + w.l) / 2 + 2)) return; w.mur = b[0].id; w.t = r1(u); }, t);
    if (t.t === "mur" && memes) { const d = dirMur(w), nn = [-d[1], d[0]], S0 = groupeAligne(n, w.x1, w.y1, d[0], d[1]), base = JSON.stringify(n); void base; const x0 = w.x1, y0 = w.y1; let fait = 0; const mob = new Set(); S0.forEach((p) => n.murs.forEach((m) => { if ([[m.x1, m.y1], [m.x2, m.y2]].some((c) => dist(c, p) < 0.3)) mob.add(m); })); return simple((X, Y) => { let v = (X - x) * nn[0] + (Y - y) * nn[1]; const G = REG.grille || 1; v = Math.round(v / G) * G; let bd = 9 / this.k; const hz = Math.abs(d[0]) > 0.99, vt = Math.abs(d[1]) > 0.99; this.guides = []; if (hz || vt) n.murs.forEach((m) => { if (mob.has(m)) return; [[m.x1, m.y1], [m.x2, m.y2]].forEach((c) => { const e = (c[0] - x0) * nn[0] + (c[1] - y0) * nn[1]; if (Math.abs(e - ((X - x) * nn[0] + (Y - y) * nn[1])) < bd) { bd = Math.abs(e - ((X - x) * nn[0] + (Y - y) * nn[1])); v = e; this.guides = [[c[0], c[1], hz ? X : c[0], hz ? c[1] : Y]]; } }); }); const de = v - fait; if (!de) return; const S = new Map(); groupeAligne(n, w.x1, w.y1, d[0], d[1]).forEach((p, kk) => S.set(kk, p)); bougerNoeuds(n, S, nn[0] * de, nn[1] * de); fait = v; }, null); }
    if ((t.t === "texte") ) { const dx = w.x - x, dy = w.y - y; return simple((X, Y) => { w.x = r1(X + dx); w.y = r1(Y + dy); }, t); }
    if (t.t === "zone" && memes) { let a = [x, y]; return simple((X, Y) => { const u = [Math.round((X - a[0]) / 5) * 5, Math.round((Y - a[1]) / 5) * 5]; w.pts.forEach((p) => { p[0] += u[0]; p[1] += u[1]; }); a = [a[0] + u[0], a[1] + u[1]]; }, t); }
    return { va: pan.va, fin: () => { if (!this.boug) this.app.choisir(t); } };
  }
  fantome(x, y) { const n = this.n; let b = null, bd = 60 / this.k; n.murs.forEach((m) => { const j = projSeg(x, y, m.x1, m.y1, m.x2, m.y2); if (j.d < bd) { bd = j.d; b = { m, t: Math.round(j.t * lon(m)), type: this.app.typeOuv }; } }); if (b) { const L = lon(b.m), l = infoOuv(b.type).l; b.t = clamp(b.t, l / 2, Math.max(l / 2, L - l / 2)); if (Math.abs(b.t - L / 2) < 8 / this.k) b.t = L / 2; } this.fant = b; this.cur = b ? [b.m.x1 + dirMur(b.m)[0] * b.t, b.m.y1 + dirMur(b.m)[1] * b.t] : [x, y]; this.dessiner(); }
  bouge(e) {
    const q = this.pos(e); if (!this.pt.has(e.pointerId)) { if (e.pointerType === "mouse" && this.outil === "ouverture" && this.app.p) this.fantome(...this.versPlan(...q)); else if (e.pointerType === "mouse" && this.outil === "mur" && this.dep) { this.cur = this.accroche(...this.versPlan(...q), { dep: this.dep }); this.dessiner(); } return; }
    this.pt.set(e.pointerId, q);
    if (this.pt.size === 2 && this.pince) { const [a, b] = [...this.pt.values()], d = dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.ox += m[0] - this.pince.m[0]; this.oy += m[1] - this.pince.m[1]; this.zoom(d / this.pince.d, ...m); this.pince = { d, m }; return; }
    if (!this.q0) return; if (!this.boug && dist(q, this.q0) < 7) return; this.boug = true; const [x, y] = this.versPlan(...q);
    if (this.act) { if (this.act.va) this.act.va(x, y, q); return; } if (!this.enDessin) return;
    if (this.outil === "ouverture") { this.fantome(x, y); return; } this.cur = this.accroche(x, y, { dep: this.outil === "mur" || this.outil === "cote" ? this.dep : null }); this.dessiner();
  }
  haut(e) {
    if (!this.pt.has(e.pointerId)) return; this.pt.delete(e.pointerId); if (this.pince) { if (!this.pt.size) this.pince = null; this.q0 = null; return; } if (e.type === "pointercancel") { this.act = null; this.enDessin = false; this.fant = null; this.dessiner(); return; }
    const act = this.act; this.act = null; if (act) { act.fin(); this.q0 = null; this.dessiner(); return; } if (!this.enDessin) return; this.enDessin = false; const a = this.dep, b = this.cur, n = this.n, u = this.outil; this.guides = [];
    if (u === "ouverture") { const f = this.fant; this.fant = null; if (f) { const o = poserOuv(n, f.m, f.type, f.t); if (o) { if (f.type === "porte-fenetre" || f.type === "baie-2") void 0; this.app.valider(); this.app.apresPose({ t: "ouv", id: o.id }); } else this.app.dire("Pas assez de place sur ce mur."); } else this.app.dire("Touchez un mur pour poser la porte ou la fenêtre."); this.dessiner(); return; }
    if (u === "piece" || u === "zone") { this.dep = null; this.cur = null; if (a && b && Math.abs(a[0] - b[0]) > 40 && Math.abs(a[1] - b[1]) > 40) this.app.rectangle(u, a, b); else this.app.dire(u === "piece" ? "Glissez le doigt en diagonale pour tracer la pièce." : "Glissez le doigt en diagonale pour tracer la zone."); this.dessiner(); return; }
    if (u === "mur") { if (a && b && dist(a, b) > 12) { this.app.mur(a, b); const boucle = this.debut && dist(b, this.debut) < 2; if (!this.debut) this.debut = a; this.dep = boucle ? null : b; if (boucle) { this.debut = null; } this.cur = null; } else if (!this.neuf) { this.dep = null; this.debut = null; } this.neuf = 0; if (this.dep && !this.debut) this.debut = this.dep; this.app.etatOutil(); this.dessiner(); return; }
    if (u === "cote") { if (a && b && dist(a, b) > 12) { n.cotes.push({ id: uid(), x1: a[0], y1: a[1], x2: b[0], y2: b[1] }); this.dep = null; this.cur = null; this.app.valider(); } this.neuf = 0; this.dessiner(); return; }
    if (u === "echelle") { this.dep = null; this.cur = null; if (a && b && dist(a, b) > 10) this.app.echelle(a, b); else this.app.dire("Glissez d’un bout à l’autre d’une longueur connue."); this.dessiner(); return; }
    if (u === "texte") { this.dep = null; this.app.texte(b); return; }
  }
  arreter() { this.dep = null; this.debut = null; this.cur = null; this.fant = null; this.guides = []; this.enDessin = false; this.dessiner(); }
}
void chevauche; void creerMeuble;
