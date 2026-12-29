import * as THREE from 'three';

/* Matières procédurales. Les textures sont calculées pixel par pixel sur des
   fonctions périodiques : le raccord aux bords est donc exact. UV en mètres. */

const e = (id, nom, couleur, motif, taille, o = {}) => ({ id, nom, couleur, motif, taille, ...o });

export const SOLS = [
  e('parquet-chene', 'Parquet chêne naturel', '#b88d5e', 'parquet', 2),
  e('parquet-chene-clair', 'Parquet chêne clair', '#d2b48c', 'parquet', 2),
  e('parquet-chene-fume', 'Parquet chêne fumé', '#6e503a', 'parquet', 2),
  e('parquet-noyer', 'Parquet noyer', '#7a5236', 'parquet', 2),
  e('parquet-blanchi', 'Parquet blanchi', '#dcd2c2', 'parquet', 2),
  e('point-de-hongrie', 'Point de Hongrie chêne', '#b58a5a', 'hongrie', 1.6),
  e('point-de-hongrie-fonce', 'Point de Hongrie foncé', '#7b5538', 'hongrie', 1.6),
  e('batons-rompus', 'Bâtons rompus', '#bd9364', 'batons', 1.6),
  e('stratifie-gris', 'Stratifié gris', '#a7a29b', 'parquet', 2),
  e('carrelage-blanc', 'Carrelage blanc 60x60', '#e8e6e1', 'carreaux', 1.8, { n: 3, joint: '#bdb9b1' }),
  e('carrelage-gris', 'Carrelage grès gris 60x60', '#9b9994', 'carreaux', 1.8, { n: 3, joint: '#77746f', grain: 1 }),
  e('carrelage-anthracite', 'Carrelage anthracite', '#4a4b4d', 'carreaux', 1.8, { n: 3, joint: '#2f3031', grain: 1 }),
  e('carrelage-beige', 'Carrelage beige 45x45', '#cdbb9d', 'carreaux', 1.8, { n: 4, joint: '#a8987d', grain: 1 }),
  e('travertin', 'Travertin', '#d3c1a2', 'travertin', 1.8),
  e('damier-noir-blanc', 'Damier noir et blanc', '#8a8886', 'damier', 1.2, { c2: '#222224', c3: '#ecebe6' }),
  e('carreaux-ciment', 'Carreaux de ciment', '#b4b6b0', 'ciment', 0.8),
  e('tomettes', 'Tomettes hexagonales', '#b0603f', 'tomettes', 1.05),
  e('marbre-blanc', 'Marbre blanc veiné', '#e6e4e0', 'marbre', 2.4, { veine: '#8d8f94' }),
  e('marbre-noir', 'Marbre noir veiné', '#2b2b2e', 'marbre', 2.4, { veine: '#d8d5cc' }),
  e('terrazzo', 'Terrazzo', '#d8d2c8', 'terrazzo', 1),
  e('beton-cire', 'Béton ciré gris', '#a5a29d', 'beton', 2.5),
  e('beton-cire-sable', 'Béton ciré sable', '#c3b39a', 'beton', 2.5),
  e('moquette-grise', 'Moquette grise', '#8f9093', 'moquette', 0.6),
  e('moquette-beige', 'Moquette beige', '#c4b298', 'moquette', 0.6),
  e('moquette-bleue', 'Moquette bleu nuit', '#36455e', 'moquette', 0.6),
  e('sisal', 'Jonc de mer tressé', '#bda678', 'sisal', 0.6),
  e('liege', 'Liège', '#b98d5f', 'liege', 0.9),
  e('vinyle-bleu', 'Sol souple bleu-gris', '#8d9ca8', 'moquette', 1.2),
  e('resine-blanche', 'Résine blanche', '#dedcd7', 'beton', 3),
  e('terrasse-bois', 'Terrasse bois', '#a8744a', 'terrasse', 1.6),
  e('terrasse-composite', 'Terrasse composite grise', '#77716a', 'terrasse', 1.6),
  e('dalles-pierre', 'Dalles de pierre', '#b9b2a4', 'opus', 2),
  e('paves', 'Pavés', '#8e8a84', 'paves', 1.2),
  e('gazon', 'Gazon', '#6b9243', 'gazon', 1.5),
  e('gravier', 'Gravier', '#b4ada1', 'gravier', 1),
  e('terre', 'Terre', '#7d5c41', 'terre', 1.5),
  e('asphalte', 'Enrobé', '#4c4c4e', 'gravier', 1.2),
  e('sable', 'Sable', '#d9c59a', 'sable', 1.5),
];

const peint = (id, nom, c) => e('peinture-' + id, nom, c, 'uni', 1);

export const MURS = [
  peint('blanc', 'Blanc pur', '#f7f6f2'),
  peint('blanc-casse', 'Blanc cassé', '#efeae0'),
  peint('lin', 'Lin', '#e3d9c6'),
  peint('sable', 'Sable chaud', '#d8c3a0'),
  peint('greige', 'Greige', '#c6bcae'),
  peint('taupe', 'Taupe', '#9d8f80'),
  peint('gris-perle', 'Gris perle', '#d3d3d1'),
  peint('gris-souris', 'Gris souris', '#a2a4a5'),
  peint('anthracite', 'Gris anthracite', '#45484c'),
  peint('noir', 'Noir charbon', '#27282a'),
  peint('rose-poudre', 'Rose poudré', '#e3bfb6'),
  peint('terracotta', 'Terre cuite', '#bd6d4c'),
  peint('rouge-brique', 'Rouge brique', '#9c4235'),
  peint('bordeaux', 'Bordeaux profond', '#6d2b36'),
  peint('jaune-ocre', 'Jaune ocre', '#cf9d45'),
  peint('jaune-paille', 'Jaune paille', '#eddc9f'),
  peint('vert-sauge', 'Vert sauge', '#a9b59b'),
  peint('vert-olive', 'Vert olive', '#7c7c4d'),
  peint('vert-foret', 'Vert forêt', '#2f4d3f'),
  peint('vert-d-eau', 'Vert d’eau', '#bcd9d0'),
  peint('bleu-ciel', 'Bleu ciel', '#bdd5e6'),
  peint('bleu-gris', 'Bleu orage', '#7c93a5'),
  peint('bleu-canard', 'Bleu canard', '#1f5f6b'),
  peint('bleu-nuit', 'Bleu nuit', '#233552'),
  peint('lavande', 'Lavande', '#bfb3d1'),
  peint('prune', 'Prune', '#6a4560'),
  peint('peche', 'Pêche douce', '#efc5a3'),
  e('brique-rouge', 'Brique rouge', '#a4533c', 'brique', 0.9, { joint: '#cfc6b8' }),
  e('brique-blanche', 'Brique blanchie', '#e3ded5', 'brique', 0.9, { joint: '#c4bdb0' }),
  e('pierre-apparente', 'Pierre apparente', '#b5a58a', 'pierre', 1.5, { joint: '#d6ccb9' }),
  e('pierre-taille', 'Pierre de taille', '#d5c7a8', 'taille', 1.8, { joint: '#b7aa8e' }),
  e('bois-chene', 'Panneau chêne', '#b98f62', 'lambris', 1.2),
  e('bois-noyer', 'Panneau noyer', '#75503a', 'lambris', 1.2),
  e('tasseaux', 'Tasseaux de bois', '#a87c52', 'tasseaux', 0.6),
  e('lambris-blanc', 'Lambris blanc', '#e9e6de', 'lambris', 1.2),
  e('lambris-pin', 'Lambris pin', '#d3a96e', 'lambris', 1.2),
  e('metro-blanc', 'Carrelage métro blanc', '#ebeae5', 'metro', 0.6, { joint: '#aaa79f' }),
  e('metro-vert', 'Carrelage métro vert', '#3d6655', 'metro', 0.6, { joint: '#d8d5cc' }),
  e('zellige-blanc', 'Zellige blanc', '#e6e1d4', 'zellige', 0.8, { joint: '#c9c2b2' }),
  e('zellige-vert', 'Zellige vert émeraude', '#2f7564', 'zellige', 0.8, { joint: '#cfc8b8' }),
  e('zellige-bleu', 'Zellige bleu', '#2f5c85', 'zellige', 0.8, { joint: '#cfc8b8' }),
  e('zellige-terracotta', 'Zellige terre cuite', '#b9694a', 'zellige', 0.8, { joint: '#d8cbb8' }),
  e('faience-blanche', 'Faïence blanche 20x20', '#ebeae6', 'carreaux', 0.8, { n: 4, joint: '#c2beb6' }),
  e('marbre-mural', 'Marbre blanc mural', '#e6e4e0', 'marbre', 2.4, { veine: '#8d8f94' }),
  e('rayures-bleues', 'Papier peint rayures bleues', '#c3cdd8', 'rayures', 0.6, { c2: '#e9e6df', c3: '#7d93ab' }),
  e('rayures-beiges', 'Papier peint rayures beiges', '#ded2bd', 'rayures', 0.6, { c2: '#efe8da', c3: '#bda886' }),
  e('feuillage', 'Papier peint feuillage', '#c3c9ad', 'feuillage', 0.9, { fond: '#e8e3d2', c2: '#5f7d55' }),
  e('feuillage-sombre', 'Papier peint jungle', '#2d4a3d', 'feuillage', 0.9, { fond: '#1f3a33', c2: '#5c8c62' }),
  e('geometrique', 'Papier peint géométrique', '#d6cbb8', 'geometrique', 0.6, { c2: '#a8884f', c3: '#e6ded0' }),
  e('arches', 'Papier peint arches', '#d9b7a0', 'arches', 0.6, { c2: '#b56a4a', c3: '#ecdccb' }),
  e('pois', 'Papier peint à pois', '#e8dccb', 'pois', 0.5, { c2: '#c98d5a', c3: '#efe6d8' }),
  e('beton-mural', 'Béton brut', '#a9a6a0', 'banche', 2.4),
  e('beton-cire-mural', 'Enduit béton ciré', '#b7b2aa', 'beton', 2.5),
  e('tadelakt', 'Tadelakt ocre', '#c9a57e', 'beton', 2),
];

export const TOITS = [
  e('tuiles-rouges', 'Tuiles rouges', '#a8503a', 'tuiles', 1.6),
  e('tuiles-brunes', 'Tuiles brunes', '#6f4a3a', 'tuiles', 1.6),
  e('ardoise', 'Ardoise', '#47505a', 'ardoise', 1.5),
  e('zinc', 'Zinc à joints debout', '#99a1a6', 'zinc', 2),
  e('bac-acier', 'Bac acier anthracite', '#45494e', 'bacacier', 1),
  e('chaume', 'Chaume', '#b09456', 'chaume', 1.5),
  e('toit-gravier', 'Toit-terrasse gravillonné', '#a29d93', 'gravier', 1),
  e('vegetalise', 'Toit végétalisé', '#75834a', 'sedum', 1.6),
];

export const FACADES = [
  e('enduit-blanc', 'Enduit blanc', '#ece9e1', 'enduit', 1.5),
  e('enduit-creme', 'Enduit crème', '#e8dcc0', 'enduit', 1.5),
  e('enduit-ocre', 'Enduit ocre', '#cf9f62', 'enduit', 1.5),
  e('enduit-gris', 'Enduit gris', '#aaa9a5', 'enduit', 1.5),
  e('enduit-rose', 'Enduit rosé', '#d9ad95', 'enduit', 1.5),
  e('facade-brique', 'Brique apparente', '#a4533c', 'brique', 0.9, { joint: '#cfc6b8' }),
  e('facade-pierre', 'Pierre de pays', '#b8a685', 'pierre', 1.8, { joint: '#d6ccb9' }),
  e('facade-pierre-taille', 'Pierre de taille', '#d9cba9', 'taille', 1.8, { joint: '#b7aa8e' }),
  e('bardage-clair', 'Bardage bois clair', '#c49a68', 'bardage', 1.2),
  e('bardage-fonce', 'Bardage bois foncé', '#5d4333', 'bardage', 1.2),
  e('facade-beton', 'Béton brut', '#a6a39d', 'banche', 2.4),
  e('bardage-composite', 'Bardage gris ardoise', '#595f64', 'bardage', 1.2),
  e('facade-colombages', 'Colombages', '#c4b296', 'colombages', 2.4, { c2: '#5a3d2a', c3: '#e6dcc4' }),
];

const INDEX = new Map();
for (const liste of [SOLS, MURS, TOITS, FACADES]) for (const x of liste) INDEX.set(x.id, x);

export function infoMatiere(id) { return INDEX.get(id) || null; }
export function couleurDe(id) { return INDEX.get(id)?.couleur || (/^#[0-9a-f]{6}$/i.test(id) ? id : '#cccccc'); }

/* ---------- bruit et outils périodiques ---------- */
const hasard = (a, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const mod = (a, n) => ((a % n) + n) % n;
const lisse = t => t * t * (3 - 2 * t);
const borne = t => (t < 0 ? 0 : t > 1 ? 1 : t);
/* bruit de valeur périodique : u,v dans [0,1], fx,fy entiers */
function bruit(u, v, fx, fy = fx, g = 0) {
  const x = u * fx, y = v * fy, xi = Math.floor(x), yi = Math.floor(y);
  const tx = lisse(x - xi), ty = lisse(y - yi);
  const x0 = mod(xi, fx), x1 = mod(xi + 1, fx), y0 = mod(yi, fy), y1 = mod(yi + 1, fy);
  const a = hasard(x0, y0, g), b = hasard(x1, y0, g), c = hasard(x0, y1, g), d = hasard(x1, y1, g);
  return a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty;
}
const fbm = (u, v, f, g = 0, n = 4) => {
  let s = 0, a = 0.5, t = 0;
  for (let i = 0; i < n; i++) { s += a * bruit(u, v, f << i, f << i, g + i); t += a; a *= 0.5; }
  return s / t;
};
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* cellules de Voronoï périodiques : distance au plus proche, écart au second, identifiant */
function cellules(u, v, nx, ny, g, gigue = 0.8) {
  const x = u * nx, y = v * ny, xi = Math.floor(x), yi = Math.floor(y);
  let d1 = 9, d2 = 9, id = 0, px = 0, py = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = mod(xi + i, nx), cy = mod(yi + j, ny);
    const qx = xi + i + 0.5 + (hasard(cx, cy, g) - 0.5) * gigue;
    const qy = yi + j + 0.5 + (hasard(cx, cy, g + 1) - 0.5) * gigue;
    const d = Math.hypot(x - qx, y - qy);
    if (d < d1) { d2 = d1; d1 = d; id = cy * nx + cx; px = x - qx; py = y - qy; } else if (d < d2) d2 = d;
  }
  return { d1, d2, bord: d2 - d1, id, px, py };
}
/* veinage du bois : t = fil (le long de la lame), w = travers */
function veines(t, w, g) {
  const o = bruit(mod(t, 1), mod(w, 1), 3, 8, g) * 2.2;
  const l = Math.sin((w * 46 + o * 5) * Math.PI);
  return (bruit(mod(t, 1), mod(w, 1), 6, 90, g + 3) - 0.5) * 0.22 + (l * l * l) * 0.055 +
    (bruit(mod(t, 1), mod(w, 1), 40, 200, g + 5) - 0.5) * 0.09;
}

/* ---------- motifs : (u, v, options, couleur) -> [rgb, relief 0..1] ---------- */
const M = {
  parquet(u, v, o, c) {
    const n = 12, r = Math.floor(v * n), fv = v * n - r;
    const dec = hasard(r, 7), x = mod(u + dec, 1) * 2, k = Math.floor(x), fx = x - k;
    const coupe = 0.3 + hasard(r, k, 11) * 0.4;
    const seg = fx < coupe ? 0 : 1, id = r * 8 + k * 2 + seg;
    const joint = fv < 0.035 || Math.abs(fx - coupe) < 0.004 || fx < 0.004;
    const ton = 0.86 + hasard(id, 3) * 0.26;
    const col = mul(c, (ton + veines(u + hasard(id, 5), fv / n + hasard(id, 9), 20)) * (joint ? 0.62 : 1));
    return [col, joint ? 0 : 1];
  },
  hongrie(u, v, o, c) {
    const nc = 4, col = Math.floor(u * nc), fu = u * nc - col, s = col % 2 ? -1 : 1;
    const nl = 12, y = v * nl + s * fu * 3, k = mod(Math.floor(y), nl), fy = y - Math.floor(y);
    const id = col * 40 + k;
    const joint = fy < 0.045 || fu < 0.012 || fu > 0.988;
    const ton = 0.85 + hasard(id, 3) * 0.28;
    return [mul(c, (ton + veines(fu * 0.5 + hasard(id, 4), fy / nl + hasard(id, 6), 30)) * (joint ? 0.62 : 1)), joint ? 0 : 1];
  },
  batons(u, v, o, c) {
    /* appareillage à bâtons rompus sur grille de cellules carrées */
    const n = 16, L = 4, x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y);
    const d = mod(i - j, 2 * L), hor = d < L;
    let lx, ly, ox, oy;
    if (hor) { lx = x - (i - d); ly = y - j; ox = i - d; oy = j; }
    else { const b = 2 * L - 1 - d; lx = y - (j - b); ly = x - i; ox = i; oy = j - b; }
    const id = mod(ox, n) * 31 + mod(oy, n) + (hor ? 0 : 999);
    const joint = ly < 0.05 || lx < 0.05;
    const ton = 0.85 + hasard(id, 3) * 0.28;
    return [mul(c, (ton + veines(lx / 8 + hasard(id, 4), ly / n + hasard(id, 6), 40)) * (joint ? 0.62 : 1)), joint ? 0 : 1];
  },
  carreaux(u, v, o, c) {
    const n = o.n, i = Math.floor(u * n), j = Math.floor(v * n), fx = u * n - i, fy = v * n - j;
    const g = 0.006 * n * 0.8;
    if (fx < g || fy < g) return [rgb(o.joint), 0];
    let k = 0.965 + hasard(i, j, 2) * 0.07 + (fbm(u, v, 6, i + j * 9) - 0.5) * 0.08;
    if (o.grain) k += (bruit(u, v, 180) - 0.5) * 0.14;
    return [mul(c, k), 1];
  },
  travertin(u, v, o, c) {
    const n = 3, i = Math.floor(u * n), j = Math.floor(v * n), fx = u * n - i, fy = v * n - j;
    if (fx < 0.012 || fy < 0.012) return [mul(c, 0.78), 0];
    const s = bruit(u, mod(v + fbm(u, v, 3, 4) * 0.08, 1), 5, 60, i + j * 5);
    const trou = bruit(u, v, 60, 140, 8) > 0.78 ? 0.86 : 1;
    return [mul(c, (0.9 + s * 0.2) * trou), trou < 1 ? 0.6 : 1];
  },
  damier(u, v, o) {
    const i = Math.floor(u * 4), j = Math.floor(v * 4), fx = u * 4 - i, fy = v * 4 - j;
    const c = rgb((i + j) % 2 ? o.c2 : o.c3);
    if (fx < 0.012 || fy < 0.012) return [[120, 118, 114], 0];
    return [mul(c, 0.95 + fbm(u, v, 8) * 0.1), 1];
  },
  ciment(u, v) {
    const fx = mod(u * 4, 1), fy = mod(v * 4, 1), x = Math.abs(fx - 0.5) * 2, y = Math.abs(fy - 0.5) * 2;
    const fond = [226, 221, 208], bleu = [66, 92, 108], gris = [160, 165, 158];
    let c = fond;
    const coin = Math.hypot(1 - x, 1 - y), r = Math.hypot(x, y), pet = x + y - 1.6 * Math.abs(x - y);
    if (coin < 0.62) c = coin < 0.36 ? fond : bleu;
    if (coin < 0.18) c = gris;
    if (pet > 0.12 && r < 0.78) c = gris;
    if (x + y < 0.3) c = bleu;
    if (fx < 0.012 || fy < 0.012) return [[170, 166, 156], 0];
    return [mul(c, 0.94 + bruit(u, v, 90) * 0.1), 1];
  },
  tomettes(u, v, o, c) {
    const nx = 7, ny = 8;
    const y = v * ny, x = u * nx;
    let best = 9, seconde = 9, id = 0;
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 2; j++) {
      const dec = mod(j, 2) * 0.5;
      for (let i = Math.floor(x - dec) - 1; i <= Math.floor(x - dec) + 2; i++) {
        const dx = x - (i + dec), dy = (y - j) * 0.866;
        const d = Math.hypot(dx, dy);
        if (d < best) { seconde = best; best = d; id = mod(j, ny) * 20 + mod(i, nx); } else if (d < seconde) seconde = d;
      }
    }
    if (seconde - best < 0.05) return [[196, 182, 163], 0];
    return [mul(c, 0.84 + hasard(id, 1) * 0.3 + (fbm(u, v, 12, 3) - 0.5) * 0.25), 1];
  },
  marbre(u, v, o, c) {
    const d = fbm(u, v, 4, 2, 5), d2 = fbm(u, v, 5, 12, 5);
    const a = Math.abs(Math.sin((u * 2 + v + (d - 0.5) * 2.6) * Math.PI));
    const b = Math.abs(Math.sin((u - v * 3 + (d2 - 0.5) * 4) * Math.PI));
    const t = borne(Math.pow(1 - a, 9) * (0.4 + d2) + Math.pow(1 - b, 22) * 0.6);
    return [mix(mul(c, 0.95 + fbm(u, v, 3, 30) * 0.1), rgb(o.veine), t), 1];
  },
  terrazzo(u, v, o, c) {
    const teintes = [[120, 112, 104], [190, 120, 90], [94, 110, 100], [240, 236, 228], [200, 170, 130]];
    for (const [n, seuil, g] of [[14, 0.36, 3], [34, 0.3, 9]]) {
      const q = cellules(u, v, n, n, g, 0.9);
      if (q.d1 + (bruit(u, v, n * 4, n * 4, g) - 0.5) * 0.3 < seuil && hasard(q.id, g) > 0.3)
        return [teintes[Math.floor(hasard(q.id, g + 1) * 5)], 1];
    }
    return [mul(c, 0.96 + bruit(u, v, 120) * 0.08), 1];
  },
  beton(u, v, o, c) {
    return [mul(c, 0.86 + fbm(u, v, 4, 1, 5) * 0.28 + (bruit(u, v, 160) - 0.5) * 0.05), 1];
  },
  banche(u, v, o, c) {
    let k = 0.84 + fbm(u, v, 4, 6, 5) * 0.3 + (bruit(u, v, 150) - 0.5) * 0.12;
    if (mod(u * 2, 1) < 0.006 || mod(v * 3, 1) < 0.009) k *= 0.74;
    const d = Math.hypot((mod(u * 4, 1) - 0.5) / 4, (mod(v * 3, 1) - 0.5) / 3);
    if (d < 0.009) k *= 0.65;
    return [mul(c, k), k < 0.8 ? 0 : 1];
  },
  moquette(u, v, o, c) {
    const g = bruit(u, v, 170, 170, 1), g2 = bruit(u, v, 90, 90, 2);
    return [mul(c, 0.78 + g * 0.3 + g2 * 0.14), g];
  },
  sisal(u, v, o, c) {
    const n = 24, i = Math.floor(u * n), j = Math.floor(v * n), fx = u * n - i, fy = v * n - j;
    const h = (i + j) % 2 ? fx : fy;
    const k = Math.sin(h * Math.PI);
    return [mul(c, 0.66 + k * 0.4 + (bruit(u, v, 130) - 0.5) * 0.2), k];
  },
  liege(u, v, o, c) {
    const q = cellules(u, v, 34, 34, 4, 1);
    return [mul(c, 0.72 + hasard(q.id, 2) * 0.55 - (q.bord < 0.08 ? 0.14 : 0)), 1];
  },
  terrasse(u, v, o, c) {
    const n = 11, r = Math.floor(v * n), fv = v * n - r, x = mod(u + hasard(r, 3), 1);
    if (fv < 0.08 || x < 0.005) return [mul(c, 0.3), 0];
    const rainure = 0.9 + 0.1 * Math.abs(Math.sin(fv * Math.PI * 5));
    return [mul(c, (0.87 + hasard(r, 8) * 0.24 + veines(u, fv / n + hasard(r, 2), 50)) * rainure), rainure];
  },
  opus(u, v, o, c) {
    const q = cellules(u, v, 5, 5, 21, 0.55);
    if (q.bord < 0.045) return [mul(c, 0.66), 0];
    return [mul(c, 0.86 + hasard(q.id, 4) * 0.22 + (fbm(u, v, 8, 5) - 0.5) * 0.28), 1];
  },
  paves(u, v, o, c) {
    const n = 10, j = Math.floor(v * n), x = u * n + (j % 2) * 0.5, i = mod(Math.floor(x), n);
    const fx = x - Math.floor(x) - 0.5, fy = v * n - j - 0.5;
    const d = Math.pow(Math.abs(fx) * 2, 5) + Math.pow(Math.abs(fy) * 2, 5) + (bruit(u, v, 50) - 0.5) * 0.3;
    if (d > 0.72) return [mul(c, 0.52), 0];
    return [mul(c, 0.82 + hasard(i, j, 5) * 0.34 + (bruit(u, v, 100) - 0.5) * 0.2), 1 - d * 0.6];
  },
  gazon(u, v, o, c) {
    const a = bruit(u, v, 220, 60, 1), b = fbm(u, v, 5, 2), g = bruit(u, v, 90, 90, 3);
    const col = mul(c, 0.66 + a * 0.45 + b * 0.2 + g * 0.12);
    return [[col[0] * (0.9 + b * 0.25), col[1], col[2]], a];
  },
  gravier(u, v, o, c) {
    const q = cellules(u, v, 46, 46, 8, 0.95);
    const k = 0.66 + hasard(q.id, 3) * 0.66;
    return [mul(c, q.bord < 0.09 ? 0.55 : k - q.d1 * 0.15), borne(1 - q.d1)];
  },
  terre(u, v, o, c) {
    const q = cellules(u, v, 30, 30, 15, 1);
    return [mul(c, 0.7 + fbm(u, v, 6, 3) * 0.45 + (hasard(q.id, 1) > 0.8 && q.d1 < 0.35 ? 0.28 : 0) + (bruit(u, v, 140) - 0.5) * 0.2), 1];
  },
  sable(u, v, o, c) { return [mul(c, 0.88 + fbm(u, v, 5) * 0.14 + (bruit(u, v, 230) - 0.5) * 0.18), 1]; },
  enduit(u, v, o, c) {
    const g = bruit(u, v, 110, 110, 1), h = fbm(u, v, 40, 2, 3);
    return [mul(c, 0.93 + g * 0.06 + h * 0.08 + (fbm(u, v, 3, 9) - 0.5) * 0.06), (g + h) / 2];
  },
  brique(u, v, o, c) {
    const nl = 12, nb = 4, j = Math.floor(v * nl), x = u * nb + (j % 2) * 0.5, i = mod(Math.floor(x), nb);
    const fx = x - Math.floor(x), fy = v * nl - j;
    const bv = (bruit(u, v, 90) - 0.5) * 0.06;
    if (fx < 0.04 + bv || fy < 0.13 + bv) return [mul(rgb(o.joint), 0.94 + bruit(u, v, 140) * 0.1), 0];
    return [mul(c, 0.82 + hasard(i, j, 6) * 0.34 + (fbm(u, v, 24, 7, 3) - 0.5) * 0.35), 1];
  },
  pierre(u, v, o, c) {
    const w = (fbm(u, v, 8, 2) - 0.5) * 0.035;
    const q = cellules(mod(u + w, 1), mod(v - w, 1), 5, 8, 31, 0.75);
    if (q.bord < 0.07) return [mul(rgb(o.joint), 0.93 + bruit(u, v, 120) * 0.12), 0];
    const t = hasard(q.id, 2);
    return [mul(c, 0.78 + t * 0.38 + (fbm(u, v, 16, 4) - 0.5) * 0.35), borne(q.bord * 2)];
  },
  taille(u, v, o, c) {
    const nl = 6, j = Math.floor(v * nl), x = u * 3 + hasard(j, 9) * 0.9, i = mod(Math.floor(x), 3);
    const fx = x - Math.floor(x), fy = v * nl - j;
    if (fx < 0.015 || fy < 0.04) return [rgb(o.joint), 0];
    return [mul(c, 0.9 + hasard(i, j, 3) * 0.18 + (fbm(u, v, 12, 5) - 0.5) * 0.2), 1];
  },
  lambris(u, v, o, c) {
    const n = 10, i = Math.floor(u * n), fx = u * n - i;
    const rain = fx < 0.05 ? 0.66 : fx > 0.95 ? 1.08 : 1;
    return [mul(c, (0.93 + hasard(i, 4) * 0.13 + veines(v + hasard(i, 2), fx / n + hasard(i, 1), 60) * 0.7) * rain), rain < 1 ? 0 : 1];
  },
  tasseaux(u, v, o, c) {
    const n = 12, i = Math.floor(u * n), fx = u * n - i;
    if (fx > 0.62) return [[38, 33, 30], 0];
    return [mul(c, 0.9 + hasard(i, 4) * 0.2 + veines(v + hasard(i, 2), fx / n + hasard(i, 1), 60) * 0.8 + (fx < 0.08 ? 0.1 : fx > 0.52 ? -0.14 : 0)), 1];
  },
  bardage(u, v, o, c) {
    const n = 9, j = Math.floor(v * n), fy = v * n - j;
    if (fy < 0.07) return [mul(c, 0.45), 0];
    const k = 0.9 + hasard(j, 4) * 0.2 + veines(u + hasard(j, 2), fy / n + hasard(j, 1), 70) - (fy > 0.9 ? -0.07 : 0);
    return [mul(c, k), 0.4 + fy * 0.6];
  },
  colombages(u, v, o) {
    const x = mod(u * 3, 1), y = mod(v * 2, 1), col = Math.floor(u * 3);
    const d = col === 1 ? Math.abs((x - y) * 0.7) : 9;
    const bois = x < 0.1 || y < 0.07 || d < 0.045;
    if (bois) return [mul(rgb(o.c2), 0.85 + bruit(u, v, 20, 120) * 0.3), 1];
    return [mul(rgb(o.c3), 0.92 + fbm(u, v, 30, 2, 3) * 0.14), 0.4];
  },
  metro(u, v, o, c) {
    const nl = 8, j = Math.floor(v * nl), x = u * 4 + (j % 2) * 0.5, i = mod(Math.floor(x), 4);
    const fx = x - Math.floor(x), fy = v * nl - j;
    if (fx < 0.02 || fy < 0.045) return [rgb(o.joint), 0];
    const b = Math.min(fx - 0.02, 1 - fx, (fy - 0.045) / 2, (1 - fy) / 2);
    const k = b < 0.035 ? (fy < 0.5 ? 1.1 : 0.86) : 1;
    return [mul(c, (0.97 + hasard(i, j, 2) * 0.06) * k), b < 0.035 ? 0.55 : 1];
  },
  zellige(u, v, o, c) {
    const n = 8, i = Math.floor(u * n), j = Math.floor(v * n);
    const w = (bruit(u, v, 24, 24, 3) - 0.5) * 0.09;
    const fx = u * n - i + w, fy = v * n - j - w;
    if (fx < 0.035 || fy < 0.035 || fx > 0.985 || fy > 0.985) return [rgb(o.joint), 0];
    const t = 0.82 + hasard(i, j, 7) * 0.34, reflet = fbm(u, v, 10, i * 3 + j) - 0.5;
    return [mul(c, t + reflet * 0.3 + (fx + fy - 1) * 0.05), 0.7 + reflet * 0.5];
  },
  rayures(u, v, o) {
    const x = mod(u * 4, 1);
    let c = x < 0.5 ? rgb(o.c2) : rgb(o.c3);
    if (Math.abs(x - 0.75) < 0.03 || Math.abs(x - 0.25) < 0.02) c = mix(rgb(o.c2), rgb(o.c3), x < 0.5 ? 0.55 : 0.3);
    return [mul(c, 0.97 + bruit(u, v, 200, 40) * 0.06), 1];
  },
  feuillage(u, v, o) {
    let c = rgb(o.fond);
    const f = rgb(o.c2);
    for (const [n, g] of [[4, 3], [5, 17], [6, 41]]) {
      const x = u * n + g * 0.13, y = v * n + g * 0.29, xi = Math.floor(x), yi = Math.floor(y);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const a = mod(xi + i, n), b = mod(yi + j, n);
        const dx = x - (xi + i + hasard(a, b, g)), dy = y - (yi + j + hasard(a, b, g + 1));
        const an = hasard(a, b, g + 2) * 6.283, p = dx * Math.cos(an) + dy * Math.sin(an), q = -dx * Math.sin(an) + dy * Math.cos(an);
        const L = 0.62, demi = 0.2 * (1 - (p / L) * (p / L));
        if (Math.abs(p) < L && Math.abs(q) < demi) {
          const ton = 0.72 + hasard(a, b, g + 3) * 0.55 + (q > 0 ? 0.1 : -0.04);
          c = Math.abs(q) < 0.012 || Math.abs(mod(p * 7 - Math.abs(q) * 9, 1)) < 0.08 ? mul(f, ton * 1.3) : mul(f, ton);
        }
      }
    }
    return [c, 1];
  },
  geometrique(u, v, o) {
    const x = mod(u * 3, 1) - 0.5, y = mod(v * 3, 1) - 0.5, d = Math.abs(x) + Math.abs(y);
    const trait = Math.abs(d - 0.5) < 0.018 || Math.abs(d - 0.34) < 0.012 || (Math.abs(x) < 0.008 && d > 0.34) || d < 0.06;
    return [rgb(trait ? o.c2 : d < 0.34 ? o.couleur : o.c3), 1];
  },
  arches(u, v, o) {
    const j = Math.floor(v * 4), x = mod(u * 4 + (j % 2) * 0.5, 1) - 0.5, y = v * 4 - j;
    const d = y < 0.55 ? Math.hypot(x, y - 0.55) : Math.abs(x);
    let c = o.c3;
    if (d < 0.42 && y < 0.94) c = d < 0.14 ? o.c2 : d < 0.28 ? o.couleur : o.c2;
    return [mul(rgb(c), 0.96 + bruit(u, v, 150) * 0.08), 1];
  },
  pois(u, v, o) {
    const j = Math.floor(v * 6), x = mod(u * 6 + (j % 2) * 0.5, 1) - 0.5, y = v * 6 - j - 0.5;
    return [rgb(Math.hypot(x, y) < 0.18 ? o.c2 : o.c3), 1];
  },
  tuiles(u, v, o, c) {
    const nl = 5, nc = 8, y = v * nl, j = Math.floor(y), fy = y - j;
    const x = u * nc + (j % 2) * 0.5, i = mod(Math.floor(x), nc), fx = x - Math.floor(x);
    /* v = 0 en haut de l'image : le bas arrondi de la tuile est en bas */
    const bord = 0.93 - Math.pow(Math.abs(fx - 0.5) * 2, 2) * 0.22;
    let t = fy > bord ? hasard(i, mod(j + 1, nl), 5) : hasard(i, j, 5);
    let k = 0.8 + t * 0.34 + Math.sin(fx * Math.PI) * 0.18 - 0.05;
    if (fy > bord) k *= 0.55; else if (fy > bord - 0.07) k *= 1.14; else if (fy < 0.2) k *= 0.7 + fy * 1.5;
    if (fx < 0.05) k *= 0.65;
    return [mul(c, k + (fbm(u, v, 20, 3, 3) - 0.5) * 0.25), borne(Math.sin(fx * Math.PI) * (0.4 + fy * 0.6))];
  },
  ardoise(u, v, o, c) {
    const nl = 8, nc = 7, y = v * nl, j = Math.floor(y), fy = y - j;
    const x = u * nc + (j % 2) * 0.5, i = mod(Math.floor(x), nc), fx = x - Math.floor(x);
    let k = 0.8 + hasard(i, j, 5) * 0.4 + (fbm(u, v, 24, 3, 3) - 0.5) * 0.3;
    if (fx < 0.025 || fy < 0.07) k *= 0.55; else if (fy > 0.93) k *= 1.25;
    return [mul(c, k), fx < 0.025 ? 0 : fy];
  },
  zinc(u, v, o, c) {
    const x = mod(u * 4, 1);
    const k = x < 0.04 ? 1.28 : x < 0.085 ? 0.62 : 0.94 + fbm(u, v, 4, 8) * 0.14 + (bruit(u, v, 120, 6) - 0.5) * 0.05;
    return [mul(c, k), x < 0.04 ? 1 : 0.3];
  },
  bacacier(u, v, o, c) {
    const x = mod(u * 5, 1);
    const h = x < 0.3 ? Math.sin((x / 0.3) * Math.PI) : 0;
    const k = x < 0.3 ? 1 + Math.cos((x / 0.3) * Math.PI) * 0.35 : x < 0.34 ? 0.68 : 1;
    return [mul(c, k * (0.97 + bruit(u, v, 100) * 0.06)), h];
  },
  chaume(u, v, o, c) {
    const s = bruit(u, v, 150, 10, 1), s2 = bruit(u, v, 60, 24, 2);
    const rang = mod(v * 4 + bruit(u, v, 24, 4, 7) * 0.25, 1);
    return [mul(c, 0.52 + s * 0.6 + s2 * 0.25 - (rang > 0.86 ? 0.22 : 0)), s];
  },
  sedum(u, v, o, c) {
    const q = cellules(u, v, 26, 26, 5, 1), t = hasard(q.id, 2), grand = fbm(u, v, 4, 9);
    let col = mul(c, 0.75 + (bruit(u, v, 100) * 0.5) + (0.5 - q.d1) * 0.4);
    if (grand > 0.55 && t > 0.4) col = mix(col, [156, 78, 62], 0.55);
    else if (t > 0.9) col = mix(col, [200, 180, 80], 0.6);
    return [col, borne(1 - q.d1)];
  },
};

const RELIEF = new Set(['parquet', 'hongrie', 'carreaux', 'tomettes', 'brique', 'pierre', 'taille', 'metro', 'zellige', 'tuiles', 'ardoise', 'bacacier', 'zinc', 'gravier', 'paves', 'opus', 'enduit', 'bardage', 'lambris', 'tasseaux', 'terrasse']);
const RUGOSITE = {
  parquet: 0.55, hongrie: 0.55, batons: 0.55, carreaux: 0.3, damier: 0.3, ciment: 0.5, marbre: 0.15, terrazzo: 0.3,
  beton: 0.6, metro: 0.18, zellige: 0.15, tomettes: 0.65, travertin: 0.45, zinc: 0.4, bacacier: 0.4, lambris: 0.6,
};

const canevas = new Map();
const materiaux = new Map();

function peindre(info, couleur) {
  const cle = info.id + '|' + couleur;
  let r = canevas.get(cle);
  if (r) return r;
  const lent = ['beton', 'moquette', 'sable', 'pois', 'rayures'].includes(info.motif);
  const S = lent ? 256 : 512;
  const carte = document.createElement('canvas'); carte.width = carte.height = S;
  const ctx = carte.getContext('2d'), img = ctx.createImageData(S, S), d = img.data;
  const relief = RELIEF.has(info.motif) ? new Uint8ClampedArray(S * S) : null;
  const base = rgb(couleur), f = M[info.motif];
  const o = { ...info, couleur };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const [c, h] = f((x + 0.5) / S, (y + 0.5) / S, o, base), i = (y * S + x) * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    if (relief) relief[y * S + x] = h * 255;
  }
  ctx.putImageData(img, 0, 0);
  let bosses = null;
  if (relief) {
    bosses = document.createElement('canvas'); bosses.width = bosses.height = S / 2;
    const c2 = bosses.getContext('2d'), i2 = c2.createImageData(S / 2, S / 2);
    for (let y = 0; y < S / 2; y++) for (let x = 0; x < S / 2; x++) {
      const i = (y * S / 2 + x) * 4, h = relief[y * 2 * S + x * 2];
      i2.data[i] = i2.data[i + 1] = i2.data[i + 2] = h; i2.data[i + 3] = 255;
    }
    c2.putImageData(i2, 0, 0);
  }
  r = { carte, bosses };
  canevas.set(cle, r);
  return r;
}

function texture(c, taille, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / taille, 1 / taille);
  t.anisotropy = 4;
  return t;
}

/* Matériau partagé. `id` inconnu ou couleur hexadécimale : peinture unie. */
export function matiere(id, couleur) {
  const info = INDEX.get(id);
  const c = (couleur || couleurDe(id)).toLowerCase();
  const cle = (info ? info.id : 'uni') + '|' + c;
  let m = materiaux.get(cle);
  if (m) return m;
  if (!info || info.motif === 'uni') {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0 });
  } else {
    const { carte, bosses } = peindre(info, c);
    m = new THREE.MeshStandardMaterial({
      map: texture(carte, info.taille, true),
      roughness: RUGOSITE[info.motif] ?? 0.85,
      metalness: info.motif === 'zinc' || info.motif === 'bacacier' ? 0.35 : 0,
    });
    if (bosses) { m.bumpMap = texture(bosses, info.taille, false); m.bumpScale = 1.2; }
  }
  m.name = cle;
  materiaux.set(cle, m);
  return m;
}

const vignettes = new Map();
export function apercuMatiere(id, taille = 96) {
  const info = INDEX.get(id), cle = id + '|' + taille;
  let u = vignettes.get(cle);
  if (u) return u;
  const c = document.createElement('canvas'); c.width = c.height = taille;
  const x = c.getContext('2d');
  if (!info || info.motif === 'uni') { x.fillStyle = couleurDe(id); x.fillRect(0, 0, taille, taille); }
  else { x.imageSmoothingQuality = 'high'; x.drawImage(peindre(info, info.couleur).carte, 0, 0, taille, taille); }
  u = c.toDataURL();
  vignettes.set(cle, u);
  return u;
}
