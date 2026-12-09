/* Super Papa — section Domotique : piloter les objets connectés de la maison depuis l'appli.
   Chaque type d'appareil a son module. Le téléphone fait les appels (réseau de la maison ou Internet) via Natif.domo. */
(function () {
  "use strict";
  var A = App._interne, N = window.Natif || null;
  var esc = A.esc, I = A.I, ico = A.ico, PAGES = A.PAGES, APRES = A.APRES;
  function D() { var d = A.D(); if (!d.domo) d.domo = { appareils: [], scenes: [], progs: [], comptes: {} }; ["appareils", "scenes", "progs"].forEach(function (k) { if (!d.domo[k]) d.domo[k] = []; }); if (!d.domo.comptes) d.domo.comptes = {}; return d.domo; }
  function $(s, r) { return (r || document).querySelector(s); }
  function trouver(l, i) { for (var k = 0; k < l.length; k++) if (l[k].id === i) return l[k]; return null; }
  function sauver() { A.sauver(); programmerTout(); }
  function hoteHttp(h) { h = String(h || "").trim().replace(/\/+$/, ""); return /^https?:\/\//.test(h) ? h : "http://" + h; }
  function sansPort(h) { return String(h || "").replace(/^https?:\/\//, "").split("/")[0].split(":")[0]; }
  function portDe(h, d) { var m = String(h || "").replace(/^https?:\/\//, "").split("/")[0].split(":"); return m[1] ? +m[1] : d; }
  function tuile(page, ic, titre, sous) { return '<button class="tuile" data-act="aller" data-page="' + page + '">' + ico(ic) + '<b>' + esc(titre) + '</b><span>' + esc(sous) + '</span></button>'; }
  function json(t) { try { return JSON.parse(t); } catch (e) { return null; } }

  // ---------- Appels au téléphone ----------
  var attentes = {}, compteur = 0;
  function appel(req) {
    return new Promise(function (ok) {
      if (!N || !N.domo) { ok({ ok: false, erreur: "La domotique fonctionne dans l'appli Android installée sur le téléphone." }); return; }
      var r = "d" + (++compteur); attentes[r] = ok;
      try { N.domo(JSON.stringify(req), r); } catch (e) { delete attentes[r]; ok({ ok: false, erreur: String(e) }); }
    });
  }
  function decouvrir() {
    return new Promise(function (ok) {
      if (!N || !N.domoDecouvrir) { ok([]); return; }
      var r = "x" + (++compteur); attentes[r] = function (v) { ok(Array.isArray(v) ? v : (v && v.liste) || []); };
      N.domoDecouvrir(r);
    });
  }
  App.domoReponse = function (r, s) { var f = attentes[r]; delete attentes[r]; if (f) f(typeof s === "string" ? (json(s) || { ok: false, erreur: "réponse illisible" }) : s); };

  // ---------- Modules (un par type d'appareil) ----------
  // commandes : liste des boutons ; requete(appareil, commande, valeur) → requête(s) pour le téléphone ; etat(appareil) → lecture
  var ETATS_HA = { on: "Allumé", off: "Éteint", open: "Ouvert", closed: "Fermé", opening: "Ouverture…", closing: "Fermeture…", heat: "Chauffe", cool: "Refroidit", auto: "Automatique", idle: "En attente", playing: "Lecture", paused: "En pause", standby: "En veille", locked: "Verrouillé", unlocked: "Déverrouillé", home: "À la maison", not_home: "Absent", unavailable: "Indisponible", unknown: "Inconnu", cleaning: "Nettoie", docked: "À sa base", detected: "Détecté", clear: "Rien" };
  var B64NOM = "U3VwZXIgUGFwYQ=="; // « Super Papa »
  function samsungUrl(a) { return "wss://" + sansPort(a.conf.hote) + ":8002/api/v2/channels/samsung.remote.control?name=" + B64NOM + (a.conf.jeton ? "&token=" + a.conf.jeton : ""); }
  function samsungTouche(a, k) { return { type: "ws", url: samsungUrl(a), ignorerCertificat: true, attente: 1500, messages: [JSON.stringify({ method: "ms.remote.control", params: { Cmd: "Click", DataOfCmd: k, Option: "false", TypeOfRemote: "SendRemoteKey" } })] }; }
  function haReq(a, methode, chemin, corps) { var c = D().comptes.ha || {}; return { type: "http", methode: methode, url: hoteHttp(c.url) + chemin, entetes: { Authorization: "Bearer " + (c.jeton || ""), "Content-Type": "application/json" }, corps: corps ? JSON.stringify(corps) : "", ignorerCertificat: true }; }
  function tuyaReq(methode, chemin, corps) { var c = D().comptes.tuya || {}; return { type: "tuya", region: c.region || "eu", clientId: c.clientId || "", secret: c.secret || "", methode: methode, chemin: chemin, corps: corps ? JSON.stringify(corps) : "" }; }

  var M = {
    hue: { nom: "Ampoule Philips Hue", commandes: ["allumer", "eteindre", "luminosite"],
      requete: function (a, c, v) { var e = c === "luminosite" ? { on: true, bri: Math.max(1, Math.round(v * 2.54)) } : { on: c === "allumer" }; return { type: "http", methode: "PUT", url: hoteHttp(a.conf.hote) + "/api/" + a.conf.cle + "/lights/" + a.conf.lampe + "/state", corps: JSON.stringify(e) }; },
      etat: function (a) { return { type: "http", methode: "GET", url: hoteHttp(a.conf.hote) + "/api/" + a.conf.cle + "/lights/" + a.conf.lampe }; },
      lire: function (r) { var o = json(r.corps); return o && o.state ? { allume: !!o.state.on, luminosite: Math.round((o.state.bri || 0) / 2.54) } : null; } },
    shelly: { nom: "Prise ou module Shelly", commandes: ["allumer", "eteindre", "basculer"],
      requete: function (a, c) { var h = hoteHttp(a.conf.hote), ca = a.conf.canal || 0; if (+a.conf.gen >= 2) return { type: "http", methode: "GET", url: h + "/rpc/Switch." + (c === "basculer" ? "Toggle?id=" + ca : "Set?id=" + ca + "&on=" + (c === "allumer")) }; return { type: "http", methode: "GET", url: h + "/relay/" + ca + "?turn=" + ({ allumer: "on", eteindre: "off", basculer: "toggle" }[c]) }; },
      etat: function (a) { var h = hoteHttp(a.conf.hote), ca = a.conf.canal || 0; return { type: "http", methode: "GET", url: +a.conf.gen >= 2 ? h + "/rpc/Switch.GetStatus?id=" + ca : h + "/relay/" + ca }; },
      lire: function (r) { var o = json(r.corps); if (!o) return null; return { allume: o.output !== undefined ? !!o.output : !!o.ison, puissance: o.apower }; } },
    tasmota: { nom: "Module Tasmota", commandes: ["allumer", "eteindre", "basculer"],
      requete: function (a, c) { return { type: "http", methode: "GET", url: hoteHttp(a.conf.hote) + "/cm?cmnd=" + encodeURIComponent("Power " + { allumer: "On", eteindre: "Off", basculer: "Toggle" }[c]) }; },
      etat: function (a) { return { type: "http", methode: "GET", url: hoteHttp(a.conf.hote) + "/cm?cmnd=Power" }; },
      lire: function (r) { var o = json(r.corps); return o ? { allume: String(o.POWER || o.POWER1 || "") === "ON" } : null; } },
    esphome: { nom: "Module ESPHome", commandes: ["allumer", "eteindre", "basculer"],
      requete: function (a, c) { return { type: "http", methode: "POST", url: hoteHttp(a.conf.hote) + "/" + (a.conf.domaine || "switch") + "/" + a.conf.entite + "/" + { allumer: "turn_on", eteindre: "turn_off", basculer: "toggle" }[c] }; },
      etat: function (a) { return { type: "http", methode: "GET", url: hoteHttp(a.conf.hote) + "/" + (a.conf.domaine || "switch") + "/" + a.conf.entite }; },
      lire: function (r) { var o = json(r.corps); return o ? { allume: String(o.state).toUpperCase() === "ON" } : null; } },
    wiz: { nom: "Ampoule WiZ", commandes: ["allumer", "eteindre", "luminosite"],
      requete: function (a, c, v) { var p = c === "luminosite" ? { state: true, dimming: Math.max(10, Math.min(100, Math.round(v))) } : { state: c === "allumer" }; return { type: "udp", hote: sansPort(a.conf.hote), port: portDe(a.conf.hote, 38899), message: JSON.stringify({ method: "setPilot", params: p }), attente: 1200 }; },
      etat: function (a) { return { type: "udp", hote: sansPort(a.conf.hote), port: portDe(a.conf.hote, 38899), message: JSON.stringify({ method: "getPilot", params: {} }), attente: 1200 }; },
      lire: function (r) { var o = r.reponses && r.reponses[0] && json(r.reponses[0].texte || r.reponses[0]); return o && o.result ? { allume: !!o.result.state, luminosite: o.result.dimming } : null; } },
    yeelight: { nom: "Ampoule Yeelight", commandes: ["allumer", "eteindre", "basculer", "luminosite"],
      requete: function (a, c, v) { var m = c === "luminosite" ? { id: 1, method: "set_bright", params: [Math.max(1, Math.round(v)), "smooth", 300] } : c === "basculer" ? { id: 1, method: "toggle", params: [] } : { id: 1, method: "set_power", params: [c === "allumer" ? "on" : "off", "smooth", 300] }; return { type: "tcp", hote: sansPort(a.conf.hote), port: portDe(a.conf.hote, 55443), message: JSON.stringify(m) + "\r\n", attente: 1200 }; } },
    samsung: { nom: "Télé Samsung", commandes: ["allumer", "eteindre", "telecommande"],
      requete: function (a, c) {
        if (c === "allumer") { var l = []; if (a.conf.mac) l.push({ type: "wol", mac: a.conf.mac }); l.push(samsungTouche(a, "KEY_POWER")); return l; }
        if (c === "eteindre") return samsungTouche(a, "KEY_POWER");
        return samsungTouche(a, c);
      } },
    ha: { nom: "Appareil Home Assistant", commandes: function (a) { var dm = (a.conf.entite || "").split(".")[0]; return dm === "cover" ? ["ouvrir", "fermer", "stop"] : dm === "sensor" || dm === "binary_sensor" ? [] : dm === "scene" || dm === "script" ? ["lancer"] : dm === "lock" ? ["verrouiller", "deverrouiller"] : ["allumer", "eteindre", "basculer"]; },
      requete: function (a, c) { var e = a.conf.entite, dm = e.split(".")[0]; var s = { allumer: "turn_on", eteindre: "turn_off", basculer: "toggle", ouvrir: "open_cover", fermer: "close_cover", stop: "stop_cover", lancer: "turn_on", verrouiller: "lock", deverrouiller: "unlock" }[c]; return haReq(a, "POST", "/api/services/" + (c === "basculer" && dm === "cover" ? "cover" : dm) + "/" + s, { entity_id: e }); },
      etat: function (a) { return haReq(a, "GET", "/api/states/" + a.conf.entite); },
      lire: function (r) { var o = json(r.corps); if (!o) return null; return { allume: o.state === "on" || o.state === "open" || o.state === "playing", texte: (ETATS_HA[o.state] || o.state) + (o.attributes && o.attributes.unit_of_measurement ? " " + o.attributes.unit_of_measurement : "") }; } },
    tuya: { nom: "Appareil Smart Life", commandes: function (a) { return a.conf.codeLum ? ["allumer", "eteindre", "luminosite"] : ["allumer", "eteindre"]; },
      requete: function (a, c, v) { var cmd = c === "luminosite" ? [{ code: a.conf.code || "switch_led", value: true }, { code: a.conf.codeLum, value: Math.round((a.conf.lumMin || 10) + (v / 100) * ((a.conf.lumMax || 1000) - (a.conf.lumMin || 10))) }] : [{ code: a.conf.code || "switch_1", value: c === "allumer" }]; return tuyaReq("POST", "/v1.0/iot-03/devices/" + a.conf.id + "/commands", { commands: cmd }); },
      etat: function (a) { return tuyaReq("GET", "/v1.0/iot-03/devices/" + a.conf.id + "/status"); },
      lire: function (r, a) { var o = json(r.corps); if (!o || !o.result) return null; var s = null; o.result.forEach(function (x) { if (x.code === (a.conf.code || "switch_1")) s = !!x.value; }); return s === null ? null : { allume: s }; } },
    camera: { nom: "Caméra", commandes: ["voir"] },
    web: { nom: "Commande web", commandes: ["lancer"],
      requete: function (a) { return { type: "http", methode: a.conf.methode || "GET", url: a.conf.url, corps: a.conf.corps || "", entetes: a.conf.corps ? { "Content-Type": "application/json" } : {}, ignorerCertificat: true }; } }
  };
  var LIBELLES = { allumer: "Allumer", eteindre: "Éteindre", basculer: "Inverser", luminosite: "Luminosité", ouvrir: "Ouvrir", fermer: "Fermer", stop: "Stop", lancer: "Lancer", verrouiller: "Verrouiller", deverrouiller: "Déverrouiller", voir: "Voir", telecommande: "Télécommande" };
  function commandes(a) { var m = M[a.type]; if (!m) return []; return typeof m.commandes === "function" ? m.commandes(a) : m.commandes; }

  // ---------- Applis des autres systèmes (ouvertes ou installées en une touche) ----------
  var SYSTEMES = [
    { nom: "Google Home", paquet: "com.google.android.apps.chromecast.app", info: "Objets Google, Nest, Chromecast, télé Google" },
    { nom: "Amazon Alexa", paquet: "com.amazon.dee.app", info: "Objets et routines Alexa, enceintes Echo" },
    { nom: "Smart Life", paquet: "com.tuya.smartlife", info: "Prises, ampoules et capteurs Tuya" },
    { nom: "SmartThings", paquet: "com.samsung.android.oneconnect", info: "Objets Samsung et compatibles" },
    { nom: "Philips Hue", paquet: "com.philips.lighting.hue2", info: "Éclairage Hue" },
    { nom: "Xiaomi Home", paquet: "com.xiaomi.smarthome", info: "Objets Xiaomi et Mi" },
    { nom: "Tapo", paquet: "com.tplink.iot", info: "Caméras, prises et ampoules TP-Link" },
    { nom: "eWeLink", paquet: "com.coolkit", info: "Interrupteurs Sonoff" },
    { nom: "Netatmo", paquet: "com.netatmo.netatmo", info: "Thermostats, caméras, stations météo" },
    { nom: "Kasa", paquet: "com.tplink.kasa_android", info: "Prises et caméras TP-Link Kasa" },
    { nom: "Ring", paquet: "com.ringapp", info: "Sonnettes et caméras Ring" }
  ];
  function ouvrirSysteme(p) { if (N && N.ouvrirOuInstaller) N.ouvrirOuInstaller(p); else A.ouvrirLien("https://play.google.com/store/apps/details?id=" + p); }

  // ---------- États des appareils ----------
  var etats = {};
  function lireEtat(a) {
    var m = M[a.type]; if (!m || !m.etat || !m.lire) return Promise.resolve(null);
    return appel(m.etat(a)).then(function (r) { var e = r && r.ok !== false ? m.lire(r, a) : null; etats[a.id] = e ? e : { horsLigne: true, erreur: r && r.erreur }; majCarte(a); return e; });
  }
  function executer(a, c, v) {
    var m = M[a.type];
    if (c === "voir") { if (N && N.domoCamera) N.domoCamera(a.conf.url, a.nom); else A.ouvrirLien(a.conf.url); return Promise.resolve(true); }
    if (c === "telecommande") { A.aller("domoTele", { id: a.id }); return Promise.resolve(true); }
    if (!m || !m.requete) return Promise.resolve(false);
    var reqs = m.requete(a, c, v); if (!Array.isArray(reqs)) reqs = [reqs];
    return reqs.reduce(function (p, q) { return p.then(function (prec) { return appel(q).then(function (r) { return prec.concat([r]); }); }); }, Promise.resolve([])).then(function (rs) {
      var der = rs[rs.length - 1] || {}, ok = rs.some(function (r) { return r && r.ok !== false && (!r.statut || r.statut < 400); });
      if (!ok) { A.toast(a.nom + " : " + (der.erreur || ("réponse " + (der.statut || "inconnue")))); return false; }
      if (a.type === "tuya") { var o = json(der.corps); if (o && o.success === false) { A.toast(a.nom + " : " + (o.msg || "refusé par Smart Life")); return false; } }
      if (c === "allumer" || c === "eteindre") { etats[a.id] = Object.assign({}, etats[a.id] || {}, { allume: c === "allumer", horsLigne: false }); majCarte(a); }
      setTimeout(function () { lireEtat(a); }, 700);
      return true;
    });
  }
  function majCarte(a) {
    var el = document.querySelector('[data-etat="' + a.id + '"]'); if (!el) return;
    var e = etats[a.id], m = M[a.type] || {};
    el.textContent = !e ? (m.etat ? "…" : "") : e.horsLigne ? "Injoignable" : e.texte ? e.texte : e.allume === undefined ? "" : (e.allume ? "Allumé" : "Éteint") + (e.luminosite != null && e.allume ? " · " + e.luminosite + " %" : "") + (e.puissance ? " · " + Math.round(e.puissance) + " W" : "");
    el.style.color = e && e.allume ? "var(--accent)" : e && e.horsLigne ? "var(--alerte)" : "var(--doux)";
  }

  // ---------- Pages ----------
  var NOMS = { domotique: "Domotique", domoAjouter: "Ajouter un appareil", domoForm: "Nouvel appareil", domoRecherche: "Recherche sur le Wi-Fi", domoAppareil: "Appareil", domoTele: "Télécommande", domoScenes: "Scènes", domoScene: "Scène", domoProgs: "Programmations", domoComptes: "Comptes connectés", domoTuya: "Smart Life", domoHa: "Home Assistant", domoSystemes: "Autres systèmes" };
  for (var k in NOMS) A.NOMS[k] = NOMS[k];

  PAGES.domotique = function (p) {
    var d = D(), piece = p.piece || "";
    var pieces = []; d.appareils.forEach(function (a) { if (a.piece && pieces.indexOf(a.piece) < 0) pieces.push(a.piece); });
    var l = d.appareils.filter(function (a) { return !piece || a.piece === piece; });
    var h = A.entete("Maison connectée", "Domotique", { retour: false, sous: d.appareils.length ? d.appareils.length + " appareil" + (d.appareils.length > 1 ? "s" : "") + " · touche un appareil pour le régler" : "Relie tes lumières, prises, télé, caméras et tes comptes Smart Life ou Home Assistant." });
    if (!d.appareils.length) {
      h += '<div class="carte accent"><h3>Pour commencer</h3><p class="doux">1. « Rechercher sur le Wi-Fi » trouve tout seul les appareils de la maison.<br>2. « Ajouter » relie un compte (Smart Life, Home Assistant) ou un appareil précis.<br>3. Les applis Google Home, Alexa et les autres s\'ouvrent d\'une touche en bas de page.</p></div>';
    }
    h += '<div class="boutons"><button class="bouton" data-act="aller" data-page="domoRecherche">' + ico("ic-loupe") + 'Rechercher sur le Wi-Fi</button><button class="bouton second" data-act="aller" data-page="domoAjouter">Ajouter</button></div>';
    if (pieces.length) h += '<div class="segments" style="grid-auto-flow:row;grid-template-columns:repeat(' + Math.min(4, pieces.length + 1) + ',minmax(0,1fr))"><button data-act="d-piece" data-v="" class="' + (!piece ? "actif" : "") + '">Toutes</button>' + pieces.map(function (x) { return '<button data-act="d-piece" data-v="' + esc(x) + '" class="' + (piece === x ? "actif" : "") + '">' + esc(x) + '</button>'; }).join("") + '</div>';
    if (l.length) h += '<div class="grille2">' + l.map(carteAppareil).join("") + '</div>';
    if (d.scenes.length) h += '<section class="section"><h2>Scènes</h2><div class="grille2">' + d.scenes.map(function (s) { return '<button class="tuile" data-act="d-scene-lancer" data-id="' + s.id + '" style="min-height:64px">' + ico("ic2-etoile") + '<b>' + esc(s.nom) + '</b><span>' + s.actions.length + ' action' + (s.actions.length > 1 ? "s" : "") + '</span></button>'; }).join("") + '</div></section>';
    h += '<div class="grille2">' + tuile("domoScenes", "ic2-etoile", "Scènes", "Plusieurs appareils d'un coup") + tuile("domoProgs", "ic-minuteur", "Programmations", "À heure fixe, même appli fermée") + tuile("domoComptes", "ic-cadenas", "Comptes connectés", "Smart Life, Home Assistant") + tuile("domoSystemes", "ic2-cle", "Autres systèmes", "Google Home, Alexa, SmartThings…") + '</div>';
    h += '<button class="bouton discret" data-act="d-assistant">' + ico("ic-micro") + 'Parler à l\'assistant du téléphone (Google, Alexa…)</button>';
    return h;
  };
  APRES.domotique = function (p) { D().appareils.filter(function (a) { return !p.piece || a.piece === p.piece; }).forEach(function (a) { majCarte(a); lireEtat(a); }); };
  function carteAppareil(a) {
    var c = commandes(a), m = M[a.type] || {};
    var bouton = c.indexOf("allumer") >= 0 ? '<button class="bouton" style="min-height:40px;font-size:13px;padding:6px 8px" data-act="d-inverser" data-id="' + a.id + '">Allumer / Éteindre</button>' : c[0] ? '<button class="bouton" style="min-height:40px;font-size:13px;padding:6px 8px" data-act="d-cmd" data-id="' + a.id + '" data-c="' + c[0] + '">' + LIBELLES[c[0]] + '</button>' : "";
    return '<div class="carte" style="padding:12px;gap:6px"><button data-act="aller" data-page="domoAppareil" data-id="' + a.id + '" style="background:none;border:none;color:inherit;font:inherit;text-align:left;padding:0;display:flex;flex-direction:column;gap:3px"><b style="font-size:15px;overflow-wrap:anywhere">' + esc(a.nom) + '</b><span class="doux petit">' + esc((a.piece ? a.piece + " · " : "") + (m.nom || a.type)) + '</span><span class="petit" data-etat="' + a.id + '" style="font-weight:700">…</span></button>' + bouton + '</div>';
  }

  // Liste des façons d'ajouter
  var TYPES = [
    { t: "tuya", titre: "Smart Life (Tuya)", sous: "Tous les objets de ton appli Smart Life, à la maison et dehors", page: "domoTuya" },
    { t: "ha", titre: "Home Assistant", sous: "Toutes marques, si tu as un boîtier Home Assistant", page: "domoHa" },
    { t: "hue", titre: "Philips Hue", sous: "Pont Hue : appuie sur son bouton puis associe" },
    { t: "samsung", titre: "Télé Samsung", sous: "Télécommande dans l'appli (télés de 2016 et après)" },
    { t: "shelly", titre: "Shelly", sous: "Prises, modules, relais" },
    { t: "wiz", titre: "WiZ", sous: "Ampoules WiZ (Philips, Lidl, Ikea selon modèles)" },
    { t: "yeelight", titre: "Yeelight", sous: "Activer « Contrôle réseau local » dans l'appli Yeelight" },
    { t: "tasmota", titre: "Tasmota", sous: "Prises et modules au logiciel Tasmota" },
    { t: "esphome", titre: "ESPHome", sous: "Modules faits maison (serveur web activé)" },
    { t: "camera", titre: "Caméra", sous: "Flux vidéo de la caméra (adresse rtsp ou http)" },
    { t: "web", titre: "Commande web", sous: "N'importe quel appareil qui accepte une adresse web" }
  ];
  PAGES.domoAjouter = function () {
    var h = A.entete("Domotique", "Ajouter", { sous: "Le plus simple : « Rechercher sur le Wi-Fi ». Sinon, choisis ton système ou ta marque." });
    h += '<button class="bouton plein" data-act="aller" data-page="domoRecherche">' + ico("ic-loupe") + 'Rechercher sur le Wi-Fi</button><div class="liste">';
    TYPES.forEach(function (t) { h += '<button class="ligne" data-act="aller" data-page="' + (t.page || "domoForm") + '" data-t="' + t.t + '"><div class="corps"><b>' + esc(t.titre) + '</b><span class="doux petit">' + esc(t.sous) + '</span></div></button>'; });
    h += '<button class="ligne" data-act="aller" data-page="domoSystemes"><div class="corps"><b>Google Home, Alexa, SmartThings et autres</b><span class="doux petit">Ouvre leur appli d\'une touche ; pilotage à la voix</span></div></button></div>';
    return h;
  };

  // Formulaire générique d'un appareil
  var CHAMPS = {
    hue: [["hote", "Adresse du pont (ex. 192.168.1.20)"]],
    samsung: [["hote", "Adresse de la télé (ex. 192.168.1.30)"], ["mac", "Adresse MAC (facultatif, pour l'allumer à distance)"]],
    shelly: [["hote", "Adresse du Shelly (ex. 192.168.1.40)"], ["canal", "Numéro de sortie (0 en général)"]],
    wiz: [["hote", "Adresse de l'ampoule"]],
    yeelight: [["hote", "Adresse de l'ampoule"]],
    tasmota: [["hote", "Adresse du module"]],
    esphome: [["hote", "Adresse du module"], ["domaine", "Type (switch, light, fan…)"], ["entite", "Nom interne de l'entité (ex. ventilo)"]],
    camera: [["url", "Adresse du flux (rtsp://… ou http://…)"]],
    web: [["url", "Adresse à appeler (http://…)"], ["methode", "Méthode (GET ou POST)"], ["corps", "Contenu envoyé (facultatif)"]]
  };
  var AIDES = {
    hue: "Appuie sur le gros bouton rond du pont Hue, puis, dans les 30 secondes, touche « Associer ». Toutes les ampoules du pont seront ajoutées.",
    samsung: "Allume la télé. Au premier essai, une fenêtre apparaît sur la télé : choisis « Autoriser ». C'est fait une seule fois.",
    shelly: "L'adresse se trouve dans l'appli Shelly (Paramètres de l'appareil > Informations) ou dans ta box.",
    wiz: "L'adresse se trouve dans ta box internet (liste des appareils connectés), ou utilise « Rechercher sur le Wi-Fi ».",
    yeelight: "Dans l'appli Yeelight, ouvre l'ampoule > Paramètres > « Contrôle LAN » (contrôle réseau local) : active-le.",
    camera: "Beaucoup de caméras donnent une adresse « rtsp:// » dans leurs réglages (parfois appelée flux RTSP ou ONVIF). Exemple : rtsp://utilisateur:motdepasse@192.168.1.50:554/stream1",
    web: "Pour tout appareil qui se commande par une adresse web (box, relais, prise…). Le bouton « Lancer » appellera cette adresse."
  };
  PAGES.domoForm = function (p) {
    var t = p.t || "web", a = p.id ? trouver(D().appareils, p.id) : null, cf = a ? a.conf : (p.hote ? { hote: p.hote, gen: p.gen } : {});
    var titre = (TYPES.filter(function (x) { return x.t === t; })[0] || {}).titre || "Appareil";
    var h = A.entete("Ajouter", titre, { sous: AIDES[t] ? esc(AIDES[t]) : "" });
    h += '<form class="form" data-form="d-appareil" data-t="' + t + '" data-id="' + (a ? a.id : "") + '">';
    if (t !== "hue") h += '<label class="champ">Nom<input name="nom" required maxlength="40" value="' + esc(a ? a.nom : p.nom || "") + '" placeholder="Ex. : lampe du salon"></label>';
    h += '<label class="champ">Pièce<input name="piece" maxlength="30" list="d-pieces" value="' + esc(a ? a.piece : "") + '" placeholder="Ex. : Salon"></label><datalist id="d-pieces">' + ["Salon", "Cuisine", "Chambre", "Chambre des enfants", "Salle de bain", "Bureau", "Garage", "Extérieur", "Entrée"].map(function (x) { return '<option value="' + x + '">'; }).join("") + '</datalist>';
    (CHAMPS[t] || []).forEach(function (c) { h += '<label class="champ">' + esc(c[1]) + '<input name="' + c[0] + '" value="' + esc(cf[c[0]] != null ? cf[c[0]] : c[0] === "canal" ? "0" : c[0] === "methode" ? "GET" : c[0] === "domaine" ? "switch" : "") + '" maxlength="300" autocapitalize="off" autocomplete="off"></label>'; });
    h += '<div id="d-resultat" class="doux"></div>';
    h += '<div class="boutons">' + (t === "hue" ? '<button class="bouton" type="submit">Associer</button>' : t === "samsung" && !a ? '<button class="bouton" type="submit">Relier la télé</button>' : '<button class="bouton" type="submit">' + I.sauve + 'Enregistrer</button>') + (t !== "hue" && t !== "camera" && t !== "samsung" ? '<button class="bouton discret" type="button" data-act="d-tester">Tester</button>' : "") + '</div></form>';
    return h;
  };

  // Recherche automatique
  var trouves = null, enRecherche = false;
  PAGES.domoRecherche = function () {
    var h = A.entete("Domotique", "Recherche sur le Wi-Fi", { sous: "Le téléphone doit être sur le Wi-Fi de la maison." });
    h += '<button class="bouton plein" data-act="d-chercher"' + (enRecherche ? " disabled" : "") + '>' + ico("ic-loupe") + (enRecherche ? "Recherche en cours (6 secondes)…" : trouves ? "Relancer la recherche" : "Lancer la recherche") + '</button>';
    if (trouves) {
      var utiles = trouves.filter(function (x) { return x.type !== "ssdp" && x.type !== "http"; }), autres = trouves.filter(function (x) { return x.type === "ssdp" || x.type === "http"; });
      if (!trouves.length) h += '<div class="carte tirets"><p class="doux">Rien trouvé. Vérifie que le téléphone est sur le Wi-Fi de la maison. Les objets Smart Life, Google Home ou Alexa ne se trouvent pas par cette recherche : relie plutôt ton compte Smart Life, ou ouvre « Autres systèmes ».</p></div>';
      if (utiles.length) h += '<section class="section"><h2>Appareils reconnus</h2><div class="liste">' + utiles.map(function (x, i) { var deja = D().appareils.some(function (a) { return a.conf && sansPort(a.conf.hote) === x.hote; }); return '<div class="ligne"><div class="corps"><b>' + esc(x.nom || x.type) + '</b><span class="doux petit">' + esc(nomType(x.type)) + ' · ' + esc(x.hote) + '</span></div>' + (deja ? '<span class="etiquette neutre">Déjà ajouté</span>' : ajoutable(x.type) ? '<button class="bouton" style="min-height:40px;font-size:13px;padding:6px 10px" data-act="d-ajouter-trouve" data-i="' + trouves.indexOf(x) + '">Ajouter</button>' : '<span class="etiquette neutre">Voir son appli</span>') + '</div>'; }).join("") + '</div></section>';
      if (autres.length) h += '<section class="section"><h2>Autres appareils sur le Wi-Fi</h2><p class="doux petit">Box, télés, imprimantes, enceintes… Certains se pilotent par « Commande web » ou par leur appli.</p><div class="liste">' + autres.slice(0, 30).map(function (x) { return '<div class="ligne"><div class="corps"><b>' + esc(x.nom || "Appareil") + '</b><span class="doux petit">' + esc(x.hote) + (x.info && x.info.server ? " · " + esc(String(x.info.server).slice(0, 60)) : "") + '</span></div></div>'; }).join("") + '</div></section>';
    }
    return h;
  };
  function nomType(t) { return { hue: "Pont Philips Hue", shelly: "Shelly", esphome: "ESPHome", homeassistant: "Home Assistant", chromecast: "Chromecast ou Google TV", homekit: "Appareil HomeKit", yeelight: "Yeelight", wiz: "WiZ", samsung: "Télé Samsung" }[t] || t; }
  function ajoutable(t) { return ["hue", "shelly", "esphome", "homeassistant", "yeelight", "wiz", "samsung"].indexOf(t) >= 0; }

  // Page d'un appareil
  PAGES.domoAppareil = function (p) {
    var a = trouver(D().appareils, p.id); if (!a) return PAGES.domotique({});
    var c = commandes(a), e = etats[a.id] || {};
    var h = A.entete(a.piece || "Domotique", a.nom, { sous: esc((M[a.type] || {}).nom || a.type) });
    h += '<div class="carte"><span class="petit" data-etat="' + a.id + '" style="font-weight:700">…</span><div class="boutons">' + c.filter(function (x) { return x !== "luminosite"; }).map(function (x) { return '<button class="bouton' + (x === "eteindre" || x === "fermer" ? " second" : "") + '" data-act="d-cmd" data-id="' + a.id + '" data-c="' + x + '">' + LIBELLES[x] + '</button>'; }).join("") + '</div>';
    if (c.indexOf("luminosite") >= 0) h += '<label class="champ">Luminosité : <span id="d-lum-v">' + (e.luminosite || 50) + ' %</span><input type="range" min="1" max="100" value="' + (e.luminosite || 50) + '" id="d-lum" data-id="' + a.id + '"></label>';
    if (!c.length) h += '<p class="doux">Cet appareil donne seulement des informations.</p>';
    h += '</div><form class="carte form" data-form="d-renommer" data-id="' + a.id + '"><label class="champ">Nom<input name="nom" value="' + esc(a.nom) + '" maxlength="40" required></label><label class="champ">Pièce<input name="piece" value="' + esc(a.piece || "") + '" maxlength="30" list="d-pieces2"></label><datalist id="d-pieces2">' + ["Salon", "Cuisine", "Chambre", "Salle de bain", "Bureau", "Garage", "Extérieur"].map(function (x) { return '<option value="' + x + '">'; }).join("") + '</datalist><button class="bouton discret" type="submit">Enregistrer</button></form>';
    if (CHAMPS[a.type]) h += '<button class="bouton discret" data-act="aller" data-page="domoForm" data-t="' + a.type + '" data-id="' + a.id + '">Réglages de connexion</button>';
    h += '<button class="bouton danger" data-act="d-suppr" data-id="' + a.id + '">' + I.poubelle + 'Retirer cet appareil</button>';
    return h;
  };
  APRES.domoAppareil = function (p) {
    var a = trouver(D().appareils, p.id); if (!a) return; majCarte(a); lireEtat(a);
    var r = $("#d-lum"); if (r) { r.addEventListener("input", function () { $("#d-lum-v").textContent = r.value + " %"; }); r.addEventListener("change", function () { executer(a, "luminosite", +r.value); }); }
  };

  // Télécommande télé
  var TOUCHES = [["KEY_POWER", "Marche / arrêt"], ["KEY_VOLUP", "Volume +"], ["KEY_VOLDOWN", "Volume −"], ["KEY_MUTE", "Muet"], ["KEY_CHUP", "Chaîne +"], ["KEY_CHDOWN", "Chaîne −"], ["KEY_UP", "Haut"], ["KEY_LEFT", "Gauche"], ["KEY_ENTER", "OK"], ["KEY_RIGHT", "Droite"], ["KEY_DOWN", "Bas"], ["KEY_RETURN", "Retour"], ["KEY_HOME", "Accueil"], ["KEY_SOURCE", "Source"], ["KEY_MENU", "Menu"]];
  PAGES.domoTele = function (p) {
    var a = trouver(D().appareils, p.id); if (!a) return PAGES.domotique({});
    var h = A.entete("Télécommande", a.nom, {});
    h += '<div class="grille3">' + TOUCHES.map(function (t) { return '<button class="bouton ' + (t[0] === "KEY_ENTER" ? "" : "discret") + '" style="min-height:56px" data-act="d-touche" data-id="' + a.id + '" data-k="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join("") + '</div>';
    h += '<div class="grille3">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, ""].map(function (n) { return n === "" ? "<span></span>" : '<button class="bouton discret" style="min-height:48px" data-act="d-touche" data-id="' + a.id + '" data-k="KEY_' + n + '">' + n + '</button>'; }).join("") + '</div>';
    if (!a.conf.mac) h += '<p class="doux petit">Pour allumer la télé depuis l\'appli quand elle est en veille, ajoute son adresse MAC dans « Réglages de connexion » (Menu de la télé > Assistance > À propos de ce téléviseur).</p>';
    return h;
  };

  // Scènes
  PAGES.domoScenes = function () {
    var d = D();
    var h = A.entete("Domotique", "Scènes", { sous: "Une scène lance plusieurs actions d'un coup (ex. « Soirée télé » : lumière tamisée + télé allumée)." });
    h += '<button class="bouton plein" data-act="d-scene-nouvelle">Créer une scène</button><div class="liste">' + (d.scenes.length ? d.scenes.map(function (s) { return '<div class="ligne"><button class="corps" data-act="aller" data-page="domoScene" data-id="' + s.id + '" style="background:none;border:none;color:inherit;font:inherit;text-align:left;padding:0"><b>' + esc(s.nom) + '</b><span class="doux petit">' + s.actions.length + ' action(s) · modifier</span></button><button class="bouton" style="min-height:40px;padding:6px 12px;font-size:13px" data-act="d-scene-lancer" data-id="' + s.id + '">Lancer</button></div>'; }).join("") : '<div class="vide">Aucune scène.</div>') + '</div>';
    return h;
  };
  PAGES.domoScene = function (p) {
    var s = trouver(D().scenes, p.id); if (!s) return PAGES.domoScenes();
    var h = A.entete("Scènes", s.nom, {});
    h += '<form class="carte form" data-form="d-scene-nom" data-id="' + s.id + '"><label class="champ">Nom de la scène<input name="nom" value="' + esc(s.nom) + '" maxlength="40" required></label><button class="bouton discret" type="submit">Renommer</button></form>';
    h += '<section class="section"><h2>Actions</h2><div class="liste">' + (s.actions.length ? s.actions.map(function (x, i) { var a = trouver(D().appareils, x.appareil); return '<div class="ligne"><div class="corps"><b>' + esc(a ? a.nom : "Appareil retiré") + '</b><span class="doux petit">' + esc(LIBELLES[x.commande] || x.commande) + (x.valeur != null ? " " + x.valeur + " %" : "") + '</span></div><button class="rond" data-act="d-scene-retirer" data-id="' + s.id + '" data-i="' + i + '" aria-label="Retirer l\'action">' + I.poubelle + '</button></div>'; }).join("") : '<div class="vide">Ajoute une première action.</div>') + '</div></section>';
    var apps = D().appareils.filter(function (a) { return commandes(a).length && a.type !== "camera"; });
    h += '<form class="carte form" data-form="d-scene-action" data-id="' + s.id + '"><label class="champ">Appareil<select name="appareil">' + apps.map(function (a) { return '<option value="' + a.id + '">' + esc(a.nom) + '</option>'; }).join("") + '</select></label><label class="champ">Action<select name="commande">' + ["allumer", "eteindre", "basculer", "luminosite", "ouvrir", "fermer", "lancer", "KEY_POWER", "KEY_VOLUP", "KEY_VOLDOWN"].map(function (c) { return '<option value="' + c + '">' + (LIBELLES[c] || (TOUCHES.filter(function (t) { return t[0] === c; })[0] || [0, c])[1]) + '</option>'; }).join("") + '</select></label><label class="champ">Luminosité si choisie (%)<input name="valeur" inputmode="numeric" value="40" maxlength="3"></label><button class="bouton second" type="submit"' + (apps.length ? "" : " disabled") + '>Ajouter l\'action</button></form>';
    h += '<div class="boutons"><button class="bouton" data-act="d-scene-lancer" data-id="' + s.id + '">Lancer la scène</button><button class="bouton danger" data-act="d-scene-suppr" data-id="' + s.id + '">' + I.poubelle + 'Supprimer</button></div>';
    return h;
  };
  function lancerScene(s) {
    var l = s.actions.map(function (x) { var a = trouver(D().appareils, x.appareil); if (!a) return Promise.resolve(false); if (/^KEY_/.test(x.commande)) return appel(samsungTouche(a, x.commande)).then(function (r) { return r.ok !== false; }); return executer(a, x.commande, x.valeur); });
    return Promise.all(l).then(function (r) { var n = r.filter(Boolean).length; A.toast("Scène « " + s.nom + " » : " + n + " / " + r.length + " action(s) réussie(s)."); return n; });
  }
  // Requêtes brutes d'une scène (pour les programmations exécutées par le téléphone, appli fermée)
  function requetesScene(s) {
    var r = [];
    s.actions.forEach(function (x) { var a = trouver(D().appareils, x.appareil); if (!a) return; if (/^KEY_/.test(x.commande)) { r.push(samsungTouche(a, x.commande)); return; } var m = M[a.type]; if (m && m.requete) { var q = m.requete(a, x.commande, x.valeur); r = r.concat(Array.isArray(q) ? q : [q]); } });
    return r;
  }

  // Programmations
  var JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  PAGES.domoProgs = function () {
    var d = D();
    var h = A.entete("Domotique", "Programmations", { sous: "Le téléphone lance la scène à l'heure choisie, même si l'appli est fermée." });
    if (!d.scenes.length) h += '<div class="carte tirets"><p class="doux">Crée d\'abord une scène (ex. « Lumière du matin »), puis programme-la ici.</p><button class="bouton second" data-act="aller" data-page="domoScenes">Créer une scène</button></div>';
    else h += '<form class="carte form" data-form="d-prog"><label class="champ">Scène<select name="scene">' + d.scenes.map(function (s) { return '<option value="' + s.id + '">' + esc(s.nom) + '</option>'; }).join("") + '</select></label><label class="champ">Heure<input type="time" name="heure" required value="07:00"></label><div class="segments">' + JOURS.map(function (j, i) { return '<label style="display:flex;flex-direction:column;align-items:center;font-size:12px;gap:2px"><input type="checkbox" name="j' + (i + 1) + '" checked style="width:20px;min-height:0">' + j + '</label>'; }).join("") + '</div><button class="bouton" type="submit">Programmer</button></form>';
    h += '<div class="liste">' + (d.progs.length ? d.progs.map(function (g) { var s = trouver(d.scenes, g.scene); return '<div class="ligne"><span class="heure">' + esc(g.heure) + '</span><div class="corps"><b>' + esc(s ? s.nom : "Scène supprimée") + '</b><span class="doux petit">' + (g.jours.length === 7 ? "Tous les jours" : g.jours.map(function (j) { return JOURS[j - 1]; }).join(", ")) + '</span></div><button class="rond" data-act="d-prog-suppr" data-id="' + g.id + '" aria-label="Supprimer">' + I.poubelle + '</button></div>'; }).join("") : '<div class="vide">Aucune programmation.</div>') + '</div>';
    return h;
  };
  function programmerTout() {
    if (!N || !N.domoProgrammer) return;
    var d = D();
    var l = d.progs.map(function (g) { var s = trouver(d.scenes, g.scene); return s ? { id: g.id, nom: s.nom, heure: g.heure, jours: g.jours, actions: requetesScene(s) } : null; }).filter(Boolean);
    try { N.domoProgrammer(JSON.stringify(l)); } catch (e) { }
  }

  // Comptes
  PAGES.domoComptes = function () {
    var c = D().comptes;
    var h = A.entete("Domotique", "Comptes connectés", {});
    h += '<div class="liste"><button class="ligne" data-act="aller" data-page="domoTuya"><div class="corps"><b>Smart Life (Tuya)</b><span class="doux petit">' + (c.tuya && c.tuya.clientId ? "Relié" : "Non relié") + '</span></div></button><button class="ligne" data-act="aller" data-page="domoHa"><div class="corps"><b>Home Assistant</b><span class="doux petit">' + (c.ha && c.ha.url ? "Relié : " + esc(c.ha.url) : "Non relié") + '</span></div></button><button class="ligne" data-act="aller" data-page="domoSystemes"><div class="corps"><b>Google Home, Alexa, SmartThings…</b><span class="doux petit">Ouvrir leur appli ou leur parler</span></div></button></div>';
    return h;
  };
  PAGES.domoTuya = function () {
    var c = D().comptes.tuya || {};
    var h = A.entete("Comptes", "Smart Life", { sous: "Pour piloter tous les objets de l'appli Smart Life depuis Super Papa, à la maison comme dehors. Gratuit." });
    h += '<div class="carte"><h3>À faire une seule fois (10 minutes)</h3><ol style="margin:0;padding-left:20px;line-height:1.55">' +
      '<li>Ouvre <a href="#" data-act="d-lien" data-url="https://platform.tuya.com/">la plateforme Tuya</a> et crée un compte gratuit.</li>' +
      '<li>Menu « Cloud » > « Développement » > « Créer un projet cloud ». Secteur : « Maison intelligente ». Centre de données : « Europe centrale ».</li>' +
      '<li>Dans le projet, onglet « Vue d\'ensemble » : copie « Identifiant d\'accès » et « Secret d\'accès » ci-dessous.</li>' +
      '<li>Onglet « Appareils » > « Associer un compte d\'appli » > « Ajouter » : un code QR s\'affiche. Dans l\'appli Smart Life, onglet « Moi », icône de lecture en haut à droite : scanne-le.</li>' +
      '<li>Reviens ici, touche « Relier et importer mes appareils ».</li></ol><p class="doux petit">L\'accès gratuit de Tuya se renouvelle de temps en temps sur leur site (bouton « Prolonger ») : l\'appli te préviendra si l\'accès est refusé.</p></div>';
    h += '<form class="form" data-form="d-tuya"><label class="champ">Identifiant d\'accès<input name="clientId" value="' + esc(c.clientId || "") + '" autocapitalize="off" autocomplete="off" maxlength="64" required></label><label class="champ">Secret d\'accès<input name="secret" type="password" value="' + esc(c.secret || "") + '" autocapitalize="off" autocomplete="off" maxlength="64" required></label><label class="champ">Centre de données<select name="region">' + [["eu", "Europe centrale"], ["us", "Amérique de l'Ouest"], ["cn", "Chine"], ["in", "Inde"]].map(function (r) { return '<option value="' + r[0] + '"' + ((c.region || "eu") === r[0] ? " selected" : "") + '>' + r[1] + '</option>'; }).join("") + '</select></label><div id="d-resultat" class="doux"></div><button class="bouton" type="submit">Relier et importer mes appareils</button></form>';
    h += '<button class="bouton discret" data-act="d-systeme" data-p="com.tuya.smartlife">Ouvrir l\'appli Smart Life</button>';
    return h;
  };
  PAGES.domoHa = function () {
    var c = D().comptes.ha || {};
    var h = A.entete("Comptes", "Home Assistant", { sous: "Home Assistant relie presque toutes les marques (Alexa, Google, Xiaomi, Netatmo, Somfy…). S'il tourne sur un boîtier à la maison, Super Papa pilote tout ce qu'il connaît." });
    h += '<div class="carte"><h3>Comment faire</h3><ol style="margin:0;padding-left:20px;line-height:1.55"><li>Adresse : celle de Home Assistant, par exemple http://192.168.1.10:8123</li><li>Clé : dans Home Assistant, ton profil > onglet « Sécurité » > « Jetons d\'accès longue durée » > « Créer un jeton ». Copie-le ici.</li></ol></div>';
    h += '<form class="form" data-form="d-ha"><label class="champ">Adresse<input name="url" value="' + esc(c.url || "") + '" placeholder="http://192.168.1.10:8123" autocapitalize="off" maxlength="200" required></label><label class="champ">Clé (jeton)<input name="jeton" type="password" value="' + esc(c.jeton || "") + '" autocapitalize="off" maxlength="400" required></label><div id="d-resultat" class="doux"></div><button class="bouton" type="submit">Relier et importer mes appareils</button></form>';
    return h;
  };
  PAGES.domoSystemes = function () {
    var h = A.entete("Domotique", "Autres systèmes", { sous: "Google et Amazon ne permettent pas encore aux autres applis de piloter leurs objets. Ici, une touche ouvre leur appli (ou l'installe) ; et tu peux leur parler." });
    h += '<button class="bouton plein" data-act="d-assistant">' + ico("ic-micro") + 'Parler à l\'assistant du téléphone</button><p class="doux petit">Exemple : « Ok Google, éteins la lumière du salon ». Si Alexa est ton assistant par défaut, c\'est Alexa qui répond.</p>';
    h += '<div class="liste">' + SYSTEMES.map(function (s) { return '<button class="ligne" data-act="d-systeme" data-p="' + s.paquet + '"><div class="corps"><b>' + esc(s.nom) + '</b><span class="doux petit">' + esc(s.info) + '</span></div><span class="etiquette neutre">Ouvrir</span></button>'; }).join("") + '</div>';
    h += '<div class="carte tirets"><p class="doux">Astuce : les objets qui sont aussi dans Smart Life ou Home Assistant se pilotent directement dans Super Papa. Relie ces comptes dans « Comptes connectés ».</p></div>';
    return h;
  };

  // ---------- Import des comptes ----------
  function resultat(m, ok) { var e = $("#d-resultat"); if (e) { e.textContent = m; e.style.color = ok === false ? "var(--alerte)" : ok ? "var(--ok)" : "var(--doux)"; } }
  function importerTuya() {
    resultat("Connexion à Smart Life…");
    return appel(tuyaReq("GET", "/v1.0/iot-01/associated-users/devices?size=100")).then(function (r) {
      var o = json(r.corps);
      if (!o || !o.success) return appel(tuyaReq("GET", "/v2.0/cloud/thing/device?page_size=20")).then(function (r2) { return { r: r2, o: json(r2.corps), v2: true }; });
      return { r: r, o: o };
    }).then(function (x) {
      var o = x.o;
      if (!o || !o.success) { resultat("Refusé : " + (o && o.msg ? o.msg : x.r.erreur || "réponse inconnue") + ". Vérifie l'identifiant, le secret, le centre de données et que l'appli Smart Life est bien associée (étape 4).", false); return 0; }
      var liste = x.v2 ? o.result || [] : (o.result && o.result.devices) || [];
      var n = 0, d = D();
      liste.forEach(function (dv) {
        if (d.appareils.some(function (a) { return a.type === "tuya" && a.conf.id === dv.id; })) return;
        d.appareils.push({ id: A.id(), nom: dv.name || dv.customName || "Appareil Smart Life", piece: "", type: "tuya", conf: { id: dv.id, categorie: dv.category } }); n++;
      });
      sauver();
      // Fonctions de chaque appareil (interrupteur, luminosité)
      return Promise.all(d.appareils.filter(function (a) { return a.type === "tuya" && !a.conf.code; }).map(function (a) {
        return appel(tuyaReq("GET", "/v1.0/iot-03/devices/" + a.conf.id + "/functions")).then(function (r) {
          var f = json(r.corps); if (!f || !f.result || !f.result.functions) return;
          f.result.functions.forEach(function (fn) {
            if (!a.conf.code && fn.type === "Boolean" && /^switch/.test(fn.code)) a.conf.code = fn.code;
            if (!a.conf.codeLum && /^bright_value/.test(fn.code)) { var v = json(fn.values) || {}; a.conf.codeLum = fn.code; a.conf.lumMin = v.min || 10; a.conf.lumMax = v.max || 1000; }
          });
        });
      })).then(function () { sauver(); resultat(n + " appareil(s) importé(s) depuis Smart Life.", true); return n; });
    });
  }
  var DOMAINES_HA = { light: 1, switch: 1, cover: 1, fan: 1, climate: 1, sensor: 1, binary_sensor: 1, media_player: 1, lock: 1, scene: 1, script: 1, vacuum: 1, input_boolean: 1 };
  function importerHa() {
    resultat("Connexion à Home Assistant…");
    return appel(haReq(null, "GET", "/api/states")).then(function (r) {
      if (r.statut === 401) { resultat("Clé refusée par Home Assistant.", false); return 0; }
      var l = json(r.corps);
      if (!Array.isArray(l)) { resultat("Home Assistant injoignable : " + (r.erreur || "vérifie l'adresse") + ".", false); return 0; }
      var d = D(), n = 0;
      l.forEach(function (e) {
        var dm = e.entity_id.split(".")[0]; if (!DOMAINES_HA[dm]) return;
        if (dm === "sensor" && !(e.attributes && e.attributes.unit_of_measurement)) return;
        if (d.appareils.some(function (a) { return a.type === "ha" && a.conf.entite === e.entity_id; })) return;
        d.appareils.push({ id: A.id(), nom: (e.attributes && e.attributes.friendly_name) || e.entity_id, piece: "", type: "ha", conf: { entite: e.entity_id } }); n++;
      });
      sauver(); resultat(n + " appareil(s) importé(s) depuis Home Assistant.", true); return n;
    });
  }
  function associerHue(hote, piece) {
    resultat("Association avec le pont Hue…");
    return appel({ type: "http", methode: "POST", url: hoteHttp(hote) + "/api", corps: JSON.stringify({ devicetype: "superpapa#telephone" }) }).then(function (r) {
      var o = json(r.corps), cle = o && o[0] && o[0].success && o[0].success.username;
      if (!cle) { resultat(o && o[0] && o[0].error && o[0].error.type === 101 ? "Appuie d'abord sur le bouton rond du pont, puis touche « Associer » dans les 30 secondes." : "Pont injoignable : " + (r.erreur || "vérifie l'adresse") + ".", false); return 0; }
      return appel({ type: "http", methode: "GET", url: hoteHttp(hote) + "/api/" + cle + "/lights" }).then(function (r2) {
        var l = json(r2.corps) || {}, n = 0, d = D();
        Object.keys(l).forEach(function (k) { if (d.appareils.some(function (a) { return a.type === "hue" && a.conf.hote === hote && a.conf.lampe === k; })) return; d.appareils.push({ id: A.id(), nom: l[k].name || "Lampe " + k, piece: piece || "", type: "hue", conf: { hote: hote, cle: cle, lampe: k } }); n++; });
        sauver(); resultat(n + " lampe(s) Hue ajoutée(s).", true); return n;
      });
    });
  }
  function relierSamsung(a) {
    resultat("Accepte la demande qui s'affiche sur la télé (30 secondes)…");
    return appel({ type: "ws", url: samsungUrl(a), ignorerCertificat: true, attente: 30000, messages: [] }).then(function (r) {
      var jeton = null; (r.reponses || []).forEach(function (m) { var o = json(m); if (o && o.data && o.data.token) jeton = o.data.token; if (o && o.event === "ms.channel.connect" && !jeton) jeton = jeton || ""; });
      var connecte = (r.reponses || []).some(function (m) { return /ms\.channel\.connect/.test(m); });
      if (!connecte) { resultat("Télé injoignable : vérifie qu'elle est allumée et sur le même Wi-Fi. " + (r.erreur || ""), false); return false; }
      if (jeton) a.conf.jeton = jeton; sauver(); resultat("Télé reliée.", true); return true;
    });
  }

  // ---------- Actions ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"); if (!/^d-/.test(act)) return;
    var d = b.dataset;
    switch (act) {
      case "d-piece": A.courant().p.piece = d.v; A.rafraichir(); break;
      case "d-inverser": { var a = trouver(D().appareils, d.id), e2 = etats[a.id]; executer(a, e2 && e2.allume ? "eteindre" : "allumer"); break; }
      case "d-cmd": { var a2 = trouver(D().appareils, d.id); executer(a2, d.c); break; }
      case "d-touche": { var a3 = trouver(D().appareils, d.id); appel(samsungTouche(a3, d.k)).then(function (r) { if (r.ok === false) A.toast("Télé injoignable : " + (r.erreur || "")); }); break; }
      case "d-assistant": if (!(N && N.assistantVocal && N.assistantVocal())) A.toast("Aucun assistant vocal trouvé sur ce téléphone."); break;
      case "d-systeme": ouvrirSysteme(d.p); break;
      case "d-lien": e.preventDefault(); A.ouvrirLien(d.url); break;
      case "d-chercher":
        enRecherche = true; A.rafraichir();
        if (N && N.wifiActif && !N.wifiActif()) A.toast("Le téléphone n'est pas sur le Wi-Fi : la recherche risque de ne rien trouver.");
        decouvrir().then(function (l) {
          // Télés Samsung reconnues dans les réponses de recherche
          l.forEach(function (x) { if (x.type === "ssdp" && /samsung/i.test(JSON.stringify(x.info || {})) && /tv|dial|screen|remote/i.test(JSON.stringify(x.info || {}))) x.type = "samsung"; });
          trouves = l; enRecherche = false; if (A.courant().page === "domoRecherche") A.rafraichir();
        });
        break;
      case "d-ajouter-trouve": {
        var x = trouves[+d.i], hote = x.hote + (x.port && x.port !== 80 && x.type !== "yeelight" && x.type !== "wiz" && x.type !== "samsung" ? ":" + x.port : "");
        if (x.type === "homeassistant") { A.aller("domoHa", {}); setTimeout(function () { var f = $('[data-form="d-ha"]'); if (f) f.url.value = "http://" + x.hote + ":" + (x.port || 8123); }, 50); break; }
        var t = x.type === "yeelight" ? "yeelight" : x.type;
        var gen = x.info && (x.info.gen || (x.info.txt && x.info.txt.gen)) || "";
        A.aller("domoForm", { t: t, hote: hote, gen: gen, nom: x.nom || "" });
        break;
      }
      case "d-tester": {
        var f = b.closest("form"), ap = appareilDepuis(f); if (!ap) break;
        resultat("Test…");
        var m = M[ap.type]; var q = m.etat ? m.etat(ap) : m.requete(ap, "lancer");
        appel(q).then(function (r) { if (r.ok !== false && (!r.statut || r.statut < 400)) resultat("L'appareil répond. Tu peux enregistrer.", true); else resultat("Pas de réponse : " + (r.erreur || "statut " + r.statut) + ". Vérifie l'adresse et que le téléphone est sur le même Wi-Fi.", false); });
        break;
      }
      case "d-suppr": { var as = trouver(D().appareils, d.id); A.ouvrirFenetre("Retirer ?", '<p>Retirer « ' + esc(as.nom) + ' » de Super Papa ? (L\'appareil lui-même n\'est pas touché.)</p>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton danger" data-act="d-suppr-ok" data-id="' + as.id + '">Retirer</button>'); break; }
      case "d-suppr-ok": { var dd = D(); dd.appareils = dd.appareils.filter(function (a) { return a.id !== d.id; }); dd.scenes.forEach(function (s) { s.actions = s.actions.filter(function (x) { return x.appareil !== d.id; }); }); sauver(); A.fermerFenetre(); A.retour(); break; }
      case "d-scene-nouvelle": { var s = { id: A.id(), nom: "Nouvelle scène", actions: [] }; D().scenes.push(s); sauver(); A.aller("domoScene", { id: s.id }); break; }
      case "d-scene-lancer": lancerScene(trouver(D().scenes, d.id)); break;
      case "d-scene-retirer": { var s2 = trouver(D().scenes, d.id); s2.actions.splice(+d.i, 1); sauver(); A.rafraichir(); break; }
      case "d-scene-suppr": { var d2 = D(); d2.scenes = d2.scenes.filter(function (s) { return s.id !== d.id; }); d2.progs = d2.progs.filter(function (g) { return g.scene !== d.id; }); sauver(); A.retour(); break; }
      case "d-prog-suppr": { var d3 = D(); d3.progs = d3.progs.filter(function (g) { return g.id !== d.id; }); sauver(); A.rafraichir(); break; }
    }
  });
  function appareilDepuis(f) {
    var t = f.getAttribute("data-t"), conf = {};
    (CHAMPS[t] || []).forEach(function (c) { conf[c[0]] = (f[c[0]] && f[c[0]].value || "").trim(); });
    if (conf.hote === "" && conf.url === undefined) { A.toast("Indique l'adresse de l'appareil."); return null; }
    if (t === "camera" && !/^(rtsp|https?):\/\//i.test(conf.url)) { A.toast("L'adresse de la caméra doit commencer par rtsp:// ou http://"); return null; }
    if (t === "web" && !/^https?:\/\//i.test(conf.url)) conf.url = "http://" + conf.url;
    return { id: f.dataset.id || A.id(), nom: f.nom ? f.nom.value.trim() : "", piece: f.piece.value.trim(), type: t, conf: conf };
  }
  document.addEventListener("submit", function (e) {
    var f = e.target, t = f.getAttribute("data-form"); if (!t || !/^d-/.test(t)) return;
    e.preventDefault();
    var d = D();
    switch (t) {
      case "d-appareil": {
        var ap = appareilDepuis(f); if (!ap) return;
        if (ap.type === "hue") { associerHue(ap.conf.hote, ap.piece).then(function (n) { if (n) setTimeout(function () { A.aller("domotique", {}); }, 900); }); return; }
        var ancien = f.dataset.id ? trouver(d.appareils, f.dataset.id) : null;
        if (ancien) { ancien.nom = ap.nom; ancien.piece = ap.piece; for (var k in ap.conf) ancien.conf[k] = ap.conf[k]; ap = ancien; } else d.appareils.push(ap);
        if (ap.type === "shelly" && !ap.conf.gen) {
          appel({ type: "http", methode: "GET", url: hoteHttp(ap.conf.hote) + "/shelly" }).then(function (r) { var o = json(r.corps); ap.conf.gen = o && o.gen ? o.gen : 1; sauver(); });
        }
        sauver();
        if (ap.type === "samsung" && !ancien) { relierSamsung(ap).then(function () { A.aller("domotique", {}); }); return; }
        A.toast("Appareil enregistré."); A.aller("domotique", {}); break;
      }
      case "d-renommer": { var a = trouver(d.appareils, f.dataset.id); a.nom = f.nom.value.trim(); a.piece = f.piece.value.trim(); sauver(); A.toast("Enregistré."); A.rafraichir(); break; }
      case "d-tuya": d.comptes.tuya = { clientId: f.clientId.value.trim(), secret: f.secret.value.trim(), region: f.region.value }; sauver(); importerTuya(); break;
      case "d-ha": { var u = f.url.value.trim(); if (!/^https?:\/\//.test(u)) u = "http://" + u; d.comptes.ha = { url: u.replace(/\/+$/, ""), jeton: f.jeton.value.trim() }; sauver(); importerHa(); break; }
      case "d-scene-nom": { var s = trouver(d.scenes, f.dataset.id); s.nom = f.nom.value.trim(); sauver(); A.rafraichir(); break; }
      case "d-scene-action": { var s2 = trouver(d.scenes, f.dataset.id); var c = f.commande.value; s2.actions.push({ appareil: f.appareil.value, commande: c, valeur: c === "luminosite" ? Math.max(1, Math.min(100, A.num(f.valeur.value) || 40)) : null }); sauver(); A.rafraichir(); break; }
      case "d-prog": { var j = []; for (var i = 1; i <= 7; i++) if (f["j" + i].checked) j.push(i); if (!j.length) { A.toast("Choisis au moins un jour."); return; } d.progs.push({ id: A.id(), scene: f.scene.value, heure: f.heure.value, jours: j }); sauver(); A.toast("Programmation enregistrée."); A.rafraichir(); break; }
    }
  });

  // Accès pour le test automatique
  App._domo = { M: M, executer: executer, lireEtat: lireEtat, importerHa: importerHa, importerTuya: importerTuya, associerHue: associerHue, relierSamsung: relierSamsung, lancerScene: lancerScene, requetesScene: requetesScene, decouvrir: decouvrir, appel: appel, D: D, etats: etats, sauver: sauver };
  programmerTout();
})();
