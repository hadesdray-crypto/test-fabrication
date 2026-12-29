/* Code-barres d'un produit : lecture (EAN-13, EAN-8, UPC-A), fenêtre caméra,
   recherche de la fiche sur des services gratuits, choix de l'objet du catalogue. */
import { CATALOGUE } from './meubles.js';

/* ================= clé de contrôle ================= */
export function cleValide(code) {
  if (typeof code !== 'string' || !/^(\d{8}|\d{12}|\d{13})$/.test(code) || /^0+$/.test(code)) return false;
  let s = 0;
  for (let i = code.length - 2, poids = 3; i >= 0; i--, poids = 4 - poids) s += Number(code[i]) * poids;
  return (10 - (s % 10)) % 10 === Number(code[code.length - 1]);
}
/* un EAN-13 qui commence par 0 est un UPC-A : toujours rendu sur 12 chiffres */
const normal = c => (c.length === 13 && c[0] === '0' ? c.slice(1) : c);

/* ================= décodeur maison ================= */
const LARGEURS = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map(s => s.split('').map(Number));
const INVERSES = LARGEURS.map(l => l.slice().reverse());
const PARITES = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/* r[d..d+3] : un chiffre. biais = épaississement des barres (en modules). */
function chiffre(r, d, barreDabord, module_, biais, avecG) {
  const total = r[d] + r[d + 1] + r[d + 2] + r[d + 3], rel = total / (7 * module_);
  if (rel < 0.76 || rel > 1.28) return null;
  const k = 7 / total, b = barreDabord ? biais : -biais;
  const n0 = r[d] * k - b, n1 = r[d + 1] * k + b, n2 = r[d + 2] * k - b, n3 = r[d + 3] * k + b;
  let mieux = 99, second = 99, val = -1, g = false;
  for (let jeu = 0; jeu < (avecG ? 2 : 1); jeu++) {
    const T = jeu ? INVERSES : LARGEURS;
    for (let c = 0; c < 10; c++) {
      const p = T[c];
      /* les distances entre bords de même sens ne dépendent pas du flou ni de l'encre */
      const e = Math.abs(r[d] * k + r[d + 1] * k - p[0] - p[1]) + Math.abs(r[d + 1] * k + r[d + 2] * k - p[1] - p[2]);
      const s = e + 0.45 * (Math.abs(n0 - p[0]) + Math.abs(n1 - p[1]) + Math.abs(n2 - p[2]) + Math.abs(n3 - p[3]));
      if (s < mieux) { second = mieux; mieux = s; val = c; g = jeu === 1; } else if (s < second) second = s;
    }
  }
  if (mieux > 1.7 || second - mieux < 0.12) return null;
  return { val, g, cout: mieux };
}

/* essaie de lire un code qui commence à la barre r[i] ; n = chiffres par moitié (6 ou 4) */
function lireA(r, i, n) {
  const nb = 3 + n * 4 + 5 + n * 4 + 3, modules = n === 6 ? 95 : 67;
  if (i + nb > r.length) return null;
  let total = 0;
  for (let k = i; k < i + nb; k++) total += r[k];
  const m = total / modules;
  if (m < 0.9) return null;
  /* marges blanches de part et d'autre */
  const marge = n === 6 ? 4 : 5;
  if (i > 1 && r[i - 1] < marge * m) return null;
  if (i + nb < r.length - 1 && r[i + nb] < marge * m) return null;
  const milieu = i + 3 + n * 4, fin = milieu + 5 + n * 4;
  const barres = [r[i], r[i + 2], r[milieu + 1], r[milieu + 3], r[fin], r[fin + 2]];
  const blancs = [r[i + 1], r[milieu], r[milieu + 2], r[milieu + 4], r[fin + 1]];
  let sb = 0, sn = 0;
  for (const v of barres) { if (v < 0.25 * m || v > 2.2 * m) return null; sb += v; }
  for (const v of blancs) { if (v < 0.25 * m || v > 2.2 * m) return null; sn += v; }
  const biais = Math.max(-0.6, Math.min(0.6, (sb / 6 - sn / 5) / (2 * m)));
  let code = '', parite = '', cout = 0;
  for (let c = 0; c < n * 2; c++) {
    const gauche = c < n, d = gauche ? i + 3 + c * 4 : milieu + 5 + (c - n) * 4;
    const x = chiffre(r, d, !gauche, m, biais, gauche && n === 6);
    if (!x) return null;
    code += x.val; cout += x.cout;
    if (gauche) parite += x.g ? 'G' : 'L';
  }
  if (cout / (n * 2) > (n === 6 ? 0.85 : 0.7)) return null;
  if (n === 6) {
    const premier = PARITES.indexOf(parite);
    if (premier < 0) return null;
    code = premier + code;
  }
  return cleValide(code) ? normal(code) : null;
}

/* r : largeurs alternées ; debutNoir : la première est une barre */
function lireLargeurs(r, debutNoir) {
  for (let i = debutNoir ? 0 : 1; i + 43 <= r.length; i += 2) {
    const c = lireA(r, i, 6) || lireA(r, i, 4);
    if (c) return c;
  }
  return null;
}

/* largeurs des barres et des blancs d'une ligne, avec un seuil calculé localement */
function largeurs(s, n, bloc) {
  const nb = Math.ceil(n / bloc), bas = new Float32Array(nb), haut = new Float32Array(nb);
  for (let b = 0; b < nb; b++) {
    let mn = 255, mx = 0;
    for (let i = b * bloc, f = Math.min(n, i + bloc); i < f; i++) { const v = s[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
    bas[b] = mn; haut[b] = mx;
  }
  const seuils = new Float32Array(nb), plats = new Uint8Array(nb);
  for (let b = 0; b < nb; b++) {
    let mn = bas[b], mx = haut[b];
    for (let v = Math.max(0, b - 1); v <= Math.min(nb - 1, b + 1); v++) { if (bas[v] < mn) mn = bas[v]; if (haut[v] > mx) mx = haut[v]; }
    plats[b] = mx - mn < 24 ? 1 : 0;
    seuils[b] = (mn + mx) / 2;
  }
  const r = [];
  let noir = false, debut = 0, debutNoir = false, avant = 1;
  for (let i = 0; i < n; i++) {
    let x = i / bloc - 0.5;
    const b0 = Math.max(0, Math.min(nb - 1, Math.floor(x))), b1 = Math.min(nb - 1, b0 + 1);
    x = Math.max(0, Math.min(1, x - b0));
    const d = plats[(i / bloc) | 0] ? 1 : s[i] - (seuils[b0] * (1 - x) + seuils[b1] * x);
    const estNoir = d < 0;
    if (i === 0) { noir = debutNoir = estNoir; }
    else if (estNoir !== noir) {
      const e = i - 1 + Math.max(0, Math.min(1, avant / (avant - d || 1)));
      r.push(e - debut); debut = e; noir = estNoir;
    }
    avant = d;
  }
  r.push(n - 1 - debut);
  return { r, debutNoir };
}

/* relève les gris le long d'une ligne inclinée, moyennés perpendiculairement */
function profil(img, angle, position, demi) {
  const { g, w, h } = img, a = (angle * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
  /* centre de la ligne : décalé perpendiculairement depuis le centre de l'image */
  const etendue = Math.abs(w * dy) + Math.abs(h * dx), dec = (position - 0.5) * etendue;
  const cx = (w - 1) / 2 - dy * dec, cy = (h - 1) / 2 + dx * dec;
  let t0 = -1e9, t1 = 1e9;
  for (const [c, d, max] of [[cx, dx, w - 1.001], [cy, dy, h - 1.001]]) {
    if (Math.abs(d) < 1e-6) { if (c < 0 || c > max) return null; continue; }
    const u = -c / d, v = (max - c) / d;
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  const n = Math.floor(t1 - t0);
  if (n < 80) return null;
  const s = new Float32Array(n), somme = new Uint8Array(n);
  for (let j = -demi; j <= demi; j++) {
    const ox = cx - dy * j, oy = cy + dx * j;
    for (let i = 0; i < n; i++) {
      const x = ox + dx * (t0 + i), y = oy + dy * (t0 + i);
      if (x < 0 || y < 0 || x > w - 1.001 || y > h - 1.001) continue;
      const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, k = yi * w + xi;
      s[i] += (g[k] * (1 - fx) + g[k + 1] * fx) * (1 - fy) + (g[k + w] * (1 - fx) + g[k + w + 1] * fx) * fy;
      somme[i]++;
    }
  }
  for (let i = 0; i < n; i++) s[i] = somme[i] ? s[i] / somme[i] : 255;
  return s;
}

function accentue(s, d, k) {
  const n = s.length, o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = s[i] + k * (s[i] - (s[i < d ? 0 : i - d] + s[i + d >= n ? n - 1 : i + d]) / 2);
  return o;
}

/* défloutage de la ligne : on corrige jusqu'à retrouver, une fois refloutée, la ligne vue */
function defloute(s, sigma) {
  const n = s.length, r = Math.ceil(sigma * 2.5), noyau = new Float32Array(2 * r + 1);
  let somme = 0, mn = 255, mx = 0;
  for (let j = -r; j <= r; j++) somme += noyau[j + r] = Math.exp((-j * j) / (2 * sigma * sigma));
  for (let j = 0; j < noyau.length; j++) noyau[j] /= somme;
  for (let i = 0; i < n; i++) { if (s[i] < mn) mn = s[i]; if (s[i] > mx) mx = s[i]; }
  let o = Float32Array.from(s);
  for (let tour = 0; tour < 12; tour++) {
    const q = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let v = 0;
      for (let j = -r; j <= r; j++) { const k = i + j; v += noyau[j + r] * o[k < 0 ? 0 : k >= n ? n - 1 : k]; }
      q[i] = Math.max(mn, Math.min(mx, o[i] + 1.6 * (s[i] - v)));
    }
    o = q;
  }
  return o;
}

/* variantes de lecture : [demi-épaisseur moyennée, accentuation, écart, taille du bloc, défloutage] */
const VARIANTES = [[1, 0, 0, 24], [2, 1.2, 2, 24], [3, 0, 0, 48], [1, 2.5, 2, 16], [4, 1.2, 3, 32], [1, 1.5, 1, 12],
  [2, 0, 0, 24, 1.3], [2, 0, 0, 24, 2]];

function decoderGris(img, angles, nbLignes, variantes, limite) {
  /* les réglages qui forcent l'image se trompent plus : il leur faut plus de lignes d'accord */
  const mini = variantes.some(v => v > 2) ? 3 : 2;
  const voix = new Map(); /* code -> lignes qui l'ont lu */
  const gagnant = sur => {
    let a = null, na = 0, nb = 0;
    for (const [c, l] of voix) { if (l.size > na) { nb = na; na = l.size; a = c; } else if (l.size > nb) nb = l.size; }
    return na >= sur && (na >= 2 * nb || na - nb >= 3) ? a : null;
  };
  for (const vi of variantes) {
    const [demi, k, d, bloc, sigma] = VARIANTES[vi];
    for (const angle of angles) {
      for (let j = 0; j < nbLignes; j++) {
        /* du milieu vers les bords */
        const rang = (j + 1) >> 1, position = 0.5 + ((j & 1 ? -rang : rang) / (nbLignes + 1));
        let s = profil(img, angle, position, demi);
        if (!s) continue;
        const n = s.length;
        if (k) s = accentue(s, d, k);
        if (sigma) s = defloute(s, sigma);
        const { r, debutNoir } = largeurs(s, n, bloc);
        if (r.length < 43) continue;
        let code = lireLargeurs(r, debutNoir);
        if (!code) {
          const finNoir = r.length % 2 ? debutNoir : !debutNoir;
          code = lireLargeurs(r.slice().reverse(), finNoir);
        }
        if (!code) continue;
        let l = voix.get(code);
        if (!l) voix.set(code, l = new Set());
        l.add(angle + ':' + j);
        const g = gagnant(mini + 2);
        if (g) return g;
      }
      const g = gagnant(mini + 1);
      if (g) return g;
      if (limite && Date.now() > limite) return gagnant(mini);
    }
  }
  return gagnant(mini);
}

const taille = s => ({
  w: s.videoWidth || s.naturalWidth || s.width || 0,
  h: s.videoHeight || s.naturalHeight || s.height || 0,
});
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const estDonnees = s => s && s.data && s.width && !s.getContext;

/* dessine la source (côté le plus long limité) et rend les gris */
function enGris(source, max, cv) {
  const { w, h } = taille(source), k = Math.min(1, max / Math.max(w, h));
  const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
  cv = cv || toile(W, H);
  if (cv.width !== W) cv.width = W;
  if (cv.height !== H) cv.height = H;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.drawImage(source, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, g = new Uint8ClampedArray(W * H);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
  return { g, w: W, h: H };
}

const DROITS = [0, 4, -4, 8, -8, 12, -12], DEBOUT = [90, 84, 96];

export function decoderMaison(source) {
  try {
    if (!source) return null;
    if (estDonnees(source)) {
      const c = toile(source.width, source.height);
      c.getContext('2d').putImageData(source, 0, 0);
      source = c;
    }
    const { w, h } = taille(source);
    if (!w || !h) return null;
    const limite = Date.now() + 6000, grand = Math.max(w, h);
    /* plusieurs tailles : réduire une photo efface le bruit et une partie du flou */
    const tailles = [1600, 1000, 2400, 640].filter((t, i) => i === 0 || t < grand);
    const images = [];
    const img = i => images[i] || (images[i] = enGris(source, tailles[i]));
    for (const [angles, lignes, variantes] of [[DROITS, 37, [0]], [DROITS, 37, [1, 2]], [DEBOUT, 37, [0, 1]], [DROITS, 23, [6, 7]]]) {
      for (let i = 0; i < tailles.length; i++) {
        const c = decoderGris(img(i), angles, lignes, variantes, limite);
        if (c) return c;
        if (Date.now() > limite) return null;
      }
    }
  } catch (e) { console.log('code-barres : ' + e.message); }
  return null;
}

let detecteurPret = null;
function detecteur() {
  if (detecteurPret) return detecteurPret;
  detecteurPret = (async () => {
    try {
      if (!window.BarcodeDetector) return null;
      const voulus = ['ean_13', 'ean_8', 'upc_a'];
      /* même garde : pas plus de 2 secondes d'attente */
      const connus = window.BarcodeDetector.getSupportedFormats ? await Promise.race([window.BarcodeDetector.getSupportedFormats(), new Promise(ok => setTimeout(() => ok([]), 2000))]) : voulus;
      const formats = voulus.filter(f => connus.indexOf(f) >= 0);
      return formats.length ? new window.BarcodeDetector({ formats }) : null;
    } catch (e) { return null; }
  })();
  return detecteurPret;
}
async function natif(source) {
  const d = await detecteur();
  if (!d) return null;
  try {
    /* certains appareils ne répondent jamais : on n'attend pas plus de 2 secondes */
    const liste = await Promise.race([d.detect(source), new Promise(ok => setTimeout(() => ok([]), 2000))]);
    for (const x of liste || []) if (cleValide(x.rawValue)) return normal(x.rawValue);
  } catch (e) { /* secours : décodeur maison */ }
  return null;
}

export async function decoderImage(source) {
  if (!source) return null;
  return (await natif(source)) || decoderMaison(source);
}

/* ================= fenêtre de lecture ================= */
const STYLE = `
.codebarre{position:absolute;left:0;top:0;right:0;bottom:0;z-index:40;background:var(--papier);display:flex;flex-direction:column}
.codebarre-haut{display:flex;align-items:center;background:var(--barre);color:var(--barre-t);padding:8px 8px 8px 16px;flex:none}
.codebarre-haut h1{flex:1;min-width:0;font-size:20px}
.codebarre-haut button{min-height:44px;padding:0 13px;border-radius:9px;border:1.5px solid var(--barre-d);font-weight:600;margin-left:8px;flex:none}
.codebarre-vue{flex:1;position:relative;min-height:0;overflow:hidden;background:#000}
.codebarre-vue video{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}
.codebarre-cadre{position:absolute;left:8%;right:8%;top:50%;height:150px;max-height:60%;transform:translateY(-50%);border:3px solid #fff;border-radius:14px;box-shadow:0 0 0 2000px #0007;pointer-events:none}
.codebarre-cadre i{position:absolute;left:12px;right:12px;top:50%;height:2px;background:var(--accent)}
.codebarre-lampe{position:absolute;right:12px;bottom:12px}
.codebarre-vide{position:absolute;left:0;top:0;right:0;bottom:0;background:var(--papier);color:var(--texte);display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:24px;overflow-y:auto}
.codebarre-vide .bt{margin-top:8px}
.codebarre-bas{flex:none;padding:10px 16px 12px;background:var(--carte);border-top:1.5px solid var(--bord)}
.codebarre-bas p{text-align:center;margin:0 0 10px}
.codebarre-bas p:empty{display:none}
.codebarre-choix{display:grid;grid-template-columns:1fr 1fr;grid-gap:8px}
.codebarre-choix .bt{padding:10px 8px}
`;
function style() {
  if (document.getElementById('codebarre-style')) return;
  const s = document.createElement('style');
  s.id = 'codebarre-style'; s.textContent = STYLE;
  document.head.appendChild(s);
}

let enCours = null;

export function scanner(U) {
  if (enCours) return enCours;
  style();
  enCours = new Promise(rendre => {
    const h = U.h;
    let fini = false, flux = null, minuterie = 0, generation = 0, depiler = null, lampe = false, tour = 0, saisie = false;
    const travail = toile(2, 2);

    const video = h('video', {});
    video.muted = true; video.autoplay = true;
    video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
    const cadre = h('div', { class: 'codebarre-cadre' }, h('i', {}));
    const btLampe = U.bt('Lampe', () => allumer(!lampe), 'codebarre-lampe cache');
    const vide = h('div', { class: 'codebarre-vide' });
    const vue = h('div', { class: 'codebarre-vue' }, video, cadre, btLampe, vide);
    const info = h('p', { role: 'status' });
    const btPhoto = U.bt('Prendre une photo', () => photo(), 'p');
    const btTaper = U.bt('Taper le numéro', () => taper());
    const el = h('section', { class: 'codebarre', 'aria-label': 'Lire un code-barres' },
      h('div', { class: 'codebarre-haut' }, h('h1', {}, 'Code-barres'), U.bt('Fermer', () => finir(null), 'codebarre-fermer')),
      vue,
      h('div', { class: 'codebarre-bas' }, info, h('div', { class: 'codebarre-choix' }, btPhoto, btTaper)));
    /* le bouton d'en-tête garde le style de la barre, pas celui de .bt */
    el.querySelector('.codebarre-fermer').className = 'codebarre-fermer';

    const dire = t => { info.textContent = t; };

    const panneau = (texte, relancer) => {
      video.classList.add('cache'); cadre.classList.add('cache'); btLampe.classList.add('cache');
      vide.textContent = '';
      vide.appendChild(h('p', {}, texte));
      if (relancer) vide.appendChild(U.bt(relancer, () => demarrer()));
      vide.classList.remove('cache');
    };

    function arreter() {
      generation++;
      clearTimeout(minuterie);
      if (flux) flux.getTracks().forEach(t => { try { t.stop(); } catch (e) { /* déjà arrêtée */ } });
      flux = null; lampe = false;
      try { video.srcObject = null; } catch (e) { /* rien */ }
      btLampe.classList.add('cache'); btLampe.classList.remove('on');
    }

    function finir(code) {
      if (fini) return;
      fini = true;
      arreter();
      document.removeEventListener('visibilitychange', visibilite);
      if (depiler) depiler();
      depiler = null;
      el.remove();
      enCours = null;
      rendre(code);
    }

    async function allumer(oui) {
      const piste = flux && flux.getVideoTracks()[0];
      if (!piste) return;
      try {
        await piste.applyConstraints({ advanced: [{ torch: oui }] });
        lampe = oui; btLampe.classList.toggle('on', oui);
      } catch (e) { U.dire('La lampe ne s’allume pas sur cet appareil.'); }
    }

    function trouve(code) {
      try { if (navigator.vibrate) navigator.vibrate(80); } catch (e) { /* pas de vibreur */ }
      finir(code);
    }

    async function analyser(g) {
      if (fini || g !== generation) return;
      const debut = Date.now();
      if (!saisie && video.readyState >= 2 && video.videoWidth) {
        try {
          let code = await natif(video);
          if (!code) {
            const img = enGris(video, 1000, travail);
            /* à chaque image : la lecture droite, puis à tour de rôle les autres réglages */
            const t = tour++ % 4;
            code = decoderGris(img, [0, 6, -6], 21, [0], Date.now() + 90) ||
              decoderGris(img, t === 3 ? DEBOUT : [3, -3, 10, -10], 21, [[1], [2], [3], [0]][t], Date.now() + 90);
          }
          if (fini || g !== generation || saisie) { if (!fini && g === generation) suite(g, debut); return; }
          if (code) { trouve(code); return; }
        } catch (e) { console.log('code-barres : ' + e.message); }
      }
      suite(g, debut);
    }
    const suite = (g, debut) => { minuterie = setTimeout(() => analyser(g), Math.max(40, 150 - (Date.now() - debut))); };

    async function demarrer() {
      arreter();
      const g = generation;
      const media = navigator.mediaDevices;
      if (!media || !media.getUserMedia) { sansCamera(); return; }
      video.classList.remove('cache'); cadre.classList.remove('cache'); vide.classList.add('cache');
      dire('J’allume la caméra…');
      let s;
      try {
        try {
          s = await media.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        } catch (e) {
          if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) throw e;
          s = await media.getUserMedia({ audio: false, video: true });
        }
      } catch (e) {
        if (!fini && g === generation) sansCamera();
        return;
      }
      if (fini || g !== generation) { s.getTracks().forEach(t => t.stop()); return; }
      flux = s;
      video.srcObject = s;
      try { const p = video.play(); if (p) p.catch(() => {}); } catch (e) { /* lecture automatique */ }
      try {
        const piste = s.getVideoTracks()[0];
        const c = piste.getCapabilities ? piste.getCapabilities() : {};
        if (c.focusMode && c.focusMode.indexOf('continuous') >= 0) piste.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
        if (c.torch) btLampe.classList.remove('cache');
      } catch (e) { /* réglages non disponibles */ }
      dire('Placez les barres dans le cadre.');
      suite(g, Date.now());
    }

    function sansCamera() {
      arreter();
      panneau('Je ne peux pas utiliser la caméra. Prenez une photo du code-barres, ou tapez son numéro.');
      dire('');
    }

    function photo() {
      /* la caméra est rendue avant d'ouvrir l'appareil photo */
      arreter();
      panneau('Photographiez les barres de près, bien à plat et sans reflet.', 'Rallumer la caméra');
      dire('');
      U.lireFichier('image/*', true).then(async f => {
        if (fini) return;
        if (!f) { demarrer(); return; }
        arreter();
        panneau('Je lis la photo…');
        const g = generation;
        let code = null;
        const url = URL.createObjectURL(f);
        try {
          const im = new Image();
          await new Promise((ok, non) => { im.onload = ok; im.onerror = non; im.src = url; });
          await new Promise(ok => setTimeout(ok, 60)); /* laisse le message s'afficher */
          code = await decoderImage(im);
        } catch (e) { code = null; }
        URL.revokeObjectURL(url);
        if (fini || g !== generation) return;
        if (code) { trouve(code); return; }
        const t = 'Je n’ai pas trouvé de code sur cette photo. Reprenez-la de plus près, ou tapez le numéro.';
        panneau(t, 'Rallumer la caméra');
        U.voix.dire(t);
      });
    }

    async function taper() {
      if (saisie) return;
      saisie = true;
      /* pendant la question, la flèche retour doit fermer la question, pas la caméra */
      if (depiler) depiler();
      depiler = null;
      let v = '', message = 'Les chiffres écrits sous les barres';
      while (!fini) {
        const r = await U.demander('Numéro du code-barres', [{ k: 'c', nom: message, v, type: 'number' }], 'Valider');
        if (fini || !r) break;
        v = r.c || '';
        const c = v.replace(/[\s.-]/g, '');
        if (cleValide(c)) { finir(normal(c)); return; }
        message = /^\d+$/.test(c) && [8, 12, 13].indexOf(c.length) >= 0
          ? 'Ce numéro n’est pas bon. Un chiffre est faux : vérifiez-les un par un.'
          : 'Il faut 8, 12 ou 13 chiffres, sans lettre.';
        U.voix.dire(message);
      }
      saisie = false;
      if (!fini) depiler = U.empiler(() => finir(null));
    }

    let enPause = false;
    function visibilite() {
      if (document.hidden) { if (flux) { enPause = true; arreter(); } }
      else if (enPause) { enPause = false; demarrer(); }
    }

    U.R.appendChild(el);
    depiler = U.empiler(() => { depiler = null; finir(null); });
    document.addEventListener('visibilitychange', visibilite);
    demarrer();
  });
  return enCours;
}

/* ================= recherche de la fiche ================= */
const MEMOIRE = 'codebarre-produits';
function souvenirs() {
  try { const l = JSON.parse(localStorage.getItem(MEMOIRE)); return Array.isArray(l) ? l.filter(x => x && x.code && x.nom) : []; } catch (e) { return []; }
}
function retenir(p) {
  try { localStorage.setItem(MEMOIRE, JSON.stringify([p].concat(souvenirs().filter(x => x.code !== p.code)).slice(0, 50))); } catch (e) { /* mémoire pleine */ }
}

async function demanderJson(url, delai) {
  const ctl = window.AbortController ? new AbortController() : null;
  let minuterie;
  try {
    return await Promise.race([
      (async () => {
        const r = await fetch(url, ctl ? { signal: ctl.signal } : {});
        return r.ok ? await r.json() : null;
      })(),
      new Promise((ok, non) => { minuterie = setTimeout(() => { if (ctl) ctl.abort(); non(new Error('délai')); }, delai); }),
    ]);
  } finally { clearTimeout(minuterie); }
}

const texte = v => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const image = v => { const u = texte(v).replace(/^http:\/\//i, 'https://'); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };

/* « 12 x 3 x 4 inches » -> {l,p,h} en cm (ordre donné par le service) */
function dimensions(v) {
  const s = texte(v).toLowerCase().replace(/,/g, '.').replace(/×/g, 'x');
  const m = s.match(/^\D{0,4}(\d+(?:\.\d+)?)\s*(?:["”]|in\b|inch(?:es)?|cm|mm)?\s*x\s*(\d+(?:\.\d+)?)\s*(?:["”]|in\b|inch(?:es)?|cm|mm)?\s*x\s*(\d+(?:\.\d+)?)\s*(["”]|in\b|inches|inch|cm|mm)?/);
  if (!m) return null;
  const k = m[4] === 'cm' ? 1 : m[4] === 'mm' ? 0.1 : 2.54; /* sans unité : pouces */
  const [l, p, h] = [m[1], m[2], m[3]].map(x => Math.round(Number(x) * k * 10) / 10);
  return [l, p, h].every(x => x > 0 && x <= 1000) ? { l, p, h } : null;
}

function ficheOuverte(domaine, service) {
  return {
    url: c => `https://world.${domaine}.org/api/v2/product/${c}.json`,
    lire(j, code) {
      const p = j && j.status === 1 && j.product;
      if (!p) return null;
      const nom = texte(p.product_name_fr) || texte(p.product_name) || texte(p.generic_name_fr) || texte(p.generic_name);
      if (!nom) return null;
      return {
        code, nom, marque: texte(p.brands).split(',')[0].trim(), image: image(p.image_front_url) || image(p.image_url),
        categorie: texte(p.categories), dims: null, poids: texte(p.quantity), source: service,
        url: `https://world.${domaine}.org/product/${code}`,
      };
    },
  };
}
const SERVICES = [
  ficheOuverte('openproductsfacts', 'Open Products Facts'),
  ficheOuverte('openfoodfacts', 'Open Food Facts'),
  ficheOuverte('openbeautyfacts', 'Open Beauty Facts'),
  {
    url: c => `https://api.upcitemdb.com/prod/trial/lookup?upc=${c}`,
    lire(j, code) {
      const p = j && j.code === 'OK' && Array.isArray(j.items) && j.items[0];
      if (!p || !texte(p.title)) return null;
      const images = Array.isArray(p.images) ? p.images : [];
      return {
        code, nom: texte(p.title), marque: texte(p.brand),
        image: image(images.find(u => /^https:/i.test(texte(u))) || images[0]),
        categorie: texte(p.category), dims: dimensions(p.dimension), poids: texte(p.weight),
        source: 'UPCitemdb', url: `https://www.upcitemdb.com/upc/${code}`,
      };
    },
  },
];

export async function chercherProduit(code) {
  code = String(code == null ? '' : code).replace(/\s/g, '');
  if (!cleValide(code)) return null;
  code = normal(code);
  const connu = souvenirs().find(x => x.code === code);
  if (connu) return connu;
  for (const s of SERVICES) {
    try {
      const p = s.lire(await demanderJson(s.url(code), 8000), code);
      if (p) { retenir(p); return p; }
    } catch (e) { /* service en panne ou réponse illisible : au suivant */ }
  }
  return null;
}

/* ================= quel objet de la maison ? ================= */
const simple = s => String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9"]+/g, ' ').trim();

/* produits qui parlent d'un meuble sans en être un : mot n'importe où, */
const PAS_UN_OBJET = /\b(housses?|covers?|protege|light bulbs?|pieces? detachees?|replacement|rechange|support (mural )?(pour )?(tv|tele)|tv (wall )?mount|jouets?|toy|seche cheveux|hair dryer)\b/;
/* ou accessoire annoncé en tête (« filtre de hotte », mais pas « cafetière filtre ») ou « … pour … » */
const ACCESSOIRE = /^([a-z0-9]+ )?(ampoules?|bulbs?|telecommandes?|remote)\b|^(pots? de )?(piles?|batter(y|ie|ies)|cables?|cordon|adaptateur|adapter|chargeur|charger|lessives?|detergent|nettoyant|detartrant|filtres?|filters?|sacs?|bags?|peinture|paint|lasure|vernis|stickers?|joint)\b|\b(filtres?|filters?|sacs?|bags?|cables?|chargeur|charger|telecommande|remote|peinture|paint) (pour|for)\b/;

/* [mots, type ou fonction(texte)] ; le plus précis d'abord */
const REGLES = [
  [/\b(lave linge seche linge|washer dryer|lavante sechante)\b/, 'lave-linge'],
  [/\b(lave linge|machine a laver le linge|machine a laver|washing machine|clothes washer|washer)\b/, 'lave-linge'],
  [/\b(seche serviettes?|towel (rail|warmer|radiator))\b/, 'seche-serviettes'],
  [/\b(seche linge|tumble dryer|clothes dryer|dryer)\b/, 'seche-linge'],
  [/\b(lave vaisselle|dishwasher)\b/, 'lave-vaisselle'],
  [/\b(micro ondes?|microwave)\b/, 'micro-ondes'],
  [/\b(cave a vins?|wine (cooler|cellar|fridge))\b/, 'cave-a-vin'],
  [/\b(congelateur|freezer chest|chest freezer)\b/, 'congelateur'],
  [/\b(refrigerateur|frigo|fridge|refrigerator)s?\b/, t => (/americain|side by side|french door|multi ?portes?/.test(t) ? 'frigo-americain' : 'frigo')],
  [/\b(cuisiniere|range cooker)\b/, 'cuisiniere'],
  [/\b(plaques? (de cuisson|a induction|induction|vitroceramique|gaz)|table de cuisson|table induction|cooktop|hob)\b/, 'plaque'],
  [/\b(hotte|cooker hood|range hood)\b/, 'hotte'],
  [/\b(four|oven)\b/, 'four-colonne'],
  [/\b(machine a cafe|cafetiere|coffee (maker|machine)|expresso|espresso machine)\b/, 'cafetiere'],
  [/\b(imprimante|printer)\b/, 'imprimante'],
  [/\b(aspirateur|vacuum)\b/, 'aspirateur'],
  [/\b(tondeuse a gazon|tondeuse (thermique|electrique)|lawn ?mower)\b/, 'tondeuse'],
  [/\b(meuble (tv|tele|television)|banc (tv|tele)|tv (stand|cabinet|unit|bench))\b/, 'meuble-tv'],
  [/\b(televiseur|television|tele|smart tv|tv (led|oled|qled|4k)|led tv|oled tv|qled tv|tv)\b/, t => (/\b(mural|murale|wall mounted)\b/.test(t) ? 'tele-murale' : 'tele')],
  [/\b(ordinateur|computer|monitor|moniteur|ecran pc|laptop)\b/, 'ordinateur'],
  [/\b(enceinte|speaker|haut parleur)s?\b/, 'enceinte'],
  [/\b(lampadaire|floor lamp)\b/, t => (/\b(arc|arque|arched)\b/.test(t) ? 'lampadaire-arc' : 'lampadaire')],
  [/\b(lampe (de )?(table|chevet|bureau|a poser)|table lamp|desk lamp|bedside lamp)\b/, 'lampe-table'],
  [/\b(plafonnier|ceiling (light|lamp))\b/, 'plafonnier'],
  [/\b(lustre|chandelier)\b/, 'lustre'],
  [/\b(suspension (luminaire|lumineuse)|suspension|pendant (light|lamp))\b/, 'suspension'],
  [/\b(applique|wall (light|lamp|sconce))\b/, 'applique'],
  [/\b(spots?|downlight)\b/, 'spot'],
  [/\b(reglette|neon|led (strip|batten))\b/, 'reglette'],
  [/\b(lampe|lamp|luminaire)s?\b/, 'lampe-table'],
  [/\b(fauteuil de bureau|chaise de bureau|siege de bureau|office chair|desk chair|gaming chair|chaise gaming)\b/, 'chaise-bureau'],
  [/\b(tabouret|bar stool|stool)\b/, 'tabouret-bar'],
  [/\b(canape lit|canape convertible|convertible|clic clac|sofa bed|sleeper sofa|futon)\b/, 'canape-convertible'],
  [/\b(canape|sofa|couch)\b/, t => (/\b(angle|corner|sectional)\b/.test(t) ? 'canape-angle' : /\b(2 places|2 seater|loveseat|deux places)\b/.test(t) ? 'canape-2' : 'canape-3')],
  [/\b(fauteuil|armchair|recliner)\b/, t => (/\b(relax|recliner|inclinable)\b/.test(t) ? 'fauteuil-relax' : 'fauteuil')],
  [/\b(pouf|ottoman)\b/, 'pouf'],
  [/\b(table basse|coffee table)\b/, t => (/\b(ronde|round)\b/.test(t) ? 'table-basse-ronde' : 'table-basse')],
  [/\b(table de chevet|chevet|nightstand|bedside table)\b/, 'chevet'],
  [/\b(table a langer|changing table)\b/, 'table-a-langer'],
  [/\b(table a repasser|ironing board)\b/, 'table-repasser'],
  [/\b(table d appoint|bout de canape|side table|end table)\b/, 'table-appoint'],
  [/\b(table de jardin|garden table|patio table)\b/, 'table-jardin'],
  [/\b(chaise longue|bain de soleil|transat|sun lounger)\b/, 'chaise-longue'],
  [/\b(chaise|chair)s?\b/, 'chaise'],
  [/\b(lits? superposes?|bunk bed)\b/, 'lits-superposes'],
  [/\b(lit mezzanine|loft bed)\b/, 'lit-mezzanine'],
  [/\b(lit (de )?bebe|berceau|crib|cot)\b/, 'lit-bebe'],
  [/\b(lit|bed|matelas|mattress|sommier)\b/, t => (/\b(180 ?x|king)/.test(t) ? 'lit-180' : /\b(160 ?x|queen)/.test(t) ? 'lit-160' : /\b(90 ?x|simple|single|twin|1 place)/.test(t) ? 'lit-90' : 'lit-140')],
  [/\b(dressing)\b/, 'dressing'],
  [/\b(armoire|wardrobe)\b/, t => (/\b(3 portes|3 door)/.test(t) ? 'armoire-3' : 'armoire')],
  [/\b(commode|chest of drawers|dresser)\b/, 'commode'],
  [/\b(bibliotheque|bookcase|bookshelf)\b/, 'bibliotheque'],
  [/\b(etagere murale|wall shelf)\b/, 'etagere-murale'],
  [/\b(etagere|shelf|shelving|shelves)s?\b/, 'etagere-metal'],
  [/\b(buffet|sideboard)\b/, 'buffet'],
  [/\b(vitrine|display cabinet)\b/, 'vitrine'],
  [/\b(meuble a chaussures|shoe (rack|cabinet))\b/, 'meuble-chaussures'],
  [/\b(portemanteau|porte manteau|coat (rack|stand))\b/, 'portemanteau'],
  [/\b(bureau|desk)\b/, 'bureau-120'],
  [/\b(table|dining table)\b/, t => (/\b(ronde|round)\b/.test(t) ? 'table-ronde' : 'table-seule')],
  [/\b(tapis|rug|carpet)\b/, t => (/\b(ronde?|round)\b/.test(t) ? 'tapis-rond' : 'tapis')],
  [/\b(rideaux?|curtains?)\b/, 'rideaux'],
  [/\b(store|roller blind|blind)s?\b/, 'store'],
  [/\b(miroir|mirror)\b/, 'miroir'],
  [/\b(horloge|pendule|wall clock)\b/, 'horloge'],
  [/\b(aquarium)\b/, 'aquarium'],
  [/\b(baignoire|bathtub)\b/, 'baignoire-170'],
  [/\b(cabine de douche|douche|shower (cabin|enclosure|stall))\b/, 'douche-90'],
  [/\b(lavabo|vasque|washbasin|bathroom vanity)\b/, 'vasque'],
  [/\b(wc|toilettes?|toilet)\b/, t => (/\b(suspendu|wall hung)\b/.test(t) ? 'wc-suspendu' : 'wc')],
  [/\b(evier|kitchen sink)\b/, 'evier-60'],
  [/\b(radiateur|radiator|convecteur|heater)\b/, 'radiateur'],
  [/\b(chauffe eau|water heater)\b/, 'chauffe-eau'],
  [/\b(chaudiere|boiler)\b/, 'chaudiere'],
  [/\b(pompe a chaleur|heat pump)\b/, 'pompe-a-chaleur'],
  [/\b(climatiseur|air conditioner)\b/, 'climatiseur'],
  [/\b(poele a (bois|granules)|wood stove|pellet stove)\b/, t => (/granules|pellet/.test(t) ? 'poele-granules' : 'poele')],
  [/\b(detecteur de fumee|smoke (detector|alarm))\b/, 'detecteur-fumee'],
  [/\b(thermostat)\b/, 'thermostat'],
  [/\b(interrupteur|light switch)\b/, 'interrupteur'],
  [/\b(prise (de courant|murale)|wall socket|power outlet)\b/, 'prise'],
  [/\b(barbecue|grill)\b/, 'barbecue'],
  [/\b(parasol)\b/, 'parasol'],
  [/\b(piscine|swimming pool)\b/, 'piscine-ronde'],
  [/\b(trampoline)\b/, 'trampoline'],
  [/\b(velo|bicycle)\b/, 'velo'],
  [/\b(plante|plant)s?\b/, 'plante-moyenne'],
  [/\b(vase)\b/, 'vase'],
];

export function devinerObjet(produit) {
  if (!produit) return null;
  /* un aliment ou un cosmétique n'est pas un meuble (« sel de table ») */
  if (/Food|Beauty/.test(produit.source || '')) return null;
  const nom = simple(produit.nom), cat = simple(produit.categorie), tout = nom + ' ' + cat;
  if (!tout.trim() || PAS_UN_OBJET.test(nom) || ACCESSOIRE.test(nom)) return null;
  let type = null;
  /* le nom compte avant la catégorie ; dans le nom, le mot le plus à gauche est le sujet */
  for (const t of [nom, cat]) {
    let place = 1e9;
    for (const [mots, v] of REGLES) {
      const m = t.match(mots);
      if (m && m.index < place) { place = m.index; type = typeof v === 'function' ? v(tout) : v; }
    }
    if (type) break;
  }
  const fiche = type && CATALOGUE.find(x => x.id === type);
  if (!fiche) return null;
  let { l, p, h } = fiche;
  const d = produit.dims;
  if (d && [d.l, d.p, d.h].every(x => Number(x) > 0)) {
    /* des mesures très loin de l'objet sont celles d'un emballage ou d'une erreur */
    const k = Math.max(d.l, d.p, d.h) / Math.max(fiche.l, fiche.p, fiche.h);
    if (k > 0.4 && k < 2.5) ({ l, p, h } = d);
  } else if (type === 'tele' || type === 'tele-murale') {
    const m = String(produit.nom).replace(',', '.').match(/(\d{2,3}(?:\.\d)?)\s*(?:"|”|''|pouces|inch|-inch|in\b)/i);
    if (m && m[1] >= 19 && m[1] <= 110) {
      const diag = m[1] * 2.54;
      l = Math.round(diag * 0.89); h = Math.round(diag * 0.5 + (type === 'tele' ? 8 : 3));
    }
  }
  return { type, l: Math.round(l), p: Math.round(p), h: Math.round(h) };
}
