/* La maison commune : le même contenu dans Super Papa et Assistant Mairie (courses, menu, choses à faire, dates, rendez-vous, commandes).
   Le même fichier dans les deux applis. La mise en commun passe par la messagerie chiffrée (Lien.kt). window.MAISON_CFG = {moi: 'papa'|'maman'} */
(function () {
  'use strict';
  var N = window.LienNatif && LienNatif.maison ? window.LienNatif : null, CLE = 'maison-commune', etat = null, ecoutes = [], liens = [], attentes = {}, num = 0, enCours = false;
  function moi() { return (window.MAISON_CFG || {}).moi || 'papa'; }
  function lire() {
    if (etat) return etat; var l = [];
    try { l = JSON.parse(N ? N.maison() : localStorage.getItem(CLE) || '[]'); } catch (e) { }
    etat = {}; l.forEach(function (e) { etat[e.id] = e; }); return etat;
  }
  function poser(l) {
    if (!l.length) return; var e = lire(), t = Date.now();
    l.forEach(function (x) { e[x.id] = { id: x.id, k: x.k, v: x.v || {}, x: !!x.x, m: Math.max(t, ((e[x.id] || {}).m || 0) + 1) }; });
    if (N) N.maisonPoser(JSON.stringify(l)); else try { localStorage.setItem(CLE, JSON.stringify(Object.keys(e).map(function (k) { return e[k]; }))); } catch (x) { }
  }
  function pareil(a, b) { return JSON.stringify(trie(a)) === JSON.stringify(trie(b)); }
  function trie(o) { var r = {}; Object.keys(o || {}).sort().forEach(function (k) { if (o[k] !== '' && o[k] != null && o[k] !== false) r[k] = o[k]; }); return r; }
  /* Deux fois le même article écrit des deux côtés : on n'en garde qu'un, le même sur les deux téléphones. */
  function doublons() {
    var vus = {}, l = [], e = lire();
    Object.keys(e).sort().forEach(function (id) { var x = e[id]; if (x.k !== 'course' || x.x || x.v.fait) return; var c = String(x.v.t).toLowerCase().trim(); if (vus[c]) l.push({ id: id, k: 'course', v: x.v, x: true }); else vus[c] = 1; });
    poser(l);
  }
  /** Garde une liste de l'appli et la maison commune identiques. o = {k, lire() → {id: v}, mettre(id, v), oter(id), memoire() → objet gardé avec les données de l'appli, actif()} */
  function synchro(o) {
    if (o.actif && !o.actif()) return false;
    var ici = o.lire(), e = lire(), vu = o.memoire(), envoi = [], change = false;
    Object.keys(ici).forEach(function (id) {
      var x = e[id], v = trie(ici[id]), avant = vu[id];
      if (!x) envoi.push({ id: id, k: o.k, v: v });
      else if (x.x) { if (avant) { o.oter(id); delete vu[id]; change = true; return; } envoi.push({ id: id, k: o.k, v: v }); }
      else if (o.pourMoi && !o.pourMoi(x.v)) { if (avant && pareil(v, avant)) { o.oter(id); delete vu[id]; change = true; return; } envoi.push({ id: id, k: o.k, v: v }); }
      else if (!pareil(v, x.v)) { if (avant && !pareil(v, avant)) envoi.push({ id: id, k: o.k, v: v }); else { o.mettre(id, x.v); v = trie(x.v); change = true; } }
      vu[id] = v;
    });
    Object.keys(vu).forEach(function (id) { if (!(id in ici) && vu[id]) { var x = e[id]; if (x && !x.x && (!o.pourMoi || o.pourMoi(x.v))) envoi.push({ id: id, k: o.k, v: x.v, x: true }); delete vu[id]; } });
    poser(envoi);
    Object.keys(e).forEach(function (id) { var x = e[id]; if (x.k === o.k && !x.x && !(id in ici) && !envoi.some(function (y) { return y.id === id; }) && (!o.pourMoi || o.pourMoi(x.v))) { o.mettre(id, x.v); vu[id] = trie(x.v); change = true; } });
    return change || envoi.length > 0;
  }
  /** `deLappli` : l'appli vient d'enregistrer. Sinon, l'autre téléphone a changé quelque chose. */
  function tout(deLappli) {
    if (enCours) return; enCours = true; var c = false;
    try { liens.forEach(function (o) { if (synchro(o)) c = true; }); if (!deLappli) doublons(); } finally { enCours = false; }
    if (c || !deLappli) ecoutes.forEach(function (f) { f(c, !!deLappli); });
  }
  window.MAISON = {
    moi: moi, autre: function () { return moi() === 'papa' ? 'maman' : 'papa'; },
    relie: function () { try { var e = JSON.parse(LienNatif.etat()); return !!(e.relie && e.ensemble); } catch (x) { return false; } },
    liste: function (k) { var e = lire(); return Object.keys(e).map(function (i) { return e[i]; }).filter(function (x) { return x.k === k && !x.x; }).map(function (x) { return { id: x.id, v: x.v, m: x.m }; }); },
    trouver: function (id) { var x = lire()[id]; return x && !x.x ? x : null; },
    neuf: function (k, v, id) { id = id || k.charAt(0) + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); poser([{ id: id, k: k, v: v }]); tout(false); return id; },
    modifier: function (id, f) { var x = lire()[id]; if (!x) return; var v = JSON.parse(JSON.stringify(x.v)); f(v); poser([{ id: id, k: x.k, v: v }]); tout(false); },
    retirer: function (id) { var x = lire()[id]; if (x) { poser([{ id: id, k: x.k, v: x.v, x: true }]); tout(false); } },
    remplacer: function (k, l) { var e = lire(), envoi = [], ids = {}; l.forEach(function (x) { ids[x.id] = 1; if (!e[x.id] || e[x.id].x || !pareil(e[x.id].v, x.v)) envoi.push({ id: x.id, k: k, v: x.v }); }); Object.keys(e).forEach(function (i) { if (e[i].k === k && !e[i].x && !ids[i]) envoi.push({ id: i, k: k, v: e[i].v, x: true }); }); poser(envoi); },
    lier: function (o) { liens.push(o); }, enregistre: function () { tout(true); }, change: function () { etat = null; tout(false); }, ecouter: function (f) { ecoutes.push(f); },
    /** Lance une commande chez l'autre. suite(ok, texte) est appelée une seule fois. */
    ordre: function (cle, suite) {
      if (!N) { suite(false, 'Les commandes marchent dans l’application installée.'); return; }
      var r = 'o' + (++num); attentes[r] = { suite: suite, fin: setTimeout(function () { finir(r, false, 'Pas de réponse. Le téléphone de la maison est peut-être éteint ou sans Internet.'); }, 45000) }; N.ordre(cle, r);
    },
    parti: function (r, id) { var a = attentes[r]; if (!a) return; if (!id) finir(r, false, 'Pas de connexion Internet.'); else { a.id = id; if (a.tot) finir(r, a.tot.ok, a.tot.texte); } },
    fait: function (t) { var j = JSON.parse(t), trouve = false; Object.keys(attentes).forEach(function (r) { if (attentes[r].id === j.id) { trouve = true; finir(r, j.ok, j.texte); } }); if (!trouve) Object.keys(attentes).forEach(function (r) { if (!attentes[r].id) attentes[r].tot = j; }); }
  };
  function finir(r, ok, t) { var a = attentes[r]; if (!a) return; clearTimeout(a.fin); delete attentes[r]; a.suite(ok, t); }
})();
