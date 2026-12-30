/* Autour de la maison : réseaux de la rue, raccordements, climat, histoire du lieu, course du soleil. */
import { lireCascade, lire, versM, versLL } from "./adresse.js";
import { boite, dansPoly, dirMur, dist, infoOuv, lon as longueur, projSeg, r1 } from "./modele.js";
const G = "https://data.geopf.fr/";
/* Repère de la maison : centimètres, tourné comme le plan (p.nord = angle du nord par rapport au haut du plan). */
export function versLocal(p, ll) { const m = versM([p.lieu.lon, p.lieu.lat], ll), a = ((p.nord || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [r1((m[0] * c - m[1] * s) * 100), r1((m[0] * s + m[1] * c) * 100)]; }
export function versMonde(p, q) { const a = (-(p.nord || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), x = q[0] / 100, y = q[1] / 100; return versLL([p.lieu.lon, p.lieu.lat], [x * c - y * s, x * s + y * c]); }
export const GENRES = {
  elec: { nom: "Électricité", c: "#d62828" }, gaz: { nom: "Gaz", c: "#e0a800" }, eau: { nom: "Eau potable", c: "#1d6fd1" }, egout: { nom: "Eaux usées", c: "#7a4a21" },
  telecom: { nom: "Téléphone et fibre", c: "#2a9d3a" }, route: { nom: "Rue", c: "#8b8f94" }, autre: { nom: "Autre canalisation", c: "#7b2cbf" },
};
const wfs = (t, pt, r, n = 60) => `${G}wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:${t}&COUNT=${n}&OUTPUTFORMAT=application/json&CQL_FILTER=${encodeURIComponent(`DWITHIN(geometrie,POINT(${pt[1]} ${pt[0]}),${r},meters)`)}`;
const lignesDe = (g) => (!g ? [] : g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]) : g.type === "Feature" ? lignesDe(g.geometry) : []);
const pointDe = (g) => (!g ? null : g.type === "Point" ? g.coordinates : g.type === "Feature" ? pointDe(g.geometry) : Array.isArray(g) ? g : typeof g.lon === "number" ? [g.lon, g.lat] : null);
/* Tout ce que les bases ouvertes savent des réseaux autour de la maison, puis ce qu’on peut raisonnablement supposer. */
export async function reseauxRue(p) {
  const o = [p.lieu.lon, p.lieu.lat], R = { lignes: [], points: [], ko: [], sources: [], d: Date.now() }, loc = (c) => versLocal(p, c);
  const ajout = (genre, nom, coords, source, sur, detail) => { if (coords.length > 1) R.lignes.push({ genre, nom, pts: coords.map(loc), source, sur, detail: detail || "" }); };
  const tenter = async (nom, f) => { try { const k = await f(); R.sources.push({ nom, n: k || 0 }); } catch (e) { R.ko.push(nom); } };
  await Promise.all([
    tenter("Rues (BD TOPO, IGN)", async () => { const j = await lire(wfs("troncon_de_route", o, 140, 200)); let k = 0; (j.features || []).forEach((f) => { const q = f.properties || {}; if (q.fictif || (q.etat_de_l_objet && q.etat_de_l_objet !== "En service")) return; lignesDe(f.geometry).forEach((l) => { k++; R.lignes.push({ genre: "route", nom: q.nom_voie_ban_gauche || q.nom_voie_ban_droite || q.nom_collaboratif_gauche || q.nom_collaboratif_droite || "", prive: !!q.prive, pts: l.map(loc), source: "BD TOPO, IGN", sur: "officiel", larg: (q.largeur_de_chaussee || 5) * 100, detail: q.nature || "" }); }); }); return k; }),
    tenter("Grandes canalisations (BD TOPO, IGN)", async () => { const j = await lire(wfs("canalisation", o, 400)); let k = 0; (j.features || []).forEach((f) => { const q = f.properties || {}, n = String(q.nature || ""); lignesDe(f.geometry).forEach((l) => { k++; ajout(/eau/i.test(n) ? "eau" : /gaz|hydrocarb/i.test(n) ? "gaz" : "autre", "Canalisation : " + (n || "nature non précisée"), l, "BD TOPO, IGN", "officiel", String(q.position_par_rapport_au_sol) < "0" ? "enterrée" : "au sol ou aérienne"); }); }); return k; }),
    tenter("Lignes à haute tension (BD TOPO, IGN)", async () => { const j = await lire(wfs("ligne_electrique", o, 400)); let k = 0; (j.features || []).forEach((f) => { const q = f.properties || {}; lignesDe(f.geometry).forEach((l) => { k++; ajout("elec", "Ligne électrique " + (q.voltage || ""), l, "BD TOPO, IGN", "officiel", q.gestionnaire || ""); }); }); return k; }),
    /* Enedis, données ouvertes (portail opendata.enedis.fr) : les plus proches d’abord, dans un rayon de 150 m */
    ...[["reseau-souterrain-bt", "Câble électrique enterré (basse tension)", "enterré"], ["reseau-bt", "Ligne électrique aérienne (basse tension)", "aérien"], ["reseau-souterrain-hta", "Câble électrique enterré (moyenne tension)", "enterré"], ["reseau-hta", "Ligne électrique aérienne (moyenne tension)", "aérien"], ["position-geographique-des-poteaux-hta-et-bt", "Poteau électrique", ""], ["poste-electrique", "Poste électrique de quartier", ""]].map(([id, nom, det]) => tenter("Réseau électrique Enedis : " + nom.toLowerCase(), async () => {
      const j = await lire(`https://opendata.enedis.fr/data-fair/api/v1/datasets/${id}/lines?size=150&geo_distance=${o[0]},${o[1]},150`), ponctuel = /poteau|poste/i.test(nom); let k = 0;
      (j.results || []).forEach((r) => { let g = r.geometry || r._geoshape || r.geo_shape || null; if (typeof g === "string") { try { g = JSON.parse(g); } catch (e) { g = null; } } const L = lignesDe(g); if (L.length && !ponctuel) { L.forEach((l) => { k++; ajout("elec", nom, l, "Enedis, données ouvertes", "officiel", det); }); return; } let c = pointDe(g) || pointDe(r.geo_point_2d); if (!c && typeof r._geopoint === "string") { const v = r._geopoint.split(",").map(Number); if (isFinite(v[0]) && isFinite(v[1])) c = [v[1], v[0]]; } if (!c && L.length) c = L[0][0]; if (c) { k++; const q = loc(c); R.points.push({ genre: "elec", nom, x: q[0], y: q[1], source: "Enedis, données ouvertes" }); } }); return k; })),
    tenter("Repères relevés par les habitants (OpenStreetMap)", async () => {
      const a = `(around:150,${o[1]},${o[0]})`, q = `[out:json][timeout:20];(node${a}[man_made=manhole];node${a}[emergency=fire_hydrant];node${a}[highway=street_lamp];node${a}[power~"pole|substation|transformer"];node${a}[man_made=street_cabinet];way${a}[man_made=pipeline];way${a}[power~"minor_line|cable"];);out geom 150;`;
      const j = await lireCascade(["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"].map((u) => u + "?data=" + encodeURIComponent(q)), 14000); let k = 0;
      (j.elements || []).forEach((e) => { const t = e.tags || {}; if (e.type === "node") { const [x, y] = loc([e.lon, e.lat]); const d = t.man_made === "manhole" ? ["egout", "Regard ou plaque d’égout" + ({ sewer: " (égout)", drain: " (eaux de pluie)", telecom: " (téléphone)", water: " (eau)", gas: " (gaz)", power: " (électricité)" }[t.manhole] || "")] : t.emergency ? ["eau", "Borne d’incendie"] : t.highway ? ["elec", "Lampadaire"] : t.man_made === "street_cabinet" ? [t.street_cabinet === "power" ? "elec" : "telecom", "Armoire de rue"] : ["elec", t.power === "pole" ? "Poteau électrique" : "Poste électrique"]; if (t.man_made === "manhole" && /telecom|power/.test(t.manhole || "")) d[0] = t.manhole === "power" ? "elec" : "telecom"; k++; R.points.push({ genre: d[0], nom: d[1], x, y, source: "OpenStreetMap" }); } else if (e.geometry) { k++; ajout(t.power ? "elec" : /gas/.test(t.substance || "") ? "gaz" : /water/.test(t.substance || "") ? "eau" : /sewage|waste/.test(t.substance || "") ? "egout" : "autre", t.power ? "Ligne électrique" : "Canalisation" + (t.substance ? " (" + t.substance + ")" : ""), e.geometry.map((c) => [c.lon, c.lat]), "OpenStreetMap", "officiel", t.location === "underground" ? "enterrée" : ""); } }); return k; }),
  ]);
  return R;
}
/* Raccordements supposés : du réseau de la rue la plus proche jusqu’au mur de la maison le plus proche. murs : murs extérieurs du rez-de-chaussée. */
export function raccordements(R, contours) {
  const S = { lignes: [], points: [], rue: null }; if (!contours || !contours.length) return S; const C = contours.flat();
  /* les réseaux publics passent sous les rues publiques : une rue qui a un nom d’abord, sinon la voie la plus proche */
  const plusProche = (L) => { let b = null; L.forEach((l) => { for (let i = 0; i < l.pts.length - 1; i++) C.forEach((c) => { const j = projSeg(c[0], c[1], ...l.pts[i], ...l.pts[i + 1]); if (!b || j.d < b.d) b = { d: j.d, a: [j.x, j.y], b: c, l, i }; }); }); return b; }, routes = R.lignes.filter((l) => l.genre === "route");
  let best = plusProche(routes.filter((l) => l.nom && !l.prive)); if (!best || best.d > 9000) best = plusProche(routes);
  if (!best || best.d > 9000) return S; S.rue = best.l.nom || ""; S.voie = 1;
  /* quand un câble d’Enedis est connu tout près, le branchement électrique part de ce câble */
  const versReseau = (g) => { let b = null; R.lignes.forEach((l) => { if (l.genre !== g || l.sur !== "officiel" || /moyenne tension|haute tension|Ligne électrique \d/.test(l.nom)) return; for (let i = 0; i < l.pts.length - 1; i++) C.forEach((c) => { const j = projSeg(c[0], c[1], ...l.pts[i], ...l.pts[i + 1]); if (!b || j.d < b.d) b = { d: j.d, dep: [j.x, j.y], arr: c }; }); l.pts.forEach((q) => contours.forEach((P) => P.forEach((c, i) => { const e = P[(i + 1) % P.length], j = projSeg(q[0], q[1], ...c, ...e); if (!b || j.d < b.d) b = { d: j.d, dep: q, arr: [j.x, j.y] }; }))); }); return b && b.d < 4000 ? b : null; };
  /* point du mur le plus proche de la rue (pas forcément un coin) */
  let mur = null; contours.forEach((P) => P.forEach((c, i) => { const e = P[(i + 1) % P.length], j = projSeg(best.a[0], best.a[1], ...c, ...e); if (!mur || j.d < mur.d) mur = { d: j.d, q: [j.x, j.y], c, e }; }));
  const a = best.l.pts[best.i], b = best.l.pts[best.i + 1], L = dist(a, b) || 1, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], cote = (mur.q[0] - best.a[0]) * n[0] + (mur.q[1] - best.a[1]) * n[1] > 0 ? 1 : -1;
  const lm = dist(mur.c, mur.e) || 1, dm = [(mur.e[0] - mur.c[0]) / lm, (mur.e[1] - mur.c[1]) / lm];
  const officiel = (g) => R.lignes.some((l) => l.genre === g && l.sur === "officiel" && l.pts.some((q) => dist(q, mur.q) < 6000));
  [["eau", "Eau potable", -60, -90], ["egout", "Eaux usées", 60, 90], ["elec", "Électricité", 0, 180], ["telecom", "Téléphone et fibre", 0, -180]].forEach(([g, nom, dec, glisse]) => {
    const dr = best.l.pts.map((q, k) => { const u = best.l.pts[Math.min(k + 1, best.l.pts.length - 1)], v = best.l.pts[Math.max(k - 1, 0)], l2 = dist(u, v) || 1, m = [-(u[1] - v[1]) / l2, (u[0] - v[0]) / l2]; return [q[0] + m[0] * dec, q[1] + m[1] * dec]; });
    if (dec && !officiel(g)) S.lignes.push({ genre: g, nom: nom + " sous la rue", pts: dr, source: "Tracé supposé", sur: "suppose", detail: "Le plus souvent, ce réseau passe sous la chaussée. Position non connue des bases ouvertes." });
    const t = Math.max(-lm * 0.45, Math.min(lm * 0.45, glisse)), arr = [mur.q[0] + dm[0] * t, mur.q[1] + dm[1] * t], dep = [best.a[0] + d[0] * t + n[0] * cote * Math.abs(dec), best.a[1] + d[1] * t + n[1] * cote * Math.abs(dec)];
    const vr = g === "elec" ? versReseau(g) : null, D = vr ? vr.dep : dep, A = vr ? vr.arr : arr;
    S.lignes.push({ genre: g, nom: "Branchement " + nom.toLowerCase(), pts: [D, A], source: "Tracé supposé", sur: "suppose", connu: vr ? 1 : 0, detail: vr ? "Du câble connu le plus proche jusqu’à la maison. À confirmer sur place (coffret, compteur)." : "Chemin le plus court entre la rue et la maison. À confirmer sur place (compteur, regard, coffret)." });
    S.points.push({ genre: g, nom: "Entrée supposée : " + nom.toLowerCase(), x: r1(A[0]), y: r1(A[1]), source: "Tracé supposé", sur: "suppose" });
  });
  return S;
}
export function dessinerRue(g, R, S, k, T) {
  const tr = (l) => { g.beginPath(); l.pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); };
  (R.lignes || []).filter((l) => l.genre === "route").forEach((l) => { tr(l); g.strokeStyle = T.sombre ? "#ffffff22" : "#00000014"; g.lineWidth = Math.max(l.larg || 500, 4 / k); g.lineCap = "round"; g.stroke(); });
  g.font = `600 ${Math.max(60, 11 / k)}px ArchiTexte, sans-serif`; g.textAlign = "center"; g.fillStyle = T.nom; const vus = {};
  (R.lignes || []).filter((l) => l.genre === "route").forEach((l) => { if (!l.nom || vus[l.nom] || l.pts.length < 2) return; vus[l.nom] = 1; const m = Math.floor((l.pts.length - 1) / 2), a = l.pts[m], b = l.pts[m + 1]; let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2 || an < -Math.PI / 2) an += Math.PI; g.save(); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.rotate(an); g.globalAlpha = 0.75; g.fillText(l.nom, 0, Math.max(20, 4 / k)); g.restore(); });
  [...(R.lignes || []), ...((S && S.lignes) || [])].filter((l) => l.genre !== "route").forEach((l) => { tr(l); g.strokeStyle = GENRES[l.genre].c; g.lineWidth = 3 / k; g.lineCap = "butt"; g.setLineDash(l.sur === "suppose" ? [10 / k, 7 / k] : []); g.stroke(); g.setLineDash([]); });
  [...(R.points || []), ...((S && S.points) || [])].forEach((q) => { g.beginPath(); g.arc(q.x, q.y, 6 / k, 0, 7); g.fillStyle = q.sur === "suppose" ? T.fond : GENRES[q.genre].c; g.fill(); g.strokeStyle = GENRES[q.genre].c; g.lineWidth = 2.5 / k; g.stroke(); });
}
/* ---------- climat : dix années de relevés autour de la maison ---------- */
export async function climat(lat, lng) {
  const an = new Date().getFullYear() - 1, u = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&start_date=${an - 9}-01-01&end_date=${an}-12-31&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum,sunshine_duration&timezone=Europe%2FParis`;
  const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); let j; try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error("HTTP " + r.status); j = await r.json(); } finally { clearTimeout(t); }
  return resumeClimat(j.daily, an - 9, an);
}
export function resumeClimat(d, a0, a1) {
  const M = Array.from({ length: 12 }, () => ({ tx: 0, tn: 0, tm: 0, pl: 0, so: 0, n: 0, ns: 0 })), nbA = a1 - a0 + 1, R = { chaud: null, froid: null, pluie: null }; let gel = 0, tres = 0, dju = 0, nj = 0;
  d.time.forEach((jour, i) => { const m = +jour.slice(5, 7) - 1, tx = d.temperature_2m_max[i], tn = d.temperature_2m_min[i], tm = d.temperature_2m_mean[i], pl = d.precipitation_sum[i], so = d.sunshine_duration ? d.sunshine_duration[i] : null; if (tx == null || tn == null) return; const o = M[m]; o.tx += tx; o.tn += tn; o.tm += tm == null ? (tx + tn) / 2 : tm; o.pl += pl || 0; o.n++; if (so != null) { o.so += so / 3600; o.ns++; } nj++;
    if (tn < 0) gel++; if (tx >= 30) tres++; dju += Math.max(0, 18 - (tm == null ? (tx + tn) / 2 : tm)); if (!R.chaud || tx > R.chaud.v) R.chaud = { v: tx, j: jour }; if (!R.froid || tn < R.froid.v) R.froid = { v: tn, j: jour }; if (pl != null && (!R.pluie || pl > R.pluie.v)) R.pluie = { v: pl, j: jour }; });
  if (!nj) throw new Error("vide"); const a = (v, n) => Math.round((v / Math.max(1, n)) * 10) / 10;
  return { mois: M.map((o) => ({ tx: a(o.tx, o.n), tn: a(o.tn, o.n), tm: a(o.tm, o.n), pluie: Math.round(o.pl / nbA), soleil: o.ns ? a(o.so, o.ns) : null })), records: R, gel: Math.round(gel / nbA), chaud30: Math.round(tres / nbA), dju: Math.round(dju / nbA), annees: [a0, a1], d: Date.now(), source: "Open-Meteo (relevés et réanalyses météo)" };
}
export const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
/* Arrêtés de catastrophe naturelle de la commune. */
export async function catastrophes(lat, lng) {
  const j = await lire(`https://georisques.gouv.fr/api/v1/gaspar/catnat?latlon=${lng},${lat}&rayon=1000&page=1&page_size=100`), vus = {}, L = [];
  (j.data || []).forEach((c) => { if (vus[c.code_national_catnat]) return; vus[c.code_national_catnat] = 1; const d = String(c.date_debut_evt || "").split("/"); L.push({ quoi: c.libelle_risque_jo || "Catastrophe naturelle", debut: c.date_debut_evt || "", fin: c.date_fin_evt || "", an: +d[2] || 0, commune: c.libelle_commune || "" }); });
  const cle = (c) => String(c.debut || "").split("/").reverse().join(""); L.sort((a, b) => cle(b).localeCompare(cle(a))); const par = {}; L.forEach((c) => (par[c.quoi] = (par[c.quoi] || 0) + 1));
  return { liste: L, par: Object.entries(par).sort((a, b) => b[1] - a[1]), commune: L[0] ? L[0].commune : "" };
}
/* ---------- soleil ---------- */
export function soleil(date, lat, lng) {
  const r = Math.PI / 180, j = date.getTime() / 86400000 + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * j) * r, q = 280.459 + 0.98564736 * j, L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = (23.439 - 0.00000036 * j) * r, de = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), t = ((18.697374558 + 24.06570982441908 * j) % 24) * 15 * r + lng * r - ra, h = Math.asin(Math.sin(lat * r) * Math.sin(de) + Math.cos(lat * r) * Math.cos(de) * Math.cos(t)), a = Math.atan2(-Math.sin(t), Math.tan(de) * Math.cos(lat * r) - Math.sin(lat * r) * Math.cos(t));
  return { az: (a / r + 360) % 360, h: h / r };
}
/* Course du jour : un point toutes les 10 minutes, lever, coucher, point le plus haut. */
/* Les heures sont celles de la maison (heure de France, ou de l’outre-mer), même si le téléphone est réglé sur un autre pays. */
export function fuseau(lat, lng) { if (lat > 41 && lat < 52 && lng > -6 && lng < 10) return "Europe/Paris"; if (lat < -20 && lat > -22 && lng > 55 && lng < 56) return "Indian/Reunion"; if (lat < -12 && lat > -13.5 && lng > 44.5 && lng < 45.5) return "Indian/Mayotte"; if (lat > 15.5 && lat < 16.6 && lng < -60.9 && lng > -62) return "America/Guadeloupe"; if (lat > 14.3 && lat < 15 && lng < -60.7 && lng > -61.3) return "America/Martinique"; if (lat > 2 && lat < 6 && lng < -51 && lng > -55) return "America/Cayenne"; return null; }
export function decalage(date, tz) { if (!tz) return 0; try { const la = new Date(date.toLocaleString("en-US", { timeZone: tz })), ici = new Date(date.toLocaleString("en-US")), d = Math.round((la - ici) / 60000); return isFinite(d) ? d : 0; } catch (e) { return 0; } }
export function courseSoleil(jour, lat, lng) {
  const d0 = new Date(jour); d0.setHours(12, 0, 0, 0); const dec = decalage(d0, fuseau(lat, lng)); d0.setHours(0, 0, 0, 0); d0.setTime(d0.getTime() - dec * 60000); const P = []; let lever = null, coucher = null, haut = { h: -90 }, av = null;
  for (let m = 0; m <= 1440; m += 10) { const d = new Date(d0.getTime() + m * 60000), s = soleil(d, lat, lng); s.m = m; P.push(s); const B = 0.833, hs = s.h + B, ha = av ? av.h + B : 0; if (av && ha <= 0 && hs > 0) lever = m - (10 * hs) / (hs - ha); if (av && ha > 0 && hs <= 0) coucher = m - 10 + (10 * ha) / (ha - hs); if (s.h > haut.h) haut = s; av = s; }
  return { pts: P, lever, coucher, haut, duree: lever != null && coucher != null ? coucher - lever : haut.h > 0 ? 1440 : 0 };
}
export const heure = (m) => { if (m == null) return "—"; m = Math.round(m); return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0"); };
export const CARDINAUX = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"];
export const cardinal = (az) => CARDINAUX[Math.round((((az % 360) + 360) % 360) / 45) % 8];
/* Heures de soleil direct possibles par pièce (fenêtres vers l’extérieur), aux trois dates repères. Les voisins et les arbres ne sont pas comptés. */
export function ensoleillement(p, An, lat, lng) {
  const an = new Date().getFullYear(), J = [new Date(an, 11, 21), new Date(an, 2, 21), new Date(an, 5, 21)].map((d) => courseSoleil(d, lat, lng)), R = [];
  p.niveaux.forEach((n, i) => { const A = An[i]; A.pieces.forEach((q) => {
    const F = []; n.ouv.forEach((o) => { if (!infoOuv(o.type).vitre) return; const m = n.murs.find((w) => w.id === o.mur), g = A.cotes[m.id + "g"], dd = A.cotes[m.id + "d"]; if ((g === q) === (dd === q) || (g && dd)) return; const d = dirMur(m), s = g === q ? -1 : 1, nx = -d[1] * s, ny = d[0] * s; F.push({ az: ((Math.atan2(nx, -ny) * 180) / Math.PI - (p.nord || 0) + 720) % 360, s: (o.l * o.h) / 1e4 }); });
    if (!F.length) { R.push({ i, id: q.id, piece: q, h: [0, 0, 0], vers: "" }); return; }
    const h = J.map((c) => { let k = 0; c.pts.forEach((s) => { if (s.h > 3 && F.some((f) => Math.abs(((s.az - f.az + 540) % 360) - 180) < 78)) k++; }); return Math.round((k * 10) / 60 * 2) / 2; });
    const gd = F.slice().sort((a, b) => b.s - a.s)[0]; R.push({ i, id: q.id, piece: q, h, vers: cardinal(gd.az) });
  }); });
  return R;
}
/* Mur extérieur du rez-de-chaussée le plus proche d’un point, pour y poser un compteur ou un regard. */
export function murProche(n, A, x, y) { let b = null; n.murs.forEach((m) => { if (A.cotes[m.id + "g"] && A.cotes[m.id + "d"]) return; if (!A.cotes[m.id + "g"] && !A.cotes[m.id + "d"]) return; const j = projSeg(x, y, m.x1, m.y1, m.x2, m.y2); if (!b || j.d < b.d) b = { d: j.d, m, t: j.t * longueur(m), x: j.x, y: j.y, dedans: A.cotes[m.id + "g"] ? "g" : "d" }; }); return b; }
void boite; void dansPoly;
