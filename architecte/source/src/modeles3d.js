/* Objets en relief ajoutés par l’utilisateur (.glb, .gltf, .obj, .stl).
   Groupes en mètres, origine au centre du sol, avant vers +z. Fiches en cm.
   Le fichier d’origine reste dans la mémoire de l’appareil ; il est relu à l’ouverture. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as S from "./stock.js";

const CLE = "archi_modeles", TRI_MAX = 150000, POIDS_MAX = 60 * 1024 * 1024, TEX_MAX = 1024;
const EXT = ["glb", "gltf", "obj", "stl"];
const prets = new Map(), enCours = new Map(), dessus = new Map(), vignettes = new Map();

/* Erreur dont le message peut être montré tel quel. */
const erreur = (m) => Object.assign(new Error(m), { claire: true });
const ILLISIBLE = "Ce fichier est abîmé ou illisible. Essaie un autre fichier.";
const TROP = (n) => erreur(`Cet objet est trop détaillé pour le téléphone (${Math.round(n / 1000)} 000 triangles, au plus ${TRI_MAX / 1000} 000). Choisis une version plus légère.`);
const PLEIN = "La mémoire de l’appareil est pleine. Supprime des objets ajoutés, puis recommence.";

/* ---------- fiches ---------- */
export function listeModeles() {
  try { const L = JSON.parse(localStorage.getItem(CLE)); return Array.isArray(L) ? L.filter((f) => f && f.id) : []; } catch (e) { return []; }
}
const garderListe = (L) => localStorage.setItem(CLE, JSON.stringify(L));
const fiche = (id) => listeModeles().find((f) => f.id === id);
export const estPerso = (type) => typeof type === "string" && type.indexOf("perso:") === 0;

function nettoyerNom(nom) {
  let n = String(nom || "").split(/[\\/]/).pop().replace(/\.(glb|gltf|obj|stl)$/i, "");
  try { n = decodeURIComponent(n); } catch (e) { /* nom tel quel */ }
  n = n.replace(/[_\-+.]+/g, " ").replace(/[<>"]/g, "").replace(/'/g, "’").replace(/\s+/g, " ").trim().slice(0, 40).trim();
  return n ? n[0].toUpperCase() + n.slice(1) : "Objet";
}

/* ---------- lecture du fichier ---------- */
const lireOctets = (b) => (b.arrayBuffer ? b.arrayBuffer() : new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(r.error); r.readAsArrayBuffer(b); }));
const texte = (buf) => new TextDecoder("utf-8").decode(buf);

/* Un .gltf ou .glb doit tout contenir : aucun fichier à côté, aucune compression spéciale. */
function controlerGltf(buf) {
  let j;
  try {
    const v = new DataView(buf);
    if (buf.byteLength > 20 && v.getUint32(0, true) === 0x46546c67) j = JSON.parse(texte(new Uint8Array(buf, 20, v.getUint32(12, true))));
    else j = JSON.parse(texte(buf));
  } catch (e) { throw erreur(ILLISIBLE); }
  if (!j || !j.asset || parseFloat(j.asset.version) < 2) throw erreur("Ce fichier est trop ancien ou abîmé. Cherche une version .glb plus récente.");
  const dehors = [].concat(j.buffers || [], j.images || []).some((x) => x.uri && x.uri.indexOf("data:") !== 0);
  if (dehors) throw erreur("Ce fichier a besoin d’autres fichiers à côté de lui. Choisis plutôt la version .glb, qui contient tout.");
  if ((j.extensionsRequired || []).some((e) => /draco|meshopt|basisu/i.test(e))) throw erreur("Ce fichier est compressé et ne peut pas être lu. Choisis une version non compressée.");
}

const NEUTRES = ["#c9bfb0", "#8f877b", "#e2ddd3", "#a89a86", "#6f6a63"];
const neutre = (couleurs, i = 0) => new THREE.MeshStandardMaterial({ color: couleurs ? "#ffffff" : NEUTRES[i % NEUTRES.length], vertexColors: couleurs, roughness: 0.65, metalness: 0.05, side: THREE.DoubleSide });

/* Renvoie { objet, note } : note est le début du fichier .obj (il annonce parfois le sens). */
async function charger(buf, ext) {
  if (ext === "glb" || ext === "gltf") {
    controlerGltf(buf);
    const gestion = new THREE.LoadingManager();
    gestion.setURLModifier((u) => (/^(data|blob):/.test(u) ? u : "data:,")); /* jamais d’accès au réseau */
    const g = await new GLTFLoader(gestion).parseAsync(buf, "");
    return { objet: g.scene || (g.scenes && g.scenes[0]), note: "" };
  }
  if (ext === "stl") {
    if (buf.byteLength > 84) { const n = new DataView(buf).getUint32(80, true); if (84 + n * 50 === buf.byteLength && n > TRI_MAX) throw TROP(n); }
    const geo = new STLLoader().parse(buf), couleurs = !!geo.getAttribute("color");
    geo.deleteAttribute("normal"); /* souvent fausses ou vides : recalculées plus loin */
    return { objet: new THREE.Mesh(geo, neutre(couleurs)), note: "" };
  }
  const t = texte(buf), objet = new OBJLoader().parse(t), noms = new Map();
  objet.traverse((o) => {
    if (!o.isMesh) return;
    const couleurs = !!o.geometry.getAttribute("color");
    const changer = (m) => { const k = (m && m.name) || ""; if (!noms.has(k)) noms.set(k, neutre(couleurs, noms.size)); return noms.get(k); };
    o.material = Array.isArray(o.material) ? o.material.map(changer) : changer(o.material);
  });
  return { objet, note: t.slice(0, 600) };
}

/* ---------- mise à plat : une liste de morceaux simples, regroupés par matière ---------- */
function copieAttribut(a, choix) {
  const n = choix ? choix.length : a.count, k = a.itemSize, T = new Float32Array(n * k);
  for (let i = 0; i < n; i++) { const s = choix ? choix[i] : i; for (let c = 0; c < k; c++) T[i * k + c] = a.getComponent(s, c); }
  return new THREE.BufferAttribute(T, k);
}
/* Triangles [debut, fin[ d’un maillage, placés dans le repère de l’objet. */
function morceau(mesh, matrice, debut, fin) {
  const src = mesh.geometry, idx = src.index, choix = [], rang = new Map(), ind = new Uint32Array(fin - debut);
  for (let i = debut; i < fin; i++) { const s = idx ? idx.getX(i) : i; let r = rang.get(s); if (r === undefined) { r = choix.length; rang.set(s, r); choix.push(s); } ind[i - debut] = r; }
  const g = new THREE.BufferGeometry();
  ["position", "normal", "uv", "uv1", "color"].forEach((nom) => { const a = src.getAttribute(nom); if (a) g.setAttribute(nom, copieAttribut(a, choix)); });
  if (mesh.isSkinnedMesh) { /* pose de repos figée */
    const v = new THREE.Vector3(), P = g.getAttribute("position");
    choix.forEach((s, i) => { mesh.getVertexPosition(s, v); P.setXYZ(i, v.x, v.y, v.z); });
    g.deleteAttribute("normal");
  }
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.applyMatrix4(matrice);
  if (matrice.determinant() < 0) for (let i = 0; i + 2 < ind.length; i += 3) { const t = ind[i + 1]; ind[i + 1] = ind[i + 2]; ind[i + 2] = t; }
  if (!g.getAttribute("normal")) { const plat = g.toNonIndexed(); plat.computeVertexNormals(); plat.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: plat.getAttribute("position").count }, (_, i) => i), 1)); g.dispose(); return plat; }
  return g;
}
const triangles = (geo) => Math.floor((geo.index ? geo.index.count : geo.getAttribute("position") ? geo.getAttribute("position").count : 0) / 3);

function aplatir(objet) {
  objet.updateMatrixWorld(true);
  const maillages = []; let total = 0;
  objet.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.getAttribute("position")) { total += triangles(o.geometry) * (o.isInstancedMesh ? o.count : 1); maillages.push(o); } });
  if (total > TRI_MAX) throw TROP(total);
  if (!total) throw erreur("Ce fichier ne contient aucun objet en volume.");
  const sacs = new Map(), numeros = new Map();
  const ranger = (mat, g) => {
    if (!numeros.has(mat)) numeros.set(mat, numeros.size);
    const cle = numeros.get(mat) + ":" + Object.keys(g.attributes).sort().map((k) => k + g.attributes[k].itemSize).join();
    if (!sacs.has(cle)) sacs.set(cle, { mat, L: [] });
    sacs.get(cle).L.push(g);
  };
  maillages.forEach((o) => {
    const n = triangles(o.geometry) * 3, mats = [].concat(o.material), matrices = [];
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); matrices.push(m.premultiply(o.matrixWorld)); }
    else matrices.push(o.matrixWorld);
    const parts = Array.isArray(o.material) && o.geometry.groups.length ? o.geometry.groups : [{ start: 0, count: n, materialIndex: 0 }];
    matrices.forEach((m) => parts.forEach((q) => { const fin = Math.min(n, q.start + q.count); if (fin - q.start >= 3) ranger(mats[q.materialIndex] || mats[0], morceau(o, m, q.start, fin)); }));
  });
  const res = [];
  sacs.forEach(({ mat, L }) => { const g = L.length > 1 ? mergeGeometries(L) : L[0]; if (g) res.push(new THREE.Mesh(g, mat)); else L.forEach((k) => res.push(new THREE.Mesh(k, mat))); });
  return res;
}

/* Images des matières ramenées à 1024 points au plus. */
function alleger(mailles) {
  const vues = new Map();
  mailles.forEach((o) => Object.values(o.material).forEach((t) => {
    if (!t || !t.isTexture) return;
    const im = t.source.data;
    if (!im || !(Math.max(im.width, im.height) > TEX_MAX)) { if (vues.has(t.source)) t.needsUpdate = true; return; }
    const k = TEX_MAX / Math.max(im.width, im.height), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    if (im.close) im.close();
    t.image = c; t.needsUpdate = true; vues.set(t.source, 1);
  }));
}

/* ---------- sens et taille ---------- */
/* Un objet posé touche le sol par des appuis écartés et peu remplis (pieds).
   Note proche de 1 : le bas, le long de cet axe, ressemble à un appui. */
function appui(mailles, b, a) {
  const [u, v] = [0, 1, 2].filter((k) => k !== a), min = b.min.getComponent(a), h = b.max.getComponent(a) - min;
  const lu = b.max.getComponent(u) - b.min.getComponent(u), lv = b.max.getComponent(v) - b.min.getComponent(v);
  if (!(h > 0 && lu > 0 && lv > 0)) return 0;
  const seuil = min + h * 0.015, c = [Infinity, -Infinity, Infinity, -Infinity], P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let plein = 0;
  mailles.forEach((o) => {
    const pos = o.geometry.getAttribute("position"), idx = o.geometry.index;
    for (let i = 0; i + 2 < idx.count; i += 3) {
      let bas = 0;
      for (let j = 0; j < 3; j++) { const p = P[j].fromBufferAttribute(pos, idx.getX(i + j)); if (p.getComponent(a) <= seuil) { bas++; const x = p.getComponent(u), y = p.getComponent(v); c[0] = Math.min(c[0], x); c[1] = Math.max(c[1], x); c[2] = Math.min(c[2], y); c[3] = Math.max(c[3], y); } }
      if (bas === 3) plein += Math.abs((P[1].getComponent(u) - P[0].getComponent(u)) * (P[2].getComponent(v) - P[0].getComponent(v)) - (P[2].getComponent(u) - P[0].getComponent(u)) * (P[1].getComponent(v) - P[0].getComponent(v))) / 2;
    }
  });
  if (c[0] > c[1]) return 0;
  const couvre = ((c[1] - c[0]) / lu) * ((c[3] - c[2]) / lv);
  return couvre * (1 - 0.8 * Math.min(1, plein / (lu * lv)));
}
/* Surface des faces tournées vers y et vers z (les plateaux et assises sont à plat). */
function surfaces(mailles) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), s = [0, 0];
  mailles.forEach((o) => {
    const pos = o.geometry.getAttribute("position"), idx = o.geometry.index;
    for (let i = 0; i + 2 < idx.count; i += 3) {
      a.fromBufferAttribute(pos, idx.getX(i)); b.fromBufferAttribute(pos, idx.getX(i + 1)).sub(a); c.fromBufferAttribute(pos, idx.getX(i + 2)).sub(a); b.cross(c);
      s[0] += Math.abs(b.y); s[1] += Math.abs(b.z);
    }
  });
  return s;
}
/* « y » : déjà debout. « z » : le fichier a le haut vers z.
   On ne change le sens habituel que si l’autre bas ressemble nettement à un appui. */
function devinerAxe(mailles, ext, note) {
  if (ext === "glb" || ext === "gltf") return "y"; /* imposé par le format */
  if (/z[ _-]?up|up[ _-]?axis\s*[:=]?\s*z/i.test(note)) return "z";
  const b = boiteDe(mailles), y = appui(mailles, b, 1), z = appui(mailles, b, 2), [sy, sz] = surfaces(mailles);
  const pourZ = z - y + (sy + sz > 0 ? (0.5 * (sz - sy)) / (sy + sz) : 0);
  if (ext === "stl") return y > 0.6 && pourZ < -0.25 ? "y" : "z"; /* les .stl ont d’habitude le haut vers z */
  return z > 0.6 && pourZ > 0.25 ? "z" : "y";
}
function boiteDe(mailles) {
  const b = new THREE.Box3();
  mailles.forEach((o) => { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); });
  return b;
}
/* Nombre de cm pour une unité du fichier, d’après la plus grande dimension. */
function echelleDe(M, ext) {
  let k;
  if (M < 0.05) k = 50 / M; /* unité inconnue : on propose 50 cm */
  else if (M <= 6) k = 100; /* mètres */
  else if (M <= 20) k = ext === "glb" || ext === "gltf" ? 100 : 1;
  else if (M <= 600) k = 1; /* centimètres */
  else k = 0.1; /* millimètres */
  if (M * k > 600) k = 600 / M;
  if (M * k < 5) k = 50 / M;
  return k;
}

/* ---------- préparation ---------- */
/* Lit un fichier et fabrique le modèle : debout, centré, posé, à sa taille (mètres). */
async function preparer(blob, ext, axeVoulu) {
  try {
    const buf = await lireOctets(blob), { objet, note } = await charger(buf, ext);
    if (!objet) throw erreur("Ce fichier ne contient aucun objet en volume.");
    const mailles = aplatir(objet), axe = axeVoulu === "y" || axeVoulu === "z" ? axeVoulu : devinerAxe(mailles, ext, note);
    if (axe === "z") mailles.forEach((o) => o.geometry.rotateX(-Math.PI / 2));
    const b = boiteDe(mailles), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), M = Math.max(t.x, t.y, t.z);
    if (!(M > 0 && isFinite(M))) throw erreur(ILLISIBLE);
    const echelle = echelleDe(M, ext), k = echelle / 100, dedans = new THREE.Group();
    mailles.forEach((o) => {
      o.geometry.translate(-c.x, -b.min.y, -c.z); o.geometry.scale(k, k, k);
      o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
      o.castShadow = o.receiveShadow = true; dedans.add(o);
    });
    alleger(mailles);
    return { dedans, taille: [t.x * k, t.y * k, t.z * k], axe, echelle };
  } catch (e) {
    if (e && e.claire) throw e;
    throw erreur(ILLISIBLE);
  }
}

const cm = (m) => Math.max(0.1, Math.round(m * 1000) / 10);

/* Ajoute un modèle. options.axe ('y' ou 'z') force le sens si la devinette est mauvaise. */
export async function importerModele(fichier, options = {}) {
  if (!fichier) throw erreur("Aucun fichier choisi.");
  const ext = (String(fichier.name || "").match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toLowerCase();
  if (!EXT.includes(ext)) throw erreur("Ce genre de fichier ne convient pas. Choisis un fichier .glb, .gltf, .obj ou .stl.");
  if (!fichier.size) throw erreur("Ce fichier est vide.");
  if (fichier.size > POIDS_MAX) throw erreur("Ce fichier est trop lourd pour le téléphone (plus de 60 Mo). Choisis une version plus légère.");
  const M = await preparer(fichier, ext, options.axe);
  const id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const f = { id, nom: nettoyerNom(fichier.name), l: cm(M.taille[0]), p: cm(M.taille[2]), h: cm(M.taille[1]), ext, axe: M.axe, echelle: M.echelle };
  await enregistrer(f, fichier);
  prets.set(id, M);
  return { id, nom: f.nom, l: f.l, p: f.p, h: f.h, poids: fichier.size, axe: f.axe };
}

async function enregistrer(f, blob) {
  try {
    await S.garderImage("modele-" + f.id, new Blob([await lireOctets(blob)]));
    garderListe(listeModeles().filter((x) => x.id !== f.id).concat(f));
  } catch (e) {
    try { await S.garderImage("modele-" + f.id, null); } catch (x) { /* rien à faire */ }
    throw erreur(PLEIN);
  }
}

/* Relit depuis la mémoire les modèles pas encore prêts. Ne plante jamais. */
export async function chargerModeles(ids) {
  for (let id of ids || []) {
    if (estPerso(id)) id = id.slice(6);
    if (prets.has(id)) continue;
    if (!enCours.has(id)) enCours.set(id, (async () => {
      try {
        const f = fiche(id), blob = f && (await S.lireImage("modele-" + id));
        if (blob) { const M = await preparer(blob, f.ext, f.axe); if (fiche(id)) prets.set(id, M); }
      } catch (e) { /* fichier manquant ou abîmé : l’objet restera une boîte */ }
      enCours.delete(id);
    })());
    await enCours.get(id);
  }
}

export function groupeModele(id, l, p, h) {
  const M = prets.get(id);
  if (!M) return null;
  const f = fiche(id) || {}, g = new THREE.Group(), d = M.dedans.clone(true);
  const voulu = [+l || f.l, +h || f.h, +p || f.p].map((v, i) => (v ? v / 100 : M.taille[i]));
  d.scale.set(...voulu.map((v, i) => (M.taille[i] > 1e-5 ? v / M.taille[i] : 1)));
  g.name = "perso:" + id; g.add(d);
  return g;
}

/* ---------- petites images ---------- */
let moteur = null, repos = 0;
function liberer() {
  if (!moteur) return;
  clearTimeout(repos);
  moteur.env.dispose(); moteur.r.dispose(); moteur.r.forceContextLoss(); moteur = null;
}
function peintre() {
  clearTimeout(repos); repos = setTimeout(liberer, 1500);
  if (moteur && !moteur.r.getContext().isContextLost()) return moteur;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  r.setPixelRatio(1); r.setSize(256, 256, false); r.setClearColor(0x000000, 0);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const gen = new THREE.PMREMGenerator(r), piece = new RoomEnvironment(), env = gen.fromScene(piece, 0.04);
  gen.dispose(); piece.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return (moteur = { r, env });
}
/* Rend le modèle dans un canvas neuf ; cadrer(boîte) donne l’appareil de prise de vue. */
function rendre(id, L, H, cadrer) {
  const M = prets.get(id);
  if (!M) return null;
  try {
    const m = peintre(), scene = new THREE.Scene(), o = M.dedans.clone(true), so = new THREE.DirectionalLight("#fff4e2", 1.4);
    so.position.set(1, 3, 2);
    scene.environment = m.env.texture; scene.environmentIntensity = 0.45;
    scene.add(o, so, new THREE.HemisphereLight("#ffffff", "#8f877a", 0.45));
    m.r.setSize(L, H, false);
    m.r.render(scene, cadrer(new THREE.Box3().setFromObject(o)));
    const c = document.createElement("canvas"); c.width = L; c.height = H; c.getContext("2d").drawImage(m.r.domElement, 0, 0);
    /* rendre la mémoire de la carte graphique : elle se remplit à nouveau toute seule au besoin */
    o.traverse((x) => { if (!x.isMesh) return; x.geometry.dispose(); Object.values(x.material).forEach((t) => t && t.isTexture && t.dispose()); x.material.dispose(); });
    return c;
  } catch (e) { liberer(); return null; }
}

/* Vue de dessus qui remplit exactement l’emprise l × p (grand côté 256, avant en bas). */
export function dessusModele(id) {
  if (dessus.has(id)) return dessus.get(id);
  const M = prets.get(id);
  if (!M) return null;
  const l = Math.max(M.taille[0], 0.001), p = Math.max(M.taille[2], 0.001), k = 256 / Math.max(l, p);
  const c = rendre(id, Math.max(4, Math.round(l * k)), Math.max(4, Math.round(p * k)), (b) => {
    const cam = new THREE.OrthographicCamera(-l / 2, l / 2, p / 2, -p / 2, 0.01, b.max.y + 20);
    cam.position.set(0, b.max.y + 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    return cam;
  });
  if (c) dessus.set(id, c);
  return c;
}

export function vignetteModele(id) {
  if (vignettes.has(id)) return vignettes.get(id);
  const c = rendre(id, 200, 200, (b) => {
    const s = b.getBoundingSphere(new THREE.Sphere()), cam = new THREE.PerspectiveCamera(28, 1, s.radius / 50, s.radius * 20);
    const d = (s.radius / Math.sin((14 * Math.PI) / 180)) * 1.02;
    cam.position.set(0.55, 0.45, 0.7).normalize().multiplyScalar(d).add(s.center); cam.lookAt(s.center);
    return cam;
  });
  if (!c) return "";
  const u = c.toDataURL("image/png");
  vignettes.set(id, u);
  return u;
}

/* ---------- gestion ---------- */
export function renommerModele(id, nom) {
  const L = listeModeles(), f = L.find((x) => x.id === id), n = String(nom || "").replace(/[<>"]/g, "").trim().slice(0, 40);
  if (!f || !n) return;
  f.nom = n; garderListe(L);
}

/* Si l’objet arrive couché : change le sens et renvoie la fiche avec ses nouvelles mesures. */
export async function redresserModele(id) {
  const f = fiche(id), blob = f && (await blobModele(id));
  if (!blob) throw erreur("Le fichier de cet objet n’est plus dans l’appareil.");
  const M = await preparer(blob, f.ext, f.axe === "z" ? "y" : "z");
  Object.assign(f, { l: cm(M.taille[0]), p: cm(M.taille[2]), h: cm(M.taille[1]), axe: M.axe, echelle: M.echelle });
  garderListe(listeModeles().map((x) => (x.id === id ? f : x)));
  prets.set(id, M); dessus.delete(id); vignettes.delete(id);
  return f;
}

export async function supprimerModele(id) {
  garderListe(listeModeles().filter((f) => f.id !== id));
  const M = prets.get(id);
  if (M) M.dedans.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); Object.values(o.material).forEach((t) => t && t.isTexture && t.dispose()); o.material.dispose(); });
  prets.delete(id); dessus.delete(id); vignettes.delete(id);
  try { await S.garderImage("modele-" + id, null); } catch (e) { /* mémoire indisponible */ }
}

export async function blobModele(id) {
  return (await S.lireImage("modele-" + id)) || null;
}

/* Remet un modèle reçu avec un projet. Un modèle déjà présent n’est pas remplacé. */
export async function restaurerModele(recu, blob) {
  const id = String((recu && recu.id) || ""), ext = String((recu && recu.ext) || "").toLowerCase();
  if (!/^[\w-]{1,40}$/.test(id) || !EXT.includes(ext) || !blob || !blob.size || blob.size > POIDS_MAX) throw erreur("Un objet joint au projet est abîmé.");
  const deja = fiche(id);
  if (deja && (await blobModele(id))) return deja;
  const M = await preparer(blob, ext, recu.axe);
  const taille = (v, m) => (+v > 0 && +v < 10000 ? +v : cm(m));
  const f = { id, nom: String(recu.nom || "").replace(/[<>"]/g, "").trim().slice(0, 40) || "Objet", l: taille(recu.l, M.taille[0]), p: taille(recu.p, M.taille[2]), h: taille(recu.h, M.taille[1]), ext, axe: M.axe, echelle: M.echelle };
  await enregistrer(f, blob);
  prets.set(id, M); dessus.delete(id); vignettes.delete(id);
  return f;
}
