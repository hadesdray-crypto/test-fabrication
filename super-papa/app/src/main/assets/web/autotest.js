/* Test automatique sur téléphone virtuel : toutes les pages, débordements, saisies, lecture de fichiers, traduction, voix. */
(function () {
  window.__autotest = true;
  var ok = true, log = function (m) { console.log("AUTOTEST " + m); }, echec = function (m) { ok = false; log("ECHEC " + m); };
  var I = App._interne, attente = [];
  function etape(f, ms) { attente.push([f, ms || 150]); }
  function suivant() { var e = attente.shift(); if (!e) return fin(); try { e[0](); } catch (x) { echec("exception " + x); } setTimeout(suivant, e[1]); }
  var fini = false; function fin() { if (fini) return; fini = true; I.aller("accueil"); console.log("AUTOTEST FIN " + (ok ? "OK" : "ECHEC")); }
  function deborde() {
    var W = innerWidth, pb = [];
    if (document.documentElement.scrollWidth > W + 1) pb.push("page large " + document.documentElement.scrollWidth + "/" + W);
    document.querySelectorAll("#ecran *, #barre *").forEach(function (e) {
      var q = e.getBoundingClientRect(); if (!q.width) return;
      var x = e.parentElement, cache = false; while (x && x !== document.body) { if (/(auto|scroll|hidden)/.test(getComputedStyle(x).overflowX)) { cache = true; break; } x = x.parentElement; }
      if (!cache && (q.right > W + 1 || q.left < -1)) pb.push(e.tagName + " " + (e.textContent || "").slice(0, 25));
    });
    return pb;
  }
  var j = new Date(); var js = j.getFullYear() + "-" + ("0" + (j.getMonth() + 1)).slice(-2) + "-" + ("0" + j.getDate()).slice(-2);
  // 0. Messages : deux boîtes s'écrivent avec les vrais relais
  etape(function () { var fait = false; LIEN.essai = function (t) { fait = true; var r = JSON.parse(t); log("lien " + t); if (r.erreur) echec("lien " + r.erreur); ["codeFaux", "codeBon", "texte", "photo", "sansDoublon", "vu", "maison", "maisonRetour", "ordre", "coupe"].forEach(function (k) { if (!r[k]) echec("lien : " + k); }); if (r.relies !== 2) echec("lien : relies " + r.relies); if (r.accuses !== 2) echec("lien : accusés " + r.accuses); }; LienNatif.essai(); attente.unshift([function () { if (!fait) echec("lien : pas de réponse"); }, 10]); }, 150000);
  etape(function () { LIEN.ouvrir(); }, 600);
  etape(function () { if (!document.getElementById("lien")) echec("messages : page absente"); if (!App.retour() || LIEN.ouvert()) echec("messages : retour"); GUIDE.ouvrir(); }, 600);
  etape(function () { if (!App.retour()) echec("guide : retour"); log("voix du guide : " + LienNatif.voixGuide().slice(0, 120)); I.aller("accueil"); ENVERS.feler(150, 200); }, 500);
  etape(function () { ENVERS.tout(); if (!document.getElementById("envers-texte") || !App.retour() || ENVERS.actif()) echec("envers"); }, 300);
  // 0b. Mode outils : cartouches, écran sombre, et rien d'autre que les outils par-dessus le verrouillage
  etape(function () { var r = MODE_OUTILS.reglages(); r.actif = true; r.facon = "toujours"; MODE_OUTILS.montrer(true); }, 2500);
  etape(function () { var e = JSON.parse(VeilleNatif.etat()); log("mode outils " + JSON.stringify(e)); if (!document.getElementById("mode-outils") || !e.auDessus || !e.allume) echec("mode outils : réglages du téléphone"); document.querySelector('[data-mo="ouvrir"]').click(); }, 900);
  etape(function () { if (!/^op_/.test(I.courant().page)) echec("mode outils : cartouche"); I.aller("accueil"); }, 2500);
  etape(function () { var e = JSON.parse(VeilleNatif.etat()); if (e.auDessus || e.allume) echec("mode outils : page privée au-dessus du verrouillage"); MODE_OUTILS.quitter(); MODE_OUTILS.reglages().facon = "leve"; I.sauver(); }, 400);
  etape(function () { var fini = false; App._test0 = App.webReponse; App.webReponse = function (r, c, t) { if (r !== "essai") return App._test0(r, c, t); fini = true; log("base publique : code " + c + ", " + (t || "").length + " signes"); }; Natif.lireWeb("https://data.geopf.fr/geocodage/search?q=Paris&limit=1", "essai"); }, 6000);
  // 1. Saisies réelles par les formulaires
  etape(function () { I.aller("taches"); var f = document.querySelector('[data-form="tache"]'); f.titre.value = "Tâche de test"; f.prio.checked = true; f.querySelector('[type=submit]').click(); });
  etape(function () { if (!I.D().taches.some(function (t) { return t.titre === "Tâche de test" && t.prio; })) echec("ajout tâche"); I.aller("rdvEdit", { date: js }); var f = document.querySelector('[data-form="rdv"]'); f.titre.value = "Rendez-vous de test"; f.heure.value = "23:59"; f.querySelector('[type=submit]').click(); });
  etape(function () { if (!I.D().rdv.some(function (r) { return r.titre === "Rendez-vous de test"; })) echec("ajout rendez-vous"); I.aller("manager"); document.querySelector('[data-act="ajouter-personne"]').click(); });
  etape(function () { document.getElementById("np-nom").value = "Collaborateur test"; document.querySelector('[data-act="personne-ok"]').click(); });
  etape(function () { if (!I.D().equipe.length) echec("ajout personne"); I.aller("projetEdit", {}); var f = document.querySelector('[data-form="projet"]'); f.titre.value = "Projet test"; f.cout.value = "1200"; f.essentiel.checked = true; f.querySelector('[type=submit]').click(); });
  etape(function () { if (!I.D().projets.some(function (p) { return p.titre === "Projet test" && p.essentiel; })) echec("ajout projet"); I.aller("processusModele", { id: (window.CONTENU_PROCESSUS[0] || {}).id }); document.querySelector('[data-act="processus-depuis"]').click(); });
  etape(function () { if (!I.D().processus.length) echec("processus depuis modèle"); document.querySelector('[data-act="voyage-nouveau"]') || I.aller("voyages"); document.querySelector('[data-act="voyage-nouveau"]').click(); });
  etape(function () { var f = document.querySelector('[data-form="voyage"]'); f.destination.value = "Rome"; f.depart.value = js; f.retour.value = js; f.querySelector('[type=submit]').click(); });
  etape(function () { document.querySelector('#v-onglets [data-v="budget"]').click(); });
  etape(function () { var f = document.querySelector('[data-form="voyage-budget"]'); f.b_transport.value = "300"; f.b_logement.value = "450"; f.querySelector('[type=submit]').click(); });
  etape(function () { var v = I.D().voyages.filter(function (x) { return x.destination === "Rome"; })[0]; if (!v || !v.budget || v.budget.logement !== "450") echec("budget du voyage"); I.aller("reservation", { voyage: v.id, type: "avion" }); });
  etape(function () { var f = document.querySelector('[data-form="reservation"]'); f.compagnieListe.value = "Transavia"; f.date.value = js; f.ref.value = "ESSAI1"; f.prix.value = "99,90"; f.querySelector('[type=submit]').click(); });
  etape(function () { var v = I.D().voyages.filter(function (x) { return x.destination === "Rome"; })[0], r = v && (v.reservations || [])[0]; if (!r || r.compagnie !== "Transavia" || r.ref !== "ESSAI1") echec("réservation d'avion"); });
  etape(function () { var v = I.D().voyages.filter(function (x) { return x.destination === "Rome"; })[0]; if (!v) echec("voyage"); I.aller("budget"); var f = document.querySelector('[data-form="budget"]'); f.libelle.value = "Essai"; f.montant.value = "12,50"; f.querySelector('[type=submit]').click(); });
  etape(function () { if (!I.D().budget.some(function (b) { return b.montant === 12.5; })) echec("budget virgule"); });
  // 1b. Ajout rapide, note, annulation d'une suppression, répétition, recherche
  etape(function () { I.aller("accueil"); document.querySelector('[data-act="ajout-vite"]').click(); });
  etape(function () { document.getElementById("aj-texte").value = "Course rapide de test"; document.querySelector('[data-act="aj-ok"]').click(); });
  etape(function () { if (JSON.stringify(I.D()).indexOf("Course rapide de test") < 0) echec("ajout rapide"); I.D().notes.push({ id: "note-test", texte: "Note de test", d: js }); I.sauver(); I.aller("notes"); var b = document.querySelector('[data-act*="suppr"]'); if (!b) { echec("note non supprimable"); return; } b.click(); });
  etape(function () { var c = document.querySelector("#fenetre:not([hidden]) .bouton.danger"); if (c) c.click(); });
  etape(function () { var b = document.querySelector("#annuler button"); if (!b) { echec("bouton Annuler absent"); return; } b.click(); });
  etape(function () { if (!I.D().notes.length) echec("annulation de suppression"); var t = { id: "rep-test", titre: "Répétition de test", date: js, rep: "semaine" }; I.D().taches.push(t); I.cocher(t, true); I.sauver(); if (I.D().taches.filter(function (x) { return x.titre === "Répétition de test"; }).length !== 2) echec("tâche répétée"); I.aller("rechercher"); var r = document.getElementById("rech"); r.value = "repetition"; r.dispatchEvent(new Event("input", { bubbles: true })); });
  etape(function () { var z = document.getElementById("rech-res"); if (!z || z.textContent.indexOf("Répétition de test") < 0) echec("recherche sans accents"); if (!Natif.faitsNotification || !Array.isArray(JSON.parse(Natif.faitsNotification()))) echec("lecture des tâches faites depuis une notification"); }, 400);
  // 2. Persistance après rechargement des données
  etape(function () { I.charger(); if (!I.D().taches.some(function (t) { return t.titre === "Tâche de test"; })) echec("données non gardées"); });
  // 3. Toutes les pages, sans débordement
  var params = { personne: function () { return { id: I.D().equipe[0].id }; }, guide: function () { return { id: window.CONTENU_MANAGER.guides[0].id }; }, processusModele: function () { return { id: window.CONTENU_PROCESSUS[0].id }; }, processusEdit: function () { return { id: I.D().processus[0].id }; }, psyCat: function () { return { cat: window.CONTENU_PSY.categories[0].id }; }, fiche: function () { var c = window.CONTENU_PSY.categories[0]; return { cat: c.id, fiche: c.fiches[0].id }; }, voyage: function () { return { id: I.D().voyages[0].id }; } };
  Object.keys(I.PAGES).forEach(function (p) {
    etape(function () { I.aller(p, params[p] ? params[p]() : {}); }, 120);
    etape(function () { var pb = deborde(); if (pb.length) echec("débordement " + p + " : " + pb.slice(0, 3).join(" | ")); if (/undefined|NaN/.test(document.getElementById("ecran").innerText)) echec("texte suspect " + p); }, 30);
  });
  // 3b. Saisie non enregistrée : l'appli prévient avant de quitter la page
  etape(function () { I.aller("projetEdit", {}); var f = document.querySelector('[data-form="projet"]'); f.titre.value = "Brouillon"; f.titre.dispatchEvent(new Event("input", { bubbles: true })); App.retour(); });
  etape(function () { if (!document.querySelector('[data-act="quitter-sans-enregistrer"]')) echec("pas d'avertissement avant de perdre une saisie"); else document.querySelector('[data-act="quitter-sans-enregistrer"]').click(); });
  etape(function () { if (I.courant().page === "projetEdit") echec("quitter sans enregistrer ne quitte pas"); });
  // 3c. Modifier une tâche
  etape(function () { I.aller("taches"); var b = document.querySelector('[data-act="editer-tache"]'); if (!b) { echec("tâche non modifiable"); return; } b.click(); });
  etape(function () { var t = document.getElementById("te-titre"); if (!t) { echec("fenêtre de modification absente"); return; } t.value = "Tâche modifiée"; document.querySelector('[data-act="tache-ok"]').click(); });
  etape(function () { if (!I.D().taches.some(function (t) { return t.titre === "Tâche modifiée"; })) echec("modification de tâche"); });
  // 3d. Icônes bijoux toutes chargées
  etape(function () { var mauvaises = Array.prototype.filter.call(document.querySelectorAll("img.ico"), function (i) { return i.complete && i.naturalWidth === 0; }); if (mauvaises.length) echec("icônes non chargées : " + mauvaises.map(function (i) { return i.getAttribute("src"); }).join(", ")); if (document.querySelector("#ecran svg, #barre svg")) echec("icône non bijou trouvée"); }, 300);
  // 3e. Autorisations lisibles et copie automatique
  etape(function () { if (Natif.etatAcces) log("accès " + Natif.etatAcces()); I.sauver(); var b = Natif.derniereSauvegarde ? Natif.derniereSauvegarde() : ""; if (!b || b.indexOf("Tâche modifiée") < 0) log("copie automatique faite au plus toutes les 2 minutes"); else log("copie automatique OK"); });
  // 4. Flèche retour
  etape(function () { I.aller("manager"); I.aller("psy"); I.aller("psyCat", { cat: window.CONTENU_PSY.categories[0].id }); App.retour(); if (I.courant().page !== "psy") echec("retour"); });
  // 5. Fenêtre de mise à jour : bouton visible
  etape(function () { App.resultatMaj(JSON.stringify({ nouvelle: true, nom: "9.9.9", changes: Array(40).fill("Amélioration de test assez longue pour remplir la fenêtre") })); }, 300);
  etape(function () { var b = document.querySelector('[data-act="maj-installer"]').getBoundingClientRect(); if (b.bottom > innerHeight || b.top < 0) echec("bouton de mise à jour hors écran"); App.retour(); });
  // 5b. Jamais de bouton sous les barres d'Android
  etape(function () { if (!Natif.bords) return; var b = JSON.parse(Natif.bords()); log("bords " + JSON.stringify(b)); if (b.pageBas > b.libreBas + 1 || b.pageHaut < b.libreHaut - 1) echec("page sous les barres d'Android " + JSON.stringify(b)); var nav = document.getElementById("barre").getBoundingClientRect(); if (nav.bottom > innerHeight + 1) echec("barre du bas coupée"); });
  // 5c. Livraison de repas : restaurant habituel et prix dans le budget
  etape(function () { I.aller("repas"); document.querySelector('[data-act="resto-ajout"]').click(); }, 200);
  etape(function () { document.getElementById("rs-nom").value = "Pizzeria test"; document.getElementById("rs-plat").value = "Margherita"; document.getElementById("rs-prix").value = "14,90"; document.querySelector('[data-act="resto-ok"]').click(); });
  etape(function () { var r = I.D().restos.filter(function (x) { return x.nom === "Pizzeria test"; })[0]; if (!r || r.prix !== 14.9) echec("restaurant habituel"); if (!document.querySelector('[data-act="resto-commander"]')) echec("bouton Commander absent"); var f = document.querySelector('[data-form="repas"]'); f.lundi.value = "Pizza"; f.livre_lundi.checked = true; f.querySelector('[type=submit]').click(); });
  etape(function () { if (!I.D().repasLivre.lundi || I.D().repas.lundi !== "Pizza") echec("menu livré"); });
  // 5d. Vraie mise à jour faite dans l'appli (téléchargement, vérification, remplacement), puis retour à l'état normal
  etape(function () {
    if (!window.__sha || !Natif.testMajContenu) { log("mise à jour dans l'appli : test non lancé (pas de version publiée)"); return; }
    var finM = false;
    App._test = App._test || {};
    App._test.majContenu = function (s) {
      finM = true; var r = JSON.parse(s);
      if (r.erreur || !r.utilise || r.fichiers < 5) { echec("mise à jour dans l'appli : " + s); return; }
      if (Natif.sourcePage() !== "telechargee") echec("pages non servies depuis la mise à jour");
      var x = new XMLHttpRequest(); x.open("GET", "/assets/web/app.js?t=" + Date.now(), false); x.send();
      if (x.status !== 200 || x.responseText.indexOf("Super Papa") < 0) echec("fichier mis à jour illisible"); else log("mise à jour dans l'appli OK (" + r.fichiers + " fichiers vérifiés)");
      Natif.effacerTestMaj();
    };
    Natif.testMajContenu(window.__sha);
    attente.unshift([function () { if (!finM) echec("mise à jour dans l'appli trop longue"); }, 10]);
  }, 40000);
  // 5e. Domotique : vrais appels du téléphone vers des objets simulés (ordinateur hôte 10.0.2.2)
  etape(function () {
    if (!window.__domoSimu || !Natif.domo) { log("domotique : simulateur absent, test non lancé"); return; }
    var d = App._domo, D = d.D(), fin = false, res = {};
    function add(nom, type, conf) { var a = { id: "t" + Math.random(), nom: nom, piece: "Test", type: type, conf: conf }; D.appareils.push(a); return a; }
    var s2 = add("Shelly plus", "shelly", { hote: "10.0.2.2:8082", gen: 2, canal: 0 }), wi = add("WiZ", "wiz", { hote: "10.0.2.2:38899" }), ye = add("Yeelight", "yeelight", { hote: "10.0.2.2:55443" }), tv = add("Télé", "samsung", { hote: "10.0.2.2" });
    d.associerHue("10.0.2.2:8081", "Salon").then(function () { return d.associerHue("10.0.2.2:8081", "Salon"); }).then(function (n) { res.hue = n; return d.executer(s2, "allumer"); })
      .then(function (r) { res.shelly = r; return d.executer(wi, "allumer"); }).then(function (r) { res.wiz = r; return d.lireEtat(wi); }).then(function (e) { res.wizEtat = e && e.allume; return d.executer(ye, "allumer"); })
      .then(function (r) { res.yee = r; return d.relierSamsung(tv); }).then(function (r) { res.tele = r && tv.conf.jeton === "98765432"; D.comptes.ha = { url: "http://10.0.2.2:8085", jeton: "jetonTest" }; return d.importerHa(); })
      .then(function (n) { res.ha = n; var l = D.appareils.filter(function (a) { return a.type === "ha" && a.conf.entite === "light.salon"; })[0]; return l ? d.executer(l, "allumer") : false; })
      .then(function (r) { res.haOn = r; fin = true; var ok = res.hue === 2 && res.shelly && res.wiz && res.wizEtat && res.yee && res.tele && res.ha >= 4 && res.haOn; if (ok) log("domotique OK " + JSON.stringify(res)); else echec("domotique " + JSON.stringify(res)); })
      .catch(function (e) { fin = true; echec("domotique exception " + e); });
    attente.unshift([function () { if (!fin) echec("domotique trop longue " + JSON.stringify(res)); }, 10]);
  }, 60000);
  etape(function () { if (!window.__domoSimu) return; ["domotique", "domoRecherche", "domoAjouter", "domoScenes", "domoProgs", "domoTuya", "domoHa", "domoSystemes"].forEach(function (p) { I.aller(p, {}); var pb = deborde(); if (pb.length) echec("débordement " + p + " : " + pb.slice(0, 2).join(" | ")); }); I.aller("domotique", {}); }, 2000);
  etape(function () { if (!Natif.domoDecouvrir) return; var fin = false; App._domo.decouvrir().then(function (l) { fin = true; log("recherche Wi-Fi : " + l.length + " réponse(s)"); }); attente.unshift([function () { if (!fin) echec("recherche Wi-Fi bloquée"); }, 10]); }, 12000);
  // 6. Lecture d'un fichier Word
  etape(function () {
    var bin = atob("UEsDBBQAAAAIAIBUiV3muHRrXgAAAGIAAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbBXMyw2DMAwA0FVQ7sSBQw8VnyVYIIpcQMR2FFsobI/6BnjT2ih3N1Y9hWc3+ODWZdqegto1yqyzO8zKF0DTgRTVS0FulH9SKZp6qTuUmK64I4whfCAJG7L19j8cLC9QSwMEFAAAAAgAgFSJXdJ7+qdyAAAAsAAAABEAAAB3b3JkL2RvY3VtZW50LnhtbG2OUQoCMQxErxJ6gK3+Lt3urwfwBNqghaRZ0mq7t5cIIog/b2CYYSasgwmeqDVLWdxxOrg1hj4nuT4YS4PBVOrcFzec+RdJu+lmUEOLJyQS6KKUgjfDqG9uv9nzHYERWy43yBWasKhKn/4U/WfNf+/EF1BLAQIUAxQAAAAIAIBUiV3muHRrXgAAAGIAAAATAAAAAAAAAAAAAACAAQAAAABbQ29udGVudF9UeXBlc10ueG1sUEsBAhQDFAAAAAgAgFSJXdJ7+qdyAAAAsAAAABEAAAAAAAAAAAAAAIABjwAAAHdvcmQvZG9jdW1lbnQueG1sUEsFBgAAAAACAAIAgAAAADABAAAAAA=="), o = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) o[k] = bin.charCodeAt(k);
    I.texteDepuisZip(o, "essai.docx").then(function (t) { if (t.indexOf("Hello world") < 0) echec("lecture Word : " + t); else log("lecture Word OK"); }).catch(function (e) { echec("lecture Word " + e); });
  }, 1500);
  // 7. Fonctions du téléphone : voix, rappels, agenda
  etape(function () { var v = JSON.parse(Natif.voix() || "[]"); log("voix trouvées : " + v.length); Natif.rappels(JSON.stringify([{ quand: Date.now() + 86400000, titre: "Test", texte: "Rappel de test" }])); var a = Natif.agendaTelephone(Date.now(), Date.now() + 86400000); log("agenda du téléphone : " + (a === "null" ? "accès refusé" : JSON.parse(a).length + " événement(s)")); }, 500);
  // 8. Lecture d'une photo (texte dessiné) puis traduction
  etape(function () {
    var c = document.createElement("canvas"); c.width = 900; c.height = 260; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 900, 260); g.fillStyle = "#000"; g.font = "bold 64px sans-serif"; g.fillText("Good morning team", 40, 150);
    var finLu = false;
    App._test = { lu: function (r) { finLu = true; if (r.erreur || !/morning/i.test(r.texte || "")) echec("lecture photo : " + JSON.stringify(r)); else log("lecture photo OK : " + r.texte.replace(/\n/g, " ")); } };
    Natif.lireImage(c.toDataURL("image/jpeg", 0.92));
    attente.unshift([function () { if (!finLu) echec("lecture photo trop longue"); }, 10]);
  }, 30000);
  etape(function () {
    var finT = false;
    App._test.trad = function (r) { finT = true; if (r.erreur) { if (window.__exigerTraduction) echec("traduction : " + r.erreur); else log("traduction indisponible ici : " + r.erreur); } else if (!/bonjour|matin/i.test(r.texte)) echec("traduction inattendue : " + r.texte); else log("traduction OK : " + r.texte); };
    Natif.traduire("Good morning team, the meeting is tomorrow.", "en", "fr");
    attente.unshift([function () { if (!finT) { if (window.__exigerTraduction) echec("traduction trop longue"); else log("traduction non terminée (sans connexion ?)"); } }, 10]);
  }, 150000);
  var cs = getComputedStyle(document.getElementById("ecran")); log("moteur : " + (navigator.userAgent.match(/Chrome\/[\d.]+/) || ["?"])[0] + " · marges écran " + cs.paddingLeft + " / " + cs.paddingRight + " · sans-gap=" + document.documentElement.classList.contains("sans-gap"));
  if (parseFloat(cs.paddingLeft) < 10) echec("marges latérales absentes");
  log("DEBUT");
  setTimeout(suivant, 500);
})();
