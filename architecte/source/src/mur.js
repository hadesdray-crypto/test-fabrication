/* Un mur vu de face, à l’échelle : placer au centimètre, écrire et dessiner dessus.
   Repère des notes : u (cm) depuis le bord gauche du mur vu de ce côté, compté sur l’axe
   (côté g : u = t ; côté d : u = longueur - t) ; z (cm) depuis le sol. */
import { lon, dirMur, dansPoly, coinsObjet, infoOuv, nomPiece, clamp, r1 } from "./modele.js";
import { cat, murDe, creerMeuble } from "./outils.js";
import { couleurDe } from "./matieres.js";
import { facadeDe } from "./vue3d.js";

const COULEURS = [["#c8332b", "Rouge"], ["#1d4ed8", "Bleu"], ["#1b1f24", "Noir"], ["#1e8a4c", "Vert"], ["#e8821a", "Orange"], ["#ffffff", "Blanc"]];
const EPAISSEURS = [[1, "Fin"], [2.5, "Moyen"], [6, "Gros"]];
const A_POSER = [["prise", "Prise"], ["prise-double", "Prise double"], ["interrupteur", "Interrupteur"], ["prise-tv", "Prise télé"], ["rj45", "Prise réseau"], ["applique", "Applique"], ["radiateur", "Radiateur"], ["tableau", "Tableau"], ["miroir", "Miroir"], ["etagere-murale", "Étagère murale"]];
const PETITS = { prise: 1, interrupteur: 1, rj45: 1, priseTv: 1, interphone: 1 };
const POLICE = "ArchiTexte, system-ui, sans-serif";
const nombre = (v, d) => Number(v).toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const enMetres = (cm) => nombre(cm / 100, 2) + " m";
const enCm = (cm) => Number(Math.round(cm * 10) / 10 || 0).toLocaleString("fr-FR") + " cm";
const sombre = (c) => { const k = /^#([0-9a-f]{6})$/i.exec(c); if (!k) return false; const v = parseInt(k[1], 16); return 0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255) < 120; };

export const aDesNotes = (m) => !!(m && m.notes && ((m.notes.g || []).length || (m.notes.d || []).length));
const notesDe = (m, cote) => (m.notes && m.notes[cote]) || [];

/* La face visible d’un mur d’un côté : u0 = abscisse de son bord gauche, l = sa longueur entre les coins, h = sa hauteur. */
export function faceDe(A, m, cote, n) {
  const L = lon(m), d = dirMur(m), G = A && A.G[m.id], g = cote === "g";
  let s1 = 0, s2 = L;
  if (G) { const s = (q) => (q[0] - m.x1) * d[0] + (q[1] - m.y1) * d[1]; s1 = s(g ? G.g1 : G.d1); s2 = s(g ? G.g2 : G.d2); }
  return { L, d, g, sens: g ? 1 : -1, normale: g ? [-d[1], d[0]] : [d[1], -d[0]], u0: g ? s1 : L - s2, l: s2 - s1, h: m.h || (m.type === "muret" ? 100 : n.h), piece: (A && A.cotes[m.id + cote]) || null };
}

/* Tout ce qui se voit sur la face : x (bord gauche, depuis le bord gauche de la face), z (bas), l, h. */
function choses(n, m, F) {
  const L = [];
  n.ouv.forEach((o) => { if (o.mur !== m.id) return; const uc = F.g ? o.t : F.L - o.t; L.push({ genre: "ouv", o, i: infoOuv(o.type), x: uc - F.u0 - o.l / 2, z: o.al, l: o.l, h: o.h, loin: -1 }); });
  n.meubles.forEach((o) => {
    const c = cat(o.type) || { nom: "Objet", pose: "sol" }; if (/^tapis/.test(o.type)) return;
    const dist = (p) => (p[0] - m.x1) * F.normale[0] + (p[1] - m.y1) * F.normale[1] - m.ep / 2;
    if (dist([o.x, o.y]) <= 0 || (F.piece && !dansPoly(F.piece.axe, o.x, o.y))) return;
    let x0 = 1e9, x1 = -1e9, loin = 1e9;
    coinsObjet(o).forEach((p) => { const s = (p[0] - m.x1) * F.d[0] + (p[1] - m.y1) * F.d[1], x = (F.g ? s : F.L - s) - F.u0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); loin = Math.min(loin, dist(p)); });
    if (loin >= 12 || x1 < 1 || x0 > F.l - 1) return;
    L.push({ genre: "meuble", o, c, x: x0, z: o.alt || 0, l: x1 - x0, h: o.h, loin, petit: !!PETITS[c.forme] });
  });
  /* les ouvertures d’abord, puis du plus près du mur au plus loin, les prises par-dessus tout */
  return L.sort((a, b) => (a.genre === "ouv" ? 0 : a.petit ? 2 : 1) - (b.genre === "ouv" ? 0 : b.petit ? 2 : 1) || a.loin - b.loin);
}

/* ---------- dessin (unités : cm ; X depuis le bord gauche de la face ; Y = -z) ---------- */
function trait(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function etiquette(g, txt, x, y, px, o = {}) {
  const t = (o.taille || 12) * px; g.font = `600 ${t}px ${POLICE}`; g.textAlign = o.aligne || "center"; g.textBaseline = "middle";
  const w = g.measureText(txt).width, x0 = g.textAlign === "center" ? x - w / 2 : g.textAlign === "right" ? x - w : x;
  g.fillStyle = o.fond || "rgba(255,255,255,.94)"; g.fillRect(x0 - 3 * px, y - t * 0.65, w + 6 * px, t * 1.3); g.fillStyle = o.coul || "#1d2731"; g.fillText(txt, x, y);
}
function dessinerOuverture(g, c, F, px) {
  const { o, i, x, l, h } = c, y = -(o.al + h), cadre = Math.min(5, l / 10);
  g.lineWidth = 1.2 * px; g.strokeStyle = "#4b535c";
  if (i.rendu === "vide") { g.fillStyle = "#d5d9dc"; g.fillRect(x, y, l, h); g.setLineDash([7 * px, 5 * px]); g.strokeRect(x, y, l, h); g.setLineDash([]); return; }
  g.fillStyle = i.vitre ? o.c || (i.atelier ? "#33383e" : "#f6f5f1") : o.c || (i.entree ? "#2f4a3f" : "#f1eee7"); g.fillRect(x, y, l, h); g.strokeRect(x, y, l, h);
  if (i.rendu === "garage") { for (let k = 1; k < 5; k++) trait(g, x, y + (h * k) / 5, x + l, y + (h * k) / 5); return; }
  const gauche = ((o.sens || 0) & 2 ? false : true) === F.g; /* charnières à gauche, vu de ce côté */
  const nb = Math.max(1, i.v), w = (l - 2 * cadre) / nb;
  for (let k = 0; k < nb; k++) {
    const vx = x + cadre + k * w, vy = y + cadre, vh = h - cadre - (o.al > 0 ? cadre : 1);
    if (i.vitre) {
      const b = i.atelier ? 2 : Math.min(5, w / 8); g.fillStyle = "#b9dcec"; g.fillRect(vx + b, vy + b, w - 2 * b, vh - 2 * b); g.strokeRect(vx, vy, w, vh); g.strokeRect(vx + b, vy + b, w - 2 * b, vh - 2 * b);
      g.strokeStyle = "#ffffff"; g.lineWidth = 2 * px; trait(g, vx + w * 0.22, vy + vh * 0.32, vx + w * 0.45, vy + vh * 0.12); g.strokeStyle = "#4b535c"; g.lineWidth = 1.2 * px;
      if (i.atelier) { g.fillStyle = o.c || "#33383e"; for (let q = 1; q < 3; q++) g.fillRect(vx, vy + (vh * q) / 3 - 1, w, 2); }
    } else { g.strokeRect(vx, vy, w, vh); g.strokeRect(vx + w * 0.18, vy + vh * 0.08, w * 0.64, vh * 0.36); g.strokeRect(vx + w * 0.18, vy + vh * 0.55, w * 0.64, vh * 0.34); }
  }
  if (i.rendu === "battant" || i.rendu === "galandage" || i.rendu === "fenetre") {
    const pz = i.vitre && o.al > 0 ? o.al + h / 2 : Math.min(105, h * 0.55), hx = nb === 1 ? (gauche ? x + l - cadre - 7 : x + cadre + 7) : x + l / 2;
    g.fillStyle = "#6b7178"; (nb === 2 ? [hx - 6, hx + 6] : [hx]).forEach((q) => g.fillRect(q - 1.5, -pz - 7, 3, 14));
  }
}
function dessinerObjet(g, ch, px) {
  const { o, c, x, l, h } = ch, y = -(ch.z + h), f = c.forme, coul = o.c1 || c.c1 || "#b9b2a4", bord = "#2b333c";
  g.lineWidth = 1.2 * px; g.strokeStyle = bord;
  if (ch.petit) {
    g.fillStyle = "#ffffff"; g.fillRect(x, y, l, h); g.strokeRect(x, y, l, h);
    const cx = x + l / 2, cy = y + h / 2, r = Math.min(l, h);
    g.fillStyle = bord;
    if (f === "prise") { const nb = l > h * 1.5 ? 2 : 1; for (let k = 0; k < nb; k++) { const px2 = x + (l / nb) * (k + 0.5); [-1, 1].forEach((s) => { g.beginPath(); g.arc(px2 + s * r * 0.18, cy, r * 0.09, 0, 7); g.fill(); }); g.beginPath(); g.arc(px2, cy, r * 0.38, 0, 7); g.stroke(); } }
    else if (f === "interrupteur") { g.strokeRect(cx - l * 0.28, cy - h * 0.34, l * 0.56, h * 0.68); g.fillRect(cx - l * 0.28, cy - h * 0.34, l * 0.56, h * 0.26); }
    else { g.font = `700 ${r * 0.55}px ${POLICE}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(f === "rj45" ? "RJ" : f === "priseTv" ? "TV" : "IV", cx, cy); }
    return;
  }
  if (f === "applique" || f === "lanterne") {
    const cx = x + l / 2, cy = y + h / 2, r = Math.min(l, h) * 0.32; g.fillStyle = "#ffe7a3"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke();
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; trait(g, cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 1.35, cx + Math.cos(a) * r * 2, cy + Math.sin(a) * r * 2); }
    return;
  }
  g.globalAlpha = 0.86; g.fillStyle = coul;
  if (f === "miroirRond") { g.beginPath(); g.arc(x + l / 2, y + h / 2, Math.min(l, h) / 2, 0, 7); g.fill(); g.globalAlpha = 1; g.stroke(); return; }
  g.fillRect(x, y, l, h); g.globalAlpha = 1; g.strokeRect(x, y, l, h);
  if (f === "radiateur") { const k = Math.max(3, Math.round(l / 9)); for (let q = 1; q < k; q++) trait(g, x + (l * q) / k, y + 3, x + (l * q) / k, y + h - 3); return; }
  if (f === "tableau" || f === "miroir") { const b = Math.min(5, l / 8, h / 8); g.strokeRect(x + b, y + b, l - 2 * b, h - 2 * b); if (f === "miroir") trait(g, x + l * 0.25, y + h * 0.35, x + l * 0.55, y + h * 0.15); if (f === "miroir") return; }
  const t = 11 * px; g.font = `600 ${t}px ${POLICE}`; g.textAlign = "center"; g.textBaseline = "middle";
  let lignes = [c.nom]; if (g.measureText(c.nom).width > l - 6 * px) { const mots = c.nom.split(" "), k = Math.ceil(mots.length / 2); if (mots.length > 1) lignes = [mots.slice(0, k).join(" "), mots.slice(k).join(" ")]; }
  if (lignes.every((s) => g.measureText(s).width <= l - 4 * px) && h > t * 1.2 * lignes.length) { g.fillStyle = sombre(coul) ? "#ffffff" : "#1d2731"; lignes.forEach((s, k) => g.fillText(s, x + l / 2, y + h / 2 + (k - (lignes.length - 1) / 2) * t * 1.15)); }
}
function lisse(g, P) {
  g.beginPath(); g.moveTo(P[0][0], P[0][1]);
  if (P.length < 3) g.lineTo(P[P.length - 1][0] + 0.01, P[P.length - 1][1]);
  else { for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(P[P.length - 1][0], P[P.length - 1][1]); }
  g.stroke();
}
/* px : taille en cm d’un point d’écran (0 pour l’image collée sur le mur : tout à l’échelle). */
function dessinerNote(g, e, u0, px) {
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  if (e.t === "trait" && e.pts.length) { g.strokeStyle = e.c; g.lineWidth = Math.max(e.e, 1.3 * px); lisse(g, e.pts.map(([u, z]) => [u - u0, -z])); }
  else if (e.t === "texte") {
    const t = e.s * 1.4, L = String(e.txt).split("\n"); g.font = `600 ${t}px ${POLICE}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = e.c;
    g.strokeStyle = sombre(e.c) ? "rgba(255,255,255,.7)" : "rgba(0,0,0,.45)"; g.lineWidth = t * 0.12;
    L.forEach((s, k) => { const y = -e.z + (k - (L.length - 1) / 2) * t * 1.1; g.strokeText(s, e.u - u0, y); g.fillText(s, e.u - u0, y); });
  } else if (e.t === "cote") {
    const x1 = e.u1 - u0, y1 = -e.z1, x2 = e.u2 - u0, y2 = -e.z2, d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d, ny = (x2 - x1) / d, b = Math.max(4, 6 * px);
    g.strokeStyle = "#1d2731"; g.lineWidth = Math.max(0.8, 1.5 * px); trait(g, x1, y1, x2, y2); trait(g, x1 - nx * b, y1 - ny * b, x1 + nx * b, y1 + ny * b); trait(g, x2 - nx * b, y2 - ny * b, x2 + nx * b, y2 + ny * b);
    etiquette(g, enMetres(d), (x1 + x2) / 2, (y1 + y2) / 2, 1, px ? { taille: 12 * px } : { taille: 9 });
  }
  g.restore();
}

/* Règle : ox, oy = position (cm) des graduations ; en bas (horizontale) et à gauche (verticale). */
function dessinerRegle(g, F, px) {
  const yb = 16 + 4 * px, xg = -16 - 4 * px;
  g.strokeStyle = "#59636d"; g.fillStyle = "#59636d"; g.lineWidth = px; g.font = `600 ${11 * px}px ${POLICE}`;
  trait(g, 0, yb, F.l, yb); trait(g, xg, 0, xg, -F.h);
  for (let v = 0; v <= F.l + 0.01; v += 10) { const m = v % 100 === 0; trait(g, v, yb, v, yb + (m ? 9 : 4) * px); if (m) { g.textAlign = "center"; g.textBaseline = "top"; g.fillText(v / 100 + " m", v, yb + 11 * px); } }
  for (let v = 0; v <= F.h + 0.01; v += 10) { const m = v % 100 === 0; trait(g, xg, -v, xg - (m ? 9 : 4) * px, -v); if (m) { g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(v / 100 + " m", xg - 11 * px, -v); } }
}

/* Dessine le mur de face. Le contexte doit être en centimètres : point (0, 0) = coin en bas à gauche de la face visible,
   x vers la droite, y vers le BAS (la hauteur z est donc à y = -z). La face va de x = 0 à faceDe(...).l.
   Prévoir autour : à gauche 60*px cm, dessous 45*px cm, au-dessus 12 cm, à droite 12 cm.
   o = { notes, objets, regle (vrais par défaut), p (projet, pour la couleur de façade), px (cm d’un point d’écran) }. */
export function dessinerMur(g, n, A, m, cote, o = {}) {
  const F = faceDe(A, m, cote, n), px = o.px || Math.max(F.l, F.h) / 700;
  const choisie = m["m" + cote] || (F.piece ? murDe(F.piece) : o.p ? facadeDe(o.p) : "");
  g.save(); g.lineCap = "butt"; g.setLineDash([]);
  /* murs de côté, sol, plafond */
  g.fillStyle = "#9aa1a8"; g.fillRect(-10, -F.h - (F.piece ? 10 : 0), 10, F.h + (F.piece ? 10 : 0)); g.fillRect(F.l, -F.h - (F.piece ? 10 : 0), 10, F.h + (F.piece ? 10 : 0));
  g.fillStyle = choisie ? couleurDe(choisie) : "#e9e4d8"; g.fillRect(0, -F.h, F.l, F.h);
  g.fillStyle = F.piece ? "#8a6d4f" : "#7d8a5f"; g.fillRect(-10, 0, F.l + 20, 14);
  if (F.piece) { g.fillStyle = "#9aa1a8"; g.fillRect(0, -F.h - 10, F.l, 10); }
  g.strokeStyle = "#2b333c"; g.lineWidth = 1.5 * px; g.strokeRect(0, -F.h, F.l, F.h);
  const L = choses(n, m, F);
  g.save(); g.beginPath(); g.rect(-10, -F.h - 10, F.l + 20, F.h + 24); g.clip();
  L.forEach((c) => { if (c.genre === "ouv") dessinerOuverture(g, c, F, px); else if (o.objets !== false) dessinerObjet(g, c, px); });
  g.restore();
  if (o.notes !== false) notesDe(m, cote).forEach((e) => dessinerNote(g, e, F.u0, px));
  if (o.regle !== false) dessinerRegle(g, F, px);
  g.restore();
  return F;
}

/* Image transparente des seules notes, à coller sur le mur en relief. Elle couvre u de u0 à u0 + longueur
   (bord gauche vu de ce côté) et z de 0 à hauteur. */
export function toileNotes(m, cote, longueur, hauteur, u0 = 0) {
  const L = notesDe(m, cote); if (!L.length || !(longueur > 0) || !(hauteur > 0)) return null;
  const k = Math.min(4, 2048 / longueur), cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(longueur * k)); cv.height = Math.max(1, Math.round(hauteur * k));
  const g = cv.getContext("2d"); g.scale(k, k); g.translate(0, hauteur);
  L.forEach((e) => dessinerNote(g, e, u0, 0));
  return cv;
}

/* ---------- la page ---------- */
let styleMis = false;
function style() {
  if (styleMis) return; styleMis = true;
  const s = document.createElement("style");
  s.textContent = `
.mur-page>.corps{padding:0;overflow:hidden;display:flex;flex-direction:column}
.mur-page>.corps>*{max-width:none;margin:0;min-width:0}
.mur-haut{display:flex;flex-wrap:wrap;flex:none;padding:6px 2px 0 6px}
.mur-haut .bt{flex:1 1 auto;min-height:44px;margin:0 4px 6px 0;padding:4px 10px;font-size:14.5px}
.mur-scene{flex:1;position:relative;min-height:120px;overflow:hidden;background:#eef0ec}
.mur-scene canvas{position:absolute;top:0;left:0;width:100%;height:100%;touch-action:none;display:block}
.mur-scene .mur-voir{position:absolute;right:8px;top:8px;min-height:44px;padding:4px 12px;font-size:14.5px}
.mur-bas{flex:none;display:flex;flex-direction:column;background:var(--carte);border-top:1.5px solid var(--bord);padding:6px;max-height:58%;overflow-y:auto}
.mur-bas>*{flex:none}
.mur-outils,.mur-ep{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
.mur-outils .bt,.mur-ep .bt{min-height:46px;padding:4px}
.mur-coul{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:6px}
.mur-coul button{height:44px;border-radius:10px;border:2px solid var(--bord)}
.mur-coul button.on{border:4px solid var(--accent);box-shadow:inset 0 0 0 3px var(--carte)}
.mur-contexte{margin-bottom:6px}
.mur-contexte p{margin:0 0 6px;font-size:14.5px;color:var(--doux);text-align:center}
.mur-contexte .mur-ep{margin-bottom:0}
.mur-titre{display:flex;align-items:center}
.mur-titre b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mur-titre .bt{min-height:44px;padding:4px 10px;margin-left:6px;font-size:14.5px}
.mur-contexte .lig{min-height:50px;font-size:14.5px;line-height:1.2}
@media (orientation:landscape) and (max-height:560px){
.mur-page>header{padding-top:4px;padding-bottom:4px}
.mur-page>.corps{display:grid;grid-template-columns:minmax(0,1fr) 300px;grid-template-rows:auto minmax(0,1fr)}
.mur-haut{grid-column:1/3}
.mur-scene{grid-column:1;grid-row:2;min-height:0}
.mur-bas{grid-column:2;grid-row:2;max-height:none;min-height:0;border-top:0;border-left:1.5px solid var(--bord)}
.mur-outils{order:-1;margin-bottom:6px}
.mur-contexte{margin-bottom:0}
}`;
  document.head.append(s);
}

function simplifier(P, tol) {
  if (P.length < 3) return P;
  const [a, b] = [P[0], P[P.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  let max = 0, k = 0;
  for (let i = 1; i < P.length - 1; i++) { const d = L > 0.01 ? Math.abs((P[i][0] - a[0]) * dy - (P[i][1] - a[1]) * dx) / L : Math.hypot(P[i][0] - a[0], P[i][1] - a[1]); if (d > max) { max = d; k = i; } }
  if (max <= tol) return [a, b];
  return simplifier(P.slice(0, k + 1), tol).slice(0, -1).concat(simplifier(P.slice(k), tol));
}
const distSeg = (x, y, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy, t = L ? clamp(((x - x1) * dx + (y - y1) * dy) / L, 0, 1) : 0; return Math.hypot(x - x1 - t * dx, y - y1 - t * dy); };

export function ouvrirMur(U, mur, cote = "g") {
  style();
  const app = U.app, iniv = app.i, id = mur.id, h = U.h;
  const niv = () => app.p.niveaux[iniv], an = () => app.An[iniv], leMur = () => niv().murs.find((q) => q.id === id), face = () => faceDe(an(), leMur(), cote, niv());
  if (!leMur()) return null;
  let outil = "deplacer", coul = COULEURS[0][0], epais = EPAISSEURS[1][0], taille = "15";
  let sel = null, geste = null, pince = null, apercu = null, auto = true, k = 1, tx = 0, ty = 0, W = 0, H = 0, dpr = 1;
  const doigts = new Map();
  const cv = h("canvas", { "aria-label": "Le mur vu de face" }), g = cv.getContext("2d");
  const titre = () => { const q = face().piece; return q ? "Mur : " + nomPiece(q) : "Façade"; };
  const haut = h("div", { class: "mur-haut" }), contexte = h("div", { class: "mur-contexte" }), outils = h("div", { class: "mur-outils" });
  const scene = h("div", { class: "mur-scene" }, cv, U.bt("Tout voir", () => { auto = true; cadrer(); dessiner(); }, "mur-voir"));
  let obs = null, P = null;
  P = U.page(titre(), (corps) => { corps.append(haut, scene, h("div", { class: "mur-bas" }, contexte, outils)); }, { fin: () => { if (obs) obs.disconnect(); } });
  P.el.classList.add("mur-page");

  /* ----- repères ----- */
  const versCm = (sx, sy) => [(sx - tx) / k, (ty - sy) / k]; /* écran → [x depuis le bord gauche, z] */
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const borne = (c) => { const F = face(); return [clamp(c[0], 0, F.l), clamp(c[1], 0, F.h)]; };
  function cadrer() {
    const F = face(), mg = 46, md = 14, mh = 58, mb = 32;
    k = Math.max(0.05, Math.min((W - mg - md) / (F.l + 20), (H - mh - mb) / (F.h + 26)));
    tx = mg + (W - mg - md - F.l * k) / 2; ty = mh + (H - mh - mb + (F.h - 16) * k) / 2;
  }
  function tailler() {
    const r = scene.getBoundingClientRect(); if (!r.width || !r.height) return;
    W = r.width; H = r.height; dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (auto) cadrer(); else { const c = choisie(); if (c) { const bas = ty - c.z * k, x = tx + c.x * k; if (bas > H - 30) ty -= bas - (H - 30); if (x > W - 20) tx -= x - (W - 20); } }
    dessiner();
  }

  /* ----- choses choisies ----- */
  const liste = () => choses(niv(), leMur(), face());
  const choisie = () => (sel ? (sel.genre === "note" ? null : liste().find((c) => c.genre === sel.genre && c.o.id === sel.id) || null) : null);
  function boiteTexte(e) { g.save(); g.font = `600 ${e.s * 1.4}px ${POLICE}`; const L = String(e.txt).split("\n"), w = Math.max(...L.map((s) => g.measureText(s).width)); g.restore(); return { x: e.u - face().u0, z: e.z, w, h: L.length * e.s * 1.55 }; }
  function noteSous(c, seulTexte) {
    const u0 = face().u0, tol = 14 / k, L = notesDe(leMur(), cote);
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i];
      if (e.t === "texte") { const b = boiteTexte(e); if (Math.abs(c[0] - b.x) <= Math.max(b.w / 2, tol) && Math.abs(c[1] - b.z) <= Math.max(b.h / 2, tol)) return i; }
      else if (seulTexte) continue;
      else if (e.t === "cote") { if (distSeg(c[0], c[1], e.u1 - u0, e.z1, e.u2 - u0, e.z2) <= tol || Math.hypot(c[0] - (e.u1 + e.u2) / 2 + u0, c[1] - (e.z1 + e.z2) / 2) <= tol * 2) return i; }
      else for (let j = 0; j < e.pts.length; j++) { const a = e.pts[j], b = e.pts[j + 1] || a; if (distSeg(c[0], c[1], a[0] - u0, a[1], b[0] - u0, b[1]) <= Math.max(tol, e.e / 2)) return i; }
    }
    return -1;
  }
  function choseSous(c) {
    const m = 22 / k; let mieux = null, note = 1e18;
    liste().forEach((q) => {
      const dx = Math.max(q.x - c[0], 0, c[0] - q.x - q.l), dz = Math.max(q.z - c[1], 0, c[1] - q.z - q.h);
      /* les petits objets se touchent plus largement que leur taille */
      const ex = Math.max(0, m - q.l / 2), ez = Math.max(0, m - q.h / 2); if (dx > ex || dz > ez) return;
      const v = (dx + dz > 0 ? 1e8 : 0) + q.l * q.h + (q.genre === "ouv" ? 0.5 : 0); if (v < note) { note = v; mieux = q; }
    });
    return mieux;
  }
  /* placer : distance du bord gauche de la face et hauteur du bas, en cm */
  function placer(q, gauche, bas) {
    const F = face(), o = q.o;
    if (q.genre === "ouv") {
      const min = Math.max(0, -F.u0), max = Math.min(F.l - o.l, F.L - F.u0 - o.l);
      if (gauche != null && max >= min) { const uc = F.u0 + clamp(gauche, min, max) + o.l / 2; o.t = r1(F.g ? uc : F.L - uc); }
      if (bas != null) o.al = r1(clamp(bas, 0, Math.max(0, F.h - o.h)));
    } else {
      if (gauche != null) { const du = (F.l >= q.l ? clamp(gauche, 0, F.l - q.l) : gauche) - q.x; o.x = r1(o.x + F.sens * F.d[0] * du); o.y = r1(o.y + F.sens * F.d[1] * du); }
      if (bas != null) o.alt = r1(clamp(bas, 0, Math.max(0, F.h - o.h)));
    }
  }

  /* ----- dessin de l’écran ----- */
  function regles(F) {
    g.save(); g.fillStyle = "rgba(255,253,248,.93)"; g.fillRect(0, 0, 36, H); g.fillRect(0, H - 22, W, 22);
    g.strokeStyle = "#59636d"; g.fillStyle = "#1d2731"; g.lineWidth = 1; g.font = `600 11px ${POLICE}`;
    const pas = k >= 6 ? 1 : 10, lib = k >= 2.6 ? 10 : k >= 1.1 ? 50 : 100;
    const nom = (v) => (v % 100 === 0 || lib === 50 ? nombre(v / 100, v % 100 ? 1 : 0) + " m" : String(v % 100));
    for (let v = 0; v <= F.l; v += pas) { const x = tx + v * k; if (x < 36 || x > W) continue; const t = v % 100 === 0 ? 10 : v % 10 === 0 ? 6 : 3; trait(g, x, H - 22, x, H - 22 + t); if (v % lib === 0) { g.textAlign = "center"; g.textBaseline = "bottom"; g.fillText(nom(v), x, H - 1); } }
    for (let v = 0; v <= F.h; v += pas) { const y = ty - v * k; if (y < 0 || y > H - 22) continue; const t = v % 100 === 0 ? 10 : v % 10 === 0 ? 6 : 3; trait(g, 36, y, 36 - t, y); if (v % lib === 0) { g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(nom(v), 2, y); } }
    g.restore();
  }
  function guides(c) { /* en points d’écran */
    const F = face(), X = (v) => tx + v * k, Y = (z) => ty - z * k, ym = clamp(Y(c.z + c.h / 2), 70, H - 44), xm = clamp(X(c.x + c.l / 2), 74, W - 40);
    g.save(); g.strokeStyle = "#b4501a"; g.lineWidth = 1.5; g.setLineDash([5, 4]);
    trait(g, X(0), ym, X(c.x), ym); trait(g, X(c.x + c.l), ym, X(F.l), ym); trait(g, xm, Y(0), xm, Y(c.z));
    g.setLineDash([]); g.strokeRect(X(c.x), Y(c.z + c.h), c.l * k, c.h * k);
    const o = { taille: 13, coul: "#8a3a0c" };
    etiquette(g, enCm(c.x), clamp((X(0) + X(c.x)) / 2, 62, W - 30), ym - 12, 1, o);
    etiquette(g, enCm(F.l - c.x - c.l), clamp((X(c.x + c.l) + X(F.l)) / 2, 62, W - 30), ym + 12, 1, o);
    etiquette(g, enCm(c.z), xm, clamp((Y(0) + Y(c.z)) / 2, 84, H - 32), 1, o);
    g.restore();
  }
  function dessiner() {
    if (!W || !leMur()) return;
    const F = face();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#eef0ec"; g.fillRect(0, 0, W, H);
    g.save(); g.translate(tx, ty); g.scale(k, k);
    dessinerMur(g, niv(), an(), leMur(), cote, { p: app.p, px: 1 / k, regle: false });
    if (apercu) dessinerNote(g, apercu, F.u0, 1 / k);
    g.restore();
    /* les prises et interrupteurs sont minuscules à l’échelle : un rond aide à les trouver */
    g.save(); g.strokeStyle = "#b4501a"; g.lineWidth = 1.5; g.setLineDash([3, 3]);
    liste().forEach((q) => { if (q.petit && Math.max(q.l, q.h) * k < 22) { g.beginPath(); g.arc(tx + (q.x + q.l / 2) * k, ty - (q.z + q.h / 2) * k, 12, 0, 7); g.stroke(); } });
    g.restore();
    regles(F);
    const c = choisie(); if (c && outil === "deplacer") guides(c);
    if (sel && sel.genre === "note") { const e = notesDe(leMur(), cote)[sel.i]; if (e && e.t === "texte") { const b = boiteTexte(e); g.strokeStyle = "#b4501a"; g.lineWidth = 2; g.strokeRect(tx + (b.x - b.w / 2) * k - 4, ty - (b.z + b.h / 2) * k - 4, b.w * k + 8, b.h * k + 8); } }
    if (geste && geste.loupe && geste.bouge) loupe(geste.ecran);
  }
  function loupe([x, y]) {
    const R = 54, X = x < W / 2 ? W - R - 10 : R + 10, Y = y < 2 * R + 80 && Math.abs(x - X) < R * 2 ? H - R - 30 : R + 60, z = 2;
    g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.fillStyle = "#eef0ec"; g.fill(); g.clip(); g.drawImage(cv, (x - R / z) * dpr, (y - R / z) * dpr, ((2 * R) / z) * dpr, ((2 * R) / z) * dpr, X - R, Y - R, 2 * R, 2 * R); g.restore();
    g.save(); g.strokeStyle = "#b4501a"; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, R, 0, 7); g.stroke(); g.lineWidth = 1; trait(g, X - 8, Y, X + 8, Y); trait(g, X, Y - 8, X, Y + 8); g.restore();
  }

  /* ----- enregistrement ----- */
  function valider() { app.i = iniv; app.valider(); if (!leMur()) { P.fermer(); return; } panneau(); dessiner(); }
  function ajouter(e) { const m = leMur(); m.notes = m.notes || { g: [], d: [] }; (m.notes[cote] = m.notes[cote] || []).push(e); valider(); }
  function enleverNote(i) { const m = leMur(); m.notes[cote].splice(i, 1); if (!aDesNotes(m)) delete m.notes; }

  /* ----- commandes ----- */
  const AIDES = { deplacer: "Touchez une chose, puis glissez-la.", crayon: "Dessinez avec le doigt. Deux doigts pour zoomer.", texte: "Touchez l’endroit où écrire.", mesure: "Glissez d’un point à un autre.", gomme: "Touchez ce qu’il faut effacer.", poser: "Touchez le mur à l’endroit voulu." };
  const OUTILS = [["deplacer", "Déplacer"], ["crayon", "Crayon"], ["texte", "Texte"], ["mesure", "Mesure"], ["gomme", "Gomme"], ["poser", "Poser ici…"]];
  function prendre(o) { outil = o; sel = null; apercu = null; barre(); panneau(); dessiner(); U.voix.dire(AIDES[o]); }
  function barre() { outils.replaceChildren(...OUTILS.map(([c, t]) => U.bt(t, () => prendre(c), outil === c ? "on p" : ""))); }
  function entete() {
    P.el.querySelector("h1").textContent = titre();
    const autre = cote === "g" ? "d" : "g";
    haut.replaceChildren(...[
      an().cotes[id + autre] ? U.bt("Autre côté", () => { cote = autre; sel = null; auto = true; entete(); panneau(); cadrer(); dessiner(); }) : null,
      U.bt("Annuler", annuler), U.bt("Image", image), U.bt("Effacer mes notes", effacer),
    ].filter(Boolean));
  }
  function annuler() {
    if (!(app.pos > 0)) { U.dire("Rien à annuler."); return; }
    app.retour(-1); app.i = iniv; sel = null;
    if (!leMur()) { P.fermer(); return; }
    app.maj(); panneau(); dessiner();
  }
  async function effacer() {
    if (!notesDe(leMur(), cote).length) { U.dire("Il n’y a rien d’écrit de ce côté."); return; }
    if (!(await U.confirmer("Effacer mes notes ?", "Les dessins, les textes et les mesures de ce côté du mur seront effacés.", "Effacer"))) return;
    const m = leMur(); m.notes[cote] = []; if (!aDesNotes(m)) delete m.notes; sel = null; valider();
  }
  function image() {
    const F = face(), e = Math.min(5, 1600 / (F.l + 20)), px = 1.8 / e, mg = 62 * px + 10, md = 20, mh = 24 * px + 16, mb = 36 * px + 20;
    const c = h("canvas"); c.width = Math.round((F.l + mg + md) * e); c.height = Math.round((F.h + mh + mb) * e);
    const q = c.getContext("2d"); q.fillStyle = "#ffffff"; q.fillRect(0, 0, c.width, c.height);
    q.scale(e, e); q.translate(mg, mh + F.h);
    dessinerMur(q, niv(), an(), leMur(), cote, { p: app.p, px });
    q.fillStyle = "#1d2731"; q.font = `700 ${14 * px}px ${POLICE}`; q.textAlign = "left"; q.textBaseline = "middle";
    q.fillText(`${titre()}, ${enMetres(F.l)} sur ${enMetres(F.h)}`, 0, -F.h - mh / 2 - 6);
    c.toBlob((b) => { if (b) U.livrer(b, titre().replace(" :", "") + ".png", "partager"); else U.dire("Image impossible sur cet appareil."); }, "image/png");
  }

  /* ----- panneau sous le mur ----- */
  function reglage(nom, v, fixer) {
    const appliquer = (x) => { const c = choisie(); if (!c || !Number.isFinite(x)) { panneau(); return; } fixer(c, x); valider(); };
    const val = Math.round(v * 10) / 10 || 0;
    return h("div", { class: "lig" }, h("span", {}, nom), h("span", { class: "pas" },
      h("button", { type: "button", "aria-label": nom + " moins", onclick: () => appliquer(Math.round(val) - 1) }, "−"),
      h("input", { type: "text", inputmode: "decimal", "aria-label": nom, value: String(val).replace(".", ","), onchange: (e) => appliquer(U.num(e.target.value)) }),
      h("button", { type: "button", "aria-label": nom + " plus", onclick: () => appliquer(Math.round(val) + 1) }, "+"), h("small", {}, "cm")));
  }
  function panneau() {
    const c = choisie();
    if (outil === "deplacer" && c) {
      contexte.replaceChildren(
        h("div", { class: "mur-titre" }, h("b", {}, c.genre === "ouv" ? c.i.nom : c.c.nom),
          U.bt("Enlever", () => { const n = niv(), L = c.genre === "ouv" ? "ouv" : "meubles"; n[L] = n[L].filter((x) => x.id !== c.o.id); sel = null; valider(); U.dire("Enlevé. « Annuler » le remet."); }, "mal"),
          U.bt("Fermer", () => { sel = null; panneau(); dessiner(); })),
        reglage("Distance au bord gauche", c.x, (q, x) => placer(q, x, null)),
        reglage("Hauteur du bas", c.z, (q, z) => placer(q, null, z)));
      return;
    }
    const L = [h("p", {}, AIDES[outil])];
    if (outil === "crayon" || outil === "texte") L.push(h("div", { class: "mur-coul" }, COULEURS.map(([v, nom]) => h("button", { type: "button", class: v === coul ? "on" : "", style: "background:" + v, "aria-label": nom, title: nom, onclick: () => { coul = v; panneau(); } }))));
    if (outil === "crayon") L.push(h("div", { class: "mur-ep" }, EPAISSEURS.map(([v, nom]) => U.bt(nom, () => { epais = v; panneau(); }, v === epais ? "on" : ""))));
    contexte.replaceChildren(...L);
  }

  /* ----- texte et pose d’objets ----- */
  async function ecrire(c) {
    const i = noteSous(c, true), ancien = i >= 0 ? leMur().notes[cote][i] : null;
    const r = await U.demander(ancien ? "Changer le texte" : "Écrire sur le mur", [{ k: "t", nom: "Texte", long: 1, v: ancien ? ancien.txt : "" }, { k: "s", nom: "Taille des lettres", choix: [["8", "Petites (8 cm)"], ["15", "Moyennes (15 cm)"], ["30", "Grandes (30 cm)"]], v: ancien ? String(ancien.s) : taille }], ancien ? "Changer" : "Écrire");
    if (!r) return;
    taille = r.s;
    if (ancien) { if (r.t) Object.assign(ancien, { txt: r.t, s: +r.s, c: coul }); else enleverNote(i); valider(); return; }
    if (r.t) ajouter({ t: "texte", u: r1(face().u0 + c[0]), z: r1(c[1]), txt: r.t, s: +r.s, c: coul });
  }
  async function poser(c) {
    const type = await U.choixListe("Que poser ici ?", A_POSER);
    if (!type || !leMur()) return;
    const F = face(), m = leMur(), nv = F.normale, o = creerMeuble(type, 0, 0, 0); if (!o) return;
    const gauche = Math.round(F.l >= o.l ? clamp(c[0] - o.l / 2, 0, F.l - o.l) : c[0] - o.l / 2);
    const u = F.u0 + gauche + o.l / 2, s = F.g ? u : F.L - u, recul = m.ep / 2 + o.p / 2;
    o.x = r1(m.x1 + F.d[0] * s + nv[0] * recul); o.y = r1(m.y1 + F.d[1] * s + nv[1] * recul);
    o.r = (Math.round((Math.atan2(-nv[0], nv[1]) * 1800) / Math.PI) / 10 + 360) % 360;
    o.alt = Math.round(clamp(c[1] - o.h / 2, 0, Math.max(0, F.h - o.h)));
    niv().meubles.push(o);
    outil = "deplacer"; sel = { genre: "meuble", id: o.id }; barre(); valider();
  }
  /* accroche une extrémité de mesure aux bords du mur et des choses */
  function accroche(c) {
    const F = face(), X = [0, F.l], Z = [0, F.h], t = 10 / k;
    liste().forEach((q) => { X.push(q.x, q.x + q.l); Z.push(q.z, q.z + q.h); });
    const pres = (v, L) => L.reduce((b, w) => (Math.abs(w - v) < Math.abs(b - v) && Math.abs(w - v) <= t ? w : b), Math.round(v));
    const b = borne(c); return [pres(b[0], X), pres(b[1], Z)];
  }

  /* ----- gestes ----- */
  function abandonner() {
    const q = geste; geste = null; apercu = null;
    if (q && q.type === "deplacer" && q.bouge && q.avant) Object.assign(q.objet, q.avant);
  }
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* sans capture */ }
    const s = pos(e); doigts.set(e.pointerId, s);
    if (doigts.size === 2) { abandonner(); const [a, b] = [...doigts.values()]; pince = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k, tx, ty }; dessiner(); return; }
    if (doigts.size > 2 || pince) return;
    const c = versCm(...s), u0 = face().u0;
    geste = { id: e.pointerId, depart: s, ecran: s, c, bouge: false, type: outil };
    if (outil === "deplacer") {
      const i = noteSous(c, true);
      if (i >= 0) { const n = leMur().notes[cote][i]; sel = { genre: "note", i }; Object.assign(geste, { objet: n, avant: { u: n.u, z: n.z }, loupe: true }); }
      else {
        const q = choseSous(c);
        if (q) { sel = { genre: q.genre, id: q.o.id }; const o = q.o; Object.assign(geste, { objet: o, chose: q, x0: q.x, z0: q.z, avant: q.genre === "ouv" ? { t: o.t, al: o.al } : { x: o.x, y: o.y, alt: o.alt }, loupe: true }); }
        else Object.assign(geste, { type: "vue", tx, ty });
      }
    } else if (outil === "crayon") { apercu = { t: "trait", c: coul, e: epais, pts: [[u0 + borne(c)[0], borne(c)[1]]] }; geste.loupe = true; }
    else if (outil === "mesure") { const a = accroche(c); geste.a = a; geste.loupe = true; apercu = { t: "cote", u1: u0 + a[0], z1: a[1], u2: u0 + a[0], z2: a[1] }; }
    else if (outil === "gomme") gommer(c);
    dessiner();
  });
  function gommer(c) { const i = noteSous(c, false); if (i < 0) return; enleverNote(i); geste.efface = true; dessiner(); }
  cv.addEventListener("pointermove", (e) => {
    if (!doigts.has(e.pointerId)) return;
    const s = pos(e); doigts.set(e.pointerId, s);
    if (pince) {
      if (doigts.size < 2) return;
      const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mi = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nk = clamp((pince.k * d) / pince.d, 0.15, 14), r = nk / pince.k;
      k = nk; tx = mi[0] - (pince.m[0] - pince.tx) * r; ty = mi[1] - (pince.m[1] - pince.ty) * r; auto = false; dessiner(); return;
    }
    if (!geste || geste.id !== e.pointerId) return;
    geste.ecran = s;
    const dx = s[0] - geste.depart[0], dy = s[1] - geste.depart[1];
    if (!geste.bouge && Math.hypot(dx, dy) < (geste.type === "crayon" ? 2 : 6)) return;
    geste.bouge = true;
    const c = versCm(...s), u0 = face().u0, t = geste.type;
    if (t === "vue") { tx = geste.tx + dx; ty = geste.ty + dy; auto = false; }
    else if (t === "crayon") { const b = borne(c); apercu.pts.push([u0 + b[0], b[1]]); }
    else if (t === "mesure") {
      const b = accroche(c), a = geste.a; if (Math.abs(b[1] - a[1]) * k < 8) b[1] = a[1]; if (Math.abs(b[0] - a[0]) * k < 8) b[0] = a[0];
      apercu.u2 = u0 + b[0]; apercu.z2 = b[1];
    } else if (t === "gomme") gommer(c);
    else if (t === "deplacer") {
      const ex = dx / k, ez = -dy / k;
      if (sel && sel.genre === "note") { const F = face(), b = borne([geste.avant.u - u0 + ex, geste.avant.z + ez]); geste.objet.u = r1(F.u0 + Math.round(b[0])); geste.objet.z = Math.round(b[1]); }
      else {
        const q = choisie(); if (!q) return;
        /* une porte reste au sol quand on la glisse ; sa hauteur se règle au clavier */
        const porte = q.genre === "ouv" && q.i.fam === "porte";
        placer(q, Math.round(geste.x0 + ex), porte ? null : Math.round(geste.z0 + ez));
        if (!geste.panneau) { geste.panneau = true; }
      }
    }
    dessiner();
  });
  function lacher(e, annule) {
    if (!doigts.has(e.pointerId)) return;
    doigts.delete(e.pointerId);
    if (pince) { if (!doigts.size) pince = null; return; }
    if (!geste || geste.id !== e.pointerId) return;
    if (annule) { abandonner(); dessiner(); return; }
    const q = geste, a = apercu; geste = null; apercu = null;
    if (q.type === "crayon") { ajouter({ t: "trait", c: a.c, e: a.e, pts: simplifier(a.pts, Math.max(0.3, 0.7 / k)).map((p) => [r1(p[0]), r1(p[1])]) }); return; }
    if (q.type === "mesure") { if (Math.hypot(a.u2 - a.u1, a.z2 - a.z1) >= 1 && q.bouge) { ajouter({ t: "cote", u1: r1(a.u1), z1: r1(a.z1), u2: r1(a.u2), z2: r1(a.z2) }); return; } }
    else if (q.type === "gomme") { if (q.efface) { valider(); return; } }
    else if (q.type === "texte") { if (!q.bouge) ecrire(borne(q.c)); }
    else if (q.type === "poser") { if (!q.bouge) poser(borne(q.c)); }
    else if (q.type === "deplacer") { if (q.bouge) { valider(); return; } }
    else if (q.type === "vue" && !q.bouge) sel = null;
    panneau(); dessiner();
  }
  cv.addEventListener("pointerup", (e) => lacher(e, false));
  cv.addEventListener("pointercancel", (e) => lacher(e, true));
  /* sans cela, le « clic » qui suit le toucher refermerait la fenêtre qui vient de s’ouvrir */
  cv.addEventListener("touchend", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  cv.addEventListener("wheel", (e) => { e.preventDefault(); const s = pos(e), nk = clamp(k * Math.exp(-e.deltaY / 500), 0.15, 14), r = nk / k; tx = s[0] - (s[0] - tx) * r; ty = s[1] - (s[1] - ty) * r; k = nk; auto = false; dessiner(); }, { passive: false });

  barre(); entete(); panneau();
  if (window.ResizeObserver) { obs = new ResizeObserver(tailler); obs.observe(scene); }
  tailler();
  if (document.fonts) document.fonts.load("600 14px ArchiTexte").then(dessiner, () => {});
  /* pour les essais automatiques */
  P.vueMur = { ecran: (x, z) => { const r = cv.getBoundingClientRect(); return [r.left + tx + x * k, r.top + ty - z * k]; }, face, liste, get cote() { return cote; }, get echelle() { return k; } };
  return P;
}
