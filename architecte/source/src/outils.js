/* Aménagement automatique, contrôle du projet, quantités et budget, commandes en français. */
import { analyser, boite, calculEsc, chevauche, clamp, coinsObjet, dansPoly, dirMur, dist, infoOuv, lon, nomPiece, normaliser, nouveauNiveau, projSeg, r1, surfaces, TYPES_PIECE, uid, SOL_DEFAUT, dimsPiece, dimPiece, rectsToit, monteeToit } from "./modele.js";
import { CATALOGUE } from "./meubles.js";
import { SOLS, MURS } from "./matieres.js";
let catPlus = null;
export const brancherCat = (f) => (catPlus = f);
export const cat = (id) => CATALOGUE.find((c) => c.id === id) || (catPlus && catPlus(id)) || undefined;
export const sansAcc = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ");
export function creerMeuble(type, x, y, r = 0) { const c = cat(type); if (!c) return null; return { id: uid(), type, x: r1(x), y: r1(y), r, l: c.l, p: c.p, h: c.h, alt: c.alt || 0, c1: c.c1, c2: c.c2 }; }
const rot = (nx, ny) => { let a = (Math.atan2(-nx, ny) * 180) / Math.PI; a = Math.round(a * 10) / 10; return (a + 360) % 360; };
export const avant = (o) => { const a = ((o.r || 0) * Math.PI) / 180; return [-Math.sin(a), Math.cos(a)]; };
/* Colle un objet au mur le plus proche si le mur est à portée. */
export function collerMur(An, o, portee = 35) {
  let b = null, bd = portee;
  An.pieces.forEach((q) => { if (!dansPoly(q.axe, o.x, o.y)) return; [q.pts, ...q.trous].forEach((P) => P.forEach((p, i) => { const s = P[(i + 1) % P.length], L = dist(p, s); if (L < 5) return; const j = projSeg(o.x, o.y, ...p, ...s), n = [-(s[1] - p[1]) / L, (s[0] - p[0]) / L], e = Math.abs(j.d - o.p / 2); const m = Math.min(e, Math.abs(j.d - Math.min(o.p, o.l) / 2)); if (m < bd) { bd = m; b = { p, s, n, j, L }; } })); });
  if (!b) return false;
  o.r = rot(b.n[0], b.n[1]); const d = [(b.s[0] - b.p[0]) / b.L, (b.s[1] - b.p[1]) / b.L]; let t = b.j.t * b.L;
  if (t < o.l / 2 + 12 && b.L > o.l) t = o.l / 2; else if (b.L - t < o.l / 2 + 12 && b.L > o.l) t = b.L - o.l / 2;
  o.x = r1(b.p[0] + d[0] * t + b.n[0] * (o.p / 2)); o.y = r1(b.p[1] + d[1] * t + b.n[1] * (o.p / 2)); return true;
}
const rect = (x, y, r, l, p) => coinsObjet({ x, y, r, l, p });
const devant = (o, prof) => { const f = avant(o); return rect(o.x + f[0] * (o.p / 2 + prof / 2), o.y + f[1] * (o.p / 2 + prof / 2), o.r, o.l, prof); };
/* zones à laisser libres devant les portes ; fenêtres */
export function zonesPortes(n, prof = 85) { return n.ouv.filter((o) => { const i = infoOuv(o.type); return i.al === 0 && i.rendu !== "vide" ? true : i.rendu === "vide"; }).map((o) => { const m = n.murs.find((q) => q.id === o.mur); if (!m) return null; const d = dirMur(m), x = m.x1 + d[0] * o.t, y = m.y1 + d[1] * o.t; return { o, m, poly: rect(x, y, (Math.atan2(d[1], d[0]) * 180) / Math.PI, o.l, m.ep + 2 * prof) }; }).filter(Boolean); }
const AMENAGE = {
  sejour: [["canape-3", "mur", 90], ["meuble-tv", "face", 40], ["tele", "sur"], ["table-basse", "devant", 45], ["tapis", "sous"], ["table-6", "centre", 0], ["bibliotheque", "mur", 60], ["fauteuil", "mur", 50], ["plante", "coin"], ["lampadaire", "coin"], ["plafonnier", "plafond"]],
  sam: [["table-6", "centre"], ["commode", "mur", 60], ["plante", "coin"], ["suspension", "plafond"]],
  chambre: [["lit-160", "mur", 70, "milieu"], ["chevet", "cote", 1], ["chevet", "cote", -1], ["armoire", "mur", 70], ["commode", "mur", 70], ["fauteuil", "coin"], ["plafonnier", "plafond"]],
  enfant: [["lit-90", "mur", 60], ["bureau-120", "mur", 80], ["chaise-bureau", "devant", -10], ["armoire", "mur", 70], ["tapis", "centre"], ["plafonnier", "plafond"]],
  cuisine: [["evier", "mur", 90, "fenetre"], ["lave-vaisselle", "suite", 90], ["meuble-bas-60", "suite", 90], ["plaque", "suite", 90], ["hotte", "dessus"], ["meuble-bas-60", "suite", 90], ["four-colonne", "suite", 90], ["frigo", "suite", 90], ["meuble-haut-60", "haut"], ["meuble-haut-60", "haut"], ["ilot", "centre", 95], ["plafonnier", "plafond"]],
  bain: [["vasque", "mur", 70], ["baignoire-170", "mur", 55], ["douche-90", "mur", 55], ["seche-serviettes", "mur", 40], ["lave-linge", "mur", 60], ["plafonnier", "plafond"]],
  wc: [["wc", "mur", 55, "milieu"], ["plafonnier", "plafond"]],
  bureau: [["bureau-120", "mur", 90, "fenetre"], ["chaise-bureau", "devant", -10], ["bibliotheque", "mur", 60], ["fauteuil", "coin"], ["plante", "coin"], ["plafonnier", "plafond"]],
  entree: [["console", "mur", 80], ["plafonnier", "plafond"]], couloir: [["plafonnier", "plafond"]], dressing: [["armoire", "mur", 70], ["armoire", "mur", 70], ["commode", "mur", 70], ["plafonnier", "plafond"]],
  buanderie: [["lave-linge", "mur", 70], ["seche-linge", "suite", 70], ["evier", "suite", 70], ["plafonnier", "plafond"]], cellier: [["etagere-metal", "mur", 70], ["etagere-metal", "mur", 70], ["plafonnier", "plafond"]], garage: [["voiture", "centre"], ["etabli", "mur", 60], ["plafonnier", "plafond"]],
};
AMENAGE.salon = AMENAGE.sejour.filter((a) => a[0] !== "table-6"); AMENAGE.piece = AMENAGE.salon; AMENAGE.veranda = [["fauteuil", "mur", 50], ["fauteuil", "mur", 50], ["table-basse", "centre"], ["plante", "coin"], ["plante", "coin"]]; AMENAGE.terrasse = [["salon-jardin", "centre"], ["plante", "coin"]]; AMENAGE.balcon = [["plante", "coin"]];
/* Remplit une pièce avec des meubles bien placés. graine : change la disposition. Renvoie le nombre de meubles posés. */
export function amenager(n, An, q, graine = 1) {
  let g = graine * 7919 + 13; const al = () => ((g = (g * 1103515245 + 12345) % 2147483648) / 2147483648);
  const type = q.etiq.type, liste = AMENAGE[type] || AMENAGE.piece, poses = [], P = q.pts;
  const plein = n.meubles.filter((o) => dansPoly(q.axe, o.x, o.y)); n.meubles = n.meubles.filter((o) => !plein.includes(o) || o.fixe);
  const portes = zonesPortes(n).map((z) => z.poly), corps = plein.filter((o) => o.fixe).map((o) => ({ o, c: coinsObjet(o), z0: o.alt, z1: o.alt + o.h }));
  n.esc.forEach((e) => { if (dansPoly(q.axe, e.x, e.y)) corps.push({ o: e, c: coinsObjet(e), z0: 0, z1: 300 }); });
  const fen = n.ouv.filter((o) => infoOuv(o.type).vitre).map((o) => { const m = n.murs.find((k) => k.id === o.mur), d = dirMur(m); return { o, c: rect(m.x1 + d[0] * o.t, m.y1 + d[1] * o.t, (Math.atan2(d[1], d[0]) * 180) / Math.PI, o.l, m.ep + 60) }; });
  const zones = [];
  const dedans = (c) => c.every(([x, y]) => dansPoly(P, x, y) || [P, ...q.trous].some((R) => R.some((p, i) => projSeg(x, y, ...p, ...R[(i + 1) % R.length]).d < 2))) && !q.trous.some((t) => c.some(([x, y]) => dansPoly(t, x, y)));
  const libre = (o, devantLibre = 0, tol = {}) => {
    const c = coinsObjet(o), z0 = o.alt, z1 = o.alt + o.h; if (!dedans(c)) return false;
    if (z0 < 200 && portes.some((d) => chevauche(c, d, 1))) return false;
    if (!tol.fen && z1 > 95 && fen.some((f) => z1 > (f.o.al || 0) && z0 < f.o.al + f.o.h && chevauche(c, f.c, 1) && !(f.o.al >= z1))) return false;
    if (corps.some((k) => k.o !== tol.ref && k.o.type !== "tapis" && k.z0 < z1 && k.z1 > z0 && chevauche(c, k.c, 1))) return false;
    if (z0 < 130 && zones.some((d) => d.o !== tol.ref && chevauche(c, d.c, 3))) return false;
    if (devantLibre > 0) { const d = devant(o, devantLibre); if (corps.some((k) => k.o !== tol.ref && k.z0 < 130 && k.o.type !== "tapis" && chevauche(d, k.c, 3))) return false; if (!d.every(([x, y]) => dansPoly(q.axe, x, y))) return false; }
    return true;
  };
  const poser = (o, lib = 0) => { poses.push(o); corps.push({ o, c: coinsObjet(o), z0: o.alt, z1: o.alt + o.h }); if (lib > 0) zones.push({ o, c: devant(o, lib) }); n.meubles.push(o); return o; };
  const murs = (o, fn) => { [P, ...q.trous].forEach((R) => R.forEach((p, i) => { const s = R[(i + 1) % R.length], L = dist(p, s); if (L < o.l) return; const d = [(s[0] - p[0]) / L, (s[1] - p[1]) / L], nn = [-d[1], d[0]]; const T = []; for (let t = o.l / 2; t <= L - o.l / 2 + 0.01; t += 10) T.push(t); T.push(L - o.l / 2, L / 2); T.forEach((t) => { o.r = rot(nn[0], nn[1]); o.x = r1(p[0] + d[0] * t + nn[0] * (o.p / 2)); o.y = r1(p[1] + d[1] * t + nn[1] * (o.p / 2)); fn(t, L); }); })); };
  let ref = null, prec = null;
  liste.forEach(([id, mode, lib = 0, pref]) => {
    if (id === "douche-90" && poses.some((o) => o.type === "baignoire-170") && q.aire < 7) return;
    if (id === "baignoire-170" && q.aire < 4.6) return; if (id === "ilot" && q.aire < 14) return; if (id === "table-6" && q.aire < 11) id = "table-4"; if (id === "lit-160" && q.aire < 9.5) id = "lit-140";
    if ((id === "fauteuil" || id === "commode" || id === "bibliotheque") && q.aire < 11) return;
    if (!cat(id)) return; const o = creerMeuble(id, 0, 0); let best = null, bs = -1e9;
    const note = (s) => { if (s > bs) { bs = s; best = { x: o.x, y: o.y, r: o.r }; } };
    if (mode === "mur" || mode === "suite" || mode === "coin") {
      const L0 = mode === "coin" ? 0 : lib;
      murs(o, (t, L) => { if (!libre(o, L0)) return; let s = al() * 60; const bord = Math.min(t - o.l / 2, L - t - o.l / 2);
        if (mode === "suite" && prec) s += 4000 - dist([o.x, o.y], [prec.x, prec.y]) * 4 + (o.r === prec.r ? 100 : 0); else if (mode === "coin") s += 500 - bord * 3; else if (pref === "milieu") s += 300 - Math.abs(t - L / 2) * 2; else s += bord < 5 ? 80 : 40 - Math.min(40, bord / 5);
        if (pref === "fenetre") s += fen.reduce((m, f) => Math.max(m, 400 - dist([o.x, o.y], [(f.c[0][0] + f.c[2][0]) / 2, (f.c[0][1] + f.c[2][1]) / 2])), 0);
        portes.forEach((d) => { s += Math.min(120, dist([o.x, o.y], [(d[0][0] + d[2][0]) / 2, (d[0][1] + d[2][1]) / 2]) / 3); }); note(s); });
    } else if (mode === "face" && ref) { const f = avant(ref); murs(o, () => { const a = avant(o), dx = o.x - ref.x, dy = o.y - ref.y, pr = dx * f[0] + dy * f[1], ec = Math.abs(-dx * f[1] + dy * f[0]); if (a[0] * f[0] + a[1] * f[1] > -0.9 || pr < 150 || !libre(o, 0)) return; note(1000 - ec * 3 - Math.abs(pr - 300)); }); if (!best) murs(o, () => { if (libre(o, lib)) note(al() * 50); }); }
    else if (mode === "sur" && prec) { o.alt = prec.alt + prec.h; o.x = prec.x; o.y = prec.y; o.r = prec.r; o.p = Math.min(o.p, prec.p); const c = cat(prec.type); if (c && prec.type === "meuble-tv") { poser(o); } return; }
    else if (mode === "dessus" && prec) { const k = (prec.p - o.p) / 2, f = avant(prec); o.x = r1(prec.x - f[0] * k); o.y = r1(prec.y - f[1] * k); o.r = prec.r; if (libre(o, 0, { ref: prec })) poser(o); return; }
    else if (mode === "haut") { poses.filter((k) => ["evier", "lave-vaisselle", "meuble-bas-60"].includes(k.type)).forEach((k) => { const f = avant(k), e = (k.p - o.p) / 2; o.r = k.r; o.x = r1(k.x - f[0] * e); o.y = r1(k.y - f[1] * e); if (libre(o, 0, { ref: k })) note(al()); }); }
    else if (mode === "devant" && (ref || prec)) { const k = id === "chaise-bureau" ? prec : ref; if (k) { const f = avant(k), e = k.p / 2 + lib + o.p / 2; o.r = id === "chaise-bureau" ? (k.r + 180) % 360 : k.r; o.x = r1(k.x + f[0] * e); o.y = r1(k.y + f[1] * e); if (dedans(coinsObjet(o)) && !portes.some((d) => chevauche(coinsObjet(o), d, 1)) && !corps.some((c) => c.o !== k && c.z0 < o.h && chevauche(coinsObjet(o), c.c, 1))) note(1); } }
    else if (mode === "sous" && ref) { const f = avant(ref), e = ref.p / 2 + 45; o.r = ref.r; o.x = r1(ref.x + f[0] * e); o.y = r1(ref.y + f[1] * e); if (dedans(coinsObjet(o))) { n.meubles.push(o); poses.push(o); } return; }
    else if (mode === "cote" && ref) { const f = avant(ref), dx = f[1] * lib, dy = -f[0] * lib, e = ref.l / 2 + o.l / 2 + 3, b = (ref.p - o.p) / 2; o.r = ref.r; o.x = r1(ref.x + dx * e - f[0] * b); o.y = r1(ref.y + dy * e - f[1] * b); if (libre(o, 0, { ref, fen: 1 })) poser(o); return; }
    else if (mode === "centre") { const [x0, y0, x1, y1] = boite(P), m = id === "tapis" ? 0 : 55, big = Object.assign({}, o); [0, 90].forEach((r) => { for (let x = x0 + 20; x < x1; x += 20) for (let y = y0 + 20; y < y1; y += 20) { o.x = r1(x); o.y = r1(y); o.r = r; Object.assign(big, { x, y, r, l: o.l + (id === "voiture" ? 60 : m * 1.2), p: o.p + (id === "voiture" ? 20 : m * 1.2) }); if (!libre(o) || !dedans(coinsObjet(big)) || corps.some((c) => c.z0 < 130 && c.o.type !== "tapis" && chevauche(coinsObjet(big), c.c, 2))) continue; let s = 100 - dist([x, y], q.centre) / 4 + al() * 40; if (ref) s += Math.min(200, dist([x, y], [ref.x, ref.y])) / 2; note(s); } }); }
    else if (mode === "plafond") { o.x = r1(q.centre[0]); o.y = r1(q.centre[1]); o.alt = Math.max(150, n.h - o.h); poser(o); return; }
    if (!best) return; Object.assign(o, best); poser(o, mode === "coin" ? 0 : Math.max(0, lib)); if (mode !== "coin" && mode !== "haut") prec = o; if (!ref && (mode === "mur" || mode === "centre")) ref = o;
  });
  return poses.length;
}

/* ---------- contrôle du projet ---------- */
export function controler(p, An) {
  const R = [], S = surfaces(p, An), add = (g, t, src, i, x, y, d) => R.push({ g, t, src: src || "", i, x, y, d: d || "" }), fr = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
  let vit = 0, aDet = false, aTab = false;
  p.niveaux.forEach((n, i) => {
    const A = An[i];
    const acces = new Map(A.pieces.map((q) => [q.id, 0]));
    n.ouv.forEach((o) => { const inf = infoOuv(o.type), a = A.cotes[o.mur + "g"], b = A.cotes[o.mur + "d"], m = n.murs.find((q) => q.id === o.mur), d = dirMur(m), x = m.x1 + d[0] * o.t, y = m.y1 + d[1] * o.t;
      if (o.al === 0) [a, b].forEach((q) => q && acces.set(q.id, acces.get(q.id) + 1));
      if (inf.vitre && (!a || !b)) vit += (o.l * o.h) / 1e4;
      if (inf.fam === "porte" && inf.rendu !== "garage" && o.l < 73) add("alerte", `Porte de ${o.l} cm : passage étroit pour les meubles.`, "Repère courant : 73 à 83 cm", i, x, y);
      else if (inf.fam === "porte" && inf.rendu === "battant" && o.l < 80) add("conseil", `Porte de ${o.l} cm : un fauteuil roulant demande une porte de 80 cm.`, "Accessibilité : 0,77 m de passage utile", i, x, y);
      if (inf.vitre && i > 0 && (!a || !b) && o.al < 90) add("alerte", `Fenêtre à l’étage dont le bas est à ${o.al} cm : prévoir un garde-corps.`, "Code de la construction : protection jusqu’à 1 m", i, x, y);
      if (o.al + o.h > n.h) add("alerte", "Une ouverture est plus haute que le mur.", "", i, x, y);
    });
    A.pieces.forEach((q) => {
      const T = TYPES_PIECE[q.etiq.type] || TYPES_PIECE.piece, nom = nomPiece(q), [x, y] = q.centre; if (T.dehors || T.vide) return;
      if (T.princ && q.aire < 9) add("alerte", `${nom} : ${fr(q.aire)} m², moins de 9 m².`, "Logement décent : une pièce principale d’au moins 9 m²", i, x, y); else if (T.min && q.aire < T.min) add("conseil", `${nom} : ${fr(q.aire)} m², un peu petit (repère ${T.min} m²).`, "", i, x, y);
      const fen = n.ouv.filter((o) => infoOuv(o.type).vitre && (A.cotes[o.mur + "g"] === q) !== (A.cotes[o.mur + "d"] === q) && !(A.cotes[o.mur + "g"] && A.cotes[o.mur + "d"]));
      if (T.princ && !fen.length) add("alerte", `${nom} : aucune fenêtre vers l’extérieur.`, "Logement décent : éclairage naturel", i, x, y);
      else if (T.princ) { const s = fen.reduce((t, o) => t + (o.l * o.h) / 1e4, 0); if (s < q.aire / 8) add("conseil", `${nom} : peu de lumière (${fr(s)} m² de vitrage pour ${fr(q.aire)} m²).`, "Repère courant : un sixième à un huitième de la surface", i, x, y); }
      if (T.humide && !fen.length && !n.meubles.some((o) => o.type === "vmc" && dansPoly(q.axe, o.x, o.y))) add("conseil", `${nom} sans fenêtre : prévoir une bouche d’aération.`, "Ventilation des pièces humides", i, x, y);
      const escIci = n.esc.concat(i ? p.niveaux[i - 1].esc : []).some((e) => dansPoly(q.axe, e.x, e.y));
      if (!acces.get(q.id) && !escIci) add("alerte", `${nom} : aucune porte.`, "", i, x, y);
      if (q.etiq.type === "couloir" || q.etiq.type === "entree") { const D = dimsPiece(q); if (D && Math.min(D.l, D.p) < 90) add("alerte", `${nom} : ${Math.round(Math.min(D.l, D.p))} cm de large.`, "Repère : 90 cm au moins", i, x, y); }
      if (T.hab && n.h < 220) add("alerte", `${nom} : hauteur sous plafond de ${n.h} cm.`, "Logement décent : 2,20 m", i, x, y);
      if (q.etiq.type === "wc") { const D = dimsPiece(q); if (D && Math.min(D.l, D.p) < 80) add("alerte", `${nom} : ${Math.round(Math.min(D.l, D.p))} cm de large, c’est trop serré.`, "Repère : 80 cm au moins", i, x, y); }
    });
    if (i === p.niveaux.length - 1 && p.toit.combles && p.toit.type !== "plat") { const RT = A.contours.flatMap((c) => rectsToit(c, p.toit)), hau = (x, y) => p.toit.pied + monteeToit(RT, p.toit, x, y); n.meubles.forEach((o) => { if (coinsObjet(o).some(([x, y]) => hau(x, y) < o.alt + o.h - 3) && dansPoly(A.contours[0] || [], o.x, o.y)) add("conseil", `${(cat(o.type) || {}).nom || "Meuble"} : trop haut sous la pente du toit.`, "", i, o.x, o.y, o.id); }); }
    const sol = n.meubles.filter((o) => (o.alt || 0) < 100 && o.type !== "tapis" && (cat(o.type) || {}).pose !== "plafond" && o.h > 12), C = sol.map((o) => coinsObjet(o));
    const Z = zonesPortes(n, 60);
    sol.forEach((o, k) => { const nm = (cat(o.type) || {}).nom || "Meuble"; if (Z.some((z) => chevauche(C[k], z.poly, 6))) add("alerte", `${nm} : gêne le passage d’une porte.`, "", i, o.x, o.y, o.id); for (let j = k + 1; j < sol.length; j++) { const b = sol[j]; if (o.alt < b.alt + b.h - 1 && b.alt < o.alt + o.h - 1 && chevauche(C[k], C[j], 6) && !/chaise|tabouret/.test(o.type + b.type)) add("conseil", `${nm} et ${((cat(b.type) || {}).nom || "meuble").toLowerCase()} se touchent.`, "", i, o.x, o.y, o.id); } });
    n.esc.forEach((e) => { const c = calculEsc(e, n.h + (p.niveaux[i + 1] ? p.niveaux[i + 1].dalle : 20)); if (c.blondel < 58 || c.blondel > 66 || c.hm > 21) add("alerte", `Escalier : marches de ${fr(c.hm)} cm de haut et ${fr(c.giron)} cm de profondeur, peu confortable.`, "Formule de Blondel : 2 hauteurs + 1 profondeur entre 60 et 64 cm", i, e.x, e.y); if (e.larg < 80) add("conseil", `Escalier de ${e.larg} cm de large : un peu étroit.`, "Repère : 80 cm au moins", i, e.x, e.y); });
    if (i && !p.niveaux[i - 1].esc.length && A.pieces.length) add("alerte", `Aucun escalier ne monte à « ${n.nom} ».`, "", i - 1);
    n.meubles.forEach((o) => { if (o.type === "detecteur-fumee") aDet = true; if (o.type === "tableau-electrique") aTab = true; });
    n.murs.forEach((m) => { if (m.etat === "demolir" && m.type !== "cloison") add("alerte", "Un mur porteur est prévu à démolir : l’avis d’un professionnel de la structure est indispensable.", "", i, (m.x1 + m.x2) / 2, (m.y1 + m.y2) / 2); });
  });
  if (S.hab > 0) {
    if (vit < S.hab / 6) add("conseil", `Vitrages : ${fr(vit)} m² pour ${fr(S.hab)} m² habitables.`, "Construction neuve : un sixième de la surface habitable"); else add("ok", `Vitrages suffisants : ${fr(vit)} m².`, "Repère du neuf : un sixième de la surface habitable");
    if (!aDet) add("conseil", "Aucun détecteur de fumée posé.", "Obligatoire dans tous les logements : au moins un"); else add("ok", "Détecteur de fumée présent."); void aTab;
  }
  const pc = S.tot, ex = p.surfExist;
  if (ex) { const pl = pc - ex; if (pl > 5) { const u = p.lieu && p.lieu.fiche && p.lieu.fiche.lignes.find((l) => l.l === "Type de zone"), zu = u && /^U/.test(u.v), lim = zu ? 40 : 20; add("alerte", pl > lim || (zu && pl > 20 && pc > 150) ? `Agrandissement d’environ ${fr(pl)} m² : permis de construire.` : `Agrandissement d’environ ${fr(pl)} m² : déclaration préalable de travaux.`, zu ? "Zone urbaine du plan local d’urbanisme : seuil de 40 m²" : "Seuil de 20 m² hors zone urbaine d’un plan local d’urbanisme"); } }
  if (pc > 150) add("alerte", `Surface totale d’environ ${fr(pc)} m² : au-delà de 150 m² de surface de plancher, un architecte est obligatoire pour un permis.`, "Seuil de 150 m²");
  return R.sort((a, b) => ({ alerte: 0, conseil: 1, ok: 2 })[a.g] - { alerte: 0, conseil: 1, ok: 2 }[b.g]);
}

/* ---------- quantités et budget ---------- */
export const PRIX0 = { peinture: ["Peinture des murs", "m²"], plafond: ["Peinture des plafonds", "m²"], sol: ["Revêtement de sol", "m²"], plinthe: ["Plinthes", "m"], cloison: ["Cloisons à construire", "m²"], murext: ["Murs extérieurs à construire", "m²"], demol: ["Murs à démolir", "m²"], porte: ["Portes", ""], fenetre: ["Fenêtres et baies", ""], toit: ["Couverture du toit", "m²"], escalier: ["Escaliers", ""] };
export function quantites(p, An, aireToit) {
  const q = {}; Object.keys(PRIX0).forEach((k) => (q[k] = 0)); const pieces = [], sols = {};
  p.niveaux.forEach((n, i) => {
    const A = An[i];
    A.pieces.forEach((c) => { const T = TYPES_PIECE[c.etiq.type] || {}; if (T.vide) return; const ouv = n.ouv.reduce((t, o) => t + ((A.cotes[o.mur + "g"] === c ? 1 : 0) + (A.cotes[o.mur + "d"] === c ? 1 : 0)) * (o.l * o.h) / 1e4, 0), portes = n.ouv.reduce((t, o) => t + (o.al === 0 ? ((A.cotes[o.mur + "g"] === c ? 1 : 0) + (A.cotes[o.mur + "d"] === c ? 1 : 0)) * o.l / 100 : 0), 0); const m = T.dehors ? 0 : Math.max(0, (c.perim * n.h) / 100 - ouv), pl = T.dehors ? 0 : Math.max(0, c.perim - portes); q.peinture += m; q.plafond += T.dehors ? 0 : c.aire; q.sol += c.aire; q.plinthe += pl; const s = solDe(c); sols[s] = (sols[s] || 0) + c.aire; pieces.push({ nom: nomPiece(c), niv: n.nom, aire: c.aire, murs: m, plinthe: pl, sol: s }); });
    n.murs.forEach((m) => { const s = (lon(m) * (m.h || n.h)) / 1e4; if (m.etat === "demolir") q.demol += s; else if (m.etat === "creer") q[m.type === "ext" ? "murext" : "cloison"] += s; });
    n.ouv.forEach((o) => { const f = infoOuv(o.type); if (f.rendu !== "vide") q[f.fam] += 1; }); q.escalier += n.esc.length;
  });
  q.toit = aireToit || 0; for (const k in q) q[k] = Math.round(q[k] * 10) / 10;
  const M = {}; p.niveaux.forEach((n) => n.meubles.forEach((o) => { const k = o.nom || o.type; M[k] = (M[k] || 0) + 1; }));
  return { q, pieces, sols, meubles: Object.entries(M).map(([t, nb]) => ({ t, nom: (cat(t) || {}).nom || t, nb })).sort((a, b) => a.nom.localeCompare(b.nom)), pots: Math.ceil((q.peinture * 2) / 10 / 10) };
}
const idS = (re, d) => (SOLS.find((s) => re.test(sansAcc(s.nom))) || SOLS[d]).id;
export const solDe = (c) => c.etiq.sol || ({ s: idS(/carrel/, 1), b: idS(/beton/, 2), t: idS(/terrasse|exterieur/, 3) })[SOL_DEFAUT[c.etiq.type]] || idS(/chene|parquet/, 0);
export const murDe = (c) => c.etiq.mur || MURS[0].id;

/* ---------- pièce ajoutée à côté du plan ---------- */
export function ajouterPiece(n, An, type, l, p, nom, cote) {
  const ep = 7, L = l + ep, H = p + ep; let x = -L / 2, y = -H / 2; const pts = n.murs.flatMap((m) => [[m.x1, m.y1], [m.x2, m.y2]]);
  if (pts.length) { const [x0, y0, x1, y1] = boite(pts); const larg = x1 - x0, haut = y1 - y0; if (cote === "gauche") { x = x0 - L; y = y0; } else if (cote === "haut") { x = x0; y = y0 - H; } else if (cote === "bas" || (!cote && larg > haut * 1.35)) { x = x0; y = y1; } else { x = x1; y = y0; }
    /* cherche une place libre le long du bord */
    const pris = (a, b) => An.pieces.some((q) => chevauche([[a, b], [a + L, b], [a + L, b + H], [a, b + H]], (() => { const [u, v, w, z] = boite(q.axe); return [[u, v], [w, v], [w, z], [u, z]]; })(), 3));
    if (!cote) { let bs = 1e9, B = null; const X = [...new Set(pts.map((q) => q[0]))], Y = [...new Set(pts.map((q) => q[1]))]; X.forEach((a) => [a, a - L].forEach((u) => Y.forEach((b) => [b, b - H].forEach((v) => { if (pris(u, v)) return; const bx = Math.max(x1, u + L) - Math.min(x0, u), by = Math.max(y1, v + H) - Math.min(y0, v), s = bx * by + Math.abs(bx - by * 1.2) * 300 + Math.random(); const touche = An.pieces.some((q) => { const [c, d, e, f] = boite(q.axe); return (Math.abs(c - u - L) < 1 || Math.abs(e - u) < 1) && Math.min(f, v + H) - Math.max(d, v) > 80 || (Math.abs(d - v - H) < 1 || Math.abs(f - v) < 1) && Math.min(e, u + L) - Math.max(c, u) > 80; }); if (An.pieces.length && !touche) return; if (s < bs) { bs = s; B = [u, v]; } })))); if (B) [x, y] = B; } }
  const c = [[x, y], [x + L, y], [x + L, y + H], [x, y + H]]; c.forEach((a, i) => { const b = c[(i + 1) % 4]; n.murs.push({ id: uid(), x1: r1(a[0]), y1: r1(a[1]), x2: r1(b[0]), y2: r1(b[1]), ep, type: "cloison", etat: "creer" }); });
  n.etiq.push({ id: uid(), x: x + L / 2, y: y + H / 2, nom: nom || "", type, sol: "", mur: "", plaf: "", a: 1e6 }); normaliser(n); return [x + L / 2, y + H / 2];
}
/* Transforme en murs extérieurs tous les murs qui bordent le dehors. */
export function mursExterieurs(n, ep = 30) { const A = analyser(n); let k = 0; n.murs.forEach((m) => { const g = !!A.cotes[m.id + "g"], d = !!A.cotes[m.id + "d"]; if (g !== d && m.type === "cloison") { m.type = "ext"; m.ep = ep; k++; } }); normaliser(n); return k; }
/* Pose un percement sur un mur, à l’endroit libre le plus proche de t. */
export function poserOuv(n, m, type, t, evite = []) {
  const i = infoOuv(type), L = lon(m); let l = Math.min(i.l, L - 6); if (l < 30) return null; const pris = n.ouv.filter((o) => o.mur === m.id); let b = null, bd = 1e9;
  for (let l2 = l; l2 >= Math.min(40, l) && !b; l2 -= 20) for (let u = l2 / 2 + 2; u <= L - l2 / 2 - 2 + 0.5; u += 5) { if (pris.some((o) => Math.abs(o.t - u) < (o.l + l2) / 2 + 4)) continue; if (evite.length) { const v = dirMur(m), z = rect(m.x1 + v[0] * u, m.y1 + v[1] * u, (Math.atan2(v[1], v[0]) * 180) / Math.PI, l2, m.ep + 130); if (evite.some((e) => chevauche(coinsObjet(e), z, 2))) continue; } const d = Math.abs(u - t); if (d < bd) { bd = d; b = [u, l2]; } }
  if (!b) return null; const o = { id: uid(), mur: m.id, t: r1(b[0]), l: b[1], h: Math.min(i.h, n.h - i.al - 5), al: i.al, type, sens: 0, c: "" }; n.ouv.push(o); return o;
}
/* Portes et fenêtres d’office : chaque pièce reçoit une porte vers sa voisine et une fenêtre dehors. */
export function ouvrirTout(n, bas = []) {
  const ev = n.esc.concat(bas);
  let A = analyser(n), k = 0; const lie = new Map(A.pieces.map((q) => [q.id, new Set([q.id])])); const joint = (a, b) => { const s = new Set([...lie.get(a.id), ...lie.get(b.id)]); s.forEach((x) => lie.set(x, s)); };
  n.ouv.forEach((o) => { const a = A.cotes[o.mur + "g"], b = A.cotes[o.mur + "d"]; if (a && b && a !== b && o.al === 0) joint(a, b); });
  const rang = (q) => ({ couloir: 0, entree: 0, sejour: 1, salon: 1, sam: 2, piece: 2, cuisine: 3 })[q.etiq.type] ?? 6;
  const C = n.murs.map((m) => ({ m, a: A.cotes[m.id + "g"], b: A.cotes[m.id + "d"], L: lon(m) })).filter((c) => c.a && c.b && c.a !== c.b && c.L > 85).sort((x, y) => Math.min(rang(x.a), rang(x.b)) - Math.min(rang(y.a), rang(y.b)) || y.L - x.L);
  C.forEach(({ m, a, b, L }) => { if (lie.get(a.id).has(b.id)) return; const large = ["sejour", "salon", "sam", "cuisine"], gd = large.includes(a.etiq.type) && large.includes(b.etiq.type) && L > 180; if (poserOuv(n, m, gd ? "arche" : a.etiq.type === "garage" || b.etiq.type === "garage" ? "porte-pmr" : "porte", gd ? L / 2 : 60, ev)) { joint(a, b); k++; } });
  A.pieces.forEach((q) => { const E = q.f.filter((f) => !A.cotes[f.m.id + (f.cote === "g" ? "d" : "g")]).map((f) => f.m).sort((a, b) => lon(b) - lon(a)); if (!E.length || n.ouv.some((o) => infoOuv(o.type).vitre && E.some((m) => m.id === o.mur))) return; const T = q.etiq.type, L = lon(E[0]); const ty = T === "garage" ? "garage" : T === "wc" || T === "bain" || T === "buanderie" || T === "cellier" ? "fen-sdb" : (T === "sejour" || T === "salon") && L > 300 ? "baie-2" : T === "couloir" || T === "dressing" || T === "terrasse" || T === "balcon" ? "" : T === "entree" ? "" : q.aire > 11 && L > 230 ? "fen-3" : "fen-2"; if (ty && poserOuv(n, E[0], ty, L / 2)) k++; if ((T === "sejour" || T === "salon") && q.aire > 24) E.slice(1).forEach((m) => { if (lon(m) > 260 && poserOuv(n, m, "fen-3", lon(m) / 2)) k++; }); });
  if (!n.ouv.some((o) => o.type === "porte-entree")) { const q = A.pieces.slice().sort((a, b) => (a.etiq.type === "entree" ? -9 : rang(a)) - (b.etiq.type === "entree" ? -9 : rang(b))).find((c) => c.f.some((f) => !A.cotes[f.m.id + (f.cote === "g" ? "d" : "g")] && lon(f.m) > 110)); if (q) { const m = q.f.map((f) => f.m).filter((m) => !(A.cotes[m.id + "g"] && A.cotes[m.id + "d"]) && lon(m) > 110).sort((a, b) => n.ouv.filter((o) => o.mur === a.id).length - n.ouv.filter((o) => o.mur === b.id).length || lon(b) - lon(a))[0]; if (m && poserOuv(n, m, "porte-entree", 70, ev)) k++; } }
  return k;
}

/* ---------- modèles prêts à l’emploi (pièces en cm, cotes d’axe) ---------- */
export const MODELES = [
  { id: "studio", nom: "Studio", info: "28 m²", pc: [[0, 0, 480, 460, "sejour", "Pièce de vie"], [480, 0, 660, 250, "bain"], [480, 250, 660, 460, "entree"]] },
  { id: "t2", nom: "Appartement 2 pièces", info: "47 m²", pc: [[0, 0, 480, 520, "sejour"], [480, 0, 820, 330, "chambre"], [480, 330, 660, 520, "entree"], [660, 330, 820, 520, "bain"], [0, 520, 300, 620, "cellier"], [300, 520, 480, 620, "wc"]] },
  { id: "t3", nom: "Appartement 3 pièces", info: "68 m²", pc: [[0, 0, 480, 480, "sejour"], [0, 480, 320, 760, "cuisine"], [320, 480, 480, 760, "entree"], [480, 0, 860, 300, "chambre"], [480, 460, 860, 760, "enfant", "Chambre 2"], [480, 300, 640, 460, "couloir"], [640, 300, 860, 460, "bain"]] },
  { id: "plainpied", nom: "Maison de plain-pied", info: "100 m², 3 chambres et garage", pc: [[0, 0, 620, 560, "sejour"], [0, 560, 380, 880, "cuisine"], [380, 560, 620, 880, "entree"], [620, 340, 1240, 460, "couloir"], [620, 0, 930, 340, "chambre"], [930, 0, 1240, 340, "enfant", "Chambre 2"], [620, 460, 930, 880, "bureau", "Chambre 3"], [930, 460, 1240, 740, "bain"], [930, 740, 1240, 880, "wc"], [-340, 280, 0, 880, "garage"]] },
  { id: "etage", nom: "Maison à étage", info: "120 m², 3 chambres et un bureau", pc: [[0, 0, 520, 760, "sejour"], [520, 0, 900, 300, "cuisine"], [520, 300, 900, 640, "entree"], [520, 640, 700, 760, "wc"], [700, 640, 900, 760, "cellier"]], pc2: [[0, 0, 400, 380, "chambre"], [0, 380, 400, 760, "enfant", "Chambre 2"], [400, 0, 620, 300, "bain"], [620, 0, 900, 300, "bureau", "Bureau"], [400, 300, 900, 520, "couloir", "Palier"], [400, 520, 900, 760, "enfant", "Chambre 3"]], esc: { forme: "demi", x: 788, y: 396, r: 90, l: 180, p: 190, larg: 86 } },
  { id: "petite", nom: "Tiny house", info: "22 m²", pc: [[0, 0, 360, 270, "sejour"], [360, 0, 600, 270, "cuisine"], [600, 0, 830, 270, "bain"]] },
];
export function depuisModele(p, id) {
  const M = MODELES.find((m) => m.id === id); p.niveaux = [];
  [M.pc, M.pc2].filter(Boolean).forEach((L, i) => {
    const n = nouveauNiveau(i ? "1er étage" : "Rez-de-chaussée"); L.forEach(([a, b, c, d, t, nom]) => { const c4 = [[a, b], [c, b], [c, d], [a, d]]; c4.forEach((q, k) => { const s = c4[(k + 1) % 4]; n.murs.push({ id: uid(), x1: q[0], y1: q[1], x2: s[0], y2: s[1], ep: 7, type: "cloison", etat: "existant" }); }); n.etiq.push({ id: uid(), x: (a + c) / 2, y: (b + d) / 2, nom: nom || "", type: t, sol: "", mur: "", plaf: "" }); });
    normaliser(n); mursExterieurs(n); if (!i && M.esc) n.esc.push(Object.assign({ id: uid(), marches: 0 }, M.esc)); ouvrirTout(n, i ? p.niveaux[i - 1].esc : []); p.niveaux.push(n);
  });
  p.niveaux.forEach((n, i) => { const A = analyser(n); A.pieces.forEach((q) => { const e = i ? p.niveaux[i - 1].esc : []; const av = n.esc; if (e.length) n.esc = av.concat(e); amenager(n, A, q, 3); n.esc = av; }); const c = A.pieces.find((q) => q.etiq.type === "couloir" || q.etiq.type === "entree") || A.pieces[0], d = creerMeuble("detecteur-fumee", c.centre[0] + 45, c.centre[1]); d.alt = n.h - d.h; n.meubles.push(d); });
  p.nom = M.nom; return p;
}

/* ---------- commandes en français, écrites ou dites ---------- */
const NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12 };
const nb = (s) => (s in NB ? NB[s] : parseFloat(String(s).replace(",", ".")));
const N = "(\\d+(?:[.,]\\d+)?|" + Object.keys(NB).join("|") + ")";
const MOTS_P = [["chambre d.enfant|chambre enfant", "enfant"], ["chambre", "chambre"], ["salle de bains?|salle d.eau|douche", "bain"], ["salle a manger", "sam"], ["sejour|piece de vie", "sejour"], ["salon", "salon"], ["cuisine", "cuisine"], ["wc|toilettes?", "wc"], ["bureau", "bureau"], ["entree", "entree"], ["couloir|degagement", "couloir"], ["dressing", "dressing"], ["buanderie", "buanderie"], ["cellier", "cellier"], ["garage", "garage"], ["cave", "cave"], ["terrasse", "terrasse"], ["balcon", "balcon"], ["veranda", "veranda"], ["piece", "piece"]];
const typeP = (t) => { for (const [re, k] of MOTS_P) if (new RegExp("\\b(" + re + ")\\b").test(t)) return k; return null; };
/* ctx : { p, i, n, An, sel } ; renvoie { ok, msg, act } */
export function commande(txt, ctx) {
  const t = " " + sansAcc(txt).replace(/\s+/g, " ").trim() + " ", { p, n } = ctx, A = ctx.An[ctx.i];
  if (/\bannul/.test(t)) return { ok: 1, act: "annuler", msg: "Annulé." }; if (/\bretabli/.test(t)) return { ok: 1, act: "retablir", msg: "Rétabli." };
  if (/\b(visite|marche|promene)/.test(t)) return { ok: 1, act: "visite", msg: "Visite de l’intérieur." }; if (/\b(3d|trois d|en relief)\b/.test(t)) return { ok: 1, act: "3d", msg: "Vue en trois dimensions." }; if (/\b(vue du dessus|montre le plan|2d)\b/.test(t)) return { ok: 1, act: "2d", msg: "Plan." };
  if (/\b(controle|verifie)/.test(t)) return { ok: 1, act: "controle", msg: "Contrôle du projet." }; if (/\b(reseaux?|electricite|tuyaux?|plomberie|cables?)\b/.test(t) && /\b(montre|voir|affiche|ou sont|trace)/.test(t)) return { ok: 1, act: "reseaux", msg: "Voici les réseaux de la maison." }; if (/\b(soleil|climat|meteo|temperature)\b/.test(t)) return { ok: 1, act: "soleil", msg: "Soleil et climat." }; if (/\b(mesure[rz]?|camera)\b/.test(t) && /\b(piece|camera|mur)\b/.test(t) && !/\d/.test(t)) return { ok: 1, act: "mesure", msg: "Mesure avec la caméra." }; if (/\b(code.?barres?|scanne[rz]?)\b/.test(t)) return { ok: 1, act: "scanner", msg: "Scannez le code-barres." }; if (/\b(normes?|regles?)\b/.test(t)) return { ok: 1, act: "normes", msg: "Normes et repères." }; if (/\b(etapes?|pas a pas|chantier|que faire|quoi faire)\b/.test(t)) return { ok: 1, act: "chantier", msg: "Le chantier pas à pas." }; if (/\b(quantites?|budget|metre)\b/.test(t) && !/\d/.test(t)) return { ok: 1, act: "budget", msg: "Quantités et budget." };
  if (/\b(ajoute|cree|monte) (un |le )?(nouvel |nouveau )?(etage|niveau)\b/.test(t)) return { ok: 1, act: "etage", msg: "Étage ajouté." };
  const trouve = () => { const k = typeP(t.replace(/ajoute[rz]?|cree[rz]?/, "")); let L = A.pieces.filter((q) => q.etiq.nom && t.includes(" " + sansAcc(q.etiq.nom) + " ")); if (!L.length && k) L = A.pieces.filter((q) => q.etiq.type === k || (k === "salon" && q.etiq.type === "sejour") || (k === "sejour" && q.etiq.type === "salon")); if (!L.length && ctx.sel && ctx.sel.t === "piece") L = A.pieces.filter((q) => q.id === ctx.sel.id); return L[0]; };
  const dim = t.match(new RegExp(N + "\\s*(?:metres?|m)?\\s*(\\d{1,2})?\\s*(?:sur|par|x|fois)\\s*" + N + "\\s*(?:metres?|m)?\\s*(\\d{1,2})?")), carre = t.match(new RegExp(N + "\\s*(?:m2|m²|metres? carres?)"));
  const hs = t.match(new RegExp("(?:hauteur|plafond).*?" + N + "\\s*(?:metres?|m)?\\s*(\\d{2})?"));
  if (hs && !/pein|coul/.test(t)) { let v = nb(hs[1]); if (hs[2]) v += +hs[2] / 100; if (v < 10) v *= 100; if (v >= 180 && v <= 600) { n.h = Math.round(v); return { ok: 1, mod: 1, msg: `Hauteur sous plafond : ${n.h} cm.` }; } }
  const metresDe = (a, b) => { let v = nb(a); if (b) v += +b / 100; return v > 20 ? v : v * 100; };
  if (dim && /\b(agrandi|redimension|change|passe|modifi)/.test(t)) { const q = trouve(); if (q && dimsPiece(q)) { dimPiece(n, q, "l", metresDe(dim[1], dim[2])); normaliser(n); const B = analyser(n), q2 = B.pieces.find((x) => x.id === q.id); if (q2) dimPiece(n, q2, "p", metresDe(dim[3], dim[4])); normaliser(n); return { ok: 1, mod: 1, msg: `${nomPiece(q)} redimensionnée.` }; } return { ok: 0, msg: "Je n’ai pas trouvé cette pièce, ou elle n’est pas rectangulaire." }; }
  if (/\b(ajoute[rz]?|cree[rz]?|fais|rajoute[rz]?|mets?|construi\w*)\b/.test(t) && (dim || carre) && typeP(t)) { const k = typeP(t), l = dim ? metresDe(dim[1], dim[2]) : Math.sqrt(nb(carre[1]) * 1.25) * 100, q = dim ? metresDe(dim[3], dim[4]) : (nb(carre[1]) * 1e4) / l; if (l < 60 || q < 60 || l > 3000 || q > 3000) return { ok: 0, msg: "Ces dimensions ne sont pas possibles." }; const cote = /a gauche/.test(t) ? "gauche" : /a droite/.test(t) ? "droite" : /en haut|au nord/.test(t) ? "haut" : /en bas|au sud/.test(t) ? "bas" : ""; ajouterPiece(n, A, k, Math.round(l), Math.round(q), "", cote); return { ok: 1, mod: 1, cadrer: 1, msg: `${TYPES_PIECE[k].nom} de ${String(Math.round(l) / 100).replace(".", ",")} m sur ${String(Math.round(q) / 100).replace(".", ",")} m ajoutée.` }; }
  if (/\b(amenage|meuble[rz]?|remplis|decore)\b/.test(t) && !/\bajoute/.test(t)) { const q = /\btout|toutes|maison\b/.test(t) ? null : trouve(); (q ? [q] : A.pieces).forEach((c) => amenager(n, A, c, 1 + Math.floor(Math.random() * 90))); return { ok: 1, mod: 1, msg: q ? `${nomPiece(q)} aménagée.` : "Toutes les pièces du niveau sont aménagées." }; }
  const cherche = (L) => { let b = null, bs = 0; L.forEach((m) => { const w = sansAcc(m.nom).split(/[^a-z0-9]+/).filter((x) => x.length > 3 && !/^(peinture|parquet|papier|peint|avec|clair)$/.test(x)), s = w.filter((x) => t.includes(" " + x) || t.includes(" " + x.replace(/e?s?$/, ""))).length + (t.includes(sansAcc(m.nom)) ? 3 : 0); if (s > bs) { bs = s; b = m; } }); return b; };
  if (/\b(sol|parquet|carrelage|moquette|tomettes?|beton cire|marbre)\b/.test(t) && !/\bmurs?\b/.test(t)) { const q = trouve(), s = cherche(SOLS) || (/parquet/.test(t) ? SOLS.find((x) => /parquet/i.test(x.nom)) : /carrel/.test(t) ? SOLS.find((x) => /carrel/i.test(x.nom)) : null); if (s) { (q ? [q] : A.pieces).forEach((c) => (c.etiq.sol = s.id)); return { ok: 1, mod: 1, msg: `${s.nom} posé : ${q ? nomPiece(q) : "tout le niveau"}.` }; } }
  if (/\b(pein|murs?|couleur|tapiss)/.test(t)) { const q = trouve(), c = cherche(MURS); if (c) { (q ? [q] : A.pieces).forEach((x) => (x.etiq.mur = c.id)); return { ok: 1, mod: 1, msg: `Murs en ${c.nom.toLowerCase()} : ${q ? nomPiece(q) : "tout le niveau"}.` }; } return { ok: 0, msg: "Je ne connais pas cette couleur. Ouvrez la pièce puis « Murs » pour voir toutes les couleurs." }; }
  if (/\b(porte|fenetre|baie|verriere)\b/.test(t)) { const q = trouve(); if (!q) return { ok: 0, msg: "Dites aussi dans quelle pièce." }; const ty = /baie/.test(t) ? "baie-2" : /porte.fenetre/.test(t) ? "porte-fenetre-2" : /fenetre/.test(t) ? "fen-2" : /verriere/.test(t) ? "verriere" : "porte", dehors = /fen|baie/.test(ty); const L = q.f.filter((f) => (!A.cotes[f.m.id + (f.cote === "g" ? "d" : "g")]) === dehors).map((f) => f.m).sort((a, b) => lon(b) - lon(a)); for (const m of L.length ? L : q.f.map((f) => f.m)) if (poserOuv(n, m, ty, lon(m) / 2)) return { ok: 1, mod: 1, msg: `${infoOuv(ty).nom} : ${nomPiece(q)}.` }; return { ok: 0, msg: "Pas assez de place sur les murs de cette pièce." }; }
  if (/\b(ajoute|mets?|pose|place|rajoute)\b/.test(t)) { let b = null, bs = 0; CATALOGUE.forEach((c) => { const w = [...sansAcc(c.nom).split(/[^a-z0-9]+/), ...(c.tags || []).map(sansAcc)].filter((x) => x.length > 2 && !/^(avec|les|des|pour|sur|une)$/.test(x)); let s = 0; w.forEach((x, k) => { if (t.includes(" " + x + " ") || t.includes(" " + x + "s ")) s += k ? 1 : 2.5; }); s -= w.length * 0.02; if (s > bs) { bs = s; b = c; } }); if (b && bs > 0.9) { const q = trouve() || A.pieces.slice().sort((x, y) => y.aire - x.aire)[0]; const c = q ? q.centre : [0, 0], o = creerMeuble(b.id, c[0], c[1]); if (q && b.pose !== "libre" && b.pose !== "plafond") { let ok = false; const occ = n.meubles.filter((x) => Math.abs(x.alt - o.alt) < 60).map(coinsObjet), Z = zonesPortes(n).map((z) => z.poly); [q.pts].forEach((P) => P.forEach((a, k) => { const s = P[(k + 1) % P.length], L = dist(a, s); for (let u = o.l / 2; u <= L - o.l / 2 && !ok; u += 15) { const d = [(s[0] - a[0]) / L, (s[1] - a[1]) / L]; o.r = rot(-d[1], d[0]); o.x = r1(a[0] + d[0] * u - d[1] * o.p / 2); o.y = r1(a[1] + d[1] * u + d[0] * o.p / 2); const C = coinsObjet(o); if (![...occ, ...Z].some((z) => chevauche(C, z, 1))) ok = true; } })); if (!ok) { o.x = c[0]; o.y = c[1]; } } if (b.pose === "plafond") o.alt = n.h - o.h; n.meubles.push(o); return { ok: 1, mod: 1, sel: { t: "meuble", id: o.id }, msg: `Ajouté : ${b.nom.toLowerCase()}${q ? ", " + nomPiece(q).toLowerCase() : ""}.` }; } }
  return { ok: 0, msg: "Je n’ai pas compris. Exemple : « ajoute une chambre de 4 mètres sur 3 », « peins le salon en bleu », « mets un canapé dans le salon »." };
}

/* ---------- lecture d’une photo de plan : trouve les traits épais horizontaux et verticaux ---------- */
export function lirePlan(img, cmParPx, ox, oy) {
  const W0 = img.width, H0 = img.height, k = Math.min(1, 1100 / Math.max(W0, H0)), W = Math.round(W0 * k), H = Math.round(H0 * k), c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, N0 = new Uint8Array(W * H); let moy = 0; for (let i = 0; i < W * H; i++) moy += d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; moy /= W * H; const s = Math.min(130, moy * 0.62);
  for (let i = 0; i < W * H; i++) N0[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11 < s ? 1 : 0;
  const cm = cmParPx / k, minL = Math.max(12, 45 / cm), epMin = Math.max(2, 4 / cm), epMax = Math.max(4, 60 / cm), out = [];
  const passe = (A, B, at) => { const seg = []; for (let b = 0; b < B; b++) { let a = 0; while (a < A) { if (!at(a, b)) { a++; continue; } let e = a, trou = 0; while (e < A && (at(e, b) || trou < 2)) { trou = at(e, b) ? 0 : trou + 1; e++; } if (e - a >= minL) seg.push([a, e, b]); a = e + 1; } }
    const G = []; seg.forEach(([a, e, b]) => { const g = G.find((q) => b - q.b1 <= 2 && Math.min(e, q.e) - Math.max(a, q.a) > 0.6 * Math.min(e - a, q.e - q.a)); if (g) { g.b1 = b; g.a = Math.min(g.a, a); g.e = Math.max(g.e, e); } else G.push({ a, e, b0: b, b1: b }); }); return G.filter((g) => { const t = g.b1 - g.b0 + 1; return t >= epMin && t <= epMax && g.e - g.a > t * 1.8; }); };
  passe(W, H, (a, b) => N0[b * W + a]).forEach((g) => { const y = (g.b0 + g.b1 + 1) / 2; out.push([g.a, y, g.e, y, g.b1 - g.b0 + 1]); }); passe(H, W, (a, b) => N0[a * W + b]).forEach((g) => { const y = (g.b0 + g.b1 + 1) / 2; out.push([y, g.a, y, g.e, g.b1 - g.b0 + 1]); });
  const M = out.map(([a, b, e, f, t]) => ({ id: uid(), x1: a * cm + ox, y1: b * cm + oy, x2: e * cm + ox, y2: f * cm + oy, ep: clamp(Math.round(t * cm), 5, 45), etat: "existant" })); M.forEach((m) => (m.type = m.ep >= 18 ? "ext" : "cloison"));
  /* rejoint les coins : prolonge chaque bout jusqu’à l’axe du mur perpendiculaire voisin */
  M.forEach((m) => { const hz = Math.abs(m.y1 - m.y2) < 1; [1, 2].forEach((b) => { let bd = 45, v = null; M.forEach((o) => { const oh = Math.abs(o.y1 - o.y2) < 1; if (oh === hz) return; if (hz) { const e = Math.abs(o.x1 - m["x" + b]); if (e < bd && m.y1 > Math.min(o.y1, o.y2) - 40 && m.y1 < Math.max(o.y1, o.y2) + 40) { bd = e; v = o.x1; } } else { const e = Math.abs(o.y1 - m["y" + b]); if (e < bd && m.x1 > Math.min(o.x1, o.x2) - 40 && m.x1 < Math.max(o.x1, o.x2) + 40) { bd = e; v = o.y1; } } }); if (v != null) m[(hz ? "x" : "y") + b] = v; }); });
  return M.filter((m) => lon(m) > 40);
}
