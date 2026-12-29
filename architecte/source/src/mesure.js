/* Mon Architecte : relever des mesures avec le téléphone.
   viseePiece : caméra + capteurs d’orientation, contour d’une pièce.
   mesurePhoto : mesure sur une photo grâce à un repère de taille connue. */

const RAD = Math.PI / 180;

/* ================= calculs purs ================= */
/* Axe de la caméra arrière (−z de l’appareil) dans le repère terrestre (est, nord, haut).
   Rotation W3C : Rz(alpha) · Rx(beta) · Ry(gamma). */
function vecteurCamera(alpha, beta, gamma) {
  const a = alpha * RAD, b = beta * RAD, g = gamma * RAD;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  return [-ca * sg - sa * sb * cg, -sa * sg + ca * sb * cg, -cb * cg];
}
/* cap : sens des aiguilles d’une montre vu de dessus ; sousHorizon : positif vers le sol. */
function angles(v) {
  return { cap: Math.atan2(v[0], v[1]), sousHorizon: Math.asin(Math.max(-1, Math.min(1, -v[2]))) };
}
export function directionCamera(alpha, beta, gamma) { return angles(vecteurCamera(alpha, beta, gamma)); }

/* Point du sol visé, en coordonnées du PLAN (x à droite, y vers le bas) : [d·sin cap, −d·cos cap].
   Le signe moins évite une pièce en miroir. null si l’on ne vise pas le sol. */
export function pointAuSol(h, cap, sousHorizon) {
  if (!(sousHorizon > 0.02)) return null;
  const d = h / Math.tan(sousHorizon);
  return [d * Math.sin(cap), -d * Math.cos(cap)];
}

const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function aire(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
const sens = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function croise(P) {
  const n = P.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = P[i], b = P[(i + 1) % n], c = P[j], d = P[(j + 1) % n];
    if (sens(a, b, c) * sens(a, b, d) < 0 && sens(c, d, a) * sens(c, d, b) < 0) return true;
  }
  return false;
}
const origine = (P) => P.map((q) => [Math.round((q[0] - P[0][0]) * 10) / 10 + 0, Math.round((q[1] - P[0][1]) * 10) / 10 + 0]);

/* Redresse les angles proches de 90° : les murs sont mis d’aplomb avec la direction principale,
   le contour est refermé proprement, origine au premier coin. Les murs nettement en biais le restent. */
export function redresser(pts, tolerance = 15) {
  const n = pts.length;
  if (n < 3) return origine(pts);
  const tol = tolerance * RAD, quart = Math.PI / 2;
  const E = pts.map((a, i) => { const b = pts[(i + 1) % n]; return { a: Math.atan2(b[1] - a[1], b[0] - a[0]), l: long(a, b) }; });
  const ecart = (x, y) => { let d = (x - y) % quart; if (d > quart / 2) d -= quart; if (d < -quart / 2) d += quart; return d; };
  let best = 0, score = -1;
  for (const c of E) {
    let s = 0, m = 0;
    for (const e of E) { const d = ecart(e.a, c.a); if (Math.abs(d) <= tol) { s += e.l; m += e.l * d; } }
    if (s > score) { score = s; best = c.a + m / s; }
  }
  const t = ecart(best, 0), co = Math.cos(-t), si = Math.sin(-t);
  const R = pts.map((q) => [q[0] * co - q[1] * si, q[0] * si + q[1] * co]);
  const px = R.map((_, i) => i), py = R.map((_, i) => i);
  const rac = (p, i) => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = Math.atan2(R[j][1] - R[i][1], R[j][0] - R[i][0]), d = ecart(a, 0);
    if (Math.abs(d) > tol) continue;
    const p = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? py : px; /* mur horizontal : même y */
    p[rac(p, i)] = rac(p, j);
  }
  const moy = (p, k) => { const S = {}, N = {}; R.forEach((q, i) => { const r = rac(p, i); S[r] = (S[r] || 0) + q[k]; N[r] = (N[r] || 0) + 1; }); return R.map((_, i) => S[rac(p, i)] / N[rac(p, i)]); };
  const X = moy(px, 0), Y = moy(py, 1), Q = X.map((x, i) => [x, Y[i]]);
  /* sécurité : si le redressement écrase la pièce, on garde les points relevés */
  if (Math.abs(aire(Q) - aire(R)) > aire(R) * 0.25 || Q.some((q, i) => long(q, Q[(i + 1) % n]) < 3)) return origine(R);
  return origine(Q);
}

/* Résolution d’un système linéaire (pivot de Gauss). */
function resoudre(A, b) {
  const n = b.length, M = A.map((l, i) => l.concat(b[i]));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    if (Math.abs(M[p][c]) < 1e-10) return null;
    const t = M[c]; M[c] = M[p]; M[p] = t;
    for (let i = 0; i < n; i++) { if (i === c) continue; const f = M[i][c] / M[c][c]; for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j]; }
  }
  return M.map((l, i) => l[n] / l[i]);
}
/* pointsImage4 : [[x,y]…] dans l’ordre haut-gauche, haut-droit, bas-droit, bas-gauche du repère.
   Renvoie (x,y) → [X,Y] en cm (ou null au-delà de la ligne de fuite), ou null si les points sont alignés. */
export function homographie(pointsImage4, largeur, hauteur) {
  const P = pointsImage4;
  if (!P || P.length !== 4 || !(largeur > 0) || !(hauteur > 0)) return null;
  const cx = P.reduce((s, q) => s + q[0], 0) / 4, cy = P.reduce((s, q) => s + q[1], 0) / 4;
  const e = P.reduce((s, q) => s + Math.hypot(q[0] - cx, q[1] - cy), 0) / 4;
  if (!(e > 0)) return null;
  const C = [[0, 0], [largeur, 0], [largeur, hauteur], [0, hauteur]], A = [], b = [];
  P.forEach((q, i) => {
    const x = (q[0] - cx) / e, y = (q[1] - cy) / e, X = C[i][0], Y = C[i][1];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]); b.push(X);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]); b.push(Y);
  });
  const k = resoudre(A, b);
  if (!k) return null;
  return (px, py) => {
    const x = (px - cx) / e, y = (py - cy) / e, w = k[6] * x + k[7] * y + 1;
    return w > 1e-6 ? [(k[0] * x + k[1] * y + k[2]) / w, (k[3] * x + k[4] * y + k[5]) / w] : null;
  };
}
const convexe = (P) => { const s = P.map((q, i) => sens(q, P[(i + 1) % 4], P[(i + 2) % 4])); return s.every((v) => v > 0); };

/* ================= fenêtre commune ================= */
function styles() {
  if (document.getElementById("mesure-style")) return;
  const s = document.createElement("style");
  s.id = "mesure-style";
  s.textContent = `
.mesure-f{position:absolute;left:0;top:0;right:0;bottom:0;z-index:40;background:var(--papier);color:var(--texte);display:flex;flex-direction:column}
.mesure-tete{display:flex;align-items:center;background:var(--barre);color:var(--barre-t);padding:6px 8px 6px 16px;flex:none}
.mesure-tete h1{flex:1;font-size:19px;min-width:0}
.mesure-tete button{min-height:44px;padding:0 14px;border-radius:9px;border:1.5px solid var(--barre-d);font-weight:600}
.mesure-corps{flex:1;min-height:0;display:flex;flex-direction:column}
.mesure-scene{flex:1;min-height:0;position:relative;overflow:hidden;background:#10151b}
.mesure-scene video,.mesure-scene canvas.mesure-photo{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block}
.mesure-scene canvas.mesure-photo{touch-action:none}
.mesure-mire{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000;pointer-events:none}
.mesure-mire i{position:absolute;background:#fff;box-shadow:0 0 0 1px #000}
.mesure-mire i:first-child{left:-12px;top:29px;width:84px;height:2px}
.mesure-mire i:last-child{top:-12px;left:29px;height:84px;width:2px}
.mesure-dist{position:absolute;left:8px;top:8px;background:#0b1118d0;color:#fff;border-radius:10px;padding:6px 10px;font-weight:700;font-size:20px;max-width:calc(100% - 156px)}
.mesure-dist small{display:block;font-weight:500;font-size:13px}
.mesure-mini{position:absolute;right:8px;top:8px;width:132px;height:132px;border-radius:10px;border:1.5px solid var(--bord);background:var(--carte)}
.mesure-aide{position:absolute;left:8px;right:8px;bottom:8px;background:#0b1118d8;color:#fff;border-radius:10px;padding:8px 12px;font-size:15px;line-height:1.3;text-align:center;pointer-events:none}
.mesure-bas{flex:none;background:var(--carte);border-top:3px solid var(--accent);padding:8px 10px 10px;max-height:56%;overflow-y:auto}
.mesure-2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.mesure-bas .bt,.mesure-doc .bt{padding:8px 8px}
.mesure-large{width:100%;margin-top:8px}
.mesure-bas>.mesure-large:first-child,.mesure-bas>.mesure-2:first-child{margin-top:0}
.mesure-bas .lig{min-height:48px;border:0}
.mesure-bas .pas b{min-width:72px;text-align:center}
.mesure-doc{flex:1;min-height:0;overflow-y:auto;padding:16px}
.mesure-doc>*{max-width:600px;margin-left:auto;margin-right:auto}
.mesure-plan{display:block;width:100%;height:300px;border-radius:12px;border:1.5px solid var(--bord);background:var(--carte);margin-bottom:10px}
.mesure-pied{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 16px;background:var(--carte);border-top:1.5px solid var(--bord)}
.mesure-val{font-size:30px;font-weight:700;text-align:center;line-height:1.1}
.mesure-zoom{position:absolute;right:8px;bottom:8px;display:grid;gap:6px}
.mesure-zoom button{min-width:44px;min-height:44px;padding:0 8px;border-radius:10px;background:var(--carte);border:1.5px solid var(--bord);font-weight:700}
.mesure-ordre{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;font-size:14.5px}
@media(orientation:landscape) and (max-height:560px){.mesure-duo{flex-direction:row}.mesure-bas{width:290px;max-height:none;border-top:0;border-left:3px solid var(--accent)}.mesure-mini{width:104px;height:104px}.mesure-plan{height:200px}}
`;
  document.head.append(s);
}
/* Fenêtre plein écran. retour() est appelé par « Fermer » et par la flèche retour. */
function fenetre(U, titre, retour) {
  styles();
  const h = U.h, corps = h("div", { class: "mesure-corps" });
  let depiler = null, ferme = false;
  const arriere = () => {
    if (U.app.dia) U.app.dia(); else retour();
    if (!ferme) { depiler(); depiler = U.empiler(arriere); }
  };
  const el = h("section", { class: "mesure-f", "aria-label": titre }, h("div", { class: "mesure-tete" }, h("h1", {}, titre), h("button", { type: "button", onclick: () => arriere() }, "Fermer")), corps);
  U.R.append(el);
  depiler = U.empiler(arriere);
  return { el, corps, get ferme() { return ferme; }, fermer() { if (ferme) return; ferme = true; depiler(); el.remove(); U.voix.taire(); } };
}
const couleur = (el, nom) => getComputedStyle(el).getPropertyValue(nom).trim() || "#888";
function preparer(cv) {
  const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(3, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const g = cv.getContext("2d");
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, w, h);
  return { g, w, h };
}
function etiquette(g, texte, x, y, fond, encre, taille) {
  g.font = `700 ${taille}px ArchiTexte, system-ui, sans-serif`;
  const l = g.measureText(texte).width + 8;
  g.fillStyle = fond; g.fillRect(x - l / 2, y - taille / 2 - 3, l, taille + 6);
  g.fillStyle = encre; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texte, x, y + 1);
}

/* Plan vu de dessus. o : {ferme, vise, moi, taille} */
function dessinerPlan(U, cv, pts, o = {}) {
  const { g, w, h } = preparer(cv);
  if (!w) return;
  const tous = pts.concat(o.vise ? [o.vise] : [], o.moi ? [[0, 0]] : []);
  if (!tous.length) tous.push([0, 0]);
  const xs = tous.map((q) => q[0]), ys = tous.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const marge = Math.min(w, h) * 0.17, k = Math.min((w - 2 * marge) / Math.max(x1 - x0, 100), (h - 2 * marge) / Math.max(y1 - y0, 100));
  const T = (q) => [w / 2 + (q[0] - (x0 + x1) / 2) * k, h / 2 + (q[1] - (y0 + y1) / 2) * k];
  const texte = couleur(cv, "--texte"), accent = couleur(cv, "--accent"), carte = couleur(cv, "--carte"), accentT = couleur(cv, "--accent-t");
  const trait = (a, b, c, ep, pointille) => { g.beginPath(); g.setLineDash(pointille ? [5, 4] : []); g.moveTo(...T(a)); g.lineTo(...T(b)); g.strokeStyle = c; g.lineWidth = ep; g.stroke(); g.setLineDash([]); };
  const murs = [];
  for (let i = 0; i + 1 < pts.length; i++) murs.push([pts[i], pts[i + 1]]);
  if (o.ferme && pts.length > 2) murs.push([pts[pts.length - 1], pts[0]]);
  murs.forEach(([a, b]) => trait(a, b, texte, 3));
  if (!o.ferme && o.vise && pts.length) trait(pts[pts.length - 1], o.vise, accent, 2, true);
  if (o.moi) { g.beginPath(); g.arc(...T([0, 0]), 5, 0, 7); g.strokeStyle = texte; g.lineWidth = 2; g.stroke(); if (o.vise) trait([0, 0], o.vise, accent, 1); }
  if (o.vise) { g.beginPath(); g.arc(...T(o.vise), 4.5, 0, 7); g.fillStyle = accent; g.fill(); }
  pts.forEach((q, i) => {
    const [x, y] = T(q);
    g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = accent; g.fill();
    g.font = "700 11px system-ui, sans-serif"; g.fillStyle = accentT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(i + 1), x, y + 0.5);
  });
  murs.forEach(([a, b]) => { const A = T(a), B = T(b); etiquette(g, U.fr(long(a, b) / 100, 2) + " m", (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, carte, texte, o.taille || 11); });
}

const PRECISION = "Précision : environ 5 à 10 cm d’écart par mètre. Vérifiez un mur au mètre.";

/* ================= relever une pièce ================= */
export function viseePiece(U, opts = {}) {
  return new Promise((fini) => {
    const h = U.h, m = (cm) => U.fr(cm / 100, 2) + " m";
    let tel = Math.max(60, Math.min(220, opts.hauteurTel || U.REG.mesureH || 140));
    let coins = [], plafond = null; /* on garde les angles relevés : changer la hauteur recalcule tout */
    let vec = null, dernier = 0, vivant = 0, flux = null, etape = "coins", bas = null, enCours = false, minuteur = 0, depilerRecap = null, refuse = false;
    let video, mire, lecture, mini, aide, zone, recap = null, el = {};
    const F = fenetre(U, "Relever une pièce", () => quitter());

    const finir = (v) => { arreter(); if (depilerRecap) depilerRecap(); depilerRecap = null; F.fermer(); fini(v); };
    async function quitter() {
      if (coins.length && !(await U.confirmer("Arrêter le relevé ?", "Les coins marqués seront perdus.", "Arrêter", "Continuer"))) return;
      finir(null);
    }
    function arreter() {
      window.removeEventListener("deviceorientation", capteur);
      document.removeEventListener("visibilitychange", veille);
      window.removeEventListener("pagehide", couper);
      window.removeEventListener("resize", dessiner);
      clearTimeout(minuteur);
      couper();
    }
    function couper() { if (flux) flux.getTracks().forEach((t) => t.stop()); flux = null; if (video) video.srcObject = null; }
    function veille() { if (document.hidden) couper(); else if (enCours && !flux) camera(); }
    const hauteurTexte = () => tel + " cm";
    const reglerH = (v) => { tel = Math.max(60, Math.min(220, Math.round(v))); U.REG.mesureH = tel; try { U.S.garderReg(); } catch (e) { /* sans mémoire */ } if (el.h) el.h.textContent = hauteurTexte(); dessiner(); };
    const ligneHauteur = () => h("div", { class: "lig" }, h("span", {}, "Hauteur du téléphone"), h("div", { class: "pas" }, h("button", { type: "button", "aria-label": "Baisser", onclick: () => reglerH(tel - 5) }, "−"), (el.h = h("b", {}, hauteurTexte())), h("button", { type: "button", "aria-label": "Monter", onclick: () => reglerH(tel + 5) }, "+")));

    function accueil() {
      F.corps.replaceChildren(
        h("div", { class: "mesure-doc" },
          h("p", {}, "Tenez le téléphone toujours à la même hauteur. Restez au même endroit, au milieu de la pièce. Tournez sur vous-même."),
          h("p", {}, "Visez chaque coin au sol, l’un après l’autre."),
          h("div", { class: "enc" }, ligneHauteur(), h("p", { class: "doux" }, "140 cm, c’est à peu près à hauteur de poitrine d’un adulte.")),
          h("p", { class: "doux" }, PRECISION),
          h("p", { class: "doux" }, "L’appli va demander la caméra et les capteurs.")),
        h("div", { class: "mesure-pied", style: "grid-template-columns:1fr" }, U.bt("Commencer", commencer, "p")));
      U.voix.dire("Restez au même endroit et visez chaque coin au sol.");
    }
    function echec(titre, texte) {
      enCours = false; arreter();
      el = {}; video = mini = null;
      clearTimeout(minuteur);
      F.corps.replaceChildren(
        h("div", { class: "mesure-doc" }, h("h2", { style: "margin-bottom:10px" }, titre), h("p", {}, texte), h("p", {}, "Vous pouvez mesurer au mètre et entrer les longueurs à la main.")),
        h("div", { class: "mesure-pied" }, U.bt("Réessayer", () => accueil()), U.bt("Fermer", () => finir(null), "p")));
      U.voix.dire(titre);
    }
    const refusCapteurs = () => echec("Capteurs refusés", "Sans les capteurs, l’appli ne sait pas où vous visez. Autorisez le mouvement et l’orientation, puis réessayez.");
    function commencer() {
      const D = window.DeviceOrientationEvent;
      if (!D) return echec("Pas de capteurs", "Cet appareil ne sait pas dire comment il est tourné.");
      refuse = false;
      if (D.requestPermission) { /* iPhone : à demander tout de suite après l’appui */
        try { D.requestPermission().then((r) => { refuse = r !== "granted"; }, () => { refuse = true; }); } catch (e) { refuse = true; }
      }
      ecran();
    }
    function ecran() {
      enCours = true; etape = "coins"; vec = null; vivant = 0;
      video = h("video", { playsinline: true, autoplay: true, muted: true }); video.muted = true; video.setAttribute("playsinline", "");
      mire = h("div", { class: "mesure-mire" }, h("i"), h("i"));
      lecture = h("div", { class: "mesure-dist", role: "status" }, "…");
      mini = h("canvas", { class: "mesure-mini", "aria-label": "Plan vu de dessus" });
      aide = h("div", { class: "mesure-aide" });
      zone = h("div", { class: "mesure-bas" });
      F.corps.replaceChildren(h("div", { class: "mesure-corps mesure-duo" }, h("div", { class: "mesure-scene" }, video, mire, lecture, mini, aide), zone));
      boutons();
      message("Autorisez la caméra.");
      window.addEventListener("deviceorientation", capteur);
      document.addEventListener("visibilitychange", veille);
      window.addEventListener("pagehide", couper);
      window.addEventListener("resize", dessiner);
      const guetter = (ms) => { minuteur = setTimeout(() => {
        if (vivant || F.ferme) return;
        if (refuse) refusCapteurs(); else echec("Pas de capteurs", "Les capteurs d’orientation ne répondent pas. Ce téléphone n’en a peut-être pas, ou ils sont bloqués.");
      }, ms); };
      guetter(6000);
      camera();
    }
    async function camera() {
      const md = navigator.mediaDevices;
      if (!md || !md.getUserMedia) return echec("Pas de caméra", "La caméra n’est pas disponible ici.");
      let s;
      try { s = await md.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }); }
      catch (e) {
        if (F.ferme || !enCours) return;
        const refus = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
        return echec(refus ? "Caméra refusée" : "Pas de caméra", refus ? "Autorisez la caméra dans les réglages du téléphone, puis réessayez." : "La caméra ne répond pas. Fermez les autres applis qui l’utilisent, puis réessayez.");
      }
      if (F.ferme || !enCours || flux) { s.getTracks().forEach((t) => t.stop()); return; }
      flux = s; video.srcObject = s;
      const p = video.play(); if (p) p.catch(() => {});
      etapeMessage();
    }
    function message(t, parler = true) { if (aide) aide.textContent = t; if (parler) U.voix.dire(t); }
    function etapeMessage() {
      if (etape === "bas") message("Visez le bas d’un mur, là où il touche le sol.");
      else if (etape === "haut") message("Visez maintenant le haut du même mur, contre le plafond.");
      else if (etape === "connue") message("Visez un point au sol dont vous connaissez la distance.");
      else if (!coins.length) message("Visez un coin au sol, puis touchez « Marquer ce coin ».");
      else if (coins.length < 3) message("Sans bouger les pieds, tournez et visez le coin suivant.");
      else message("Continuez, ou touchez « Terminer » quand tous les coins sont marqués.");
    }
    function boutons() {
      const action = (t, f) => (el.marquer = U.bt(t, f, "p mesure-large"));
      if (etape === "coins") {
        el.annuler = U.bt("Annuler le dernier", () => { coins.pop(); etapeMessage(); boutons(); dessiner(); });
        el.annuler.disabled = !coins.length;
        el.finir = U.bt("Terminer", terminer);
        el.finir.disabled = coins.length < 3;
        zone.replaceChildren(ligneHauteur(), action("Marquer ce coin", marquer),
          h("div", { class: "mesure-2" }, el.annuler, el.finir),
          h("div", { class: "mesure-2" }, U.bt("Hauteur du plafond", () => aller("bas")), U.bt("Régler avec une distance connue", () => aller("connue"))));
        if (plafond) zone.append(h("p", { class: "doux", style: "margin:8px 0 0" }, "Plafond : " + m(hauteurPlafond())));
      } else {
        zone.replaceChildren(ligneHauteur(), action(etape === "bas" ? "Marquer le bas du mur" : etape === "haut" ? "Marquer le haut du mur" : "Je vise ce point", etape === "connue" ? connue : marquerPlafond), U.bt("Retour aux coins", () => aller("coins"), "mesure-large"));
      }
    }
    function aller(e) { etape = e; boutons(); etapeMessage(); dessiner(); }

    function capteur(e) {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      const v = vecteurCamera(e.alpha, e.beta, e.gamma), t = performance.now();
      /* lissage sur le vecteur de visée : pas de saut entre 359° et 0° */
      const k = !vec || t - dernier > 400 ? 1 : 1 - Math.exp(-(t - dernier) / 120);
      const q = vec ? vec.map((x, i) => x + (v[i] - x) * k) : v, n = Math.hypot(q[0], q[1], q[2]);
      vec = n > 0.2 ? q.map((x) => x / n) : v;
      dernier = t; vivant++;
      if (!enCours || recap) return;
      if (t - (el.t || 0) > 60) { el.t = t; dessiner(); } else if (!el.attend) { el.attend = setTimeout(() => { el.attend = 0; dessiner(); }, 70); }
    }
    const visee = () => (vec ? angles(vec) : null);
    const distance = (a) => (a && a.sousHorizon > 0.05 && tel / Math.tan(a.sousHorizon) < 2000 ? tel / Math.tan(a.sousHorizon) : null);
    const points = () => coins.map((c) => pointAuSol(tel, c.cap, c.sousHorizon));
    const hauteurPlafond = () => (plafond ? Math.round(tel + (tel / Math.tan(plafond.bas)) * Math.tan(plafond.haut)) : null);
    function dessiner() {
      if (!enCours || !mini || recap) return;
      const a = visee(), d = distance(a), P = points(), vise = d && etape === "coins" ? pointAuSol(tel, a.cap, a.sousHorizon) : null;
      let grand = "…", petit = "En attente des capteurs";
      if (a && etape === "haut") { const H = tel - (tel / Math.tan(bas.sousHorizon)) * Math.tan(a.sousHorizon); grand = H > 0 ? m(H) : "…"; petit = "Hauteur du plafond"; }
      else if (a) { grand = d ? m(d) : "…"; petit = d ? "Distance du point visé" : "Visez plus bas, vers le sol"; }
      lecture.replaceChildren(grand, h("small", {}, petit));
      if (el.marquer) el.marquer.disabled = !a || (etape !== "haut" && !d);
      dessinerPlan(U, mini, P, { vise, moi: true, ferme: false, taille: 10 });
    }
    function marquer() {
      const a = visee();
      if (!distance(a)) return;
      const q = pointAuSol(tel, a.cap, a.sousHorizon), P = points();
      if (P.length && long(P[P.length - 1], q) < 15) return message("Ce coin est déjà marqué. Tournez vers le coin suivant.");
      coins.push(a);
      if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) { /* sans vibreur */ }
      boutons(); etapeMessage(); dessiner();
    }
    function marquerPlafond() {
      const a = visee();
      if (!a) return;
      if (etape === "bas") { if (!distance(a)) return; bas = a; return aller("haut"); }
      const ecart = Math.abs(Math.atan2(Math.sin(a.cap - bas.cap), Math.cos(a.cap - bas.cap)));
      const H = tel - (tel / Math.tan(bas.sousHorizon)) * Math.tan(a.sousHorizon);
      if (-a.sousHorizon > 80 * RAD || ecart > 25 * RAD) return message("Restez face au même mur et visez juste au-dessus du premier point.");
      if (!(H > 150 && H < 800)) return message("Ce résultat n’est pas possible. Visez bien le haut du mur.");
      plafond = { bas: bas.sousHorizon, haut: -a.sousHorizon };
      aller("coins");
      message("Plafond noté : " + m(H) + ".");
    }
    async function connue() {
      const a = visee();
      if (!distance(a)) return;
      const r = await U.demander("Distance connue", [{ k: "d", nom: "Distance au sol entre vos pieds et ce point, en mètres", type: "number", v: "" }], "Régler");
      if (!r || F.ferme) return;
      const H = U.num(r.d) * 100 * Math.tan(a.sousHorizon);
      if (!(H >= 60 && H <= 220)) return message("Cette distance ne va pas avec ce que vous visez. Recommencez.");
      reglerH(H); aller("coins");
      message("Réglé : téléphone à " + hauteurTexte() + ".");
    }
    function terminer() {
      if (coins.length < 3) return;
      const brut = origine(points()), H = hauteurPlafond();
      let droit = opts.redresser !== false;
      const cv = h("canvas", { class: "mesure-plan", "aria-label": "Plan de la pièce" }), infos = h("div");
      const contour = () => (droit ? redresser(brut) : brut);
      const revenir = () => { if (depilerRecap) depilerRecap(); depilerRecap = null; recap.remove(); recap = null; dessiner(); etapeMessage(); };
      const retourRecap = () => { if (U.app.dia) { U.app.dia(); depilerRecap = U.empiler(retourRecap); } else { depilerRecap = null; revenir(); } };
      const valider = U.bt("Valider", () => finir({ pts: contour(), hauteur: H }), "p");
      const montrer = () => {
        const P = contour(), faux = croise(P) || aire(P) < 2000;
        dessinerPlan(U, cv, P, { ferme: true, taille: 12 });
        valider.disabled = faux;
        infos.replaceChildren(
          faux ? h("p", { class: "enc", style: "color:var(--mal)" }, "Les murs se croisent ou la pièce est trop petite. Marquez les coins dans l’ordre, en tournant toujours du même côté.") : h("p", {}, h("b", {}, "Surface : " + U.fr(aire(P) / 10000, 2) + " m²")),
          h("p", {}, "Murs : " + P.map((q, i) => m(long(q, P[(i + 1) % P.length]))).join(" ; ")),
          h("p", {}, "Plafond : " + (H ? m(H) : "non mesuré")));
      };
      recap = h("div", { class: "mesure-f", style: "top:57px;z-index:2" },
        h("div", { class: "mesure-doc" }, cv,
          h("label", { class: "ch" }, h("span", {}, "Redresser les angles"), h("input", { type: "checkbox", checked: droit, onchange: (e) => { droit = e.target.checked; montrer(); } })),
          infos, h("p", { class: "doux" }, PRECISION)),
        h("div", { class: "mesure-pied" }, U.bt("Revenir", revenir), valider));
      recap.style.top = F.el.firstChild.offsetHeight + "px";
      F.el.append(recap);
      depilerRecap = U.empiler(retourRecap);
      montrer();
      U.voix.dire("Voici votre pièce. Vérifiez puis validez.");
    }
    accueil();
  });
}

/* ================= mesurer sur une photo ================= */
const REPERES = [
  ["a4", "Feuille A4", 21, 29.7, "21 sur 29,7 cm"],
  ["porte", "Porte", 83, 204, "83 sur 204 cm"],
  ["carte", "Carte bancaire", 8.56, 5.4, "8,56 sur 5,4 cm"],
  ["libre", "Autre objet", 0, 0, "Vous donnez ses tailles"],
];
const ORDRE = ["1 : en haut à gauche", "2 : en haut à droite", "3 : en bas à droite", "4 : en bas à gauche"];
const PLAN_REPERE = "La mesure n’est juste que sur la même surface que le repère : même mur, ou même sol.";

export function mesurePhoto(U, opts = {}) {
  return new Promise((fini) => {
    const h = U.h, cm = (v) => (v >= 100 ? U.fr(v / 100, 2) + " m" : U.fr(v, 1) + " cm");
    let image = null, repere = null, coins = null, A = null, gardees = [], cv = null, zone = null, etape = "photo", ferme = false;
    const vue = { k: 1, tx: 0, ty: 0, min: 1 };
    const F = fenetre(U, "Mesurer sur une photo", () => quitter());
    const finir = (v) => { ferme = true; window.removeEventListener("resize", cadrer); F.fermer(); fini(v); };
    async function quitter() {
      if (etape === "mesure" && !(await U.confirmer("Fermer la mesure ?", "Les mesures sur cette photo seront perdues.", "Fermer", "Continuer"))) return;
      finir(null);
    }
    window.addEventListener("resize", cadrer);

    function choisirPhoto(msg) {
      etape = "photo"; cv = null;
      F.corps.replaceChildren(h("div", { class: "mesure-doc" },
        msg ? h("p", { class: "enc", style: "color:var(--mal)" }, msg) : null,
        h("p", {}, "Posez un objet connu (une feuille A4 par exemple) à plat sur le mur ou le sol à mesurer."),
        h("p", {}, "Prenez la photo de façon à voir tout l’objet et ce que vous voulez mesurer."),
        h("p", { class: "doux" }, PLAN_REPERE),
        h("button", { class: "bt p mesure-large", type: "button", onclick: () => lire(true) }, "Prendre une photo"),
        h("button", { class: "bt mesure-large", type: "button", onclick: () => lire(false) }, "Choisir une image")));
      U.voix.dire("Prenez une photo avec un objet connu bien visible.");
    }
    async function lire(capture) { const f = await U.lireFichier("image/*", capture); if (f && !ferme) charger(f); }
    function charger(blob) {
      const im = new Image(), url = URL.createObjectURL(blob);
      im.onerror = () => { URL.revokeObjectURL(url); if (!ferme) choisirPhoto("Cette image n’est pas lisible."); };
      im.onload = () => {
        URL.revokeObjectURL(url);
        if (ferme) return;
        const k = Math.min(1, 2600 / Math.max(im.naturalWidth, im.naturalHeight));
        image = h("canvas"); image.width = Math.round(im.naturalWidth * k); image.height = Math.round(im.naturalHeight * k);
        image.getContext("2d").drawImage(im, 0, 0, image.width, image.height);
        coins = null; A = null; gardees = [];
        choisirRepere();
      };
      im.src = url;
    }
    function choisirRepere() {
      etape = "repere"; cv = null;
      F.corps.replaceChildren(h("div", { class: "mesure-doc" },
        h("h2", { style: "margin-bottom:10px" }, "Quel objet connu voit-on ?"),
        h("div", { class: "gr" }, REPERES.map(([id, nom, l, ht, detail]) => h("button", { type: "button", onclick: () => prendre(id, nom, l, ht) }, h("b", {}, nom), h("span", {}, detail)))),
        h("button", { class: "bt mesure-large", type: "button", onclick: () => choisirPhoto() }, "Changer de photo")));
      U.voix.dire("Quel objet connu voit-on sur la photo ?");
    }
    async function prendre(id, nom, l, ht) {
      if (id === "libre") {
        const r = await U.demander("Tailles de l’objet", [{ k: "l", nom: "Largeur, en centimètres", type: "number", v: "" }, { k: "h", nom: "Hauteur, en centimètres", type: "number", v: "" }], "Continuer");
        if (!r || ferme) return;
        l = U.num(r.l); ht = U.num(r.h);
        if (!(l > 0 && ht > 0 && l < 10000 && ht < 10000)) return U.dire("Entrez deux tailles en centimètres.");
      }
      repere = { id, nom, l, h: ht, tourne: null };
      placer();
    }
    function scene(bas) {
      cv = h("canvas", { class: "mesure-photo", "aria-label": "Photo" });
      zone = bas;
      const z = (t, nom, f) => h("button", { type: "button", "aria-label": nom, onclick: f }, t);
      F.corps.replaceChildren(h("div", { class: "mesure-corps mesure-duo" }, h("div", { class: "mesure-scene" }, cv,
        h("div", { class: "mesure-zoom" }, z("+", "Agrandir", () => zoomer(1.5)), z("−", "Réduire", () => zoomer(1 / 1.5)), z("Tout", "Voir toute la photo", cadrer))), zone));
      gestes(cv);
      /* la place de la photo change avec les textes du bas : on redessine */
      if (window.ResizeObserver) new ResizeObserver(() => dessiner()).observe(cv);
    }
    function placer() {
      etape = "coins";
      const msg = h("p", { style: "margin:0 0 6px;font-weight:600" }, "Glissez les 4 ronds sur les 4 coins de l’objet : " + repere.nom + ".");
      scene(h("div", { class: "mesure-bas" }, msg,
        h("ol", { class: "mesure-ordre" }, ORDRE.map((t) => h("li", {}, t))),
        h("p", { class: "doux", style: "margin:6px 0 0" }, "Sur le sol, le haut est le côté le plus loin. Écartez deux doigts pour agrandir."),
        h("div", { class: "mesure-2" }, U.bt("Changer d’objet", choisirRepere), U.bt("Continuer", calculer, "p"))));
      cadrer();
      if (!coins) {
        const x = image.width / 2, y = image.height / 2, d = Math.min(image.width, image.height) * 0.18;
        coins = [[x - d, y - d], [x + d, y - d], [x + d, y + d], [x - d, y + d]];
      }
      dessiner();
      U.voix.dire("Placez les quatre ronds sur les coins de l’objet, dans l’ordre.");
    }
    function dimensions() {
      let l = repere.l, ht = repere.h;
      if (repere.id !== "libre") {
        if (repere.tourne == null) { /* debout ou couché : d’après la forme placée */
          const lx = long(coins[0], coins[1]) + long(coins[3], coins[2]), ly = long(coins[0], coins[3]) + long(coins[1], coins[2]);
          repere.tourne = lx > ly !== l > ht;
        }
        if (repere.tourne) { l = repere.h; ht = repere.l; }
      }
      return [l, ht];
    }
    const transfo = () => { const [l, ht] = dimensions(); return homographie(coins, l, ht); };
    function calculer() {
      if (!convexe(coins)) return U.dire("Les coins se croisent. Suivez l’ordre 1, 2, 3, 4.", 4000);
      repere.tourne = null;
      if (!transfo()) return U.dire("Écartez les 4 coins.");
      etape = "mesure";
      if (!A) {
        const x = (coins[0][0] + coins[2][0]) / 2, y = (coins[0][1] + coins[2][1]) / 2, d = Math.min(image.width / 4, (cv.clientWidth * 0.25) / vue.k);
        A = [[x - d, Math.min(image.height, y + d)], [x + d, Math.min(image.height, y + d)]];
      }
      mesurer();
      U.voix.dire("Glissez les deux points sur ce que vous voulez mesurer.");
    }
    function longueur(seg) {
      const T = transfo(), a = T && T(seg[0][0], seg[0][1]), b = T && T(seg[1][0], seg[1][1]);
      return a && b ? long(a, b) : null;
    }
    function loin() {
      const c = [0, 1].map((k) => coins.reduce((s, q) => s + q[k], 0) / 4), T = transfo(), [l, ht] = dimensions(), o = T && T(c[0], c[1]);
      return !!o && A.some((q) => { const r = T(q[0], q[1]); return !r || long(o, r) > 4 * Math.hypot(l, ht); });
    }
    let val = null, note = null;
    function mesurer() {
      val = h("div", { class: "mesure-val", role: "status" }, "…");
      note = h("p", { class: "doux", style: "margin:4px 0 0;text-align:center" }, "Glissez les points A et B.");
      const liste = h("div");
      const lister = () => liste.replaceChildren(...gardees.map((s, i) => h("div", { class: "lig", style: "border-bottom:1px solid var(--bord)" }, h("span", {}, "Mesure " + (i + 1) + " : " + cm(longueur(s) || 0)), h("button", { class: "bt", type: "button", onclick: () => { gardees.splice(i, 1); lister(); dessiner(); } }, "Enlever"))));
      const sensB = repere.id === "libre" ? null : U.bt("", () => { repere.tourne = !repere.tourne; nomSens(); dessiner(); }, "mesure-large");
      const nomSens = () => { if (sensB) { const [l, ht] = dimensions(); sensB.textContent = "Objet " + (ht >= l ? "debout" : "couché") + " (changer)"; } };
      scene(h("div", { class: "mesure-bas" }, val, note,
        h("div", { class: "mesure-2" },
          U.bt("Garder et mesurer encore", () => {
            if (longueur(A) == null) return U.dire("Mesure impossible ici.");
            gardees.push([A[0].slice(), A[1].slice()]);
            const d = 40 / vue.k;
            A = A.map((q) => [q[0], Math.min(image.height, q[1] + d)]);
            lister(); dessiner();
          }),
          U.bt("Utiliser cette mesure", () => { const L = longueur(A); if (L == null || !(L > 0)) return U.dire("Mesure impossible ici."); finir({ longueur: Math.round(L * 10) / 10 }); }, "p")),
        liste, sensB,
        h("div", { class: "mesure-2" }, U.bt("Replacer les coins", placer), U.bt("Changer de photo", () => choisirPhoto())),
        h("p", { class: "doux", style: "margin:8px 0 0" }, PLAN_REPERE)));
      nomSens(); lister(); dessiner(); cadrer();
    }

    /* ---- affichage et gestes ---- */
    function cadrer() {
      if (!cv || !image || !cv.clientWidth) return;
      const w = cv.clientWidth, ht = cv.clientHeight;
      vue.k = Math.min(w / image.width, ht / image.height);
      vue.min = vue.k * 0.6;
      vue.tx = (w - image.width * vue.k) / 2; vue.ty = (ht - image.height * vue.k) / 2;
      dessiner();
    }
    function zoomer(f, x = cv.clientWidth / 2, y = cv.clientHeight / 2) {
      const k = Math.max(vue.min, Math.min(Math.max(12, vue.min * 30), vue.k * f)), r = k / vue.k;
      vue.tx = x - (x - vue.tx) * r; vue.ty = y - (y - vue.ty) * r; vue.k = k;
      dessiner();
    }
    const E = (q) => [q[0] * vue.k + vue.tx, q[1] * vue.k + vue.ty];
    const poignees = () => (etape === "coins" ? coins : A);
    let pris = -1;
    function dessiner() {
      if (!cv || !image) return;
      const { g, w } = preparer(cv);
      g.drawImage(image, vue.tx, vue.ty, image.width * vue.k, image.height * vue.k);
      if (!coins) return;
      const accent = couleur(cv, "--accent"), accentT = couleur(cv, "--accent-t");
      const chemin = (P, ferme) => { g.beginPath(); P.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...E(q))); if (ferme) g.closePath(); };
      const double = (c, ep) => { g.strokeStyle = "#000a"; g.lineWidth = ep + 2; g.stroke(); g.strokeStyle = c; g.lineWidth = ep; g.stroke(); };
      const rond = (q, t) => {
        const [x, y] = E(q);
        g.beginPath(); g.arc(x, y, 15, 0, 7); double("#fff", 2);
        g.beginPath(); g.arc(x, y, 2, 0, 7); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = "#000"; g.lineWidth = 1; g.stroke();
        etiquette(g, t, x + 20, y - 18, accent, accentT, 14);
      };
      chemin(coins, true);
      if (etape === "coins") { double(accent, 2); coins.forEach((q, i) => rond(q, String(i + 1))); }
      else {
        g.setLineDash([6, 5]); g.strokeStyle = accent; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        const trait = (s, t, c) => { chemin(s); double(c, 3); const a = E(s[0]), b = E(s[1]); etiquette(g, t, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 16, "#000c", "#fff", 14); };
        gardees.forEach((s, i) => trait(s, i + 1 + " : " + cm(longueur(s) || 0), "#fff"));
        const L = longueur(A);
        trait(A, L == null ? "?" : cm(L), accent);
        rond(A[0], "A"); rond(A[1], "B");
        val.textContent = L == null ? "Impossible ici" : cm(L);
        note.textContent = loin() ? "Loin de l’objet connu : la mesure est moins sûre." : "Glissez les points A et B.";
      }
      if (pris >= 0) loupe(g, w, poignees()[pris]);
    }
    function loupe(g, w, q) {
      const [x, y] = E(q), r = 58, z = vue.k * 3;
      let cx = Math.max(r + 4, Math.min(w - r - 4, x)), cy = y - 110;
      if (cy < r + 4) { cy = Math.max(r + 4, y); cx = x > w / 2 ? x - 120 : x + 120; }
      g.save();
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
      g.fillStyle = "#10151b"; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      g.drawImage(image, cx - q[0] * z, cy - q[1] * z, image.width * z, image.height * z);
      g.restore();
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(cx - 16, cy); g.lineTo(cx - 3, cy); g.moveTo(cx + 3, cy); g.lineTo(cx + 16, cy); g.moveTo(cx, cy - 16); g.lineTo(cx, cy - 3); g.moveTo(cx, cy + 3); g.lineTo(cx, cy + 16);
      g.strokeStyle = "#000"; g.lineWidth = 3; g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 1; g.stroke();
    }
    function gestes(c) {
      const D = new Map();
      let decal = null;
      const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        try { c.setPointerCapture(e.pointerId); } catch (x) { /* doigt déjà levé */ }
        const q = pos(e);
        D.set(e.pointerId, q);
        pris = -1;
        if (D.size === 1) {
          let d = 36;
          poignees().forEach((p, i) => { const s = E(p), l = long(s, q); if (l < d) { d = l; pris = i; decal = [s[0] - q[0], s[1] - q[1]]; } });
        }
        dessiner();
      });
      c.addEventListener("pointermove", (e) => {
        if (!D.has(e.pointerId)) return;
        const avant = [...D.values()].slice(0, 2).map((q) => q.slice()), q = pos(e), old = D.get(e.pointerId);
        D.set(e.pointerId, q);
        if (D.size >= 2) {
          const apres = [...D.values()].slice(0, 2), mi = (P) => [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
          const a = mi(avant), b = mi(apres);
          vue.tx += b[0] - a[0]; vue.ty += b[1] - a[1];
          const d = long(avant[0], avant[1]);
          if (d > 10) zoomer(long(apres[0], apres[1]) / d, b[0], b[1]);
        } else if (pris >= 0) {
          const p = poignees()[pris]; /* le rond garde son décalage : le doigt ne le cache pas */
          p[0] = Math.max(0, Math.min(image.width, (q[0] + decal[0] - vue.tx) / vue.k));
          p[1] = Math.max(0, Math.min(image.height, (q[1] + decal[1] - vue.ty) / vue.k));
        } else { vue.tx += q[0] - old[0]; vue.ty += q[1] - old[1]; }
        dessiner();
      });
      const lever = (e) => { D.delete(e.pointerId); pris = -1; dessiner(); };
      c.addEventListener("pointerup", lever);
      c.addEventListener("pointercancel", lever);
      c.addEventListener("wheel", (e) => { e.preventDefault(); const q = pos(e); zoomer(e.deltaY < 0 ? 1.2 : 1 / 1.2, q[0], q[1]); }, { passive: false });
    }
    if (opts.fichier) { choisirPhoto(); charger(opts.fichier); } else choisirPhoto();
  });
}
