/* Ce qui est propre à Super Papa : l'écusson qui explique l'appli, et la section « Message à la Super Maman ». */
(function () {
  "use strict";
  var I = window.App && App._interne; if (!I) return;
  var ECUSSON = '<path d="M22 40 Q2 62 8 98 Q18 88 26 90 L30 52 Z M78 40 Q98 62 92 98 Q82 88 74 90 L70 52 Z" fill="#8f3b34"/>' +
    '<path d="M50 14 L86 24 Q88 74 50 104 Q12 74 14 24 Z" fill="#C9A45C"/><path d="M50 21 L80 29 Q81 70 50 96 Q19 70 20 29 Z" fill="#26313c"/>' +
    '<path d="M33 16 L31 2 L41 9 L50 0 L59 9 L69 2 L67 16 Q50 10 33 16 Z" fill="#E0BE78" stroke="#15181C" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<g class="yeux"><ellipse cx="38" cy="45" rx="9" ry="10" fill="#fff"/><ellipse cx="62" cy="45" rx="9" ry="10" fill="#fff"/><circle cx="39.5" cy="46" r="4.6" fill="#15181C"/><circle cx="60.5" cy="46" r="4.6" fill="#15181C"/><circle cx="41" cy="44" r="1.6" fill="#fff"/><circle cx="62" cy="44" r="1.6" fill="#fff"/></g>' +
    '<path d="M29 33 Q38 28 45 33 M55 33 Q62 28 71 33" fill="none" stroke="#E0BE78" stroke-width="3" stroke-linecap="round"/>' +
    '<path class="bouche" d="M38 63 Q50 75 62 63 Q50 69 38 63 Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' +
    '<text x="50" y="86" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="13" fill="#E0BE78">SP</text>';
  var P = {
    accueil: ["Aujourd'hui", "Ta journée en un coup d'œil : tes 3 priorités, tes rendez-vous et ce qu'il faut suivre. Coche une priorité quand elle est faite. En bas, les onglets ouvrent les grandes parties : Manager, Projets, Foyer, Outils et Domotique."],
    taches: ["Mes tâches", "Écris ou dicte une tâche, avec une date et une heure si tu veux un rappel. L'étoile en fait une priorité du jour : trois au maximum, pour garder l'essentiel. Touche une tâche pour la modifier."],
    manager: ["Manager", "Tout pour ton équipe : une fiche par personne, des guides pour les situations délicates, tes comptes rendus de réunion et tes processus. Ajoute les personnes avec un prénom ou un simple repère."],
    personne: ["Fiche collaborateur", "Note son moral, la date du prochain entretien, ce que tu lui as promis et ce que tu observes. Les promesses non tenues te sont rappelées. « Préparer l'entretien » ouvre un guide tout prêt."],
    guide: ["Guide manager", "Un guide pas à pas pour une situation précise, avec des questions à poser. Écris tes notes en bas : elles restent dans la fiche de la personne."],
    cr: ["Comptes rendus", "Garde ce qui s'est dit en réunion : présents, décisions, et surtout qui fait quoi et pour quand. Les actions en retard reviennent toutes seules sur l'accueil."],
    crEdit: ["Un compte rendu", "Remplis au fil de la réunion. Ajoute chaque action avec un nom et une date. Ensuite, le bouton de partage l'envoie à ton équipe."],
    processus: ["Processus", "Des listes d'étapes à suivre pour ne rien oublier : expédition, fabrication, conformité. Pars d'un modèle ou crée le tien."],
    processusModele: ["Modèle de processus", "Lis les étapes et les points de contrôle. « Utiliser ce modèle » en fait une copie que tu peux modifier et cocher."],
    processusEdit: ["Mon processus", "Coche chaque étape au fur et à mesure. Tu peux ajouter ou retirer des étapes, puis tout remettre à zéro pour la fois suivante."],
    psy: ["Psychologie", "Des fiches courtes pour comprendre comment on fonctionne : les pièges du cerveau, la motivation, l'adhésion. Ce sont des repères, pas des diagnostics."],
    psyCat: ["Une famille de fiches", "Touche une fiche pour l'ouvrir. Chacune se lit en deux minutes et se termine par une chose à essayer."],
    fiche: ["Une fiche", "Lis-la, ou touche le haut-parleur pour l'écouter. L'étoile la garde dans tes préférées."],
    projets: ["Mes projets", "Ta liste de vie : ce que tu as déjà fait, ce que tu veux faire, et ce qui compte vraiment. Marque comme essentiels ceux que tu ne veux surtout pas manquer."],
    projetEdit: ["Un projet", "Note la durée, le coût, l'âge limite, un lien. Ajoute surtout la prochaine petite étape, avec une date : c'est elle qui fait avancer le projet."],
    idees: ["Idées de projets", "Des idées pour ta liste. Touche-en une pour l'ajouter à tes projets, puis change ce que tu veux."],
    foyer: ["Foyer", "Tout pour la maison et la famille : messages à la Super Maman, courses, repas, budget, activités avec les enfants, papiers et dates importantes."],
    courses: ["Courses", "Ajoute ou dicte plusieurs articles d'un coup : « du lait, du pain et des œufs ». Coche au magasin. Les boutons ouvrent aussi les sites de retrait."],
    repas: ["Repas", "Le menu de la semaine, et tes livraisons. Enregistre tes restaurants et ton plat habituel pour commander en deux touches."],
    budget: ["Budget", "Note ce qui entre et ce qui sort chaque mois. En bas, tu peux recopier les lignes dans le mois suivant."],
    activites: ["Activités", "Choisis l'âge et le lieu : je te montre ce qui convient. Touche une activité pour la mettre dans tes tâches."],
    papiers: ["Papiers", "Note la date de fin de tes papiers et contrats. Je te préviens 30 jours puis 7 jours avant."],
    dates: ["Dates importantes", "Anniversaires et moments à ne pas manquer. Je te préviens 3 jours avant, pour avoir le temps de préparer quelque chose."],
    outils: ["Outils", "Tous tes outils au même endroit. Touche celui qu'il te faut."],
    calendrier: ["Calendrier", "Touche un jour pour voir ce qu'il contient. L'agenda de ton téléphone apparaît aussi, si tu l'as autorisé."],
    rdvEdit: ["Un rendez-vous", "Quoi, quand, où, et combien de temps avant tu veux être prévenu. La case du bas l'ajoute aussi à l'agenda du téléphone."],
    traducteur: ["Traducteur", "Choisis un fichier, prends une photo ou écris un texte. Je trouve la langue et je traduis sur le téléphone. La première fois, il faut Internet pour charger la langue."],
    traduction: ["Une traduction", "Relis, écoute, copie ou partage le texte traduit."],
    voyages: ["Voyages", "Un dossier par voyage : réservations, prix comparés, budget et bagages. Touche « Préparer un voyage » pour commencer."],
    voyage: ["Mon voyage", "Écris la destination et les dates. Les onglets du haut rangent le reste : réservations, sites à comparer, budget, bagages. Je te rappelle les départs et les dates limites d'annulation."],
    reglages: ["Réglages", "Ici, tu changes la voix, les couleurs, la taille du texte, mes visites et les mises à jour. C'est aussi là que tu enregistres une copie de tes données."],
    voix: ["Choix de la voix", "Fais tourner la molette : chaque voix se fait entendre. Règle la hauteur et la vitesse, puis valide."],
    notes: ["Mes notes", "Tout ce que tu veux garder : une idée, un code, une phrase. Écris ou dicte, puis retrouve-la avec la recherche."],
    noteEdit: ["Une note", "Écris, puis enregistre. Si tu l'effaces par erreur, tu as 5 secondes pour annuler."],
    rechercher: ["Rechercher", "Tape un mot : je cherche partout, dans tes tâches, tes notes, ton équipe, tes projets, tes voyages et les fiches. Touche un résultat pour l'ouvrir."],
    bilan: ["Point du dimanche", "Regarde ce qui a avancé cette semaine et ce qui attend encore. Puis choisis les 3 choses qui comptent pour la semaine qui vient."],
    reservation: ["Une réservation", "Note tout ce qu'il faut avoir sous la main : compagnie, numéro, référence, horaires, adresse. Tu peux joindre le billet ou une photo."],
    domoAjouter: ["Ajouter un objet", "Je cherche les objets sur ton Wi-Fi. S'il n'apparaît pas, choisis sa marque dans la liste."],
    domoForm: ["Régler un objet", "Donne-lui un nom et une pièce. Les autres cases sont expliquées une par une."],
    domoRecherche: ["Recherche en cours", "Garde le téléphone sur le même Wi-Fi que tes objets. La recherche dure quelques secondes."],
    domoAppareil: ["Un objet", "Allume, éteins ou règle cet objet. Tu peux aussi changer son nom, sa pièce, ou le retirer."],
    domoTele: ["Télécommande", "Ton téléphone remplace la télécommande. La télé doit être sur le même Wi-Fi."],
    domoScenes: ["Scènes", "Une scène commande plusieurs objets d'un coup : par exemple, tout éteindre le soir."],
    domoScene: ["Une scène", "Choisis les objets et ce que chacun doit faire, puis enregistre."],
    domoProgs: ["Programmations", "Choisis une heure et des jours : l'objet s'allume ou s'éteint tout seul, même si l'application est fermée."],
    domoComptes: ["Comptes reliés", "Relie Smart Life ou Home Assistant une seule fois : tous leurs objets arrivent ici."],
    domoTuya: ["Smart Life", "Suis les étapes dans l'ordre. C'est à faire une seule fois."],
    domoHa: ["Home Assistant", "Écris l'adresse de ton installation et sa clé d'accès."],
    domoSystemes: ["Autres systèmes", "Ouvre en une touche l'application de chaque marque, ou l'assistant vocal du téléphone."],
    domotique: ["Domotique", "Tous tes objets connectés au même endroit. Commence par « Ajouter » : je cherche ceux qui sont sur ton Wi-Fi."]
  };
  var VISITE = [
    ["Bienvenue", "Je suis l'écusson de Super Papa. Je te montre toute l'application, de A à Z. Tu peux m'arrêter quand tu veux, et me rappeler en me touchant."],
    ["1. Ta journée", "L'onglet « Aujourd'hui » montre tes 3 priorités, tes rendez-vous et ce qui attend une réponse. C'est la page à regarder chaque matin.", "accueil"],
    ["2. Ton équipe", "L'onglet « Manager » garde une fiche par collaborateur, tes promesses, tes réunions et des guides pour les moments difficiles.", "manager"],
    ["3. Tes projets", "L'onglet « Projets » est ta liste de vie. Mets une prochaine étape à chaque projet important : une petite action, avec une date.", "projets"],
    ["4. Ton foyer", "L'onglet « Foyer » regroupe les courses, les repas, le budget, les activités avec les enfants et les papiers.", "foyer"],
    ["5. Tes messages à la Super Maman", "Dans « Foyer », tu peux lui envoyer un mot doux, une photo ou une vidéo, qui s'affiche sur son écran. Il faut relier vos deux téléphones une seule fois avec un code.", "foyer"],
    ["6. Tes outils", "L'onglet « Outils » contient le calendrier, le traducteur, les voyages et tout ce qui te dépanne.", "outils"],
    ["7. Ta maison connectée", "L'onglet « Domotique » allume, éteint et programme tes objets connectés.", "domotique"],
    ["8. À ta façon", "Dans les Réglages, choisis la voix, les couleurs et la taille du texte. Tu peux aussi régler quand je viens, pourquoi, comment, et ma voix.", "reglages"],
    ["9. En cas de souci", "Le point d'interrogation, en haut de chaque page, signale une erreur. La flèche retour du téléphone revient toujours en arrière. C'est tout, à toi de jouer."]
  ];
  var couleurs = { fond: "var(--fond)", carte: "var(--carte)", texte: "var(--texte)", doux: "var(--doux)", bord: "var(--bord2)", accent: "var(--accent)", surAccent: "var(--sur-accent)" };
  function avec(o) { for (var k in couleurs) o[k] = couleurs[k]; return o; }
  window.GUIDE_CFG = avec({ nom: "L'écusson", lenom: "l'écusson", dessin: function () { return ECUSSON; }, pages: P, visite: VISITE, bas: 78, plan: 30, tutoie: true,
    page: function () { return I.courant().page; }, aller: function (p) { I.aller(p); },
    lirePage: function () { return I.texteALire ? I.texteALire() : document.getElementById("ecran").innerText; },
    lire: function () { return I.D().guide; }, ecrire: function (g) { I.D().guide = g; I.sauver(); },
    bonjour: "Bonjour, je suis l'écusson de Super Papa. Je t'explique toute l'application." });
  window.LIEN_CFG = avec({ autre: "Super Maman", moi: "Super Papa", titre: "Message à la Super Maman",
    phrases: ["C'est juste parce que je pense à toi, donc je voulais te dire…", "C'est juste pour te montrer et te rappeler à quel point je suis heureux d'être à tes côtés.", "Un petit mot, comme ça, sans raison."],
    mots: ["Je t'aime.", "Merci pour tout ce que tu fais.", "Tu me manques déjà.", "J'ai hâte de rentrer.", "Tu es la meilleure maman du monde.", "Ce soir, c'est moi qui m'occupe de tout."],
    partager: window.Natif && Natif.partagerTexte ? function (t, x) { Natif.partagerTexte(t, x); } : null,
    apres: function () { var p = I.courant().page; if (p === "accueil" || p === "foyer") I.rafraichir(); } });

  // ---------- Entrées dans les pages ----------
  function carte() { var n = window.LIEN ? LIEN.nouveaux() : 0; return '<button class="carte accent" style="text-align:left;color:inherit;font:inherit" data-lien><span class="surtitre">' + (n ? n + (n > 1 ? " nouveaux messages" : " nouveau message") : "Rien que vous deux") + '</span><h3>Message à la Super Maman</h3><p class="doux">' + (n ? "Touche pour lire." : "Un mot doux, une photo ou une vidéo, qui apparaît sur son écran.") + '</p></button>'; }
  function enveloppe(page, f) { var o = I.PAGES[page]; if (o) I.PAGES[page] = function (p) { return f(o(p)); }; }
  enveloppe("foyer", function (h) { var i = h.indexOf('<div class="grille'); return i < 0 ? h + carte() : h.slice(0, i) + carte() + h.slice(i); });
  enveloppe("accueil", function (h) { var i = h.lastIndexOf('<div class="carte tirets"><p class="doux"><b'); return i < 0 ? h + carte() : h.slice(0, i) + carte() + h.slice(i); });
  enveloppe("reglages", function (h) { var i = h.indexOf('<div class="carte"><h3>Personnalisation'); var c = '<div class="carte"><h3>L\'écusson qui explique</h3><p class="doux">Quand il vient, pourquoi, comment il arrive, sa taille, et sa voix : vitesse, hauteur, volume.</p><button class="bouton second" data-guide="reglages">Régler l\'écusson</button><button class="bouton discret" data-guide="ouvrir">Lui demander de l\'aide</button></div>'; return i < 0 ? h + c : h.slice(0, i) + c + h.slice(i); });
  // ---------- Styles ----------
  var STYLES = [["signature", "Signature", "#0B1118", "#1A2735", "#D9B97E", "#F2F0EA"], ["carbone", "Carbone", "#0D0D0F", "#202226", "#F06A4D", "#F4F4F2"], ["club", "Club anglais", "#0C1814", "#1A3029", "#CFAE6B", "#F3EFE4"], ["cuir", "Cuir", "#18110D", "#302218", "#DE9A5B", "#F6ECDF"], ["pierre", "Pierre claire", "#EEF0F2", "#FFFFFF", "#16456E", "#111A24"], ["laiton", "Anthracite", "#15181C", "#1F242A", "#C9A45C", "#ECE7DF"], ["acier", "Bleu acier", "#121821", "#1B2430", "#7FB2E0", "#ECE7DF"], ["clair", "Clair", "#F3F1EC", "#FFFFFF", "#8A6A2A", "#1D2024"]];
  var HAUT = { signature: 1, carbone: 1, club: 1, cuir: 1, pierre: 1 };
  function habiller() {
    var t = document.documentElement.getAttribute("data-theme"), s = STYLES.filter(function (x) { return x[0] === t; })[0] || STYLES[0];
    document.body.classList.toggle("haut", !!HAUT[t]);
    if (window.Natif && Natif.couleurs) try { Natif.couleurs(HAUT[t] && t !== "pierre" ? { signature: "#0D151E", carbone: "#111214", club: "#0D1C17", cuir: "#1C140F" }[t] : s[2], t === "clair" || t === "pierre"); } catch (e) { }
  }
  new MutationObserver(habiller).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  /* le style Signature s'installe une seule fois ; ensuite, c'est le choix fait dans Réglages qui compte */
  if (!I.D().reglages.styleVu) { I.D().reglages.styleVu = 1; I.D().reglages.theme = "signature"; I.sauver(); }
  document.documentElement.setAttribute("data-theme", I.D().reglages.theme || "signature"); habiller();
  enveloppe("reglages", function (h) {
    var t = I.D().reglages.theme, c = '<div class="carte"><h3>Style de l\'application</h3><div class="choix-style">' + STYLES.map(function (s) { return '<button data-act="theme" data-v="' + s[0] + '" aria-pressed="' + (t === s[0]) + '" style="background:' + s[2] + ';color:' + s[5] + '"><span>' + s[1] + '</span><i><span style="background:' + s[3] + '"></span><span style="background:' + s[4] + '"></span><span style="background:' + s[5] + '"></span></i></button>'; }).join("") + '</div>';
    return h.replace(/<div class="carte"><h3>Personnalisation<\/h3><div class="segments">[\s\S]*?<\/div>/, c);
  });
  var retour = App.retour;
  App.retour = function () { if (window.AMELIO && AMELIO.ouvert()) return retour(); if (GUIDE.fermer() || LIEN.fermer()) return true; return retour(); };
  var prevu; function passe() { clearTimeout(prevu); prevu = setTimeout(function () { GUIDE.page(); }, 60); }
  new MutationObserver(passe).observe(document.getElementById("ecran"), { childList: true });
  if (I.courant().page === "accueil") I.rafraichir();
  passe();
})();
