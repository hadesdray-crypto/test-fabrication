/* Super Papa — section Voyage : réservations, déroulé, comparaison des prix, budget, bagages. Tout reste sur le téléphone. */
(function () {
  "use strict";
  var A = window.App._interne, N = window.Natif || null;
  var P = A.PAGES, I = A.I, esc = A.esc, entete = A.entete, toast = A.toast, trouver = A.trouver, num = A.num, euros = A.euros, id = A.id;
  var dateCourte = A.dateCourte, dateLongue = A.dateLongue, joursAvant = A.joursAvant, lendemain = A.lendemain, aujourdhui = A.aujourdhui;
  function D() { return A.D(); }
  function $(s, r) { return (r || document).querySelector(s); }
  function sauver() { A.sauver(); }
  function page(n) { return A.courant().page === n; }
  function resas(v) { return v.reservations || (v.reservations = []); }
  function releves(v) { return v.releves || (v.releves = []); }
  function objets(v) { return v.objets || (v.objets = []); }

  // ---------- Types de réservation ----------
  var COMPAGNIES = [
    ["Air France", "https://wwws.airfrance.fr/"], ["Transavia", "https://www.transavia.com/fr-FR/accueil/"], ["easyJet", "https://www.easyjet.com/fr"], ["Ryanair", "https://www.ryanair.com/fr/fr"], ["Volotea", "https://www.volotea.com/fr/"], ["Vueling", "https://www.vueling.com/fr"], ["Wizz Air", "https://wizzair.com/fr-fr"], ["Air Corsica", "https://www.aircorsica.com/"], ["Chalair", "https://www.chalair.fr/"],
    ["Air Caraïbes", "https://www.aircaraibes.com/"], ["French bee", "https://www.frenchbee.com/fr"], ["Corsair", "https://www.flycorsair.com/"], ["Air Austral", "https://www.air-austral.com/"],
    ["KLM", "https://www.klm.fr/"], ["Lufthansa", "https://www.lufthansa.com/fr/fr/homepage"], ["British Airways", "https://www.britishairways.com/"], ["Iberia", "https://www.iberia.com/fr/"], ["TAP Air Portugal", "https://www.flytap.com/fr-fr"], ["ITA Airways", "https://www.ita-airways.com/fr/fr/homepage"], ["Royal Air Maroc", "https://www.royalairmaroc.com/"], ["Air Algérie", "https://airalgerie.dz/"], ["Tunisair", "https://www.tunisair.com/"]
  ];
  var REF = ["ref", "Référence de réservation"];
  function trajet(comp, numero, extra) {
    return [["compagnie", comp], ["numero", numero], ["de", "Départ de"], ["a", "Arrivée à"], ["date", "Date de départ", "date"], ["heure", "Heure de départ", "time"], ["dateFin", "Date d'arrivée", "date"], ["heureFin", "Heure d'arrivée", "time"]].filter(function (x) { return x[1]; }).concat(extra);
  }
  var TYPES = {
    avion: { nom: "Avion", trajet: true, champs: trajet("Compagnie", "Numéro de vol", [["terminal", "Terminal"], ["siege", "Siège"]]) },
    train: { nom: "Train", trajet: true, champs: trajet("Compagnie", "Numéro de train", [["siege", "Voiture et siège"]]) },
    bus: { nom: "Bus ou covoiturage", trajet: true, champs: trajet("Compagnie ou conducteur", "", [["adresse", "Adresse du rendez-vous"], ["contact", "Téléphone", "tel"]]) },
    location: { nom: "Location (Airbnb, gîte)", nuit: true, champs: [["nom", "Nom du logement"], ["adresse", "Adresse"], ["date", "Arrivée le", "date"], ["heure", "Heure d'arrivée", "time"], ["dateFin", "Départ le", "date"], ["heureFin", "Heure de départ", "time"], ["contact", "Téléphone du contact", "tel"], ["code", "Code d'accès"]] },
    hotel: { nom: "Hôtel", nuit: true, champs: [["nom", "Nom de l'hôtel"], ["adresse", "Adresse"], ["date", "Arrivée le", "date"], ["heure", "Heure d'arrivée", "time"], ["dateFin", "Départ le", "date"], ["heureFin", "Heure de départ", "time"], ["contact", "Téléphone", "tel"], ["code", "Code d'accès"]] },
    voiture: { nom: "Voiture de location", champs: [["compagnie", "Loueur"], ["adresse", "Adresse de retrait"], ["date", "Retrait le", "date"], ["heure", "Heure de retrait", "time"], ["dateFin", "Retour le", "date"], ["heureFin", "Heure de retour", "time"], ["contact", "Téléphone", "tel"]] },
    activite: { nom: "Activité", champs: [["nom", "Activité"], ["adresse", "Adresse"], ["date", "Date", "date"], ["heure", "Heure", "time"], ["contact", "Téléphone", "tel"]] },
    assurance: { nom: "Assurance", champs: [["compagnie", "Assureur"], ["nom", "Nom du contrat"], ["date", "Début", "date"], ["dateFin", "Fin", "date"], ["contact", "Téléphone d'assistance", "tel"]] },
    autre: { nom: "Autre", champs: [["nom", "Quoi"], ["adresse", "Adresse"], ["date", "Date", "date"], ["heure", "Heure", "time"], ["contact", "Téléphone", "tel"]] }
  };
  function type(r) { return TYPES[r.type] || TYPES.autre; }
  function titre(r) {
    var t = type(r);
    if (t.trajet) return [t.nom, r.compagnie, r.numero].filter(Boolean).join(" ") + (r.de || r.a ? " : " + (r.de || "?") + " → " + (r.a || "?") : "");
    return r.nom || (r.compagnie ? t.nom + " " + r.compagnie : t.nom);
  }
  function totaux(v) {
    var t = { resa: 0, paye: 0 };
    (v.reservations || []).forEach(function (r) { var p = num(r.prix); t.resa += p; if (r.paye) t.paye += p; });
    t.reste = t.resa - t.paye;
    var b = v.budget || {}; t.prevu = ["transport", "logement", "repas", "activites", "autres"].reduce(function (s, k) { return s + num(b[k]); }, 0);
    t.personnes = Math.max(1, num(v.adultes == null ? 2 : v.adultes) + num(v.enfants));
    return t;
  }

  // ---------- Liste des voyages ----------
  function compte(v) {
    if (!v.depart) return "Dates à choisir";
    var j = joursAvant(v.depart);
    if (j > 1) return "Départ dans " + j + " jours";
    if (j === 1) return "Départ demain";
    if (j === 0) return "Départ aujourd'hui";
    return v.retour && joursAvant(v.retour) >= 0 ? "Voyage en cours" : "Voyage passé";
  }
  P.voyages = function () {
    var h = entete("Outils", "Voyages", { sous: "Tes réservations, le programme, les prix, le budget et les bagages." });
    h += '<button class="bouton plein" data-act="voyage-nouveau">Préparer un voyage</button>';
    var l = D().voyages.slice().sort(function (a, b) { return String(a.depart || "9").localeCompare(String(b.depart || "9")); });
    h += '<div class="liste">' + (l.length ? l.map(function (v) { var t = totaux(v); return '<button class="ligne" data-act="aller" data-page="voyage" data-id="' + v.id + '"><div class="corps"><b>' + esc(v.destination || "Voyage sans nom") + '</b><span class="doux petit">' + compte(v) + (v.depart ? " · " + dateCourte(v.depart) + (v.retour ? " → " + dateCourte(v.retour) : "") : "") + ' · budget ' + euros(t.prevu) + (t.resa ? " · réservé " + euros(t.resa) : "") + '</span></div></button>'; }).join("") : '<div class="vide">Aucun voyage en préparation.</div>') + '</div>';
    return h;
  };

  // ---------- Page d'un voyage ----------
  var ONGLETS = [["mon", "Mon voyage"], ["resa", "Réservations"], ["cher", "Trouver moins cher"], ["budget", "Budget"], ["bagages", "Bagages"]];
  P.voyage = function (p) {
    var v = trouver(D().voyages, p.id); if (!v) return P.voyages();
    var o = p.onglet || "mon";
    var h = entete("Voyages", v.destination || "Nouveau voyage", { lire: o === "mon" || o === "cher" });
    h += '<div class="segments defile" id="v-onglets">' + ONGLETS.map(function (x) { return '<button data-act="v-onglet" data-v="' + x[0] + '" class="' + (o === x[0] ? "actif" : "") + '" aria-pressed="' + (o === x[0]) + '">' + x[1] + '</button>'; }).join("") + '</div>';
    return h + { mon: ongletMon, resa: ongletResa, cher: ongletCher, budget: ongletBudget, bagages: ongletBagages }[o](v);
  };
  A.APRES.voyage = function () {
    if ($("#vc-total")) A.calculVoiture();
  };

  // ---------- Onglet « Mon voyage » ----------
  function evenements(v) {
    var l = [];
    (v.reservations || []).forEach(function (r) {
      var t = type(r);
      function ev(d, h, quoi) { if (d) l.push({ d: d, h: h || "", t: (quoi ? quoi + " : " : "") + titre(r), r: r }); }
      if (t.trajet) { ev(r.date, r.heure, "Départ"); if ((r.dateFin && r.dateFin !== r.date) || r.heureFin) ev(r.dateFin || r.date, r.heureFin, "Arrivée"); }
      else if (t.nuit) { ev(r.date, r.heure, "Arrivée"); ev(r.dateFin, r.heureFin, "Départ du logement"); }
      else if (r.type === "voiture") { ev(r.date, r.heure, "Retrait"); ev(r.dateFin, r.heureFin, "Retour"); }
      else if (r.type === "assurance") ev(r.date, "", "Début");
      else ev(r.date, r.heure, "");
    });
    return l.sort(function (a, b) { return (a.d + (a.h || "99")).localeCompare(b.d + (b.h || "99")); });
  }
  function proche(j, ref) { return !!j && j >= lendemain(ref, -1) && j <= lendemain(ref, 1); }
  function aFaire(v) {
    var l = [], r = v.reservations || [], auj = aujourdhui();
    function item(t, sous, onglet, resa) { l.push({ t: t, sous: sous || "", onglet: onglet, resa: resa }); }
    if (!v.destination || !v.depart) item("Indiquer la destination et les dates", "Dans « Modifier les informations », plus bas.", "mon");
    var passe = v.retour ? v.retour < auj : v.depart && v.depart < auj;
    if (!passe) {
      var trajets = r.filter(function (x) { return type(x).trajet; });
      if (v.moyen !== "voiture") {
        if (v.depart && v.depart >= auj && !trajets.some(function (x) { return proche(x.date, v.depart) || proche(x.dateFin, v.depart); })) item("Rien de réservé pour l'aller", "Le " + dateCourte(v.depart), "resa");
        if (v.retour && !trajets.some(function (x) { return proche(x.date, v.retour) || proche(x.dateFin, v.retour); })) item("Rien de réservé pour le retour", "Le " + dateCourte(v.retour), "resa");
      }
      if (!v.chezProches && v.depart && v.retour) {
        var sans = [], j = v.depart;
        for (var i = 0; j < v.retour && i < 120; i++, j = lendemain(j)) if (j >= auj && !r.some(function (x) { return type(x).nuit && x.date && x.date <= j && j < (x.dateFin || lendemain(x.date)); }) && !r.some(function (x) { return type(x).trajet && x.date === j && x.dateFin > j; })) sans.push(j);
        if (sans.length) item(sans.length > 1 ? sans.length + " nuits sans logement" : "1 nuit sans logement", (sans.length > 1 ? "La première : le " : "Le ") + dateCourte(sans[0]), "resa");
      }
    }
    r.forEach(function (x) {
      if (num(x.prix) && !x.paye) item("À payer : " + titre(x), euros(num(x.prix)), "resa", x.id);
      if (x.annulation && x.annulation >= auj) item("Annulation gratuite jusqu'au " + dateCourte(x.annulation), titre(x), "resa", x.id);
    });
    return l;
  }
  function papiers(v) {
    var fin = v.retour || v.depart;
    var l = D().papiers.filter(function (p) { return fin && p.echeance && p.echeance < lendemain(fin, 1) && /identit|passeport|permis|assurance|vitale|europ/i.test(p.titre); });
    var h = '<section class="section"><h2>Papiers à vérifier</h2>';
    if (l.length) h += '<div class="liste">' + l.map(function (p) { return '<div class="ligne"><div class="corps"><b style="color:var(--alerte)">' + esc(p.titre) + '</b><span class="doux petit">Échéance le ' + dateCourte(p.echeance) + ', avant la fin du voyage</span></div></div>'; }).join("") + '</div>';
    h += '<div class="carte"><p class="doux">Pièces d\'identité de chacun (enfants compris), permis de conduire, carte européenne d\'assurance maladie pour l\'Europe, autorisation de sortie du territoire si un mineur part sans ses parents. À l\'étranger, la pièce demandée et sa durée de validité changent d\'un pays à l\'autre : vérifie avant de réserver.</p><div class="boutons"><button class="bouton discret" data-act="ouvrir" data-url="https://www.diplomatie.gouv.fr/fr/conseils-aux-voyageurs/">Conseils aux voyageurs</button><button class="bouton discret" data-act="aller" data-page="papiers">Mes papiers</button></div></div></section>';
    return h;
  }
  function formulaireInfos(v) {
    function champ(n, l, plus, val) { return '<label class="champ">' + l + '<input name="' + n + '" value="' + esc(val != null ? val : v[n] || "") + '" ' + plus + '></label>'; }
    var h = '<details class="carte" id="v-infos"' + (v.destination ? "" : " open") + '><summary>Modifier les informations du voyage</summary><form class="form" data-form="voyage" data-id="' + v.id + '">';
    h += '<div class="ligne-champs">' + champ("origine", "Départ de", 'maxlength="80" placeholder="Ville de départ"') + champ("destination", "Destination", 'maxlength="80" required') + '</div>';
    h += '<div class="ligne-champs">' + champ("depart", "Aller", 'type="date"') + champ("retour", "Retour", 'type="date"') + '</div>';
    h += '<div class="ligne-champs">' + champ("adultes", "Adultes", 'inputmode="numeric" maxlength="2"', v.adultes == null ? "2" : v.adultes) + champ("enfants", "Enfants", 'inputmode="numeric" maxlength="2"', v.enfants == null ? "0" : v.enfants) + '</div>';
    h += '<label class="champ">Comment j\'y vais<select name="moyen"><option value="">Avec un billet à réserver</option><option value="voiture"' + (v.moyen === "voiture" ? " selected" : "") + '>Avec ma voiture</option></select></label>';
    h += '<label class="bascule"><input type="checkbox" name="chezProches"' + (v.chezProches ? " checked" : "") + '>Je dors chez des proches</label>';
    h += '<label class="champ">Notes<textarea name="notes">' + esc(v.notes || "") + '</textarea></label><button class="bouton plein" type="submit">' + I.sauve + 'Enregistrer</button></form></details>';
    return h;
  }
  function ongletMon(v) {
    var h = '<div class="carte accent"><span class="compte">' + compte(v) + '</span>' + (v.depart ? '<p class="doux">' + dateLongue(v.depart) + (v.retour ? " → " + dateLongue(v.retour) : "") + (v.origine ? " · depuis " + esc(v.origine) : "") + '</p>' : "") + '</div>';
    if (!v.destination) h += formulaireInfos(v);
    var todo = aFaire(v);
    h += '<section class="section"><h2>Ce qui reste à faire</h2>';
    h += todo.length ? '<div class="liste">' + todo.map(function (x) { return '<button class="ligne" ' + (x.resa ? 'data-act="aller" data-page="reservation" data-voyage="' + v.id + '" data-id="' + x.resa + '"' : 'data-act="v-onglet" data-v="' + x.onglet + '"') + '><div class="corps"><b>' + esc(x.t) + '</b>' + (x.sous ? '<span class="doux petit">' + esc(x.sous) + '</span>' : "") + '</div></button>'; }).join("") + '</div>' : '<p class="doux">Rien ne manque d\'après ce que tu as noté.</p>';
    h += '</section><section class="section"><h2>Jour par jour</h2>';
    var ev = evenements(v), jours = [];
    if (v.depart && v.retour && v.retour >= v.depart) for (var j = v.depart, i = 0; j <= v.retour && i < 31; i++, j = lendemain(j)) jours.push(j);
    ev.forEach(function (e) { if (jours.indexOf(e.d) < 0) jours.push(e.d); });
    jours.sort();
    if (!ev.length) h += '<p class="doux">Le programme se remplit tout seul avec tes réservations.</p>';
    else jours.forEach(function (j) {
      var l = ev.filter(function (e) { return e.d === j; });
      h += '<div class="jour-voyage"><span class="surtitre">' + dateLongue(j) + '</span><div class="liste">' + (l.length ? l.map(function (e) { return '<button class="ligne" data-act="aller" data-page="reservation" data-voyage="' + v.id + '" data-id="' + e.r.id + '"><span class="heure">' + (e.h || "—") + '</span><div class="corps"><b>' + esc(e.t) + '</b>' + (e.r.adresse ? '<span class="doux petit">' + esc(e.r.adresse) + '</span>' : "") + '</div></button>'; }).join("") : '<div class="vide">Journée libre.</div>') + '</div></div>';
    });
    h += '</section>' + papiers(v);
    h += '<button class="bouton second" data-act="v-partager" data-id="' + v.id + '">Partager le résumé</button>';
    if (v.destination) h += formulaireInfos(v);
    h += '<button class="bouton danger" data-act="suppr" data-liste="voyages" data-id="' + v.id + '" data-retour="1">' + I.poubelle + 'Supprimer ce voyage</button>';
    return h;
  }
  function resume(v) {
    var t = "Voyage : " + (v.destination || "") + "\n";
    if (v.depart) t += "Du " + dateLongue(v.depart) + (v.retour ? " au " + dateLongue(v.retour) : "") + "\n";
    var j = "";
    evenements(v).forEach(function (e) { if (e.d !== j) { j = e.d; t += "\n" + dateLongue(j) + "\n"; } t += "- " + (e.h ? e.h + " " : "") + e.t + (e.r.adresse ? " (" + e.r.adresse + ")" : "") + (e.r.ref ? " — référence " + e.r.ref : "") + "\n"; });
    return t;
  }

  // ---------- Onglet « Réservations » ----------
  function ongletResa(v) {
    var l = resas(v).slice().sort(function (a, b) { return String((a.date || "9") + (a.heure || "")).localeCompare(String((b.date || "9") + (b.heure || ""))); });
    var h = '<button class="bouton plein" data-act="aller" data-page="reservation" data-voyage="' + v.id + '">Ajouter une réservation</button>';
    h += '<div class="liste">' + (l.length ? l.map(function (r) { return '<button class="ligne" data-act="aller" data-page="reservation" data-voyage="' + v.id + '" data-id="' + r.id + '"><div class="corps"><b>' + esc(titre(r)) + '</b><span class="doux petit">' + esc([r.date ? dateCourte(r.date) + (r.heure ? " à " + r.heure : "") : "", r.ref ? "Réf. " + r.ref : "", num(r.prix) ? euros(num(r.prix)) : "", (r.docs || []).length ? (r.docs.length > 1 ? r.docs.length + " documents" : "1 document") : ""].filter(Boolean).join(" · ")) + '</span></div>' + (num(r.prix) ? '<span class="etiquette ' + (r.paye ? "neutre" : "alerte") + '">' + (r.paye ? "Payé" : "À payer") + '</span>' : "") + '</button>'; }).join("") : '<div class="vide">Note ici ton avion, ton logement, ta voiture, tes activités : tout est au même endroit.</div>') + '</div>';
    return h;
  }
  P.reservation = function (p) {
    var v = trouver(D().voyages, p.voyage); if (!v) return P.voyages();
    var r = p.id ? trouver(resas(v), p.id) : null;
    var cle = r ? r.type : p.type;
    if (!TYPES[cle]) {
      var h0 = entete(v.destination || "Voyage", "Nouvelle réservation", { sous: "Qu'as-tu réservé ?" });
      return h0 + '<div class="grille2">' + Object.keys(TYPES).map(function (k) { return '<button class="bouton discret" data-act="v-type" data-v="' + k + '">' + TYPES[k].nom + '</button>'; }).join("") + '</div>';
    }
    var t = TYPES[cle], x = r || { type: cle };
    var h = entete(v.destination || "Voyage", r ? (t.trajet ? [t.nom, r.compagnie].filter(Boolean).join(" ") : titre(r)) : t.nom, { sous: r && t.trajet ? [r.numero, r.de || r.a ? (r.de || "?") + " → " + (r.a || "?") : ""].filter(Boolean).join(" · ") : "" });
    if (r) {
      var actions = [];
      if (r.ref) actions.push('<button class="bouton second" data-act="v-copier" data-t="' + esc(r.ref) + '">Copier la référence</button>');
      if (r.lien) actions.push('<button class="bouton second" data-act="ouvrir" data-url="' + esc(r.lien) + '">Ouvrir le lien</button>');
      if (r.adresse) actions.push('<button class="bouton second" data-act="ouvrir" data-url="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(r.adresse) + '">Voir sur la carte</button>');
      if (r.contact) actions.push('<button class="bouton second" data-act="v-appeler" data-t="' + esc(r.contact) + '">Appeler</button>');
      if (actions.length) h += '<div class="boutons">' + actions.join("") + '</div>';
    }
    h += '<form class="form" data-form="reservation" data-voyage="' + v.id + '" data-id="' + (r ? r.id : "") + '" data-type="' + cle + '">';
    function entree(c) {
      var val = x[c[0]] || "", ty = c[2] || "text";
      if (cle === "avion" && c[0] === "compagnie") {
        var connue = COMPAGNIES.some(function (z) { return z[0] === val; });
        return '<label class="champ">Compagnie<select name="compagnieListe" data-act="v-compagnie"><option value="">Choisir…</option>' + COMPAGNIES.map(function (z) { return '<option' + (val === z[0] ? " selected" : "") + '>' + z[0] + '</option>'; }).join("") + '<option value="*"' + (val && !connue ? " selected" : "") + '>Autre compagnie</option></select></label><label class="champ" id="v-autre-comp"' + (val && !connue ? "" : " hidden") + '>Nom de la compagnie<input name="compagnie" maxlength="60" value="' + esc(connue ? "" : val) + '"></label>';
      }
      return '<label class="champ">' + c[1] + '<input name="' + c[0] + '" type="' + ty + '" value="' + esc(val) + '" maxlength="160"></label>';
    }
    h += t.champs.map(entree).join("") + entree(REF);
    h += '<div class="ligne-champs"><label class="champ">Prix total (€)<input name="prix" inputmode="decimal" maxlength="12" value="' + esc(x.prix || "") + '"></label><label class="bascule" style="align-self:end"><input type="checkbox" name="paye"' + (x.paye ? " checked" : "") + '>Payé</label></div>';
    h += '<label class="champ">Annulation gratuite jusqu\'au<input type="date" name="annulation" value="' + esc(x.annulation || "") + '"></label>';
    h += '<label class="champ">Site utilisé<input name="site" maxlength="60" value="' + esc(x.site || "") + '" placeholder="Ex. : Booking"></label><label class="champ">Lien de la réservation<input name="lien" inputmode="url" maxlength="500" value="' + esc(x.lien || "") + '" placeholder="https://…"></label><label class="champ">Notes<textarea name="notes">' + esc(x.notes || "") + '</textarea></label>';
    h += '<button class="bouton plein" type="submit">' + I.sauve + 'Enregistrer</button></form>';
    h += '<section class="section"><h2>Billets et documents</h2>';
    if (r && (r.docs || []).length) h += '<div class="liste">' + r.docs.map(function (d) { return '<div class="ligne"><button class="corps" data-act="v-doc-ouvrir" data-doc="' + d.id + '" style="background:none;border:none;color:inherit;font:inherit;text-align:left;padding:0"><b>' + esc(d.nom) + '</b><span class="doux petit">Toucher pour ouvrir</span></button><button class="rond" data-act="v-doc-suppr" data-voyage="' + v.id + '" data-id="' + r.id + '" data-doc="' + d.id + '" aria-label="Supprimer le document">' + I.poubelle + '</button></div>'; }).join("") + '</div>';
    h += '<label class="bouton second" style="position:relative;overflow:hidden">Joindre un billet (PDF, capture, photo)<input type="file" id="v-doc" class="fichier-sur" accept="application/pdf,image/*" aria-label="Joindre un document"></label><p class="doux petit">Les documents joints restent sur ce téléphone : ils ne sont pas dans la sauvegarde en fichier. Garde aussi l\'original.</p></section>';
    if (r) h += '<button class="bouton danger" data-act="v-resa-suppr" data-voyage="' + v.id + '" data-id="' + r.id + '">' + I.poubelle + 'Supprimer cette réservation</button>';
    return h;
  };
  function enregistrerResa(f) {
    var v = trouver(D().voyages, f.dataset.voyage); if (!v) return null;
    var r = f.dataset.id ? trouver(resas(v), f.dataset.id) : null;
    if (!r) { r = { id: id(), type: f.dataset.type, docs: [] }; resas(v).push(r); f.dataset.id = r.id; }
    Array.prototype.forEach.call(f.elements, function (e) { if (!e.name || e.name === "compagnieListe") return; r[e.name] = e.type === "checkbox" ? e.checked : e.value.trim(); });
    if (f.elements.compagnieListe && f.elements.compagnieListe.value !== "*") r.compagnie = f.elements.compagnieListe.value;
    sauver(); return r;
  }

  // ---------- Documents joints (gardés dans la base du navigateur) ----------
  function magasin(mode, action) {
    return new Promise(function (ok, non) {
      var o = indexedDB.open("superpapa-docs", 1);
      o.onupgradeneeded = function () { o.result.createObjectStore("docs"); };
      o.onerror = function () { non(o.error); };
      o.onsuccess = function () {
        var base = o.result, tr = base.transaction("docs", mode), q = action(tr.objectStore("docs"));
        tr.oncomplete = function () { base.close(); ok(q.result); };
        tr.onerror = tr.onabort = function () { base.close(); non(tr.error); };
      };
    });
  }
  function joindre(fichier) {
    var f = $('[data-form="reservation"]'); if (!f) return;
    if (fichier.size > 15 * 1024 * 1024) { toast("Fichier trop lourd : 15 Mo au maximum."); return; }
    var r = enregistrerResa(f); if (!r) return;
    var nom = fichier.name || "document";
    var d = { id: id(), nom: nom, type: fichier.type || typeDe(nom), doc: true };
    magasin("readwrite", function (s) { return s.put(fichier, d.id); }).then(function () {
      (r.docs || (r.docs = [])).push(d); sauver();
      if (page("reservation")) { A.courant().p.id = r.id; A.champModifie(false); A.rafraichir(); }
      toast("Document joint.");
    }).catch(function () { toast("Impossible de garder ce document : mémoire du téléphone pleine ?"); });
  }
  function typeDe(nom) { var e = nom.toLowerCase().split(".").pop(); return { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" }[e] || "application/octet-stream"; }
  function trouverDoc(i) { var r = null; D().voyages.forEach(function (v) { (v.reservations || []).forEach(function (x) { (x.docs || []).forEach(function (d) { if (d.id === i) r = d; }); }); }); return r; }
  function ouvrirDoc(i) {
    var d = trouverDoc(i); if (!d) return;
    magasin("readonly", function (s) { return s.get(i); }).then(function (blob) {
      if (!blob) { toast("Ce document n'est plus sur ce téléphone : joins-le de nouveau."); return; }
      if (N && N.ouvrirDocument) {
        var rd = new FileReader();
        rd.onload = function () { var u = String(rd.result); if (!N.ouvrirDocument(d.nom, d.type, u.slice(u.indexOf(",") + 1))) toast("Aucune appli du téléphone ne peut ouvrir ce fichier."); };
        rd.readAsDataURL(blob);
      } else { var lien = document.createElement("a"); lien.href = URL.createObjectURL(new Blob([blob], { type: d.type })); lien.target = "_blank"; lien.download = d.nom; lien.click(); }
    }).catch(function () { toast("Impossible de lire ce document."); });
  }
  // Une fois le délai d'annulation passé, les fichiers des éléments supprimés sont vraiment effacés
  A.EXT.expire.push(function (x) {
    if (!x || typeof x !== "object") return;
    var l = [];
    if (x.doc) l.push(x);
    (x.docs || []).forEach(function (d) { l.push(d); });
    (x.reservations || []).forEach(function (r) { (r.docs || []).forEach(function (d) { l.push(d); }); });
    l.forEach(function (d) { if (!trouverDoc(d.id)) magasin("readwrite", function (s) { return s["delete"](d.id); })["catch"](function () { }); });
  });

  // ---------- Onglet « Trouver moins cher » ----------
  function adresses(v) {
    var o = encodeURIComponent(v.origine || ""), d = encodeURIComponent(v.destination || ""), a = v.depart || "", r = v.retour || "", ad = num(v.adultes) || 1, en = num(v.enfants) || 0;
    var q = encodeURIComponent("Vols " + (v.origine ? "de " + v.origine + " " : "") + "à " + (v.destination || "") + (a ? " le " + a : "") + (r ? " retour le " + r : ""));
    return {
      vols: "https://www.google.com/travel/flights?hl=fr&q=" + q,
      covoit: "https://www.blablacar.fr/search?fn=" + o + "&tn=" + d + (a ? "&db=" + a : "") + "&seats=" + (ad + en),
      booking: "https://www.booking.com/searchresults.fr.html?ss=" + d + (a ? "&checkin=" + a : "") + (r ? "&checkout=" + r : "") + "&group_adults=" + ad + "&group_children=" + en,
      airbnb: "https://www.airbnb.fr/s/" + d + "/homes?adults=" + ad + "&children=" + en + (a ? "&checkin=" + a : "") + (r ? "&checkout=" + r : "")
    };
  }
  // [nom, ce qu'il fait, pourquoi ça peut coûter moins cher, à quoi faire attention, adresse, recherche remplie]
  function guide(v) {
    var u = adresses(v);
    return [
      ["Avion", [
        ["Google Vols", "Compare les vols et montre les prix sur un calendrier. Il peut te prévenir quand un prix bouge.", "Tu repères les jours moins chers et tu peux décaler ton départ.", "Il ne vend pas les billets : tu paies chez la compagnie ou une agence. Vérifie les bagages.", u.vols, true],
        ["Skyscanner", "Compare les offres de compagnies et d'agences en ligne.", "Il fait apparaître des vendeurs auxquels tu n'aurais pas pensé.", "Une agence peut ajouter des frais avant le paiement, et c'est elle qui gère les changements.", "https://www.skyscanner.fr/"],
        ["Kayak", "Compare de nombreux sites de voyage.", "Pratique pour voir d'un coup les autres dates et aéroports.", "Il peut toucher une commission. Momondo est du même groupe : inutile de faire les deux.", "https://www.kayak.fr/"],
        ["Liligo", "Comparateur de vols, trains et bus.", "Met plusieurs façons d'y aller côte à côte.", "Il renvoie vers d'autres vendeurs : regarde qui encaisse et ce qui est compris.", "https://www.liligo.fr/"],
        ["Le site de la compagnie", "Vente directe, sans intermédiaire.", "Pas de frais d'agence, et les changements se règlent directement.", "Le premier prix affiché ne comprend souvent ni grande valise ni choix du siège.", ""]
      ]],
      ["Logement", [
        ["Booking", "Hôtels et logements, avec un filtre sur l'annulation gratuite.", "Grand choix, donc facile de comparer des prix proches.", "Le tarif le moins cher est souvent non remboursable. Une taxe de séjour peut rester à payer. Ne te presse pas à cause des messages « dernière chambre ».", u.booking, true],
        ["Airbnb", "Logements entiers ou chambres chez des particuliers.", "Une cuisine évite des restaurants, et toute la famille tient dans un seul logement.", "Regarde le total avec le ménage, la caution et les règles. Ne paie jamais en dehors du site.", u.airbnb, true],
        ["Abritel", "Locations de vacances entières.", "À comparer avec Airbnb : un même secteur n'a pas les mêmes annonces.", "Compare le total et les conditions d'annulation.", "https://www.abritel.fr/"],
        ["Gîtes de France", "Gîtes et chambres d'hôtes d'un réseau français avec un label.", "Une autre source que les grandes plateformes, surtout à la campagne.", "Lis le contrat : acompte, caution, draps et ménage.", "https://www.gites-de-france.com/fr"],
        ["Trivago", "Compare le prix d'un même hôtel sur plusieurs sites.", "Le même hôtel n'est pas toujours au même prix partout.", "Il ne vend rien : vérifie le total sur le site où il t'envoie.", "https://www.trivago.fr/"],
        ["L'hébergeur en direct", "Appelle ou écris à l'hôtel, au camping ou au propriétaire.", "Il n'a pas de commission de plateforme à payer et peut faire un geste.", "Demande un écrit avec le prix total. Jamais de virement à un inconnu.", ""]
      ]],
      ["Train et bus", [
        ["SNCF Connect", "Billets TGV, Ouigo et TER.", "En réservant tôt, tu trouves souvent de meilleurs prix. Regarde les cartes de réduction.", "Les conditions d'échange et de remboursement changent selon le billet.", "https://www.sncf-connect.com/"],
        ["Ouigo", "Les trains à petit prix de la SNCF.", "Le service est réduit au minimum, les options se paient à part.", "Les bagages en plus et certaines options sont payants : vérifie avant.", "https://www.ouigo.com/"],
        ["Trainline", "Compare les billets de train et de bus de plusieurs transporteurs.", "Il peut montrer un autre transporteur ou un autre découpage du trajet.", "Des frais de réservation peuvent s'ajouter : compare le total avec le site du transporteur.", "https://www.thetrainline.com/fr"],
        ["BlaBlaCar (covoiturage)", "Tu partages la voiture d'un conducteur.", "Les frais de route sont partagés.", "Regarde les avis, le lieu de rendez-vous et la place pour les bagages.", u.covoit, true],
        ["FlixBus", "Autocars longue distance en France et en Europe.", "Souvent moins cher que le train sur les longs trajets ; le prix varie avec la demande.", "C'est plus long. Les bagages en plus se paient.", "https://www.flixbus.fr/"]
      ]],
      ["Voiture", [
        ["DiscoverCars", "Compare les loueurs de voitures.", "Plusieurs loueurs sur une seule page.", "C'est un intermédiaire : lis la franchise, la caution, le kilométrage et la règle du carburant.", "https://www.discovercars.com/fr"],
        ["Rentalcars", "Autre comparateur de location.", "Les offres ne sont pas forcément les mêmes d'un comparateur à l'autre.", "Mêmes points à lire, et prends des photos de la voiture au départ et au retour.", "https://www.rentalcars.com/"],
        ["Getaround", "Location de voitures entre particuliers.", "Peut revenir moins cher pour quelques heures ou près de chez toi.", "Franchise à vérifier et état de la voiture à photographier.", "https://fr.getaround.com/"],
        ["Itinéraire ViaMichelin", "Distance, durée et péages avec ta propre voiture.", "Permet de comparer la voiture au train ou à l'avion.", "Ce sont des estimations.", "https://www.viamichelin.fr/"],
        ["Prix des carburants (site de l'État)", "Prix affichés par les stations.", "Tu choisis une station moins chère sur ta route.", "Ne fais pas un grand détour pour quelques centimes.", "https://www.prix-carburants.gouv.fr/"]
      ]],
      ["Séjours tout compris", [
        ["Promovacances", "Vend des séjours avec transport, hôtel ou club.", "Des promotions, tôt dans la saison ou à la dernière minute.", "Vérifie les repas, les transferts, les bagages et l'annulation.", "https://www.promovacances.com/"],
        ["Belambra", "Clubs de vacances en France, réservation directe.", "Repas et activités pour enfants selon la formule : moins de dépenses sur place.", "Compare la formule avec une location et tes repas à part.", "https://www.belambra.fr/"],
        ["Une agence de voyages", "Organise le voyage avec toi.", "Elle connaît des offres groupées et fait la recherche à ta place.", "Demande le prix total par écrit. Un voyage à forfait te protège mieux que des achats séparés.", ""]
      ]]
    ];
  }
  var CATS = [["avion", "Avion", "avion"], ["logement", "Logement", "location"], ["train", "Train ou bus", "train"], ["voiture", "Voiture", "voiture"], ["sejour", "Séjour", "autre"]];
  function ongletCher(v) {
    var h = '<div class="carte accent"><h3>En 4 étapes</h3><ol style="margin:0;padding-left:22px;line-height:1.6"><li>Cherche sur deux comparateurs.</li><li>Va voir le même voyage sur le site de la compagnie ou de l\'hébergeur.</li><li>Compare le prix TOTAL : bagages, ménage, frais de service et de paiement.</li><li>Note chaque prix plus bas, puis réserve le meilleur.</li></ol></div>';
    h += '<p class="doux"><b style="color:var(--texte)">Aucun site n\'est toujours le moins cher.</b> Les prix changent d\'un jour à l\'autre. Et pour un billet ou une nuit à date fixe, tu n\'as pas 14 jours pour changer d\'avis : lis les conditions d\'annulation avant de payer.</p>';
    if (!v.destination) h += '<p class="doux">Indique la destination et les dates dans « Mon voyage » pour que les recherches s\'ouvrent déjà remplies.</p>';
    guide(v).forEach(function (cat) {
      h += '<details class="carte"><summary>' + cat[0] + '</summary>';
      cat[1].forEach(function (s) {
        h += '<div class="carte"><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p><p class="doux"><b style="color:var(--texte)">Pourquoi ça peut être moins cher :</b> ' + esc(s[2]) + '</p><p class="doux"><b style="color:var(--alerte)">Attention :</b> ' + esc(s[3]) + '</p>' + (s[4] ? '<button class="bouton second" data-act="ouvrir" data-url="' + esc(s[4]) + '">' + (s[5] && v.destination ? "Chercher pour " + esc(v.destination) : "Ouvrir le site") + '</button>' : "") + '</div>';
      });
      if (cat[0] === "Avion") h += '<h3>Compagnies au départ de France</h3><p class="doux petit">Les principales, avec leur site. Les lignes changent selon la saison et l\'aéroport.</p><div class="grille2">' + COMPAGNIES.map(function (c) { return '<button class="bouton discret" data-act="ouvrir" data-url="' + c[1] + '">' + c[0] + '</button>'; }).join("") + '</div>';
      h += '</details>';
    });
    h += '<section class="section"><h2>Mes prix relevés</h2>';
    CATS.forEach(function (c) {
      var l = releves(v).filter(function (x) { return x.cat === c[0]; }).sort(function (a, b) { return num(a.prix) - num(b.prix); });
      if (!l.length) return;
      h += '<h3>' + c[1] + '</h3>';
      l.forEach(function (x, i) {
        var ecart = Math.round((num(x.prix) - num(l[0].prix)) * 100) / 100;
        h += '<div class="carte releve' + (i === 0 && l.length > 1 ? " meilleur" : "") + '"><div class="section-tete"><h3>' + esc(x.site) + '</h3><b>' + euros(num(x.prix)) + '</b></div>' + (l.length > 1 ? '<span class="doux">' + (ecart === 0 ? '<b style="color:var(--ok)">Le moins cher</b>' : euros(ecart) + " de plus que le moins cher") + '</span>' : "") + (x.compris ? '<span class="doux">Compris : ' + esc(x.compris) + '</span>' : "") + '<span class="doux petit">Noté le ' + dateCourte(x.d) + '</span><div class="boutons"><button class="bouton" data-act="v-reserve" data-id="' + x.id + '">J\'ai réservé celui-là</button><button class="bouton danger" data-act="v-releve-suppr" data-id="' + x.id + '">Retirer</button></div></div>';
      });
    });
    h += '<form class="carte form" data-form="releve" data-id="' + v.id + '"><h3>Noter un prix</h3><label class="champ">Pour<select name="cat">' + CATS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + '</option>'; }).join("") + '</select></label><label class="champ">Site<input name="site" required maxlength="60"></label><label class="champ">Prix total (€)<input name="prix" required inputmode="decimal" maxlength="12"></label><label class="champ">Ce qui est compris<input name="compris" maxlength="160" placeholder="Ex. : 1 valise, ménage"></label><button class="bouton second" type="submit">Noter ce prix</button></form></section>';
    return h;
  }

  // ---------- Onglet « Budget » ----------
  function ongletBudget(v) {
    var b = v.budget || {}, t = totaux(v);
    var h = '<div class="grille2">' + [["Réservé", t.resa], ["Déjà payé", t.paye], ["Reste à payer", t.reste], ["Réservé par personne", t.resa / t.personnes], ["Budget prévu", t.prevu], ["Prévu par personne", t.prevu / t.personnes]].map(function (x) { return '<div class="chiffre"><b style="font-size:20px">' + euros(Math.round(x[1] * 100) / 100) + '</b><span>' + x[0] + '</span></div>'; }).join("") + '</div>';
    h += '<form class="carte form" data-form="voyage-budget" data-id="' + v.id + '"><h3>Budget prévu</h3><div class="ligne-champs">' + [["transport", "Transport"], ["logement", "Logement"], ["repas", "Repas"], ["activites", "Activités"], ["autres", "Autres"]].map(function (k) { return '<label class="champ">' + k[1] + ' (€)<input name="b_' + k[0] + '" inputmode="decimal" value="' + esc(b[k[0]] || "") + '" maxlength="10"></label>'; }).join("") + '</div><p><b>Total : <span id="v-total">' + euros(t.prevu) + '</span></b></p><button class="bouton plein" type="submit">' + I.sauve + 'Enregistrer le budget</button></form>';
    h += '<section class="section"><h2>Coût en voiture</h2><div class="carte form"><div class="ligne-champs"><label class="champ">Distance aller (km)<input id="vc-km" inputmode="decimal" value="' + esc(v.km || "") + '"></label><label class="champ">Consommation (L/100 km)<input id="vc-conso" inputmode="decimal" value="' + esc(v.conso || "6.5") + '"></label></div><div class="ligne-champs"><label class="champ">Prix du litre (€)<input id="vc-prix" inputmode="decimal" value="' + esc(v.prixL || "") + '"></label><label class="champ">Péages aller (€)<input id="vc-peage" inputmode="decimal" value="' + esc(v.peage || "") + '"></label></div><label class="bascule"><input type="checkbox" id="vc-ar"' + (v.ar === false ? "" : " checked") + '>Aller et retour</label><p><b>Coût estimé : <span id="vc-total">—</span></b></p><button class="bouton second" data-act="vc-reporter" data-id="' + v.id + '">Mettre ce montant dans « Transport »</button></div></section>';
    return h;
  }
  function garderVoiture(v) { if (!$("#vc-km")) return; v.km = $("#vc-km").value; v.conso = $("#vc-conso").value; v.prixL = $("#vc-prix").value; v.peage = $("#vc-peage").value; v.ar = $("#vc-ar").checked; }

  // ---------- Onglet « Bagages » ----------
  function ongletBagages(v) {
    function case_(act, k, texte, coche) { return '<label class="bascule" style="padding:8px 0;min-height:44px"><input type="checkbox" data-act="' + act + '" data-id="' + v.id + '" data-k="' + esc(k) + '"' + (coche ? " checked" : "") + '>' + esc(texte) + '</label>'; }
    var h = '<section class="section"><div class="carte"><h3>Mes objets en plus</h3>' + objets(v).map(function (o) { return '<div style="display:flex;align-items:center;justify-content:space-between">' + case_("v-objet", o.id, o.t, o.fait) + '<button class="rond" data-act="v-objet-suppr" data-id="' + o.id + '" aria-label="Supprimer cet objet">' + I.poubelle + '</button></div>'; }).join("") + '<form class="boutons" data-form="objet" data-id="' + v.id + '"><input name="t" required maxlength="60" placeholder="Ajouter un objet" style="flex:1 1 150px"><button class="bouton" type="submit" style="flex:0 0 auto">Ajouter</button></form></div>';
    h += A.BAGAGES.map(function (c) { return '<div class="carte"><h3>' + esc(c.categorie) + '</h3>' + c.objets.map(function (o) { var k = c.categorie + "/" + o; return case_("bagage", k, o, (v.bagages || {})[k]); }).join("") + '</div>'; }).join("");
    return h + '</section>';
  }

  // ---------- Actions ----------
  function voyageOuvert() { return trouver(D().voyages, A.courant().p.id); }
  function enregistrerInfos(f) {
    var v = trouver(D().voyages, f.dataset.id); if (!v) return;
    ["origine", "destination", "depart", "retour", "adultes", "enfants", "moyen", "notes"].forEach(function (k) { v[k] = f.elements[k].value.trim(); });
    v.chezProches = f.elements.chezProches.checked;
  }
  function enregistrerBudget(f) {
    var v = trouver(D().voyages, f.dataset.id); if (!v) return;
    v.budget = v.budget || {}; ["transport", "logement", "repas", "activites", "autres"].forEach(function (k) { v.budget[k] = f.elements["b_" + k].value.trim(); });
  }
  // Ce qui est écrit mais pas encore enregistré est gardé quand on change d'onglet
  function garderSaisie() {
    var v = voyageOuvert(); if (!v) return;
    if (A.estModifie()) { var f = $('[data-form="voyage"]'); if (f) enregistrerInfos(f); var g = $('[data-form="voyage-budget"]'); if (g) enregistrerBudget(g); }
    garderVoiture(v); sauver(); A.champModifie(false);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b || b.tagName === "SELECT") return;
    var a = b.getAttribute("data-act"), d = b.dataset, v;
    switch (a) {
      case "v-onglet": garderSaisie(); A.courant().p.onglet = d.v; A.rafraichir(); window.scrollTo(0, 0); break;
      case "v-type": A.courant().p.type = d.v; A.rafraichir(); break;
      case "v-copier": A.copier(d.t); break;
      case "v-appeler": { var tel = "tel:" + d.t.replace(/[^0-9+*#]/g, ""); if (N && N.ouvrir) N.ouvrir(tel); else window.location.href = tel; break; }
      case "v-partager": v = trouver(D().voyages, d.id); if (!v) break; if (N && N.partagerTexte) N.partagerTexte("Voyage " + (v.destination || ""), resume(v)); else A.copier(resume(v)); break;
      case "v-doc-ouvrir": ouvrirDoc(d.doc); break;
      case "v-doc-suppr": { v = trouver(D().voyages, d.voyage); var rs = v && trouver(resas(v), d.id); if (rs) { A.retirer(rs.docs, d.doc); sauver(); if (!A.estModifie()) A.rafraichir(); else b.parentNode.remove(); } break; }
      case "v-resa-suppr": v = trouver(D().voyages, d.voyage); if (v) { A.retirer(resas(v), d.id); sauver(); A.champModifie(false); A.retour(); } break;
      case "v-releve-suppr": v = voyageOuvert(); A.retirer(releves(v), d.id); sauver(); A.rafraichir(); break;
      case "v-objet-suppr": v = voyageOuvert(); A.retirer(objets(v), d.id); sauver(); A.rafraichir(); break;
      case "v-objet": { v = voyageOuvert(); var ob = trouver(objets(v), d.k); if (ob) { ob.fait = b.checked; sauver(); } break; }
      case "v-reserve": {
        v = voyageOuvert(); var x = trouver(releves(v), d.id); if (!x) break;
        var cat = CATS.filter(function (c) { return c[0] === x.cat; })[0] || CATS[4];
        var nr = { id: id(), type: cat[2], site: x.site, prix: x.prix, notes: x.compris ? "Compris : " + x.compris : "", docs: [] };
        if (cat[2] === "autre") nr.nom = "Séjour " + x.site;
        if (TYPES[cat[2]].trajet) { nr.de = v.origine || ""; nr.a = v.destination || ""; }
        nr.date = v.depart || ""; if (!TYPES[cat[2]].trajet) nr.dateFin = v.retour || "";
        resas(v).push(nr); sauver(); toast("Réservation créée : complète la référence et vérifie les dates.");
        A.aller("reservation", { voyage: v.id, id: nr.id }); break;
      }
      case "vc-reporter": {
        v = trouver(D().voyages, d.id); var tot = Math.round(A.calculVoiture() * 100) / 100; garderSaisie();
        v.budget = v.budget || {}; v.budget.transport = String(tot); sauver(); A.rafraichir(); toast("Transport : " + euros(tot)); break;
      }
    }
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "v-doc" && t.files[0]) { joindre(t.files[0]); return; }
    if (t.getAttribute("data-act") === "v-compagnie") { var z = $("#v-autre-comp"); if (z) z.hidden = t.value !== "*"; }
    if (/^vc-/.test(t.id)) { var v = voyageOuvert(); if (v) { garderVoiture(v); sauver(); } }
  });
  document.addEventListener("submit", function (e) {
    var f = e.target, t = f.getAttribute("data-form"), v;
    if (t === "voyage") { enregistrerInfos(f); sauver(); toast("Voyage enregistré."); A.rafraichir(); }
    else if (t === "voyage-budget") { enregistrerBudget(f); garderVoiture(voyageOuvert()); sauver(); toast("Budget enregistré."); A.rafraichir(); }
    else if (t === "reservation") { var r = enregistrerResa(f); if (r) { A.courant().p.id = r.id; toast("Réservation enregistrée."); A.rafraichir(); window.scrollTo(0, 0); } }
    else if (t === "releve") { v = trouver(D().voyages, f.dataset.id); if (!num(f.elements.prix.value)) { toast("Écris le prix en chiffres."); return; } releves(v).push({ id: id(), cat: f.elements.cat.value, site: f.elements.site.value.trim(), prix: f.elements.prix.value.trim(), compris: f.elements.compris.value.trim(), d: aujourdhui() }); sauver(); toast("Prix noté."); A.rafraichir(); }
    else if (t === "objet") { v = trouver(D().voyages, f.dataset.id); if (!f.elements.t.value.trim()) return; objets(v).push({ id: id(), t: f.elements.t.value.trim(), fait: false }); sauver(); A.rafraichir(); }
  });

  // ---------- Calendrier, rappels, « À suivre », recherche ----------
  A.EXT.jour.push(function (jour) {
    var l = [];
    D().voyages.forEach(function (v) { evenements(v).forEach(function (e) { if (e.d === jour) l.push({ heure: e.h, titre: e.t, lieu: e.r.adresse || "", cat: "Voyage", page: "reservation", params: { voyage: v.id, id: e.r.id } }); }); });
    return l;
  });
  A.EXT.rappels.push(function (ajouter) {
    function a(j, n, h) { var d = A.dateDe(j); d.setDate(d.getDate() - n); d.setHours(h, 0, 0, 0); return d.getTime(); }
    D().voyages.forEach(function (v) {
      (v.reservations || []).forEach(function (r) {
        if (type(r).trajet && A.dateDe(r.date)) ajouter(a(r.date, 1, 18), "Départ demain", titre(r) + (r.heure ? " à " + r.heure : ""), r.id);
        if (A.dateDe(r.annulation)) ajouter(a(r.annulation, 2, 9), "Annulation gratuite bientôt finie", titre(r) + " : jusqu'au " + dateCourte(r.annulation) + ".", r.id);
      });
    });
  });
  A.EXT.suite.push(function (l) {
    D().voyages.forEach(function (v) {
      var j = v.depart ? joursAvant(v.depart) : -1;
      if (j >= 0 && j <= 30) l.push({ titre: "Voyage : " + (v.destination || "sans nom"), quand: dateLongue(v.depart), j: j, page: "voyage", params: { id: v.id } });
      (v.reservations || []).forEach(function (r) { var n = r.annulation ? joursAvant(r.annulation) : -1; if (n >= 0 && n <= 7) l.push({ titre: "Annulation gratuite : " + titre(r), quand: "Jusqu'au " + dateCourte(r.annulation), j: n, page: "reservation", params: { voyage: v.id, id: r.id } }); });
    });
  });
  A.EXT.cherche.push(function (voir) {
    D().voyages.forEach(function (v) {
      voir("Voyage", v.destination || "Voyage sans nom", v.depart ? dateCourte(v.depart) : "", [v.origine, v.notes].join(" "), "aller", { page: "voyage", id: v.id });
      (v.reservations || []).forEach(function (r) { voir("Réservation", titre(r), v.destination || "", [type(r).nom, r.ref, r.adresse, r.site, r.notes, r.nom, r.compagnie].join(" "), "aller", { page: "reservation", voyage: v.id, id: r.id }); });
    });
  });
  A.NOMS.reservation = "Réservation";
  A.envoyerRappels();
  A.rafraichir();
})();
