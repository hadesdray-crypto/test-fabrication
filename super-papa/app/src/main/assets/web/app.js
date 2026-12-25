/* Super Papa — assistant personnel du père de famille, au travail comme au foyer. Tout reste sur le téléphone. */
(function () {
  "use strict";
  var N = window.Natif || null;
  var PSY = window.CONTENU_PSY || { categories: [] };
  var MAN = window.CONTENU_MANAGER || { guides: [] };
  var PROC = window.CONTENU_PROCESSUS || [];
  var ACT = window.CONTENU_ACTIVITES || [];
  var IDEES = window.CONTENU_IDEES_PROJETS || [];
  var PENSEES = window.CONTENU_PENSEES || ["Faire bien trois choses vaut mieux qu'en commencer dix."];
  var BAGAGES = window.CONTENU_BAGAGES || [];
  var PAPIERS = window.CONTENU_PAPIERS || [];
  var REPAS = window.CONTENU_REPAS || [];

  // ---------- Données ----------
  var CLE = "superpapa";
  var VIDE = {
    prenom: "", taches: [], rdv: [], equipe: [], cr: [], notesGuides: [], processus: [], projets: [], courses: [],
    repas: {}, repasLivre: {}, restos: [], domo: { appareils: [], scenes: [], progs: [], comptes: {} }, budget: [], papiers: [], dates: [], voyages: [], traductions: [], signalements: [], favoris: [], notes: [], enfants: [], code: null, codeEssais: { n: 0, jusqua: 0 },
    reglages: { voix: "", hauteur: 0.95, vitesse: 1, genre: "garcon", annonce: true, theme: "laiton", taille: "normale", dimanche: true }
  };
  var D;
  var retrouvees = false;
  function charger() {
    try { D = JSON.parse(localStorage.getItem(CLE) || "null"); } catch (e) { D = null; }
    if (!D && N && N.derniereSauvegarde) { try { var b = N.derniereSauvegarde(); if (b) { D = JSON.parse(b); retrouvees = true; } } catch (e) { D = null; } }
    if (!D || typeof D !== "object") D = {};
    for (var k in VIDE) if (D[k] === undefined) D[k] = JSON.parse(JSON.stringify(VIDE[k]));
    for (var r in VIDE.reglages) if (D.reglages[r] === undefined) D.reglages[r] = VIDE.reglages[r];
    oublierAnnulations();
  }
  var derniereCopie = 0;
  // Points d'accroche remplis par voyage.js : rappels, calendrier, « À suivre », recherche, fin du délai d'annulation
  var EXT = { rappels: [], jour: [], suite: [], cherche: [], expire: [] };
  function sauver() {
    var js = JSON.stringify(D);
    try { localStorage.setItem(CLE, js); } catch (e) { toast("Mémoire pleine : supprime d'anciennes traductions dans Outils > Traducteur."); }
    var t = Date.now(); if (N && N.sauvegardeAuto && t - derniereCopie > 120000) { derniereCopie = t; try { N.sauvegardeAuto(js); } catch (e) { } }
    envoyerRappels();
    if (window.App && App._apresSauver) App._apresSauver();
  }
  var annulables = []; // suppressions que l'on peut encore annuler
  charger();

  // ---------- Outils ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function aujourdhui() { return iso(new Date()); }
  function dateDe(s) { var p = String(s || "").split("-"); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  function dateLongue(s) { var d = typeof s === "string" ? dateDe(s) : s; return d ? JOURS[d.getDay()] + " " + d.getDate() + " " + MOIS[d.getMonth()] : ""; }
  var MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  function dateCourte(s) { var d = dateDe(s); return d ? d.getDate() + " " + MOIS_COURTS[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : "") : ""; }
  function joursAvant(s) { var d = dateDe(s); if (!d) return 9999; var a = dateDe(aujourdhui()); return Math.round((d - a) / 86400000); }
  function euros(n) { n = Number(n) || 0; return n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €"; }
  function num(v) { var n = parseFloat(String(v || "").replace(",", ".").replace(/\s/g, "")); return isNaN(n) ? 0 : n; }
  function trouver(liste, i) { for (var k = 0; k < liste.length; k++) if (liste[k].id === i) return liste[k]; return null; }
  function retirer(liste, i) { for (var k = 0; k < liste.length; k++) if (liste[k].id === i) { liste.splice(k, 1); return; } }
  var tt; function toast(m) { var t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(function () { t.hidden = true; }, 3200); }
  function pensee() { var d = new Date(); var n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); return PENSEES[n % PENSEES.length]; }
  function toutesFiches() { var r = []; PSY.categories.forEach(function (c) { (c.fiches || []).forEach(function (f) { r.push({ c: c, f: f }); }); }); return r; }
  function ficheDuJour() { var l = toutesFiches(); if (!l.length) return null; var d = new Date(); return l[(d.getDate() + d.getMonth() * 31) % l.length]; }

  // ---------- Icônes (traits) ----------
  // Icônes « bijoux » de la collection du propriétaire (aucune autre icône dans l'appli)
  function ico(n) { return n ? '<img class="ico" src="bijoux/' + n + '.webp" alt="" aria-hidden="true">' : ""; }
  var I = {
    reglages: ico("ic-reglages"),
    retour: ico(""),
    micro: ico("ic-micro"),
    ecouter: ico("ic-son"),
    stop: ico("ic-pleine3"),
    equipe: ico("ic2-couronne"),
    cerveau: ico("ic-coeur"),
    liste: ico("coche1"),
    note: ico("ic2-crayon"),
    engrenage: ico("ic2-puzzle"),
    calendrier: ico("ic-agenda"),
    traduire: ico("ic-loupe"),
    avion: ico("ic-photo"),
    panier: ico("ic2-panier"),
    assiette: ico("ic-toque"),
    euro: ico("ic2-diamant"),
    ballon: ico("ic2-de"),
    dossier: ico("ic2-papier"),
    cadeau: ico("ic2-cadeau"),
    ampoule: ico("ic2-papillon"),
    lien: ico(""),
    poubelle: ico("ic-fermer"),
    plus: ico(""),
    etoile: ico("etoile"),
    maj: ico("ic-pleine1"),
    sauve: ico("ic-cadenas")
  };

  // ---------- Navigation ----------
  var pile = []; // pages ouvertes (pour la flèche retour d'Android)
  var courant = null;
  var ONGLETS = { accueil: 1, manager: 1, projets: 1, foyer: 1, outils: 1, domotique: 1 };
  var modifie = false, apresConfirmation = null;
  function garde(action) {
    if (!modifie) { action(); return; }
    apresConfirmation = action;
    ouvrirFenetre("Quitter sans enregistrer ?", '<p>Tu as commencé à écrire sur cette page sans enregistrer.</p>', '<button class="bouton" data-act="fermer">Rester sur la page</button><button class="bouton danger" data-act="quitter-sans-enregistrer">Quitter sans enregistrer</button>');
  }
  function nettoyerVoyageVide() {
    if (!courant || courant.page !== "voyage") return;
    var v = trouver(D.voyages, courant.p.id);
    if (v && !v.destination && !v.origine && !v.notes && !v.depart && !v.retour && !totalVoyage(v) && !(v.reservations || []).length && !(v.releves || []).length && !(v.objets || []).length) { retirer(D.voyages, v.id); sauver(); }
  }
  function aller(page, params, remplacer) {
    if (modifie) { garde(function () { aller(page, params, remplacer); }); return; }
    nettoyerVoyageVide();
    Voix.taire();
    if (courant && !remplacer) pile.push(courant);
    courant = { page: page, p: params || {} };
    if (ONGLETS[page]) pile = [];
    rendre();
    window.scrollTo(0, 0);
  }
  function retour() {
    if (window.AMELIO && window.AMELIO.fermer()) return true;
    if (!$("#fenetre").hidden) { fermerFenetre(); return true; }
    if (modifie) { garde(retour); return true; }
    nettoyerVoyageVide();
    Voix.taire();
    if (pile.length) { courant = pile.pop(); rendre(); window.scrollTo(0, 0); return true; }
    if (courant && courant.page !== "accueil") { courant = { page: "accueil", p: {} }; rendre(); return true; }
    return false;
  }
  function rafraichir() { var y = window.scrollY; rendre(); window.scrollTo(0, y); }
  function ongletDe(page) {
    if (/^domo/.test(page)) return "domotique";
    if (/^ent/.test(page)) return "manager";
    if (/^(op_|gg-|batiment)/.test(page)) return "outils";
    var m = { accueil: "accueil", taches: "accueil", reglages: "accueil", voix: "accueil", notes: "accueil", noteEdit: "accueil", rechercher: "accueil", bilan: "accueil", reservation: "outils",
      manager: "manager", personne: "manager", guide: "manager", cr: "manager", crEdit: "manager", psy: "manager", psyCat: "manager", fiche: "manager",
      projets: "projets", projetEdit: "projets", idees: "projets",
      foyer: "foyer", courses: "foyer", repas: "foyer", budget: "foyer", activites: "foyer", papiers: "foyer", dates: "foyer",
      outils: "outils", calendrier: "outils", rdvEdit: "outils", traducteur: "outils", traduction: "outils", voyages: "outils", voyage: "outils", processus: "manager", processusModele: "manager", processusEdit: "manager" };
    return m[page] || "accueil";
  }
  function rendre() {
    modifie = false;
    var f = PAGES[courant.page] || PAGES.accueil;
    var o = ongletDe(courant.page);
    var ferme = o === "manager" && verrouille();
    if (o === "manager" && codeActif() && !ferme) ouvertLe = Date.now();
    montreVerrou = ferme;
    $("#ecran").innerHTML = ferme ? pageVerrou() : f(courant.p);
    $$(".onglet").forEach(function (b) { b.classList.toggle("actif", b.getAttribute("data-onglet") === o); b.setAttribute("aria-current", b.getAttribute("data-onglet") === o ? "page" : "false"); });
    if (ferme) return;
    if (attente && attente.page === courant) rendreSaisie();
    if (APRES[courant.page]) APRES[courant.page](courant.p);
  }
  var NOMS_PAGES = { accueil: "Aujourd'hui", taches: "Mes tâches", reglages: "Réglages", voix: "Choix de la voix", manager: "Manager", personne: "Fiche collaborateur", guide: "Guide manager", cr: "Comptes rendus", crEdit: "Compte rendu", psy: "Psychologie", psyCat: "Psychologie", fiche: "Fiche psychologie", projets: "Mes projets", projetEdit: "Projet", idees: "Idées de projets", foyer: "Foyer", courses: "Courses", repas: "Repas de la semaine", budget: "Budget", activites: "Activités avec les enfants", papiers: "Papiers et échéances", dates: "Dates à ne pas rater", outils: "Outils", calendrier: "Calendrier", rdvEdit: "Rendez-vous", traducteur: "Traducteur", traduction: "Traduction", voyages: "Voyages", voyage: "Voyage", processus: "Processus", processusModele: "Modèle de processus", processusEdit: "Processus", notes: "Mes notes", noteEdit: "Note", rechercher: "Rechercher", bilan: "Point du dimanche", reservation: "Réservation" };

  function entete(surtitre, titre, opts) {
    opts = opts || {};
    var h = "";
    if (opts.retour !== false && pile.length) h += '<button class="retour" data-act="retour">' + I.retour + 'Retour</button>';
    h += '<div class="entete"><div><div class="surtitre">' + esc(surtitre) + '</div><h1>' + esc(titre) + '</h1>' + (opts.sous ? '<div class="doux">' + opts.sous + '</div>' : "") + '</div><div class="entete-actions">' +
      (opts.lire ? '<button class="rond" data-act="lire" aria-label="Écouter cette page">' + I.ecouter + '</button>' : "") +
      (opts.reglages ? '<button class="rond" data-act="aller" data-page="reglages" aria-label="Réglages">' + I.reglages + '</button>' : "") +
      '<button class="rond aide" data-act="signaler" aria-label="Signaler une erreur sur cette page">?</button></div></div>';
    return h;
  }
  function tuile(page, icone, titre, sous, extra) {
    return '<button class="tuile" data-act="aller" data-page="' + page + '"' + (extra || "") + '>' + (I[icone] || "") + '<b>' + esc(titre) + '</b><span>' + esc(sous) + '</span></button>';
  }
  function etiquetteCat(c) { var k = { Travail: "travail", Famille: "", Perso: "perso" }[c]; return '<span class="etiquette ' + (k === undefined ? "neutre" : k) + '">' + esc(c) + '</span>'; }

  // ---------- Agenda (rendez-vous de l'appli + agenda du téléphone) ----------
  function rdvDuJour(jour) {
    var l = D.rdv.filter(function (r) { return tombe(r, jour); }).map(function (r) { return { heure: r.heure || "", titre: r.titre, lieu: r.lieu, cat: r.cat, id: r.id, appli: true, rep: r.rep }; });
    EXT.jour.forEach(function (f) { l = l.concat(f(jour)); });
    var tel = agendaTel(jour);
    tel.forEach(function (e) {
      var dd = new Date(e.debut);
      if (e.journee && dd.toISOString().slice(0, 10) !== jour) return;
      var h = e.journee ? "" : pad(dd.getHours()) + ":" + pad(dd.getMinutes());
      if (!l.some(function (x) { return x.titre === e.titre && x.heure === h; })) l.push({ heure: h, titre: e.titre, lieu: e.lieu, cat: "Téléphone" });
    });
    return l.sort(function (a, b) { return (a.heure || "00:00") < (b.heure || "00:00") ? -1 : 1; });
  }
  var cacheTel = {};
  function agendaTel(jour) {
    if (!N || !N.agendaTelephone) return [];
    if (cacheTel[jour]) return cacheTel[jour];
    var d = dateDe(jour); var r = [];
    try { var t = N.agendaTelephone(d.getTime(), d.getTime() + 86400000); if (t && t !== "null") r = JSON.parse(t); } catch (e) { r = []; }
    cacheTel[jour] = r; return r;
  }

  // ---------- Rappels envoyés au téléphone ----------
  function envoyerRappels() {
    if (!N || !N.rappels) return;
    var l = [], now = Date.now();
    function ajouter(quand, titre, texte, ref, plus) { if (quand > now) { var o = { quand: quand, titre: titre, texte: texte, ref: ref }; for (var k in plus || {}) o[k] = plus[k]; l.push(o); } }
    D.rdv.forEach(function (r) {
      if (r.rappel === "" || r.rappel == null || !r.date) return;
      var h = (r.heure || "09:00").split(":");
      var jours = r.rep ? prochaines(r.date, r.rep, aujourdhui(), { jour: 90, semaine: 52, mois: 24, annee: 5 }[r.rep] || 1) : [r.date];
      jours.forEach(function (j) {
        var d = dateDe(j); d.setHours(+h[0] || 0, +h[1] || 0, 0, 0);
        ajouter(d.getTime() - (+r.rappel) * 60000, r.titre, (r.heure ? "À " + r.heure : "Aujourd'hui") + (r.lieu ? " — " + r.lieu : ""), r.id);
      });
    });
    D.papiers.forEach(function (p) {
      if (!p.echeance) return;
      var d = dateDe(p.echeance); if (!d) return;
      [30, 7].forEach(function (j) { var x = new Date(d); x.setDate(x.getDate() - j); x.setHours(9, 0, 0, 0); ajouter(x.getTime(), "Échéance : " + p.titre, "Dans " + j + " jours (" + dateCourte(p.echeance) + ").", p.id); });
    });
    D.dates.forEach(function (x) {
      var p = prochaineDate(x.date); if (!p) return;
      var d = dateDe(p); d.setDate(d.getDate() - 3); d.setHours(9, 0, 0, 0);
      ajouter(d.getTime(), x.titre, "Dans 3 jours. Pense à préparer quelque chose.", x.id);
    });
    D.taches.forEach(function (t) { if (!t.fait && t.heure) { var h = t.heure.split(":"); var d = dateDe(t.date || aujourdhui()); d.setHours(+h[0], +h[1], 0, 0); ajouter(d.getTime(), "À faire : " + t.titre, "C'est l'heure.", t.id, { tache: true }); } });
    if (D.reglages.dimanche) { var dim = dateDe(aujourdhui()); dim.setDate(dim.getDate() + (7 - dim.getDay()) % 7); dim.setHours(18, 0, 0, 0); for (var i = 0; i < 8; i++) { ajouter(dim.getTime(), "Point du dimanche", "Regarde ta semaine et choisis les 3 priorités de la suivante.", "bilan", { page: "bilan" }); dim.setDate(dim.getDate() + 7); } }
    EXT.rappels.forEach(function (f) { f(ajouter); });
    try { N.rappels(JSON.stringify(l)); } catch (e) { }
    // Les rappels « Dans 1 heure » d'un élément terminé ou supprimé ne sonnent pas
    if (N.reportsValides) try {
      var refs = ["bilan"];
      D.taches.forEach(function (t) { if (!t.fait) refs.push(t.id); });
      [D.rdv, D.papiers, D.dates].forEach(function (z) { z.forEach(function (x) { refs.push(x.id); }); });
      D.voyages.forEach(function (v) { (v.reservations || []).forEach(function (x) { refs.push(x.id); }); });
      N.reportsValides(JSON.stringify(refs));
    } catch (e) { }
  }

  // ---------- Répétitions ----------
  var REPETITIONS = [["", "Jamais"], ["jour", "Chaque jour"], ["semaine", "Chaque semaine"], ["mois", "Chaque mois"], ["annee", "Chaque année"]];
  function nomRep(r) { for (var i = 1; i < REPETITIONS.length; i++) if (REPETITIONS[i][0] === r) return REPETITIONS[i][1].toLowerCase(); return ""; }
  function optionsRep(v) { return REPETITIONS.map(function (o) { return '<option value="' + o[0] + '"' + ((v || "") === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join(""); }
  // k-ième répétition à partir de la première date : le 31 et le 29 février reviennent au dernier jour quand le mois est plus court
  function occurrence(base, r, k) {
    var d = dateDe(base);
    if (r === "jour" || r === "semaine") return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + k * (r === "jour" ? 1 : 7)));
    var a = d.getFullYear() + (r === "annee" ? k : 0), m = d.getMonth() + (r === "mois" ? k : 0);
    var fin = new Date(a, m + 1, 0).getDate();
    return iso(new Date(a, m, Math.min(d.getDate(), fin)));
  }
  function prochaines(base, r, depuis, n) {
    var sortie = [], unite = { jour: 1, semaine: 7, mois: 31, annee: 366 }[r];
    if (!unite || !dateDe(base)) return base >= depuis ? [base] : [];
    var k = Math.max(0, Math.floor((dateDe(depuis) - dateDe(base)) / 86400000 / unite) - 1);
    for (var essai = 0; sortie.length < n && essai < n + 80; essai++, k++) { var j = occurrence(base, r, k); if (j >= depuis) sortie.push(j); }
    return sortie;
  }
  function tombe(r, jour) { if (!r.rep) return r.date === jour; return !!r.date && jour >= r.date && prochaines(r.date, r.rep, jour, 1)[0] === jour; }
  function lendemain(j, n) { var d = dateDe(j); d.setDate(d.getDate() + (n == null ? 1 : n)); return iso(d); }
  // Cocher une tâche : si elle se répète, la suivante est créée ; décocher retire la suivante tant qu'elle n'a pas été touchée
  function cocher(t, fait, le) {
    t.fait = fait; t.faitLe = fait ? (le || aujourdhui()) : "";
    if (t.projet && fait) { var pj = trouver(D.projets, t.projet); if (pj) pj.maj = aujourdhui(); }
    if (fait && t.rep && !(t.suiv && trouver(D.taches, t.suiv))) {
      var base = t.debut || t.date || aujourdhui(), depuis = lendemain(t.date || aujourdhui());
      if (depuis < aujourdhui()) depuis = aujourdhui();
      var n = { id: id(), titre: t.titre, cat: t.cat, date: prochaines(base, t.rep, depuis, 1)[0], debut: base, heure: t.heure || "", prio: false, fait: false, rep: t.rep };
      if (t.projet) n.projet = t.projet;
      D.taches.push(n); t.suiv = n.id; t.suivTrace = JSON.stringify(n);
    } else if (!fait && t.suiv) {
      var s2 = trouver(D.taches, t.suiv);
      if (s2 && JSON.stringify(s2) === t.suivTrace) { retirer(D.taches, t.suiv); delete t.suiv; delete t.suivTrace; }
    }
  }
  function reprendreFaits() {
    if (!N || !N.faitsNotification) return;
    var l = []; try { l = JSON.parse(N.faitsNotification() || "[]"); } catch (e) { return; }
    var n = 0;
    l.forEach(function (x) { var t = trouver(D.taches, x.id); if (t && !t.fait) { cocher(t, true, x.le); n++; } });
    if (!n) return;
    sauver(); if (courant && !modifie && $("#fenetre").hidden) rafraichir();
    toast(n > 1 ? n + " tâches cochées depuis les rappels." : "Tâche cochée depuis le rappel.");
  }

  // ---------- Annuler une suppression (5 secondes) ----------
  // On note ce qu'il y avait dans les listes avant l'action, puis on repère ce qui a disparu.
  // Annuler ne fait que remettre ces éléments : rien d'autre n'est touché.
  function photoListes() {
    var r = [];
    (function voir(o) {
      Object.keys(o).forEach(function (k) {
        var v = o[k]; if (!v || typeof v !== "object") return;
        if (Array.isArray(v)) { r.push({ p: o, k: k, a: v.slice() }); v.forEach(function (x) { if (x && typeof x === "object") voir(x); }); }
        else voir(v);
      });
    })(D);
    return r;
  }
  function disparus(avant) {
    var r = [];
    avant.forEach(function (e) {
      var l = Array.isArray(e.p[e.k]) ? e.p[e.k] : [];
      e.a.forEach(function (x, i) { if (l.indexOf(x) < 0) r.push({ p: e.p, k: e.k, x: x, avant: e.a[i - 1], apres: e.a[i + 1], i: i }); });
    });
    return r;
  }
  function proposerAnnulation(retraits) {
    if (!retraits.length) return;
    var g = { r: retraits };
    g.t = setTimeout(function () {
      var i = annulables.indexOf(g); if (i >= 0) annulables.splice(i, 1);
      g.r.forEach(function (e) { EXT.expire.forEach(function (f) { f(e.x); }); });
      barreAnnuler();
    }, 5000);
    annulables.push(g); barreAnnuler();
  }
  function barreAnnuler() {
    var b = $("#annuler");
    if (!b) { b = document.createElement("div"); b.id = "annuler"; b.setAttribute("role", "status"); document.body.appendChild(b); }
    b.hidden = !annulables.length; document.documentElement.classList.toggle("avec-annuler", !b.hidden);
    b.innerHTML = annulables.length ? '<span>' + (annulables.length > 1 ? annulables.length + " suppressions" : "Supprimé") + '</span><button class="bouton" data-act="annuler">Annuler</button>' : "";
  }
  function oublierAnnulations() { if (!annulables || !annulables.length) return; annulables.forEach(function (g) { clearTimeout(g.t); }); annulables = []; barreAnnuler(); }
  function annuler() {
    var g = annulables.pop(); if (!g) return;
    clearTimeout(g.t);
    var domo = false;
    g.r.forEach(function (e) {
      var l = Array.isArray(e.p[e.k]) ? e.p[e.k] : (e.p[e.k] = []);
      if (e.p === D.domo || e.k === "actions" && e.x && e.x.appareil) domo = true;
      if (l.indexOf(e.x) >= 0 || e.x && e.x.id && l.some(function (y) { return y && y.id === e.x.id; })) return;
      var pos = e.avant !== undefined && l.indexOf(e.avant) >= 0 ? l.indexOf(e.avant) + 1 : e.apres !== undefined && l.indexOf(e.apres) >= 0 ? l.indexOf(e.apres) : Math.min(e.i, l.length);
      l.splice(pos, 0, e.x);
    });
    sauver(); cacheTel = {};
    if (domo && window.App && window.App._domo) window.App._domo.sauver();
    barreAnnuler();
    var am = document.getElementById("ameliorations");
    if (am && am.shadowRoot) { var bt = am.shadowRoot.querySelector('[data-a="type"].on'); if (bt) bt.click(); }
    if (!modifie) rafraichir();
    toast("Remis à sa place.");
  }
  var SUPPRIME = /^(courses-vider|(.*-)?suppr(-.*)?|d-scene-retirer)$/, avantSuppr = null;
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-act]"); avantSuppr = b && SUPPRIME.test(b.getAttribute("data-act")) ? photoListes() : null; }, true);
  window.addEventListener("click", function () { if (!avantSuppr) return; var a = avantSuppr; avantSuppr = null; proposerAnnulation(disparus(a)); });

  // ---------- Code de la partie Manager ----------
  var ouvertLe = 0, montreVerrou = false, attente = null; // « attente » : saisie en cours mise de côté pendant le verrouillage
  var DELAI_CODE = 5 * 60000;
  function codeActif() { return !!(D.code && D.code.h); }
  function verrouille() { return codeActif() && Date.now() - ouvertLe > DELAI_CODE; }
  function hexa(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join(""); }
  function condense(code, sel) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("indisponible"));
    var o = new Uint8Array(sel.match(/../g).map(function (x) { return parseInt(x, 16); }));
    return crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"]).then(function (cle) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", salt: o, iterations: 150000, hash: "SHA-256" }, cle, 256);
    }).then(hexa);
  }
  // Rend une promesse vraie si le code est le bon ; après 5 erreurs, il faut patienter 30 secondes
  function verifierCode(code) {
    var e = D.codeEssais || (D.codeEssais = { n: 0, jusqua: 0 });
    var reste = Math.ceil((e.jusqua - Date.now()) / 1000);
    if (reste > 0) { toast("Trop d'essais : attends " + Math.min(reste, 30) + " secondes."); return Promise.resolve(false); }
    return condense(code, D.code.s).then(function (h) {
      if (h === D.code.h) { e.n = 0; e.jusqua = 0; sauver(); return true; }
      e.n++; if (e.n >= 5) { e.n = 0; e.jusqua = Date.now() + 30000; } sauver(); toast(e.jusqua > Date.now() ? "Code faux. Attends 30 secondes avant de réessayer." : "Code faux."); return false;
    });
  }
  function champCode(nom, libelle) { return '<label class="champ">' + libelle + '<input type="password" inputmode="numeric" autocomplete="off" maxlength="6" name="' + nom + '" id="code-' + nom + '"></label>'; }
  function pageVerrou() {
    return entete("Partie Manager", "Code demandé", { sous: "Tes notes d'équipe sont protégées par ton code à 6 chiffres." }) + '<form class="carte form" data-form="deverrou">' + champCode("code", "Code à 6 chiffres") + '<button class="bouton plein" type="submit">Ouvrir</button></form>';
  }
  function deverrouiller(f) {
    verifierCode(f.code.value).then(function (ok) { if (!ok) { f.code.value = ""; return; } ouvertLe = Date.now(); rafraichir(); }).catch(function () { toast("Vérification impossible sur ce téléphone."); });
  }
  function rendreSaisie() { var z = $("#ecran"); z.innerHTML = ""; z.appendChild(attente.contenu); modifie = true; attente = null; }
  function reverrouiller() {
    if (montreVerrou || !courant || ongletDe(courant.page) !== "manager" || !verrouille()) return false;
    fermerFenetre();
    if (modifie) { var f = document.createDocumentFragment(), z = $("#ecran"); while (z.firstChild) f.appendChild(z.firstChild); attente = { page: courant, contenu: f }; }
    rafraichir(); return true;
  }
  function toucheManager(e) {
    if (!codeActif() || !courant || montreVerrou || ongletDe(courant.page) !== "manager") return;
    if (reverrouiller()) { e.preventDefault(); e.stopPropagation(); } else ouvertLe = Date.now();
  }
  document.addEventListener("click", toucheManager, true);
  document.addEventListener("input", toucheManager, true);

  function prochaineDate(md) { // "MM-JJ" ou "AAAA-MM-JJ" : prochaine occurrence annuelle
    var p = String(md || "").split("-"); if (p.length < 2) return null;
    var m = +p[p.length - 2], j = +p[p.length - 1]; var a = new Date().getFullYear();
    var d = new Date(a, m - 1, j); if (iso(d) < aujourdhui()) d = new Date(a + 1, m - 1, j);
    return iso(d);
  }

  // ---------- Voix ----------
  var Voix = {
    liste: [], parle: false,
    charger: function () { if (!N || !N.voix) return; try { Voix.liste = JSON.parse(N.voix() || "[]"); } catch (e) { Voix.liste = []; } },
    reglage: function () { var r = D.reglages; return { nom: r.voix || "", h: Number(r.hauteur) || 1, v: Number(r.vitesse) || 1 }; },
    dire: function (t, nom, h, v) {
      if (!t) return; var r = Voix.reglage();
      if (N && N.parler) { try { N.parler(t, nom != null ? nom : r.nom, h != null ? h : r.h, v != null ? v : r.v); Voix.parle = true; majBoutonLire(); } catch (e) { } }
      else if (window.speechSynthesis) { var u = new SpeechSynthesisUtterance(t); u.lang = "fr-FR"; u.pitch = h != null ? h : r.h; u.rate = v != null ? v : r.v; u.onend = function () { Voix.parle = false; majBoutonLire(); }; speechSynthesis.cancel(); speechSynthesis.speak(u); Voix.parle = true; majBoutonLire(); }
    },
    taire: function () { if (N && N.taire) try { N.taire(); } catch (e) { } if (window.speechSynthesis) speechSynthesis.cancel(); Voix.parle = false; majBoutonLire(); }
  };
  function majBoutonLire() { $$('[data-act="lire"]').forEach(function (b) { b.innerHTML = Voix.parle ? I.stop : I.ecouter; b.setAttribute("aria-label", Voix.parle ? "Arrêter la lecture" : "Écouter cette page"); }); }
  function texteALire() {
    var z = $("#ecran"); var c = z.cloneNode(true);
    $$(".rond, .bouton, .retour, input, select, textarea, .surtitre, script, svg, .etiquette", c).forEach(function (e) { e.remove(); });
    $$("h1, h2, h3, p, li, b, .question, .doux, .ligne, .tuile, .carte", c).forEach(function (e) { e.appendChild(document.createTextNode(". ")); });
    return (c.textContent || "").replace(/\s+/g, " ").replace(/(\s*\.\s*){2,}/g, ". ").replace(/:\s*\./g, " :").trim();
  }

  // ---------- Fenêtres (toujours défilantes, boutons toujours visibles) ----------
  function ouvrirFenetre(titre, corps, pied) {
    var f = $("#fenetre");
    f.innerHTML = '<div class="fenetre" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '"><div class="fenetre-tete"><h3>' + esc(titre) + '</h3><button class="rond" data-act="fermer" aria-label="Fermer">✕</button></div><div class="fenetre-corps">' + corps + '</div>' + (pied ? '<div class="fenetre-pied">' + pied + '</div>' : "") + '</div>';
    f.hidden = false;
  }
  function fermerFenetre() { var f = $("#fenetre"); f.hidden = true; f.innerHTML = ""; }

  // =====================================================================
  var PAGES = {}, APRES = {};

  // ---------- Aujourd'hui ----------
  // Encart « Améliorations à apporter » (ameliorations.js) : les idées sont gardées avec le reste des données
  function encartAmelio() { return '<div class="carte"><h3>Améliorations à apporter</h3><p class="doux">Une idée ou un défaut ? Écris-le, garde-le, envoie-le quand tu veux.</p><button class="bouton second" data-amelio>Écrire une idée</button></div>'; }
  window.AMELIO_CFG = { app: "Super Papa", version: function () { return N && N.version ? N.version() : ""; }, page: function () { return NOMS_PAGES[courant.page] || ""; },
    lire: function () { return D.ameliorations || []; }, ecrire: function (l) { var avant = photoListes().filter(function (e) { return e.p === D && e.k === "ameliorations"; }); D.ameliorations = l; sauver(); proposerAnnulation(disparus(avant)); },
    partager: N && N.partagerTexte ? function (t, x) { N.partagerTexte(t, x); } : null,
    fond: "var(--fond)", carte: "var(--carte)", texte: "var(--texte)", doux: "var(--doux)", bord: "var(--bord2)", accent: "var(--accent)", surAccent: "var(--sur-accent)" };
  PAGES.accueil = function () {
    var j = aujourdhui();
    var prio = D.taches.filter(function (t) { return t.prio && (!t.fait || t.faitLe === j); });
    var faites = prio.filter(function (t) { return t.fait; }).length;
    var rdv = rdvDuJour(j);
    var bonjour = D.prenom ? "Bonjour, " + D.prenom : "Bonjour";
    var h = entete(dateLongue(new Date()), bonjour, { retour: false, reglages: true, lire: true, sous: prio.length + " priorité" + (prio.length > 1 ? "s" : "") + ", " + rdv.length + " rendez-vous aujourd'hui." });
    h += '<button class="bouton plein gros" data-act="ajout-vite">Ajouter vite</button><div class="boutons"><button class="bouton discret" data-act="aller" data-page="rechercher">' + I.traduire + 'Rechercher</button><button class="bouton discret" data-act="aller" data-page="notes">' + I.note + 'Mes notes</button></div>';
    var js = new Date().getDay();
    if (js === 0 || js === 1) h += '<button class="carte accent" style="text-align:left;color:inherit;font:inherit" data-act="aller" data-page="bilan"><span class="surtitre">Point du dimanche</span><h3>Ta semaine en une page</h3><p class="doux">Ce qui est fait, ce qui reste, et tes 3 priorités pour la suite.</p></button>';
    h += '<section class="section"><div class="section-tete"><h2>Mes 3 priorités</h2><span class="doux petit">' + faites + " / " + prio.length + ' faite' + (faites > 1 ? "s" : "") + '</span></div>';
    if (prio.length) h += '<div class="progression"><div style="width:' + Math.round(100 * faites / prio.length) + '%"></div></div>';
    if (!prio.length) h += '<div class="carte tirets"><p class="doux">Aucune priorité pour aujourd\'hui. Choisis les 3 choses qui comptent vraiment.</p></div>';
    prio.forEach(function (t) { h += ligneTache(t); });
    h += '<div class="boutons"><button class="bouton second" data-act="aller" data-page="taches">' + I.liste + 'Mes tâches</button><button class="bouton discret" data-act="dicter-tache">' + I.micro + 'Dicter une tâche</button></div></section>';
    h += '<section class="section"><h2>Agenda du jour</h2><div class="liste">';
    if (!rdv.length) h += '<div class="vide">Rien de prévu. <button class="retour" data-act="aller" data-page="rdvEdit" data-date="' + j + '">Ajouter un rendez-vous</button></div>';
    rdv.forEach(function (r) { h += ligneAgenda(r, r.lieu ? esc(r.lieu) : "", r.cat === "Téléphone" ? '<span class="etiquette neutre">Agenda</span>' : r.page ? '<span class="etiquette neutre">Voyage</span>' : ""); });
    h += '</div>' + (rdv.length ? '<button class="bouton discret" data-act="aller" data-page="rdvEdit" data-date="' + j + '">Ajouter un rendez-vous</button>' : "") + '</section>';
    var avenir = aVenir(), ferme = verrouille();
    if (avenir.length || ferme) {
      var tout = !!(courant && courant.p.tout), vus = tout ? avenir : avenir.slice(0, 8);
      h += '<section class="section"><h2>À suivre</h2>';
      if (ferme) h += '<p class="doux petit">Les éléments de ton équipe sont cachés tant que la partie Manager est fermée.</p>';
      if (vus.length) h += '<div class="liste">' + vus.map(function (a) { var et = a.badge && a.j >= 0 ? a.badge : a.j < 0 ? "En retard" : a.j === 0 ? "Aujourd'hui" : "J-" + a.j; return '<button class="ligne" data-act="aller" data-page="' + a.page + '"' + attrs(a.params) + '><div class="corps"><b>' + esc(a.titre) + '</b><span class="doux petit">' + esc(a.quand) + '</span></div><span class="etiquette ' + (a.j < 0 || !a.badge && a.j <= 7 ? "alerte" : "neutre") + '">' + et + '</span></button>'; }).join("") + '</div>';
      if (avenir.length > 8) h += '<button class="bouton discret" data-act="tout-suivre">' + (tout ? "Voir moins" : "Tout voir (" + avenir.length + ")") + '</button>';
      h += '</section>';
    }
    var fj = ficheDuJour();
    if (fj) h += '<button class="carte accent" style="text-align:left;color:inherit;font:inherit" data-act="aller" data-page="fiche" data-cat="' + esc(fj.c.id) + '" data-fiche="' + esc(fj.f.id) + '"><span class="surtitre">Fiche psychologie du jour</span><h3>' + esc(fj.f.titre) + '</h3><p class="doux">' + esc(fj.f.resume) + '</p><span style="color:var(--accent);font-weight:700;font-size:14px">Lire la fiche</span></button>';
    var proj = D.projets.filter(function (p) { return p.essentiel && p.statut !== "fait"; })[0];
    if (proj) h += '<button class="carte" style="text-align:left;color:inherit;font:inherit" data-act="aller" data-page="projetEdit" data-id="' + proj.id + '"><span class="surtitre">Un projet qui compte</span><h3>' + esc(proj.titre) + '</h3><p class="doux">Une petite étape cette semaine suffit pour avancer.</p></button>';
    h += '<div class="carte tirets"><p class="doux"><b style="color:var(--texte)">Pensée du jour :</b> ' + esc(pensee()) + '</p></div>';
    h += encartAmelio();
    return h;
  };
  function attrs(p) { var h = ""; for (var k in p || {}) h += ' data-' + k + '="' + esc(p[k]) + '"'; return h; }
  function aVenir() {
    var l = [], ferme = verrouille(), auj = aujourdhui();
    D.papiers.forEach(function (p) { var n = joursAvant(p.echeance); if (n <= 60) l.push({ titre: p.titre, quand: (n < 0 ? "Échéance dépassée depuis le " : "Échéance le ") + dateCourte(p.echeance), j: n, page: "papiers" }); });
    D.taches.forEach(function (t) { var n = joursAvant(t.date); if (!t.fait && t.date && n < 0) l.push({ titre: t.titre, quand: "En retard depuis le " + dateCourte(t.date), j: n, page: "taches" }); });
    D.dates.forEach(function (d) { var p = prochaineDate(d.date); var n = joursAvant(p); if (n >= 0 && n <= 30) l.push({ titre: d.titre, quand: dateLongue(p), j: n, page: "dates" }); });
    D.rdv.forEach(function (r) { var j = r.rep ? prochaines(r.date, r.rep, lendemain(auj), 1)[0] : r.date; var n = joursAvant(j); if (n >= 1 && n <= 7) l.push({ titre: r.titre, quand: dateLongue(j) + (r.heure ? " à " + r.heure : ""), j: n, page: "calendrier", params: { jour: j } }); });
    D.projets.forEach(function (x) {
      if (x.statut === "fait" || !x.etape || etapeFaite(x)) return;
      var n = x.etapeDate ? joursAvant(x.etapeDate) : 9999; if (x.etapeDate && n > 30) return;
      l.push({ titre: x.etape, quand: "Prochaine étape de « " + x.titre + " »" + (x.etapeDate ? " · " + dateCourte(x.etapeDate) : ""), j: x.etapeDate ? n : 9, badge: x.etapeDate ? "" : "Projet", page: "projetEdit", params: { id: x.id } });
    });
    if (!ferme) {
      D.cr.forEach(function (c) { (c.actions || []).forEach(function (a) { var n = joursAvant(a.quand); if (!a.fait && a.quand && n <= 7) l.push({ titre: "Action : " + a.t + (a.qui ? " (" + a.qui + ")" : ""), quand: (n < 0 ? "En retard depuis le " : "Pour le ") + dateCourte(a.quand), j: n, page: "crEdit", params: { id: c.id } }); }); });
      D.equipe.forEach(function (p) {
        var e = entretienDu(p), n = joursAvant(p.prochain);
        if (e && e < auj) l.push({ titre: "Entretien : " + p.nom, quand: "En retard depuis le " + dateCourte(e), j: joursAvant(e), page: "personne", params: { id: p.id } });
        else if (n >= 0 && n <= 7) l.push({ titre: "Entretien : " + p.nom, quand: dateLongue(p.prochain), j: n, page: "personne", params: { id: p.id } });
        else if (e && joursAvant(e) <= 7 && !(n > 7)) l.push({ titre: "Entretien : " + p.nom, quand: "À faire avant le " + dateCourte(e), j: joursAvant(e), page: "personne", params: { id: p.id } });
        (p.promesses || []).forEach(function (q) { if (!q.fait) l.push({ titre: "Promis à " + p.nom + " : " + q.t, quand: q.d ? "Promis le " + dateCourte(q.d) : "Promesse à tenir", j: 8, badge: "Promesse", page: "personne", params: { id: p.id } }); });
      });
    }
    EXT.suite.forEach(function (f) { f(l); });
    return l.sort(function (a, b) { return a.j - b.j; });
  }
  // Rythme d'entretien : date à laquelle le prochain devait avoir lieu (ou rien)
  var RYTHMES = [["", "Aucun"], ["s2", "Toutes les 2 semaines"], ["m1", "Tous les mois"], ["m2", "Tous les 2 mois"], ["m3", "Tous les 3 mois"]];
  function entretienDu(p) {
    var du = "";
    if (p.rythme) { var base = p.dernier || p.depuis || aujourdhui(); du = p.rythme === "s2" ? lendemain(base, 14) : occurrence(base, "mois", +p.rythme.slice(1)); }
    if (p.prochain && p.prochain > aujourdhui()) return "";
    if (p.prochain && p.prochain < aujourdhui() && !(p.dernier && p.dernier >= p.prochain) && (!du || p.prochain < du)) du = p.prochain;
    return du;
  }
  function etapeFaite(x) { var t = x.etapeTache && trouver(D.taches, x.etapeTache); return !!(t && t.fait); }
  function ligneAgenda(r, sous, etiquette) {
    var lien = r.appli ? ' data-act="aller" data-page="rdvEdit" data-id="' + r.id + '"' : r.page ? ' data-act="aller" data-page="' + r.page + '"' + attrs(r.params) : "";
    return (lien ? '<button class="ligne"' + lien + '>' : '<div class="ligne">') + '<span class="heure">' + esc(r.heure || "Jour") + '</span><div class="corps"><b>' + esc(r.titre) + '</b>' + (sous ? '<span class="doux petit">' + sous + '</span>' : "") + '</div>' + (etiquette || "") + (lien ? '</button>' : '</div>');
  }
  function ligneTache(t) {
    return '<label class="tache' + (t.fait ? " faite" : "") + '"><input type="checkbox" data-act="cocher-tache" data-id="' + t.id + '"' + (t.fait ? " checked" : "") + ' aria-label="Marquer comme faite"><div class="corps"><b>' + esc(t.titre) + '</b><span class="doux petit">' + esc(t.cat) + (t.date ? " · " + dateCourte(t.date) : "") + (t.heure ? " · " + t.heure : "") + (t.rep ? " · " + nomRep(t.rep) : "") + (t.fait && t.faitLe ? " · faite" : "") + '</span></div>' + etiquetteCat(t.cat) + '</label>';
  }

  // ---------- Tâches ----------
  PAGES.taches = function (p) {
    var filtre = p.filtre || "afaire";
    var l = D.taches.filter(function (t) { return filtre === "faites" ? t.fait : !t.fait; });
    l.sort(function (a, b) { return (b.prio ? 1 : 0) - (a.prio ? 1 : 0) || String(a.date || "9").localeCompare(String(b.date || "9")); });
    var h = entete("Aujourd'hui", "Mes tâches", { sous: "Coche l'étoile pour en faire une des 3 priorités." });
    h += '<form class="carte form" data-form="tache"><label class="champ">Nouvelle tâche<input name="titre" required maxlength="140" placeholder="Ex. : appeler le fournisseur"></label><div class="ligne-champs"><label class="champ">Catégorie<select name="cat"><option>Travail</option><option>Famille</option><option>Perso</option></select></label><label class="champ">Pour le<input type="date" name="date"></label></div><div class="ligne-champs"><label class="champ">Heure (rappel)<input type="time" name="heure"></label><label class="bascule" style="align-self:end"><input type="checkbox" name="prio">Priorité du jour</label></div><label class="champ">Répéter<select name="rep">' + optionsRep("") + '</select></label><div class="boutons"><button class="bouton" type="submit">' + I.plus + 'Ajouter</button><button class="bouton discret" type="button" data-act="dicter-tache">' + I.micro + 'Dicter</button></div></form>';
    h += '<div class="segments"><button data-act="filtre-taches" data-v="afaire" class="' + (filtre === "afaire" ? "actif" : "") + '">À faire</button><button data-act="filtre-taches" data-v="faites" class="' + (filtre === "faites" ? "actif" : "") + '">Faites</button></div>';
    if (!l.length) h += '<p class="vide">' + (filtre === "faites" ? "Aucune tâche terminée." : "Rien à faire pour l'instant.") + '</p>';
    l.forEach(function (t) {
      h += '<div class="tache' + (t.fait ? " faite" : "") + '"><input type="checkbox" class="coche" data-act="cocher-tache" data-id="' + t.id + '"' + (t.fait ? " checked" : "") + ' aria-label="Marquer comme faite"><button class="corps" data-act="editer-tache" data-id="' + t.id + '" style="background:none;border:none;color:inherit;font:inherit;text-align:left;padding:0" aria-label="Modifier la tâche"><b>' + esc(t.titre) + '</b><span class="doux petit">' + esc(t.cat) + (t.date ? " · " + dateCourte(t.date) : "") + (t.heure ? " · " + t.heure : "") + (t.rep ? " · " + nomRep(t.rep) : "") + ' · toucher pour modifier</span></button><button class="rond" data-act="prio-tache" data-id="' + t.id + '" aria-label="' + (t.prio ? "Retirer des priorités" : "Mettre en priorité") + '" style="' + (t.prio ? "color:var(--accent);border-color:var(--accent)" : "") + '">' + I.etoile + '</button><button class="rond" data-act="suppr" data-liste="taches" data-id="' + t.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>';
    });
    return h;
  };
  function nbPrio() { var j = aujourdhui(); return D.taches.filter(function (t) { return t.prio && (!t.fait || t.faitLe === j); }).length; }

  // ---------- Notes ----------
  PAGES.notes = function (p) {
    var ancien = p.tri === "ancien";
    var l = D.notes.slice().sort(function (a, b) { var x = String(a.d), y = String(b.d); return ancien ? x.localeCompare(y) : y.localeCompare(x); });
    var h = entete("Aujourd'hui", "Mes notes", { sous: "Ce que tu ne veux pas oublier." });
    h += '<button class="bouton plein" data-act="aller" data-page="noteEdit">Nouvelle note</button>';
    if (l.length > 1) h += '<div class="segments"><button data-act="tri" data-v="recent" class="' + (ancien ? "" : "actif") + '">Récentes d\'abord</button><button data-act="tri" data-v="ancien" class="' + (ancien ? "actif" : "") + '">Anciennes d\'abord</button></div>';
    h += '<div class="liste">' + (l.length ? l.map(function (n) { return '<div class="ligne"><button class="corps" data-act="aller" data-page="noteEdit" data-id="' + n.id + '" style="background:none;border:none;color:inherit;font:inherit;text-align:left;padding:0"><b>' + esc(titreNote(n)) + '</b><span class="doux petit">' + dateCourte(n.d.slice(0, 10)) + '</span></button><button class="rond" data-act="suppr" data-liste="notes" data-id="' + n.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>'; }).join("") : '<div class="vide">Aucune note pour l\'instant.</div>') + '</div>';
    return h;
  };
  function titreNote(n) { var t = String(n.t || "").split("\n")[0]; return t.length > 70 ? t.slice(0, 70) + "…" : t; }
  PAGES.noteEdit = function (p) {
    var n = p.id ? trouver(D.notes, p.id) : null;
    var h = entete("Mes notes", n ? "Modifier la note" : "Nouvelle note", { lire: !!n, sous: n ? "Écrite le " + dateLongue(n.d.slice(0, 10)) : "" });
    h += '<form class="form" data-form="note" data-id="' + (n ? n.id : "") + '"><label class="champ">Note<textarea name="t" rows="9" required>' + esc(n ? n.t : "") + '</textarea></label><button class="bouton discret" type="button" data-act="dicter-champ" data-cible="t">' + I.micro + 'Dicter</button><button class="bouton plein" type="submit">' + I.sauve + 'Enregistrer</button></form>';
    if (n) h += '<button class="bouton danger" data-act="suppr" data-liste="notes" data-id="' + n.id + '" data-retour="1">' + I.poubelle + 'Supprimer</button>';
    return h;
  };
  function ageDe(e) { return Math.max(0, new Date().getFullYear() - e.annee); }
  function ageTexte(a) { return a === 0 ? "moins d'un an" : a + " an" + (a > 1 ? "s" : ""); }

  // ---------- Ajout rapide ----------
  var SORTES = [["tache", "Tâche"], ["rdv", "Rendez-vous"], ["course", "Course"], ["note", "Note"]];
  function ouvrirAjout() {
    ouvrirFenetre("Ajouter vite", '<div class="grille2" id="aj-sortes">' + SORTES.map(function (x, i) { return '<button class="bouton ' + (i ? "discret" : "") + '" data-act="aj-sorte" data-v="' + x[0] + '" aria-pressed="' + !i + '">' + x[1] + '</button>'; }).join("") + '</div><label class="champ">Écris ou dicte<textarea id="aj-texte" rows="3" maxlength="300"></textarea></label><button class="bouton discret" data-act="aj-dicter">' + I.micro + 'Dicter</button><div class="ligne-champs" id="aj-quand"><label class="champ">Date<input type="date" id="aj-date" value="' + aujourdhui() + '"></label><label class="champ">Heure<input type="time" id="aj-heure"></label></div>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="aj-ok">Ajouter</button>');
    $("#fenetre").setAttribute("data-sorte", "tache");
  }
  function validerAjout() {
    var sorte = $("#fenetre").getAttribute("data-sorte"), t = $("#aj-texte").value.trim(), date = $("#aj-date").value, heure = $("#aj-heure").value;
    if (!t) { toast("Écris ou dicte quelque chose."); return; }
    var titre = t.charAt(0).toUpperCase() + t.slice(1);
    if (sorte === "tache") D.taches.push({ id: id(), titre: titre.slice(0, 140), cat: "Perso", date: date, heure: heure, prio: false, fait: false });
    else if (sorte === "rdv") { if (!date) { toast("Choisis la date du rendez-vous."); return; } D.rdv.push({ id: id(), titre: titre.slice(0, 100), date: date, heure: heure, duree: "60", lieu: "", cat: "Perso", rappel: "30", notes: "" }); }
    else if (sorte === "course") t.split(/,| et | puis |\n/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x) { D.courses.push({ id: id(), t: x.charAt(0).toUpperCase() + x.slice(1), fait: false }); });
    else D.notes.push({ id: id(), t: titre, d: horodate() });
    sauver(); fermerFenetre(); if (!modifie) rafraichir();
    toast({ tache: "Tâche ajoutée.", rdv: "Rendez-vous ajouté.", course: "Ajouté aux courses.", note: "Note gardée." }[sorte]);
  }
  function horodate() { var d = new Date(); return iso(d) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); }

  // ---------- Recherche ----------
  function sansAccent(t) { t = String(t == null ? "" : t).toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae"); return t.normalize ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : t; }
  function chercher(q) {
    var mots = sansAccent(q).split(/\s+/).filter(Boolean), r = [], ferme = verrouille();
    if (!mots.length) return r;
    function voir(type, titre, sous, texte, act, params) { var z = sansAccent(titre + " " + sous + " " + texte); if (mots.every(function (m) { return z.indexOf(m) >= 0; })) r.push({ type: type, titre: titre, sous: sous, act: act, params: params }); }
    D.taches.forEach(function (t) { voir("Tâche", t.titre, t.cat + (t.date ? " · " + dateCourte(t.date) : "") + (t.fait ? " · faite" : ""), "", "editer-tache", { id: t.id }); });
    D.rdv.forEach(function (x) { voir("Rendez-vous", x.titre, dateCourte(x.date) + (x.heure ? " · " + x.heure : ""), x.lieu + " " + x.notes, "aller", { page: "rdvEdit", id: x.id }); });
    D.notes.forEach(function (n) { voir("Note", titreNote(n), dateCourte(n.d.slice(0, 10)), n.t, "aller", { page: "noteEdit", id: n.id }); });
    D.projets.forEach(function (x) { voir("Projet", x.titre, x.cat || "", [x.notes, x.etape, x.lien].join(" "), "aller", { page: "projetEdit", id: x.id }); });
    if (!ferme) {
      D.equipe.forEach(function (p) { voir("Équipe", p.nom, p.role || "", (p.notes || []).map(function (n) { return n.t; }).concat((p.promesses || []).map(function (n) { return n.t; })).concat(D.notesGuides.filter(function (n) { return n.personne === p.id; }).map(function (n) { return n.t; })).join(" "), "aller", { page: "personne", id: p.id }); });
      D.cr.forEach(function (c) { voir("Compte rendu", c.titre, dateCourte(c.date), [c.presents, c.texte, c.decisions].concat((c.actions || []).map(function (a) { return a.t + " " + a.qui; })).join(" "), "aller", { page: "crEdit", id: c.id }); });
    }
    D.courses.forEach(function (c) { voir("Course", c.t, c.fait ? "déjà pris" : "à prendre", "", "aller", { page: "courses" }); });
    D.papiers.forEach(function (x) { voir("Papier", x.titre, "Échéance " + dateCourte(x.echeance), "", "editer-papier", { id: x.id }); });
    D.dates.forEach(function (x) { voir("Date", x.titre, dateCourte(prochaineDate(x.date)), "", "editer-date", { id: x.id }); });
    EXT.cherche.forEach(function (f) { f(voir); });
    toutesFiches().forEach(function (x) { voir("Psychologie", x.f.titre, x.c.titre, [x.f.resume, x.f.exemple].concat((x.f.sections || []).map(function (z) { return z.titre + " " + z.texte; })).concat(x.f.aRetenir || []).join(" "), "aller", { page: "fiche", cat: x.c.id, fiche: x.f.id }); });
    (MAN.guides || []).forEach(function (g) { voir("Guide", g.titre, g.sousTitre || "", (g.etapes || []).map(function (e) { return e.titre + " " + e.texte; }).join(" "), "aller", { page: "guide", id: g.id }); });
    return r;
  }
  function resultats(q) {
    if (!String(q || "").trim()) return '<p class="vide">Écris un ou plusieurs mots.</p>';
    var r = chercher(q), h = verrouille() ? '<p class="doux petit">L\'équipe et les comptes rendus ne sont pas fouillés : la partie Manager est fermée.</p>' : "";
    if (!r.length) return h + '<p class="vide">Rien trouvé.</p>';
    h += '<p class="doux petit">' + r.length + " résultat" + (r.length > 1 ? "s" : "") + (r.length > 60 ? " (les 60 premiers)" : "") + '</p><div class="liste">' + r.slice(0, 60).map(function (x) { return '<button class="ligne" data-act="' + x.act + '"' + attrs(x.params) + '><div class="corps"><b>' + esc(x.titre) + '</b><span class="doux petit">' + esc(x.sous) + '</span></div><span class="etiquette neutre">' + esc(x.type) + '</span></button>'; }).join("") + '</div>';
    return h;
  }
  PAGES.rechercher = function (p) {
    var h = entete("Toute l'appli", "Rechercher", {});
    h += '<label class="champ">Ce que tu cherches<input type="search" id="rech" value="' + esc(p.q || "") + '" placeholder="Ex. : assurance" autocomplete="off"></label><div id="rech-res" class="section">' + resultats(p.q) + '</div>';
    return h;
  };

  // ---------- Point du dimanche ----------
  function lundiDe(j) { var d = dateDe(j); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); }
  function listeSimple(l, vide) { return '<div class="liste">' + (l.length ? l.map(function (x) { return '<div class="ligne"><div class="corps"><b>' + esc(x[0]) + '</b>' + (x[1] ? '<span class="doux petit">' + esc(x[1]) + '</span>' : "") + '</div></div>'; }).join("") : '<div class="vide">' + vide + '</div>') + '</div>'; }
  PAGES.bilan = function () {
    var auj = aujourdhui(), lundi = lundiDe(auj), ferme = verrouille();
    var faites = D.taches.filter(function (t) { return t.fait && t.faitLe >= lundi; }).map(function (t) { return [t.titre, dateLongue(t.faitLe)]; });
    D.projets.forEach(function (x) { if (x.statut === "fait" && x.fini >= lundi) faites.push([x.titre, "Projet terminé"]); });
    var retard = D.taches.filter(function (t) { return !t.fait && t.date && t.date < auj; }).map(function (t) { return [t.titre, "Prévu le " + dateCourte(t.date)]; });
    D.papiers.forEach(function (x) { if (x.echeance && x.echeance < auj) retard.push([x.titre, "Échéance du " + dateCourte(x.echeance)]); });
    var promesses = [];
    if (!ferme) D.equipe.forEach(function (p) { (p.promesses || []).forEach(function (q) { if (!q.fait) promesses.push([q.t, "Promis à " + p.nom + (q.d ? " le " + dateCourte(q.d) : "")]); }); var e = entretienDu(p); if (e && e < auj) retard.push(["Entretien : " + p.nom, "À faire depuis le " + dateCourte(e)]); });
    var avances = D.projets.filter(function (x) { return x.statut !== "fait" && x.maj >= lundi; }).map(function (x) { return [x.titre, x.etape ? "Prochaine étape : " + x.etape : ""]; });
    var h = entete("Point du dimanche", "Ma semaine", { lire: true, sous: "Depuis " + dateLongue(lundi) + "." });
    h += '<section class="section"><h2>Fait (' + faites.length + ')</h2>' + listeSimple(faites, "Rien de coché cette semaine.") + '</section>';
    h += '<section class="section"><h2>En retard (' + retard.length + ')</h2>' + listeSimple(retard, "Rien en retard.") + '</section>';
    h += '<section class="section"><h2>Promesses à tenir</h2>' + (ferme ? '<p class="doux">Cachées tant que la partie Manager est fermée.</p><button class="bouton second" data-act="aller" data-page="manager">Ouvrir avec mon code</button>' : listeSimple(promesses, "Aucune promesse en attente.")) + '</section>';
    h += '<section class="section"><h2>Projets avancés</h2>' + listeSimple(avances, "Aucun cette semaine. Un petit pas suffit.") + '</section>';
    var ouvertes = D.taches.filter(function (t) { return !t.fait; }).sort(function (a, b) { return (b.prio ? 1 : 0) - (a.prio ? 1 : 0) || String(a.date || "9").localeCompare(String(b.date || "9")); });
    var suggestions = D.projets.filter(function (x) { return x.statut !== "fait" && x.etape && !(x.etapeTache && trouver(D.taches, x.etapeTache)); });
    h += '<section class="section"><h2>Mes 3 priorités pour la suite</h2><p class="doux">Coche jusqu\'à 3 choses, ou écris-en une nouvelle. Elles iront dans « Mes 3 priorités ».</p><form class="form" data-form="bilan">';
    if (ouvertes.length || suggestions.length) h += '<div class="liste">' + ouvertes.slice(0, 30).map(function (t) { return '<label class="ligne"><input type="checkbox" class="coche" name="p" value="' + t.id + '"' + (t.prio ? " checked" : "") + '><div class="corps"><b>' + esc(t.titre) + '</b>' + (t.date ? '<span class="doux petit">' + dateCourte(t.date) + '</span>' : "") + '</div></label>'; }).join("") + suggestions.slice(0, 10).map(function (x) { return '<label class="ligne"><input type="checkbox" class="coche" name="p" value="projet:' + x.id + '"><div class="corps"><b>' + esc(x.etape) + '</b><span class="doux petit">Étape de « ' + esc(x.titre) + ' »</span></div></label>'; }).join("") + '</div>';
    h += '<label class="champ">Autre chose<input name="neuf" maxlength="140" placeholder="Nouvelle priorité"></label><button class="bouton plein" type="submit">Garder ces priorités</button></form></section>';
    return h;
  };
  function garderPriorites(f) {
    var choix = $$('input[name="p"]:checked', f).map(function (c) { return c.value; }), neuf = f.neuf.value.trim();
    if (choix.length + (neuf ? 1 : 0) > 3) { toast("3 priorités maximum : décoche-en une."); return; }
    if (!choix.length && !neuf) { toast("Choisis au moins une priorité."); return; }
    D.taches.forEach(function (t) { if (!t.fait) t.prio = false; });
    choix.forEach(function (v) {
      if (v.indexOf("projet:") === 0) { var x = trouver(D.projets, v.slice(7)); if (x) tacheDepuisProjet(x).prio = true; }
      else { var t = trouver(D.taches, v); if (t) t.prio = true; }
    });
    if (neuf) D.taches.push({ id: id(), titre: neuf, cat: "Perso", date: "", prio: true, fait: false });
    sauver(); toast("Priorités gardées."); aller("accueil");
  }
  function tacheDepuisProjet(x) {
    var t = x.etapeTache && trouver(D.taches, x.etapeTache); if (t && !t.fait) return t;
    t = { id: id(), titre: x.etape, cat: x.cat === "Famille" || x.cat === "Travail" ? x.cat : "Perso", date: x.etapeDate || "", prio: false, fait: false, projet: x.id };
    D.taches.push(t); x.etapeTache = t.id; x.maj = aujourdhui(); return t;
  }

  // ---------- Manager ----------
  PAGES.manager = function () {
    var h = entete("Espace travail", "Manager", {});
    h += '<section class="section"><div class="section-tete"><h2>Mon équipe</h2><button class="retour" data-act="ajouter-personne">' + I.plus + 'Ajouter</button></div><div class="liste">';
    if (!D.equipe.length) h += '<div class="vide">Ajoute les personnes de ton équipe (un prénom ou un repère suffit) pour suivre leur moral, tes promesses et les entretiens.</div>';
    D.equipe.forEach(function (p) {
      var du = entretienDu(p); var info = du && du < aujourdhui() ? '<span class="etiquette alerte">Entretien en retard</span>' : p.etat === "baisse" ? '<span class="etiquette alerte">Moral en baisse</span>' : p.prochain && joursAvant(p.prochain) >= 0 ? '<span class="doux petit">Entretien ' + dateCourte(p.prochain) + '</span>' : (p.promesses || []).some(function (x) { return !x.fait; }) ? '<span class="doux petit">Promesse à tenir</span>' : "";
      h += '<button class="ligne" data-act="aller" data-page="personne" data-id="' + p.id + '"><span class="rond" style="flex-shrink:0;color:var(--accent);background:var(--bord)">' + esc((p.nom || "?").charAt(0).toUpperCase()) + '</span><div class="corps"><b>' + esc(p.nom) + '</b>' + (p.role ? '<span class="doux petit">' + esc(p.role) + '</span>' : "") + '</div>' + info + '</button>';
    });
    h += '</div></section>';
    h += '<section class="section"><h2>Outils rapides</h2><div class="grille2">';
    MAN.guides.forEach(function (g) { h += '<button class="tuile" data-act="aller" data-page="guide" data-id="' + esc(g.id) + '"><b>' + esc(g.titre) + '</b><span>' + esc(g.sousTitre || "") + '</span></button>'; });
    h += '</div></section>';
    h += '<section class="section"><h2>Organisation</h2><div class="grille2">' + tuile("cr", "note", "Comptes rendus", D.cr.length + " enregistré" + (D.cr.length > 1 ? "s" : "") + " · dictée possible") + tuile("processus", "engrenage", "Processus", "Expédition, fabrication, conformité…") + tuile("psy", "cerveau", "Psychologie", "Biais, motivation, adhésion") + '</div></section>';
    var fj = ficheDuJour();
    if (fj) h += '<button class="carte accent" style="text-align:left;color:inherit;font:inherit" data-act="aller" data-page="fiche" data-cat="' + esc(fj.c.id) + '" data-fiche="' + esc(fj.f.id) + '"><span class="surtitre">Fiche psychologie du jour</span><h3>' + esc(fj.f.titre) + '</h3><p class="doux">' + esc(fj.f.resume) + '</p><span style="color:var(--accent);font-weight:700;font-size:14px">Lire la fiche complète</span></button>';
    return h;
  };
  var ETATS = { bien: "Ça va bien", moyen: "Moyen", baisse: "Moral en baisse" };
  PAGES.personne = function (p) {
    var x = trouver(D.equipe, p.id); if (!x) return PAGES.manager();
    var h = entete("Mon équipe", x.nom, { sous: x.role ? esc(x.role) : "" });
    h += '<form class="carte form" data-form="personne" data-id="' + x.id + '"><div class="ligne-champs"><label class="champ">Nom ou repère<input name="nom" value="' + esc(x.nom) + '" required maxlength="60"></label><label class="champ">Poste<input name="role" value="' + esc(x.role || "") + '" maxlength="60"></label></div><div class="ligne-champs"><label class="champ">Moral<select name="etat">' + Object.keys(ETATS).map(function (k) { return '<option value="' + k + '"' + (x.etat === k ? " selected" : "") + '>' + ETATS[k] + '</option>'; }).join("") + '</select></label><label class="champ">Prochain entretien<input type="date" name="prochain" value="' + esc(x.prochain || "") + '"></label></div><label class="champ">Rythme des entretiens<select name="rythme">' + RYTHMES.map(function (o) { return '<option value="' + o[0] + '"' + ((x.rythme || "") === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></label><button class="bouton" type="submit">Enregistrer</button></form>';
    var du = entretienDu(x);
    h += '<div class="carte"><p class="doux">' + (x.dernier ? "Dernier entretien : " + dateLongue(x.dernier) + "." : "Aucun entretien noté.") + (du ? du < aujourdhui() ? ' <b style="color:var(--alerte)">En retard depuis le ' + dateCourte(du) + ".</b>" : " À faire avant le " + dateCourte(du) + "." : "") + '</p><button class="bouton second" data-act="entretien-fait" data-id="' + x.id + '">Entretien fait aujourd\'hui</button></div>';
    h += '<div class="boutons"><button class="bouton second" data-act="aller" data-page="guide" data-id="entretien" data-personne="' + x.id + '">Préparer l\'entretien</button>' + (x.etat === "baisse" ? '<button class="bouton second" data-act="aller" data-page="guide" data-id="remotiver" data-personne="' + x.id + '">Le remotiver</button>' : "") + '</div>';
    h += '<section class="section"><h2>Mes promesses</h2><div class="liste">';
    (x.promesses || []).forEach(function (q, i) { h += '<label class="ligne"><input type="checkbox" class="coche" data-act="promesse" data-id="' + x.id + '" data-i="' + i + '"' + (q.fait ? " checked" : "") + '><div class="corps"><b style="' + (q.fait ? "text-decoration:line-through;color:var(--doux)" : "") + '">' + esc(q.t) + '</b></div><button class="rond" data-act="promesse-suppr" data-id="' + x.id + '" data-i="' + i + '" aria-label="Supprimer la promesse">' + I.poubelle + '</button></label>'; });
    if (!(x.promesses || []).length) h += '<div class="vide">Note ce que tu lui as promis : tenir parole construit la confiance.</div>';
    h += '</div><form class="boutons" data-form="promesse" data-id="' + x.id + '"><input name="t" placeholder="Nouvelle promesse" required maxlength="140" style="flex:1 1 180px"><button class="bouton" type="submit" style="flex:0 0 auto">Ajouter</button></form></section>';
    h += '<section class="section"><h2>Notes de suivi</h2><form class="form" data-form="note-personne" data-id="' + x.id + '"><textarea name="t" placeholder="Ce que tu as observé, ce qu\'il t\'a dit…" required></textarea><div class="boutons"><button class="bouton" type="submit">Ajouter la note</button><button class="bouton discret" type="button" data-act="dicter-champ" data-cible="t">' + I.micro + 'Dicter</button></div></form>';
    (x.notes || []).map(function (n, i) { return { n: n, i: i }; }).reverse().forEach(function (o) { h += '<div class="carte"><div class="section-tete"><span class="doux petit">' + dateLongue(o.n.d) + '</span><button class="rond" data-act="note-suppr" data-id="' + x.id + '" data-i="' + o.i + '" aria-label="Supprimer la note">' + I.poubelle + '</button></div><p style="white-space:pre-wrap">' + esc(o.n.t) + '</p></div>'; });
    var ent = D.notesGuides.filter(function (n) { return n.personne === x.id; });
    if (ent.length) { h += '<h2>Entretiens préparés</h2>'; ent.slice().reverse().forEach(function (n) { h += '<div class="carte"><span class="doux petit">' + dateLongue(n.d) + ' · ' + esc(n.guideTitre) + '</span><p style="white-space:pre-wrap">' + esc(n.t) + '</p></div>'; }); }
    h += '</section><button class="bouton danger" data-act="suppr" data-liste="equipe" data-id="' + x.id + '" data-retour="1">' + I.poubelle + 'Retirer de l\'équipe</button>';
    return h;
  };
  PAGES.guide = function (p) {
    var g = MAN.guides.filter(function (x) { return x.id === p.id; })[0]; if (!g) return PAGES.manager();
    var pers = p.personne ? trouver(D.equipe, p.personne) : null;
    var h = entete("Guide manager", g.titre, { lire: true, sous: esc(g.sousTitre || "") + (pers ? " · pour " + esc(pers.nom) : "") });
    (g.etapes || []).forEach(function (e, i) {
      h += '<div class="carte"><span class="surtitre">Étape ' + (i + 1) + '</span><h3>' + esc(String(e.titre).replace(/^\d+[.)]\s*/, "")) + '</h3><p>' + esc(e.texte) + '</p>';
      (e.questions || []).forEach(function (q) { h += '<div class="question">« ' + esc(q) + ' »</div>'; });
      h += '</div>';
    });
    if ((g.pieges || []).length) h += '<div class="carte"><h3 style="color:var(--alerte)">Pièges à éviter</h3><ul style="margin:0;padding-left:20px;line-height:1.5">' + g.pieges.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></div>';
    if (g.aRetenir) h += '<div class="carte accent"><span class="surtitre">À retenir</span><p>' + esc(g.aRetenir) + '</p></div>';
    h += '<section class="section"><h2>Mes notes</h2><form class="form" data-form="note-guide" data-guide="' + esc(g.id) + '" data-personne="' + esc(p.personne || "") + '"><textarea name="t" placeholder="Ce que tu veux dire, les faits, l\'objectif de l\'échange…" required></textarea><div class="boutons"><button class="bouton" type="submit">' + I.sauve + 'Enregistrer mes notes</button><button class="bouton discret" type="button" data-act="dicter-champ" data-cible="t">' + I.micro + 'Dicter</button></div></form>';
    D.notesGuides.filter(function (n) { return n.guide === g.id && (!p.personne || n.personne === p.personne); }).slice().reverse().forEach(function (n) {
      var pp = n.personne ? trouver(D.equipe, n.personne) : null;
      h += '<div class="carte"><div class="section-tete"><span class="doux petit">' + dateLongue(n.d) + (pp ? " · " + esc(pp.nom) : "") + '</span><button class="rond" data-act="suppr" data-liste="notesGuides" data-id="' + n.id + '" aria-label="Supprimer la note">' + I.poubelle + '</button></div><p style="white-space:pre-wrap">' + esc(n.t) + '</p></div>';
    });
    return h + '</section>';
  };

  // ---------- Comptes rendus ----------
  PAGES.cr = function (p) {
    var tri = p.tri || "date";
    var l = D.cr.slice().sort(function (a, b) { return tri === "titre" ? a.titre.localeCompare(b.titre) : String(b.date).localeCompare(String(a.date)); });
    var h = entete("Manager", "Comptes rendus", { sous: "Réunions : présents, décisions, actions avec qui et quand." });
    h += '<button class="bouton plein" data-act="aller" data-page="crEdit">' + I.plus + 'Nouveau compte rendu</button>';
    if (l.length > 1) h += '<div class="segments"><button data-act="tri" data-page-tri="cr" data-v="date" class="' + (tri === "date" ? "actif" : "") + '">Trier par date</button><button data-act="tri" data-page-tri="cr" data-v="titre" class="' + (tri === "titre" ? "actif" : "") + '">Trier par titre</button></div>';
    if (!l.length) h += '<p class="vide">Aucun compte rendu pour l\'instant.</p>';
    h += '<div class="liste">' + l.map(function (c) { var ouv = (c.actions || []).filter(function (a) { return !a.fait; }).length; return '<button class="ligne" data-act="aller" data-page="crEdit" data-id="' + c.id + '"><div class="corps"><b>' + esc(c.titre) + '</b><span class="doux petit">' + dateLongue(c.date) + '</span></div>' + (ouv ? '<span class="etiquette alerte">' + ouv + ' action' + (ouv > 1 ? "s" : "") + '</span>' : "") + '</button>'; }).join("") + '</div>';
    return h;
  };
  PAGES.crEdit = function (p) {
    var c = p.id ? trouver(D.cr, p.id) : null;
    var v = c || { titre: "", date: aujourdhui(), presents: "", texte: "", decisions: "", actions: [] };
    var h = entete("Compte rendu", c ? c.titre : "Nouveau compte rendu", { lire: !!c });
    h += '<form class="form" data-form="cr" data-id="' + (c ? c.id : "") + '"><div class="ligne-champs"><label class="champ">Titre<input name="titre" value="' + esc(v.titre) + '" required maxlength="100" placeholder="Ex. : point hebdo"></label><label class="champ">Date<input type="date" name="date" value="' + esc(v.date) + '"></label></div><label class="champ">Présents<input name="presents" value="' + esc(v.presents) + '" maxlength="300"></label><label class="champ">Ce qui s\'est dit<textarea name="texte" rows="6">' + esc(v.texte) + '</textarea></label><button class="bouton discret" type="button" data-act="dicter-champ" data-cible="texte">' + I.micro + 'Dicter dans « Ce qui s\'est dit »</button><label class="champ">Décisions prises<textarea name="decisions" rows="3">' + esc(v.decisions) + '</textarea></label>';
    h += '<div class="section"><h2>Actions</h2><div class="liste">';
    (v.actions || []).forEach(function (a, i) { h += '<label class="ligne"><input type="checkbox" class="coche" data-act="cr-action" data-id="' + (c ? c.id : "") + '" data-i="' + i + '"' + (a.fait ? " checked" : "") + '><div class="corps"><b style="' + (a.fait ? "text-decoration:line-through;color:var(--doux)" : "") + '">' + esc(a.t) + '</b><span class="doux petit">' + esc(a.qui || "Qui ?") + (a.quand ? " · pour le " + dateCourte(a.quand) : "") + '</span></div></label>'; });
    if (!(v.actions || []).length) h += '<div class="vide">Une action = quoi, qui, pour quand.</div>';
    h += '</div><div class="carte form"><label class="champ">Nouvelle action<input name="a_t" maxlength="140" placeholder="Quoi ?"></label><div class="ligne-champs"><label class="champ">Qui<input name="a_qui" maxlength="60"></label><label class="champ">Pour le<input type="date" name="a_quand"></label></div><button class="bouton second" type="button" data-act="cr-ajout-action">' + I.plus + 'Ajouter l\'action</button></div></div>';
    h += '<button class="bouton plein" type="submit">' + I.sauve + 'Enregistrer le compte rendu</button></form>';
    if (c) h += '<div class="boutons"><button class="bouton discret" data-act="partager-cr" data-id="' + c.id + '">Partager</button><button class="bouton danger" data-act="suppr" data-liste="cr" data-id="' + c.id + '" data-retour="1">' + I.poubelle + 'Supprimer</button></div>';
    return h;
  };
  function texteCR(c) {
    var t = c.titre + " — " + dateLongue(c.date) + "\n";
    if (c.presents) t += "Présents : " + c.presents + "\n";
    if (c.texte) t += "\n" + c.texte + "\n";
    if (c.decisions) t += "\nDécisions :\n" + c.decisions + "\n";
    if ((c.actions || []).length) t += "\nActions :\n" + c.actions.map(function (a) { return "- " + a.t + (a.qui ? " (" + a.qui + ")" : "") + (a.quand ? " pour le " + dateCourte(a.quand) : "") + (a.fait ? " — fait" : ""); }).join("\n");
    return t;
  }

  // ---------- Processus ----------
  PAGES.processus = function () {
    var h = entete("Organisation", "Processus", { sous: "Pars d'un modèle ou crée le tien, puis coche chaque étape." });
    h += '<section class="section"><div class="section-tete"><h2>Mes processus</h2><button class="retour" data-act="processus-vide">' + I.plus + 'Créer</button></div><div class="liste">';
    if (!D.processus.length) h += '<div class="vide">Aucun processus en cours. Choisis un modèle ci-dessous.</div>';
    D.processus.forEach(function (x) { var f = x.etapes.filter(function (e) { return e.fait; }).length; h += '<button class="ligne" data-act="aller" data-page="processusEdit" data-id="' + x.id + '"><div class="corps"><b>' + esc(x.titre) + '</b><span class="doux petit">' + esc(x.domaine || "") + ' · ' + f + "/" + x.etapes.length + ' étapes</span><div class="progression"><div style="width:' + (x.etapes.length ? Math.round(100 * f / x.etapes.length) : 0) + '%"></div></div></div></button>'; });
    h += '</div></section><section class="section"><h2>Modèles</h2><div class="grille2">';
    PROC.forEach(function (m) { h += '<button class="tuile" data-act="aller" data-page="processusModele" data-id="' + esc(m.id) + '"><b>' + esc(m.titre) + '</b><span>' + esc(m.domaine) + ' · ' + m.etapes.length + ' étapes</span></button>'; });
    return h + '</div></section>';
  };
  PAGES.processusModele = function (p) {
    var m = PROC.filter(function (x) { return x.id === p.id; })[0]; if (!m) return PAGES.processus();
    var h = entete(m.domaine, m.titre, { lire: true, sous: esc(m.description) });
    h += '<button class="bouton plein" data-act="processus-depuis" data-id="' + esc(m.id) + '">' + I.plus + 'Utiliser ce modèle</button>';
    m.etapes.forEach(function (e, i) { h += '<div class="carte"><span class="surtitre">Étape ' + (i + 1) + '</span><h3>' + esc(e.titre) + '</h3><p>' + esc(e.detail) + '</p>' + (e.controle ? '<p class="doux"><b style="color:var(--texte)">Contrôle :</b> ' + esc(e.controle) + '</p>' : "") + '</div>'; });
    return h;
  };
  PAGES.processusEdit = function (p) {
    var x = trouver(D.processus, p.id); if (!x) return PAGES.processus();
    var f = x.etapes.filter(function (e) { return e.fait; }).length;
    var h = entete(x.domaine || "Processus", x.titre, { lire: true, sous: f + " / " + x.etapes.length + " étapes faites" });
    h += '<div class="progression"><div style="width:' + (x.etapes.length ? Math.round(100 * f / x.etapes.length) : 0) + '%"></div></div>';
    x.etapes.forEach(function (e, i) {
      h += '<div class="tache' + (e.fait ? " faite" : "") + '" style="align-items:flex-start"><input type="checkbox" class="coche" data-act="etape" data-id="' + x.id + '" data-i="' + i + '"' + (e.fait ? " checked" : "") + ' aria-label="Étape faite"><div class="corps"><b>' + (i + 1) + ". " + esc(e.titre) + '</b>' + (e.detail ? '<span class="doux">' + esc(e.detail) + '</span>' : "") + (e.controle ? '<span class="doux petit"><b style="color:var(--texte);font-size:12px">Contrôle :</b> ' + esc(e.controle) + '</span>' : "") + '</div><button class="rond" data-act="etape-suppr" data-id="' + x.id + '" data-i="' + i + '" aria-label="Supprimer l\'étape">' + I.poubelle + '</button></div>';
    });
    h += '<form class="carte form" data-form="etape" data-id="' + x.id + '"><label class="champ">Ajouter une étape<input name="titre" required maxlength="120"></label><label class="champ">Détail<input name="detail" maxlength="300"></label><label class="champ">Contrôle avant de passer à la suite<input name="controle" maxlength="200"></label><button class="bouton second" type="submit">' + I.plus + 'Ajouter</button></form>';
    h += '<form class="carte form" data-form="processus-titre" data-id="' + x.id + '"><label class="champ">Nom du processus<input name="titre" value="' + esc(x.titre) + '" required maxlength="100"></label><button class="bouton discret" type="submit">Renommer</button></form>';
    h += '<div class="boutons"><button class="bouton discret" data-act="processus-raz" data-id="' + x.id + '">' + I.maj + 'Tout décocher</button><button class="bouton danger" data-act="suppr" data-liste="processus" data-id="' + x.id + '" data-retour="1">' + I.poubelle + 'Supprimer</button></div>';
    return h;
  };

  // ---------- Psychologie ----------
  PAGES.psy = function () {
    var h = entete("Comprendre", "Psychologie", { sous: "Comment on fonctionne, pourquoi, et comment s'en servir au travail comme à la maison." });
    h += '<div class="liste">';
    PSY.categories.forEach(function (c) { h += '<button class="ligne" data-act="aller" data-page="psyCat" data-cat="' + esc(c.id) + '"><div class="corps"><b>' + esc(c.titre) + '</b><span class="doux petit">' + esc(c.intro || "") + ' · ' + (c.fiches || []).length + ' fiches</span></div></button>'; });
    h += '</div>';
    var fav = toutesFiches().filter(function (x) { return D.favoris.indexOf(x.c.id + "/" + x.f.id) >= 0; });
    if (fav.length) { h += '<section class="section"><h2>Mes fiches gardées</h2><div class="liste">' + fav.map(function (x) { return '<button class="ligne" data-act="aller" data-page="fiche" data-cat="' + esc(x.c.id) + '" data-fiche="' + esc(x.f.id) + '"><span class="etoile" style="width:20px">' + I.etoile + '</span><div class="corps"><b>' + esc(x.f.titre) + '</b></div></button>'; }).join("") + '</div></section>'; }
    return h;
  };
  PAGES.psyCat = function (p) {
    var c = PSY.categories.filter(function (x) { return x.id === p.cat; })[0]; if (!c) return PAGES.psy();
    var h = entete("Psychologie", c.titre, { sous: esc(c.intro || "") });
    h += '<div class="liste">' + (c.fiches || []).map(function (f) { return '<button class="ligne" data-act="aller" data-page="fiche" data-cat="' + esc(c.id) + '" data-fiche="' + esc(f.id) + '"><div class="corps"><b>' + esc(f.titre) + '</b><span class="doux petit">' + esc(f.resume) + '</span></div></button>'; }).join("") + '</div>';
    return h;
  };
  PAGES.fiche = function (p) {
    var c = PSY.categories.filter(function (x) { return x.id === p.cat; })[0];
    var f = c && (c.fiches || []).filter(function (x) { return x.id === p.fiche; })[0];
    if (!f) return PAGES.psy();
    var cle = c.id + "/" + f.id, gardee = D.favoris.indexOf(cle) >= 0;
    var h = entete(c.titre, f.titre, { lire: true });
    h += '<div class="fiche-texte"><p style="font-size:17px">' + esc(f.resume) + '</p>';
    (f.sections || []).forEach(function (s) { h += '<div class="carte"><h3>' + esc(s.titre) + '</h3><p>' + esc(s.texte) + '</p></div>'; });
    if (f.exemple) h += '<div class="carte"><h3>Exemple</h3><p>' + esc(f.exemple) + '</p></div>';
    if ((f.aRetenir || []).length) h += '<div class="carte accent"><h3>À retenir</h3><ul>' + f.aRetenir.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></div>';
    if ((f.sources || []).length) h += '<p class="doux petit">Pour aller plus loin : ' + f.sources.map(esc).join(" ; ") + '</p>';
    h += '</div><button class="bouton ' + (gardee ? "discret" : "second") + '" data-act="favori" data-cle="' + esc(cle) + '">' + I.etoile + (gardee ? "Retirer de mes fiches" : "Garder cette fiche") + '</button>';
    return h;
  };

  // ---------- Projets ----------
  var CATS_PROJETS = ["Famille", "Aventure", "Apprendre", "Travail", "Santé", "Transmettre", "Maison", "Perso"];
  PAGES.projets = function (p) {
    var filtre = p.filtre || "essentiel";
    var faits = D.projets.filter(function (x) { return x.statut === "fait"; }), afaire = D.projets.filter(function (x) { return x.statut !== "fait"; });
    var ess = afaire.filter(function (x) { return x.essentiel; });
    var l = filtre === "faits" ? faits : filtre === "afaire" ? afaire : ess;
    var tri = p.tri || "titre";
    l = l.slice().sort(function (a, b) { if (tri === "cout") return num(a.cout) - num(b.cout); if (tri === "age") return (num(a.ageLimite) || 999) - (num(b.ageLimite) || 999); return a.titre.localeCompare(b.titre); });
    var h = entete("Ma liste de vie", "Mes projets", { sous: "Ce que tu as déjà fait, ce que tu veux faire, et ce qui compte vraiment." });
    h += '<div class="grille3"><div class="chiffre"><b style="color:var(--accent)">' + faits.length + '</b><span>Faits</span></div><div class="chiffre"><b>' + afaire.length + '</b><span>À faire</span></div><div class="chiffre"><b style="color:var(--acier)">' + ess.length + '</b><span>Essentiels</span></div></div>';
    h += '<div class="segments"><button data-act="filtre-projets" data-v="essentiel" class="' + (filtre === "essentiel" ? "actif" : "") + '">Ce qui compte</button><button data-act="filtre-projets" data-v="afaire" class="' + (filtre === "afaire" ? "actif" : "") + '">À faire</button><button data-act="filtre-projets" data-v="faits" class="' + (filtre === "faits" ? "actif" : "") + '">Faits</button></div>';
    if (l.length > 1) h += '<label class="champ">Trier<select data-act="tri-projets"><option value="titre"' + (tri === "titre" ? " selected" : "") + '>Par nom</option><option value="cout"' + (tri === "cout" ? " selected" : "") + '>Par coût</option><option value="age"' + (tri === "age" ? " selected" : "") + '>Par âge limite</option></select></label>';
    if (!l.length) h += '<div class="carte tirets"><p class="doux">' + (filtre === "essentiel" ? "Marque quelques projets comme « essentiels » : ceux que tu ne veux surtout pas manquer. Pas besoin de tout faire, juste l'important." : filtre === "faits" ? "Ajoute aussi ce que tu as déjà accompli : c'est bon de voir le chemin parcouru." : "Aucun projet pour l'instant.") + '</p></div>';
    l.forEach(function (x) { h += carteProjet(x); });
    h += '<div class="boutons"><button class="bouton ajout" data-act="aller" data-page="projetEdit">' + I.plus + 'Ajouter un projet</button><button class="bouton discret" data-act="aller" data-page="idees">' + I.ampoule + 'Idées</button></div>';
    return h;
  };
  function carteProjet(x) {
    return '<button class="carte" style="text-align:left;color:inherit;font:inherit" data-act="aller" data-page="projetEdit" data-id="' + x.id + '"><div class="section-tete" style="flex-wrap:nowrap"><h3 style="font-size:17px">' + (x.essentiel ? '<span class="etoile" style="display:inline-block;width:18px;vertical-align:-2px">' + I.etoile + '</span> ' : "") + esc(x.titre) + '</h3>' + etiquetteCat(x.cat || "Perso") + '</div><div class="grille3 petit doux"><span>Durée<br><b style="color:var(--texte);font-size:13px">' + esc(x.duree || "À compléter") + '</b></span><span>Coût<br><b style="color:var(--texte);font-size:13px">' + esc(x.cout ? (isNaN(num(x.cout)) || !/\d/.test(x.cout) ? x.cout : euros(num(x.cout))) : "À compléter") + '</b></span><span>Âge limite<br><b style="color:var(--texte);font-size:13px">' + esc(x.ageLimite ? x.ageLimite + (/\d$/.test(x.ageLimite) ? " ans" : "") : "Aucun") + '</b></span></div>' + (x.statut === "fait" && x.fini ? '<span class="doux petit">Fait le ' + dateCourte(x.fini) + '</span>' : "") + (x.statut !== "fait" && x.etape ? '<span class="doux"><b style="color:var(--texte)">Prochaine étape :</b> ' + esc(x.etape) + (x.etapeDate ? " · " + dateCourte(x.etapeDate) : "") + (etapeFaite(x) ? " (faite)" : "") + '</span>' : "") + '</button>' + (x.statut !== "fait" && x.etape && !etapeFaite(x) ? '<button class="bouton discret" data-act="projet-tache" data-id="' + x.id + '">En faire une tâche</button>' : "");
  }
  PAGES.projetEdit = function (p) {
    var x = p.id ? trouver(D.projets, p.id) : null;
    var v = x || { titre: p.titre || "", cat: p.cat || "Famille", duree: "", cout: "", ageLimite: "", lien: "", notes: p.desc || "", essentiel: false, statut: p.statut || "afaire", etapes: [] };
    var h = entete("Mes projets", x ? x.titre : "Nouveau projet", {});
    h += '<form class="form" data-form="projet" data-id="' + (x ? x.id : "") + '"><label class="champ">Projet<input name="titre" value="' + esc(v.titre) + '" required maxlength="120"></label><div class="ligne-champs"><label class="champ">Catégorie<select name="cat">' + CATS_PROJETS.map(function (c) { return '<option' + (v.cat === c ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select></label><label class="champ">Où j\'en suis<select name="statut"><option value="afaire"' + (v.statut !== "fait" ? " selected" : "") + '>À faire</option><option value="fait"' + (v.statut === "fait" ? " selected" : "") + '>Déjà fait</option></select></label></div><div class="ligne-champs"><label class="champ">Temps nécessaire<input name="duree" value="' + esc(v.duree) + '" maxlength="40" placeholder="Ex. : 2 semaines"></label><label class="champ">Coût (€)<input name="cout" value="' + esc(v.cout) + '" maxlength="30" inputmode="decimal" placeholder="Ex. : 1500"></label></div><div class="ligne-champs"><label class="champ">Jusqu\'à quel âge<input name="ageLimite" value="' + esc(v.ageLimite) + '" maxlength="20" inputmode="numeric" placeholder="Vide = aucun"></label><label class="champ">Lien utile<input name="lien" inputmode="url" value="' + esc(v.lien) + '" maxlength="400" placeholder="https://…"></label></div><div class="ligne-champs"><label class="champ">Prochaine étape<input name="etape" value="' + esc(v.etape || "") + '" maxlength="140" placeholder="Le petit pas suivant"></label><label class="champ">Pour le<input type="date" name="etapeDate" value="' + esc(v.etapeDate || "") + '"></label></div>' + (x && x.etape && etapeFaite(x) ? '<p class="doux petit">Cette étape est faite : écris la suivante.</p>' : "") + '<label class="champ">Notes, étapes, idées<textarea name="notes">' + esc(v.notes) + '</textarea></label><label class="bascule"><input type="checkbox" name="essentiel"' + (v.essentiel ? " checked" : "") + '>Essentiel : je ne veux surtout pas le manquer</label><button class="bouton plein" type="submit">' + I.sauve + 'Enregistrer</button></form>';
    if (x && x.lien) h += '<button class="bouton second" data-act="ouvrir" data-url="' + esc(x.lien) + '">' + I.lien + 'Ouvrir le lien</button>';
    if (x && x.etape && x.statut !== "fait" && !etapeFaite(x)) h += '<button class="bouton second" data-act="projet-tache" data-id="' + x.id + '">En faire une tâche</button>';
    if (x) h += '<div class="boutons">' + (x.statut !== "fait" ? '<button class="bouton second" data-act="projet-fait" data-id="' + x.id + '">C\'est fait !</button>' : "") + '<button class="bouton danger" data-act="suppr" data-liste="projets" data-id="' + x.id + '" data-retour="1">' + I.poubelle + 'Supprimer</button></div>';
    return h;
  };
  PAGES.idees = function (p) {
    var cat = p.cat || "";
    var l = IDEES.filter(function (x) { return !cat || x.categorie === cat; });
    var cats = []; IDEES.forEach(function (x) { if (cats.indexOf(x.categorie) < 0) cats.push(x.categorie); });
    var h = entete("Mes projets", "Idées de projets", { sous: "Touche une idée pour l'ajouter, puis complète durée, coût et âge." });
    h += '<label class="champ">Catégorie<select data-act="cat-idees"><option value="">Toutes</option>' + cats.map(function (c) { return '<option' + (c === cat ? " selected" : "") + '>' + esc(c) + '</option>'; }).join("") + '</select></label><div class="liste">';
    l.forEach(function (x) { var dej = D.projets.filter(function (q) { return q.titre === x.titre; })[0], deja = !!dej; h += '<button class="ligne" data-act="aller" data-page="projetEdit"' + (dej ? ' data-id="' + dej.id + '"' : "") + ' data-titre="' + esc(x.titre) + '" data-cat="' + esc(x.categorie) + '" data-desc="' + esc(x.description) + '"><div class="corps"><b>' + esc(x.titre) + '</b><span class="doux petit">' + esc(x.description) + '</span></div>' + (deja ? '<span class="etiquette neutre">Déjà</span>' : '<span class="etiquette">' + esc(x.categorie) + '</span>') + '</button>'; });
    return h + '</div>';
  };

  // ---------- Foyer ----------
  PAGES.foyer = function () {
    var c = D.courses.filter(function (x) { return !x.fait; }).length;
    var h = entete("La maison", "Foyer", { sous: "Organisation de la famille, sans se prendre la tête." });
    h += '<div class="grille2">' + tuile("courses", "panier", "Courses", c + " article" + (c > 1 ? "s" : "") + " à prendre") + tuile("repas", "assiette", "Repas de la semaine", "Idées et menu") + tuile("budget", "euro", "Budget", "Entrées et dépenses du mois") + tuile("activites", "ballon", "Activités enfants", "Par âge, durée et coût") + tuile("papiers", "dossier", "Papiers et échéances", "Ne rien laisser expirer") + tuile("dates", "cadeau", "Dates à ne pas rater", "Anniversaires, fêtes") + '</div>';
    h += '<div class="carte tirets"><p class="doux"><b style="color:var(--texte)">Idée du jour :</b> ' + esc(activiteDuJour()) + '</p></div>';
    return h;
  };
  function activiteDuJour() { if (!ACT.length) return ""; var d = new Date(); var n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); var a = ACT[n % ACT.length]; return a.titre + " — " + a.description; }
  PAGES.courses = function () {
    var h = entete("Foyer", "Courses", {});
    h += '<form class="boutons" data-form="course"><input name="t" placeholder="Ajouter un article" required maxlength="80" style="flex:1 1 160px"><button class="bouton" type="submit" style="flex:0 0 auto">Ajouter</button></form><button class="bouton discret" data-act="dicter-course">' + I.micro + 'Dicter la liste (« pain, lait, œufs »)</button>';
    var l = D.courses.slice().sort(function (a, b) { return (a.fait ? 1 : 0) - (b.fait ? 1 : 0); });
    h += '<div class="liste">' + (l.length ? l.map(function (x) { return '<label class="ligne"><input type="checkbox" class="coche" data-act="course" data-id="' + x.id + '"' + (x.fait ? " checked" : "") + '><div class="corps"><b style="' + (x.fait ? "text-decoration:line-through;color:var(--doux)" : "") + '">' + esc(x.t) + '</b></div><button class="rond" type="button" data-act="course-suppr" data-id="' + x.id + '" aria-label="Supprimer l\'article">' + I.poubelle + '</button></label>'; }).join("") : '<div class="vide">Liste vide.</div>') + '</div>';
    if (D.courses.some(function (x) { return x.fait; })) h += '<button class="bouton danger" data-act="courses-vider">Retirer les articles pris</button>';
    if (D.courses.length) h += '<button class="bouton discret" data-act="partager-courses">Partager la liste</button>';
    h += '<section class="section"><h2>Faire livrer ou préparer les courses</h2><div class="grille2">' + DRIVES.map(function (x) { return '<button class="tuile" data-act="drive" data-url="' + esc(x[1]) + '" style="min-height:60px"><b>' + esc(x[0]) + '</b><span>Drive ou livraison</span></button>'; }).join("") + '</div><p class="doux petit">Astuce : « Partager la liste » puis colle-la dans la recherche du site.</p></section>';
    return h;
  };
  var JSEM = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  var SERVICES = [
    { id: "ubereats", nom: "Uber Eats", paquets: "com.ubercab.eats", site: "https://www.ubereats.com/fr" },
    { id: "deliveroo", nom: "Deliveroo", paquets: "com.deliveroo.orderapp", site: "https://deliveroo.fr/fr/" },
    { id: "justeat", nom: "Just Eat", paquets: "", site: "https://www.just-eat.fr/" }
  ];
  var DRIVES = [["Carrefour", "https://www.carrefour.fr/"], ["E.Leclerc Drive", "https://www.leclercdrive.fr/"], ["Auchan", "https://www.auchan.fr/"], ["Intermarché", "https://www.intermarche.com/"]];
  function service(i) { for (var k = 0; k < SERVICES.length; k++) if (SERVICES[k].id === i) return SERVICES[k]; return null; }
  function ouvrirService(i) { var sv = service(i); if (!sv) return; if (N && N.ouvrirAppli) N.ouvrirAppli(sv.paquets, sv.site); else ouvrirLien(sv.site); }
  PAGES.repas = function () {
    var h = entete("Foyer", "Repas de la semaine", { sous: "Cuisiné ou livré : tout au même endroit." });
    h += '<section class="section"><h2>Commander un repas</h2><div class="grille3">' + SERVICES.map(function (sv) { return '<button class="tuile" data-act="service" data-id="' + sv.id + '" style="min-height:64px;align-items:center;justify-content:center;text-align:center"><b>' + esc(sv.nom) + '</b></button>'; }).join("") + '</div><p class="doux petit">Ouvre l\'appli du service si elle est sur le téléphone, sinon son site. La commande et le paiement se font chez le service.</p></section>';
    h += '<section class="section"><div class="section-tete"><h2>Mes restaurants</h2><button class="retour" data-act="resto-ajout">' + I.plus + 'Ajouter</button></div><div class="liste">';
    if (!D.restos.length) h += '<div class="vide">Garde ici tes restaurants habituels avec le plat que tu prends : une touche pour recommander.</div>';
    D.restos.forEach(function (r) { var sv = service(r.service); h += '<div class="ligne"><div class="corps"><b>' + esc(r.nom) + '</b><span class="doux petit">' + esc([sv ? sv.nom : "", r.plat, r.prix ? euros(r.prix) : ""].filter(Boolean).join(" · ")) + '</span></div><button class="bouton" style="min-height:40px;padding:6px 12px;font-size:13px" data-act="resto-commander" data-id="' + r.id + '">Commander</button><button class="rond" data-act="suppr" data-liste="restos" data-id="' + r.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>'; });
    h += '</div><button class="bouton discret" data-act="livraison-budget">' + I.euro + 'Noter le prix d\'une commande dans le budget</button></section>';
    h += '<section class="section"><h2>Menu de la semaine</h2><form class="form" data-form="repas">' + JSEM.map(function (j) { return '<div class="carte" style="padding:10px 12px"><label class="champ" style="text-transform:capitalize">' + j + '<input name="' + j + '" value="' + esc(D.repas[j] || "") + '" maxlength="120" placeholder="Repas du soir"></label><label class="bascule" style="padding:4px 0"><input type="checkbox" name="livre_' + j + '"' + (D.repasLivre[j] ? " checked" : "") + '>Livré</label></div>'; }).join("") + '<div class="boutons"><button class="bouton" type="submit">' + I.sauve + 'Enregistrer</button><button class="bouton discret" type="button" data-act="repas-hasard">' + I.ampoule + 'Remplir les cases vides</button></div></form></section>';
    h += '<section class="section"><h2>Idées de repas</h2><div class="liste">' + REPAS.map(function (r) { return '<div class="ligne"><div class="corps"><b>' + esc(r) + '</b></div></div>'; }).join("") + '</div></section>';
    return h;
  };
  PAGES.budget = function (p) {
    var mois = p.mois || aujourdhui().slice(0, 7);
    var l = D.budget.filter(function (x) { return x.mois === mois; });
    var rev = l.filter(function (x) { return x.type === "rev"; }).reduce(function (s, x) { return s + num(x.montant); }, 0);
    var dep = l.filter(function (x) { return x.type === "dep"; }).reduce(function (s, x) { return s + num(x.montant); }, 0);
    var d = dateDe(mois + "-01");
    var h = entete("Foyer", "Budget", {});
    h += '<div class="mois-nav"><button class="rond" data-act="budget-mois" data-v="-1" aria-label="Mois précédent">‹</button><b>' + MOIS[d.getMonth()] + " " + d.getFullYear() + '</b><button class="rond" data-act="budget-mois" data-v="1" aria-label="Mois suivant">›</button></div>';
    h += '<div class="grille3"><div class="chiffre"><b style="color:var(--ok);font-size:20px">' + euros(rev) + '</b><span>Entrées</span></div><div class="chiffre"><b style="color:var(--alerte);font-size:20px">' + euros(dep) + '</b><span>Dépenses</span></div><div class="chiffre"><b style="font-size:20px">' + euros(rev - dep) + '</b><span>Reste</span></div></div>';
    h += '<form class="carte form" data-form="budget" data-mois="' + mois + '"><div class="ligne-champs"><label class="champ">Libellé<input name="libelle" required maxlength="60" placeholder="Ex. : courses"></label><label class="champ">Montant (€)<input name="montant" required inputmode="decimal" maxlength="12"></label></div><div class="segments"><label style="display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px"><input type="radio" name="type" value="dep" checked style="width:20px;min-height:0">Dépense</label><label style="display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px"><input type="radio" name="type" value="rev" style="width:20px;min-height:0">Entrée</label></div><button class="bouton" type="submit">' + I.plus + 'Ajouter</button></form>';
    h += '<div class="liste">' + (l.length ? l.map(function (x) { return '<div class="ligne"><div class="corps"><b>' + esc(x.libelle) + '</b></div><b style="color:' + (x.type === "rev" ? "var(--ok)" : "var(--alerte)") + '">' + (x.type === "rev" ? "+" : "−") + euros(x.montant) + '</b><button class="rond" data-act="suppr" data-liste="budget" data-id="' + x.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>'; }).join("") : '<div class="vide">Aucune ligne ce mois-ci.</div>') + '</div>';
    if (l.length) h += '<button class="bouton discret" data-act="budget-copier" data-mois="' + mois + '">Reprendre ces lignes le mois suivant</button>';
    return h;
  };
  PAGES.activites = function (p) {
    var enf = p.enfant ? trouver(D.enfants, p.enfant) : null;
    var age = enf ? Math.min(18, ageDe(enf)) : p.age != null ? +p.age : -1, lieu = p.lieu || "";
    var l = ACT.filter(function (a) { return (age < 0 || (a.ageMin <= age && a.ageMax >= age)) && (!lieu || a.lieu === lieu); });
    var h = entete("Foyer", "Activités avec les enfants", { sous: "Choisis l'âge de l'enfant pour voir ce qui lui va." });
    if (D.enfants.length) h += '<div class="boutons">' + D.enfants.map(function (e, i) { return '<button class="bouton ' + (enf === e ? "" : "discret") + '" data-act="enfant-filtre" data-id="' + e.id + '" aria-pressed="' + (enf === e) + '">' + esc(e.surnom || "Enfant " + (i + 1)) + ' · ' + ageTexte(ageDe(e)) + '</button>'; }).join("") + '</div>';
    h += '<div class="ligne-champs"><label class="champ">Âge<select data-act="act-age"><option value="-1">Tous les âges</option>' + Array.apply(null, Array(19)).map(function (_, i) { return '<option value="' + i + '"' + (age === i ? " selected" : "") + '>' + (i === 0 ? "Moins d'un an" : i + " an" + (i > 1 ? "s" : "")) + '</option>'; }).join("") + '</select></label><label class="champ">Où<select data-act="act-lieu"><option value="">Partout</option><option' + (lieu === "Maison" ? " selected" : "") + '>Maison</option><option' + (lieu === "Dehors" ? " selected" : "") + '>Dehors</option></select></label></div>';
    if (!l.length) h += '<p class="vide">Aucune activité pour ce choix.</p>';
    l.forEach(function (a) { h += '<div class="carte"><div class="section-tete" style="flex-wrap:nowrap"><h3 style="font-size:17px">' + esc(a.titre) + '</h3><span class="etiquette neutre">' + esc(a.lieu) + '</span></div><p class="doux">' + esc(a.description) + '</p><div class="grille3 petit doux"><span>Âge<br><b style="color:var(--texte)">' + a.ageMin + "–" + a.ageMax + ' ans</b></span><span>Durée<br><b style="color:var(--texte)">' + esc(a.duree) + '</b></span><span>Coût<br><b style="color:var(--texte)">' + esc(a.cout) + '</b></span></div><button class="bouton discret" data-act="activite-tache" data-titre="' + esc(a.titre) + '">' + I.plus + 'L\'ajouter à mes tâches</button></div>'; });
    h += '<section class="section"><h2>Repères enfants</h2><p class="doux">Seulement un surnom (facultatif) et l\'année de naissance, gardés sur ce téléphone.</p>';
    if (D.enfants.length) h += '<div class="liste">' + D.enfants.map(function (e, i) { return '<div class="ligne"><div class="corps"><b>' + esc(e.surnom || "Enfant " + (i + 1)) + '</b><span class="doux petit">Né en ' + e.annee + '</span></div><button class="rond" data-act="suppr" data-liste="enfants" data-id="' + e.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>'; }).join("") + '</div>';
    h += '<form class="carte form" data-form="enfant"><div class="ligne-champs"><label class="champ">Surnom<input name="surnom" maxlength="30" placeholder="Facultatif"></label><label class="champ">Année de naissance<input name="annee" inputmode="numeric" maxlength="4" required></label></div><button class="bouton second" type="submit">Ajouter ce repère</button></form></section>';
    return h;
  };
  PAGES.papiers = function () {
    var l = D.papiers.slice().sort(function (a, b) { return String(a.echeance || "9").localeCompare(String(b.echeance || "9")); });
    var h = entete("Foyer", "Papiers et échéances", { sous: "Rappel automatique 30 jours puis 7 jours avant chaque échéance." });
    h += '<form class="carte form" data-form="papier"><label class="champ">Papier ou contrat<input name="titre" required maxlength="80" list="liste-papiers" placeholder="Ex. : assurance auto"></label><datalist id="liste-papiers">' + PAPIERS.map(function (x) { return '<option value="' + esc(x.titre) + '">'; }).join("") + '</datalist><label class="champ">Échéance<input type="date" name="echeance" required></label><button class="bouton" type="submit">' + I.plus + 'Ajouter</button></form>';
    h += '<div class="liste">' + (l.length ? l.map(function (x) { var n = joursAvant(x.echeance); return '<div class="ligne"><button class="corps" data-act="editer-papier" data-id="' + x.id + '" style="background:none;border:none;color:inherit;font:inherit;text-align:left;padding:0"><b>' + esc(x.titre) + '</b><span class="doux petit">' + dateLongue(x.echeance) + ' · modifier</span></button><span class="etiquette ' + (n < 0 ? "alerte" : n <= 30 ? "alerte" : "neutre") + '">' + (n < 0 ? "Dépassé" : "J-" + n) + '</span><button class="rond" data-act="suppr" data-liste="papiers" data-id="' + x.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>'; }).join("") : '<div class="vide">Aucune échéance enregistrée.</div>') + '</div>';
    h += '<section class="section"><h2>À surveiller</h2><div class="liste">' + PAPIERS.map(function (x) { return '<div class="ligne"><div class="corps"><b>' + esc(x.titre) + '</b><span class="doux petit">' + esc(x.conseil) + '</span></div></div>'; }).join("") + '</div></section>';
    return h;
  };
  PAGES.dates = function () {
    var l = D.dates.map(function (x) { return { x: x, p: prochaineDate(x.date) }; }).sort(function (a, b) { return String(a.p).localeCompare(String(b.p)); });
    var h = entete("Foyer", "Dates à ne pas rater", { sous: "Rappel 3 jours avant, chaque année." });
    h += '<form class="carte form" data-form="date"><label class="champ">Quoi<input name="titre" required maxlength="80" placeholder="Ex. : anniversaire de mariage"></label><label class="champ">Date<input type="date" name="date" required></label><button class="bouton" type="submit">' + I.plus + 'Ajouter</button></form>';
    h += '<div class="liste">' + (l.length ? l.map(function (o) { var n = joursAvant(o.p); return '<div class="ligne"><button class="corps" data-act="editer-date" data-id="' + o.x.id + '" style="background:none;border:none;color:inherit;font:inherit;text-align:left;padding:0"><b>' + esc(o.x.titre) + '</b><span class="doux petit">' + dateLongue(o.p) + ' · modifier</span></button><span class="etiquette ' + (n <= 7 ? "alerte" : "neutre") + '">' + (n === 0 ? "Aujourd'hui" : "J-" + n) + '</span><button class="rond" data-act="suppr" data-liste="dates" data-id="' + o.x.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>'; }).join("") : '<div class="vide">Aucune date enregistrée.</div>') + '</div>';
    return h;
  };

  // ---------- Outils ----------
  PAGES.outils = function () {
    var h = entete("Boîte à outils", "Outils", {});
    h += '<div class="grille2">' + tuile("calendrier", "calendrier", "Calendrier", "Rendez-vous avec rappels") + tuile("traducteur", "traduire", "Traducteur", "Fichiers et photos, 59 langues") + tuile("voyages", "avion", "Voyages", "Itinéraire, budget, tarifs") + tuile("notes", "note", "Mes notes", "Écrire et retrouver") + tuile("rechercher", "traduire", "Rechercher", "Dans toute l'appli") + tuile("bilan", "liste", "Point du dimanche", "Ta semaine et la suivante") + tuile("reglages", "reglages", "Réglages", "Voix, thème, sauvegarde, mises à jour") + '</div>';
    return h;
  };

  // ---------- Calendrier ----------
  PAGES.calendrier = function (p) {
    var choisi = p.jour || aujourdhui();
    var base = dateDe((p.mois || choisi.slice(0, 7)) + "-01");
    var h = entete("Organisation", "Calendrier", {});
    h += '<div class="mois-nav"><button class="rond" data-act="cal-mois" data-v="-1" aria-label="Mois précédent">‹</button><b>' + MOIS[base.getMonth()] + " " + base.getFullYear() + '</b><button class="rond" data-act="cal-mois" data-v="1" aria-label="Mois suivant">›</button></div>';
    h += '<div class="cal-grille">' + ["L", "M", "M", "J", "V", "S", "D"].map(function (j) { return '<div class="jsem">' + j + '</div>'; }).join("");
    var debut = new Date(base); debut.setDate(1 - ((base.getDay() + 6) % 7));
    function marque(j) { return D.rdv.some(function (r) { return tombe(r, j); }) || EXT.jour.some(function (f) { return f(j).length > 0; }); }
    for (var i = 0; i < 42; i++) {
      var d = new Date(debut); d.setDate(debut.getDate() + i); var s = iso(d);
      if (i >= 35 && d.getMonth() !== base.getMonth()) break;
      h += '<button data-act="cal-jour" data-v="' + s + '" class="' + (d.getMonth() !== base.getMonth() ? "hors " : "") + (s === aujourdhui() ? "aujourdhui " : "") + (s === choisi ? "choisi" : "") + '" aria-label="' + dateLongue(d) + '">' + d.getDate() + (marque(s) ? '<span class="point"></span>' : "") + '</button>';
    }
    h += '</div><section class="section"><div class="section-tete"><h2 style="text-transform:none;font-size:20px">' + dateLongue(choisi) + '</h2><button class="retour" data-act="aller" data-page="rdvEdit" data-date="' + choisi + '">' + I.plus + 'Ajouter</button></div><div class="liste">';
    var l = rdvDuJour(choisi);
    if (!l.length) h += '<div class="vide">Rien de prévu ce jour-là.</div>';
    l.forEach(function (r) { h += ligneAgenda(r, esc([r.cat === "Téléphone" ? "Agenda du téléphone" : r.cat, r.lieu, r.rep ? nomRep(r.rep) : ""].filter(Boolean).join(" · "))); });
    return h + '</div></section>';
  };
  PAGES.rdvEdit = function (p) {
    var r = p.id ? trouver(D.rdv, p.id) : null;
    var v = r || { titre: "", date: p.date || aujourdhui(), heure: "", duree: "60", lieu: "", cat: "Travail", rappel: "30", notes: "" };
    var h = entete("Calendrier", r ? r.titre : "Nouveau rendez-vous", {});
    if (!r && p.heure) v.heure = p.heure;
    h += '<form class="form" data-form="rdv" data-id="' + (r ? r.id : "") + '"><label class="champ">Quoi<input name="titre" value="' + esc(v.titre) + '" required maxlength="100"></label><div class="ligne-champs"><label class="champ">Date<input type="date" name="date" value="' + esc(v.date) + '" required></label><label class="champ">Heure<input type="time" name="heure" value="' + esc(v.heure) + '"></label></div><div class="ligne-champs"><label class="champ">Durée<select name="duree">' + [["15", "15 min"], ["30", "30 min"], ["60", "1 h"], ["90", "1 h 30"], ["120", "2 h"], ["240", "Demi-journée"], ["480", "Journée"]].map(function (o) { return '<option value="' + o[0] + '"' + (String(v.duree) === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></label><label class="champ">Catégorie<select name="cat">' + ["Travail", "Famille", "Perso"].map(function (c) { return '<option' + (v.cat === c ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select></label></div><label class="champ">Répéter<select name="rep">' + optionsRep(v.rep) + '</select></label>' + (v.rep ? '<p class="doux petit">Modifier ou supprimer touche toute la série.</p>' : "") + '<label class="champ">Lieu<input name="lieu" value="' + esc(v.lieu) + '" maxlength="120"></label><label class="champ">Rappel<select name="rappel">' + [["", "Aucun"], ["0", "À l'heure"], ["15", "15 min avant"], ["30", "30 min avant"], ["60", "1 h avant"], ["1440", "La veille"]].map(function (o) { return '<option value="' + o[0] + '"' + (String(v.rappel) === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></label><label class="champ">Notes<textarea name="notes" rows="3">' + esc(v.notes || "") + '</textarea></label><label class="bascule"><input type="checkbox" name="tel">Ajouter aussi à l\'agenda du téléphone (la première date seulement)</label><button class="bouton plein" type="submit">' + I.sauve + 'Enregistrer</button></form>';
    if (r) h += '<button class="bouton danger" data-act="suppr" data-liste="rdv" data-id="' + r.id + '" data-retour="1">' + I.poubelle + 'Supprimer</button>';
    return h;
  };

  // ---------- Traducteur ----------
  var LANGUES = [["fr", "Français"], ["en", "Anglais"], ["es", "Espagnol"], ["de", "Allemand"], ["it", "Italien"], ["pt", "Portugais"], ["nl", "Néerlandais"], ["pl", "Polonais"], ["ro", "Roumain"], ["ru", "Russe"], ["uk", "Ukrainien"], ["tr", "Turc"], ["ar", "Arabe"], ["zh", "Chinois"], ["ja", "Japonais"], ["ko", "Coréen"], ["hi", "Hindi"], ["vi", "Vietnamien"], ["th", "Thaï"], ["el", "Grec"], ["sv", "Suédois"], ["da", "Danois"], ["fi", "Finnois"], ["no", "Norvégien"], ["cs", "Tchèque"], ["hu", "Hongrois"], ["bg", "Bulgare"], ["hr", "Croate"], ["he", "Hébreu"], ["id", "Indonésien"], ["fa", "Persan"], ["ur", "Ourdou"], ["bn", "Bengali"], ["sw", "Swahili"], ["ca", "Catalan"], ["sk", "Slovaque"], ["sl", "Slovène"], ["lt", "Lituanien"], ["lv", "Letton"], ["et", "Estonien"], ["sq", "Albanais"], ["mk", "Macédonien"], ["af", "Afrikaans"], ["ms", "Malais"], ["tl", "Tagalog"], ["ta", "Tamoul"], ["te", "Télougou"], ["mr", "Marathi"], ["gu", "Gujarati"], ["kn", "Kannada"], ["ga", "Irlandais"], ["cy", "Gallois"], ["is", "Islandais"], ["mt", "Maltais"], ["be", "Biélorusse"], ["ka", "Géorgien"], ["gl", "Galicien"], ["eo", "Espéranto"], ["ht", "Créole haïtien"]];
  function nomLangue(c) { for (var i = 0; i < LANGUES.length; i++) if (LANGUES[i][0] === c) return LANGUES[i][1]; return c; }
  var TR = { texte: "", nom: "", source: "auto", cible: "fr", etat: "", resultat: "", enCours: false };
  PAGES.traducteur = function () {
    var h = entete("Outils", "Traducteur", { sous: "Textes, PDF, Word, OpenOffice, PowerPoint, Excel, pages web, sous-titres. Photos et PDF : alphabets latin, chinois, japonais, coréen et hindi. 59 langues de traduction." });
    h += '<div class="carte form"><label class="bouton second" style="position:relative;overflow:hidden">' + I.dossier + 'Choisir un fichier ou une photo<input type="file" id="tr-fichier" class="fichier-sur" aria-label="Choisir un fichier"></label>' + (TR.nom ? '<p class="doux petit">Fichier : ' + esc(TR.nom) + '</p>' : "") + '<label class="champ">Ou colle / tape le texte<textarea id="tr-texte" rows="6" placeholder="Texte à traduire">' + esc(TR.texte) + '</textarea></label><div class="ligne-champs"><label class="champ">De<select id="tr-source"><option value="auto">Automatique</option>' + LANGUES.map(function (l) { return '<option value="' + l[0] + '"' + (TR.source === l[0] ? " selected" : "") + '>' + l[1] + '</option>'; }).join("") + '</select></label><label class="champ">Vers<select id="tr-cible">' + LANGUES.map(function (l) { return '<option value="' + l[0] + '"' + (TR.cible === l[0] ? " selected" : "") + '>' + l[1] + '</option>'; }).join("") + '</select></label></div><button class="bouton plein" data-act="traduire"' + (TR.enCours ? " disabled" : "") + '>' + I.traduire + 'Traduire</button><div id="tr-etat" class="doux petit">' + esc(TR.etat) + '</div><div class="barre-progres" id="tr-barre" ' + (TR.enCours ? "" : "hidden") + '><div></div></div></div>';
    if (TR.resultat) h += '<section class="section"><h2>Traduction</h2><div class="texte-long" id="tr-resultat">' + esc(TR.resultat) + '</div><div class="boutons"><button class="bouton discret" data-act="tr-copier">Copier</button><button class="bouton discret" data-act="tr-partager">Partager</button><button class="bouton discret" data-act="tr-enregistrer">' + I.sauve + 'Enregistrer en fichier</button><button class="bouton discret" data-act="tr-ecouter">' + I.ecouter + 'Écouter</button></div></section>';
    h += '<button class="bouton second" data-act="tr-appli">Traduire avec l\'appli Google Traduction (secours)</button>';
    var l = D.traductions.slice().reverse();
    if (l.length) h += '<section class="section"><h2>Mes traductions</h2><div class="liste">' + l.map(function (t) { return '<button class="ligne" data-act="aller" data-page="traduction" data-id="' + t.id + '"><div class="corps"><b>' + esc(t.titre) + '</b><span class="doux petit">' + dateCourte(t.date) + ' · ' + esc(nomLangue(t.source)) + ' vers ' + esc(nomLangue(t.cible)) + '</span></div></button>'; }).join("") + '</div></section>';
    return h;
  };
  PAGES.traduction = function (p) {
    var t = trouver(D.traductions, p.id); if (!t) return PAGES.traducteur();
    var h = entete("Mes traductions", t.titre, { lire: true, sous: dateLongue(t.date) + " · " + esc(nomLangue(t.source)) + " vers " + esc(nomLangue(t.cible)) });
    h += '<h2>Traduction</h2><div class="texte-long">' + esc(t.texte) + '</div><h2>Texte d\'origine</h2><div class="texte-long">' + esc(t.texteOriginal) + '</div><div class="boutons"><button class="bouton discret" data-act="partager-trad" data-id="' + t.id + '">Partager</button><button class="bouton danger" data-act="suppr" data-liste="traductions" data-id="' + t.id + '" data-retour="1">' + I.poubelle + 'Supprimer</button></div>';
    return h;
  };
  function etatTR(m, p) {
    TR.etat = m; var e = $("#tr-etat"); if (e) e.textContent = m;
    var b = $("#tr-barre"); if (b) { b.hidden = p == null; if (p != null) b.firstChild.style.width = p + "%"; }
  }
  // Lecture du fichier selon son type (méthodes en cascade)
  function lireFichier(f) {
    TR.nom = f.name; TR.resultat = "";
    var n = f.name.toLowerCase(), type = f.type || "";
    etatTR("Lecture du fichier…", 0);
    var rd = new FileReader();
    if (/\.(pdf)$/.test(n) || type === "application/pdf") {
      rd.onload = function () { if (N && N.lirePdf) { TR.enCours = true; N.lirePdf(rd.result); } else etatTR("Lecture des PDF disponible dans l'appli Android."); };
      rd.readAsDataURL(f); return;
    }
    if (/^image\//.test(type) || /\.(jpe?g|png|webp|gif|bmp|heic)$/.test(n)) {
      rd.onload = function () { reduireImage(rd.result, function (u) { if (N && N.lireImage) { TR.enCours = true; N.lireImage(u); } else etatTR("Lecture des photos disponible dans l'appli Android."); }); };
      rd.readAsDataURL(f); return;
    }
    if (/\.(docx|odt|pptx|xlsx|epub)$/.test(n)) {
      rd.onload = function () { texteDepuisZip(new Uint8Array(rd.result), n).then(function (t) { recu(t); }).catch(function (e) { etatTR("Impossible de lire ce fichier : " + e.message); }); };
      rd.readAsArrayBuffer(f); return;
    }
    rd.onload = function () {
      var t = String(rd.result || "");
      if (/\.(html?|xml|svg)$/.test(n) || /<html/i.test(t.slice(0, 500))) t = texteDeHtml(t);
      else if (/\.(srt|vtt)$/.test(n)) t = t.replace(/^\d+\s*$/gm, "").replace(/^[\d:,.\s]+-->[\d:,.\s]+$/gm, "").replace(/^WEBVTT.*$/m, "").replace(/\n{3,}/g, "\n\n");
      else if (/\.rtf$/.test(n)) t = t.replace(/\\par[d]?/g, "\n").replace(/\{\\\*[^}]*\}|\\[a-z]+-?\d* ?|[{}]/g, "");
      recu(t);
    };
    rd.readAsText(f);
  }
  function recu(t) { t = String(t || "").replace(/\r/g, "").trim(); TR.enCours = false; if (!t) { etatTR("Aucun texte trouvé dans ce fichier."); return; } TR.texte = t; var z = $("#tr-texte"); if (z) z.value = t; etatTR(t.length.toLocaleString("fr-FR") + " caractères lus. Touche « Traduire »."); }
  function texteDeHtml(t) { var d = new DOMParser().parseFromString(t, "text/html"); $$("script,style,noscript", d).forEach(function (e) { e.remove(); }); return (d.body ? d.body.innerText || d.body.textContent : "").replace(/\n{3,}/g, "\n\n"); }
  function reduireImage(u, cb) { var im = new Image(); im.onload = function () { var m = 2200, s = Math.min(1, m / Math.max(im.width, im.height)); var c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", 0.9)); }; im.onerror = function () { cb(u); }; im.src = u; }
  // Lecture des fichiers Word/OpenOffice/PowerPoint/Excel/epub (archives zip)
  function texteDepuisZip(o, nom) {
    var fichiers = lireZip(o);
    var cibles = /\.docx$/.test(nom) ? [/^word\/document\.xml$/] : /\.odt$/.test(nom) ? [/^content\.xml$/] : /\.pptx$/.test(nom) ? [/^ppt\/slides\/slide\d+\.xml$/] : /\.xlsx$/.test(nom) ? [/^xl\/sharedStrings\.xml$/] : [/\.x?html?$/];
    var choisis = fichiers.filter(function (f) { return cibles.some(function (r) { return r.test(f.nom); }); });
    choisis.sort(function (a, b) { return a.nom.localeCompare(b.nom, undefined, { numeric: true }); });
    if (!choisis.length) return Promise.reject(new Error("contenu introuvable"));
    return Promise.all(choisis.map(decompresser)).then(function (textes) {
      return textes.map(function (x) {
        if (/\.x?html?$/.test(nom) || /\.epub$/.test(nom)) return texteDeHtml(x);
        x = x.replace(/<\/w:p>|<\/text:p>|<\/text:h>|<\/a:p>|<\/si>/g, "\n").replace(/<w:tab\/>|<text:tab\/>/g, "\t").replace(/<w:br\/>|<text:line-break\/>/g, "\n");
        return x.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
      }).join("\n");
    });
  }
  function lireZip(o) {
    var r = [], v = new DataView(o.buffer, o.byteOffset, o.byteLength), fin = -1;
    for (var i = o.length - 22; i >= Math.max(0, o.length - 70000); i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0) throw new Error("archive illisible");
    var n = v.getUint16(fin + 10, true), p = v.getUint32(fin + 16, true);
    for (var k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      var meth = v.getUint16(p + 10, true), taille = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      var nom = new TextDecoder().decode(o.subarray(p + 46, p + 46 + ln));
      var lln = v.getUint16(off + 26, true), lle = v.getUint16(off + 28, true);
      r.push({ nom: nom, meth: meth, donnees: o.subarray(off + 30 + lln + lle, off + 30 + lln + lle + taille) });
      p += 46 + ln + le + lc;
    }
    return r;
  }
  // Méthodes en cascade : décompression du navigateur, sinon décompression intégrée à l'appli.
  function decompresser(f) {
    if (f.meth === 0) return Promise.resolve(new TextDecoder().decode(f.donnees));
    var secours = function () { return new TextDecoder().decode(inflerBrut(f.donnees)); };
    try {
      if (typeof DecompressionStream === "undefined") return Promise.resolve().then(secours);
      var s = new Blob([f.donnees]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Response(s).text().catch(secours);
    } catch (e) { return Promise.resolve().then(secours); }
  }
  // Décompression des archives sans aide du navigateur (secours pour les téléphones anciens) — format « deflate » brut.
  function inflerBrut(src) {
    var out = [], pos = 0, bit = 0, bits = 0;
    function lireBit() { if (bits === 0) { bit = src[pos++]; bits = 8; } var b = bit & 1; bit >>= 1; bits--; return b; }
    function lire(n) { var v = 0; for (var i = 0; i < n; i++) v |= lireBit() << i; return v; }
    function arbre(longueurs) {
      var compte = new Uint16Array(16), symb = new Uint16Array(longueurs.length), offs = new Uint16Array(16), i;
      for (i = 0; i < longueurs.length; i++) compte[longueurs[i]]++;
      compte[0] = 0;
      for (i = 1; i < 16; i++) offs[i] = offs[i - 1] + compte[i - 1];
      for (i = 0; i < longueurs.length; i++) if (longueurs[i]) symb[offs[longueurs[i]]++] = i;
      return { compte: compte, symb: symb };
    }
    function decoder(t) {
      var code = 0, premier = 0, index = 0;
      for (var l = 1; l < 16; l++) { code |= lireBit(); var c = t.compte[l]; if (code - c < premier) return t.symb[index + (code - premier)]; index += c; premier += c; premier <<= 1; code <<= 1; }
      throw new Error("archive abîmée");
    }
    var BASE_L = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    var EXTRA_L = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    var BASE_D = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    var EXTRA_D = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    var ORDRE = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    var fixeL, fixeD;
    function fixes() {
      var l = new Uint8Array(288), i;
      for (i = 0; i < 144; i++) l[i] = 8; for (; i < 256; i++) l[i] = 9; for (; i < 280; i++) l[i] = 7; for (; i < 288; i++) l[i] = 8;
      fixeL = arbre(l); var d = new Uint8Array(30); for (i = 0; i < 30; i++) d[i] = 5; fixeD = arbre(d);
    }
    function bloc(tl, td) {
      for (;;) {
        var s = decoder(tl);
        if (s === 256) return;
        if (s < 256) { out.push(s); continue; }
        s -= 257; var len = BASE_L[s] + lire(EXTRA_L[s]);
        var ds = decoder(td); var dist = BASE_D[ds] + lire(EXTRA_D[ds]);
        var debut = out.length - dist; for (var k = 0; k < len; k++) out.push(out[debut + k]);
      }
    }
    var fin = 0;
    while (!fin) {
      fin = lireBit(); var type = lire(2);
      if (type === 0) {
        bits = 0; var len = src[pos] | (src[pos + 1] << 8); pos += 4;
        for (var k = 0; k < len; k++) out.push(src[pos++]);
      } else if (type === 1) { if (!fixeL) fixes(); bloc(fixeL, fixeD); }
        else if (type === 2) {
        var hl = lire(5) + 257, hd = lire(5) + 1, hc = lire(4) + 4, lc = new Uint8Array(19), i;
        for (i = 0; i < hc; i++) lc[ORDRE[i]] = lire(3);
        var tc = arbre(lc), longs = new Uint8Array(hl + hd);
        for (i = 0; i < hl + hd;) {
          var sy = decoder(tc);
          if (sy < 16) longs[i++] = sy;
          else { var rep = 0, val = 0; if (sy === 16) { val = longs[i - 1]; rep = 3 + lire(2); } else if (sy === 17) rep = 3 + lire(3); else rep = 11 + lire(7); while (rep--) longs[i++] = val; }
        }
        bloc(arbre(longs.subarray(0, hl)), arbre(longs.subarray(hl)));
      } else throw new Error("archive abîmée");
    }
    return new Uint8Array(out);
  }

  function lancerTraduction() {
    var t = ($("#tr-texte") || {}).value || TR.texte;
    TR.texte = t; TR.source = $("#tr-source").value; TR.cible = $("#tr-cible").value;
    if (!t.trim()) { toast("Choisis un fichier ou écris un texte."); return; }
    if (!N || !N.traduire) { etatTR("La traduction se fait dans l'appli Android. Utilise le bouton de secours ci-dessous."); return; }
    TR.enCours = true; TR.resultat = "";
    var b = $('[data-act="traduire"]'); if (b) b.disabled = true;
    if (TR.source === "auto") { etatTR("Détection de la langue…", 5); N.detecterLangue(t); }
    else { etatTR("Traduction…", 5); N.traduire(t, TR.source, TR.cible); }
  }

  // ---------- Voyages ----------
  // Les pages du voyage (liste, réservations, comparaison, budget, bagages) sont dans voyage.js
  function totalVoyage(v) { var b = v.budget || {}; return ["transport", "logement", "repas", "activites", "autres"].reduce(function (s, k) { return s + num(b[k]); }, 0); }
  function calculVoiture() {
    var km = num(($("#vc-km") || {}).value), c = num(($("#vc-conso") || {}).value), px = num(($("#vc-prix") || {}).value), pe = num(($("#vc-peage") || {}).value), ar = ($("#vc-ar") || {}).checked;
    var t = (km * c / 100 * px + pe) * (ar ? 2 : 1); var e = $("#vc-total"); if (e) e.textContent = km ? euros(Math.round(t * 100) / 100) : "—"; return t;
  }

  // ---------- Réglages ----------
  PAGES.reglages = function () {
    var r = D.reglages;
    var h = entete("Super Papa", "Réglages", {});
    h += '<form class="carte form" data-form="prenom"><label class="champ">Ton prénom (affiché sur l\'accueil, reste sur le téléphone)<input name="prenom" value="' + esc(D.prenom) + '" maxlength="30" placeholder="À compléter"></label><button class="bouton discret" type="submit">Enregistrer</button></form>';
    h += '<div class="carte"><h3>Voix</h3><p class="doux">Voix actuelle : ' + esc(nomVoix(r.voix)) + ' · ' + (r.genre === "fille" ? "voix de fille" : "voix de garçon") + '</p><button class="bouton second" data-act="aller" data-page="voix">' + I.ecouter + 'Choisir la voix</button><label class="bascule"><input type="checkbox" data-act="annonce"' + (r.annonce ? " checked" : "") + '>Résumé de la journée à voix haute à l\'ouverture</label></div>';
    h += '<div class="carte"><h3>Personnalisation</h3><div class="segments">' + [["laiton", "Anthracite"], ["acier", "Bleu acier"], ["clair", "Clair"]].map(function (t) { return '<button data-act="theme" data-v="' + t[0] + '" class="' + (r.theme === t[0] ? "actif" : "") + '">' + t[1] + '</button>'; }).join("") + '</div></div>';
    h += '<div class="carte"><h3>Taille du texte</h3><div class="segments">' + [["normale", "Normale"], ["grande", "Grande"], ["tgrande", "Très grande"]].map(function (t) { return '<button data-act="taille" data-v="' + t[0] + '" class="' + (r.taille === t[0] ? "actif" : "") + '">' + t[1] + '</button>'; }).join("") + '</div></div>';
    h += '<div class="carte"><h3>Point du dimanche</h3><label class="bascule"><input type="checkbox" data-act="dimanche"' + (r.dimanche ? " checked" : "") + '>Me le rappeler le dimanche à 18 h</label></div>';
    h += '<div class="carte"><h3>Code de la partie Manager</h3><p class="doux">' + (codeActif() ? "Un code à 6 chiffres protège la partie Manager. Il est redemandé après 5 minutes sans l\'utiliser et à chaque réouverture de l\'appli." : "Facultatif : un code à 6 chiffres pour ouvrir la partie Manager.") + '</p><p class="doux petit">Ni question secrète ni moyen de secours : un code oublié ne se retrouve pas. Il cache les pages, il ne chiffre pas les données.</p><div class="boutons">' + (codeActif() ? '<button class="bouton second" data-act="code-fenetre" data-v="changer">Changer le code</button><button class="bouton danger" data-act="code-fenetre" data-v="enlever">Enlever le code</button>' : '<button class="bouton second" data-act="code-fenetre" data-v="activer">Activer un code</button>') + '</div></div>';
    h += '<div class="carte"><h3>Mises à jour</h3><p class="doux">Version installée : ' + esc(N && N.version ? N.version() : "aperçu") + '</p><button class="bouton second" data-act="maj-verifier">' + I.maj + 'Vérifier maintenant</button></div>';
    h += encartAmelio();
    h += '<div class="carte"><h3>Sauvegarde</h3><p class="doux">Toutes tes données restent sur ce téléphone. Une copie automatique est faite chaque jour dans l\'appli. Pour changer de téléphone, enregistre aussi une copie en fichier.</p><p class="doux petit">Dernière copie en fichier : ' + (D.derniereExport ? dateLongue(D.derniereExport) + " (il y a " + (-joursAvant(D.derniereExport)) + " jour" + (-joursAvant(D.derniereExport) > 1 ? "s" : "") + ")" : "jamais") + '</p><div class="boutons"><button class="bouton second" data-act="sauvegarder">' + I.sauve + 'Enregistrer mes données</button><label class="bouton discret" style="position:relative;overflow:hidden">Restaurer une copie<input type="file" id="restaurer" accept=".json,application/json,text/plain,*/*" class="fichier-sur" aria-label="Restaurer une copie"></label></div></div>';
    var acces = null; try { acces = N && N.etatAcces ? JSON.parse(N.etatAcces()) : null; } catch (e) { acces = null; }
    if (acces) h += '<div class="carte"><h3>Autorisations</h3><p class="doux">Rappels (notifications) : <b style="color:' + (acces.notifications ? "var(--ok)" : "var(--alerte)") + '">' + (acces.notifications ? "autorisés" : "bloqués") + '</b><br>Agenda du téléphone : <b style="color:' + (acces.agenda ? "var(--ok)" : "var(--alerte)") + '">' + (acces.agenda ? "autorisé" : "bloqué") + '</b></p>' + (!acces.notifications || !acces.agenda ? '<p class="doux petit">Sans ces accès, les rappels ne sonnent pas ou l\'agenda du téléphone n\'apparaît pas. Touche le bouton, puis « Autorisations ».</p><button class="bouton second" data-act="reglages-appli">Ouvrir les réglages de l\'appli</button>' : "") + '</div>';
    if (D.signalements.length) h += '<div class="carte"><h3>Signalements en attente</h3><p class="doux">' + D.signalements.length + ' message(s) gardé(s) en attendant l\'adresse de signalement.</p></div>';
    h += '<p class="doux petit">Super Papa — un assistant qui t\'aide à garder l\'essentiel en vue. Les fiches de psychologie et les guides donnent des repères, pas des diagnostics.</p>';
    return h;
  };
  function nomVoix(n) { if (!n) return "voix du téléphone"; var i = Voix.liste.map(function (v) { return v.nom; }).indexOf(n); return i >= 0 ? "voix " + (i + 1) + (Voix.liste[i].reseau ? " (avec connexion)" : " (sans connexion)") : "voix choisie"; }
  var VM = { mode: "local", index: 0, h: null, v: null, genre: null };
  PAGES.voix = function () {
    Voix.charger();
    var r = D.reglages; if (VM.h == null) { VM.h = Number(r.hauteur) || 1; VM.v = Number(r.vitesse) || 1; VM.genre = r.genre; }
    var l = Voix.liste.filter(function (v) { return VM.mode === "reseau" ? v.reseau : !v.reseau; });
    var h = entete("Réglages", "Choix de la voix", { sous: "Fais défiler : chaque voix se fait entendre. Valide celle qui te plaît." });
    h += '<div class="segments"><button data-act="vm-mode" data-v="local" class="' + (VM.mode === "local" ? "actif" : "") + '">Sans connexion</button><button data-act="vm-mode" data-v="reseau" class="' + (VM.mode === "reseau" ? "actif" : "") + '">Avec connexion</button></div>';
    h += '<div class="segments"><button data-act="vm-genre" data-v="garcon" class="' + (VM.genre !== "fille" ? "actif" : "") + '">Voix de garçon</button><button data-act="vm-genre" data-v="fille" class="' + (VM.genre === "fille" ? "actif" : "") + '">Voix de fille</button></div>';
    if (!l.length) h += '<div class="carte tirets"><p class="doux">' + (N ? "Aucune voix " + (VM.mode === "reseau" ? "avec connexion" : "sans connexion") + " trouvée sur ce téléphone. Tu peux en installer dans les réglages de voix d'Android." : "Le choix de voix se fait dans l'appli Android.") + '</p>' + (N ? '<button class="bouton discret" data-act="voix-systeme">Ouvrir les réglages de voix</button>' : "") + '</div>';
    else h += '<div class="molette-cadre"><div class="molette" id="molette">' + l.map(function (v, i) { return '<div class="cran" data-i="' + i + '" data-nom="' + esc(v.nom) + '">Voix ' + (i + 1) + ' · ' + esc(v.langue) + '</div>'; }).join("") + '</div></div>';
    h += '<div class="carte"><label class="champ">Grave ↔ aigu : <span id="vm-hv">' + VM.h.toFixed(2) + '</span><input type="range" id="vm-h" min="0.5" max="1.8" step="0.05" value="' + VM.h + '"></label><label class="champ">Vitesse : <span id="vm-vv">' + VM.v.toFixed(2) + '</span><input type="range" id="vm-v" min="0.6" max="1.6" step="0.05" value="' + VM.v + '"></label><button class="bouton discret" data-act="vm-essai">' + I.ecouter + 'Écouter</button></div>';
    h += '<button class="bouton plein" data-act="vm-valider">Valider et garder cette voix</button><p class="doux petit">Android n\'indique pas si une voix est masculine ou féminine : le choix garçon / fille règle la hauteur de la voix choisie.</p>';
    return h;
  };
  APRES.voix = function () {
    var m = $("#molette"); if (!m) return;
    var crans = $$(".cran", m); var cur = D.reglages.voix;
    var start = 0; crans.forEach(function (c, i) { if (c.getAttribute("data-nom") === cur) start = i; });
    if (VM.index < crans.length && VM.modeIndex === VM.mode) start = VM.index;
    m.scrollTop = start * 44; marquer(start);
    var t; m.addEventListener("scroll", function () { clearTimeout(t); t = setTimeout(function () { var i = Math.round(m.scrollTop / 44); i = Math.max(0, Math.min(crans.length - 1, i)); if (i !== VM.index || VM.modeIndex !== VM.mode) { marquer(i); essaiVoix(); } }, 220); });
    function marquer(i) { VM.index = i; VM.modeIndex = VM.mode; crans.forEach(function (c, k) { c.classList.toggle("centre", k === i); }); }
    $("#vm-h").addEventListener("input", function (e) { VM.h = +e.target.value; $("#vm-hv").textContent = VM.h.toFixed(2); });
    $("#vm-v").addEventListener("input", function (e) { VM.v = +e.target.value; $("#vm-vv").textContent = VM.v.toFixed(2); });
    $("#vm-h").addEventListener("change", essaiVoix); $("#vm-v").addEventListener("change", essaiVoix);
  };
  function voixChoisie() { var c = $$("#molette .cran")[VM.index]; return c ? c.getAttribute("data-nom") : ""; }
  function essaiVoix() { Voix.dire("Bonjour, je suis la voix numéro " + (VM.index + 1) + ". Voici ta journée.", voixChoisie(), VM.h, VM.v); }

  // ---------- Mises à jour ----------
  var majAuto = true;
  function ouvrirMaj(r) {
    var corps = r.nouvelle ? '<p>La version <b>' + esc(r.nom) + '</b> est prête.</p><p class="doux">' + (r.type === "appli" ? "Cette mise à jour change le fonctionnement interne : Android te demandera de valider l'installation." : "Elle s'installe directement dans l'appli, en quelques secondes, sans rien réinstaller. Tes données sont gardées.") + '</p><h3 style="font-size:16px">Ce qui change</h3><ul style="margin:0;padding-left:20px;line-height:1.5">' + (r.changes || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + '</ul><div class="barre-progres" id="maj-barre" hidden><div></div></div><p class="doux" id="maj-message"></p>' : '<p>Tu as déjà la dernière version (' + esc(r.nom) + ').</p>';
    var pied = r.nouvelle ? '<button class="bouton discret" data-act="fermer">Plus tard</button><button class="bouton" data-act="maj-installer">' + I.maj + 'Mettre à jour maintenant</button>' : '<button class="bouton" data-act="fermer">D\'accord</button>';
    ouvrirFenetre(r.nouvelle ? "Mise à jour disponible" : "Mises à jour", corps, pied);
  }

  // =====================================================================
  // ---------- Actions (un seul gestionnaire pour toute l'appli) ----------
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-onglet]");
    if (o) { aller(o.getAttribute("data-onglet")); return; }
    if (e.target.id === "fenetre") { fermerFenetre(); return; }
    var b = e.target.closest("[data-act]"); if (!b) return;
    var a = b.getAttribute("data-act"), d = b.dataset;
    if (b.tagName === "SELECT") return;
    switch (a) {
      case "retour": retour(); break;
      case "annuler": annuler(); break;
      case "ajout-vite": ouvrirAjout(); break;
      case "aj-sorte": { $("#fenetre").setAttribute("data-sorte", d.v); $$("#aj-sortes button").forEach(function (x) { var on = x === b; x.className = "bouton" + (on ? "" : " discret"); x.setAttribute("aria-pressed", on); }); $("#aj-quand").hidden = d.v === "course" || d.v === "note"; break; }
      case "aj-dicter": dicterPour(function (t) { var z = $("#aj-texte"); if (z) z.value = (z.value ? z.value + " " : "") + t; }); break;
      case "aj-ok": validerAjout(); break;
      case "tout-suivre": courant.p.tout = !courant.p.tout; rafraichir(); break;
      case "course-suppr": e.preventDefault(); retirer(D.courses, d.id); sauver(); rafraichir(); break;
      case "enfant-filtre": courant.p.enfant = courant.p.enfant === d.id ? "" : d.id; delete courant.p.age; rafraichir(); break;
      case "entretien-fait": { var pe = trouver(D.equipe, d.id); if (!pe) break; pe.dernier = aujourdhui(); if (pe.prochain && pe.prochain <= aujourdhui()) pe.prochain = ""; sauver(); rafraichir(); toast("Entretien noté."); break; }
      case "projet-tache": { var pt = trouver(D.projets, d.id); if (!pt || !pt.etape) break; var deja = pt.etapeTache && trouver(D.taches, pt.etapeTache); if (deja && !deja.fait) { toast("Cette étape est déjà dans tes tâches."); break; } tacheDepuisProjet(pt); sauver(); toast("Ajoutée à tes tâches."); if (!modifie) rafraichir(); break; }
      case "taille": D.reglages.taille = d.v; appliquerTheme(); sauver(); rafraichir(); break;
      case "dimanche": D.reglages.dimanche = b.checked; sauver(); break;
      case "code-fenetre": {
        var mode = d.v;
        ouvrirFenetre({ activer: "Activer un code", changer: "Changer le code", enlever: "Enlever le code" }[mode], (mode === "activer" ? '<p><b>Attention : il n\'y a ni question secrète ni moyen de secours.</b> Si tu oublies ce code, la partie Manager restera fermée et ses notes seront perdues.</p>' : champCode("ancien", "Code actuel")) + (mode !== "enlever" ? champCode("nouveau", "Nouveau code à 6 chiffres") + champCode("encore", "Le même, une seconde fois") : ""), '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="code-ok" data-v="' + mode + '">' + (mode === "enlever" ? "Enlever" : "J\'ai compris, valider") + '</button>');
        break;
      }
      case "code-ok": {
        var md = d.v, nv = md === "enlever" ? "" : $("#code-nouveau").value;
        if (md !== "enlever" && !/^\d{6}$/.test(nv)) { toast("Le code doit faire 6 chiffres."); break; }
        if (md !== "enlever" && nv !== $("#code-encore").value) { toast("Les deux codes sont différents."); break; }
        (md === "activer" ? Promise.resolve(true) : verifierCode($("#code-ancien").value)).then(function (ok) {
          if (!ok) return;
          if (md === "enlever") { D.code = null; sauver(); fermerFenetre(); rafraichir(); toast("Code enlevé."); return; }
          var sel = hexa(crypto.getRandomValues(new Uint8Array(16)));
          return condense(nv, sel).then(function (h) { D.code = { s: sel, h: h }; ouvertLe = 0; sauver(); fermerFenetre(); rafraichir(); toast("Code enregistré."); });
        }).catch(function () { toast("Le code n'est pas disponible sur ce téléphone."); });
        break;
      }
      case "export-code": { var ce = $("#code-export").value; verifierCode(ce).then(function (ok) { if (ok) { ouvertLe = Date.now(); fermerFenetre(); exporter(D); } }).catch(function () { toast("Vérification impossible."); }); break; }
      case "export-sans": { var copie = JSON.parse(JSON.stringify(D)); copie.equipe = []; copie.cr = []; copie.notesGuides = []; delete copie.entreprise; copie.code = null; fermerFenetre(); exporter(copie); break; }
      case "aller": { var p = {}; for (var k in d) if (k !== "act" && k !== "page") p[k] = d[k]; aller(d.page, p); break; }
      case "fermer": fermerFenetre(); apresConfirmation = null; break;
      case "quitter-sans-enregistrer": { var ac = apresConfirmation; apresConfirmation = null; modifie = false; fermerFenetre(); if (ac) ac(); break; }
      case "lire": if (Voix.parle) Voix.taire(); else Voix.dire(texteALire()); break;
      case "signaler":
        ouvrirFenetre("Signaler une erreur", '<p class="doux">Page : ' + esc(NOMS_PAGES[courant.page] || courant.page) + '</p><label class="champ">Qu\'est-ce qui ne va pas ?<textarea id="sig-texte" rows="4"></textarea></label>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="signaler-envoyer">Envoyer</button>');
        break;
      case "signaler-envoyer": {
        var tx = $("#sig-texte").value.trim(); var pg = NOMS_PAGES[courant.page] || courant.page;
        var envoye = N && N.signaler ? N.signaler(pg, tx) : false;
        if (!envoye) { D.signalements.push({ d: aujourdhui(), page: pg, t: tx }); sauver(); toast("Merci. L'adresse de signalement n'est pas encore définie : ton message est gardé."); }
        fermerFenetre(); break;
      }
      case "cocher-tache": { var t = trouver(D.taches, d.id); if (t) { cocher(t, b.checked); sauver(); setTimeout(rafraichir, 150); } break; }
      case "prio-tache": { var t2 = trouver(D.taches, d.id); if (!t2) break; if (!t2.prio && nbPrio() >= 3) { toast("3 priorités maximum : l'essentiel d'abord. Retire-en une avant."); break; } t2.prio = !t2.prio; sauver(); rafraichir(); break; }
      case "filtre-taches": courant.p.filtre = d.v; rafraichir(); break;
      case "filtre-projets": courant.p.filtre = d.v; rafraichir(); break;
      case "tri": courant.p.tri = d.v; rafraichir(); break;
      case "dicter-tache": dicterPour(function (t) { D.taches.push({ id: id(), titre: t.charAt(0).toUpperCase() + t.slice(1), cat: courant.page === "taches" ? ($('[name="cat"]') || {}).value || "Travail" : "Travail", date: aujourdhui(), prio: nbPrio() < 3, fait: false }); sauver(); toast("Tâche ajoutée : " + t); rafraichir(); }); break;
      case "dicter-champ": { var champ = b.closest("form").querySelector('[name="' + d.cible + '"]'); dicterPour(function (t) { champ.value = (champ.value ? champ.value.replace(/\s*$/, "") + (/[.!?]$/.test(champ.value.trim()) ? " " : ". ") : "") + t.charAt(0).toUpperCase() + t.slice(1); champ.focus(); }); break; }
      case "dicter-course": dicterPour(function (t) { t.split(/,| et | puis /).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x) { D.courses.push({ id: id(), t: x.charAt(0).toUpperCase() + x.slice(1), fait: false }); }); sauver(); rafraichir(); }); break;
      case "suppr": {
        var liste = D[d.liste]; var el = trouver(liste, d.id); if (!el) break;
        var nomEl = el.titre || el.nom || el.libelle || el.destination || el.surnom || (d.liste === "notes" ? titreNote(el) : "") || "cet élément";
        ouvrirFenetre("Supprimer ?", '<p>Supprimer « ' + esc(nomEl) + ' » ? ' + (d.liste === "rdv" && el.rep ? "Toute la série sera supprimée. " : "") + 'Tu auras 5 secondes pour annuler.</p>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton danger" data-act="suppr-ok" data-liste="' + d.liste + '" data-id="' + d.id + '" data-retour="' + (d.retour || "") + '">Supprimer</button>');
        break;
      }
      case "suppr-ok": retirer(D[d.liste], d.id); sauver(); fermerFenetre(); if (d.retour) retour(); else rafraichir(); break;
      case "ajouter-personne":
        ouvrirFenetre("Nouvelle personne", '<label class="champ">Prénom ou repère<input id="np-nom" maxlength="60" placeholder="Ex. : Collaborateur A"></label><label class="champ">Poste<input id="np-role" maxlength="60"></label>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="personne-ok">Ajouter</button>');
        setTimeout(function () { var x = $("#np-nom"); if (x) x.focus(); }, 50); break;
      case "personne-ok": { var nm = $("#np-nom").value.trim(); if (!nm) { toast("Indique un nom ou un repère."); break; } var np = { id: id(), nom: nm, role: $("#np-role").value.trim(), etat: "bien", prochain: "", rythme: "", notes: [], promesses: [] }; D.equipe.push(np); sauver(); fermerFenetre(); aller("personne", { id: np.id }); break; }
      case "promesse": { var px = trouver(D.equipe, d.id); px.promesses[+d.i].fait = b.checked; sauver(); setTimeout(rafraichir, 150); break; }
      case "cr-action": { var c = trouver(D.cr, d.id); if (c) { enregistrerCR(b.closest("form"), true); c.actions[+d.i].fait = b.checked; sauver(); setTimeout(rafraichir, 150); } else { brouillonCR().actions[+d.i].fait = b.checked; } break; }
      case "cr-ajout-action": {
        var f = b.closest("form"), at = f.a_t.value.trim(); if (!at) { toast("Écris d'abord l'action."); break; }
        var cr = enregistrerCR(f, true); modifie = false; cr.actions.push({ t: at, qui: f.a_qui.value.trim(), quand: f.a_quand.value, fait: false }); sauver(); courant.p.id = cr.id; rafraichir(); break;
      }
      case "partager-cr": { var c2 = trouver(D.cr, d.id); if (N) N.partagerTexte(c2.titre, texteCR(c2)); else copier(texteCR(c2)); break; }
      case "processus-vide": { var nx = { id: id(), titre: "Nouveau processus", domaine: "Mon processus", etapes: [] }; D.processus.push(nx); sauver(); aller("processusEdit", { id: nx.id }); break; }
      case "processus-depuis": { var m = PROC.filter(function (x) { return x.id === d.id; })[0]; var ni = { id: id(), titre: m.titre, domaine: m.domaine, modele: m.id, etapes: m.etapes.map(function (e) { return { titre: e.titre, detail: e.detail, controle: e.controle, fait: false }; }) }; D.processus.push(ni); sauver(); aller("processusEdit", { id: ni.id }, true); toast("Processus créé : coche chaque étape."); break; }
      case "etape": { var pr = trouver(D.processus, d.id); pr.etapes[+d.i].fait = b.checked; sauver(); setTimeout(rafraichir, 150); break; }
      case "etape-suppr": { var pr2 = trouver(D.processus, d.id); pr2.etapes.splice(+d.i, 1); sauver(); rafraichir(); break; }
      case "processus-raz": { var pr3 = trouver(D.processus, d.id); pr3.etapes.forEach(function (e) { e.fait = false; }); sauver(); rafraichir(); break; }
      case "favori": { var i = D.favoris.indexOf(d.cle); if (i >= 0) D.favoris.splice(i, 1); else D.favoris.push(d.cle); sauver(); rafraichir(); break; }
      case "projet-fait": { var pj = trouver(D.projets, d.id); pj.statut = "fait"; pj.fini = aujourdhui(); sauver(); toast("Bravo ! Un projet de plus dans ta liste."); retour(); break; }
      case "ouvrir": ouvrirLien(d.url); break;
      case "course": { var co = trouver(D.courses, d.id); co.fait = b.checked; sauver(); setTimeout(rafraichir, 150); break; }
      case "courses-vider": D.courses = D.courses.filter(function (x) { return !x.fait; }); sauver(); rafraichir(); break;
      case "partager-courses": { var tc = D.courses.filter(function (x) { return !x.fait; }).map(function (x) { return "- " + x.t; }).join("\n"); if (N) N.partagerTexte("Liste de courses", tc); else copier(tc); break; }
      case "editer-tache": { var te = trouver(D.taches, d.id); if (!te) break;
        ouvrirFenetre("Modifier la tâche", '<label class="champ">Tâche<input id="te-titre" maxlength="140" value="' + esc(te.titre) + '"></label><label class="champ">Catégorie<select id="te-cat">' + ["Travail", "Famille", "Perso"].map(function (c) { return '<option' + (te.cat === c ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select></label><div class="ligne-champs"><label class="champ">Pour le<input type="date" id="te-date" value="' + esc(te.date || "") + '"></label><label class="champ">Heure<input type="time" id="te-heure" value="' + esc(te.heure || "") + '"></label></div><label class="champ">Répéter<select id="te-rep">' + optionsRep(te.rep) + '</select></label>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="tache-ok" data-id="' + te.id + '">Enregistrer</button>'); break; }
      case "tache-ok": { var tk = trouver(D.taches, d.id); var tt2 = $("#te-titre").value.trim(); if (!tt2) { toast("La tâche ne peut pas être vide."); break; } tk.titre = tt2; tk.cat = $("#te-cat").value; var rp = $("#te-rep").value, nd = $("#te-date").value; if (rp && !nd) nd = aujourdhui(); if (rp !== (tk.rep || "") || nd !== tk.date) tk.debut = nd; tk.rep = rp; tk.date = nd; tk.heure = $("#te-heure").value; sauver(); fermerFenetre(); rafraichir(); toast("Tâche modifiée."); break; }
      case "editer-papier": case "editer-date": { var estP = a === "editer-papier", lp = estP ? D.papiers : D.dates, xp = trouver(lp, d.id); if (!xp) break;
        ouvrirFenetre(estP ? "Modifier l'échéance" : "Modifier la date", '<label class="champ">' + (estP ? "Papier ou contrat" : "Quoi") + '<input id="pe-titre" maxlength="80" value="' + esc(xp.titre) + '"></label><label class="champ">' + (estP ? "Échéance" : "Date") + '<input type="date" id="pe-date" value="' + esc(estP ? xp.echeance : xp.date) + '"></label>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="papier-ok" data-liste="' + (estP ? "papiers" : "dates") + '" data-id="' + xp.id + '">Enregistrer</button>'); break; }
      case "papier-ok": { var xq = trouver(D[d.liste], d.id), tq = $("#pe-titre").value.trim(), dq = $("#pe-date").value; if (!tq || !dq) { toast("Remplis le nom et la date."); break; } xq.titre = tq; if (d.liste === "papiers") xq.echeance = dq; else xq.date = dq; sauver(); fermerFenetre(); rafraichir(); toast("Modifié."); break; }
      case "promesse-suppr": { e.preventDefault(); var pp = trouver(D.equipe, d.id); pp.promesses.splice(+d.i, 1); sauver(); rafraichir(); break; }
      case "note-suppr": { var pn = trouver(D.equipe, d.id); pn.notes.splice(+d.i, 1); sauver(); rafraichir(); toast("Note supprimée."); break; }
      case "service": ouvrirService(d.id); break;
      case "resto-commander": { var rs = trouver(D.restos, d.id); if (rs) { ouvrirService(rs.service); toast(rs.plat ? "Ton plat habituel : " + rs.plat : "Bonne commande !"); } break; }
      case "resto-ajout":
        ouvrirFenetre("Nouveau restaurant", '<label class="champ">Restaurant<input id="rs-nom" maxlength="60"></label><label class="champ">Service<select id="rs-service">' + SERVICES.map(function (sv) { return '<option value="' + sv.id + '">' + sv.nom + '</option>'; }).join("") + '</select></label><label class="champ">Plat habituel<input id="rs-plat" maxlength="80"></label><label class="champ">Prix habituel (€)<input id="rs-prix" inputmode="decimal" maxlength="10"></label>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="resto-ok">Ajouter</button>');
        break;
      case "resto-ok": { var rn = $("#rs-nom").value.trim(); if (!rn) { toast("Indique le nom du restaurant."); break; } D.restos.push({ id: id(), nom: rn, service: $("#rs-service").value, plat: $("#rs-plat").value.trim(), prix: num($("#rs-prix").value) || "" }); sauver(); fermerFenetre(); rafraichir(); break; }
      case "livraison-budget":
        ouvrirFenetre("Prix de la commande", '<label class="champ">Restaurant ou service<input id="lb-nom" maxlength="60" list="lb-liste"></label><datalist id="lb-liste">' + D.restos.map(function (r) { return '<option value="' + esc(r.nom) + '">'; }).join("") + '</datalist><label class="champ">Montant (€)<input id="lb-montant" inputmode="decimal" maxlength="10"></label>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" data-act="livraison-budget-ok">Ajouter au budget</button>');
        break;
      case "livraison-budget-ok": { var lm = num($("#lb-montant").value); if (!lm) { toast("Montant invalide."); break; } D.budget.push({ id: id(), mois: aujourdhui().slice(0, 7), libelle: "Livraison : " + ($("#lb-nom").value.trim() || "repas"), montant: lm, type: "dep" }); sauver(); fermerFenetre(); toast("Ajouté au budget du mois."); break; }
      case "drive": ouvrirLien(d.url); break;
      case "repas-hasard": $$('[data-form="repas"] input').forEach(function (inp) { if (!inp.value) inp.value = REPAS[Math.floor(Math.random() * REPAS.length)] || ""; }); break;
      case "budget-mois": { var bm = dateDe((courant.p.mois || aujourdhui().slice(0, 7)) + "-01"); bm.setMonth(bm.getMonth() + (+d.v)); courant.p.mois = iso(bm).slice(0, 7); rafraichir(); break; }
      case "budget-copier": { var mo = dateDe(d.mois + "-01"); mo.setMonth(mo.getMonth() + 1); var ms = iso(mo).slice(0, 7); D.budget.filter(function (x) { return x.mois === d.mois; }).forEach(function (x) { if (D.budget.some(function (y) { return y.mois === ms && y.libelle === x.libelle && y.montant === x.montant; })) return; D.budget.push({ id: id(), mois: ms, libelle: x.libelle, montant: x.montant, type: x.type }); }); sauver(); courant.p.mois = ms; rafraichir(); toast("Lignes reprises en " + MOIS[mo.getMonth()] + "."); break; }
      case "activite-tache": D.taches.push({ id: id(), titre: d.titre, cat: "Famille", date: "", prio: false, fait: false }); sauver(); toast("Ajoutée à tes tâches."); break;
      case "cal-mois": { var cm = dateDe((courant.p.mois || (courant.p.jour || aujourdhui()).slice(0, 7)) + "-01"); cm.setMonth(cm.getMonth() + (+d.v)); courant.p.mois = iso(cm).slice(0, 7); rafraichir(); break; }
      case "cal-jour": courant.p.jour = d.v; courant.p.mois = d.v.slice(0, 7); rafraichir(); break;
      case "traduire": lancerTraduction(); break;
      case "tr-copier": copier(TR.resultat); break;
      case "tr-partager": if (N) N.partagerTexte("Traduction", TR.resultat); else copier(TR.resultat); break;
      case "tr-enregistrer": if (N) N.enregistrerFichier((TR.nom ? TR.nom.replace(/\.[^.]+$/, "") : "traduction") + "-" + TR.cible + ".txt", TR.resultat, "text/plain"); else telecharger("traduction.txt", TR.resultat); break;
      case "tr-ecouter": Voix.dire(TR.resultat); break;
      case "tr-appli": { var tx2 = ($("#tr-texte") || {}).value || TR.texte; if (!tx2.trim()) { toast("Choisis un fichier ou écris un texte d'abord."); break; } if (N && N.traduireAvecAppli) N.traduireAvecAppli(tx2); else window.open("https://translate.google.com/?sl=auto&tl=fr&op=translate&text=" + encodeURIComponent(tx2.slice(0, 4500))); break; }
      case "partager-trad": { var tr = trouver(D.traductions, d.id); if (N) N.partagerTexte(tr.titre, tr.texte); else copier(tr.texte); break; }
      case "voyage-nouveau": { var vy = { id: id(), destination: "", origine: "", adultes: "2", enfants: "0", budget: {}, bagages: {} }; D.voyages.push(vy); sauver(); aller("voyage", { id: vy.id }); break; }
      case "bagage": { var vb = trouver(D.voyages, d.id); vb.bagages = vb.bagages || {}; vb.bagages[d.k] = b.checked; sauver(); break; }
      case "annonce": D.reglages.annonce = b.checked; sauver(); break;
      case "theme": D.reglages.theme = d.v; appliquerTheme(); sauver(); rafraichir(); break;
      case "vm-mode": VM.mode = d.v; VM.index = 0; rafraichir(); break;
      case "vm-genre": VM.genre = d.v; VM.h = d.v === "fille" ? 1.25 : 0.9; rafraichir(); essaiVoix(); break;
      case "vm-essai": essaiVoix(); break;
      case "vm-valider": D.reglages.voix = voixChoisie(); D.reglages.hauteur = VM.h; D.reglages.vitesse = VM.v; D.reglages.genre = VM.genre; sauver(); toast("Voix gardée."); Voix.dire("C'est noté, je garde cette voix."); break;
      case "voix-systeme": if (N && N.reglagesVoixSysteme) N.reglagesVoixSysteme(); break;
      case "maj-verifier": majAuto = false; if (N && N.chercherMaj) { toast("Recherche de mise à jour…"); N.chercherMaj(); } else toast("Les mises à jour se font dans l'appli Android."); break;
      case "maj-installer": { var mb = $("#maj-barre"); if (mb) mb.hidden = false; var mm = $("#maj-message"); if (mm) mm.textContent = "Chargement…"; if (N) N.installerMaj(); break; }
      case "reglages-appli": if (N && N.ouvrirReglagesAppli) N.ouvrirReglagesAppli(); break;
      case "sauvegarder":
        if (verrouille()) ouvrirFenetre("Code demandé", '<p>La sauvegarde complète contient tes notes d\'équipe.</p>' + champCode("export", "Code à 6 chiffres"), '<button class="bouton discret" data-act="export-sans">Sans la partie Manager</button><button class="bouton" data-act="export-code">Sauvegarde complète</button>');
        else exporter(D);
        break;
    }
  });
  function exporter(donnees) {
    App._export = true; var js = JSON.stringify({ application: "Super Papa", date: aujourdhui(), donnees: donnees });
    if (N && N.enregistrerFichier) N.enregistrerFichier("super-papa-sauvegarde-" + aujourdhui() + ".json", js, "application/json"); else telecharger("super-papa-sauvegarde.json", js);
  }
  document.addEventListener("change", function (e) {
    var t = e.target, a = t.getAttribute("data-act");
    if (t.id === "tr-fichier" && t.files[0]) { lireFichier(t.files[0]); return; }
    if (t.id === "restaurer" && t.files[0]) { restaurer(t.files[0]); return; }
    if (t.id === "tr-source") TR.source = t.value;
    if (t.id === "tr-cible") TR.cible = t.value;
    if (a === "tri-projets") { courant.p.tri = t.value; rafraichir(); }
    if (a === "cat-idees") { courant.p.cat = t.value; rafraichir(); }
    if (a === "act-age") { courant.p.age = t.value; delete courant.p.enfant; rafraichir(); }
    if (a === "act-lieu") { courant.p.lieu = t.value; rafraichir(); }
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    var fo = t.closest && t.closest("form[data-form]");
    if (fo && /^(personne|note-personne|note-guide|cr|projet|rdv|voyage|voyage-budget|repas|prenom|note|bilan|reservation)$/.test(fo.getAttribute("data-form"))) modifie = true;
    if (t.id === "tr-texte") TR.texte = t.value;
    if (t.id === "rech") { courant.p.q = t.value; $("#rech-res").innerHTML = resultats(t.value); }
    if (/^vc-/.test(t.id)) calculVoiture();
    if (/^b_/.test(t.name || "")) { var f = t.form, s = 0; ["transport", "logement", "repas", "activites", "autres"].forEach(function (k) { s += num(f["b_" + k].value); }); var e2 = $("#v-total"); if (e2) e2.textContent = euros(s); }
  });
  document.addEventListener("submit", function (e) {
    var f = e.target, type = f.getAttribute("data-form"); if (!type) return;
    e.preventDefault(); modifie = false;
    var d = f.dataset;
    switch (type) {
      case "tache": {
        var prio = f.prio.checked; if (prio && nbPrio() >= 3) { toast("Déjà 3 priorités : la tâche est ajoutée sans étoile."); prio = false; }
        var rp = f.rep.value, dt = f.date.value || (rp ? aujourdhui() : "");
        D.taches.push({ id: id(), titre: f.titre.value.trim(), cat: f.cat.value, date: dt, debut: dt, heure: f.heure.value, prio: prio, fait: false, rep: rp }); sauver(); toast("Tâche ajoutée."); rafraichir(); break;
      }
      case "personne": { var p = trouver(D.equipe, d.id); p.nom = f.nom.value.trim(); p.role = f.role.value.trim(); p.etat = f.etat.value; p.prochain = f.prochain.value; if ((p.rythme || "") !== f.rythme.value) { p.rythme = f.rythme.value; p.depuis = aujourdhui(); } sauver(); toast("Enregistré."); rafraichir(); break; }
      case "promesse": { var p2 = trouver(D.equipe, d.id); p2.promesses = p2.promesses || []; p2.promesses.push({ t: f.t.value.trim(), fait: false, d: aujourdhui() }); sauver(); rafraichir(); break; }
      case "note-personne": { var p3 = trouver(D.equipe, d.id); p3.notes = p3.notes || []; p3.notes.push({ d: aujourdhui(), t: f.t.value.trim() }); sauver(); toast("Note ajoutée."); rafraichir(); break; }
      case "note-guide": { var g = MAN.guides.filter(function (x) { return x.id === d.guide; })[0]; D.notesGuides.push({ id: id(), guide: d.guide, guideTitre: g ? g.titre : "", personne: d.personne || "", d: aujourdhui(), t: f.t.value.trim() }); sauver(); toast("Notes enregistrées."); rafraichir(); break; }
      case "cr": enregistrerCR(f, false); sauver(); toast("Compte rendu enregistré."); retour(); break;
      case "etape": { var pr = trouver(D.processus, d.id); pr.etapes.push({ titre: f.titre.value.trim(), detail: f.detail.value.trim(), controle: f.controle.value.trim(), fait: false }); sauver(); rafraichir(); break; }
      case "processus-titre": { var pr2 = trouver(D.processus, d.id); pr2.titre = f.titre.value.trim(); sauver(); rafraichir(); break; }
      case "projet": {
        var x = d.id ? trouver(D.projets, d.id) : null; var nouveau = !x;
        if (!x) { x = { id: id() }; D.projets.push(x); }
        if ((x.etape || "") !== f.etape.value.trim() || (x.notes || "") !== f.notes.value.trim() || x.statut !== f.statut.value) x.maj = aujourdhui();
        if ((x.etape || "") !== f.etape.value.trim()) delete x.etapeTache;
        ["titre", "cat", "duree", "cout", "ageLimite", "lien", "notes", "statut", "etape", "etapeDate"].forEach(function (k) { x[k] = f[k].value.trim(); });
        x.essentiel = f.essentiel.checked; if (x.statut === "fait" && !x.fini) x.fini = aujourdhui();
        sauver(); toast(nouveau ? "Projet ajouté." : "Projet enregistré."); retour(); if (courant.page === "projets") { courant.p.filtre = x.statut === "fait" ? "faits" : x.essentiel ? "essentiel" : "afaire"; rafraichir(); } break;
      }
      case "course": D.courses.push({ id: id(), t: f.t.value.trim(), fait: false }); sauver(); rafraichir(); setTimeout(function () { var i = $('[data-form="course"] input'); if (i) i.focus(); }, 50); break;
      case "repas": JSEM.forEach(function (j) { D.repas[j] = f[j].value.trim(); D.repasLivre[j] = f["livre_" + j].checked; }); sauver(); toast("Menu enregistré."); break;
      case "budget": { var mt = num(f.montant.value); if (!mt) { toast("Montant invalide."); break; } D.budget.push({ id: id(), mois: d.mois, libelle: f.libelle.value.trim(), montant: mt, type: f.type.value }); sauver(); rafraichir(); break; }
      case "papier": D.papiers.push({ id: id(), titre: f.titre.value.trim(), echeance: f.echeance.value }); sauver(); toast("Échéance ajoutée, avec rappels."); rafraichir(); break;
      case "date": D.dates.push({ id: id(), titre: f.titre.value.trim(), date: f.date.value }); sauver(); toast("Date ajoutée."); rafraichir(); break;
      case "rdv": {
        var r = d.id ? trouver(D.rdv, d.id) : null; if (!r) { r = { id: id() }; D.rdv.push(r); }
        ["titre", "date", "heure", "duree", "lieu", "cat", "rappel", "notes", "rep"].forEach(function (k) { r[k] = f[k].value.trim(); });
        sauver(); cacheTel = {};
        if (f.tel.checked && N && N.ajouterAgendaTelephone) {
          var hh = (r.heure || "09:00").split(":"); var deb = dateDe(r.date); deb.setHours(+hh[0], +hh[1], 0, 0);
          N.ajouterAgendaTelephone(r.titre, r.lieu, deb.getTime(), deb.getTime() + (+r.duree || 60) * 60000, !r.heure);
        }
        toast("Rendez-vous enregistré."); retour(); break;
      }
      case "deverrou": deverrouiller(f); break;
      case "note": { var t0 = f.t.value.trim(); if (!t0) { toast("La note est vide."); break; } var nt = d.id ? trouver(D.notes, d.id) : null; if (!nt) { nt = { id: id(), d: horodate() }; D.notes.push(nt); } nt.t = t0; sauver(); toast("Note enregistrée."); retour(); break; }
      case "bilan": garderPriorites(f); break;
      case "enfant": { var an = num(f.annee.value), cet = new Date().getFullYear(); if (!(an >= cet - 40 && an <= cet)) { toast("Écris une année de naissance, par exemple " + (cet - 6) + "."); break; } D.enfants.push({ id: id(), surnom: f.surnom.value.trim(), annee: an }); sauver(); rafraichir(); break; }
      case "prenom": D.prenom = f.prenom.value.trim(); sauver(); toast("Enregistré."); break;
    }
  });
  var brouillon = null;
  function brouillonCR() { return brouillon || (brouillon = { actions: [] }); }
  function enregistrerCR(f, silencieux) {
    var c = f.dataset.id ? trouver(D.cr, f.dataset.id) : null;
    if (!c) { c = { id: id(), actions: [] }; D.cr.push(c); f.dataset.id = c.id; }
    c.titre = f.titre.value.trim() || "Réunion du " + dateCourte(f.date.value || aujourdhui()); c.date = f.date.value || aujourdhui();
    c.presents = f.presents.value.trim(); c.texte = f.texte.value; c.decisions = f.decisions.value;
    return c;
  }

  // ---------- Dictée ----------
  var rappelDictee = null;
  function dicterPour(cb) {
    rappelDictee = cb;
    if (N && N.dicter) { N.dicter(); return; }
    var R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { toast("La dictée n'est pas disponible ici. Utilise le micro du clavier."); return; }
    var r = new R(); r.lang = "fr-FR"; r.onresult = function (e) { App.dictee(e.results[0][0].transcript); }; r.onerror = function () { App.dicteeErreur("Rien entendu."); }; r.start();
  }
  function copier(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast("Copié."); }, function () { copierSecours(t); });
    else copierSecours(t);
  }
  function copierSecours(t) { var z = document.createElement("textarea"); z.value = t; document.body.appendChild(z); z.select(); try { document.execCommand("copy"); toast("Copié."); } catch (e) { toast("Copie impossible."); } z.remove(); }
  function telecharger(nom, t) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/plain" })); a.download = nom; a.click(); }
  function ouvrirLien(u) { if (!/^https?:\/\//i.test(u)) u = "https://" + u; if (N && N.ouvrir) N.ouvrir(u); else window.open(u, "_blank", "noopener"); }
  function restaurer(f) {
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var o = JSON.parse(rd.result); var dd = o.donnees || o;
        if (!dd || typeof dd !== "object" || !Array.isArray(dd.taches)) throw new Error();
        ouvrirFenetre("Restaurer cette copie ?", '<p>Copie du ' + esc(o.date ? dateLongue(o.date) : "jour inconnu") + '. Elle remplacera toutes les données actuelles de l\'appli.</p>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton" id="restaurer-ok">Restaurer</button>');
        $("#restaurer-ok").onclick = function () { if (codeActif() && !dd.code) dd.code = D.code; localStorage.setItem(CLE, JSON.stringify(dd)); charger(); appliquerTheme(); sauver(); fermerFenetre(); toast("Données restaurées."); aller("accueil"); };
      } catch (e) { toast("Ce fichier n'est pas une sauvegarde de Super Papa."); }
    };
    rd.readAsText(f);
  }
  // Détection : le moteur de page gère-t-il les espacements entre éléments (« gap ») ?
  (function () { var d = document.createElement("div"); d.style.display = "flex"; d.style.flexDirection = "column"; d.style.rowGap = "1px"; d.appendChild(document.createElement("div")); d.appendChild(document.createElement("div")); document.body.appendChild(d); if (d.scrollHeight !== 1) document.documentElement.classList.add("sans-gap"); d.remove(); })();
  function appliquerTheme() {
    var t = D.reglages.theme || "laiton"; document.documentElement.setAttribute("data-theme", t);
    document.documentElement.setAttribute("data-taille", D.reglages.taille || "normale");
    var fond = { laiton: "#15181C", acier: "#121821", clair: "#F3F1EC" }[t] || "#15181C";
    if (N && N.couleurs) try { N.couleurs(fond, t === "clair"); } catch (e) { }
  }

  // ---------- Fonctions appelées par le téléphone ----------
  var App = window.App = {
    retour: retour,
    reprendreFaits: reprendreFaits,
    ouvrirPage: function (p) { if (p === "bilan" || p === "foyer") { fermerFenetre(); aller(p); } },
    majAuto: function () { if (!N || !N.chercherMaj || window.__autotest) return; if (!$("#fenetre").hidden) return; majAuto = true; try { N.chercherMaj(); } catch (e) { } },
    toast: toast,
    dictee: function (t) { var cb = rappelDictee; rappelDictee = null; if (cb && t) cb(String(t).trim()); },
    dicteeErreur: function (m) { rappelDictee = null; toast(m); },
    voixPrete: function () {
      Voix.charger();
      if (courant && courant.page === "voix") rafraichir();
      if (!App._annonce && D.reglages.annonce && !window.__autotest) {
        App._annonce = true;
        var j = aujourdhui(), prio = D.taches.filter(function (t) { return t.prio && !t.fait; }), rdv = rdvDuJour(j);
        var msg = (D.prenom ? "Bonjour " + D.prenom + ". " : "Bonjour. ") + (prio.length ? prio.length + " priorité" + (prio.length > 1 ? "s" : "") + " aujourd'hui : " + prio.map(function (t) { return t.titre; }).join(", ") + ". " : "Pas de priorité notée pour aujourd'hui. ") + (rdv.length ? rdv.length + " rendez-vous." : "Aucun rendez-vous.");
        setTimeout(function () { Voix.dire(msg); }, 600);
      }
    },
    debutParole: function () { Voix.parle = true; majBoutonLire(); },
    finParole: function () { Voix.parle = false; majBoutonLire(); },
    accesChanges: function () { cacheTel = {}; if (courant && (courant.page === "accueil" || courant.page === "calendrier")) rafraichir(); },
    resultatMaj: function (s) {
      var r = JSON.parse(s);
      if (r.erreur) { if (!majAuto) ouvrirFenetre("Mises à jour", '<p>' + esc(r.erreur) + '</p>', '<button class="bouton" data-act="fermer">D\'accord</button>'); majAuto = false; return; }
      if (majAuto && !r.nouvelle) { majAuto = false; return; }
      majAuto = false; ouvrirMaj(r);
    },
    progresMaj: function (p) { var b = $("#maj-barre"); if (b) { b.hidden = false; b.firstChild.style.width = p + "%"; } var m = $("#maj-message"); if (m) m.textContent = "Chargement : " + p + " %"; },
    messageMaj: function (m) { var e = $("#maj-message"); if (e) e.textContent = m; else toast(m); },
    langueDetectee: function (s) {
      var r = JSON.parse(s), l = r.langue;
      if (!l || l === "und") { TR.enCours = false; etatTR("Langue non reconnue : choisis-la dans « De »."); var b = $('[data-act="traduire"]'); if (b) b.disabled = false; return; }
      TR.sourceDetectee = l.split("-")[0];
      etatTR("Langue détectée : " + nomLangue(TR.sourceDetectee) + ". Traduction…", 10);
      N.traduire(TR.texte, TR.sourceDetectee, TR.cible);
    },
    etatTraduction: function (m) { etatTR(m, 15); },
    progresTraduction: function (p) { etatTR("Traduction : " + p + " %", p); },
    traduit: function (s) {
      var r = JSON.parse(s); TR.enCours = false;
      if (r.erreur) { etatTR("Traduction impossible : " + r.erreur + ". Essaie le bouton de secours (appli Google Traduction)."); var b = $('[data-act="traduire"]'); if (b) b.disabled = false; if (App._test) App._test.trad && App._test.trad(r); return; }
      TR.resultat = r.texte; TR.etat = "Traduction terminée et enregistrée dans « Mes traductions ».";
      var src = TR.source === "auto" ? (TR.sourceDetectee || "auto") : TR.source;
      D.traductions.push({ id: id(), titre: TR.nom || TR.texte.slice(0, 40).replace(/\s+/g, " ") + (TR.texte.length > 40 ? "…" : ""), date: aujourdhui(), source: src, cible: TR.cible, texteOriginal: TR.texte.slice(0, 30000), texte: r.texte.slice(0, 120000) });
      while (D.traductions.length > 30) D.traductions.shift();
      sauver();
      if (courant.page === "traducteur") rafraichir();
      if (App._test && App._test.trad) App._test.trad(r);
    },
    progresLecture: function (p) { etatTR("Lecture du fichier : " + p + " %", p); },
    texteLu: function (s) { var r = JSON.parse(s); TR.enCours = false; if (r.erreur) etatTR("Lecture impossible : " + r.erreur); else { recu(r.texte); if (r.total > r.pages) etatTR("Attention : seules les " + r.pages + " premières pages sur " + r.total + " ont été lues. " + TR.etat); } if (App._test && App._test.lu) App._test.lu(r); },
    enregistre: function (ok) { toast(ok ? "Fichier enregistré." : "Enregistrement annulé."); if (ok && App._export) { D.derniereExport = aujourdhui(); sauver(); if (courant.page === "reglages") rafraichir(); } App._export = false; }
  };
  // Accès pour le test automatique
  App._interne = { EXT: EXT, attrs: attrs, dicterPour: dicterPour, copier: copier, euros: euros, dateCourte: dateCourte, dateLongue: dateLongue, dateDe: dateDe, iso: iso, pad: pad, aujourdhui: aujourdhui, joursAvant: joursAvant, lendemain: lendemain, trouver: trouver, retirer: retirer, BAGAGES: BAGAGES, envoyerRappels: envoyerRappels, proposerAnnulation: proposerAnnulation, champModifie: function (v) { modifie = v; }, estModifie: function () { return modifie; }, occurrence: occurrence, chercher: chercher, cocher: cocher, verrouille: verrouille, expirer: function () { ouvertLe = 0; }, entete: entete, esc: esc, I: I, ico: ico, ouvrirFenetre: ouvrirFenetre, fermerFenetre: fermerFenetre, toast: toast, rafraichir: rafraichir, retour: retour, APRES: APRES, ouvrirLien: ouvrirLien, num: num, id: id, D: function () { return D; }, aller: aller, PAGES: PAGES, NOMS: NOMS_PAGES, texteDepuisZip: texteDepuisZip, lancerTraduction: lancerTraduction, inflerBrut: inflerBrut, TR: TR, sauver: sauver, charger: charger, prochaineDate: prochaineDate, calculVoiture: calculVoiture, courant: function () { return courant; }, pile: function () { return pile; } };

  // ---------- Démarrage ----------
  appliquerTheme();
  if (retrouvees) { sauver(); setTimeout(function () { toast("Tes données ont été retrouvées grâce à la copie automatique."); }, 600); }
  courant = { page: "accueil", p: {} };
  rendre();
  reprendreFaits();
  envoyerRappels();
  document.addEventListener("visibilitychange", function () { if (document.hidden) return; reprendreFaits(); reverrouiller(); });
  setInterval(function () { reverrouiller(); if (!document.hidden) reprendreFaits(); }, 15000);
  if (N && N.majFaite) { try { var vm = N.majFaite(); if (vm) setTimeout(function () { toast("Mise à jour installée : version " + vm + "."); }, 400); } catch (e) { } }
  setInterval(function () { if (!document.hidden) App.majAuto(); }, 30 * 60000);
  if (!N && window.speechSynthesis) App.voixPrete();
})();
