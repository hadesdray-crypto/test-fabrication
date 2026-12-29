/* Modèle de la maison : murs, pièces, ouvertures, niveaux. Unité : centimètre. Axe x à droite, y vers le bas du plan. */
export const uid = () => Math.random().toString(36).slice(2, 9);
export const r1 = (v) => Math.round(v * 10) / 10;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cle = (x, y) => Math.round(x * 5) + "," + Math.round(y * 5);
export const lon = (m) => Math.hypot(m.x2 - m.x1, m.y2 - m.y1);
export const dirMur = (m) => { const L = lon(m) || 1; return [(m.x2 - m.x1) / L, (m.y2 - m.y1) / L]; };

export const TYPES_MUR = {
  ext: { nom: "Mur extérieur", ep: 30 }, porteur: { nom: "Mur porteur intérieur", ep: 20 }, cloison: { nom: "Cloison", ep: 7 }, muret: { nom: "Muret ou garde-corps", ep: 10, h: 100 },
};
export const ETATS = { existant: "Existant", creer: "À construire", demolir: "À démolir" };
/* hab : compte dans la surface habitable ; min : surface conseillée */
export const TYPES_PIECE = {
  piece: { nom: "Pièce", hab: 1, sol: "", coul: "#e9e2d3" }, sejour: { nom: "Séjour", hab: 1, princ: 1, min: 18, coul: "#eadfc4" }, salon: { nom: "Salon", hab: 1, princ: 1, min: 12, coul: "#eadfc4" },
  sam: { nom: "Salle à manger", hab: 1, princ: 1, min: 9, coul: "#ecd9c0" }, cuisine: { nom: "Cuisine", hab: 1, min: 6, coul: "#f0d9c6", humide: 1 }, chambre: { nom: "Chambre", hab: 1, princ: 1, min: 9, coul: "#d6e0e6" },
  enfant: { nom: "Chambre d’enfant", hab: 1, princ: 1, min: 9, coul: "#dbe6da" }, bain: { nom: "Salle de bain", hab: 1, min: 3.5, coul: "#cfe3e6", humide: 1 }, wc: { nom: "WC", hab: 1, min: 1.1, coul: "#d5e6e2", humide: 1 },
  bureau: { nom: "Bureau", hab: 1, princ: 1, min: 6, coul: "#dedbe8" }, entree: { nom: "Entrée", hab: 1, coul: "#e6e2d8" }, couloir: { nom: "Couloir", hab: 1, coul: "#e8e6df" }, dressing: { nom: "Dressing", hab: 1, coul: "#e6dadd" },
  buanderie: { nom: "Buanderie", hab: 1, coul: "#d9e2e2", humide: 1 }, cellier: { nom: "Cellier", hab: 1, coul: "#e0ddd2" }, garage: { nom: "Garage", hab: 0, coul: "#d8d8d6" }, cave: { nom: "Cave", hab: 0, coul: "#d2cfc8" },
  terrasse: { nom: "Terrasse", hab: 0, coul: "#e3d3bd", dehors: 1 }, balcon: { nom: "Balcon", hab: 0, coul: "#e3d3bd", dehors: 1 }, veranda: { nom: "Véranda", hab: 0, coul: "#e0e8d6" }, combles: { nom: "Combles non aménagés", hab: 0, coul: "#ddd6ca" }, vide: { nom: "Vide sur séjour", hab: 0, coul: "#f3f3f3", vide: 1 },
};
export const SOL_DEFAUT = { bain: "s", wc: "s", cuisine: "s", buanderie: "s", garage: "b", cave: "b", terrasse: "t", balcon: "t", veranda: "s" };

/* Portes et fenêtres : l, h, allège en cm. rendu : façon de dessiner. */
export const OUVERTURES = [
  { id: "porte", nom: "Porte intérieure", fam: "porte", l: 83, h: 204, al: 0, rendu: "battant", v: 1 },
  { id: "porte-pmr", nom: "Porte large 93", fam: "porte", l: 93, h: 204, al: 0, rendu: "battant", v: 1 },
  { id: "porte-double", nom: "Porte double", fam: "porte", l: 146, h: 204, al: 0, rendu: "battant", v: 2 },
  { id: "coulissante", nom: "Porte coulissante à galandage", fam: "porte", l: 83, h: 204, al: 0, rendu: "galandage", v: 1 },
  { id: "verriere-porte", nom: "Porte verrière d’atelier", fam: "porte", l: 90, h: 215, al: 0, rendu: "battant", v: 1, vitre: 1, atelier: 1 },
  { id: "porte-entree", nom: "Porte d’entrée", fam: "porte", l: 100, h: 215, al: 0, rendu: "battant", v: 1, entree: 1 },
  { id: "garage", nom: "Porte de garage", fam: "porte", l: 240, h: 200, al: 0, rendu: "garage", v: 0 },
  { id: "passage", nom: "Ouverture libre", fam: "porte", l: 120, h: 215, al: 0, rendu: "vide", v: 0 },
  { id: "arche", nom: "Grande ouverture entre deux pièces", fam: "porte", l: 240, h: 230, al: 0, rendu: "vide", v: 0 },
  { id: "fen-1", nom: "Fenêtre 1 vantail", fam: "fenetre", l: 60, h: 95, al: 120, rendu: "fenetre", v: 1, vitre: 1 },
  { id: "fen-2", nom: "Fenêtre 2 vantaux", fam: "fenetre", l: 120, h: 125, al: 90, rendu: "fenetre", v: 2, vitre: 1 },
  { id: "fen-3", nom: "Fenêtre 3 vantaux", fam: "fenetre", l: 180, h: 125, al: 90, rendu: "fenetre", v: 3, vitre: 1 },
  { id: "fen-fixe", nom: "Vitrage fixe", fam: "fenetre", l: 100, h: 180, al: 30, rendu: "fixe", v: 1, vitre: 1 },
  { id: "fen-haute", nom: "Fenêtre bandeau", fam: "fenetre", l: 160, h: 45, al: 175, rendu: "fixe", v: 2, vitre: 1 },
  { id: "fen-sdb", nom: "Petite fenêtre de salle de bain", fam: "fenetre", l: 60, h: 60, al: 145, rendu: "fenetre", v: 1, vitre: 1 },
  { id: "porte-fenetre", nom: "Porte-fenêtre 1 vantail", fam: "fenetre", l: 90, h: 215, al: 0, rendu: "battant", v: 1, vitre: 1, dehors: 1 },
  { id: "porte-fenetre-2", nom: "Porte-fenêtre 2 vantaux", fam: "fenetre", l: 140, h: 215, al: 0, rendu: "battant", v: 2, vitre: 1, dehors: 1 },
  { id: "baie-2", nom: "Baie coulissante 2 vantaux", fam: "fenetre", l: 240, h: 215, al: 0, rendu: "baie", v: 2, vitre: 1, dehors: 1 },
  { id: "baie-3", nom: "Baie coulissante 3 vantaux", fam: "fenetre", l: 360, h: 215, al: 0, rendu: "baie", v: 3, vitre: 1, dehors: 1 },
  { id: "verriere", nom: "Verrière d’atelier", fam: "fenetre", l: 180, h: 120, al: 100, rendu: "fixe", v: 5, vitre: 1, atelier: 1 },
];
export const infoOuv = (id) => OUVERTURES.find((o) => o.id === id) || OUVERTURES[0];

export const ESCALIERS = [
  { id: "droit", nom: "Escalier droit" }, { id: "quart", nom: "Escalier quart tournant" }, { id: "demi", nom: "Escalier demi-tournant" }, { id: "helice", nom: "Escalier en colimaçon" },
];

export function nouveauNiveau(nom, h = 250) {
  return { id: uid(), nom, h, dalle: 20, murs: [], ouv: [], meubles: [], etiq: [], cotes: [], textes: [], zones: [], esc: [], fond: null };
}
export function nouveauProjet(nom = "Ma maison") {
  return { v: 1, id: uid() + uid(), nom, cree: Date.now(), maj: Date.now(), nord: 0, lieu: null, niveaux: [nouveauNiveau("Rez-de-chaussée")], toit: { type: "2pans", pente: 35, debord: 40, sens: 0, mat: "", bas: "plat", combles: 0, pied: 120 }, facade: "", surfExist: null, prix: {}, versions: [], notes: "" };
}
/* Complète un projet venu d’un fichier ou d’une ancienne version. */
export function reparer(p) {
  const b = nouveauProjet(); for (const k in b) if (p[k] === undefined) p[k] = b[k];
  p.toit = Object.assign(b.toit, p.toit || {});
  if (!Array.isArray(p.niveaux) || !p.niveaux.length) p.niveaux = b.niveaux;
  p.niveaux.forEach((n) => { const d = nouveauNiveau(n.nom || "Niveau"); for (const k in d) if (n[k] === undefined || (Array.isArray(d[k]) && !Array.isArray(n[k]))) n[k] = d[k]; n.murs = n.murs.filter((m) => [m.x1, m.y1, m.x2, m.y2].every(Number.isFinite)); });
  return p;
}

/* ---------- géométrie de base ---------- */
export const aireSignee = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export const dansPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
export function projSeg(x, y, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy; const t = L ? clamp(((x - x1) * dx + (y - y1) * dy) / L, 0, 1) : 0; const px = x1 + t * dx, py = y1 + t * dy; return { t, x: px, y: py, d: Math.hypot(x - px, y - py) }; }
function croise(a, b) {
  const d1x = a.x2 - a.x1, d1y = a.y2 - a.y1, d2x = b.x2 - b.x1, d2y = b.y2 - b.y1, D = d1x * d2y - d1y * d2x; if (Math.abs(D) < 1e-6) return null;
  const t = ((b.x1 - a.x1) * d2y - (b.y1 - a.y1) * d2x) / D, u = ((b.x1 - a.x1) * d1y - (b.y1 - a.y1) * d1x) / D; return { t, u, x: a.x1 + t * d1x, y: a.y1 + t * d1y };
}
/* Décale un contour vers son côté « + » (l’intérieur si l’aire est positive). e : nombre ou tableau par arête. */
export function decaler(P, e) {
  const n = P.length, L = [];
  for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], l = dist(p, q) || 1, d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = Array.isArray(e) ? e[i] : e; L.push({ p: [p[0] - d[1] * k, p[1] + d[0] * k], d }); }
  const R = [];
  for (let i = 0; i < n; i++) {
    const a = L[(i + n - 1) % n], b = L[i], D = a.d[0] * b.d[1] - a.d[1] * b.d[0];
    if (Math.abs(D) < 0.02) { R.push([b.p[0], b.p[1]]); continue; }
    const t = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / D; R.push([a.p[0] + t * a.d[0], a.p[1] + t * a.d[1]]);
  }
  return R;
}
export const boite = (P) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach((p) => { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }); return [a, b, c, d]; };
/* Point bien à l’intérieur, pour poser le nom de la pièce. */
export function centrePoly(P, trous = []) {
  const [a, b, c, d] = boite(P); let best = [(a + c) / 2, (b + d) / 2], bd = -1; const N = 14;
  const essai = (x, y) => { if (!dansPoly(P, x, y) || trous.some((t) => dansPoly(t, x, y))) return; let m = 1e9; [P, ...trous].forEach((R) => { for (let k = 0; k < R.length; k++) { const p = R[k], q = R[(k + 1) % R.length]; m = Math.min(m, projSeg(x, y, p[0], p[1], q[0], q[1]).d); } }); m -= Math.hypot(x - (a + c) / 2, y - (b + d) / 2) * 0.02; if (m > bd) { bd = m; best = [x, y]; } };
  essai(best[0], best[1]);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) essai(a + ((i + 0.5) / N) * (c - a), b + ((j + 0.5) / N) * (d - b));
  return best;
}

/* Notes écrites sur un mur (m.notes.g / m.notes.d, abscisse u comptée depuis la gauche du spectateur) : passage en abscisse t le long du mur, et retour. */
export function notesEnT(m, L) { const R = []; if (!m.notes) return R; ["g", "d"].forEach((c) => (m.notes[c] || []).forEach((e) => { const t = (u) => (c === "g" ? u : L - u), x = JSON.parse(JSON.stringify(e)); if (x.pts) x.pts = x.pts.map((q) => [t(q[0]), q[1]]); if (x.u != null) x.u = t(x.u); if (x.u1 != null) { x.u1 = t(x.u1); x.u2 = t(x.u2); } const T = x.pts ? x.pts.map((q) => q[0]) : x.u != null ? [x.u] : [x.u1, x.u2]; R.push({ c, e: x, tm: T.reduce((a, b) => a + b, 0) / Math.max(1, T.length) }); })); return R; }
export function notesDepuisT(m, L, liste) { const N = { g: [], d: [] }; liste.forEach(({ c, e }) => { const u = (t) => r1(c === "g" ? t : L - t), x = e; if (x.pts) x.pts = x.pts.map((q) => [u(q[0]), q[1]]); if (x.u != null) x.u = u(x.u); if (x.u1 != null) { x.u1 = u(x.u1); x.u2 = u(x.u2); } N[c].push(x); }); if (N.g.length || N.d.length) m.notes = N; else delete m.notes; }
const glisserNotes = (liste, f, retourne) => liste.map(({ c, e, tm }) => { const x = e; if (x.pts) x.pts = x.pts.map((q) => [f(q[0]), q[1]]); if (x.u != null) x.u = f(x.u); if (x.u1 != null) { x.u1 = f(x.u1); x.u2 = f(x.u2); } return { c: retourne ? (c === "g" ? "d" : "g") : c, e: x, tm: f(tm) }; });
/* ---------- mise au propre des murs : coupe aux croisements, enlève les doublons, recolle les bouts alignés ---------- */
const memeMur = (a, b) => a.ep === b.ep && a.type === b.type && (a.etat || "") === (b.etat || "") && (a.h || 0) === (b.h || 0) && (a.mg || "") === (b.mg || "") && (a.md || "") === (b.md || "");
export function normaliser(n) {
  n.murs.forEach((m) => { ["x1", "y1", "x2", "y2"].forEach((k) => (m[k] = r1(m[k]))); });
  const pts = [];
  const colle = (x, y) => { const p = pts.find((q) => Math.abs(q[0] - x) < 1.6 && Math.abs(q[1] - y) < 1.6); if (p) return p; const q = [x, y]; pts.push(q); return q; };
  n.murs.forEach((m) => { [m.x1, m.y1] = colle(m.x1, m.y1); [m.x2, m.y2] = colle(m.x2, m.y2); });
  let M = n.murs.filter((m) => lon(m) > 2);
  /* coupes */
  const S = [];
  M.forEach((m) => {
    const L = lon(m), T = [];
    M.forEach((o) => {
      if (o === m) return;
      [[o.x1, o.y1], [o.x2, o.y2]].forEach(([x, y]) => { const q = projSeg(x, y, m.x1, m.y1, m.x2, m.y2); if (q.d < 1.6 && q.t * L > 2 && (1 - q.t) * L > 2) T.push({ t: q.t, x, y }); });
      const c = croise(m, o); if (c && c.t * L > 2 && (1 - c.t) * L > 2 && c.u * lon(o) > 2 && (1 - c.u) * lon(o) > 2) T.push({ t: c.t, x: r1(c.x), y: r1(c.y) });
    });
    if (!T.length) { S.push(m); return; }
    T.sort((a, b) => a.t - b.t);
    const P = [{ t: 0, x: m.x1, y: m.y1 }]; T.forEach((q) => { if (Math.hypot(q.x - P[P.length - 1].x, q.y - P[P.length - 1].y) > 2) P.push(q); }); P.push({ t: 1, x: m.x2, y: m.y2 });
    const mo = n.ouv.filter((o) => o.mur === m.id), mor = [], NT = notesEnT(m, L);
    for (let i = 0; i < P.length - 1; i++) { const q = Object.assign({}, m, { id: i ? uid() : m.id, x1: P[i].x, y1: P[i].y, x2: P[i + 1].x, y2: P[i + 1].y }); delete q.notes; if (NT.length) { const t0 = P[i].t * L, t1 = P[i + 1].t * L, der = i === P.length - 2; notesDepuisT(q, t1 - t0, glisserNotes(NT.filter((x) => x.tm >= t0 && (x.tm < t1 || der)).concat(i ? [] : NT.filter((x) => x.tm < 0)), (t) => t - t0)); } mor.push(q); }
    mo.forEach((o) => { let k = 0; while (k < mor.length - 1 && o.t > P[k + 1].t * L) k++; o.mur = mor[k].id; o.t -= P[k].t * L; });
    S.push(...mor);
  });
  /* doublons */
  const vu = {}; M = [];
  S.forEach((m) => { const a = cle(m.x1, m.y1), b = cle(m.x2, m.y2), k = a < b ? a + "|" + b : b + "|" + a; const d = vu[k]; if (d) { const inv = cle(d.x1, d.y1) !== a; n.ouv.forEach((o) => { if (o.mur === m.id) { o.mur = d.id; if (inv) o.t = lon(m) - o.t; } }); if (m.ep > d.ep) { d.ep = m.ep; d.type = m.type; } return; } vu[k] = m; M.push(m); });
  /* recollage des murs alignés */
  let fini = false;
  while (!fini) {
    fini = true; const N = {};
    M.forEach((m) => { (N[cle(m.x1, m.y1)] = N[cle(m.x1, m.y1)] || []).push([m, 1]); (N[cle(m.x2, m.y2)] = N[cle(m.x2, m.y2)] || []).push([m, 2]); });
    for (const k in N) {
      const l = N[k]; if (l.length !== 2) continue; const [a, ea] = l[0], [b, eb] = l[1]; if (a === b || !memeMur(a, b)) continue;
      const da = dirMur(a), db = dirMur(b); if (Math.abs(da[0] * db[1] - da[1] * db[0]) > 0.003 || (da[0] * db[0] + da[1] * db[1]) * (ea === eb ? -1 : 1) < 0) continue;
      if (ea === eb && ((a.mg || "") !== (a.md || ""))) continue;
      /* a devient le mur complet, dans son propre sens */
      const La = lon(a), Lb = lon(b), ob = eb === 1 ? [b.x2, b.y2] : [b.x1, b.y1];
      if (a.notes || b.notes) { const na = notesEnT(a, La), nb = notesEnT(b, Lb), tous = ea === 2 ? na.concat(eb === 1 ? glisserNotes(nb, (t) => La + t) : glisserNotes(nb, (t) => La + Lb - t, true)) : glisserNotes(na, (t) => t + Lb).concat(eb === 2 ? nb : glisserNotes(nb, (t) => Lb - t, true)); delete a.notes; a.__notes = tous; }
      if (ea === 2) { n.ouv.forEach((o) => { if (o.mur === b.id) { o.mur = a.id; o.t = La + (eb === 1 ? o.t : Lb - o.t); } }); a.x2 = ob[0]; a.y2 = ob[1]; }
      else { n.ouv.forEach((o) => { if (o.mur === a.id) o.t += Lb; else if (o.mur === b.id) { o.mur = a.id; o.t = eb === 2 ? o.t : Lb - o.t; } }); a.x1 = ob[0]; a.y1 = ob[1]; }
      if (a.__notes) { notesDepuisT(a, lon(a), a.__notes); delete a.__notes; }
      M.splice(M.indexOf(b), 1); fini = false; break;
    }
  }
  n.murs = M;
  const ids = new Map(M.map((m) => [m.id, m]));
  n.ouv = n.ouv.filter((o) => ids.has(o.mur));
  n.ouv.forEach((o) => { const L = lon(ids.get(o.mur)); if (o.l > L - 2) o.l = Math.max(20, Math.floor(L - 2)); o.t = r1(clamp(o.t, o.l / 2, Math.max(o.l / 2, L - o.l / 2))); });
  /* Un escalier à marches, un meuble, une cote : inchangés. */
  return n;
}

/* ---------- analyse : jonctions nettes, pièces, surfaces ---------- */
export function analyser(n) {
  const N = new Map(), G = {};
  const noeud = (x, y) => { const k = cle(x, y); if (!N.has(k)) N.set(k, { k, x, y, l: [] }); return N.get(k); };
  n.murs.forEach((m) => {
    if (lon(m) < 1) return;
    const a = noeud(m.x1, m.y1), b = noeud(m.x2, m.y2), an = Math.atan2(m.y2 - m.y1, m.x2 - m.x1);
    a.l.push({ m, bout: 1, an, vers: b }); b.l.push({ m, bout: 2, an: Math.atan2(m.y1 - m.y2, m.x1 - m.x2), vers: a });
    G[m.id] = {};
  });
  N.forEach((nd) => {
    nd.l.sort((a, b) => a.an - b.an); const K = nd.l.length;
    nd.l.forEach((w, i) => {
      const d = [Math.cos(w.an), Math.sin(w.an)], e = w.m.ep / 2; w.d = d;
      w.plus = [nd.x - d[1] * e, nd.y + d[0] * e]; w.moins = [nd.x + d[1] * e, nd.y - d[0] * e]; w.seul = K === 1;
    });
    if (K > 1) for (let i = 0; i < K; i++) {
      const a = nd.l[i], b = nd.l[(i + 1) % K], D = a.d[0] * b.d[1] - a.d[1] * b.d[0]; if (Math.abs(D) < 0.03) continue;
      const p = a.plus, q = b.moins, t = ((q[0] - p[0]) * b.d[1] - (q[1] - p[1]) * b.d[0]) / D, x = p[0] + t * a.d[0], y = p[1] + t * a.d[1];
      if (Math.hypot(x - nd.x, y - nd.y) > 3.2 * Math.max(a.m.ep, b.m.ep)) continue;
      a.plusN = [x, y]; b.moinsN = [x, y];
    }
    nd.l.forEach((w) => { G[w.m.id][w.bout] = { plus: w.plusN || w.plus, moins: w.moinsN || w.moins, seul: w.seul, x: nd.x, y: nd.y }; });
  });
  /* contour au sol de chaque mur. côté g = « + » du sens x1→x2, côté d = « - » */
  for (const id in G) {
    const g = G[id]; g.g1 = g[1].plus; g.d1 = g[1].moins; g.g2 = g[2].moins; g.d2 = g[2].plus;
    g.poly = [g.g1, g.g2]; if (!g[2].seul) g.poly.push([g[2].x, g[2].y]); g.poly.push(g.d2, g.d1); if (!g[1].seul) g.poly.push([g[1].x, g[1].y]);
  }
  /* pièces : on oublie les bouts de mur libres, puis on suit les faces */
  const vif = new Set(n.murs.filter((m) => lon(m) >= 1).map((m) => m.id)); let ch = true;
  while (ch) { ch = false; N.forEach((nd) => { const l = nd.l.filter((w) => vif.has(w.m.id)); if (l.length === 1) { vif.delete(l[0].m.id); ch = true; } }); }
  const vus = new Set(), faces = [];
  N.forEach((nd) => nd.l.forEach((w0) => {
    if (!vif.has(w0.m.id) || vus.has(w0.m.id + w0.bout)) return;
    const f = []; let w = w0, u = nd, gardef = 0;
    while (!vus.has(w.m.id + w.bout) && gardef++ < 5000) {
      vus.add(w.m.id + w.bout); f.push({ p: [u.x, u.y], m: w.m, cote: w.bout === 1 ? "g" : "d" });
      const v = w.vers, l = v.l.filter((q) => vif.has(q.m.id)), i = l.findIndex((q) => q.m === w.m && q.bout !== w.bout);
      w = l[(i + l.length - 1) % l.length]; u = v;
    }
    faces.push(f);
  }));
  const pieces = [], dehors = [], cotes = {};
  faces.forEach((f) => { const P = f.map((q) => q.p), a = aireSignee(P); if (a > 400) pieces.push({ axe: P, f, trous: [], trousAxe: [] }); else if (a < -400) dehors.push({ axe: P, f }); });
  pieces.sort((a, b) => aireSignee(a.axe) - aireSignee(b.axe));
  pieces.forEach((p) => { p.pts = decaler(p.axe, p.f.map((q) => q.m.ep / 2)); });
  dehors.forEach((o) => { o.pts = decaler(o.axe, o.f.map((q) => q.m.ep / 2)); const x = o.axe[0][0], y = o.axe[0][1]; const h = pieces.find((p) => dansPoly(p.pts, x, y) && !p.f.some((q) => o.f.some((r) => r.m === q.m))); if (h) { h.trous.push(o.pts); h.trousAxe.push(o.axe); o.dedans = h; } });
  const E = n.etiq.slice(), gardees = [];
  pieces.forEach((p, i) => {
    p.aire = Math.max(0, (aireSignee(p.pts) - p.trous.reduce((t, r) => t + Math.abs(aireSignee(r)), 0)) / 1e4);
    const dd = E.filter((e) => dansPoly(p.axe, e.x, e.y) && !p.trousAxe.some((t) => dansPoly(t, e.x, e.y))).sort((a, b) => (b.a || 0) - (a.a || 0));
    let e = dd[0]; dd.forEach((q) => E.splice(E.indexOf(q), 1));
    if (!e) { e = { id: uid(), nom: "", type: "piece", sol: "", mur: "", plaf: "" }; }
    const c = centrePoly(p.pts, p.trous); e.x = r1(c[0]); e.y = r1(c[1]); e.a = r1(p.aire); p.etiq = e; p.id = e.id; p.centre = c; gardees.push(e);
    p.perim = 0; for (let k = 0; k < p.pts.length; k++) p.perim += dist(p.pts[k], p.pts[(k + 1) % p.pts.length]) / 100;
    p.f.forEach((q) => (cotes[q.m.id + q.cote] = p));
  });
  dehors.forEach((o) => { if (o.dedans) o.f.forEach((q) => { if (!cotes[q.m.id + q.cote]) cotes[q.m.id + q.cote] = o.dedans; }); });
  /* murs isolés dans une pièce : les deux côtés donnent sur elle */
  n.murs.forEach((m) => ["g", "d"].forEach((c) => { if (cotes[m.id + c] || vif.has(m.id)) return; const x = (m.x1 + m.x2) / 2, y = (m.y1 + m.y2) / 2, p = pieces.find((q) => dansPoly(q.axe, x, y)); if (p) cotes[m.id + c] = p; }));
  n.etiq = gardees;
  return { noeuds: N, G, pieces, contours: dehors.filter((o) => !o.dedans).map((o) => { const P = o.pts.slice().reverse(); return P; }), cotes };
}
export const nomPiece = (p) => (p.etiq.nom || TYPES_PIECE[p.etiq.type]?.nom || "Pièce");

/* ---------- déplacer un mur en gardant les angles ---------- */
export function groupeAligne(n, x, y, ux, uy) {
  /* tous les nœuds reliés à (x,y) par des murs de direction (ux,uy) */
  const S = new Map(), P = [[x, y]];
  while (P.length) { const [a, b] = P.pop(), k = cle(a, b); if (S.has(k)) continue; S.set(k, [a, b]); n.murs.forEach((m) => { const d = dirMur(m); if (Math.abs(d[0] * uy - d[1] * ux) > 0.02) return; if (cle(m.x1, m.y1) === k) P.push([m.x2, m.y2]); else if (cle(m.x2, m.y2) === k) P.push([m.x1, m.y1]); }); }
  return S;
}
/* Déplace des nœuds ; les ouvertures gardent leur place réelle quand c’est possible. */
export function bougerNoeuds(n, S, dx, dy) {
  n.murs.forEach((m) => {
    const a = S.has(cle(m.x1, m.y1)), b = S.has(cle(m.x2, m.y2)); if (!a && !b) return;
    const L0 = lon(m), d = dirMur(m);
    if (a) { m.x1 += dx; m.y1 += dy; } if (b) { m.x2 += dx; m.y2 += dy; }
    const L1 = lon(m), gl = dx * d[0] + dy * d[1];
    n.ouv.forEach((o) => { if (o.mur !== m.id) return; if (a && !b) o.t -= gl; else if (a && b) return; o.t = clamp(o.t, o.l / 2, Math.max(o.l / 2, L1 - o.l / 2)); });
    void L0;
  });
}
export function longueurMur(n, m, L) { const d = dirMur(m), k = L - lon(m), S = groupeAligne(n, m.x2, m.y2, -d[1], d[0]); bougerNoeuds(n, S, d[0] * k, d[1] * k); }
/* Pièce rectangulaire : largeur et longueur intérieures modifiables. */
export function dimsPiece(p) {
  const P = []; p.pts.forEach((q, i) => { const a = p.pts[(i + p.pts.length - 1) % p.pts.length], b = p.pts[(i + 1) % p.pts.length], d1 = [q[0] - a[0], q[1] - a[1]], d2 = [b[0] - q[0], b[1] - q[1]]; if (Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) > 0.02 * Math.hypot(...d1) * Math.hypot(...d2)) P.push(q); });
  if (P.length !== 4) return null; const a = dist(P[0], P[1]), b = dist(P[1], P[2]); if (Math.abs(a - dist(P[2], P[3])) > 2 || Math.abs(b - dist(P[3], P[0])) > 2) return null;
  const d = [(P[1][0] - P[0][0]) / a, (P[1][1] - P[0][1]) / a], horiz = Math.abs(d[0]) >= Math.abs(d[1]);
  return { l: horiz ? a : b, p: horiz ? b : a };
}
export function dimPiece(n, p, quoi, val) {
  const D = dimsPiece(p); if (!D) return false; const k = val - D[quoi];
  const [x0, y0, x1, y1] = boite(p.pts), c = p.centre;
  /* mur de droite (largeur) ou du bas (longueur) */
  let best = null, bs = -1e9;
  p.f.forEach((q) => { const mx = (q.m.x1 + q.m.x2) / 2 - c[0], my = (q.m.y1 + q.m.y2) / 2 - c[1], d = dirMur(q.m); const s = quoi === "l" ? mx - 4 * Math.abs(d[0]) * (x1 - x0) : my - 4 * Math.abs(d[1]) * (y1 - y0); if (s > bs) { bs = s; best = q.m; } });
  const d = dirMur(best); let nx = -d[1], ny = d[0]; if ((quoi === "l" ? nx : ny) < 0) { nx = -nx; ny = -ny; }
  bougerNoeuds(n, groupeAligne(n, best.x1, best.y1, d[0], d[1]), nx * k, ny * k); return true;
}

/* ---------- toit ---------- */
/* Découpe un contour en rectangles qui se recouvrent (maisons en L, T, U) ; trou : contours déjà couverts par l’étage. */
export function rectangles(P, exclus = []) {
  let an = 0, bl = 0; const pond = {};
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = dist(p, q); let a = Math.atan2(q[1] - p[1], q[0] - p[0]) % (Math.PI / 2); if (a < 0) a += Math.PI / 2; const k = Math.round((a * 180) / Math.PI) % 90; pond[k] = (pond[k] || 0) + l; if (pond[k] > bl) { bl = pond[k]; an = a; } });
  const co = Math.cos(an), si = Math.sin(an), loc = (p) => [p[0] * co + p[1] * si, -p[0] * si + p[1] * co], Q = P.map(loc), X = exclus.map((e) => e.map(loc));
  const axe = (k) => { const v = [Q, ...X].flat().map((p) => p[k]).sort((a, b) => a - b), o = []; v.forEach((x) => { if (!o.length || x - o[o.length - 1] > 25) o.push(x); }); return o; };
  const xs = axe(0), ys = axe(1), W = xs.length - 1, H = ys.length - 1; if (W < 1 || H < 1 || W * H > 3000) return [];
  const in_ = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; in_.push(dansPoly(Q, x, y) && !X.some((e) => dansPoly(e, x, y))); }
  const cv = in_.map(() => false), R = [];
  for (let tour = 0; tour < 12; tour++) {
    let b = null, bs = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!in_[j * W + i]) continue; let mw = W;
      for (let y = j; y < H; y++) { let x = i; while (x < mw && in_[y * W + x]) x++; mw = x; if (mw <= i) break; let neuf = 0; for (let v = j; v <= y; v++) for (let u = i; u < mw; u++) if (!cv[v * W + u]) neuf += (xs[u + 1] - xs[u]) * (ys[v + 1] - ys[v]); if (neuf < 1) continue; const s = neuf * 1000 + (xs[mw] - xs[i]) * (ys[y + 1] - ys[j]); if (s > bs) { bs = s; b = [i, j, mw, y + 1]; } }
    }
    if (!b) break; for (let v = b[1]; v < b[3]; v++) for (let u = b[0]; u < b[2]; u++) cv[v * W + u] = true;
    const u0 = xs[b[0]], v0 = ys[b[1]], u1 = xs[b[2]], v1 = ys[b[3]], cu = (u0 + u1) / 2, cw = (v0 + v1) / 2;
    if (u1 - u0 > 60 && v1 - v0 > 60) R.push({ x: cu * co - cw * si, y: cu * si + cw * co, a: an, w: u1 - u0, h: v1 - v0 });
  }
  return R;
}
/* Repère d’un rectangle de toit : u le long du faîtage, v en travers. */
export function axeToit(r, toit) { let W = r.w, H = r.h, a = r.a, lg = W >= H; if (toit.sens % 2) lg = !lg; if (!lg) { [W, H] = [H, W]; a += Math.PI / 2; } return { W, H, a, co: Math.cos(a), si: Math.sin(a) }; }
/* Rectangles prêts pour le toit : une aile plus basse qui rejoint le corps principal s’arrête sur sa pente (noue). */
export function rectsToit(P, toit, type = toit.type, exclus = []) {
  const R = rectangles(P, exclus); if (type !== "2pans") return R; const X = R.map((r) => axeToit(r, toit));
  R.forEach((r, i) => { const A = X[i]; r.noue = {}; [-1, 1].forEach((s) => R.forEach((q, j) => {
    if (i === j) return; const B = X[j]; if (Math.abs(A.co * B.co + A.si * B.si) > 0.05 || A.H > B.H + 1 || (Math.abs(A.H - B.H) <= 1 && i < j)) return;
    const dans = (u, v) => { const x = r.x + u * A.co - v * A.si - q.x, y = r.y + u * A.si + v * A.co - q.y; return Math.abs(x * B.co + y * B.si) <= B.W / 2 + 2 && Math.abs(-x * B.si + y * B.co) <= B.H / 2 + 2; }; const e = s * (A.W / 2);
    if (!dans(e, -A.H / 2) || !dans(e, A.H / 2)) return; const c = (q.x - r.x) * A.co + (q.y - r.y) * A.si, bord = c - s * (B.H / 2); if (s * bord <= -A.W / 2 + 5) return; r.noue[s] = s * bord; })); });
  return R;
}
/* Montée du toit (cm) au point donné, au-dessus du haut des murs. */
export function monteeToit(R, toit, x, y, type = toit.type) {
  let m = -1; const tg = Math.tan((toit.pente * Math.PI) / 180);
  R.forEach((r) => {
    const co = Math.cos(r.a), si = Math.sin(r.a), dx = x - r.x, dy = y - r.y; let u = dx * co + dy * si, v = -dx * si + dy * co, W = r.w, H = r.h;
    let long = W >= H; if (toit.sens % 2) long = !long; if (!long) { [u, v] = [v, -u]; [W, H] = [H, W]; }
    if (Math.abs(u) > W / 2 + 1 || Math.abs(v) > H / 2 + 1) return; if (r.noue && type === "2pans") { const s = u > 0 ? 1 : -1, b = r.noue[s]; if (b != null && s * u > b + H / 2 - Math.abs(v)) return; }
    const k = type === "plat" ? 0 : type === "1pan" ? (toit.sens >= 2 ? H / 2 - v : v + H / 2) * tg : type === "4pans" ? Math.min(H / 2 - Math.abs(v), W / 2 - Math.abs(u)) * tg : (H / 2 - Math.abs(v)) * tg;
    m = Math.max(m, k);
  });
  return Math.max(0, m);
}
export const altitudes = (p) => { let z = 0; return p.niveaux.map((n, i) => { const a = z; z += n.h + (p.niveaux[i + 1] ? p.niveaux[i + 1].dalle : 20); return a; }); };
/* Emprise d’un escalier (contour au sol), et calcul des marches (Blondel). */
export function calculEsc(e, hauteur) {
  const nb = e.marches || Math.round(hauteur / 17.5), hm = hauteur / nb; let ligne;
  if (e.forme === "droit") ligne = e.p; else if (e.forme === "quart") ligne = e.p - e.larg / 2 + e.l - e.larg / 2; else if (e.forme === "demi") ligne = 2 * (e.p - e.larg / 2) + (e.l - e.larg); else ligne = 2 * Math.PI * (e.l / 2) * 0.62 * 0.92;
  const g = ligne / (nb - 1); return { nb, hm, giron: g, blondel: 2 * hm + g, ligne };
}
export const coinsObjet = (o) => { const a = ((o.r || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [[-o.l / 2, -o.p / 2], [o.l / 2, -o.p / 2], [o.l / 2, o.p / 2], [-o.l / 2, o.p / 2]].map(([x, y]) => [o.x + x * c - y * s, o.y + x * s + y * c]); };
/* Deux rectangles tournés se touchent-ils ? */
export function chevauche(A, B, marge = 0) {
  const ax = (P) => [[P[1][0] - P[0][0], P[1][1] - P[0][1]], [P[3][0] - P[0][0], P[3][1] - P[0][1]]];
  for (const d of [...ax(A), ...ax(B)]) { const l = Math.hypot(...d) || 1, f = (P) => { const v = P.map((p) => (p[0] * d[0] + p[1] * d[1]) / l); return [Math.min(...v), Math.max(...v)]; }; const [a, b] = f(A), [c, e] = f(B); if (b - marge <= c || e - marge <= a) return false; }
  return true;
}

/* ---------- surfaces ---------- */
export function surfaces(p, An) {
  let hab = 0, tot = 0; const liste = []; const der = p.niveaux.length - 1;
  p.niveaux.forEach((n, i) => {
    const A = An[i];
    A.pieces.forEach((q) => {
      const T = TYPES_PIECE[q.etiq.type] || TYPES_PIECE.piece; let a = q.aire, bas = 0;
      if (i === der && p.toit.combles && p.toit.type !== "plat") { const R = A.rects || (A.rects = A.contours.flatMap((c) => rectsToit(c, p.toit))); const [x0, y0, x1, y1] = boite(q.pts); let k = 0, ok = 0; const pas = 20; for (let x = x0 + pas / 2; x < x1; x += pas) for (let y = y0 + pas / 2; y < y1; y += pas) if (dansPoly(q.pts, x, y)) { k++; if (p.toit.pied + monteeToit(R, p.toit, x, y) >= 180) ok++; } bas = k ? a * (1 - ok / k) : 0; }
      /* escalier et trémie : la surface sous escalier est déduite */
      const esc = [...n.esc, ...(i ? p.niveaux[i - 1].esc : [])].filter((e) => dansPoly(q.pts, e.x, e.y)).reduce((t, e) => t + (e.l * e.p) / 1e4, 0);
      const h = T.hab && !T.vide ? Math.max(0, a - bas - Math.min(esc, a)) : 0; hab += h; if (!T.vide) tot += a; liste.push({ niv: n.nom, i, p: q, nom: nomPiece(q), aire: a, hab: h, bas, esc });
    });
  });
  return { hab, tot, liste };
}
