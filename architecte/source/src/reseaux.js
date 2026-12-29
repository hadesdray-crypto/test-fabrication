/* Réseaux de la maison : électricité, eau, évacuations, chauffage, ventilation.
   Que du calcul et du dessin. Unités : centimètres (voir modele.js).
   Ce sont des tracés de principe et des repères : un professionnel doit les vérifier. */
import { boite, chevauche, coinsObjet, dansPoly, decaler, dirMur, dist, infoOuv, lon, nomPiece, projSeg, r1, surfaces, altitudes, TYPES_PIECE } from "./modele.js";
import { cat, creerMeuble, avant } from "./outils.js";

/* ================= TOUS LES CHIFFRES DE NORME (à corriger ici) ================= */
export const REGLES = {
  prises: {
    sejour_m2: 4,            // séjour : 1 prise par tranche de 4 m²
    sejour_min: 5,           // séjour : au moins 5 prises
    sejour_grand_m2: 28,     // au-delà de 28 m²…
    sejour_grand_min: 7,     // …au moins 7 prises
    chambre: 3,              // chambre et bureau
    cuisine: 6,              // cuisine
    cuisine_plan: 4,         // dont au-dessus du plan de travail
    cuisine_petite_m2: 4,    // cuisine de 4 m² ou moins…
    cuisine_petite: 3,       // …3 prises
    autre_m2: 4,             // autres pièces de plus de 4 m²…
    autre: 1,                // …1 prise (couloir : toujours 1)
    bain: 1,                 // salle de bain : 1 prise hors des zones d’eau
    distance_eau: 60,        // pas de prise à moins de 60 cm d’une baignoire ou douche
    hauteur_min: 5,          // axe de la prise : 5 cm du sol au moins
    hauteur_max: 130,        // … et 1,30 m au plus
    hauteur_pose: 30,        // hauteur de l’axe choisie pour la pose automatique
    hauteur_plan: 110,       // hauteur de l’axe au-dessus d’un plan de travail
  },
  lumiere: { par_piece: 1 },                                   // un point d’éclairage par pièce
  interrupteurs: {
    par_piece: 1,            // un interrupteur par pièce, près de la porte
    hauteur_min: 90, hauteur_max: 130, hauteur_pose: 110,      // axe
    pose_max_par_piece: 3,   // pose automatique : au plus 3 par pièce (une par porte)
    distance_porte: 15,      // distance au bord de la porte, côté poignée
  },
  tableau: { hauteur_min: 90, hauteur_min_avec_porte: 50, hauteur_max: 180 }, // bas et haut du tableau (50 cm admis s’il a une porte)
  circuits: {
    prises: { max: 12, disj: "20 A", section: "2,5 mm²" },      // (en 1,5 mm² et 16 A : 8 au plus)
    cuisine: { max: 6, disj: "20 A", section: "2,5 mm²" },      // prises de cuisine : ligne à part, 6 au plus
    lumiere: { max: 8, disj: "10 A", section: "1,5 mm²", deux_au_dela_m2: 35 }, // 2 lignes de lumière au-delà de 35 m²
    chauffage: [             // par tranche de puissance (watts)
      { w: 2250, disj: "10 A", section: "1,5 mm²" },
      { w: 4500, disj: "20 A", section: "2,5 mm²" },
    ],
  },
  /* lignes réservées : une par appareil */
  reserves: {
    plaque: { nom: "Plaque de cuisson", disj: "32 A", section: "6 mm²" },
    cuisiniere: { nom: "Cuisinière", disj: "32 A", section: "6 mm²" },
    "four-colonne": { nom: "Four", disj: "20 A", section: "2,5 mm²" },
    "lave-vaisselle": { nom: "Lave-vaisselle", disj: "20 A", section: "2,5 mm²" },
    "lave-linge": { nom: "Lave-linge", disj: "20 A", section: "2,5 mm²" },
    "seche-linge": { nom: "Sèche-linge", disj: "20 A", section: "2,5 mm²" },
    "chauffe-eau": { nom: "Chauffe-eau", disj: "20 A", section: "2,5 mm²" },
    congelateur: { nom: "Congélateur", disj: "20 A", section: "2,5 mm²" },
    "borne-recharge": { nom: "Borne de recharge", disj: "40 A", section: "10 mm²" },
    vmc: { nom: "Ventilation", disj: "2 A", section: "1,5 mm²" },
    pac: { nom: "Pompe à chaleur", disj: "32 A", section: "6 mm²" },
    clim: { nom: "Climatiseur", disj: "20 A", section: "2,5 mm²" },
    chaudiere: { nom: "Chaudière", disj: "16 A", section: "1,5 mm²" },
  },
  differentiels: { sensibilite: "30 mA", min: 2, circuits_max: 8 },
  alimentation: { lavabo: 12, wc: 12, lavemains: 12, evier: 16, douche: 16, baignoire: 16, machine: 16 }, // diamètres en mm
  evacuation: {
    lavabo: 32, evier: 40, douche: 40, baignoire: 40, machine: 40, wc: 100,                              // diamètres en mm
    pente_min: 1, pente_max: 3, pente: 2,                        // centimètres par mètre
    longueur_max: { 32: 8, 40: 8, 100: 4 },                      // mètres avant la descente, par diamètre
  },
  ventilation: { pieces: ["cuisine", "bain", "wc", "buanderie"] }, // pièces avec bouche d’extraction
};

export const COUCHES = [
  { id: "elec", nom: "Électricité", couleur: "#d98200" },
  { id: "eau", nom: "Eau froide et chaude", couleur: "#1e78d2" },
  { id: "evac", nom: "Évacuations", couleur: "#8a5a2b" },
  { id: "chauf", nom: "Chauffage", couleur: "#d0486f" },
  { id: "air", nom: "Ventilation", couleur: "#3fa58a" },
];
const C_FROIDE = "#1e78d2", C_CHAUDE = "#e0392b", C_EVAC = "#8a5a2b", C_CHAUF = "#d0486f", C_AIR = "#3fa58a";
const TEINTES = ["#e08600", "#7b3fc4", "#108a62", "#b92f7c", "#7d8a00", "#3b5bd0", "#a8481c", "#00808f", "#8d6a00", "#5c6b7a", "#6e9b2e", "#9a3f9f"];

/* ================= OBJETS DU CATALOGUE UTILES ================= */
/* prise : nombre de prises ; inter ; lum : point d’éclairage ; reserve : lignes réservées ;
   alim : eau (f = froide, c = chaude, d = diamètre) ; evac : diamètre ; chauf : radiateur (watts) ; air : bouche */
const AL = REGLES.alimentation, EV = REGLES.evacuation;
const OBJETS = {
  prise: { prise: 1 }, "prise-double": { prise: 2 },
  interrupteur: { inter: 1 }, "va-et-vient": { inter: 1 },
  plafonnier: { lum: 1 }, suspension: { lum: 1 }, "suspension-globe": { lum: 1 }, "suspension-triple": { lum: 1 }, lustre: { lum: 1 }, spot: { lum: 1 }, "rail-spots": { lum: 1 }, reglette: { lum: 1 }, applique: { lum: 1 }, lanterne: { lum: 1 }, "miroir-bain": { lum: 1 },
  plaque: { reserve: ["plaque"] }, cuisiniere: { reserve: ["cuisiniere"] }, "four-colonne": { reserve: ["four-colonne"] },
  "lave-vaisselle": { reserve: ["lave-vaisselle"], alim: { f: 1, d: AL.machine }, evac: EV.machine },
  "lave-linge": { reserve: ["lave-linge"], alim: { f: 1, d: AL.machine }, evac: EV.machine },
  "seche-linge": { reserve: ["seche-linge"] },
  "colonne-linge": { reserve: ["lave-linge", "seche-linge"], alim: { f: 1, d: AL.machine }, evac: EV.machine },
  "chauffe-eau": { reserve: ["chauffe-eau"], source: 1 }, chaudiere: { reserve: ["chaudiere"], source: 2 }, "pompe-a-chaleur": { reserve: ["pac"], source: 3 },
  congelateur: { reserve: ["congelateur"] }, "borne-recharge": { reserve: ["borne-recharge"] }, "caisson-vmc": { reserve: ["vmc"], caisson: 1 }, climatiseur: { reserve: ["clim"] },
  evier: { alim: { f: 1, c: 1, d: AL.evier }, evac: EV.evier }, "evier-60": { alim: { f: 1, c: 1, d: AL.evier }, evac: EV.evier }, "bac-laver": { alim: { f: 1, c: 1, d: AL.evier }, evac: EV.evier },
  vasque: { alim: { f: 1, c: 1, d: AL.lavabo }, evac: EV.lavabo }, "double-vasque": { alim: { f: 1, c: 1, d: AL.lavabo }, evac: EV.lavabo }, "lavabo-colonne": { alim: { f: 1, c: 1, d: AL.lavabo }, evac: EV.lavabo },
  "lave-mains": { alim: { f: 1, d: AL.lavemains }, evac: EV.lavabo }, bidet: { alim: { f: 1, c: 1, d: AL.lavabo }, evac: EV.lavabo }, urinoir: { alim: { f: 1, d: AL.lavabo }, evac: EV.evier },
  wc: { alim: { f: 1, d: AL.wc }, evac: EV.wc }, "wc-suspendu": { alim: { f: 1, d: AL.wc }, evac: EV.wc },
  "douche-90": { alim: { f: 1, c: 1, d: AL.douche }, evac: EV.douche, eau_zone: 1 }, "douche-120": { alim: { f: 1, c: 1, d: AL.douche }, evac: EV.douche, eau_zone: 1 }, "douche-italienne": { alim: { f: 1, c: 1, d: AL.douche }, evac: EV.douche, eau_zone: 1 },
  "baignoire-170": { alim: { f: 1, c: 1, d: AL.baignoire }, evac: EV.baignoire, eau_zone: 1 }, "baignoire-ilot": { alim: { f: 1, c: 1, d: AL.baignoire }, evac: EV.baignoire, eau_zone: 1 }, "baignoire-angle": { alim: { f: 1, c: 1, d: AL.baignoire }, evac: EV.baignoire, eau_zone: 1 },
  radiateur: { chauf: 1000 }, "radiateur-vertical": { chauf: 1500 }, "seche-serviettes": { chauf: 750 },
  vmc: { air: 1 },
  "tableau-electrique": { tableau: 1 }, "arrivee-eau": { arrivee: 1 }, "regard-egout": { sortie: 1 },
};
const info = (o) => OBJETS[o.type] || {};
const nomObjet = (o) => (cat(o.type) || {}).nom || o.type;

/* ================= consommations (ordres de grandeur, modifiables) ================= */
export const CONSO = {
  appareils: { // kWh par an et par appareil
    frigo: 250, "frigo-americain": 450, "colonne-frigo": 200, "cave-a-vin": 150, congelateur: 300,
    "lave-linge": 150, "seche-linge": 350, "colonne-linge": 500, "lave-vaisselle": 250,
    plaque: 200, cuisiniere: 350, "four-colonne": 180, "micro-ondes": 50, cafetiere: 50, hotte: 30,
    tele: 150, "tele-murale": 190, ordinateur: 150, imprimante: 20, "box-internet": 90, aquarium: 250,
    climatiseur: 300, "borne-recharge": 2000, spa: 2000, piscine: 1200, aspirateur: 25,
  },
  lumiere: { watts: 8, watts_spot: 5, heures: 1000 }, // ampoules à économie d’énergie
  lampes: ["lampadaire", "lampadaire-arc", "lampe-table"],
  ventilation: 200,
  eau_chaude_par_personne: 800,            // kWh par an
  chauffage_dpe: { A: 25, B: 50, C: 80, D: 120, E: 170, F: 230, G: 300 }, // kWh par m² et par an
  chauffage_niveau: { "bien isolé": 50, moyen: 110, "peu isolé": 200 },
  rendement_pompe: 3,                      // une pompe à chaleur consomme 3 fois moins
  prix: 0.2, prix_gaz: 0.11,               // euros par kWh
};

/* ================= pièces et points ================= */
const typeP = (q) => TYPES_PIECE[q.etiq.type] || TYPES_PIECE.piece;
const interieur = (q) => !typeP(q).vide && !typeP(q).dehors;
const genre = (q) => { const t = q.etiq.type; return t === "sejour" || t === "salon" || t === "sam" ? "sejour" : t === "chambre" || t === "enfant" || t === "bureau" ? "chambre" : t === "cuisine" || t === "bain" || t === "couloir" ? t : "autre"; };
const dedansPiece = (q, x, y) => dansPoly(q.pts, x, y) && !q.trous.some((t) => dansPoly(t, x, y));
function distRing(R, x, y) { let d = 1e9; for (let k = 0; k < R.length; k++) { const p = R[k], s = R[(k + 1) % R.length]; d = Math.min(d, projSeg(x, y, p[0], p[1], s[0], s[1]).d); } return d; }
function pieceDe(A, x, y, proche = 1e9) {
  let q = A.pieces.find((q) => interieur(q) && dedansPiece(q, x, y)) || A.pieces.find((q) => interieur(q) && dansPoly(q.axe, x, y) && !q.trousAxe.some((t) => dansPoly(t, x, y)));
  if (q) return q;
  let bd = proche; A.pieces.forEach((c) => { if (!interieur(c)) return; const d = distRing(c.pts, x, y); if (d < bd) { bd = d; q = c; } });
  return q || null;
}
/* point d’un appareil contre son dos (là où arrivent tuyaux et câble) */
function dos(A, o) {
  if (o.p <= 12) return [o.x, o.y];
  const f = avant(o), k = o.p / 2 - Math.min(8, o.p / 3), x = o.x - f[0] * k, y = o.y - f[1] * k;
  return A.pieces.some((q) => interieur(q) && dedansPiece(q, x, y)) ? [x, y] : [o.x, o.y];
}
const distObjet = (o, x, y) => { const a = (-(o.r || 0) * Math.PI) / 180, dx = x - o.x, dy = y - o.y, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a); return Math.hypot(Math.max(0, Math.abs(u) - o.l / 2), Math.max(0, Math.abs(v) - o.p / 2)); };
const zonesEau = (n) => n.meubles.filter((o) => info(o).eau_zone);
const presEau = (Z, x, y) => Z.some((z) => distObjet(z, x, y) < REGLES.prises.distance_eau);
const axeH = (o) => (o.alt || 0) + o.h / 2;
const objetsDe = (n, A, q) => n.meubles.filter((o) => pieceDe(A, o.x, o.y, 40) === q);

/* ================= besoins électriques ================= */
function voulu(q) {
  const P = REGLES.prises, g = genre(q), a = q.aire;
  if (g === "sejour") return { prises: Math.max(a > P.sejour_grand_m2 ? P.sejour_grand_min : P.sejour_min, Math.ceil(a / P.sejour_m2 - 0.01)), plan: 0 };
  if (g === "chambre") return { prises: P.chambre, plan: 0 };
  if (g === "cuisine") return a <= P.cuisine_petite_m2 ? { prises: P.cuisine_petite, plan: Math.min(P.cuisine_plan, P.cuisine_petite) } : { prises: P.cuisine, plan: P.cuisine_plan };
  if (g === "bain") return { prises: P.bain, plan: 0 };
  if (g === "couloir") return { prises: P.autre, plan: 0 };
  return { prises: a > P.autre_m2 ? P.autre : 0, plan: 0 };
}
const surPlan = (o) => axeH(o) >= 90 && axeH(o) <= REGLES.prises.hauteur_max;
function besoinPiece(n, A, q, i) {
  const V = voulu(q), Z = zonesEau(n), L = objetsDe(n, A, q);
  let pr = 0, plan = 0, lu = 0, it = 0; const rem = [];
  L.forEach((o) => {
    const f = info(o);
    if (f.prise) { if (presEau(Z, o.x, o.y)) rem.push("Une prise est trop près de l’eau : elle ne compte pas."); else { pr += f.prise; if (surPlan(o)) plan += f.prise; } }
    if (f.lum) lu += 1; if (f.inter) it += 1;
  });
  if (V.plan && plan < V.plan) rem.push(`Il faut ${V.plan} prises au-dessus du plan de travail, il y en a ${plan}.`);
  if (pr < V.prises) rem.push(`Il manque ${V.prises - pr} prise${V.prises - pr > 1 ? "s" : ""}.`);
  if (lu < REGLES.lumiere.par_piece) rem.push("Pas de lumière au plafond ou au mur.");
  if (it < REGLES.interrupteurs.par_piece) rem.push("Pas d’interrupteur.");
  return { niv: i, piece: q.id, nom: nomPiece(q), prises: { voulu: V.prises, pose: pr }, plan: { voulu: V.plan, pose: plan }, lumieres: { voulu: REGLES.lumiere.par_piece, pose: lu }, interrupteurs: { voulu: REGLES.interrupteurs.par_piece, pose: it }, remarques: rem };
}
export function besoinsElec(p, An) {
  const R = [];
  p.niveaux.forEach((n, i) => An[i].pieces.forEach((q) => { if (interieur(q)) R.push(besoinPiece(n, An[i], q, i)); }));
  return R;
}

/* ================= pose automatique ================= */
/* ouvertures qui touchent une pièce : [{o, m, x, y, d, n}] (n : vers l’intérieur de la pièce) */
function ouverturesDe(n, A, q) {
  return n.ouv.map((o) => {
    const m = n.murs.find((k) => k.id === o.mur); if (!m) return null;
    const g = A.cotes[m.id + "g"] === q, dr = A.cotes[m.id + "d"] === q; if (!g && !dr) return null;
    const d = dirMur(m), nn = g ? [-d[1], d[0]] : [d[1], -d[0]];
    return { o, m, d, n: nn, x: m.x1 + d[0] * o.t, y: m.y1 + d[1] * o.t, inf: infoOuv(o.type) };
  }).filter(Boolean);
}
/* le point (sur la face du mur) est-il devant une porte ou une fenêtre basse ? */
function devantOuv(n, x, y, marge, hMax = 45) {
  return n.ouv.some((o) => {
    const m = n.murs.find((k) => k.id === o.mur); if (!m || (o.al || 0) >= hMax) return false;
    const d = dirMur(m), t = (x - m.x1) * d[0] + (y - m.y1) * d[1], e = Math.abs(-(x - m.x1) * d[1] + (y - m.y1) * d[0]);
    return e < m.ep / 2 + 12 && Math.abs(t - o.t) < o.l / 2 + marge;
  });
}
/* toutes les places possibles le long des murs d’une pièce, tous les 10 cm */
function placesMur(q) {
  const R = [];
  [q.pts, ...q.trous].forEach((P) => P.forEach((p, i) => {
    const s = P[(i + 1) % P.length], L = dist(p, s); if (L < 24) return;
    const d = [(s[0] - p[0]) / L, (s[1] - p[1]) / L], nn = [-d[1], d[0]], nb = Math.floor((L - 24) / 10);
    for (let k = 0; k <= nb; k++) { const t = 12 + k * 10 + (L - 24 - nb * 10) / 2; R.push({ x: p[0] + d[0] * t, y: p[1] + d[1] * t, n: nn, d, bord: Math.min(t, L - t), r: (((Math.atan2(-nn[0], nn[1]) * 180) / Math.PI) + 360) % 360 }); }
  }));
  return R;
}
function ajouter(n, type, c, alt) {
  const o = creerMeuble(type, 0, 0, Math.round(c.r * 10) / 10);
  o.x = r1(c.x + c.n[0] * (o.p / 2)); o.y = r1(c.y + c.n[1] * (o.p / 2)); o.alt = Math.round(alt); n.meubles.push(o); return o;
}
/* place libre pour un petit appareil mural à la hauteur z (centre), largeur l */
function libreMur(n, Z, c, z, l, niveau) {
  const x = c.x + c.n[0] * 2, y = c.y + c.n[1] * 2;
  if (c.bord < l / 2 + 4) return false;
  if (devantOuv(n, c.x, c.y, l / 2 + 4, z + 8)) return false;
  if (presEau(Z, x, y)) return false;
  if (n.esc.some((e) => distObjet(e, x, y) < 6)) return false;
  if (n.meubles.some((o) => { const f = info(o); if (!f.prise && !f.inter && !f.tableau) return false; return Math.hypot(o.x - x, o.y - y) < (o.l + l) / 2 + 6 && Math.abs(axeH(o) - z) < 40; })) return false;
  if (niveau >= 2) return true; /* dernier recours : derrière un meuble */
  const zone = coinsObjet({ x: c.x + c.n[0] * 7, y: c.y + c.n[1] * 7, r: c.r, l, p: 12 });
  return !n.meubles.some((o) => {
    if (o.type === "tapis" || (cat(o.type) || {}).pose === "plafond" || o.h < 12) return false;
    const f = info(o); if (f.prise || f.inter) return false;
    const z0 = o.alt || 0, z1 = z0 + o.h;
    /* au niveau 1 : seuls gênent les meubles hauts, les radiateurs et ce qui est à la même hauteur */
    const gene = niveau === 0 ? z1 > z - 4 && z0 < z + 4 : (z1 > 100 && z0 < z + 4) || (f.chauf && z0 < z + 4 && z1 > z - 4);
    return gene && chevauche(zone, coinsObjet(o), 1);
  });
}
/* prises réparties : on choisit à chaque fois la place la plus loin des prises déjà là */
function poserPrises(n, A, q, combien, z, filtre) {
  const Z = zonesEau(n), places = placesMur(q); let reste = combien, nb = 0;
  for (let niveau = 0; niveau < 3 && reste > 0; niveau++) {
    while (reste > 0) {
      const type = reste >= 2 ? "prise-double" : "prise", l = reste >= 2 ? 16 : 8;
      const deja = n.meubles.filter((o) => info(o).prise && dansPoly(q.axe, o.x, o.y));
      const portes = ouverturesDe(n, A, q).filter((v) => v.o.al === 0);
      let best = null, bs = -1e9;
      places.forEach((c) => {
        if (filtre && !filtre(c, niveau)) return; if (!libreMur(n, Z, c, z, l, niveau)) return;
        let e = 400; deja.forEach((o) => (e = Math.min(e, Math.hypot(o.x - c.x, o.y - c.y))));
        if (!deja.length) portes.forEach((v) => (e = Math.min(e, Math.hypot(v.x - c.x, v.y - c.y))));
        const s = e - Math.abs(c.bord - 35) * 0.15; if (s > bs) { bs = s; best = c; }
      });
      if (!best) break;
      const o = ajouter(n, type, best, z - 4); reste -= info(o).prise; nb++;
    }
  }
  return nb;
}
/* places au-dessus d’un plan de travail (meubles bas de cuisine, sauf évier et plaque) */
function filtrePlan(n) {
  const bas = n.meubles.filter((o) => /^(meuble-bas|meuble-angle|lave-vaisselle|lave-linge|seche-linge|plan-snack)/.test(o.type));
  const non = n.meubles.filter((o) => /^(evier|plaque|cuisiniere|four-colonne|colonne|frigo)/.test(o.type));
  return (c, niveau) => {
    const x = c.x + c.n[0] * 30, y = c.y + c.n[1] * 30;
    if (non.some((o) => distObjet(o, x, y) < (niveau ? 2 : 14))) return false;
    return niveau ? true : bas.some((o) => distObjet(o, x, y) < 8);
  };
}
function poserInterrupteur(n, A, q, combien) {
  const I = REGLES.interrupteurs, Z = zonesEau(n), z = I.hauteur_pose;
  const rang = (v) => { const autre = A.cotes[v.m.id + (A.cotes[v.m.id + "g"] === q ? "d" : "g")]; return (v.o.type === "porte-entree" ? -3 : autre && /couloir|entree/.test(autre.etiq.type) ? -2 : v.inf.fam === "porte" ? 0 : 3) + (v.inf.rendu === "vide" ? 1 : 0); };
  const portes = ouverturesDe(n, A, q).filter((v) => v.o.al === 0 && v.inf.rendu !== "garage").sort((a, b) => rang(a) - rang(b));
  const places = placesMur(q); let nb = 0;
  const pose = (cible, loin) => {
    let best = null, bd = loin;
    places.forEach((c) => { if (!libreMur(n, Z, c, z, 8, 1) && !libreMur(n, Z, c, z, 8, 2)) return; const d = Math.hypot(c.x - cible[0], c.y - cible[1]); if (d < bd) { bd = d; best = c; } });
    if (!best) return false;
    /* on affine au centimètre le long du mur, vers le bord de la porte */
    const t = (cible[0] - best.x) * best.d[0] + (cible[1] - best.y) * best.d[1], k = Math.max(-8, Math.min(8, t)), a = Object.assign({}, best, { x: best.x + best.d[0] * k, y: best.y + best.d[1] * k });
    ajouter(n, "interrupteur", libreMur(n, Z, a, z, 8, 2) ? a : best, z - 4); nb++; return true;
  };
  for (const v of portes) {
    if (nb >= combien) break;
    const sx = v.o.sens & 2 ? -1 : 1, face = (s) => [v.x + v.d[0] * s * (v.o.l / 2 + I.distance_porte) + v.n[0] * (v.m.ep / 2), v.y + v.d[1] * s * (v.o.l / 2 + I.distance_porte) + v.n[1] * (v.m.ep / 2)];
    const pres = n.meubles.some((o) => info(o).inter && dansPoly(q.axe, o.x, o.y) && Math.hypot(o.x - v.x, o.y - v.y) < v.o.l / 2 + 45);
    if (pres) continue;
    if (!pose(face(sx), 18)) if (!pose(face(-sx), 18)) pose(face(sx), 120);
  }
  if (nb < combien && !portes.length) pose(q.centre, 1e9);
  if (!nb && !n.meubles.some((o) => info(o).inter && dansPoly(q.axe, o.x, o.y))) pose(portes.length ? [portes[0].x, portes[0].y] : q.centre, 1e9);
  return nb;
}
export function completerElec(p, An, i) {
  const n = p.niveaux[i], A = An[i]; let nb = 0;
  const poserPlafond = (type, x, y) => { const o = creerMeuble(type, r1(x), r1(y)); o.alt = Math.max(150, n.h - o.h); n.meubles.push(o); nb++; return o; };
  A.pieces.forEach((q) => {
    if (!interieur(q)) return;
    let B = besoinPiece(n, A, q, i);
    if (B.lumieres.pose < B.lumieres.voulu) poserPlafond("plafonnier", q.centre[0], q.centre[1]);
    /* interrupteurs : un par porte dans les pièces de passage, sinon un */
    const g = genre(q), portes = ouverturesDe(n, A, q).filter((v) => v.o.al === 0 && v.inf.rendu !== "garage" && v.inf.rendu !== "vide" && v.inf.fam === "porte").length;
    const cible = g === "couloir" || g === "sejour" || q.etiq.type === "entree" ? Math.max(1, Math.min(portes, REGLES.interrupteurs.pose_max_par_piece)) : 1;
    if (B.interrupteurs.pose < cible) nb += poserInterrupteur(n, A, q, cible - B.interrupteurs.pose);
    if (B.plan.voulu > B.plan.pose) nb += poserPrises(n, A, q, B.plan.voulu - B.plan.pose, REGLES.prises.hauteur_plan, filtrePlan(n));
    B = besoinPiece(n, A, q, i);
    if (B.prises.voulu > B.prises.pose) nb += poserPrises(n, A, q, B.prises.voulu - B.prises.pose, REGLES.prises.hauteur_pose);
    /* bouche d’extraction : loin de la porte, près d’un angle */
    if (REGLES.ventilation.pieces.includes(q.etiq.type) && !objetsDe(n, A, q).some((o) => info(o).air)) {
      const porte = ouverturesDe(n, A, q).find((v) => v.o.al === 0), R = decaler(q.pts, 28); let best = q.centre, bd = -1;
      R.forEach((s) => { if (!dedansPiece(q, s[0], s[1])) return; const d = porte ? Math.hypot(s[0] - porte.x, s[1] - porte.y) : 0; if (d > bd) { bd = d; best = s; } });
      poserPlafond("vmc", best[0], best[1]);
    }
  });
  if (!n.meubles.some((o) => o.type === "detecteur-fumee")) {
    const L = A.pieces.filter(interieur).sort((a, b) => (/couloir|entree/.test(b.etiq.type) ? 1 : 0) - (/couloir|entree/.test(a.etiq.type) ? 1 : 0) || b.aire - a.aire);
    if (L.length) { const q = L[0], x = q.centre[0] + 40; poserPlafond("detecteur-fumee", dedansPiece(q, x, q.centre[1]) ? x : q.centre[0], q.centre[1]); }
  }
  return nb;
}

/* ================= graphe de passage d’un niveau ================= */
function preparer(n, A) {
  const pieces = A.pieces.filter(interieur);
  const murA = (x, y) => n.murs.find((m) => projSeg(x, y, m.x1, m.y1, m.x2, m.y2).d < m.ep / 2 + 0.5);
  const passages = n.ouv.map((o) => {
    const m = n.murs.find((k) => k.id === o.mur); if (!m || (o.al || 0) > 0) return null;
    const a = A.cotes[m.id + "g"], b = A.cotes[m.id + "d"]; if (!a || !b || a === b || !interieur(a) || !interieur(b)) return null;
    const d = dirMur(m); return { a, b, x: m.x1 + d[0] * o.t, y: m.y1 + d[1] * o.t, n: [-d[1], d[0]], ep: m.ep };
  }).filter(Boolean);
  return { n, A, pieces, murA, passages };
}
/* T : points à relier [{x,y}] ; d : distance au mur (voie de la couche) */
function graphe(N, d, T) {
  const nd = [], noeud = (x, y, q) => { const v = { i: nd.length, x, y, q, v: [] }; nd.push(v); return v; };
  const lien = (a, b, pen = 0, k = 1) => { const L = Math.hypot(a.x - b.x, a.y - b.y); a.v.push([b, L * k + pen]); b.v.push([a, L * k + pen]); };
  const anneaux = [], parPiece = new Map();
  N.pieces.forEach((q) => {
    const [x0, y0, x1, y1] = boite(q.pts), e = Math.min(d, 0.3 * Math.min(x1 - x0, y1 - y0)), L = [];
    [q.pts, ...q.trous].forEach((P) => { const R = decaler(P, e); if (R.length < 3) return; const a = { q, R, s: R.map((s) => noeud(s[0], s[1], q)), pts: R.map(() => []) }; L.push(a); anneaux.push(a); });
    parPiece.set(q, L);
  });
  const attache = (a, k, t) => {
    const n0 = a.R.length, p = a.R[k], s = a.R[(k + 1) % n0], L = dist(p, s);
    if (t * L < 3) return a.s[k]; if ((1 - t) * L < 3) return a.s[(k + 1) % n0];
    const deja = a.pts[k].find((u) => Math.abs(u.t - t) * L < 3); if (deja) return deja.v;
    const v = noeud(p[0] + (s[0] - p[0]) * t, p[1] + (s[1] - p[1]) * t, a.q); a.pts[k].push({ t, v }); return v;
  };
  const projeter = (q, x, y) => { let b = null; (parPiece.get(q) || []).forEach((a) => a.R.forEach((p, k) => { const s = a.R[(k + 1) % a.R.length], j = projSeg(x, y, p[0], p[1], s[0], s[1]); if (!b || j.d < b.d) b = { a, k, t: j.t, d: j.d, x: j.x, y: j.y }; })); return b; };
  /* points à relier */
  const bornes = T.map((pt) => {
    const q = pieceDe(N.A, pt.x, pt.y, 1e9), v = noeud(pt.x, pt.y, q); v.borne = 1; if (!q) return v;
    const C = []; (parPiece.get(q) || []).forEach((a) => a.R.forEach((p, k) => { const s = a.R[(k + 1) % a.R.length], j = projSeg(pt.x, pt.y, p[0], p[1], s[0], s[1]); C.push({ a, k, j }); }));
    C.sort((a, b) => a.j.d - b.j.d); if (!C.length) return v;
    const pres = C[0].j.d <= d + 30;
    (pres ? C.slice(0, 1) : C.filter((c, k) => !k || (c.j.t > 0.001 && c.j.t < 0.999 && dedansPiece(q, (pt.x + c.j.x) / 2, (pt.y + c.j.y) / 2)))).forEach((c) => lien(v, attache(c.a, c.k, c.j.t), 1, pres ? 1 : 1.1));
    return v;
  });
  /* portes et grandes ouvertures */
  const seuils = new Map(), seuil = (q, v) => { if (!seuils.has(q)) seuils.set(q, []); seuils.get(q).push(v); };
  N.passages.forEach((o) => {
    const e = o.ep / 2 + d, a = projeter(o.a, o.x + o.n[0] * e, o.y + o.n[1] * e), b = projeter(o.b, o.x - o.n[0] * e, o.y - o.n[1] * e);
    if (!a || !b) return;
    const u = attache(a.a, a.k, a.t), v = attache(b.a, b.k, b.t); lien(u, v); seuil(o.a, u); seuil(o.b, v);
  });
  /* deux portes face à face : on traverse tout droit plutôt que de faire le tour */
  const libre = (q, a, b) => [0.15, 0.3, 0.5, 0.7, 0.85].every((t) => dedansPiece(q, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
  seuils.forEach((l, q) => l.forEach((a, i) => l.slice(i + 1).forEach((b) => {
    if (Math.hypot(a.x - b.x, a.y - b.y) <= 30) return;
    if (Math.abs(a.x - b.x) < 3 || Math.abs(a.y - b.y) < 3) { if (libre(q, a, b)) lien(a, b, 0, 1.03); return; }
    /* pas tout à fait en face : un seul coude d’équerre */
    for (const c of [{ x: a.x, y: b.y }, { x: b.x, y: a.y }]) if (dedansPiece(q, c.x, c.y) && libre(q, a, c) && libre(q, c, b)) { const v = noeud(c.x, c.y, q); lien(a, v, 0, 1.03); lien(v, b, 0, 1.03); break; }
  })));
  /* traversées de cloison : droit à travers, avec une pénalité */
  const departs = [];
  anneaux.forEach((a) => { a.s.forEach((v) => departs.push(v)); a.pts.forEach((l) => l.forEach((u) => departs.push(u.v))); });
  const ecart = 2 * d + 48;
  departs.forEach((v) => {
    N.pieces.forEach((q) => {
      if (q === v.q) return; const j = projeter(q, v.x, v.y); if (!j || j.d > ecart || j.d < 1) return;
      /* seulement d’équerre par rapport au mur d’en face */
      const p = j.a.R[j.k], s = j.a.R[(j.k + 1) % j.a.R.length], L = dist(p, s) || 1;
      if (Math.abs(((v.x - j.x) * (s[0] - p[0]) + (v.y - j.y) * (s[1] - p[1])) / L) > 3) return;
      const m = N.murA((v.x + j.x) / 2, (v.y + j.y) / 2); if (!m) return;
      lien(v, attache(j.a, j.k, j.t), m.type === "porteur" ? 350 : m.type === "ext" ? 800 : 120);
    });
  });
  anneaux.forEach((a) => a.s.forEach((s, k) => { let u = s; a.pts[k].sort((x, y) => x.t - y.t).forEach((w) => { lien(u, w.v); u = w.v; }); lien(u, a.s[(k + 1) % a.s.length]); }));
  return { nd, bornes };
}
/* Plus courts chemins depuis un ensemble de nœuds ; s’arrête au premier but atteint. */
function chemin(nd, sources, buts, racine) {
  const D = new Array(nd.length).fill(Infinity), P = new Array(nd.length).fill(null), tas = [];
  const push = (d, v) => { let i = tas.push([d, v]) - 1; while (i) { const j = (i - 1) >> 1; if (tas[j][0] <= d) break; tas[i] = tas[j]; i = j; } tas[i] = [d, v]; };
  const pop = () => { const r = tas[0], x = tas.pop(); if (tas.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= tas.length) break; if (c + 1 < tas.length && tas[c + 1][0] < tas[c][0]) c++; if (tas[c][0] >= x[0]) break; tas[i] = tas[c]; i = c; } tas[i] = x; } return r; };
  sources.forEach((v) => { D[v.i] = 0; push(0, v); });
  while (tas.length) {
    const [d, v] = pop(); if (d > D[v.i]) continue;
    if (buts.has(v)) return { but: v, P };
    if (v.borne && v !== racine) continue;
    for (const [w, c] of v.v) { const e = d + c; if (e < D[w.i]) { D[w.i] = e; P[w.i] = v; push(e, w); } }
  }
  return { but: null, P };
}
/* Arbre reliant la racine à tous les points, en partageant les troncs. */
function arbre(G, racine, bornes) {
  const fils = new Map(), pere = new Map(), dedans = [racine], vu = new Set(dedans), buts = new Set(bornes.filter((b) => b !== racine));
  const relierN = (a, b) => { pere.set(b, a); if (!fils.has(a)) fils.set(a, []); fils.get(a).push(b); };
  while (buts.size) {
    const r = chemin(G.nd, dedans, buts, racine);
    if (!r.but) { /* point isolé : ligne droite depuis le plus proche */
      const b = buts.values().next().value; let best = racine, bd = 1e12; dedans.forEach((v) => { if (v.borne && v !== racine) return; const e = Math.hypot(v.x - b.x, v.y - b.y); if (e < bd) { bd = e; best = v; } });
      relierN(best, b); vu.add(b); dedans.push(b); buts.delete(b); continue;
    }
    const ch = []; let v = r.but; while (v && !vu.has(v)) { ch.push(v); v = r.P[v.i]; }
    let u = v || racine; for (let k = ch.length - 1; k >= 0; k--) { relierN(u, ch[k]); u = ch[k]; vu.add(u); dedans.push(u); buts.delete(u); }
  }
  return { fils, pere };
}
/* Découpe l’arbre en lignes brisées ; valeur(nœud) coupe une ligne quand elle change. */
function lignes(T, racine, valeur) {
  const R = [], pile = [racine];
  const propre = (pts) => { const o = [pts[0]]; for (let k = 1; k < pts.length; k++) { const a = o[o.length - 1], b = pts[k], c = pts[k + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) continue; if (c) { const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), sc = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]); if (sc >= 0 && Math.abs(cr) < 0.02 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1])) continue; } o.push(b); } return o.map((q) => [r1(q[0]), r1(q[1])]); };
  while (pile.length) {
    const u = pile.pop();
    (T.fils.get(u) || []).forEach((w) => {
      const val = valeur ? valeur(w) : 0, pts = [[u.x, u.y], [w.x, w.y]]; let v = w;
      for (;;) { const f = T.fils.get(v) || []; if (f.length !== 1 || (valeur && valeur(f[0]) !== val)) break; v = f[0]; pts.push([v.x, v.y]); }
      const l = propre(pts); if (l.length > 1) R.push({ pts: l, v: val });
      pile.push(v);
    });
  }
  return R;
}
const longueurPts = (pts) => { let s = 0; for (let k = 1; k < pts.length; k++) s += dist(pts[k - 1], pts[k]); return s; };
function longueurJusqua(T, b) { let s = 0, v = b; while (T.pere.has(v)) { const u = T.pere.get(v); s += Math.hypot(u.x - v.x, u.y - v.y); v = u; } return s; }
/* Une liaison (un arbre) sur un niveau : racine [x,y], points [{x,y,d}] */
function relier(N, voie, racine, points, parDiam) {
  const G = graphe(N, voie, [{ x: racine[0], y: racine[1] }, ...points]), r = G.bornes[0], B = G.bornes.slice(1), A = arbre(G, r, B);
  let val = null;
  if (parDiam) { const m = new Map(); B.forEach((b, k) => { let v = b; const d = points[k].d; while (v) { if ((m.get(v) || 0) < d) m.set(v, d); v = A.pere.get(v); } }); val = (v) => m.get(v) || 0; }
  return { traits: lignes(A, r, val), long: B.map((b) => longueurJusqua(A, b)) };
}

/* Au plafond (gaines d’air) : des lignes d’équerre, chaque bouche se branche au plus court sur ce qui est déjà tracé. */
function equerre(N, racine, points) {
  const dedans = (a, b) => { for (let t = 0; t <= 1.001; t += 0.05) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if (!N.pieces.some((q) => dansPoly(q.axe, x, y))) return false; } return true; };
  const segs = [], traits = [], reste = points.map((q) => [q.x, q.y]);
  while (reste.length) {
    let best = null;
    reste.forEach((b, k) => {
      const departs = segs.length ? segs.map(([u, v]) => { const j = projSeg(b[0], b[1], u[0], u[1], v[0], v[1]); return [j.x, j.y]; }) : [racine];
      departs.forEach((a) => [[b[0], a[1]], [a[0], b[1]]].forEach((c) => {
        const cout = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + (dedans(a, c) && dedans(c, b) ? 0 : 5000);
        if (!best || cout < best.cout - 0.5) best = { cout, k, pts: [a, c, b] };
      }));
    });
    reste.splice(best.k, 1);
    const pts = best.pts.filter((q, i, l) => !i || dist(q, l[i - 1]) > 1).map((q) => [r1(q[0]), r1(q[1])]);
    if (pts.length > 1) { traits.push(pts); for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1], pts[i]]); }
  }
  return traits;
}

/* ================= origines ================= */
/* point sur la face intérieure d’un mur extérieur, le plus près de la cible */
function surMurExterieur(n, A, cible, decal = 0) {
  let best = null, bd = 1e9;
  A.pieces.forEach((q) => { if (!interieur(q)) return; q.f.forEach(({ m, cote }) => {
    const autre = A.cotes[m.id + (cote === "g" ? "d" : "g")]; if (autre && interieur(autre)) return;
    const d = dirMur(m), L = lon(m), nn = cote === "g" ? [-d[1], d[0]] : [d[1], -d[0]];
    for (let t = Math.min(40, L / 2); t <= L - Math.min(40, L / 2) + 0.1; t += 20) {
      const x = m.x1 + d[0] * t + nn[0] * (m.ep / 2 + 6), y = m.y1 + d[1] * t + nn[1] * (m.ep / 2 + 6);
      if (!dedansPiece(q, x, y) || devantOuv(n, x, y, 15, 1)) continue;
      const e = Math.hypot(x - cible[0], y - cible[1]) + (autre ? 500 : 0); if (e < bd) { bd = e; const t2 = Math.max(20, Math.min(L - 20, t + decal)); best = [m.x1 + d[0] * t2 + nn[0] * (m.ep / 2 + 6), m.y1 + d[1] * t2 + nn[1] * (m.ep / 2 + 6)]; }
    }
  }); });
  return best || cible;
}
const chercher = (p, f) => { for (let i = 0; i < p.niveaux.length; i++) { const o = p.niveaux[i].meubles.find(f); if (o) return { i, o }; } return null; };
function tableauSuppose(p, An) {
  for (let i = 0; i < p.niveaux.length; i++) {
    const n = p.niveaux[i], A = An[i], L = A.pieces.filter(interieur); if (!L.length) continue;
    const pe = n.ouv.find((o) => o.type === "porte-entree"), m = pe && n.murs.find((k) => k.id === pe.mur);
    const qp = m && [A.cotes[m.id + "g"], A.cotes[m.id + "d"]].find((q) => q && interieur(q));
    const ent = L.find((q) => q.etiq.type === "entree"), gar = L.find((q) => q.etiq.type === "garage");
    if (qp && (qp === ent || qp === gar || (!ent && !gar))) {
      const d = dirMur(m), nn = A.cotes[m.id + "g"] === qp ? [-d[1], d[0]] : [d[1], -d[0]], Lm = lon(m), sx = pe.sens & 2 ? -1 : 1;
      for (const s of [-sx, sx]) for (const e of [35, 25, 60]) {
        const t = pe.t + s * (pe.l / 2 + e), x = m.x1 + d[0] * t + nn[0] * (m.ep / 2 + 6), y = m.y1 + d[1] * t + nn[1] * (m.ep / 2 + 6);
        if (t > 20 && t < Lm - 20 && dedansPiece(qp, x, y)) return { niv: i, x, y };
      }
    }
    const q = ent || gar || qp || (i === p.niveaux.length - 1 ? L[0] : null); if (!q) continue;
    const Z = zonesEau(n), c = placesMur(q).filter((c) => libreMur(n, Z, c, 140, 40, 1)).sort((a, b) => (pe && m ? Math.hypot(a.x - m.x1, a.y - m.y1) - Math.hypot(b.x - m.x1, b.y - m.y1) : a.bord - b.bord))[0];
    return { niv: i, x: c ? c.x + c.n[0] * 6 : q.centre[0], y: c ? c.y + c.n[1] * 6 : q.centre[1] };
  }
  return { niv: 0, x: 0, y: 0 };
}
function premiere(p, An, types) {
  for (let i = 0; i < p.niveaux.length; i++) for (const t of types) { const q = An[i].pieces.find((q) => q.etiq.type === t); if (q) return { i, q }; }
  return null;
}

/* ================= calcul complet ================= */
export function calculerReseaux(p, An) {
  const nivs = p.niveaux.map((n, i) => preparer(n, An[i])), Z = altitudes(p);
  const couche = () => ({ traits: [], montees: [], colonnes: [] });
  const niveaux = p.niveaux.map((n) => ({ h: n.h, elec: couche(), eau: couche(), evac: couche(), chauf: couche(), air: couche() }));
  const alertes = [], al = (g, t, src, i, x, y) => alertes.push({ g, t, src: src || "", i: i || 0, x: r1(x || 0), y: r1(y || 0) });
  const long = { cable_m: 0, gaine_m: 0, eau_froide_m: 0, eau_chaude_m: 0, evac_m: 0 };
  const vide = !nivs.some((N) => N.pieces.length);

  /* ---- origines ---- */
  const tb = chercher(p, (o) => info(o).tableau), tableau = tb ? { niv: tb.i, x: tb.o.x, y: tb.o.y, suppose: false } : Object.assign(tableauSuppose(p, An), { suppose: true });
  const humide = premiere(p, An, ["cuisine", "bain", "buanderie", "wc"]);
  const supposerMur = (decal) => { const i = humide ? humide.i : 0, L = nivs[i].pieces; const c = humide ? humide.q.centre : L[0] ? L[0].centre : [0, 0]; const i0 = nivs[0].pieces.length ? 0 : i, pt = surMurExterieur(p.niveaux[i0], An[i0], c, decal); return { niv: i0, x: pt[0], y: pt[1], suppose: true }; };
  const ar = chercher(p, (o) => info(o).arrivee), arrivee = ar ? { niv: ar.i, x: ar.o.x, y: ar.o.y, suppose: false } : supposerMur(0);
  const so = chercher(p, (o) => info(o).sortie), sortie = so ? { niv: so.i, x: so.o.x, y: so.o.y, suppose: false } : supposerMur(45);
  let src = null; for (const s of [1, 2, 3]) { src = chercher(p, (o) => info(o).source === s); if (src) break; }
  let chaud;
  if (src) { const pt = dos(An[src.i], src.o); chaud = { niv: src.i, x: pt[0], y: pt[1], suppose: false, nom: nomObjet(src.o) }; }
  else {
    const c = premiere(p, An, ["buanderie", "cellier", "garage", "bain", "cuisine"]);
    let i = 0, x = arrivee.x, y = arrivee.y;
    if (c) { i = c.i; const n = p.niveaux[i], Z2 = zonesEau(n), pl = placesMur(c.q).filter((s) => libreMur(n, Z2, s, 150, 50, 1)).sort((a, b) => a.bord - b.bord)[0]; x = pl ? pl.x + pl.n[0] * 12 : c.q.centre[0]; y = pl ? pl.y + pl.n[1] * 12 : c.q.centre[1]; }
    chaud = { niv: i, x: r1(x), y: r1(y), suppose: true, nom: "Production d’eau chaude" };
  }
  const chaudiere = chercher(p, (o) => o.type === "chaudiere" || o.type === "pompe-a-chaleur");

  /* ---- inventaire ---- */
  const E = p.niveaux.map((n, i) => n.meubles.map((o) => {
    const f = info(o); if (!OBJETS[o.type] || f.tableau || f.arrivee || f.sortie) return null;
    const q = pieceDe(An[i], o.x, o.y, 1e9), pt = dos(An[i], o);
    return { o, f, niv: i, q, piece: q ? nomPiece(q) : "Dehors", x: pt[0], y: pt[1] };
  }).filter(Boolean));

  /* ---- circuits électriques ---- */
  const C = [], point = (e, plus) => Object.assign({ id: e.o.id, niv: e.niv, x: r1(e.x), y: r1(e.y), nom: nomObjet(e.o), piece: e.piece }, plus);
  const nomGroupe = (debut, pts) => `${debut} : ${[...new Set(pts.map((q) => q.piece))].join(", ")}`;
  const angC = (e) => { const c = e.q ? e.q.centre : [e.x, e.y]; return Math.atan2(c[1] - tableau.y, c[0] - tableau.x); };
  const angP = (e) => (e.q ? Math.atan2(e.y - e.q.centre[1], e.x - e.q.centre[0]) : 0);
  const ordre = (a, b) => angC(a) - angC(b) || String(a.q && a.q.id).localeCompare(String(b.q && b.q.id)) || angP(a) - angP(b);
  /* range les points par pièces entières sans dépasser le maximum */
  const paquets = (L, max, poids) => {
    const pieces = []; L.forEach((e) => { const k = e.q ? e.q.id : "d"; let g = pieces[pieces.length - 1]; if (!g || g.k !== k) pieces.push((g = { k, l: [] })); g.l.push(e); });
    const R = []; let cur = [], n = 0; const fin = () => { if (cur.length) R.push(cur); cur = []; n = 0; };
    pieces.forEach((g) => { const t = g.l.reduce((s, e) => s + poids(e), 0); if (n + t > max && t <= max) fin(); g.l.forEach((e) => { if (n + poids(e) > max) fin(); cur.push(e); n += poids(e); }); });
    fin(); return R;
  };
  const K = REGLES.circuits, hab = vide ? 0 : surfaces(p, An).hab;
  /* lumière */
  p.niveaux.forEach((n, i) => {
    const L = E[i].filter((e) => e.f.lum).sort(ordre), I = E[i].filter((e) => e.f.inter);
    if (!L.length && !I.length) return;
    let G = paquets(L, K.lumiere.max, () => 1);
    if (hab > K.lumiere.deux_au_dela_m2 && p.niveaux.length === 1 && G.length === 1 && L.length > 1) G = paquets(L, Math.ceil(L.length / 2), () => 1);
    if (!G.length) G = [[]];
    const circ = G.map((g) => ({ genre: "lumiere", niv: i, disj: K.lumiere.disj, section: K.lumiere.section, points: g.map((e) => point(e, {})), pieces: new Set(g.map((e) => e.q)) }));
    I.forEach((e) => { const c = circ.find((c) => c.pieces.has(e.q)) || circ[circ.length - 1]; c.points.push(point(e, { cmd: true })); });
    circ.forEach((c) => { c.nom = nomGroupe("Lumière", c.points); delete c.pieces; C.push(c); });
  });
  /* prises */
  p.niveaux.forEach((n, i) => {
    const L = E[i].filter((e) => e.f.prise).sort(ordre), cui = L.filter((e) => e.q && e.q.etiq.type === "cuisine"), autres = L.filter((e) => !cui.includes(e));
    [[autres, K.prises, "Prises"], [cui, K.cuisine, "Prises de cuisine"]].forEach(([l, k, nom]) => paquets(l, k.max, (e) => e.f.prise).forEach((g) => { const pts = g.map((e) => point(e, { n: e.f.prise })); C.push({ genre: "prises", niv: i, max: k.max, disj: k.disj, section: k.section, nom: nom === "Prises" ? nomGroupe(nom, pts) : nom, points: pts }); }));
  });
  /* lignes réservées et chauffage électrique */
  p.niveaux.forEach((n, i) => {
    E[i].forEach((e) => (e.f.reserve || []).forEach((r) => { const R = REGLES.reserves[r]; C.push({ genre: "reserve", niv: i, appareil: r, disj: R.disj, section: R.section, nom: `${R.nom} (${e.piece})`, points: [point(e, {})] }); if (r !== "vmc") al("conseil", `${R.nom} : il faut une ligne à part, ${R.disj}, fil de ${R.section}.`, "Repère : norme électrique du logement", i, e.o.x, e.o.y); }));
    if (chaudiere) return;
    const tr = K.chauffage, max = tr[tr.length - 1].w;
    paquets(E[i].filter((e) => e.f.chauf).sort(ordre), max, (e) => e.f.chauf).forEach((g) => { const w = g.reduce((s, e) => s + e.f.chauf, 0), t = tr.find((t) => w <= t.w) || tr[tr.length - 1], pts = g.map((e) => point(e, { w: e.f.chauf })); C.push({ genre: "reserve", niv: i, appareil: "chauffage", watts: w, disj: t.disj, section: t.section, nom: nomGroupe("Chauffage", pts), points: pts }); });
  });
  const D = REGLES.differentiels, nbDiff = Math.max(D.min, Math.ceil(C.length / D.circuits_max));
  C.forEach((c, k) => (c.diff = 1 + (k % nbDiff)));

  /* ---- tracé électrique : chaque circuit dans sa voie le long du mur ---- */
  const colonnes = (nomC, i, pt, c) => { const l = niveaux[i][nomC].colonnes; if (!l.some((q) => Math.hypot(q.x - pt.x, q.y - pt.y) < 6)) l.push({ x: r1(pt.x), y: r1(pt.y), c }); };
  if (!vide) C.forEach((c, k) => {
    const i = c.niv, voie = 4 + (k % 5) * 3, n = p.niveaux[i], h = n.h - 4, etage = i !== tableau.niv;
    const R = relier(nivs[i], voie, [tableau.x, tableau.y], c.points.map((q) => ({ x: q.x, y: q.y })));
    R.traits.forEach((t) => niveaux[i].elec.traits.push({ c: k, pts: t.pts, haut: h, suppose: tableau.suppose }));
    let l = R.traits.reduce((s, t) => s + longueurPts(t.pts), 0);
    c.points.forEach((q) => { const o = n.meubles.find((o) => o.id === q.id), z = o ? Math.min(h, axeH(o)) : h; niveaux[i].elec.montees.push({ x: q.x, y: q.y, z0: z, z1: h, c: k }); l += h - z; });
    if (etage) { colonnes("elec", i, tableau, k); colonnes("elec", tableau.niv, tableau, k); l += Math.abs(Z[i] - Z[tableau.niv]); }
    else niveaux[i].elec.montees.push({ x: r1(tableau.x), y: r1(tableau.y), z0: 140, z1: h, c: k });
    l += h - 140;
    c.longueur_m = Math.round(l / 10) / 10; long.gaine_m += l / 100;
  });
  long.cable_m = long.gaine_m * 3; /* phase, neutre, terre */

  /* ---- eau, évacuations ---- */
  const tout = [].concat(...E);
  const reseau = (nomC, voie, origine, points, z, faire) => {
    const i0 = origine.niv;
    const parNiv = p.niveaux.map((n, i) => points.filter((q) => q.niv === i));
    const autres = []; parNiv.forEach((l, i) => { if (i !== i0 && l.length) autres.push(i); });
    const col = autres.length ? { x: origine.x, y: origine.y, d: Math.max(...autres.map((i) => Math.max(...parNiv[i].map((q) => q.d)))) } : null;
    [i0, ...autres].forEach((i) => {
      const L = i === i0 && col ? [...parNiv[i], col] : parNiv[i]; if (!L.length) return;
      const R = relier(nivs[i], voie, [origine.x, origine.y], L, true);
      R.traits.forEach((t) => faire(i, t));
      parNiv[i].forEach((q, k) => { q.long = R.long[k] + (i === i0 ? 0 : Math.abs(Z[i] - Z[i0])); niveaux[i][nomC].montees.push({ x: r1(q.x), y: r1(q.y), z0: z, z1: q.z, c: q.teinte }); });
      if (i !== i0) { colonnes(nomC, i, origine, L[0].teinte); colonnes(nomC, i0, origine, L[0].teinte); }
    });
    return autres.reduce((s, i) => s + Math.abs(Z[i] - Z[i0]), 0);
  };
  const eaux = tout.filter((e) => e.f.alim), zRacc = (e) => (/douche/.test(e.o.type) ? 110 : /wc|baignoire/.test(e.o.type) ? 25 : 50);
  if (!vide) {
    /* froide : de l’arrivée vers les appareils et le chauffe-eau */
    const froids = eaux.map((e) => ({ niv: e.niv, x: e.x, y: e.y, d: e.f.alim.d, z: zRacc(e), teinte: C_FROIDE }));
    const chauds = eaux.filter((e) => e.f.alim.c).map((e) => ({ niv: e.niv, x: e.x, y: e.y, d: e.f.alim.d, z: zRacc(e), teinte: C_CHAUDE }));
    if (chauds.length) froids.push({ niv: chaud.niv, x: chaud.x, y: chaud.y, d: 16, z: 40, teinte: C_FROIDE });
    let v = reseau("eau", 21, arrivee, froids, 20, (i, t) => { niveaux[i].eau.traits.push({ t: "froide", pts: t.pts, diam: t.v, suppose: arrivee.suppose }); long.eau_froide_m += longueurPts(t.pts) / 100; });
    long.eau_froide_m += v / 100;
    v = reseau("eau", 27, chaud, chauds, 24, (i, t) => { niveaux[i].eau.traits.push({ t: "chaude", pts: t.pts, diam: t.v, suppose: chaud.suppose }); long.eau_chaude_m += longueurPts(t.pts) / 100; });
    long.eau_chaude_m += v / 100;
    /* évacuations : de chaque appareil vers la sortie */
    const evs = eaux.filter((e) => e.f.evac).map((e) => ({ niv: e.niv, x: e.x, y: e.y, d: e.f.evac, z: 8, teinte: C_EVAC, e }));
    v = reseau("evac", 33, sortie, evs, 2, (i, t) => { niveaux[i].evac.traits.push({ pts: t.pts, diam: t.v, pente: REGLES.evacuation.pente, suppose: sortie.suppose }); long.evac_m += longueurPts(t.pts) / 100; });
    long.evac_m += v / 100;
    evs.forEach((q) => {
      const max = REGLES.evacuation.longueur_max[q.d], m = q.long / 100; if (!max || !(m > max)) return;
      al(q.d === 100 && !sortie.suppose ? "alerte" : "conseil", `${nomObjet(q.e.o)} (${q.e.piece}) : ${String(Math.round(m * 10) / 10).replace(".", ",")} m de tuyau jusqu’à la sortie${sortie.suppose ? " supposée" : ""}. C’est plus que ${max} m : rapprochez la descente, ou gardez ${Math.round(m * REGLES.evacuation.pente_min)} à ${Math.round(m * REGLES.evacuation.pente_max)} cm de pente.`, `Repère : pente de ${REGLES.evacuation.pente_min} à ${REGLES.evacuation.pente_max} cm par mètre`, q.niv, q.e.o.x, q.e.o.y);
    });
    /* chauffage : eau chaude vers les radiateurs, ou câbles des radiateurs électriques */
    const rads = tout.filter((e) => e.f.chauf);
    if (chaudiere) {
      const pt = dos(An[chaudiere.i], chaudiere.o);
      niveaux[chaudiere.i].chauf.source = { x: r1(pt[0]), y: r1(pt[1]) };
      reseau("chauf", 39, { niv: chaudiere.i, x: pt[0], y: pt[1] }, rads.map((e) => ({ niv: e.niv, x: e.x, y: e.y, d: 16, z: (e.o.alt || 0) + 5, teinte: C_CHAUF })), 8, (i, t) => niveaux[i].chauf.traits.push({ t: "eau", pts: t.pts, diam: t.v, suppose: false }));
    } else niveaux.forEach((v) => {
      v.elec.traits.forEach((t) => { if (C[t.c].appareil === "chauffage") v.chauf.traits.push({ t: "electrique", pts: t.pts, haut: t.haut, suppose: t.suppose }); });
    });
    /* ventilation : du caisson vers les bouches */
    const bouches = tout.filter((e) => e.f.air);
    if (bouches.length) {
      const cs = tout.find((e) => e.f.caisson);
      let org;
      if (cs) org = { niv: cs.niv, x: cs.x, y: cs.y, suppose: false };
      else { /* aérateur supposé au plafond du dégagement, au dernier niveau qui a une bouche */
        const i = Math.max(...bouches.map((b) => b.niv)), L = nivs[i].pieces, q = L.find((q) => q.etiq.type === "couloir") || L.find((q) => q.etiq.type === "entree"), b = bouches.filter((b) => b.niv === i);
        let c = b.reduce((s, e) => [s[0] + e.o.x / b.length, s[1] + e.o.y / b.length], [0, 0]); if (q) c = [q.centre[0] - 35, q.centre[1] - 20]; if (!L.some((r) => dedansPiece(r, c[0], c[1]))) c = q ? q.centre : [b[0].o.x, b[0].o.y];
        org = { niv: i, x: c[0], y: c[1], suppose: true };
      }
      const autres = [...new Set(bouches.map((b) => b.niv))].filter((i) => i !== org.niv);
      [org.niv, ...autres].forEach((i) => {
        const pts = bouches.filter((b) => b.niv === i).map((e) => ({ x: e.o.x, y: e.o.y })); if (i === org.niv && autres.length) pts.push({ x: org.x, y: org.y });
        equerre(nivs[i], [org.x, org.y], pts).forEach((t) => niveaux[i].air.traits.push({ pts: t, haut: p.niveaux[i].h - 8, suppose: org.suppose }));
        pts.forEach((q) => niveaux[i].air.montees.push({ x: r1(q.x), y: r1(q.y), z0: p.niveaux[i].h - 8, z1: p.niveaux[i].h - 3, c: C_AIR }));
        if (i !== org.niv) { colonnes("air", i, org, C_AIR); colonnes("air", org.niv, org, C_AIR); }
      });
      niveaux[org.niv].air.caisson = { x: r1(org.x), y: r1(org.y), suppose: org.suppose };
    }
  }
  for (const k in long) long[k] = Math.round(long[k] * 10) / 10;

  /* ---- contrôles ---- */
  besoinsElec(p, An).forEach((b) => {
    const q = An[b.niv].pieces.find((q) => q.id === b.piece), [x, y] = q.centre;
    if (b.lumieres.pose < b.lumieres.voulu) al("alerte", `${b.nom} : pas de lumière au plafond ou au mur.`, "Un point d’éclairage par pièce", b.niv, x, y);
    if (b.prises.pose < b.prises.voulu) al(b.prises.pose ? "conseil" : "alerte", `${b.nom} : ${b.prises.pose ? `${b.prises.pose} prise${b.prises.pose > 1 ? "s" : ""} sur ${b.prises.voulu}` : "aucune prise"}.`, "Nombre de prises demandé par la norme", b.niv, x, y);
    else if (b.plan.pose < b.plan.voulu) al("conseil", `${b.nom} : il faut ${b.plan.voulu} prises au-dessus du plan de travail.`, "Norme des cuisines", b.niv, x, y);
    if (b.interrupteurs.pose < b.interrupteurs.voulu) al("conseil", `${b.nom} : pas d’interrupteur.`, "Un interrupteur près de la porte", b.niv, x, y);
  });
  p.niveaux.forEach((n, i) => {
    const Ze = zonesEau(n), P = REGLES.prises, I = REGLES.interrupteurs, T = REGLES.tableau;
    n.meubles.forEach((o) => {
      const f = info(o), h = axeH(o);
      if ((f.prise || f.inter) && presEau(Ze, o.x, o.y)) al("alerte", `${f.prise ? "Prise" : "Interrupteur"} à moins de ${P.distance_eau} cm d’une baignoire ou d’une douche : à déplacer.`, "Salle de bain : zones d’eau", i, o.x, o.y);
      if (f.prise && (h < P.hauteur_min || h > P.hauteur_max)) al("conseil", `Prise à ${Math.round(h)} cm du sol : restez entre ${P.hauteur_min} et ${P.hauteur_max} cm.`, "Hauteur des prises", i, o.x, o.y);
      if (f.inter && (h < I.hauteur_min || h > I.hauteur_max)) al("conseil", `Interrupteur à ${Math.round(h)} cm du sol : restez entre ${I.hauteur_min} et ${I.hauteur_max} cm.`, "Hauteur des interrupteurs", i, o.x, o.y);
      if (f.tableau) {
        const bas = o.alt || 0;
        if (bas < T.hauteur_min_avec_porte - 0.5 || bas + o.h > T.hauteur_max + 0.5) al("conseil", "Le tableau électrique doit être entre 90 cm et 1,80 m du sol.", "Hauteur du tableau", i, o.x, o.y);
        else if (bas < T.hauteur_min - 0.5) al("conseil", `Tableau électrique à ${Math.round(bas)} cm du sol : c’est permis seulement s’il a une porte.`, "Hauteur du tableau", i, o.x, o.y);
      }
    });
    An[i].pieces.forEach((q) => {
      if (!interieur(q) || !REGLES.ventilation.pieces.includes(q.etiq.type)) return;
      if (!objetsDe(n, An[i], q).some((o) => info(o).air)) al("alerte", `${nomPiece(q)} : pas de bouche qui aspire l’air humide.`, "Ventilation des pièces humides", i, q.centre[0], q.centre[1]);
    });
  });
  C.forEach((c) => {
    const trop = (c.genre === "prises" && c.points.reduce((s, q) => s + q.n, 0) > c.max) || (c.genre === "lumiere" && c.points.filter((q) => !q.cmd).length > K.lumiere.max) || (c.watts > K.chauffage[K.chauffage.length - 1].w);
    if (trop) al("alerte", `${c.nom} : ligne trop chargée.`, "Norme électrique", c.niv, c.points[0].x, c.points[0].y);
  });
  if (!vide) {
    if (tableau.suppose) al("conseil", "Posez le tableau électrique pour un tracé exact.", "", tableau.niv, tableau.x, tableau.y);
    if (arrivee.suppose && eaux.length) al("conseil", "Arrivée d’eau supposée : posez-la à sa vraie place.", "", arrivee.niv, arrivee.x, arrivee.y);
    if (sortie.suppose && eaux.length) al("conseil", "Sortie des eaux usées supposée : posez le regard à sa vraie place.", "", sortie.niv, sortie.x, sortie.y);
    if (chaud.suppose && eaux.some((e) => e.f.alim.c)) al("conseil", "Aucun chauffe-eau ni chaudière : sa place est supposée.", "", chaud.niv, chaud.x, chaud.y);
    if (tout.some((e) => e.f.air)) al("conseil", "Pensez aux entrées d’air en haut des fenêtres des pièces de vie.", "Ventilation", 0, 0, 0);
    if (C.length) al("ok", `${C.length} lignes électriques, protégées par ${nbDiff} interrupteurs de sécurité (${D.sensibilite}).`, `${D.circuits_max} lignes au plus par interrupteur de sécurité`, tableau.niv, tableau.x, tableau.y);
  }
  const G = { alerte: 0, conseil: 1, ok: 2 };
  alertes.sort((a, b) => G[a.g] - G[b.g]);
  const rond = (o) => Object.assign(o, { x: r1(o.x), y: r1(o.y) });
  return { niveaux, circuits: C, tableau: rond(tableau), arrivee: rond(arrivee), sortie: rond(sortie), chaud: rond(chaud), differentiels: nbDiff, longueurs: long, alertes };
}

/* ================= dessin ================= */
const teinte = (c) => TEINTES[c % TEINTES.length];
function polyligne(g, pts) { g.beginPath(); pts.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); }
/* étiquette : un mot dans un cadre, à taille constante à l’écran */
function etiquette(g, x, y, texte, coul, k, pointille) {
  const t = 11 / k; g.font = `700 ${t}px ArchiTexte, sans-serif`; const w = g.measureText(texte).width + 8 / k, h = 16 / k;
  g.fillStyle = "#fff"; g.fillRect(x - w / 2, y - h / 2, w, h); g.strokeStyle = coul; g.lineWidth = 2 / k; g.setLineDash(pointille ? [4 / k, 3 / k] : []); g.strokeRect(x - w / 2, y - h / 2, w, h); g.setLineDash([]);
  g.fillStyle = coul; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texte, x, y + 0.5 / k);
}
export function dessinerReseaux(g, R, i, k, visibles = {}) {
  const N = R && R.niveaux[i]; if (!N) return; k = k || 1;
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  const trait = (t, coul, ep) => {
    g.setLineDash([]); g.lineCap = "round"; g.strokeStyle = "#ffffffd0"; g.lineWidth = (ep + 2) / k; polyligne(g, t.pts);
    g.strokeStyle = coul; g.lineWidth = ep / k; g.lineCap = t.suppose ? "butt" : "round"; g.setLineDash(t.suppose ? [7 / k, 3 / k] : []); polyligne(g, t.pts); g.setLineDash([]); g.lineCap = "round";
  };
  const bout = (m, coul, r) => { g.beginPath(); g.arc(m.x, m.y, r / k, 0, 7); g.fillStyle = coul; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1 / k; g.stroke(); };
  const colonnes = (nomC, coul) => N[nomC].colonnes.forEach((m) => { const c = typeof m.c === "string" ? m.c : coul; g.beginPath(); g.arc(m.x, m.y, 8 / k, 0, 7); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = c; g.lineWidth = 2.5 / k; g.stroke(); g.beginPath(); g.arc(m.x, m.y, 3 / k, 0, 7); g.fillStyle = c; g.fill(); });
  if (visibles.evac) { N.evac.traits.forEach((t) => trait(t, C_EVAC, t.diam >= 100 ? 5 : 3)); N.evac.montees.forEach((m) => bout(m, C_EVAC, 3.5)); colonnes("evac", C_EVAC); }
  if (visibles.air) { N.air.traits.forEach((t) => trait(t, C_AIR, 3.5)); N.air.montees.forEach((m) => bout(m, C_AIR, 5)); colonnes("air", C_AIR); }
  if (visibles.chauf) {
    N.chauf.traits.forEach((t) => trait(t, C_CHAUF, 2.5)); N.chauf.montees.forEach((m) => bout(m, C_CHAUF, 4)); colonnes("chauf", C_CHAUF);
    R.circuits.forEach((c) => { if (c.appareil === "chauffage" && c.niv === i) c.points.forEach((q) => bout(q, C_CHAUF, 4)); });
  }
  if (visibles.eau) {
    N.eau.traits.forEach((t) => trait(t, t.t === "chaude" ? C_CHAUDE : C_FROIDE, 2.5));
    N.eau.montees.forEach((m) => bout(m, m.c, m.c === C_CHAUDE ? 2.5 : 4.5)); colonnes("eau", C_FROIDE);
  }
  if (visibles.elec) {
    N.elec.traits.forEach((t) => trait(t, teinte(t.c), 1.8)); colonnes("elec", "#444444");
    /* numéro de ligne près de chaque point, sans se chevaucher */
    const pris = [];
    R.circuits.forEach((c, n) => c.points.forEach((q) => {
      if (q.niv !== i) return; const coul = teinte(n), r = 7 / k;
      bout(q, coul, q.cmd ? 2.5 : 3.5); if (k < 0.22 || q.cmd) return;
      let p = null; for (const [u, v] of [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1.8], [0, 1.8]]) { const x = q.x + u * r * 1.15, y = q.y + v * r * 1.15; if (!pris.some((s) => Math.hypot(s[0] - x, s[1] - y) < r * 1.9)) { p = [x, y]; break; } }
      if (!p) return; pris.push(p);
      g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = coul; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1 / k; g.stroke();
      g.fillStyle = "#fff"; g.font = `700 ${9 / k}px ArchiTexte, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n + 1), p[0], p[1] + 0.5 / k);
    }));
  }
  /* origines, au-dessus de tout ; les étiquettes proches sont écartées */
  const marques = [];
  const marque = (o, texte, coul) => { if (o.niv !== i) return; let y = o.y; while (marques.some((m) => Math.abs(m[0] - o.x) < 62 / k && Math.abs(m[1] - y) < 17 / k)) y += 18 / k; marques.push([o.x, y]); etiquette(g, o.x, y, texte, coul, k, o.suppose); };
  if (visibles.elec && N.elec.traits.length) marque(R.tableau, "Tableau", "#333333");
  if (visibles.eau && N.eau.traits.length) { marque(R.arrivee, "Eau", C_FROIDE); marque(R.chaud, "Eau chaude", C_CHAUDE); }
  if (visibles.chauf && N.chauf.source) marque({ niv: i, x: N.chauf.source.x, y: N.chauf.source.y }, "Chauffage", C_CHAUF);
  if (visibles.evac && N.evac.traits.length) marque(R.sortie, "Sortie", C_EVAC);
  if (visibles.air && N.air.caisson) marque(Object.assign({ niv: i }, N.air.caisson), "Aérateur", "#217c65");
  g.restore();
}

/* ================= relief ================= */
export function tubes3D(R, i) {
  const N = R && R.niveaux[i]; if (!N) return [];
  let co = "elec"; const T = [], tube = (pts, couleur, rayon_cm) => T.push({ pts, couleur, rayon_cm, couche: co });
  const plat = (pts, z) => pts.map((q) => [q[0], q[1], z]);
  const montee = (m, couleur, r) => { if (Math.abs(m.z1 - m.z0) > 1) tube([[m.x, m.y, m.z0], [m.x, m.y, m.z1]], couleur, r); };
  const col = (nomC, couleur, r) => N[nomC].colonnes.forEach((m) => tube([[m.x, m.y, 0], [m.x, m.y, N.h]], typeof m.c === "string" ? m.c : couleur, r));
  N.elec.traits.forEach((t) => tube(plat(t.pts, t.haut), teinte(t.c), 1.2)); N.elec.montees.forEach((m) => montee(m, teinte(m.c), 1.2)); col("elec", "#444444", 2.5);
  co = "eau"; N.eau.traits.forEach((t) => tube(plat(t.pts, t.t === "chaude" ? 24 : 20), t.t === "chaude" ? C_CHAUDE : C_FROIDE, t.diam >= 16 ? 1.6 : 1.3)); N.eau.montees.forEach((m) => montee(m, m.c, 1.3)); col("eau", C_FROIDE, 2);
  co = "evac"; N.evac.traits.forEach((t) => tube(plat(t.pts, t.diam >= 100 ? 6 : 3), C_EVAC, t.diam / 20)); N.evac.montees.forEach((m) => montee(m, C_EVAC, 2)); col("evac", C_EVAC, 5);
  co = "chauf"; N.chauf.traits.forEach((t) => { if (t.t === "eau") tube(plat(t.pts, 8), C_CHAUF, 1.6); }); N.chauf.montees.forEach((m) => montee(m, C_CHAUF, 1.3)); col("chauf", C_CHAUF, 2);
  co = "air"; N.air.traits.forEach((t) => tube(plat(t.pts, t.haut), C_AIR, 4)); N.air.montees.forEach((m) => montee(m, C_AIR, 4)); col("air", C_AIR, 4);
  return T;
}

/* ================= consommations ================= */
export function consommation(p, An, o = {}) {
  const prix = o.prix || CONSO.prix, personnes = o.personnes || 4, L = [];
  const fr = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
  const ligne = (nom, kwh, detail, pr = prix) => L.push({ nom, kwh: Math.round(kwh), euros: Math.round(kwh * pr), detail: detail + " Ordre de grandeur." });
  const M = {}; p.niveaux.forEach((n) => n.meubles.forEach((m) => (M[m.type] = (M[m.type] || 0) + 1)));
  Object.keys(M).forEach((t) => { const u = CONSO.appareils[t]; if (u) ligne((cat(t) || {}).nom || t, u * M[t], `${M[t]} × ${u} kWh par an.`); });
  let w = 0, nbl = 0;
  Object.keys(M).forEach((t) => { if ((OBJETS[t] || {}).lum || CONSO.lampes.includes(t)) { nbl += M[t]; w += M[t] * (t === "spot" ? CONSO.lumiere.watts_spot : t === "rail-spots" || t === "lustre" ? CONSO.lumiere.watts_spot * 4 : CONSO.lumiere.watts); } });
  if (nbl) ligne("Éclairage", (w * CONSO.lumiere.heures) / 1000, `${nbl} points de lumière, ${w} W en tout, ${CONSO.lumiere.heures} heures par an.`);
  if (M["caisson-vmc"] || M.vmc) ligne("Ventilation", CONSO.ventilation, "Elle tourne toute l’année.");
  const pac = !!M["pompe-a-chaleur"], gaz = !!M.chaudiere && !pac;
  const eauGaz = gaz && !M["chauffe-eau"];
  const ec = (personnes * CONSO.eau_chaude_par_personne) / (pac ? CONSO.rendement_pompe : 1);
  ligne("Eau chaude", ec, `${personnes} personne${personnes > 1 ? "s" : ""} × ${CONSO.eau_chaude_par_personne} kWh${pac ? `, divisé par ${CONSO.rendement_pompe} avec la pompe à chaleur` : ""}${eauGaz ? `, au gaz à ${fr(CONSO.prix_gaz)} € le kWh` : ""}.`, eauGaz ? CONSO.prix_gaz : prix);
  const hab = surfaces(p, An).hab;
  const classe = String(o.dpe || "").toUpperCase(), dpe = CONSO.chauffage_dpe[classe], niv = CONSO.chauffage_niveau[o.niveau] ? o.niveau : "moyen";
  const u = dpe || CONSO.chauffage_niveau[niv];
  if (hab > 0) ligne("Chauffage", (hab * u) / (pac ? CONSO.rendement_pompe : 1), `${fr(Math.round(hab))} m² × ${u} kWh (${dpe ? "classe " + classe : "logement " + niv})${pac ? `, divisé par ${CONSO.rendement_pompe} avec la pompe à chaleur` : ""}${gaz ? `, au gaz à ${fr(CONSO.prix_gaz)} € le kWh` : ""}.`, gaz ? CONSO.prix_gaz : prix);
  L.sort((a, b) => b.kwh - a.kwh);
  return { lignes: L, total_kwh: L.reduce((s, l) => s + l.kwh, 0), total_euros: L.reduce((s, l) => s + l.euros, 0), note: "Ordre de grandeur, sans l’abonnement. Vos factures peuvent être différentes." };
}
