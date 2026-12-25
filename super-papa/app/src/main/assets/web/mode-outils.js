/* Mode outils : un écran presque noir avec les cartouches d'outils, à portée de main. Charger après outils-plus.js, guide.js, perso.js et envers.js. */
(function () {
  "use strict";
  var I = window.App && App._interne, P = App._outilsPlus; if (!I || !P) return;
  var N = window.VeilleNatif || null, esc = I.esc, voile = null, reveil = 0, tour = 0, tic = 0, choix = false, dernierMvt = null, grave = 0;
  // Outils qui gardent des informations à soi : au-dessus du verrouillage, le code est demandé avant de les montrer.
  var PRIVES = { heures: 1, prets: 1, constat: 1, depart: 1, dechets: 1, reunion: 1, decision: 1, scanner: 1, musique: 1, passe: 1 };
  var DEFAUT = ["calc", "niveau", "mesurer", "convert", "lampe", "adr"];
  function R() { var d = I.D(); if (!d.modeOutils) d.modeOutils = { actif: false, facon: "leve", cartouches: DEFAUT.filter(outil), sourdine: 25 }; return d.modeOutils; }
  function outil(id) { return P.outils.filter(function (o) { return o.id === id; })[0]; }
  function resume(o) {
    var e = P.etat || {}, v = Object.keys(e).filter(function (k) { return k.indexOf(o.id + ".") === 0 && String(e[k]).trim() && typeof e[k] === "string"; }).map(function (k) { return e[k]; });
    return PRIVES[o.id] || !v.length ? "" : v[0].slice(0, 22);
  }
  // ---------- Mémoire des calculs en cours ----------
  var CLE = "superpapa-outils-en-cours", ecrit = "";
  try { var g = JSON.parse(localStorage.getItem(CLE) || "{}"); if (P.etat) Object.keys(g).forEach(function (k) { if (P.etat[k] === undefined) P.etat[k] = g[k]; }); } catch (e) { }
  function memoriser() {
    if (!P.etat) return; var o = {};
    Object.keys(P.etat).forEach(function (k) { var x = P.etat[k]; if (!/^passe\./.test(k) && (typeof x === "string" && x.length < 3000 || typeof x === "number" || typeof x === "boolean")) o[k] = x; });
    var t = JSON.stringify(o); if (t !== ecrit) { ecrit = t; try { localStorage.setItem(CLE, t); } catch (e) { } }
  }
  // ---------- Téléphone ----------
  function verrouille() { try { return !!(N && N.verrouille()); } catch (e) { return false; } }
  /** Dit au téléphone ce qu'il a le droit de montrer par-dessus le verrouillage, et la lumière voulue. */
  function regler() {
    if (!N) return; var r = R(), c = I.courant().page, id = /^op_/.test(c) ? c.slice(3) : "";
    var libre = r.actif && (!!voile || !!id && !PRIVES[id]) && !(window.LIEN && document.querySelector("#lien,#ia-libre"));
    try { N.regler(!!libre, !!(r.actif && voile && r.facon === "toujours"), voile && !reveil && !choix ? r.sourdine / 1000 : -1); } catch (e) { }
  }
  // ---------- L'écran en sourdine ----------
  function heure() { var d = new Date(); return I.pad(d.getHours()) + ":" + I.pad(d.getMinutes()); }
  function corps() {
    var r = R();
    if (choix) return '<div class="mo-haut"><b>Tes cartouches</b><button type="button" data-mo="choisi">Terminé</button></div><p>Touche pour ajouter ou enlever. Huit au plus.</p><div class="mo-liste">' + P.outils.map(function (o) { var on = r.cartouches.indexOf(o.id) >= 0; return '<button type="button" data-mo="mettre" data-id="' + o.id + '" aria-pressed="' + on + '">' + esc(o.titre) + '</button>'; }).join("") + '</div>';
    return '<div class="mo-haut"><time>' + heure() + '</time><button type="button" data-mo="quitter">Quitter</button></div><div class="mo-cart">' + r.cartouches.map(outil).filter(Boolean).map(function (o) { var s = resume(o); return '<button type="button" data-mo="ouvrir" data-id="' + o.id + '">' + I.ico(o.ic) + '<b>' + esc(o.titre) + '</b>' + (s ? '<span>En cours : ' + esc(s) + '</span>' : "") + '</button>'; }).join("") + '</div><button type="button" class="mo-choix" data-mo="choisir">Choisir mes cartouches</button>';
  }
  function dessiner() { if (!voile) return; voile.innerHTML = '<div class="mo-in">' + corps() + '</div>'; voile.classList.toggle("eveil", !!reveil || choix); }
  function eveiller() { if (!voile) return; clearTimeout(reveil); reveil = setTimeout(function () { reveil = 0; if (voile && !choix) { voile.classList.remove("eveil"); regler(); } }, 15000); voile.classList.add("eveil"); regler(); }
  function montrer(eveille) {
    if (!R().actif) return false;
    if (!voile) { I.fermerFenetre(); if (window.GUIDE && GUIDE.fermer) GUIDE.fermer(); voile = document.createElement("div"); voile.id = "mode-outils"; voile.setAttribute("role", "dialog"); voile.setAttribute("aria-label", "Mode outils"); document.body.appendChild(voile); voile.addEventListener("click", clic); document.documentElement.classList.add("mo-on"); }
    dessiner(); if (eveille) eveiller(); else regler();
    clearInterval(tic); tic = setInterval(function () { var t = voile && voile.querySelector("time"); if (t) t.textContent = heure(); tour++; var x = voile && voile.querySelector(".mo-in"); if (x && !choix) x.style.transform = "translate(" + [0, 6, 10, 6, 0, -6, -10, -6][tour % 8] + "px," + [0, 5, 0, -5][tour % 4] + "px)"; batterie(); }, 60000);
    return true;
  }
  function cacher() { if (!voile) return false; voile.remove(); voile = null; choix = false; clearInterval(tic); clearTimeout(reveil); reveil = 0; document.documentElement.classList.remove("mo-on"); regler(); return true; }
  function quitter() { R().actif = false; I.sauver(); cacher(); regler(); I.rafraichir(); }
  function batterie() { if (R().facon === "toujours" && navigator.getBattery) navigator.getBattery().then(function (b) { if (!b.charging && b.level <= .15 && voile) { quitter(); I.toast("Mode outils arrêté : il reste moins de 15 % de batterie."); } }, function () { }); }
  function clic(e) {
    e.stopPropagation(); var b = e.target.closest("[data-mo]"), dort = !voile.classList.contains("eveil"); eveiller(); if (!b) return;
    var a = b.getAttribute("data-mo"), id = b.getAttribute("data-id"), r = R();
    if (dort && a !== "ouvrir") return; // dans le noir, le premier toucher rallume ; une cartouche s'ouvre tout de suite
    if (a === "quitter") { if (verrouille()) cacher(); quitter(); }
    else if (a === "ouvrir") { cacher(); I.aller("op_" + id); }
    else if (a === "choisir") { choix = true; dessiner(); regler(); }
    else if (a === "choisi") { choix = false; I.sauver(); dessiner(); eveiller(); }
    else if (a === "mettre") { var k = r.cartouches.indexOf(id); if (k >= 0) r.cartouches.splice(k, 1); else if (r.cartouches.length < 8) r.cartouches.push(id); else { I.toast("Huit cartouches au plus. Enlèves-en une d'abord."); return; } b.setAttribute("aria-pressed", k < 0); }
  }
  // ---------- Dans la page Outils ----------
  var FACONS = { leve: ["Quand je prends le téléphone", "L'écran s'éteint comme d'habitude. Dès qu'il se rallume, tes cartouches sont là, sans code. Pour qu'il se rallume quand tu le soulèves, active « Soulever pour activer » dans les réglages du téléphone, rubrique Fonctions avancées."],
    toujours: ["Toujours visible", "L'écran reste allumé, presque noir. Touche-le ou prends-le en main : il s'éclaire. Cela use la batterie : le mode s'arrête seul à 15 %."] };
  function carte() {
    var r = R();
    return '<section class="carte mo-carte"><h2>Mode outils</h2><p class="doux">Un écran sombre avec seulement tes outils préférés. Ce que tu avais commencé t\'attend.</p><div class="mo-facons" role="group" aria-label="Façon d\'afficher">' + Object.keys(FACONS).map(function (k) { return '<button type="button" class="bouton ' + (r.facon === k ? "" : "discret") + '" data-mode="facon" data-v="' + k + '" aria-pressed="' + (r.facon === k) + '">' + FACONS[k][0] + '</button>'; }).join("") + '</div><p class="doux">' + FACONS[r.facon][1] + '</p>' +
      (r.facon === "toujours" ? '<label class="champ">Lumière en sourdine<input type="range" id="mo-lum" min="5" max="120" value="' + r.sourdine + '"></label>' : "") + '<button type="button" class="bouton principal large" data-mode="lancer">Lancer le mode outils</button><p class="doux">Par-dessus l\'écran verrouillé, seuls les outils s\'ouvrent. Tes tâches, tes messages et les outils qui gardent tes informations demandent toujours ton code.</p></section>';
  }
  var avant = I.PAGES.outils;
  I.PAGES.outils = function () { return avant.apply(this, arguments) + carte(); };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-mode]"); if (!b) return; var a = b.getAttribute("data-mode");
    if (a === "facon") { R().facon = b.getAttribute("data-v"); I.sauver(); I.rafraichir(); }
    else if (a === "lancer") { R().actif = true; I.sauver(); montrer(true); }
    else if (a === "revenir") montrer(true);
  });
  document.addEventListener("input", function (e) { if (e.target.id === "mo-lum") { R().sourdine = +e.target.value; I.sauver(); } });
  // ---------- Suivre la navigation ----------
  function suivre() {
    var r = R(), b = document.getElementById("mo-retour"), c = I.courant().page, ici = r.actif && !voile && /^op_/.test(c);
    if (ici && !b) { b = document.createElement("button"); b.id = "mo-retour"; b.type = "button"; b.setAttribute("data-mode", "revenir"); b.textContent = "Mes cartouches"; document.body.appendChild(b); } else if (!ici && b) b.remove();
    regler();
  }
  new MutationObserver(suivre).observe(document.getElementById("ecran"), { childList: true });
  new MutationObserver(suivre).observe(document.body, { childList: true });
  var retour = App.retour;
  App.retour = function () {
    if (voile) { if (choix) { choix = false; I.sauver(); dessiner(); eveiller(); } else quitter(); return true; }
    if (R().actif && /^op_/.test(I.courant().page) && document.getElementById("fenetre").hidden) return montrer(true);
    return retour();
  };
  document.addEventListener("visibilitychange", function () { if (document.hidden) memoriser(); else if (R().actif && voile) { dessiner(); eveiller(); } });
  setInterval(memoriser, 4000);
  // Prendre le téléphone en main : il s'éclaire.
  window.addEventListener("devicemotion", function (e) {
    if (!voile || reveil) return; var a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    if (dernierMvt && Math.abs(a.x - dernierMvt.x) + Math.abs(a.y - dernierMvt.y) + Math.abs(a.z - dernierMvt.z) > 2.2) { if (++grave > 2) { grave = 0; eveiller(); } } else if (grave) grave -= .2;
    dernierMvt = { x: a.x, y: a.y, z: a.z };
  });
  window.MODE_OUTILS = {
    /** Appelé par le téléphone quand l'écran s'éteint : les cartouches se mettent en place, sauf si un outil est ouvert. */
    veille: function () { memoriser(); if (!R().actif) return false; if (!voile && !/^op_/.test(I.courant().page)) montrer(false); regler(); return true; },
    montrer: montrer, cacher: cacher, quitter: quitter, ouvert: function () { return !!voile; }, reglages: R, memoriser: memoriser, prives: PRIVES
  };
  if (I.courant().page === "outils") I.rafraichir();
  if (R().actif) montrer(true); else regler();
})();
