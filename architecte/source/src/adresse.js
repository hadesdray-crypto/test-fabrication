/* La maison à partir de son adresse : bases ouvertes de l’État (même système que « Mon bâtiment »). */
import { aireSignee, dansPoly, decaler, dist, nouveauNiveau, r1, uid, boite, projSeg } from "./modele.js";
const MEM = new Map(), CACHE = "archi_cache_geo", TTL = 3 * 86400000;
const lireC = () => { try { return JSON.parse(localStorage.getItem(CACHE)) || {}; } catch (e) { return {}; } };
async function un(url, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) { const e = new Error("HTTP " + r.status); e.status = r.status; throw e; } return await r.json(); } finally { clearTimeout(t); } }
export async function lire(url) {
  const m = MEM.get(url); if (m && Date.now() - m.t < TTL) return m.j; const d = lireC()[url]; if (d && Date.now() - d.t < TTL) { MEM.set(url, d); return d.j; }
  try {
    let j; try { j = await un(url, 10000); } catch (e) { if (e.status && e.status < 500 && e.status !== 429) throw e; await new Promise((r) => setTimeout(r, 700)); j = await un(url, 14000); }
    const o = { t: Date.now(), j }; MEM.set(url, o);
    try { const c = lireC(); c[url] = o; const K = Object.keys(c).sort((a, b) => c[b].t - c[a].t); K.slice(40).forEach((k) => delete c[k]); let s = JSON.stringify(c); if (s.length < 2500000) localStorage.setItem(CACHE, s); } catch (e) { /* plein */ }
    return j;
  } catch (e) { if (d) return d.j; throw e; }
}
/* Plusieurs serveurs pour la même question : une seule tentative chacun, sans insister (les serveurs partagés bloquent ceux qui relancent tout de suite). */
export async function lireCascade(urls, ms = 12000) { for (const u of urls) { const m = MEM.get(u); if (m && Date.now() - m.t < TTL) return m.j; } let err = null; for (const u of urls) { try { const j = await un(u, ms); MEM.set(u, { t: Date.now(), j }); return j; } catch (e) { err = e; } } throw err || new Error("aucun serveur"); }
const G = "https://data.geopf.fr/", wfs = (t, pt, r, n) => `${G}wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=${t}&COUNT=${n}&OUTPUTFORMAT=application/json&CQL_FILTER=${encodeURIComponent(`DWITHIN(geometrie,POINT(${pt[1]} ${pt[0]}),${r},meters)`)}`;
export async function chercherAdresse(q) {
  const j = await lire(`${G}geocodage/search?q=${encodeURIComponent(q)}&limit=6`);
  return (j.features || []).map((f) => ({ pt: f.geometry.coordinates, nom: f.properties.label, id: f.properties.type === "housenumber" ? f.properties.id : "", cc: f.properties.citycode }));
}
export async function adressesAutour(pt) { const j = await lire(`${G}geocodage/reverse?lon=${pt[0]}&lat=${pt[1]}&limit=6&index=address`); return (j.features || []).filter((f) => f.properties.type === "housenumber").map((f) => ({ pt: f.geometry.coordinates, nom: f.properties.label, id: f.properties.id, cc: f.properties.citycode })); }
/* mètres autour d’une origine ; y vers le bas (sud) */
export const versM = (o, p) => [(p[0] - o[0]) * 111320 * Math.cos((o[1] * Math.PI) / 180), -(p[1] - o[1]) * 110540];
export const versLL = (o, m) => [o[0] + m[0] / (111320 * Math.cos((o[1] * Math.PI) / 180)), o[1] - m[1] / 110540];
const polys = (g) => (!g ? [] : g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : []).filter((p) => p[0] && p[0].length > 3);
const net = (R, o) => { const P = R.slice(0, -1).map((c) => versM(o, c)); return aireSignee(P) < 0 ? P.reverse() : P; };
export async function batiments(a) {
  const o = a.pt, [topo, rnb, par] = await Promise.allSettled([
    lire(wfs("BDTOPO_V3:batiment", o, 70, 300)),
    a.id ? lire(`https://rnb-api.beta.gouv.fr/api/alpha/buildings/address/?cle_interop_ban=${encodeURIComponent(a.id)}`) : Promise.resolve(null),
    lire("https://apicarto.ign.fr/api/cadastre/parcelle?geom=" + encodeURIComponent(JSON.stringify({ type: "Point", coordinates: o }))),
  ]);
  if (topo.status !== "fulfilled") throw new Error(navigator.onLine === false ? "Pas de connexion internet." : "La base des bâtiments de l’IGN n’a pas répondu. Réessayez dans un instant.");
  const B = [];
  (topo.value.features || []).forEach((f) => polys(f.geometry).forEach((P, k) => {
    const q = f.properties || {}, pts = net(P[0], o), s = aireSignee(pts); if (s < 6) return;
    const num = (v) => (typeof v === "number" ? v : null); let h = num(q.hauteur), sol = num(q.altitude_minimale_sol), tmin = num(q.altitude_minimale_toit), tmax = num(q.altitude_maximale_toit);
    if (h == null && tmin != null && sol != null) h = r1(tmin - sol);
    B.push({ id: (f.id || q.cleabs || uid()) + (k ? "-" + k : ""), rnb: q.identifiants_rnb || "", pts, s, h, et: q.nombre_d_etages || null, log: q.nombre_de_logements || null, usage: q.usage_1 || "", nature: q.nature || "", legere: !!q.construction_legere, comble: tmin != null && tmax != null ? Math.max(0, r1(tmax - tmin)) : null, d: dansPoly(pts, 0, 0) ? 0 : Math.min(...pts.map((p, i) => projSeg(0, 0, ...p, ...pts[(i + 1) % pts.length]).d)) });
  }));
  let parcelle = null; const pf = par.status === "fulfilled" && par.value && par.value.features && par.value.features[0];
  if (pf) parcelle = parc(pf, o);
  let choix = null, pourquoi = "";
  const ids = rnb.status === "fulfilled" && rnb.value ? (rnb.value.results || []).filter((b) => b.status === "constructed" && b.is_active !== false) : [];
  const off = B.filter((b) => ids.some((r) => String(b.rnb).split("/").includes(r.rnb_id) || (r.ext_ids || []).some((e) => e.source === "bdtopo" && b.id.startsWith(e.id)))).sort((x, y) => y.s - x.s);
  const vrais = B.filter((b) => b.s >= 25 && !b.legere);
  if (off.length) { choix = off[0]; pourquoi = "Bâtiment rattaché officiellement à cette adresse."; }
  if (!choix && parcelle) { const L = vrais.filter((b) => { const [x0, y0, x1, y1] = boite(b.pts); let n = 0, k = 0; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / 10, y = y0 + ((j + 0.5) * (y1 - y0)) / 10; if (dansPoly(b.pts, x, y)) { n++; if (dansPoly(parcelle.pts, x, y)) k++; } } return n && k / n > 0.5; }).sort((x, y) => y.s - x.s); if (L.length) { choix = L[0]; pourquoi = L.length === 1 ? "Seul bâtiment de la parcelle." : "Plus grand bâtiment de la parcelle : vérifiez sur la photo."; } }
  if (!choix) { choix = (vrais.length ? vrais : B).slice().sort((x, y) => x.d - y.d)[0] || null; pourquoi = "Bâtiment le plus proche de l’adresse : vérifiez sur la photo."; }
  /* le point de l’adresse tombe parfois sur le trottoir : la parcelle est alors cherchée sous le bâtiment choisi */
  if (!parcelle && choix) { try { parcelle = await parcelleA(o, pointDedans(choix.pts)); } catch (e) { parcelle = null; } }
  return { o, liste: B, choix: choix ? choix.id : null, pourquoi, parcelle };
}
/* Un point sûrement à l’intérieur du contour (le centre d’un bâtiment en U est dehors). */
function pointDedans(P) { const [x0, y0, x1, y1] = boite(P), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let b = null; for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / 14, y = y0 + ((j + 0.5) * (y1 - y0)) / 14; if (!dansPoly(P, x, y)) continue; const d = (x - cx) ** 2 + (y - cy) ** 2; if (!b || d < b.d) b = { d, q: [x, y] }; } return b ? b.q : [cx, cy]; }
const parc = (f, o) => { const q = f.properties || {}, P = polys(f.geometry).map((p) => net(p[0], o)).sort((a, b) => aireSignee(b) - aireSignee(a))[0]; return P ? { idu: q.idu || "", section: q.section || "", numero: q.numero || "", commune: q.nom_com || "", contenance: q.contenance || null, pts: P } : null; };
export async function parcelleA(o, m) { const j = await lire("https://apicarto.ign.fr/api/cadastre/parcelle?geom=" + encodeURIComponent(JSON.stringify({ type: "Point", coordinates: versLL(o, m) }))); const f = j.features && j.features[0]; return f ? parc(f, o) : null; }
/* Photo aérienne ou plan (carré de « cote » mètres), renvoie un blob. */
export async function imageIGN(o, cote, couche = "ORTHOIMAGERY.ORTHOPHOTOS", px = 1024) {
  const R = 6378137, x = (R * o[0] * Math.PI) / 180, y = R * Math.log(Math.tan(Math.PI / 4 + (o[1] * Math.PI) / 360)), h = cote / 2 / Math.cos((o[1] * Math.PI) / 180);
  const png = couche !== "ORTHOIMAGERY.ORTHOPHOTOS";
  const r = await fetch(`${G}wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${couche}&STYLES=&CRS=EPSG:3857&BBOX=${[x - h, y - h, x + h, y + h].join(",")}&WIDTH=${px}&HEIGHT=${px}&FORMAT=image/${png ? "png" : "jpeg"}`);
  if (!r.ok) throw new Error("image"); const b = await r.blob(); if (!/^image/.test(b.type)) throw new Error("image"); return b;
}
/* Fiche complète : chaque ligne garde sa source. */
export async function fiche(a, b, parcelle, centre) {
  const L = []; const add = (sec, l, v, s, u) => { if (v != null && v !== "" && !/^ind[eé]termin/i.test(String(v))) L.push({ sec, l, v: typeof v === "string" ? v.replace(/(\d)\.(\d+ m\b)/, "$1,$2") : String(v), s, u: u || "" }); };
  const ll = { type: "Point", coordinates: centre };
  if (a) add("Adresse", "Adresse", a.nom, "Base adresse nationale");
  if (parcelle) { add("Adresse", "Référence cadastrale", parcelle.idu, "Cadastre"); add("Adresse", "Section et numéro", [parcelle.section, parcelle.numero].filter(Boolean).join(" "), "Cadastre"); add("Adresse", "Surface du terrain", parcelle.contenance ? parcelle.contenance + " m²" : Math.round(aireSignee(parcelle.pts)) + " m² (mesurée sur le plan)", "Cadastre"); }
  add("Bâtiment", "Emprise au sol", Math.round(b.s) + " m²", "BD TOPO, IGN"); add("Bâtiment", "Hauteur jusqu’à la gouttière", b.h ? b.h + " m" : "", "BD TOPO, IGN"); add("Bâtiment", "Niveaux", b.et, "BD TOPO, IGN"); add("Bâtiment", "Logements", b.log, "BD TOPO, IGN"); add("Bâtiment", "Usage", b.usage, "BD TOPO, IGN");
  add("Bâtiment", "Numéro national du bâtiment", String(b.rnb).split("/")[0], "Référentiel national des bâtiments");
  let ko = [];
  const tenter = async (nom, f) => { try { await f(); } catch (e) { ko.push(nom); } };
  const B = "https://api.bdnb.io/v1/bdnb/donnees/";
  await Promise.all([
    tenter("Géoportail de l’urbanisme", async () => { const j = await lire("https://apicarto.ign.fr/api/gpu/zone-urba?geom=" + encodeURIComponent(JSON.stringify(ll))), q = j.features && j.features[0] && j.features[0].properties; if (!q) { add("Urbanisme", "Zone du plan local d’urbanisme", "aucune trouvée à cet endroit", "Géoportail de l’urbanisme"); return; } add("Urbanisme", "Zone du plan local d’urbanisme", [q.libelle, q.libelong].filter(Boolean).join(" : "), "Géoportail de l’urbanisme", /^https?:/.test(q.urlfic || "") ? q.urlfic : ""); add("Urbanisme", "Type de zone", q.typezone, "Géoportail de l’urbanisme"); }),
    tenter("Base nationale des bâtiments", async () => {
      const sel = "batiment_groupe_id,annee_construction,mat_mur_txt,mat_toit_txt,usage_principal_bdnb_open,nb_log,nb_niveau,alea_sismique,alea_radon,alea_argile,distance_monument_historique,denomination_monument_historique,perimetre_bat_historique"; let q = null;
      const rid = String(b.rnb || "").split("/")[0];
      if (rid) { const c = await lire(`${B}batiment_construction?rnb_id=eq.${encodeURIComponent(rid)}&select=batiment_groupe_id&limit=3`), g = c && c[0] && c[0].batiment_groupe_id; if (g) q = ((await lire(`${B}batiment_groupe_complet?batiment_groupe_id=eq.${encodeURIComponent(g)}&select=${sel}&limit=1`)) || [])[0]; }
      if (!q) return;
      const S = "Base nationale des bâtiments"; add("Bâtiment", "Année de construction", q.annee_construction, S); add("Bâtiment", "Murs", q.mat_mur_txt, S); add("Bâtiment", "Toit", q.mat_toit_txt, S);
      add("Risques", "Sismicité", q.alea_sismique, S); add("Risques", "Radon", q.alea_radon, S); add("Risques", "Argiles (retrait et gonflement)", q.alea_argile, S);
      if (q.perimetre_bat_historique) add("Urbanisme", "Monument historique proche", [q.denomination_monument_historique, q.distance_monument_historique ? Math.round(q.distance_monument_historique) + " m" : ""].filter(Boolean).join(", ") || "oui", S);
      try { const d = (await lire(`${B}batiment_groupe_dpe_representatif_logement?batiment_groupe_id=eq.${encodeURIComponent(q.batiment_groupe_id)}&select=classe_bilan_dpe&limit=1`))[0]; if (d && /^[A-G]$/.test(d.classe_bilan_dpe)) add("Énergie", "Étiquette énergie", d.classe_bilan_dpe, S + " (diagnostics de l’ADEME)"); } catch (e) { /* non fournie */ }
    }),
    tenter("Géorisques", async () => { const j = await lire(`https://georisques.gouv.fr/api/v1/cavites?latlon=${centre[0]},${centre[1]}&rayon=500&page=1&page_size=5`); add("Risques", "Cavités souterraines à moins de 500 m", j.results || 0, "Géorisques"); }),
    tenter("Altitude", async () => { const j = await lire(`${G}altimetrie/1.0/calcul/alti/rest/elevation.json?lon=${centre[0]}&lat=${centre[1]}&resource=ign_rge_alti_wld&zonly=true`), z = j.elevations && j.elevations[0]; if (typeof z === "number" && z > -100) add("Adresse", "Altitude du terrain", Math.round(z) + " m", "RGE ALTI, IGN"); }),
  ]);
  return { lignes: L, ko };
}
/* Transforme le bâtiment choisi en maison : murs extérieurs, niveaux, toit, terrain, voisins, orientation. */
export function creerMaison(p, a, res, idsChoisis, etages) {
  const S = res.liste.filter((b) => idsChoisis.includes(b.id)).sort((x, y) => y.s - x.s), b = S[0]; if (!b) return null;
  /* redresse le plan : le mur dominant devient horizontal, le nord tourne d’autant */
  const pond = {}; let an = 0, m = 0;
  S.forEach((q) => q.pts.forEach((c, i) => { const d = q.pts[(i + 1) % q.pts.length], l = dist(c, d); let t = Math.atan2(d[1] - c[1], d[0] - c[0]); t = ((t % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); const k = Math.round((t * 180) / Math.PI) % 90; pond[k] = (pond[k] || 0) + l; if (pond[k] > m) { m = pond[k]; an = t; } }));
  if (an > Math.PI / 4) an -= Math.PI / 2;
  const [x0, y0, x1, y1] = boite(S.flatMap((q) => q.pts)), c0 = [(x0 + x1) / 2, (y0 + y1) / 2], co = Math.cos(-an), si = Math.sin(-an);
  const loc = (q) => { const x = q[0] - c0[0], y = q[1] - c0[1]; return [r1((x * co - y * si) * 100), r1((x * si + y * co) * 100)]; };
  p.nord = Math.round((-an * 180) / Math.PI * 10) / 10;
  const EP = 30;
  const simple = (P) => { /* enlève les tout petits décrochés et redresse les murs presque droits */
    let Q = P.slice(), ok = true; while (ok && Q.length > 4) { ok = false; for (let i = 0; i < Q.length; i++) { const A = Q[(i + Q.length - 1) % Q.length], B = Q[i], C = Q[(i + 1) % Q.length], d = projSeg(...B, ...A, ...C).d; if (d < 12 || dist(B, C) < 18) { Q.splice(i, 1); ok = true; break; } } }
    for (let k = 0; k < 2; k++) Q.forEach((A, i) => { const B = Q[(i + 1) % Q.length], dx = Math.abs(A[0] - B[0]), dy = Math.abs(A[1] - B[1]); if (dy < dx * 0.05) { const y = (A[1] + B[1]) / 2; A[1] = B[1] = Math.round(y); } else if (dx < dy * 0.05) { const x = (A[0] + B[0]) / 2; A[0] = B[0] = Math.round(x); } });
    return Q; };
  const ext = S.map((q) => simple(q.pts.map(loc)));
  const nb = Math.max(1, etages || b.et || Math.max(1, Math.round((b.h || 2.8) / 2.8))), hE = b.h ? Math.max(230, Math.min(330, Math.round((b.h * 100) / nb) - 25)) : 250;
  p.niveaux = []; const noms = ["Rez-de-chaussée", "1er étage", "2e étage", "3e étage", "4e étage", "5e étage", "6e étage"];
  for (let i = 0; i < nb; i++) { const n = nouveauNiveau(noms[i] || i + "e étage", hE); ext.forEach((P, k) => { const bk = S[k], nk = bk.et || Math.max(1, Math.round((bk.h || 2.8) / 2.8)); if (i >= nk && k) return; const A = decaler(P, EP / 2); A.forEach((q, j) => { const r = A[(j + 1) % A.length]; n.murs.push({ id: uid(), x1: r1(q[0]), y1: r1(q[1]), x2: r1(r[0]), y2: r1(r[1]), ep: EP, type: "ext", etat: "existant" }); }); }); p.niveaux.push(n); }
  /* toit d’après la différence d’altitude entre gouttière et faîtage */
  const [bx0, by0, bx1, by1] = boite(ext[0]), W = Math.min(bx1 - bx0, by1 - by0) / 200;
  if (b.comble != null) { if (b.comble < 0.8) p.toit.type = "plat"; else { p.toit.type = "2pans"; p.toit.pente = Math.max(10, Math.min(55, Math.round((Math.atan(b.comble / W) * 180) / Math.PI))); } }
  p.toit.mat = p.toit.type === "plat" ? "gravier" : "";
  const oLL = versLL(res.o, c0);
  p.lieu = { adresse: a ? a.nom : "", lon: oLL[0], lat: oLL[1], parcelle: res.parcelle ? Object.assign({}, res.parcelle, { pts: res.parcelle.pts.map(loc) }) : null, voisins: res.liste.filter((q) => !idsChoisis.includes(q.id)).map((q) => ({ pts: q.pts.map(loc), h: Math.round((q.h || 3) * 100) })), fiche: null, emprise: Math.round(S.reduce((t, q) => t + q.s, 0)) };
  p.surfExist = Math.round(S.reduce((t, q, k) => t + aireSignee(decaler(ext[k], EP)) / 1e4 * nb, 0));
  return p;
}
