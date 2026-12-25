/* La maison commune dans Super Papa : elle vit dans les pages Foyer, Courses, Repas, Dates, Calendrier, Tâches et Domotique. Charger après domotique.js, lien.js et maison.js. */
(function () {
  "use strict";
  var I = window.App && App._interne, M = window.MAISON; if (!I || !M) return;
  var esc = I.esc, P = I.PAGES, essai = "", ordresEcrits = "";
  function D() { return I.D(); }
  function R() { var d = D(); if (!d.maison) d.maison = {}; var m = d.maison; if (!m.vus) m.vus = {}; if (!m.partage) m.partage = { course: true, repas: true, date: true, tache: true }; if (!m.ordres) m.ordres = []; return m; }
  function memoire(k) { return function () { var v = R().vus; return v[k] || (v[k] = {}); }; }
  function parListe(k, cle, vers, depuis, filtre) {
    function l() { return D()[cle]; }
    return { k: k, memoire: memoire(k), actif: function () { return R().partage[k] !== false && M.relie(); },
      lire: function () { var r = {}; l().forEach(function (x) { if (!filtre || filtre(x)) r[x.id] = vers(x); }); return r; },
      mettre: function (id, v) { var x = I.trouver(l(), id); if (!x) { x = { id: id }; l().push(x); } depuis(x, v); },
      oter: function (id) { I.retirer(l(), id); } };
  }
  M.lier(parListe("course", "courses", function (x) { return { t: x.t, fait: !!x.fait }; }, function (x, v) { x.t = v.t; x.fait = !!v.fait; }));
  M.lier(parListe("date", "dates", function (x) { return { titre: x.titre, date: x.date }; }, function (x, v) { x.titre = v.titre; x.date = v.date; }));
  M.lier(parListe("rdv", "rdv", function (x) { return { titre: x.titre, date: x.date, heure: x.heure, lieu: x.lieu, duree: x.duree, rep: x.rep }; }, function (x, v) {
    if (!x.date) { x.cat = "Famille"; x.rappel = "30"; x.notes = ""; } ["titre", "date", "heure", "lieu", "rep"].forEach(function (k) { x[k] = v[k] || ""; }); x.duree = v.duree || "60"; x.commun = true; }, function (x) { return x.commun; }));
  var taches = parListe("tache", "taches", function (x) { return { t: x.titre, date: x.date, fait: !!x.fait, qui: x.qui || "" }; }, function (x, v) {
    if (!x.titre) { x.cat = "Famille"; x.heure = ""; x.prio = false; } x.titre = v.t; x.date = v.date || ""; if (!!x.fait !== !!v.fait) { x.fait = !!v.fait; x.faitLe = v.fait ? I.aujourdhui() : ""; } x.qui = v.qui || ""; x.commun = true; }, function (x) { return x.commun; });
  taches.pourMoi = function (v) { return v.qui !== "maman"; }; // ce qui est confié à l'autre ne remplit pas mes tâches
  M.lier(taches);
  M.lier({ k: "repas", memoire: memoire("repas"), actif: function () { return R().partage.repas !== false && M.relie(); },
    lire: function () { var r = D().repas || {}, o = {}, n = 0; Object.keys(r).forEach(function (j) { if (r[j]) { o[j] = r[j]; n++; } }); return n || M.trouver("menu") ? { menu: o } : {}; },
    mettre: function (id, v) { D().repas = Object.assign({}, v); }, oter: function () { D().repas = {}; } });
  var silence = false;
  App._apresSauver = function () { if (!silence) M.enregistre(); };
  M.ecouter(function (change, deLappli) {
    silence = true; try { I.sauver(); } finally { silence = false; }
    if (deLappli) return;
    var c = I.courant().page, actif = document.activeElement, ecrit = actif && /^(INPUT|TEXTAREA|SELECT)$/.test(actif.tagName) && actif.type !== "checkbox" && actif.value;
    if (/^(foyer|courses|repas|dates|taches|accueil|calendrier)$/.test(c) && !ecrit && !I.estModifie() && document.getElementById("fenetre").hidden) I.rafraichir();
  });
  // ---------- Foyer ----------
  function qui(v) { return v.qui === "papa" ? "Moi" : v.qui === "maman" ? "Super Maman" : "L'un de nous"; }
  function bloc() {
    var on = M.relie(), h = '<section class="section"><div class="section-tete"><h2>Notre maison</h2><span class="doux petit">' + (on ? "Commune avec Super Maman" : "Sur ce téléphone") + '</span></div>';
    if (!on) return h + '<div class="carte tirets"><p>Reliez vos deux téléphones : courses, menu, choses à faire, dates et messages seront les mêmes des deux côtés.</p><button type="button" class="bouton" data-lien>Relier nos téléphones</button></div></section>';
    var mg = M.trouver("magasin"), l = M.liste("tache").filter(function (x) { return !x.v.fait; }), nm = window.LIEN ? LIEN.nouveaux() : 0;
    if (mg && mg.v.qui && Date.now() - mg.v.t < 4 * 3600000) h += '<div class="carte accent"><p><b>' + (mg.v.qui === "papa" ? "Tu fais les courses." : "Super Maman fait les courses.") + '</b> ' + (mg.v.qui === "papa" ? "Super Maman voit ce que tu coches." : "Ajoute ce qui manque, la liste change sous ses yeux.") + '</p><button type="button" class="bouton second" data-act="aller" data-page="courses">Ouvrir la liste</button></div>';
    h += '<div class="liste">' + (l.length ? l.map(function (x) { return '<label class="ligne"><input type="checkbox" class="coche" data-maison="faire" data-id="' + esc(x.id) + '"><div class="corps"><b>' + esc(x.v.t) + '</b><span class="doux petit">' + qui(x.v) + (x.v.date ? " · " + I.dateCourte(x.v.date) : "") + '</span></div><button type="button" class="rond" data-maison="oter" data-id="' + esc(x.id) + '" aria-label="Retirer">×</button></label>'; }).join("") : '<div class="vide">Rien à faire à la maison.</div>') + '</div>';
    h += '<form class="carte form" data-maison-form="tache"><label class="champ">À faire à la maison<input name="t" maxlength="120" required placeholder="Ex. : appeler le plombier"></label><div class="ligne-champs"><label class="champ">Qui<select name="qui"><option value="">L\'un de nous</option><option value="papa">Moi</option><option value="maman">Super Maman</option></select></label><label class="champ">Pour le<input type="date" name="date"></label></div><button class="bouton" type="submit">Ajouter pour nous deux</button></form>';
    return h + '<div class="boutons"><button type="button" class="bouton second" data-lien>' + (nm ? nm + (nm > 1 ? " nouveaux messages" : " nouveau message") : "Nos messages") + '</button><button type="button" class="bouton discret" data-maison="choix">Ce qu\'on partage</button></div></section>';
  }
  var foyer = P.foyer; P.foyer = function () { var h = foyer.apply(this, arguments), i = h.indexOf('<div class="grille2">'); return h.slice(0, i) + bloc() + h.slice(i); };
  var courses = P.courses; P.courses = function () {
    var h = courses.apply(this, arguments); if (!M.relie() || R().partage.course === false) return h;
    var mg = M.trouver("magasin"), q = mg && Date.now() - mg.v.t < 4 * 3600000 ? mg.v.qui : "", i = h.indexOf('<form class="boutons" data-form="course">');
    return h.slice(0, i) + '<div class="carte accent"><p>' + (q === "papa" ? "Tu es aux courses. Super Maman peut encore ajouter des choses." : q === "maman" ? "<b>Super Maman est aux courses.</b> Ajoute vite ce qui manque." : "Liste commune avec Super Maman : ce que l'un ajoute ou coche change chez l'autre.") + '</p>' + (q === "maman" ? "" : '<button type="button" class="bouton second" data-maison="magasin">' + (q ? "J'ai fini les courses" : "Je pars aux courses") + '</button>') + '</div>' + h.slice(i);
  };
  var rdv = P.rdvEdit; P.rdvEdit = function (p) {
    var h = rdv.apply(this, arguments), r = p.id ? I.trouver(D().rdv, p.id) : null, i = h.lastIndexOf('<button', h.indexOf("</form>")); if (!M.relie() || i < 0) return h;
    return h.slice(0, i) + '<label class="ligne"><input type="checkbox" class="coche" name="commun"' + (r && r.commun ? " checked" : "") + '><div class="corps"><b>Le partager avec Super Maman</b><span class="doux petit">Il apparaît dans son calendrier.</span></div></label>' + h.slice(i);
  };
  // la case est lue avant l'enregistrement normal du rendez-vous
  document.addEventListener("submit", function (e) {
    var f = e.target; if (f.matches && f.matches('[data-form="rdv"]') && f.commun) { var veut = f.commun.checked, ident = f.getAttribute("data-id"), avant = D().rdv.map(function (x) { return x.id; }); setTimeout(function () { var r = ident ? I.trouver(D().rdv, ident) : D().rdv.filter(function (x) { return avant.indexOf(x.id) < 0; })[0]; if (!r || !!r.commun === veut) return; r.commun = veut; if (!veut) { delete memoire("rdv")()[r.id]; M.retirer(r.id); } I.sauver(); }, 0); return; }
    if (!f.matches || !f.matches("[data-maison-form]")) return; e.preventDefault();
    if (f.getAttribute("data-maison-form") === "tache" && f.t.value.trim()) { M.neuf("tache", { t: f.t.value.trim(), qui: f.qui.value, date: f.date.value, fait: false }); f.reset(); I.toast("Ajouté pour vous deux."); I.rafraichir(); }
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-maison]"); if (!b) return; var a = b.getAttribute("data-maison"), id = b.getAttribute("data-id");
    if (a === "faire") M.modifier(id, function (v) { v.fait = true; });
    else if (a === "oter") { e.preventDefault(); M.retirer(id); I.rafraichir(); }
    else if (a === "magasin") { var mg = M.trouver("magasin"), fini = mg && mg.v.qui === "papa" && Date.now() - mg.v.t < 4 * 3600000; M.neuf("magasin", { qui: fini ? "" : "papa", t: Date.now() }, "magasin"); I.toast(fini ? "Courses terminées." : "Super Maman est prévenue."); I.rafraichir(); }
    else if (a === "choix") { var p = R().partage; I.ouvrirFenetre("Ce qu'on partage", '<p class="doux">Coché : c\'est le même contenu sur vos deux téléphones. Le reste de Super Papa, dont Manager, le budget et tes notes, ne part jamais.</p>' + [["course", "La liste de courses"], ["repas", "Le menu de la semaine"], ["tache", "Les choses à faire à la maison"], ["date", "Les anniversaires et les dates"]].map(function (x) { return '<label class="ligne"><input type="checkbox" class="coche" data-maison="partage" data-k="' + x[0] + '"' + (p[x[0]] !== false ? " checked" : "") + '><div class="corps"><b>' + x[1] + '</b></div></label>'; }).join("") + '<p class="doux petit">Un rendez-vous se partage un par un, en l\'ouvrant. Les commandes de la maison se choisissent dans Domotique.</p>', '<button class="bouton" data-act="fermer">Fermer</button>'); }
    else if (a === "partage") { R().partage[b.getAttribute("data-k")] = b.checked; I.sauver(); }
    else if (a === "ordre") { var o = R().ordres, k = b.getAttribute("data-k"), i = o.indexOf(k); if (i >= 0) o.splice(i, 1); else o.push(k); I.sauver(); publier(); }
  });
  // ---------- Domotique : ce que l'autre téléphone peut lancer ----------
  function commandes() {
    var d = D().domo || { appareils: [], scenes: [] }, T = App._domo, l = [];
    (d.scenes || []).forEach(function (s) { if (s.actions.length) l.push({ cle: "s-" + s.id, nom: s.nom, piece: "Scène", actions: function () { return T.requetesScene(s); } }); });
    (d.appareils || []).forEach(function (a) { var m = T.M[a.type]; if (!m || !m.requete || a.type === "camera") return; var c = typeof m.commandes === "function" ? m.commandes(a) : m.commandes || [];
      [["allumer", "Allumer"], ["eteindre", "Éteindre"], ["ouvrir", "Ouvrir"], ["fermer", "Fermer"]].forEach(function (x) { if (c.indexOf(x[0]) >= 0) l.push({ cle: "a-" + a.id + "-" + x[0], nom: x[1] + " : " + a.nom, piece: a.piece || "", actions: function () { return T.requetesScene({ actions: [{ appareil: a.id, commande: x[0] }] }); } }); }); });
    return l;
  }
  function publier() {
    if (!App._domo || !M.relie()) return; var o = R().ordres, l = commandes().filter(function (x) { return o.indexOf(x.cle) >= 0; }), garde = {};
    M.remplacer("domo", l.map(function (x) { return { id: "d" + x.cle.replace(/[^A-Za-z0-9_-]/g, ""), v: { nom: x.nom, piece: x.piece, cle: x.cle } }; }));
    l.forEach(function (x) { garde[x.cle] = { nom: x.nom, actions: x.actions() }; });
    var t = JSON.stringify(garde); if (window.LienNatif && LienNatif.ordresPermis && t !== ordresEcrits) { ordresEcrits = t; LienNatif.ordresPermis(t); }
  }
  var domo = P.domotique; if (domo) P.domotique = function () {
    var h = domo.apply(this, arguments), l = commandes(); if (!l.length) return h; var o = R().ordres;
    return h + '<section class="section"><h2>Commandes de la maison commune</h2><p class="doux">' + (M.relie() ? "Coche ce que Super Maman peut lancer depuis son téléphone. C'est ton téléphone qui agit : il doit être allumé et, pour les appareils du Wi-Fi, à la maison." : "Relie d'abord vos téléphones dans Foyer. Super Maman pourra ensuite lancer ce que tu coches ici.") + '</p><div class="liste">' + l.map(function (x) { return '<label class="ligne"><input type="checkbox" class="coche" data-maison="ordre" data-k="' + esc(x.cle) + '"' + (o.indexOf(x.cle) >= 0 ? " checked" : "") + '><div class="corps"><b>' + esc(x.nom) + '</b><span class="doux petit">' + esc(x.piece) + '</span></div></label>'; }).join("") + '</div></section>';
  };
  if (window.GUIDE_CFG && GUIDE_CFG.pages.foyer) GUIDE_CFG.pages.foyer = ["Foyer", "La maison à deux. Quand vos téléphones sont reliés, les courses, le menu, les choses à faire et les dates sont les mêmes chez Super Maman : ce que l'un change se voit chez l'autre. « Ce qu'on partage » te laisse choisir. Le budget et les papiers restent sur ton téléphone."];
  var relie = LIEN.relie; LIEN.relie = function () { relie(); M.change(); publier(); };
  M.change(); publier(); setInterval(publier, 60000);
  if (/^(foyer|domotique|courses)$/.test(I.courant().page)) I.rafraichir();
})();
