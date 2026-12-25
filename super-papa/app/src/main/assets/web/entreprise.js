/* Super Papa — « Mon entreprise » : mon poste, ma chaîne de travail, ma société, stocks et prix, point de la semaine.
   Tout reste dans le téléphone (I.D().entreprise). Sur Internet ne partent que le nom de société cherché et les codes des statistiques publiques. */
(function () {
  "use strict";
  var A = window.App && App._interne, E = window.ENT_DONNEES;
  if (!A || !E) return;
  var N = window.Natif || null;
  var esc = A.esc, ico = A.ico, PAGES = A.PAGES, APRES = A.APRES;
  var API_SOCIETE = "https://recherche-entreprises.api.gouv.fr/search";
  var API_STATS = "https://ec.europa.eu/eurostat/api/";

  // ---------- Données ----------
  function D() {
    var d = A.D(); if (!d.entreprise) d.entreprise = {};
    var e = d.entreprise;
    if (!e.poste) e.poste = {};
    if (!e.poste.logiciels) e.poste.logiciels = [];
    if (!e.poste.resp) e.poste.resp = [];
    ["etapes", "releves", "produits", "prixReleves"].forEach(function (k) { if (!e[k]) e[k] = []; });
    if (!e.marche) e.marche = {};
    if (!e.unite) e.unite = "unité";
    if (e.alerte === undefined) e.alerte = 5;
    return e;
  }
  function sauver() { A.sauver(); }
  function trouver(l, i) { for (var k = 0; k < l.length; k++) if (l[k].id === i) return l[k]; return null; }
  function position(l, i) { for (var k = 0; k < l.length; k++) if (l[k].id === i) return k; return -1; }
  function libelle(liste, cle) { for (var k = 0; k < liste.length; k++) if (liste[k][0] === cle) return liste[k][1]; return ""; }
  function accesPrix() { return D().poste.prix === "oui"; }

  // ---------- Nombres ----------
  // Lit un nombre écrit à la française ; rend null si la case est vide ou illisible.
  function lireNombre(v) {
    var s = String(v == null ? "" : v).replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
    if (s === "" || !/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
    var n = parseFloat(s); return isFinite(n) ? n : null;
  }
  function f(n, dec) {
    if (n === null || n === undefined || !isFinite(n)) return "—";
    return Number(n).toLocaleString("fr-FR", { maximumFractionDigits: dec === undefined ? 1 : dec });
  }
  function eur(n) { return n === null || n === undefined || !isFinite(n) ? "—" : Number(n).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; }
  function saisie(n) { return n === null || n === undefined || n === "" ? "" : String(n).replace(".", ","); }
  function pl(n, mot) { return f(n, 0) + " " + mot + (n >= 2 ? "s" : ""); }

  // « 5 unités », ou « 5 (palette) » quand l'unité est choisie par l'utilisateur
  function enUnites(n) { var u = D().unite; return f(n) + (u === "unité" ? (n >= 2 ? " unités" : " unité") : " (" + u + ")"); }

  // ---------- Calculs (chaîne) ----------
  // r : personnes, temps (minutes d'une personne pour une unité), quantite, duree (heures), arret (minutes), rebuts, cout (€ de l'heure par personne)
  function calcEtape(r) {
    var p = r.personnes, t = r.temps, q = r.quantite, h = r.duree, arr = r.arret || 0, reb = r.rebuts || 0, c = r.cout;
    var o = { capacite: null, cadence: null, occupation: null, dispo: null, perdu: null, perduArrets: null, perduRebuts: null, coutJour: null, coutUnite: null, bonnes: null };
    if (h > 0) o.dispo = Math.max(0, h * 60 - arr);
    if (p > 0 && t > 0 && o.dispo !== null) o.capacite = p * o.dispo / t;
    if (q !== null && q !== undefined) {
      o.bonnes = Math.max(0, q - reb);
      if (h > 0) o.cadence = q / h;
      if (p > 0 && t > 0 && o.dispo > 0) o.occupation = 100 * q * t / (p * o.dispo);
    }
    if (p > 0) { o.perduArrets = arr * p; o.perduRebuts = t > 0 ? reb * t : 0; o.perdu = o.perduArrets + o.perduRebuts; }
    if (c > 0 && p > 0 && h > 0) { o.coutJour = p * h * c; if (o.bonnes > 0) o.coutUnite = o.coutJour / o.bonnes; }
    return o;
  }
  // lignes : [{etape, r}] dans l'ordre de la chaîne. L'étape qui bloque est celle de plus petite capacité.
  function calcChaine(lignes) {
    var res = { capacite: null, bloque: null, detail: [], sans: [], coutUnite: null, coutJour: null, coutComplet: lignes.length > 0 };
    var somme = 0, jour = 0;
    lignes.forEach(function (l, i) {
      var c = l.r ? calcEtape(l.r) : null;
      res.detail.push(c);
      if (!c || c.capacite === null) res.sans.push(i);
      else if (res.capacite === null || c.capacite < res.capacite) { res.capacite = c.capacite; res.bloque = i; }
      if (!c || c.coutUnite === null) res.coutComplet = false; else { somme += c.coutUnite; jour += c.coutJour; }
    });
    if (res.coutComplet) { res.coutUnite = somme; res.coutJour = jour; }
    return res;
  }
  function copie(r) { var o = {}; for (var k in r) o[k] = r[k]; return o; }
  // Meilleur déplacement d'une personne d'une étape vers une autre (suppose qu'elle sait faire les deux).
  function equilibrer(lignes) {
    var base = calcChaine(lignes); if (base.capacite === null) return null;
    var mieux = null;
    lignes.forEach(function (de, i) {
      if (!de.r || !(de.r.personnes >= 2)) return;
      lignes.forEach(function (vers, j) {
        if (i === j || !vers.r || !(vers.r.personnes > 0)) return;
        var essai = lignes.map(function (l) { return { etape: l.etape, r: l.r ? copie(l.r) : null }; });
        essai[i].r.personnes -= 1; essai[j].r.personnes += 1;
        var c = calcChaine(essai);
        if (c.capacite > (mieux ? mieux.capacite : base.capacite) + 1e-6) mieux = { de: i, vers: j, capacite: c.capacite, gain: c.capacite - base.capacite };
      });
    });
    return mieux;
  }
  // Essai « et si » sur une étape. quoi : personne | temps | arrets
  function simuler(lignes, i, quoi, marge) {
    var base = calcChaine(lignes); if (base.capacite === null || !lignes[i] || !lignes[i].r) return null;
    var essai = lignes.map(function (l) { return { etape: l.etape, r: l.r ? copie(l.r) : null }; }), r = essai[i].r;
    if (quoi === "personne") r.personnes = (r.personnes || 0) + 1;
    else if (quoi === "temps") r.temps = r.temps * 0.9;
    else r.arret = (r.arret || 0) / 2;
    var c = calcChaine(essai), gain = c.capacite - base.capacite;
    var o = { avant: base.capacite, apres: c.capacite, gain: gain, bloqueApres: c.bloque, valeur: null, depense: null, net: null, coutAvant: null, coutApres: null };
    if (quoi === "personne" && r.cout > 0 && r.duree > 0) o.depense = r.cout * r.duree;
    else if (quoi !== "personne") o.depense = 0;
    if (marge > 0) { o.valeur = gain * marge; if (o.depense !== null) o.net = o.valeur - o.depense; }
    function coutJour(l) { var s = 0; for (var k = 0; k < l.length; k++) { var x = l[k].r; if (!x || !(x.cout > 0 && x.personnes > 0 && x.duree > 0)) return null; s += x.cout * x.personnes * x.duree; } return s; }
    var a = coutJour(lignes), b = coutJour(essai);
    if (a !== null && base.capacite > 0) o.coutAvant = a / base.capacite;
    if (b !== null && c.capacite > 0) o.coutApres = b / c.capacite;
    return o;
  }

  // ---------- Calculs (stocks) ----------
  function achatsTries(p) { return (p.achats || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.n || 0) - (b.n || 0); }); }
  function calcProduit(p, seuilHausse) {
    var tous = achatsTries(p), achats = tous.filter(function (a) { return !a.devis; });
    var o = { dernier: null, precedent: null, hausse: null, alerteHausse: false, valeur: null, jours: null, aCommander: false, fournisseurs: [], ecart: null };
    if (achats.length) o.dernier = achats[achats.length - 1];
    if (achats.length > 1) o.precedent = achats[achats.length - 2];
    if (o.dernier && o.precedent && o.precedent.prix > 0) { o.hausse = 100 * (o.dernier.prix - o.precedent.prix) / o.precedent.prix; o.alerteHausse = o.hausse >= seuilHausse - 1e-9 && o.hausse > 0; }
    if (o.dernier && p.quantite !== null && p.quantite !== undefined) o.valeur = p.quantite * o.dernier.prix;
    if (p.conso > 0 && p.quantite >= 0) o.jours = p.quantite / (p.conso / 7);
    if (p.seuil !== null && p.seuil !== undefined && p.quantite !== null && p.quantite !== undefined) o.aCommander = p.quantite <= p.seuil;
    var par = {};
    tous.forEach(function (a) { par[String(a.fournisseur || "Sans nom").toLowerCase()] = a; });
    for (var k in par) o.fournisseurs.push(par[k]);
    o.fournisseurs.sort(function (a, b) { return a.prix - b.prix; });
    if (o.fournisseurs.length > 1 && o.fournisseurs[0].prix > 0) {
      var mn = o.fournisseurs[0].prix, mx = o.fournisseurs[o.fournisseurs.length - 1].prix;
      o.ecart = { montant: mx - mn, pc: 100 * (mx - mn) / mn };
    }
    return o;
  }
  function caseTableur(v) {
    var s = typeof v === "number" ? String(v).replace(".", ",") : String(v == null ? "" : v);
    if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function tableur() {
    var l = [["Produit", "Unité", "Quantité en stock", "Seuil de commande", "Date", "Fournisseur", "Nature", "Prix par unité (€)", "Quantité achetée", "Valeur du stock au dernier prix (€)"]];
    D().produits.forEach(function (p) {
      var c = calcProduit(p, D().alerte), t = achatsTries(p), v = c.valeur === null ? "" : Math.round(c.valeur * 100) / 100;
      if (!t.length) l.push([p.nom, p.unite, p.quantite == null ? "" : p.quantite, p.seuil == null ? "" : p.seuil, "", "", "", "", "", ""]);
      t.forEach(function (a) { l.push([p.nom, p.unite, p.quantite == null ? "" : p.quantite, p.seuil == null ? "" : p.seuil, a.date, a.fournisseur, a.devis ? "Devis" : "Achat", a.prix, a.qte == null ? "" : a.qte, v]); });
    });
    return "\ufeff" + l.map(function (r) { return r.map(caseTableur).join(";"); }).join("\r\n");
  }

  // ---------- Internet ----------
  var attentes = {}, compteur = 0;
  var ancienneReponse = App.domoReponse;
  App.domoReponse = function (r, s) {
    if (attentes[r]) { var fn = attentes[r]; delete attentes[r]; fn(s); return; }
    if (ancienneReponse) ancienneReponse(r, s);
  };
  function messageCode(code) {
    if (code === 429) return "Trop de demandes d'un coup : attends quelques secondes puis réessaie.";
    return "Le service public ne répond pas comme prévu (code " + code + "). Réessaie plus tard.";
  }
  function lireJson(texte, ok, ko) {
    var o; try { o = JSON.parse(texte); } catch (e) { ko("Réponse illisible du service. Réessaie plus tard."); return; }
    ok(o);
  }
  // Lecture directe ; si la page n'a pas le droit de lire la réponse, le téléphone fait l'appel.
  function telecharger(url, ok, ko) {
    if (navigator.onLine === false) { ko("Pas de connexion Internet."); return; }
    var fini = false;
    function reussi(o) { if (fini) return; fini = true; clearTimeout(delai); ok(o); }
    function rate(m) { if (fini) return; fini = true; clearTimeout(delai); ko(m); }
    var delai = setTimeout(function () { rate("Le service met trop de temps à répondre. Réessaie."); }, 20000);
    function parTelephone() {
      if (!N || !N.domo) { rate("Connexion impossible. Vérifie Internet et réessaie."); return; }
      var r = "ent" + (++compteur);
      attentes[r] = function (s) {
        var rep; try { rep = typeof s === "string" ? JSON.parse(s) : s; } catch (e) { rate("Réponse illisible du téléphone."); return; }
        if (rep && rep.statut && rep.statut >= 400) { rate(messageCode(rep.statut)); return; }
        if (!rep || rep.ok === false || !rep.corps) { rate("Connexion impossible. Vérifie Internet et réessaie."); return; }
        lireJson(rep.corps, reussi, rate);
      };
      try { N.domo(JSON.stringify({ type: "http", methode: "GET", url: url, delai: 15000 }), r); } catch (e) { delete attentes[r]; rate("Connexion impossible."); }
    }
    if (!window.fetch) { parTelephone(); return; }
    fetch(url).then(function (rep) {
      if (!rep.ok) { rate(messageCode(rep.status)); return; }
      rep.text().then(function (t) { lireJson(t, reussi, rate); }, parTelephone);
    }, parTelephone);
  }

  // ---------- Morceaux d'écran ----------
  function tete(titre, sous, opts) { opts = opts || {}; opts.sous = sous; return A.entete("Mon entreprise", titre, opts); }
  function bouton(page, texte, classe, extra) { return '<button class="bouton ' + (classe || "") + '" data-act="aller" data-page="' + page + '"' + (extra || "") + '>' + texte + '</button>'; }
  function ligne(page, titre, sous, extra, droite) { return '<button class="ligne" data-act="aller" data-page="' + page + '"' + (extra || "") + '><div class="corps"><b>' + esc(titre) + '</b><span class="doux petit">' + esc(sous) + '</span></div>' + (droite || "") + '</button>'; }
  function champ(nom, texte, valeur, attrs) { return '<label class="champ">' + esc(texte) + '<input name="' + nom + '" value="' + esc(valeur == null ? "" : valeur) + '" ' + (attrs || "") + '></label>'; }
  function nombre(nom, texte, valeur) { return champ(nom, texte, saisie(valeur), 'inputmode="decimal" autocomplete="off" maxlength="14"'); }
  function choix(nom, texte, liste, v) { return '<label class="champ">' + esc(texte) + '<select name="' + nom + '">' + liste.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? " selected" : "") + '>' + esc(o[1]) + '</option>'; }).join("") + '</select></label>'; }
  function cases(nom, liste, coches, type) { return '<div class="liste">' + liste.map(function (o) { return '<label class="ligne"><input type="' + (type || "checkbox") + '" class="coche" name="' + nom + '" value="' + esc(o[0]) + '"' + (coches.indexOf(o[0]) >= 0 ? " checked" : "") + '><div class="corps"><b>' + esc(o[1]) + '</b></div></label>'; }).join("") + '</div>'; }
  function chiffre(v, texte) { return '<div class="chiffre"><b class="ent-nombre">' + esc(v) + '</b><span>' + esc(texte) + '</span></div>'; }
  function suppr(act, id, texte, extra) { return '<button class="rond" data-act="' + act + '" data-id="' + id + '"' + (extra || "") + ' aria-label="' + esc(texte) + '">' + A.I.poubelle + '</button>'; }
  function lien(url, texte) { return '<button class="bouton discret plein" data-act="e-lien" data-url="' + esc(url) + '">' + esc(texte) + '</button>'; }
  function coupe(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + "…" : s; }

  // Graphique en barres horizontales
  function barres(donnees, unite) {
    var max = 0; donnees.forEach(function (d) { if (d.v > max) max = d.v; });
    if (!(max > 0)) return "";
    return '<div class="ent-barres">' + donnees.map(function (d) {
      var l = d.v === null ? 0 : Math.max(1, 100 * d.v / max);
      return '<div class="ent-barre' + (d.fort ? " fort" : "") + '"><div class="ent-barre-tete"><span>' + esc(d.nom) + '</span><b>' + (d.v === null ? "à saisir" : f(d.v) + " " + esc(unite)) + '</b></div><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="ent-fond" x="0" y="0" width="100" height="8"></rect><rect class="ent-plein" x="0" y="0" width="' + l.toFixed(2) + '" height="8"></rect></svg></div>';
    }).join("") + '</div>';
  }
  // Courbe simple : points [{x: libellé, v: nombre}]
  function courbe(points, titre) {
    if (points.length < 2) return "";
    var mn = points[0].v, mx = points[0].v; points.forEach(function (p) { mn = Math.min(mn, p.v); mx = Math.max(mx, p.v); });
    var e = mx - mn || 1;
    var pts = points.map(function (p, i) { return (4 + 292 * i / (points.length - 1)).toFixed(1) + "," + (mx === mn ? 40 : 74 - 68 * (p.v - mn) / e).toFixed(1); }).join(" ");
    return '<figure class="ent-courbe"><svg viewBox="0 0 300 80" role="img" aria-label="' + esc(titre) + '"><polyline points="' + pts + '"></polyline></svg><figcaption><span>' + esc(points[0].x) + " : " + f(points[0].v, 2) + '</span><span>' + esc(points[points.length - 1].x) + " : " + f(points[points.length - 1].v, 2) + '</span></figcaption><div class="doux petit">Plus bas : ' + f(mn, 2) + ' · plus haut : ' + f(mx, 2) + '</div></figure>';
  }

  // ---------- Accueil de la section ----------
  function fermee() {
    return A.verrouille() ? A.entete("Partie Manager", "Code demandé", { sous: "Ouvre d'abord la partie Manager avec ton code." }) + bouton("manager", "Ouvrir avec mon code", "plein") : null;
  }
  function page(nom, titre, fn) { A.NOMS[nom] = titre; PAGES[nom] = function (p) { return fermee() || fn(p || {}); }; }

  page("entreprise", "Mon entreprise", function () {
    var d = D(), q = d.poste, rec = q.fini ? E.recommander(q) : null;
    var h = tete("Mon entreprise", "Tout reste dans ton téléphone.");
    h += '<div class="liste">';
    h += ligne("entPoste", "Mon poste", q.fini ? libelle(E.POSTES, q.poste) + " · " + libelle(E.SECTEURS, q.secteur) : "Quelques questions, une par écran");
    h += ligne("entChaine", "Ma chaîne de travail", d.etapes.length ? pl(d.etapes.length, "étape") + " · " + pl(dates().length, "journée") + " saisie" + (dates().length > 1 ? "s" : "") : "Mesurer les étapes et trouver celle qui bloque");
    h += ligne("entSociete", "Ma société", d.societe ? d.societe.nom + " · lu le " + A.dateCourte(d.societe.le) : "Les informations publiques officielles");
    if (accesPrix()) h += ligne("entStocks", "Stocks et prix", d.produits.length ? pl(d.produits.length, "produit") : "Prix d'achat, fournisseurs, prix du marché");
    h += ligne("entPoint", "Mon point de la semaine", "Un résumé à partager");
    h += '</div>';
    if (!accesPrix()) h += '<div class="carte tirets"><p class="doux">La partie « Stocks et prix » apparaît si tu réponds, dans « Mon poste », que tu as accès aux prix d\'achat.</p></div>';
    if (rec) h += bouton("entOutils", "Voir les outils qu'il me faut", "plein");
    return h;
  });

  // ---------- Mon poste ----------
  var QUESTIONS = [
    { c: "secteur", q: "Dans quel secteur travaille ta société ?", type: "liste", liste: E.SECTEURS },
    { c: "domaine", q: "Quel est ton domaine précis ?", type: "texte", aide: "Exemple : tri et expédition de déchets un peu toxiques. Tu peux passer.", libre: true },
    { c: "poste", q: "Quel est ton poste ?", type: "liste", liste: E.POSTES },
    { c: "equipe", q: "Combien de personnes dans ton équipe ?", type: "liste", liste: E.TAILLES.map(function (t) { return [t, t]; }) },
    { c: "logiciels", q: "Quels logiciels utilises-tu ?", type: "cases", liste: E.LOGICIELS },
    { c: "resp", q: "De quoi es-tu responsable ?", type: "cases", liste: E.RESPONSABILITES },
    { c: "prix", q: "As-tu accès aux prix d'achat ?", type: "liste", liste: [["oui", "Oui, je vois les prix d'achat"], ["non", "Non"]] },
    { c: "souci", q: "Quel est ton principal souci en ce moment ?", type: "liste", liste: E.SOUCIS }
  ];
  page("entPoste", "Mon poste", function (p) {
    var i = Math.max(0, Math.min(QUESTIONS.length - 1, p.q || 0)), x = QUESTIONS[i], q = D().poste;
    var h = tete("Mon poste", "Question " + (i + 1) + " sur " + QUESTIONS.length);
    h += '<div class="progression"><div style="width:' + Math.round(100 * (i + 1) / QUESTIONS.length) + '%"></div></div>';
    h += '<form class="form" data-form="e-poste" data-q="' + i + '"><h3>' + esc(x.q) + '</h3>';
    if (x.type === "liste") h += cases("v", x.liste, [q[x.c] || ""], "radio");
    else if (x.type === "texte") h += '<p class="doux">' + esc(x.aide) + '</p>' + champ("v", "Mon domaine", q[x.c], 'maxlength="120"');
    else {
      h += cases("v", x.liste, q[x.c] || []);
      if (x.c === "logiciels") h += champ("autre", "Autre logiciel", q.logicielAutre, 'maxlength="80"');
    }
    h += '<div class="boutons">' + (i ? '<button class="bouton discret" type="button" data-act="e-question" data-q="' + (i - 1) + '">Question précédente</button>' : "") + '<button class="bouton" type="submit">' + (i === QUESTIONS.length - 1 ? "Voir mes outils" : "Suivant") + '</button></div></form>';
    return h;
  });

  page("entOutils", "Mes outils de poste", function () {
    var q = D().poste;
    if (!q.fini) return tete("Mes outils", "Réponds d'abord aux questions sur ton poste.") + bouton("entPoste", "Commencer", "plein");
    var r = E.recommander(q);
    var h = tete("Voilà les outils qu'il te faut", esc("Profil : " + r.nom));
    r.outils.forEach(function (o) {
      var extra = ""; for (var k in o.params) extra += ' data-' + k + '="' + esc(o.params[k]) + '"';
      h += '<div class="carte"><h3>' + esc(o.titre) + '</h3><p class="doux">Pourquoi pour toi : ' + esc(o.pourquoi) + '</p>' + bouton(o.page, "Ouvrir", "second", extra) + '</div>';
    });
    h += '<div class="carte accent"><h3>Il me manque un outil</h3><p class="doux">Décris ton besoin : l\'application prépare un fichier que tu relis puis que tu envoies toi-même.</p>' + bouton("entBesoin", "Décrire mon besoin") + '</div>';
    h += '<button class="bouton discret plein" data-act="e-question" data-q="0">Modifier mes réponses</button>';
    return h;
  });

  // ---------- Il me manque un outil ----------
  function rubriques() {
    var q = D().poste, d = D();
    var noms = function (liste, v) { return (v || []).map(function (k) { return libelle(liste, k); }).filter(Boolean).join(", "); };
    var log = noms(E.LOGICIELS, q.logiciels); if (q.logicielAutre) log += (log ? ", " : "") + q.logicielAutre;
    var l = [["secteur", "Secteur", libelle(E.SECTEURS, q.secteur)], ["domaine", "Domaine", q.domaine], ["poste", "Poste", libelle(E.POSTES, q.poste)], ["equipe", "Taille de l'équipe", q.equipe],
      ["logiciels", "Logiciels utilisés", log], ["resp", "Responsabilités", noms(E.RESPONSABILITES, q.resp)], ["prix", "Accès aux prix d'achat", q.prix === "oui" ? "Oui" : q.prix === "non" ? "Non" : ""],
      ["souci", "Principal souci", libelle(E.SOUCIS, q.souci)], ["etapes", "Étapes de la chaîne", d.etapes.map(function (e) { return libelle(E.TYPES_ETAPE, e.type); }).join(", ")],
      ["societe", "Nom de la société", d.societe ? d.societe.nom : ""]];
    return l.filter(function (x) { return x[2]; });
  }
  function texteBesoin(besoin, gardees) {
    var t = "Super Papa : demande d'un nouvel outil\nDate : " + A.dateLongue(A.aujourdhui()) + " " + A.aujourdhui().slice(0, 4) + "\n\nMon besoin :\n" + (besoin || "(à écrire)") + "\n";
    var l = rubriques().filter(function (x) { return gardees.indexOf(x[0]) >= 0; });
    if (l.length) t += "\nMon contexte :\n" + l.map(function (x) { return "- " + x[1] + " : " + x[2]; }).join("\n") + "\n";
    return t;
  }
  page("entBesoin", "Il me manque un outil", function () {
    var b = D().besoin || "", l = rubriques();
    var h = tete("Il me manque un outil", "Rien ne part tout seul : c'est toi qui envoies.");
    h += '<form class="form" data-form="e-besoin"><label class="champ">Ce qu\'il me manque<textarea name="besoin" rows="5" maxlength="2000" placeholder="Ce que je fais à la main, ce que je voudrais obtenir, à quelle fréquence…">' + esc(b) + '</textarea></label>';
    if (l.length) h += '<h3>Ce que je joins</h3><div class="liste">' + l.map(function (x) { return '<label class="ligne"><input type="checkbox" class="coche" name="r" value="' + x[0] + '"' + (x[0] === "societe" ? "" : " checked") + '><div class="corps"><b>' + esc(x[1]) + '</b><span class="doux petit ent-long">' + esc(x[2]) + '</span></div></label>'; }).join("") + '</div>';
    h += '<p class="doux">Relis l\'aperçu : n\'écris aucun nom de personne.</p><h3>Aperçu du fichier</h3><div class="texte-long" id="e-apercu">' + esc(texteBesoin(b, l.map(function (x) { return x[0]; }).filter(function (k) { return k !== "societe"; }))) + '</div>';
    h += '<div class="boutons"><button class="bouton" type="submit">Partager</button><button class="bouton second" type="button" data-act="e-besoin-fichier">Enregistrer le fichier</button></div></form>';
    return h;
  });
  function cochees(form, nom) { return Array.prototype.filter.call(form.querySelectorAll('input[name="' + nom + '"]'), function (c) { return c.checked; }).map(function (c) { return c.value; }); }
  function partager(titre, texte) { if (N && N.partagerTexte) N.partagerTexte(titre, texte); else A.copier(texte); }
  function enregistrer(nom, contenu, type) {
    if (N && N.enregistrerFichier) { N.enregistrerFichier(nom, contenu, type); return; }
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([contenu], { type: type })); a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- Ma chaîne ----------
  function dates() {
    var vus = {}, l = [], ids = {};
    D().etapes.forEach(function (e) { ids[e.id] = 1; });
    D().releves.forEach(function (r) { if (ids[r.etape] && !vus[r.date]) { vus[r.date] = 1; l.push(r.date); } });
    return l.sort();
  }
  function releveDe(etape, date) { var l = D().releves; for (var i = 0; i < l.length; i++) if (l[i].etape === etape && l[i].date === date) return l[i]; return null; }
  function lignesDu(date) {
    return D().etapes.map(function (e) {
      var r = date ? releveDe(e.id, date) : null;
      if (r) { r = copie(r); r.cout = e.cout; }
      return { etape: e, r: r };
    });
  }
  function nomEtape(e) { return e.nom || libelle(E.TYPES_ETAPE, e.type); }

  function pistes(lignes, chaine, date) {
    var l = [], logiciels = D().poste.logiciels;
    function ajouter(titre, texte, formule) { l.push({ titre: titre, texte: texte, formule: formule || "" }); }
    if (chaine.bloque !== null) {
      var b = lignes[chaine.bloque], c = chaine.detail[chaine.bloque];
      ajouter("Étape qui bloque : " + nomEtape(b.etape), (E.PISTES_ETAPE[b.etape.type] || E.PISTES_ETAPE.autre)[0],
        "Capacité = " + f(b.r.personnes) + " pers. × (" + f(b.r.duree) + " h × 60 − " + f(b.r.arret || 0) + " min) ÷ " + f(b.r.temps, 2) + " min = " + enUnites(c.capacite) + " par jour, la plus petite de la chaîne.");
      var second = (E.PISTES_ETAPE[b.etape.type] || [])[1];
      if (second) ajouter("Autre piste pour " + nomEtape(b.etape), second);
    }
    lignes.map(function (x, i) { return { x: x, c: chaine.detail[i] }; }).filter(function (o) { return o.x.r && o.c && o.c.perduArrets > 0; })
      .sort(function (a, b) { return b.c.perduArrets - a.c.perduArrets; }).slice(0, 3).forEach(function (o) {
        var r = o.x.r;
        ajouter(nomEtape(o.x.etape) + " : " + (r.cause ? libelle(E.CAUSES, r.cause).toLowerCase() : "arrêts sans cause notée"), E.PISTES_CAUSE[r.cause] || E.PISTES_CAUSE.autre,
          "Temps perdu = " + f(r.arret) + " min × " + f(r.personnes) + " pers. = " + f(o.c.perduArrets) + " min de travail" + (r.temps > 0 ? ", soit " + enUnites(o.c.perduArrets / r.temps) : "") + ".");
      });
    lignes.forEach(function (x, i) {
      var c = chaine.detail[i]; if (!x.r || !c) return;
      if (x.r.rebuts > 0 && x.r.quantite > 0) ajouter(nomEtape(x.etape) + " : des rebuts", "Note la raison de chaque rebut pendant une semaine et corrige la plus fréquente à sa source.",
        "Rebuts = " + f(x.r.rebuts) + " ÷ " + f(x.r.quantite) + " = " + f(100 * x.r.rebuts / x.r.quantite) + " %.");
      if (c.occupation > 100.5) ajouter(nomEtape(x.etape) + " : chiffres à vérifier", "La quantité dépasse ce que les chiffres permettent : vérifie le temps par unité, le nombre de personnes et la durée.",
        "Occupation = " + f(x.r.quantite) + " × " + f(x.r.temps, 2) + " ÷ (" + f(x.r.personnes) + " × " + f(c.dispo) + ") = " + f(c.occupation) + " %.");
    });
    var vus = {};
    D().etapes.map(function (e) { return e.logiciel; }).concat(logiciels).forEach(function (k) {
      if (!k || vus[k] || !E.PISTES_LOGICIEL[k]) return; vus[k] = 1;
      if (Object.keys(vus).length <= 4) ajouter("Logiciel : " + libelle(E.LOGICIELS, k).split(" (")[0].toLowerCase(), E.PISTES_LOGICIEL[k]);
    });
    return l;
  }
  function htmlPistes(l) { return l.map(function (p) { return '<div class="carte"><h3>' + esc(p.titre) + '</h3><p>' + esc(p.texte) + '</p>' + (p.formule ? '<p class="doux ent-formule">' + esc(p.formule) + '</p>' : "") + '</div>'; }).join(""); }

  page("entChaine", "Ma chaîne de travail", function (p) {
    var d = D(), u = d.unite;
    var h = tete("Ma chaîne de travail", "On mesure des étapes, pas des personnes.");
    if (!d.etapes.length) {
      h += '<div class="carte accent"><h3>Pour commencer</h3><p class="doux">Six étapes te sont proposées : réception, contrôle, étiquetage, stockage, préparation, expédition. Tu peux les changer ensuite.</p><button class="bouton" data-act="e-depart">Créer ces étapes</button><button class="bouton discret" data-act="aller" data-page="entEtape">Créer les miennes</button></div>';
      return h;
    }
    var ld = dates(), date = p.date && ld.indexOf(p.date) >= 0 ? p.date : ld[ld.length - 1];
    var lignes = lignesDu(date), c = calcChaine(lignes);
    h += bouton("entJour", "Saisir une journée", "plein");
    h += '<section class="section"><h2>Les étapes</h2><div class="liste">';
    d.etapes.forEach(function (e, i) {
      h += '<div class="ligne ent-etape"><button class="corps ent-nu" data-act="aller" data-page="entEtape" data-id="' + e.id + '"><b>' + (i + 1) + ". " + esc(nomEtape(e)) + '</b><span class="doux petit">' + esc(libelle(E.TYPES_ETAPE, e.type) + (e.cout > 0 ? " · " + eur(e.cout) + " de l'heure" : "")) + '</span></button>' +
        '<button class="rond" data-act="e-monter" data-id="' + e.id + '" aria-label="Monter l\'étape"' + (i ? "" : " disabled") + '>↑</button></div>';
    });
    h += '</div><button class="bouton ajout" data-act="aller" data-page="entEtape">Ajouter une étape</button></section>';
    h += '<form class="form" data-form="e-unite"><div class="ent-rang">' + champ("unite", "Unité suivie (colis, palette, tonne…)", u === "unité" ? "" : u, 'maxlength="20" placeholder="unité"') + '<button class="bouton second" type="submit">Valider</button></div></form>';
    if (!date) return h + '<div class="vide">Saisis une première journée pour voir les calculs.</div>';

    h += '<section class="section"><h2>Résultats</h2>';
    h += choix("date", "Journée analysée", ld.slice().reverse().map(function (x) { return [x, A.dateLongue(x) + " " + x.slice(0, 4)]; }), date).replace("<select", '<select data-ent="date"');
    if (c.capacite === null) h += '<div class="vide">Il manque le nombre de personnes, le temps par unité ou la durée.</div>';
    else {
      h += '<div class="grille2">' + chiffre(f(c.capacite), "Capacité de la chaîne par jour (" + (u === "unité" ? "unités" : u) + ")") + chiffre(nomEtape(lignes[c.bloque].etape), "Étape qui bloque") + (c.coutUnite !== null ? chiffre(eur(c.coutUnite), "Coût de main-d'œuvre par unité bonne") : "") + '</div>';
      if (c.sans.length) h += '<p class="doux">Étapes sans chiffres ce jour-là, donc non comptées : ' + esc(c.sans.map(function (i) { return nomEtape(lignes[i].etape); }).join(", ")) + '.</p>';
      h += '<div class="carte"><h3>Capacité de chaque étape</h3>' + barres(lignes.map(function (x, i) { return { nom: nomEtape(x.etape), v: c.detail[i] ? c.detail[i].capacite : null, fort: i === c.bloque }; }), "") + '</div>';
    }
    lignes.forEach(function (x, i) {
      var r = x.r, o = c.detail[i]; if (!r || !o) return;
      var t = [["Capacité par jour", o.capacite === null ? "—" : enUnites(o.capacite)], ["Cadence réelle", o.cadence === null ? "—" : f(o.cadence) + " par heure"],
        ["Taux d'occupation", o.occupation === null ? "—" : f(o.occupation) + " %"], ["Temps de travail perdu", o.perdu === null ? "—" : f(o.perdu) + " min"],
        ["Unités bonnes", o.bonnes === null ? "—" : f(o.bonnes)], ["Coût par unité bonne", o.coutUnite === null ? "—" : eur(o.coutUnite)]];
      h += '<details class="carte"><summary>' + esc(nomEtape(x.etape)) + '</summary>' + t.map(function (y) { return '<div class="ent-paire"><span class="doux">' + y[0] + '</span><b>' + esc(y[1]) + '</b></div>'; }).join("") + '</details>';
    });
    h += '<details class="carte"><summary>Comment c\'est calculé</summary><p class="doux">Capacité = personnes × (heures × 60 − minutes d\'arrêt) ÷ minutes par unité.<br>Cadence = quantité faite ÷ heures.<br>Taux d\'occupation = quantité × minutes par unité ÷ (personnes × minutes sans arrêt).<br>Temps perdu = arrêts × personnes + rebuts × minutes par unité.<br>Coût par unité bonne = personnes × heures × coût de l\'heure ÷ (quantité − rebuts), additionné sur les étapes.<br>L\'étape qui bloque est celle dont la capacité est la plus petite. Cela suppose la même unité à toutes les étapes.</p></details></section>';

    if (c.capacite !== null) {
      var eq = equilibrer(lignes);
      h += '<section class="section"><h2>Équilibrage</h2><div class="carte">' + (eq ? '<p>Déplacer une personne de « ' + esc(nomEtape(lignes[eq.de].etape)) + ' » vers « ' + esc(nomEtape(lignes[eq.vers].etape)) + ' » ferait passer la capacité de ' + f(c.capacite) + " à " + esc(enUnites(eq.capacite)) + " par jour, soit " + f(eq.gain) + ' de plus.</p><p class="doux">Seulement si elle sait faire ce travail et si les règles de sécurité le permettent.</p>' : '<p>Aucun déplacement d\'une seule personne n\'augmente la capacité ce jour-là.</p>') + '</div></section>';
      var si = lignes[p.etape] && lignes[p.etape].r ? p.etape : c.bloque, quoi = p.quoi || "personne", marge = d.marge;
      var s = simuler(lignes, si, quoi, marge);
      h += '<section class="section"><h2>Et si…</h2><form class="carte form" data-form="e-simu" data-date="' + date + '">' +
        choix("etape", "Sur l'étape", lignes.map(function (x, i) { return [String(i), nomEtape(x.etape)]; }).filter(function (o) { return lignes[+o[0]].r; }), String(si)) +
        choix("quoi", "Essai", [["personne", "Une personne de plus"], ["temps", "10 % de temps en moins par unité"], ["arrets", "Deux fois moins d'arrêts"]], quoi) +
        nombre("marge", "Gain par unité vendue en plus, en euros (facultatif)", marge) + '<button class="bouton" type="submit">Calculer</button></form>';
      if (s) {
        h += '<div class="carte accent" id="e-resultat"><h3>' + (s.gain > 1e-9 ? "+ " + esc(enUnites(s.gain)) + " par jour" : "Aucun gain sur la chaîne") + '</h3><p>Capacité : ' + f(s.avant) + " → " + f(s.apres) + ".</p>";
        if (!(s.gain > 1e-9)) h += '<p class="doux">Une autre étape limite toujours la chaîne : commence par celle qui bloque.</p>';
        if (s.valeur !== null) h += '<p>Valeur possible par jour : ' + f(s.gain) + " × " + eur(marge) + " = " + eur(s.valeur) + (s.depense > 0 ? ", moins la personne en plus (" + eur(s.depense) + "), soit " + eur(s.net) : "") + '.</p>';
        else if (s.depense > 0) h += '<p>Coût de la personne en plus : ' + eur(s.depense) + ' par jour.</p>';
        if (s.coutAvant !== null && s.coutApres !== null) h += '<p>Coût de main-d\'œuvre par unité à pleine capacité : ' + eur(s.coutAvant) + " → " + eur(s.coutApres) + '.</p>';
        h += '<p class="doux">Le gain ne compte que s\'il y a du travail et des clients pour l\'absorber.</p></div>';
      }
      h += '</section>';
    }
    var pi = pistes(lignes, c, date);
    if (pi.length) h += '<section class="section"><h2>Pistes à essayer</h2>' + htmlPistes(pi) + '</section>';

    h += '<section class="section"><h2>Historique</h2>';
    var serie = ld.map(function (x) { return { x: A.dateCourte(x), v: calcChaine(lignesDu(x)).capacite }; }).filter(function (o) { return o.v !== null; });
    h += courbe(serie, "Capacité de la chaîne par journée");
    h += '<div class="liste">' + ld.slice().reverse().slice(0, 31).map(function (x) {
      var k = calcChaine(lignesDu(x)), ls = lignesDu(x), der = k.detail[k.detail.length - 1];
      return '<div class="ligne"><button class="corps ent-nu" data-act="aller" data-page="entJour" data-date="' + x + '"><b>' + esc(A.dateLongue(x)) + '</b><span class="doux petit">' + esc((k.capacite === null ? "Capacité incomplète" : "Capacité " + f(k.capacite) + " · bloque : " + nomEtape(ls[k.bloque].etape)) + (der && der.bonnes !== null ? " · sorties " + f(der.bonnes) : "")) + '</span></button>' + suppr("e-jour-suppr", x, "Supprimer la journée") + '</div>';
    }).join("") + '</div></section>';
    return h;
  });

  page("entEtape", "Étape de la chaîne", function (p) {
    var e = p.id ? trouver(D().etapes, p.id) : null;
    var h = tete(e ? nomEtape(e) : "Nouvelle étape", "Le type de poste, pas la personne.");
    h += '<form class="carte form" data-form="e-etape" data-id="' + (e ? e.id : "") + '">' + choix("type", "Type de poste", E.TYPES_ETAPE, e ? e.type : "reception") +
      champ("nom", "Nom de l'étape (facultatif)", e ? e.nom : "", 'maxlength="40"') +
      choix("logiciel", "Logiciel utilisé à ce poste", [["", "Aucun ou non précisé"]].concat(E.LOGICIELS), e ? e.logiciel || "" : "") +
      nombre("cout", "Coût d'une heure par personne, en euros (facultatif)", e ? e.cout : null) +
      '<button class="bouton" type="submit">Enregistrer</button></form>';
    if (e) h += '<button class="bouton danger" data-act="e-etape-suppr" data-id="' + e.id + '">Supprimer cette étape et ses saisies</button>';
    return h;
  });

  var CHAMPS_JOUR = [["personnes", "Personnes à ce poste"], ["temps", "Minutes pour une unité, par personne"], ["quantite", "Quantité faite"], ["duree", "Durée travaillée (heures)"], ["arret", "Arrêts (minutes)"], ["rebuts", "Rebuts (nombre)"]];
  page("entJour", "Saisie de la journée", function (p) {
    var d = D(), date = p.date || A.aujourdhui();
    var h = tete("Saisie de la journée", "Une case vide reste vide : rien n'est inventé.");
    if (!d.etapes.length) return h + bouton("entChaine", "Créer d'abord les étapes", "plein");
    h += '<label class="champ">Journée<input type="date" data-ent="jour" value="' + date + '" max="' + A.aujourdhui() + '"></label>';
    h += '<form class="form" data-form="e-jour" data-date="' + date + '" novalidate>';
    d.etapes.forEach(function (e) {
      var r = releveDe(e.id, date), avant = null;
      if (!r) d.releves.forEach(function (x) { if (x.etape === e.id && x.date < date && (!avant || x.date > avant.date)) avant = x; });
      h += '<fieldset class="carte ent-bloc" data-etape="' + e.id + '"><legend>' + esc(nomEtape(e)) + '</legend><div class="ligne-champs">';
      CHAMPS_JOUR.forEach(function (c) {
        var v = r ? r[c[0]] : avant && (c[0] === "personnes" || c[0] === "temps" || c[0] === "duree") ? avant[c[0]] : null;
        h += nombre(c[0], c[1], v);
      });
      h += '</div>' + choix("cause", "Cause principale des arrêts", E.CAUSES, r ? r.cause || "" : "") + '</fieldset>';
    });
    h += '<p class="doux">Laisse « Quantité faite » vide pour une étape non mesurée ce jour-là.</p><button class="bouton plein" type="submit">Enregistrer la journée</button></form>';
    return h;
  });

  // Vérifie une saisie ; rend un message d'erreur ou "".
  function controle(r) {
    if (r.personnes === null || r.temps === null || r.duree === null) return "il faut les personnes, les minutes par unité et la durée";
    if (!(r.personnes > 0)) return "le nombre de personnes doit être supérieur à zéro";
    if (!(r.temps > 0)) return "les minutes par unité doivent être supérieures à zéro";
    if (!(r.duree > 0) || r.duree > 24) return "la durée doit être entre 0 et 24 heures";
    if (r.quantite < 0 || r.arret < 0 || r.rebuts < 0) return "pas de nombre négatif";
    if (r.arret >= r.duree * 60) return "les arrêts doivent être plus courts que la durée travaillée";
    if (r.rebuts > r.quantite) return "plus de rebuts que de quantité faite";
    return "";
  }

  // ---------- Ma société ----------
  var resultats = [], etatRecherche = "", dernierNom = "";
  function fiche(x) {
    var s = x.siege || {}, comp = x.complements || {}, fin = [];
    Object.keys(x.finances || {}).sort().reverse().slice(0, 5).forEach(function (an) { var v = x.finances[an] || {}; fin.push({ an: an, ca: typeof v.ca === "number" ? v.ca : null, net: typeof v.resultat_net === "number" ? v.resultat_net : null }); });
    var dirigeants = (x.dirigeants || []).slice(0, 30).map(function (g) {
      var nom = g.type_dirigeant === "personne morale" || g.denomination ? g.denomination || "" : [g.prenoms, g.nom].filter(Boolean).join(" ");
      return { nom: nom, fonction: g.qualite || "" };
    }).filter(function (g) { return g.nom; });
    var labels = Object.keys(E.LABELS).filter(function (k) { return comp[k] === true; });
    return { siren: String(x.siren || ""), nom: x.nom_complet || x.nom_raison_sociale || "", creation: x.date_creation || "", etat: x.etat_administratif || "", juridique: x.nature_juridique || "",
      naf: x.activite_principale || "", section: x.section_activite_principale || "", tranche: x.tranche_effectif_salarie || "", anneeTranche: x.annee_tranche_effectif_salarie || "",
      etablissements: x.nombre_etablissements, ouverts: x.nombre_etablissements_ouverts, adresse: s.adresse || "", idcc: (comp.liste_idcc || []).slice(0, 8),
      dirigeants: dirigeants, finances: fin, labels: labels };
  }
  function chercherSociete(q, apres) {
    var t = String(q || "").trim(), chiffres = t.replace(/\s/g, "");
    if (/^\d{9}$|^\d{14}$/.test(chiffres)) t = chiffres;
    if (t.length < 3) { A.toast("Écris au moins 3 caractères."); return; }
    dernierNom = q; etatRecherche = "Recherche en cours…"; resultats = []; A.rafraichir();
    var url = API_SOCIETE + "?q=" + encodeURIComponent(t) + "&per_page=8&limite_matching_etablissements=1&minimal=true&include=siege,dirigeants,finances,complements";
    telecharger(url, function (o) {
      if (!o || !Array.isArray(o.results)) { etatRecherche = "Réponse inattendue du service. Réessaie plus tard."; }
      else { resultats = o.results.map(fiche); etatRecherche = resultats.length ? "" : "Aucune entreprise trouvée avec ce nom."; }
      apres();
    }, function (m) { etatRecherche = m; apres(); });
  }
  function dateEntiere(s) { var x = String(s || "").split("-"); return x.length === 3 ? x[2] + "/" + x[1] + "/" + x[0] : ""; }
  function htmlFiche(s) {
    var infos = [["Numéro SIREN", s.siren], ["État", s.etat === "A" ? "En activité" : s.etat === "C" ? "Cessée" : ""], ["Création", dateEntiere(s.creation)], ["Forme juridique", E.JURIDIQUE[s.juridique] || s.juridique],
      ["Activité", [s.naf, E.NAF[s.naf] || E.SECTIONS[s.section]].filter(Boolean).join(" · ")], ["Effectif", E.TRANCHES[s.tranche] ? E.TRANCHES[s.tranche] + (s.anneeTranche ? " (année " + s.anneeTranche + ")" : "") : "Non communiqué"],
      ["Établissements", s.etablissements == null ? "" : s.etablissements + (s.ouverts == null ? "" : ", dont " + s.ouverts + " ouverts")], ["Siège", s.adresse], ["Conventions collectives (numéros)", s.idcc.join(", ")]];
    var h = '<section class="section"><h2>' + esc(s.nom) + '</h2><p class="doux">Lu le ' + esc(A.dateLongue(s.le)) + " " + esc(s.le.slice(0, 4)) + ' sur l\'API Recherche d\'entreprises. Consultable sans connexion.</p><div class="carte">';
    infos.forEach(function (x) { if (x[1]) h += '<div class="ent-info"><span class="doux petit">' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; });
    h += '</div><div class="carte"><h3>Dirigeants déclarés</h3>' + (s.dirigeants.length ? s.dirigeants.map(function (g) { return '<div class="ent-info"><b>' + esc(g.nom) + '</b><span class="doux petit">' + esc(g.fonction) + '</span></div>'; }).join("") : '<p class="doux">Aucun dirigeant publié dans cette source.</p>') + '</div>';
    h += '<div class="carte"><h3>Finances publiées</h3>' + (s.finances.length ? s.finances.map(function (x) { return '<div class="ent-info"><span class="doux petit">Année ' + esc(x.an) + '</span><b>Chiffre d\'affaires : ' + (x.ca === null ? "non publié" : f(x.ca, 0) + " €") + '</b><b>Résultat net : ' + (x.net === null ? "non publié" : f(x.net, 0) + " €") + '</b></div>'; }).join("") : '<p class="doux">Les comptes ne sont pas publics dans cette source. Certaines entreprises peuvent demander qu\'ils restent confidentiels.</p>') + '</div>';
    h += '<div class="carte"><h3>Labels et certifications</h3>' + (s.labels.length ? s.labels.map(function (k) { return '<p>' + esc(E.LABELS[k]) + '</p>'; }).join("") : '<p class="doux">Aucun dans les données de cette source (les autres certifications n\'y figurent pas).</p>') + '</div>';
    var n = encodeURIComponent(s.siren);
    h += lien("https://annuaire-entreprises.data.gouv.fr/entreprise/" + n, "Annuaire des entreprises (officiel)") + lien("https://data.inpi.fr/entreprises/" + n, "Registre national des entreprises") + lien("https://www.bodacc.fr/pages/annonces-commerciales/?q.registre=registre%3A" + n, "Annonces légales (BODACC)");
    h += s.site ? lien(s.site, "Site de la société") : "";
    h += '<form class="carte form" data-form="e-site"><p class="doux">Cette source ne donne pas l\'adresse du site de la société : note-la toi-même.</p>' + champ("site", "Site de la société", s.site, 'maxlength="200" autocapitalize="off" placeholder="www.exemple.fr"') + '<button class="bouton second" type="submit">Garder cette adresse</button></form>';
    h += '<div class="boutons"><button class="bouton second" data-act="e-societe-maj">Actualiser</button><button class="bouton danger" data-act="e-societe-suppr">Oublier</button></div></section>';
    return h;
  }
  page("entSociete", "Ma société", function () {
    var s = D().societe;
    var h = tete("Ma société", "Seul le nom ou le numéro que tu cherches part sur Internet.");
    h += '<form class="carte form" data-form="e-societe">' + champ("q", "Nom de la société ou numéro SIREN", dernierNom, 'required maxlength="100" autocomplete="off"') + '<button class="bouton" type="submit">Chercher</button></form>';
    h += '<div id="e-etat" class="doux" role="status">' + esc(etatRecherche) + '</div>';
    if (resultats.length) h += '<section class="section"><h2>Choisis la tienne</h2><div class="liste">' + resultats.map(function (x, i) {
      return '<button class="ligne" data-act="e-choisir" data-i="' + i + '"><div class="corps"><b>' + esc(x.nom) + '</b><span class="doux petit">' + esc("SIREN " + x.siren + (x.adresse ? " · " + x.adresse : "") + (x.etat === "C" ? " · cessée" : "")) + '</span></div></button>';
    }).join("") + '</div></section>';
    if (s && !resultats.length) h += htmlFiche(s);
    h += '<p class="doux petit">Source : API Recherche d\'entreprises (service public, gratuit). Ni photos, ni recherche sur des salariés. Les entreprises qui ont refusé la diffusion n\'y figurent pas.</p>';
    return h;
  });

  // ---------- Stocks et prix ----------
  function reserve() { return tete("Stocks et prix", "Cette partie est réservée à ceux qui ont accès aux prix d'achat.") + '<button class="bouton plein" data-act="e-question" data-q="6">Changer ma réponse</button>'; }
  page("entStocks", "Stocks et prix", function () {
    if (!accesPrix()) return reserve();
    var d = D(), total = 0, sans = 0;
    var h = tete("Stocks et prix", "Tes prix restent dans ton téléphone.");
    d.produits.forEach(function (p) { var c = calcProduit(p, d.alerte); if (c.valeur === null) sans++; else total += c.valeur; });
    if (d.produits.length) h += '<div class="grille2">' + chiffre(eur(total), "Valeur du stock au dernier prix d'achat") + chiffre(String(d.produits.length), "Produits suivis") + '</div>' + (sans ? '<p class="doux">' + pl(sans, "produit") + ' sans quantité ou sans prix : non compté.</p>' : "");
    h += bouton("entMarche", "Prix du marché", "second plein");
    h += '<div class="liste">' + (d.produits.length ? d.produits.map(function (p) {
      var c = calcProduit(p, d.alerte);
      var et = c.aCommander ? '<span class="etiquette alerte">Commander</span>' : c.alerteHausse ? '<span class="etiquette alerte">Hausse</span>' : "";
      return ligne("entProduit", p.nom, (p.quantite == null ? "Quantité non notée" : f(p.quantite, 2) + " " + p.unite) + (c.valeur !== null ? " · " + eur(c.valeur) : "") + (c.jours !== null ? " · " + f(c.jours, 0) + " jours de stock" : ""), ' data-id="' + p.id + '"', et);
    }).join("") : '<div class="vide">Aucun produit pour l\'instant.</div>') + '</div>';
    h += bouton("entProduit", "Ajouter un produit", "ajout");
    h += '<form class="carte form" data-form="e-alerte">' + nombre("alerte", "Me signaler une hausse à partir de (%)", d.alerte) + '<button class="bouton second" type="submit">Régler l\'alerte</button></form>';
    if (d.produits.length) h += '<button class="bouton discret plein" data-act="e-export">Exporter pour un tableur</button>';
    return h;
  });
  page("entProduit", "Fiche produit", function (p) {
    if (!accesPrix()) return reserve();
    var x = p.id ? trouver(D().produits, p.id) : null;
    var h = tete(x ? x.nom : "Nouveau produit", "Un prix par unité, hors taxes de préférence.");
    if (x) {
      var c = calcProduit(x, D().alerte);
      h += '<div class="grille2">' + chiffre(c.dernier ? eur(c.dernier.prix) : "—", "Dernier prix d'achat par " + x.unite) + chiffre(c.valeur === null ? "—" : eur(c.valeur), "Valeur du stock") + chiffre(c.jours === null ? "—" : f(c.jours, 0), "Jours de stock restants") + chiffre(c.hausse === null ? "—" : (c.hausse > 0 ? "+" : "") + f(c.hausse) + " %", "Depuis l'achat précédent") + '</div>';
      if (c.aCommander) h += '<div class="carte accent"><p>Seuil atteint : ' + f(x.quantite, 2) + " pour un seuil de " + f(x.seuil, 2) + '. Pense à commander.</p></div>';
      if (c.alerteHausse) h += '<div class="carte accent"><p>Hausse de ' + f(c.hausse) + " % : de " + eur(c.precedent.prix) + " à " + eur(c.dernier.prix) + '.</p></div>';
    }
    h += '<form class="carte form" data-form="e-produit" data-id="' + (x ? x.id : "") + '">' + champ("nom", "Produit", x ? x.nom : "", 'required maxlength="60"') + champ("unite", "Unité (tonne, kilo, palette…)", x ? x.unite : "", 'required maxlength="20"') +
      '<div class="ligne-champs">' + nombre("quantite", "Quantité en stock", x ? x.quantite : null) + nombre("seuil", "Seuil de commande", x ? x.seuil : null) + '</div>' + nombre("conso", "Consommation ou sortie par semaine", x ? x.conso : null) + '<button class="bouton" type="submit">Enregistrer</button></form>';
    if (!x) return h;
    h += '<form class="carte form" data-form="e-achat" data-id="' + x.id + '"><h3>Ajouter un prix</h3><div class="ligne-champs">' + champ("date", "Date", A.aujourdhui(), 'type="date" required') + nombre("prix", "Prix par unité (€)", null) + '</div>' + champ("fournisseur", "Fournisseur", "", 'required maxlength="60"') + nombre("qte", "Quantité (facultatif)", null) +
      choix("devis", "Nature", [["", "Achat"], ["1", "Devis reçu"]], "") + '<button class="bouton" type="submit">Ajouter ce prix</button></form>';
    var t = achatsTries(x);
    h += courbe(t.filter(function (a) { return !a.devis; }).map(function (a) { return { x: A.dateCourte(a.date), v: a.prix }; }), "Évolution du prix d'achat");
    var cp = calcProduit(x, D().alerte);
    if (cp.fournisseurs.length) h += '<div class="carte"><h3>Fournisseurs (dernier prix connu)</h3>' + cp.fournisseurs.map(function (a) { return '<div class="ent-paire"><span>' + esc(a.fournisseur) + (a.devis ? " (devis)" : "") + '</span><b>' + eur(a.prix) + '</b></div>'; }).join("") + (cp.ecart ? '<p class="doux">Écart entre le moins cher et le plus cher : ' + eur(cp.ecart.montant) + " (" + f(cp.ecart.pc) + " %). Compare aussi la qualité, le transport et les délais.</p>" : "") + '</div>';
    if (t.length) h += '<div class="liste">' + t.slice().reverse().map(function (a) { return '<div class="ligne"><div class="corps"><b>' + eur(a.prix) + " · " + esc(a.fournisseur) + '</b><span class="doux petit">' + esc(A.dateCourte(a.date) + (a.devis ? " · devis" : " · achat") + (a.qte != null ? " · " + f(a.qte, 2) + " " + x.unite : "")) + '</span></div>' + suppr("e-achat-suppr", a.id, "Supprimer ce prix", ' data-p="' + x.id + '"') + '</div>'; }).join("") + '</div>';
    h += '<button class="bouton danger" data-act="e-produit-suppr" data-id="' + x.id + '">Supprimer ce produit</button>';
    return h;
  });

  // ---------- Prix du marché ----------
  var MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  function mois(p) { var x = String(p).split("-"); return x.length === 2 ? (MOIS[+x[1] - 1] || x[1]) + " " + x[0] : p; }
  // Lit une réponse où seul le temps varie : rend [{p: "2026-01", v: nombre}]
  function serie(o) {
    var idx = o && o.dimension && o.dimension.time && o.dimension.time.category && o.dimension.time.category.index, l = [];
    if (!idx || !o.value) return null;
    for (var i = 0; i < (o.size || []).length - 1; i++) if (o.size[i] !== 1) return null;
    Object.keys(idx).forEach(function (p) { var v = o.value[idx[p]]; if (typeof v === "number") l.push({ p: p, v: v }); });
    return l.sort(function (a, b) { return a.p < b.p ? -1 : 1; });
  }
  // Euros par tonne = valeur en euros ÷ (quantité en centaines de kilos ÷ 10)
  function aLaTonne(valeurs, quantites) {
    var q = {}, l = []; quantites.forEach(function (x) { q[x.p] = x.v; });
    valeurs.forEach(function (x) { if (q[x.p] > 0) l.push({ p: x.p, v: x.v / (q[x.p] / 10) }); });
    return l;
  }
  var etatMarche = {};
  function actualiserIndice(k) {
    var s = E.INDICES.filter(function (x) { return x.id === k; })[0]; if (!s) return;
    etatMarche[k] = "Lecture en cours…"; rafraichirMarche();
    telecharger(API_STATS + "dissemination/statistics/1.0/data/" + s.jeu + "?format=JSON&lang=fr&" + s.q + "&lastTimePeriod=18", function (o) {
      var pts = serie(o);
      if (!pts || !pts.length) etatMarche[k] = "Aucun chiffre reçu pour le moment.";
      else { D().marche[k] = { le: A.aujourdhui(), points: pts.slice(-13) }; delete etatMarche[k]; sauver(); }
      rafraichirMarche();
    }, function (m) { etatMarche[k] = m; rafraichirMarche(); });
  }
  function actualiserDouanes(code, sens) {
    var k = "d" + code + "-" + sens; etatMarche[k] = "Lecture en cours…"; rafraichirMarche();
    var base = API_STATS + "comext/dissemination/statistics/1.0/data/DS-045409?format=JSON&lang=fr&freq=M&reporter=FR&partner=WORLD&product=" + code + "&flow=" + sens + "&lastTimePeriod=18&indicators=";
    function rate(m) { etatMarche[k] = m; rafraichirMarche(); }
    telecharger(base + "VALUE_IN_EUROS", function (a) {
      telecharger(base + "QUANTITY_IN_100KG", function (b) {
        var v = serie(a), q = serie(b), pts = v && q ? aLaTonne(v, q) : [];
        if (!pts.length) { rate("Aucun chiffre reçu pour cette marchandise."); return; }
        var lab = a.dimension.product && a.dimension.product.category.label;
        D().marche[k] = { le: A.aujourdhui(), points: pts.slice(-13), officiel: lab ? lab[code] || "" : "" }; delete etatMarche[k]; sauver(); rafraichirMarche();
      }, rate);
    }, rate);
  }
  function rafraichirMarche() { if (A.courant().page === "entMarche") A.rafraichir(); }
  function carteSerie(cle, titre, unite, attrs, note) {
    var m = D().marche[cle], h = '<div class="carte"><h3>' + esc(titre) + '</h3>';
    if (note) h += '<p class="doux petit">' + esc(note) + '</p>';
    if (m && m.points.length) {
      var der = m.points[m.points.length - 1], prem = m.points[0];
      h += '<p><b class="ent-gros">' + f(der.v, unite === "€ la tonne" ? 0 : 1) + '</b> ' + esc(unite) + '</p><p class="doux">Dernier mois publié : ' + esc(mois(der.p)) + " · lu le " + esc(A.dateCourte(m.le)) + '</p>';
      if (m.points.length > 1 && prem.v > 0) h += '<p>' + (der.v >= prem.v ? "+" : "") + f(100 * (der.v - prem.v) / prem.v) + " % depuis " + esc(mois(prem.p)) + '.</p>';
      h += courbe(m.points.map(function (x) { return { x: mois(x.p), v: x.v }; }), titre);
      if (m.officiel) h += '<p class="doux petit">Intitulé officiel : ' + esc(coupe(m.officiel, 160)) + '</p>';
    }
    if (etatMarche[cle]) h += '<p class="doux" role="status">' + esc(etatMarche[cle]) + '</p>';
    h += '<button class="bouton second" ' + attrs + '>' + (m ? "Actualiser" : "Lire les derniers chiffres") + '</button></div>';
    return h;
  }
  page("entMarche", "Prix du marché", function (p) {
    if (!accesPrix()) return reserve();
    var d = D(), sens = p.sens || "2", code = p.code || E.DOUANES[0][0];
    var h = tete("Prix du marché", "Statistiques publiques, avec leur date.");
    h += '<div class="carte tirets"><p>Le prix d\'achat de tes concurrents est confidentiel : tu ne le trouveras pas, ni ici ni ailleurs. Ces chiffres donnent la tendance du secteur, pas une offre ni un cours du jour.</p></div>';
    h += '<section class="section"><h2>Valeur à la tonne (douanes)</h2><p class="doux">Moyenne de tout ce que la France a échangé dans le mois, toutes qualités mélangées.</p>';
    h += choix("code", "Marchandise", E.DOUANES, code).replace("<select", '<select data-ent="code"') + choix("sens", "Sens", [["2", "Ventes à l'étranger (exportations)"], ["1", "Achats à l'étranger (importations)"]], sens).replace("<select", '<select data-ent="sens"');
    h += carteSerie("d" + code + "-" + sens, libelle(E.DOUANES, code), "€ la tonne", 'data-act="e-douanes" data-code="' + code + '" data-sens="' + sens + '"');
    h += '<p class="doux petit">Calcul : valeur en euros ÷ poids en tonnes. Source : Eurostat, jeu DS-045409.</p></section>';
    h += '<section class="section"><h2>Tendances (indices)</h2><p class="doux">Un indice montre la hausse ou la baisse, pas un prix en euros.</p>';
    E.INDICES.forEach(function (s) { h += carteSerie(s.id, s.nom, "(" + s.base + ")", 'data-act="e-indice" data-id="' + s.id + '"', "Source : Eurostat, jeu " + s.jeu); });
    h += '</section><section class="section"><h2>Mes prix relevés</h2><form class="carte form" data-form="e-releve">' + champ("nom", "Produit", "", 'required maxlength="60"') + '<div class="ligne-champs">' + nombre("prix", "Prix (€)", null) + champ("unite", "Par (tonne, kilo…)", "", 'required maxlength="20"') + '</div>' + champ("date", "Date du relevé", A.aujourdhui(), 'type="date" required') + champ("source", "Où tu l'as lu (journal, devis, site)", "", 'required maxlength="100"') + '<button class="bouton" type="submit">Garder ce prix relevé</button></form>';
    if (d.prixReleves.length) h += '<div class="liste">' + d.prixReleves.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (x) {
      var mien = null; d.produits.forEach(function (pr) { if (pr.nom.toLowerCase() === x.nom.toLowerCase() && pr.unite.toLowerCase() === x.unite.toLowerCase()) { var c = calcProduit(pr, d.alerte); if (c.dernier) mien = c.dernier.prix; } });
      var comp = mien !== null && x.prix > 0 ? " · ton dernier achat : " + eur(mien) + " (" + (mien >= x.prix ? "+" : "") + f(100 * (mien - x.prix) / x.prix) + " %)" : "";
      return '<div class="ligne"><div class="corps"><b>' + esc(x.nom) + " : " + eur(x.prix) + " par " + esc(x.unite) + '</b><span class="doux petit">' + esc("Relevé le " + A.dateCourte(x.date) + " · " + x.source + comp) + '</span></div>' + suppr("e-releve-suppr", x.id, "Supprimer ce relevé") + '</div>';
    }).join("") + '</div>';
    h += '</section><section class="section"><h2>Voir aussi</h2>' + E.LIENS_MARCHE.map(function (l) { return lien(l[1], l[0]); }).join("") + '</section>';
    return h;
  });

  // ---------- Point de la semaine ----------
  function semaine() {
    var fin = A.aujourdhui(), debut = A.lendemain(fin, -6);
    return { debut: debut, fin: fin, dates: dates().filter(function (x) { return x >= debut && x <= fin; }) };
  }
  function texteSemaine(avecPrix, avecSociete) {
    var d = D(), s = semaine();
    var t = "Point de la semaine — du " + dateEntiere(s.debut) + " au " + dateEntiere(s.fin) + "\n";
    if (avecSociete && d.societe) t += d.societe.nom + "\n";
    t += "\nLA CHAÎNE (" + pl(s.dates.length, "journée") + " saisie" + (s.dates.length > 1 ? "s" : "") + ")\n";
    if (!s.dates.length) t += "Aucune saisie ces 7 derniers jours.\n";
    d.etapes.forEach(function (e) {
      var q = 0, a = 0, reb = 0, n = 0, causes = {};
      s.dates.forEach(function (x) { var r = releveDe(e.id, x); if (!r) return; n++; q += r.quantite || 0; a += r.arret || 0; reb += r.rebuts || 0; if (r.cause && r.arret > 0) causes[r.cause] = (causes[r.cause] || 0) + r.arret; });
      if (!n) return;
      var top = Object.keys(causes).sort(function (x, y) { return causes[y] - causes[x]; })[0];
      t += "- " + nomEtape(e) + " : " + enUnites(q) + ", arrêts " + f(a) + " min, rebuts " + f(reb) + (top ? ", cause principale : " + libelle(E.CAUSES, top).toLowerCase() : "") + "\n";
    });
    var derniere = s.dates[s.dates.length - 1], pi = [];
    if (derniere) {
      var l = lignesDu(derniere), c = calcChaine(l);
      if (c.capacite !== null) t += "Dernière journée (" + dateEntiere(derniere) + ") : capacité " + enUnites(c.capacite) + ", étape qui bloque : " + nomEtape(l[c.bloque].etape) + (c.coutUnite !== null && avecPrix ? ", main-d'œuvre " + eur(c.coutUnite) + " par unité" : "") + ".\n";
      pi = pistes(l, c, derniere);
    }
    if (accesPrix() && d.produits.length) {
      var al = [], total = 0;
      d.produits.forEach(function (p) {
        var k = calcProduit(p, d.alerte); if (k.valeur !== null) total += k.valeur;
        if (k.aCommander) al.push("- " + p.nom + " : à commander (" + f(p.quantite, 2) + " " + p.unite + ")");
        if (k.alerteHausse) al.push("- " + p.nom + " : hausse de " + f(k.hausse) + " %" + (avecPrix ? " (" + eur(k.dernier.prix) + ")" : ""));
      });
      t += "\nLES STOCKS\n" + (al.length ? al.join("\n") : "Aucune alerte.") + "\n" + (avecPrix ? "Valeur au dernier prix d'achat : " + eur(total) + "\n" : "");
    }
    if (pi.length) t += "\nPISTES À ESSAYER\n" + pi.slice(0, 5).map(function (x) { return "- " + x.titre + " : " + x.texte; }).join("\n") + "\n";
    return t;
  }
  page("entPoint", "Point de la semaine", function (p) {
    var prix = p.prix === "1", soc = p.soc === "1";
    var h = tete("Mon point de la semaine", "Les 7 derniers jours.");
    if (accesPrix()) h += '<label class="bascule"><input type="checkbox" data-ent="avecPrix"' + (prix ? " checked" : "") + '><span>Joindre les montants en euros</span></label>';
    if (D().societe) h += '<label class="bascule"><input type="checkbox" data-ent="avecSoc"' + (soc ? " checked" : "") + '><span>Joindre le nom de la société</span></label>';
    h += '<div class="texte-long" id="e-point">' + esc(texteSemaine(prix, soc)) + '</div>';
    h += '<div class="boutons"><button class="bouton" data-act="e-point-partager">Partager</button><button class="bouton second" data-act="e-point-fichier">Enregistrer le fichier</button></div>';
    return h;
  });

  // ---------- Carte en haut de la page Manager ----------
  function carte() { return '<button class="carte accent ent-carte" data-act="aller" data-page="entreprise"><span class="surtitre">Au travail</span><h3>Mon entreprise</h3><p class="doux">Mon poste, ma chaîne de travail, ma société, mes stocks et mon point de la semaine.</p></button>'; }
  var manager = PAGES.manager;
  PAGES.manager = function (p) { var h = manager(p), i = h.indexOf('<section class="section">'); return i < 0 ? h + carte() : h.slice(0, i) + carte() + h.slice(i); };

  // Explications de l'écusson
  if (window.GUIDE_CFG && GUIDE_CFG.pages) {
    var G = {
      entreprise: "Tes outils de travail au même endroit. Commence par « Mon poste ».", entPoste: "Une question par écran. Tu pourras tout changer.",
      entOutils: "Les outils choisis d'après tes réponses, avec la raison de chacun.", entBesoin: "Décris ce qui te manque, relis l'aperçu, puis partage toi-même.",
      entChaine: "Tes étapes dans l'ordre, les calculs et des essais. On mesure des étapes, pas des personnes.", entEtape: "Le type de poste, son logiciel et le coût d'une heure.",
      entJour: "Une saisie courte par étape pour la journée choisie.", entSociete: "Les informations publiques de ta société. Seul le nom cherché part sur Internet.",
      entStocks: "Tes produits, leur valeur et les alertes.", entProduit: "Note chaque achat et chaque devis pour suivre le prix.",
      entMarche: "Des statistiques publiques datées. Le prix de tes concurrents reste confidentiel.", entPoint: "Un résumé de la semaine à relire puis partager."
    };
    Object.keys(G).forEach(function (k) { GUIDE_CFG.pages[k] = [A.NOMS[k], G[k]]; });
  }

  // ---------- Actions ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"); if (!/^e-/.test(act)) return;
    var v = b.dataset, d = D();
    switch (act) {
      case "e-lien": A.ouvrirLien(v.url); break;
      case "e-question": A.aller("entPoste", { q: +v.q }, A.courant().page === "entPoste"); break;
      case "e-besoin-fichier": {
        var fo = b.closest("form"); d.besoin = fo.besoin.value; sauver(); A.champModifie(false);
        enregistrer("demande-outil-" + A.aujourdhui() + ".txt", texteBesoin(d.besoin.trim(), cochees(fo, "r")), "text/plain"); break;
      }
      case "e-depart":
        if (!d.etapes.length) E.ETAPES_DEPART.forEach(function (x) { d.etapes.push({ id: A.id(), type: x[0], nom: "", logiciel: "", cout: null }); });
        sauver(); A.rafraichir(); break;
      case "e-monter": { var i = position(d.etapes, v.id); if (i > 0) { var x = d.etapes[i]; d.etapes[i] = d.etapes[i - 1]; d.etapes[i - 1] = x; sauver(); A.rafraichir(); } break; }
      case "e-etape-suppr": {
        var k = position(d.etapes, v.id); if (k < 0) break;
        d.etapes.splice(k, 1); d.releves = d.releves.filter(function (r) { return r.etape !== v.id; }); sauver(); A.champModifie(false); A.retour(); break;
      }
      case "e-jour-suppr": d.releves = d.releves.filter(function (r) { return r.date !== v.id; }); sauver(); A.rafraichir(); break;
      case "e-choisir": {
        var f1 = resultats[+v.i]; if (!f1) break;
        var ancien = d.societe && d.societe.siren === f1.siren ? d.societe.site : "";
        d.societe = JSON.parse(JSON.stringify(f1)); d.societe.le = A.aujourdhui(); d.societe.site = ancien || ""; resultats = []; etatRecherche = ""; dernierNom = ""; sauver(); A.rafraichir(); window.scrollTo(0, 0); break;
      }
      case "e-societe-maj": {
        var siren = d.societe.siren;
        chercherSociete(siren, function () {
          var n = resultats.filter(function (x) { return x.siren === siren; })[0];
          if (n) { n.le = A.aujourdhui(); n.site = d.societe ? d.societe.site : ""; d.societe = n; resultats = []; dernierNom = ""; sauver(); A.toast("Fiche actualisée."); }
          else if (!etatRecherche) { resultats = []; etatRecherche = "Fiche introuvable : l'ancienne est conservée."; }
          if (A.courant().page === "entSociete") A.rafraichir();
        });
        break;
      }
      case "e-societe-suppr": A.ouvrirFenetre("Oublier la société ?", '<p>La fiche enregistrée sera effacée du téléphone.</p>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton danger" data-act="e-societe-oui">Oublier</button>'); break;
      case "e-societe-oui": delete d.societe; resultats = []; etatRecherche = ""; dernierNom = ""; sauver(); A.fermerFenetre(); A.rafraichir(); break;
      case "e-export": enregistrer("stocks-" + A.aujourdhui() + ".csv", tableur(), "text/csv"); break;
      case "e-produit-suppr": { var kp = position(d.produits, v.id); if (kp >= 0) { d.produits.splice(kp, 1); sauver(); A.champModifie(false); A.retour(); } break; }
      case "e-achat-suppr": { var pr = trouver(d.produits, v.p); if (pr) { pr.achats.splice(position(pr.achats, v.id), 1); sauver(); A.rafraichir(); } break; }
      case "e-releve-suppr": { var kr = position(d.prixReleves, v.id); if (kr >= 0) { d.prixReleves.splice(kr, 1); sauver(); A.rafraichir(); } break; }
      case "e-indice": actualiserIndice(v.id); break;
      case "e-douanes": actualiserDouanes(v.code, v.sens); break;
      case "e-point-partager": case "e-point-fichier": {
        var texte = document.getElementById("e-point").textContent;
        if (act === "e-point-partager") partager("Point de la semaine", texte); else enregistrer("point-semaine-" + A.aujourdhui() + ".txt", texte, "text/plain");
        break;
      }
    }
  });

  function apercu(fo) { var z = document.getElementById("e-apercu"); if (z) z.textContent = texteBesoin(fo.besoin.value.trim(), cochees(fo, "r")); }
  document.addEventListener("input", function (e) {
    var fo = e.target.closest && e.target.closest("form[data-form]"); if (!fo) return;
    var t = fo.getAttribute("data-form");
    if (/^e-(jour|etape|produit|achat|releve|besoin|poste)$/.test(t)) A.champModifie(true);
    if (t === "e-besoin") apercu(fo);
  });
  document.addEventListener("change", function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute("data-ent");
    var fo = t.closest && t.closest('form[data-form="e-besoin"]'); if (fo) apercu(fo);
    if (!k) return;
    var p = A.courant().p;
    if (k === "date") { p.date = t.value; A.rafraichir(); }
    else if (k === "jour") { if (t.value) A.aller("entJour", { date: t.value }, true); }
    else if (k === "code" || k === "sens") { p[k] = t.value; A.rafraichir(); }
    else if (k === "avecPrix" || k === "avecSoc") { p[k === "avecPrix" ? "prix" : "soc"] = t.checked ? "1" : ""; A.rafraichir(); }
  });

  document.addEventListener("submit", function (e) {
    var fo = e.target, t = fo.getAttribute("data-form"); if (!t || !/^e-/.test(t)) return;
    e.preventDefault(); A.champModifie(false);
    var d = D(), id = fo.dataset.id;
    function val(n) { return fo.elements[n] ? String(fo.elements[n].value).trim() : ""; }
    // Nombre facultatif, positif ; « undefined » signale une saisie refusée.
    function opt(n) { var s = val(n); if (!s) return null; var x = lireNombre(s); if (x === null || x < 0) { A.toast("Nombre non compris : " + s); A.champModifie(true); return undefined; } return x; }
    switch (t) {
      case "e-poste": {
        var i = +fo.dataset.q, x = QUESTIONS[i], q = d.poste;
        if (x.type === "cases") { q[x.c] = cochees(fo, "v"); if (x.c === "logiciels") q.logicielAutre = val("autre"); }
        else if (x.type === "texte") q[x.c] = val("v");
        else { var c = cochees(fo, "v")[0]; if (!c) { A.toast("Choisis une réponse."); return; } q[x.c] = c; }
        if (i === QUESTIONS.length - 1) {
          var manque = -1; QUESTIONS.forEach(function (y, k) { if (manque < 0 && y.type === "liste" && !q[y.c]) manque = k; });
          if (manque >= 0) { sauver(); A.aller("entPoste", { q: manque }, true); return; }
          q.fini = true; sauver(); A.aller("entOutils", {}, true);
        } else { sauver(); A.aller("entPoste", { q: i + 1 }, true); }
        break;
      }
      case "e-besoin": d.besoin = val("besoin"); sauver(); if (!d.besoin) { A.toast("Décris d'abord ton besoin."); return; } partager("Demande d'un nouvel outil", texteBesoin(d.besoin, cochees(fo, "r"))); break;
      case "e-unite": d.unite = val("unite") || "unité"; sauver(); A.rafraichir(); break;
      case "e-etape": {
        var cout = opt("cout"); if (cout === undefined) return;
        var et = id ? trouver(d.etapes, id) : null; if (!et) { et = { id: A.id() }; d.etapes.push(et); }
        et.type = val("type"); et.nom = val("nom"); et.logiciel = val("logiciel"); et.cout = cout; sauver(); A.toast("Étape enregistrée."); A.retour(); break;
      }
      case "e-jour": {
        var date = fo.dataset.date, nouveaux = [], vides = [], erreur = "";
        Array.prototype.forEach.call(fo.querySelectorAll("fieldset[data-etape]"), function (bloc) {
          var r = { etape: bloc.getAttribute("data-etape"), date: date }, illisible = false;
          CHAMPS_JOUR.forEach(function (c) { var s = bloc.querySelector('[name="' + c[0] + '"]').value.trim(), n = s ? lireNombre(s) : null; if (s && n === null) illisible = true; r[c[0]] = n; });
          r.cause = bloc.querySelector('[name="cause"]').value;
          var nom = nomEtape(trouver(d.etapes, r.etape));
          if (illisible) { erreur = erreur || nom + " : un nombre n'est pas compris"; return; }
          if (r.quantite === null && r.arret === null && r.rebuts === null) { vides.push(r.etape); return; }
          r.quantite = r.quantite || 0; r.arret = r.arret || 0; r.rebuts = r.rebuts || 0;
          var m = controle(r); if (m) { erreur = erreur || nom + " : " + m; return; }
          r.id = A.id(); nouveaux.push(r);
        });
        if (!erreur && !nouveaux.length) erreur = "Remplis au moins la quantité d'une étape";
        if (erreur) { A.toast(erreur + "."); A.champModifie(true); return; }
        d.releves = d.releves.filter(function (r) { return r.date !== date; }).concat(nouveaux);
        sauver(); A.toast("Journée enregistrée."); A.aller("entChaine", { date: date }, true); break;
      }
      case "e-simu": {
        var marge = opt("marge"); if (marge === undefined) return;
        d.marge = marge; sauver(); var p = A.courant().p; p.etape = +val("etape"); p.quoi = val("quoi"); p.date = fo.dataset.date; A.rafraichir();
        var z = document.getElementById("e-resultat"); if (z && z.scrollIntoView) z.scrollIntoView({ block: "nearest" }); break;
      }
      case "e-societe": chercherSociete(val("q"), function () { if (A.courant().page === "entSociete") A.rafraichir(); }); break;
      case "e-site": {
        var site = val("site"); if (site && !/^https?:\/\//i.test(site)) site = "https://" + site;
        if (site && !/^https?:\/\/[^\s\/]+\.[^\s]+$/i.test(site)) { A.toast("Cette adresse ne ressemble pas à un site."); return; }
        d.societe.site = site; sauver(); A.toast("Adresse gardée."); A.rafraichir(); break;
      }
      case "e-alerte": { var al = opt("alerte"); if (al === undefined) return; d.alerte = al === null ? 5 : al; sauver(); A.toast("Alerte réglée."); A.rafraichir(); break; }
      case "e-produit": {
        var q1 = opt("quantite"), s1 = opt("seuil"), c1 = opt("conso"); if (q1 === undefined || s1 === undefined || c1 === undefined) return;
        if (!val("nom") || !val("unite")) { A.toast("Il faut un nom et une unité."); return; }
        var pr = id ? trouver(d.produits, id) : null, neuf = !pr; if (neuf) { pr = { id: A.id(), achats: [] }; d.produits.push(pr); }
        pr.nom = val("nom"); pr.unite = val("unite"); pr.quantite = q1; pr.seuil = s1; pr.conso = c1; sauver(); A.toast("Produit enregistré.");
        if (neuf) A.aller("entProduit", { id: pr.id }, true); else A.rafraichir(); break;
      }
      case "e-achat": {
        var px = opt("prix"), qa = opt("qte"); if (px === undefined || qa === undefined) return;
        if (!(px > 0) || !val("date") || !val("fournisseur")) { A.toast("Il faut une date, un fournisseur et un prix supérieur à zéro."); return; }
        var pp = trouver(d.produits, id); pp.achats.push({ id: A.id(), n: Date.now(), date: val("date"), fournisseur: val("fournisseur"), prix: px, qte: qa, devis: !!val("devis") }); sauver(); A.toast("Prix ajouté."); A.rafraichir(); break;
      }
      case "e-releve": {
        var pv = opt("prix"); if (pv === undefined) return;
        if (!(pv > 0) || !val("nom") || !val("unite") || !val("source") || !val("date")) { A.toast("Remplis toutes les cases, avec un prix supérieur à zéro."); return; }
        d.prixReleves.push({ id: A.id(), nom: val("nom"), prix: pv, unite: val("unite"), date: val("date"), source: val("source") }); sauver(); A.toast("Prix relevé gardé."); A.rafraichir(); break;
      }
    }
  });

  // Accès pour les essais automatiques
  App._entreprise = { calcEtape: calcEtape, calcChaine: calcChaine, equilibrer: equilibrer, simuler: simuler, calcProduit: calcProduit, tableur: tableur, lireNombre: lireNombre, serie: serie, aLaTonne: aLaTonne, fiche: fiche, D: D };
  var ici = A.courant().page; if (ici === "manager") A.rafraichir();
})();
