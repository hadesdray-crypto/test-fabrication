/* Super Papa : la boîte à outils étendue (30 outils). Charger après outils-donnees.js et app.js.
   Données dans D().outilsPlus. Fonctions du téléphone toutes facultatives (window.Natif peut manquer). */
(function () {
  "use strict";
  if (!window.App || !App._interne) return;
  var I = App._interne, esc = I.esc, PAGES = I.PAGES, APRES = I.APRES;
  var DON = window.OUTILS_DONNEES || { pictos: [], onu: [], codes: [], verif: "" };
  var N = window.Natif || null;
  var OUTILS = [], PAR_ID = {}, E = {}, racine = null, courantOutil = null, arrets = [];

  // ---------- Données gardées ----------
  function D() {
    var d = I.D(); if (!d.outilsPlus) d.outilsPlus = {};
    var o = d.outilsPlus;
    ["fav", "lots", "departs", "heures", "morceaux", "calcH"].forEach(function (k) { if (!o[k]) o[k] = []; });
    if (!o.etalon) o.etalon = {};
    if (!o.calcM) o.calcM = 0;
    return o;
  }
  function sauver() { I.sauver(); }

  // ---------- Petites fonctions ----------
  function q(s) { return racine ? racine.querySelector(s) : null; }
  function qq(s) { return racine ? Array.prototype.slice.call(racine.querySelectorAll(s)) : []; }
  function el(n) { return document.getElementById("op-" + n); }
  function v(n, def) { var e = el(n); if (e) return e.type === "checkbox" ? e.checked : e.value; return E[cle(n)] !== undefined ? E[cle(n)] : def; }
  function cle(n) { return courantOutil + "." + n; }
  function lu(n, def) { return E[cle(n)] !== undefined ? E[cle(n)] : def; }
  function mettre(n, val) { E[cle(n)] = val; var e = el(n); if (e) e.value = val; }
  function nombre(s) { var t = String(s == null ? "" : s).replace(/[\s\u00a0\u202f]/g, "").replace(",", "."); if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(t)) return NaN; return parseFloat(t); }
  function nb(n) { return nombre(v(n, "")); }
  function pos() { for (var i = 0; i < arguments.length; i++) if (!(arguments[i] > 0)) return false; return true; }
  function fmt(x, d) { if (!isFinite(x)) return "trop grand"; if (Math.abs(x) >= 1e15) return x.toExponential(4).replace(".", ","); return (Math.round(x * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d)).toLocaleString("fr-FR", { maximumFractionDigits: d == null ? 2 : d }); }
  function eur(x) { return isFinite(x) ? x.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €" : "trop grand"; }
  function duree(min) { var s = min < 0 ? "-" : ""; min = Math.round(Math.abs(min)); return s + Math.floor(min / 60) + " h " + I.pad(min % 60); }
  function chrono(sec) { var s = sec < 0 ? "-" : ""; sec = Math.round(Math.abs(sec)); return s + Math.floor(sec / 60) + ":" + I.pad(sec % 60); }
  function champ(label, n, def, extra) { return '<label class="champ">' + esc(label) + '<input id="op-' + n + '" value="' + esc(lu(n, def == null ? "" : def)) + '" ' + (extra == null ? 'inputmode="decimal" autocomplete="off"' : extra) + '></label>'; }
  function texte(label, n, def, extra) { return champ(label, n, def, 'autocomplete="off" ' + (extra || 'maxlength="80"')); }
  function zone(label, n, def) { return '<label class="champ">' + esc(label) + '<textarea id="op-' + n + '" maxlength="3000">' + esc(lu(n, def || "")) + '</textarea></label>'; }
  function choix(label, n, opts, def) { var c = String(lu(n, def == null ? opts[0][0] : def)); return '<label class="champ">' + esc(label) + '<select id="op-' + n + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === c ? " selected" : "") + '>' + esc(o[1]) + '</option>'; }).join("") + '</select></label>'; }
  function segments(n, opts, def) { var c = lu(n, def || opts[0][0]); return '<div class="segments op-seg">' + opts.map(function (o) { return '<button type="button" data-op="seg" data-n="' + n + '" data-v="' + o[0] + '" class="' + (c === o[0] ? "actif" : "") + '" aria-pressed="' + (c === o[0]) + '">' + esc(o[1]) + '</button>'; }).join("") + '</div>'; }
  function deux() { return '<div class="ligne-champs">' + Array.prototype.join.call(arguments, "") + '</div>'; }
  function bouton(op, lib, classe, attrs) { return '<button type="button" class="bouton ' + (classe || "") + '" data-op="' + op + '" ' + (attrs || "") + '>' + esc(lib) + '</button>'; }
  function boutons() { return '<div class="boutons">' + Array.prototype.join.call(arguments, "") + '</div>'; }
  function carte(h, classe) { return '<div class="carte ' + (classe || "") + '">' + h + '</div>'; }
  function res(n) { return '<div id="op-' + (n || "res") + '" class="carte accent op-res" aria-live="polite"></div>'; }
  function dire(h, n) { var e = el(n || "res"); if (e) e.innerHTML = h; }
  function grand(t, s) { return '<div class="op-grand">' + esc(t) + '</div>' + (s ? '<p class="doux">' + esc(s) + '</p>' : ""); }
  function paires(l) { return '<dl class="op-paires">' + l.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join("") + '</dl>'; }
  var VIDE = '<p class="doux">Remplis les cases avec des nombres positifs.</p>';
  function arreterTout() { var l = arrets; arrets = []; l.forEach(function (f) { try { f(); } catch (e) { } }); }
  function alArret(f) { arrets.push(f); }
  function chaque(ms, f) { var t = setInterval(f, ms); alArret(function () { clearInterval(t); }); return t; }
  function ecouter(cible, type, f) { cible.addEventListener(type, f); alArret(function () { cible.removeEventListener(type, f); }); }
  function confirmer(titre, texteC, fait) { confirmation = fait; I.ouvrirFenetre(titre, '<p>' + esc(texteC) + '</p>', '<button class="bouton discret" data-act="fermer">Annuler</button><button class="bouton danger" data-op="confirmer">Supprimer</button>'); }
  var confirmation = null;

  // ---------- Sources ----------
  var J = "https://www.jurion.fanc.fgov.be/jurdb-consult/plainWettekstServlet?lang=fr&wettekstId=";
  var SRC = {
    adrA: ["ADR 2013, tableau A (texte publié par l'agence fédérale belge de contrôle nucléaire)", J + "17585"],
    adrC: ["ADR 2013, 5.3.2.3 : sens des numéros de danger (même agence)", J + "17764"],
    adrP: ["ADR 2013, chapitre 5.3 : panneaux orange (même agence)", J + "17752"],
    inrsAdr: ["INRS ED 6134 : le transport des marchandises dangereuses (novembre 2025)", "https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-6134.pdf"],
    clpAff: ["INRS A 746 : les 9 pictogrammes de danger", "https://www.inrs.fr/dam/jcr:6cd52c0c-0893-413d-a5d1-e99f1097ccee/A746.pdf"],
    clpDec: ["INRS : décoder les étiquettes", "https://www.inrs.fr/default/dms/inrs/PDF/clp-decoder-etiquettes/CLP-decoder-etiquettes.pdf"],
    clpMem: ["INRS ED 6207 : mémento du règlement CLP", "https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-6207.pdf"],
    clpUE: ["Règlement européen CE 1272/2008 (CLP), EUR-Lex", "https://eur-lex.europa.eu/legal-content/FR/ALL/?uri=cellar:6bf54b59-7673-461b-b8e1-f24c545cbd3c"],
    s6015: ["INRS ED 6015 : stockage des produits chimiques au laboratoire", "https://www.inrs.fr/dam/jcr:df9ef12e-01b1-48be-a49d-78d611cfafc0/ed6015.pdf"],
    s6455: ["INRS ED 6455 : bien stocker les produits chimiques", "https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-6455.pdf"],
    s753: ["INRS ED 753 : stockage et transfert des produits dangereux", "https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-753.pdf"],
    s2162: ["INRS ND 2162 : stockage des peroxydes", "https://www.inrs.fr/dam/inrs/CataloguePapier/HST/TI-ND-2162.pdf"],
    urg: ["INRS : mesures d'urgence face au risque chimique", "https://www.inrs.fr/risques/chimiques/mesures-urgence.html"],
    ft18: ["INRS fiche toxicologique 18 : conduite en cas de déversement (acétate d'éthyle)", "https://www.inrs.fr/publications/bdd/fichetox/fiche.html?refINRS=FICHETOX_18&section=recommandations"],
    num: ["Ministère de l'Intérieur : numéros d'urgence", "https://www.masecurite.interieur.gouv.fr/fr/fiches-pratiques/famille-et-aides-aux-victimes/numeros-utiles-nationaux"],
    orfila: ["INRS ED 6197 : numéro ORFILA des centres antipoison", "https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-6197.pdf"],
    cap: ["Centres antipoison : numéros par ville", "https://centres-antipoison.net/"],
    reg: ["Légifrance : arrêté du 31 mai 2021 (registre des déchets)", "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000043884563"],
    track: ["Service public : suivi des déchets dangereux (Trackdéchets)", "https://entreprendre.service-public.gouv.fr/vosdroits/R66705"],
    bruit: ["Légifrance : Code du travail, article R4431-2 (bruit)", "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000018530386"],
    tva: ["Ministère de l'Économie : les taux de TVA", "https://www.economie.gouv.fr/entreprises/gerer-sa-fiscalite-et-ses-impots/autres-impots-et-taxes/entreprises-ce-que-vous-devez-savoir-sur-la-tva"],
    lafarge: ["Lafarge : dosages par sac de ciment", "https://www.lafarge.fr/sites/france/files/docs/lafarge_fiche_produit_classic_ecoplanet_a4_06-24.pdf"],
    vicat: ["Vicat : dosages par sac de ciment", "https://www.vicat.fr/sites/default/files/2025-11/Fiche%20produit%20Performat%202025-10.pdf"],
    vicatB: ["Vicat : béton prêt à gâcher dosé à 350 (rendement)", "https://www.vpi.vicat.fr/content/download/11501/96937/version/9/file/FT+BETON+PRO+350+_+06.2023.pdf"],
    vicatM: ["Vicat : mortier prêt à gâcher (consommation)", "https://www.vpi.vicat.fr/content/download/11500/96933/version/8/file/FT+MORTIER+PRO+300+_+06.2023.pdf"],
    fischer: ["Fischer : cheville universelle DuoPower (cotes du fabricant)", "https://www.fischer.fr/fr-fr/produits/fixations-courantes/chevilles-en-nylon/cheville-universelle-duopower"],
    iso7810: ["ISO 7810 : format des cartes bancaires", "https://www.iso.org/standard/31432.html"],
    iso216: ["ISO 216 : formats de papier, dont le A4", "https://www.iso.org/standard/36631.html"]
  };
  function sources() {
    return '<details class="carte op-sources"><summary>Sources, vérifiées le ' + esc(DON.verif) + '</summary>' + Array.prototype.map.call(arguments, function (k) { return '<a href="' + esc(SRC[k][1]) + '" target="_blank" rel="noopener">' + esc(SRC[k][0]) + '</a>'; }).join("") + '</details>';
  }
  var RAPPEL = '<div class="carte op-alerte"><p><b>La fiche de données de sécurité du produit et le conseiller à la sécurité de ton entreprise passent avant l\'appli.</b></p></div>';

  // ---------- Fichiers ----------
  function base64(u) { var s = "", i; for (i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  function lienTelecharge(nom, blob) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  function enregistrerBinaire(nom, octets, type) {
    if (window.Natif && window.Natif.enregistrerBinaire) window.Natif.enregistrerBinaire(nom, base64(octets), type);
    else if (window.Natif) I.toast("Cette version de l'appli ne sait pas encore enregistrer ce type de fichier. Mets l'appli à jour.");
    else { lienTelecharge(nom, new Blob([octets], { type: type })); I.toast("Fichier prêt : " + nom); }
  }
  function csv(nom, lignes) {
    var t = "\ufeff" + lignes.map(function (l) { return l.map(function (c) { var s = String(c == null ? "" : c); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
    if (N && N.enregistrerFichier) N.enregistrerFichier(nom, t, "text/csv"); else lienTelecharge(nom, new Blob([t], { type: "text/csv" }));
  }
  var scripts = {};
  function charger(fichier, global) {
    if (window[global]) return Promise.resolve(window[global]);
    if (!scripts[fichier]) scripts[fichier] = new Promise(function (ok, non) {
      var s = document.createElement("script"); s.src = "lib/" + fichier;
      s.onload = function () { ok(window[global]); }; s.onerror = function () { scripts[fichier] = null; s.remove(); non(new Error("chargement")); };
      document.head.appendChild(s);
    });
    return scripts[fichier];
  }

  // ---------- PDF ----------
  function propre(s) { return String(s == null ? "" : s).replace(/[\u202f\u00a0\t]/g, " ").replace(/\u2212/g, "-").replace(/[^\n\x20-\x7e\u00a1-\u00ff€’‘“”œŒ…–—•]/g, "?"); }
  function pdfTexte(fabriquer) {
    return charger("pdf-lib.min.js", "PDFLib").then(function (L) {
      return L.PDFDocument.create().then(function (doc) {
        return Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold)]).then(function (f) {
          var W = 595.28, H = 841.89, M = 42, page = null, y = 0;
          function neuve() { page = doc.addPage([W, H]); y = H - M; }
          function place(h) { if (!page || y - h < M) neuve(); }
          function ecrire(t, taille, gras) {
            var police = f[gras ? 1 : 0]; taille = taille || 11;
            propre(t).split("\n").forEach(function (para) {
              var ligne = "";
              function poser() { place(taille * 1.4); y -= taille * 1.4; page.drawText(ligne, { x: M, y: y, size: taille, font: police }); ligne = ""; }
              para.split(" ").forEach(function (mot) {
                while (police.widthOfTextAtSize(mot, taille) > W - 2 * M) { var k = mot.length - 1; while (k > 1 && police.widthOfTextAtSize(mot.slice(0, k), taille) > W - 2 * M) k--; if (ligne) poser(); ligne = mot.slice(0, k); poser(); mot = mot.slice(k); }
                var essai = ligne ? ligne + " " + mot : mot;
                if (police.widthOfTextAtSize(essai, taille) > W - 2 * M) { poser(); ligne = mot; } else ligne = essai;
              });
              poser();
            });
          }
          function image(url, maxW, maxH) {
            return (/^data:image\/png/.test(url) ? doc.embedPng(url) : doc.embedJpg(url)).then(function (im) {
              var k = Math.min(maxW / im.width, maxH / im.height, 1), w = im.width * k, h = im.height * k;
              place(h + 8); y -= h + 8; page.drawImage(im, { x: M, y: y, width: w, height: h });
            });
          }
          neuve();
          return Promise.resolve(fabriquer({ ecrire: ecrire, image: image, saut: function () { y -= 8; } })).then(function () { return doc.save(); });
        });
      });
    });
  }
  function exporterPdf(nom, fabriquer) {
    I.toast("Préparation du PDF…");
    return pdfTexte(fabriquer).then(function (o) { window.__dernierPdf = o; enregistrerBinaire(nom, o, "application/pdf"); }).catch(function () { I.toast("Le PDF n'a pas pu être créé."); });
  }

  // ---------- Images ----------
  function lireImage(fichier, max) {
    return new Promise(function (ok, non) {
      var url = URL.createObjectURL(fichier), im = new Image();
      im.onload = function () {
        var k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c);
      };
      im.onerror = function () { URL.revokeObjectURL(url); non(new Error("image")); };
      im.src = url;
    });
  }
  function entreePhoto(n, lib) { return '<label class="bouton second op-fichier">' + esc(lib) + '<input type="file" id="op-' + n + '" accept="image/*" capture="environment" data-fichier="1"></label>'; }
  // Toucher une photo pour poser des points, les glisser pour ajuster ; loupe pendant le geste.
  function pointeur(canvas, source, points, max, dessiner, change) {
    var ctx = canvas.getContext("2d"), pris = -1;
    canvas.width = source.width; canvas.height = source.height;
    function echelle() { return canvas.width / (canvas.getBoundingClientRect().width || canvas.width); }
    function peindre(loupe) {
      ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(source, 0, 0);
      var k = echelle(); if (dessiner) dessiner(ctx, k);
      points.forEach(function (p, i) { ctx.lineWidth = 2 * k; ctx.strokeStyle = "#fff"; ctx.fillStyle = "rgba(220,30,30,.35)"; ctx.beginPath(); ctx.arc(p.x, p.y, 11 * k, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.font = "bold " + 13 * k + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(i + 1), p.x, p.y); });
      if (loupe) {
        var r = 50 * k, x = loupe.x < canvas.width / 2 ? canvas.width - r - 4 * k : r + 4 * k, y = r + 4 * k;
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.fillStyle = "#000"; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        ctx.drawImage(source, loupe.x - r / 3, loupe.y - r / 3, 2 * r / 3, 2 * r / 3, x - r, y - r, 2 * r, 2 * r); ctx.restore();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.moveTo(x - 12 * k, y); ctx.lineTo(x + 12 * k, y); ctx.moveTo(x, y - 12 * k); ctx.lineTo(x, y + 12 * k); ctx.stroke();
      }
    }
    function ou(e) { var b = canvas.getBoundingClientRect(); return { x: Math.max(0, Math.min(canvas.width, (e.clientX - b.left) * canvas.width / b.width)), y: Math.max(0, Math.min(canvas.height, (e.clientY - b.top) * canvas.height / b.height)) }; }
    canvas.onpointerdown = function (e) {
      var p = ou(e), k = echelle(), best = 30 * k; pris = -1;
      points.forEach(function (a, i) { var d = Math.hypot(a.x - p.x, a.y - p.y); if (d < best) { best = d; pris = i; } });
      if (pris < 0 && points.length < max) { points.push(p); pris = points.length - 1; }
      if (pris < 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (x) { }
      e.preventDefault(); peindre(points[pris]); change();
    };
    canvas.onpointermove = function (e) { if (pris < 0) return; points[pris] = ou(e); peindre(points[pris]); change(); };
    canvas.onpointerup = canvas.onpointercancel = function () { pris = -1; peindre(); change(); };
    setTimeout(function () { peindre(); }, 0);
    return peindre;
  }
  function resoudre(M) {
    var n = M.length, i, j, k;
    for (i = 0; i < n; i++) {
      var p = i; for (j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      var t = M[i]; M[i] = M[p]; M[p] = t; if (Math.abs(M[i][i]) < 1e-10) return null;
      for (j = i + 1; j < n; j++) { var f = M[j][i] / M[i][i]; for (k = i; k <= n; k++) M[j][k] -= f * M[i][k]; }
    }
    var x = [];
    for (i = n - 1; i >= 0; i--) { var s = M[i][n]; for (j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  function homographie(de, vers) {
    var M = [];
    for (var i = 0; i < 4; i++) { var x = de[i].x, y = de[i].y, X = vers[i].x, Y = vers[i].y; M.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X]); M.push([0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]); }
    var h = resoudre(M); if (!h) return null; h.push(1); return h;
  }
  function projeter(h, p) { var w = h[6] * p.x + h[7] * p.y + h[8]; return { x: (h[0] * p.x + h[1] * p.y + h[2]) / w, y: (h[3] * p.x + h[4] * p.y + h[5]) / w }; }
  function redresser(source, coins, larg, haut) {
    var h = homographie([{ x: 0, y: 0 }, { x: larg, y: 0 }, { x: larg, y: haut }, { x: 0, y: haut }], coins); if (!h) return null;
    var W = source.width, H = source.height, s = source.getContext("2d").getImageData(0, 0, W, H).data;
    var c = document.createElement("canvas"); c.width = larg; c.height = haut; var cx = c.getContext("2d"), im = cx.createImageData(larg, haut), d = im.data, i = 0;
    for (var y = 0; y < haut; y++) for (var x = 0; x < larg; x++, i += 4) {
      var p = projeter(h, { x: x + 0.5, y: y + 0.5 }), px = Math.max(0, Math.min(W - 1.001, p.x - 0.5)), py = Math.max(0, Math.min(H - 1.001, p.y - 0.5)), x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, a = (y0 * W + x0) * 4, b = a + 4, e = a + W * 4, f = e + 4;
      for (var k = 0; k < 3; k++) d[i + k] = (s[a + k] * (1 - fx) + s[b + k] * fx) * (1 - fy) + (s[e + k] * (1 - fx) + s[f + k] * fx) * fy;
      d[i + 3] = 255;
    }
    cx.putImageData(im, 0, 0); return c;
  }
  function filtrer(source, mode) {
    var W = source.width, H = source.height, c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d"); x.drawImage(source, 0, 0);
    var im = x.getImageData(0, 0, W, H), d = im.data, i, n = W * H;
    if (mode === "couleur") { for (i = 0; i < d.length; i += 4) for (var k = 0; k < 3; k++) d[i + k] = (d[i + k] - 128) * 1.3 + 140; }
    else {
      var g = new Float64Array(n); for (i = 0; i < n; i++) g[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2];
      if (mode === "gris") { for (i = 0; i < n; i++) d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = (g[i] - 128) * 1.4 + 140; }
      else {
        var S = new Float64Array((W + 1) * (H + 1)), y, px, r = Math.max(8, Math.round(W / 40));
        for (y = 0; y < H; y++) { var t = 0; for (px = 0; px < W; px++) { t += g[y * W + px]; S[(y + 1) * (W + 1) + px + 1] = S[y * (W + 1) + px + 1] + t; } }
        for (y = 0; y < H; y++) for (px = 0; px < W; px++) {
          var x0 = Math.max(0, px - r), x1 = Math.min(W, px + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
          var moy = (S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
          i = y * W + px; d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = g[i] < moy * 0.86 ? 20 : 255;
        }
      }
    }
    x.putImageData(im, 0, 0); return c;
  }
  // Caméra en direct (repli : photo)
  function camera(video, pret, rate) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { rate(); return; }
    var mort = false; alArret(function () { mort = true; });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false }).then(function (flux) {
      var couper = function () { flux.getTracks().forEach(function (t) { t.stop(); }); video.srcObject = null; };
      if (mort || !document.contains(video)) { couper(); return; }
      alArret(couper); video.srcObject = flux; video.hidden = false; var p = video.play(); if (p && p.catch) p.catch(function () { }); if (pret) pret(flux);
    }).catch(function () { if (!mort) rate(); });
  }
  var PAS_DIRECT = "La caméra en direct n'est pas disponible dans cette version de l'appli, ou tu l'as refusée. Utilise le bouton photo.";

  // ---------- Enregistrement d'un outil ----------
  function outil(o) { OUTILS.push(o); PAR_ID[o.id] = o; }
  var G = { produits: "Produits et déchets", travail: "Au travail", brico: "Bricolage", jours: "Tous les jours" };
  function dessinEtoile(o) { var f = D().fav.indexOf(o.id) >= 0; return bouton("favori", f ? "Retirer des favoris" : "Mettre en favori", "discret op-fav", 'data-id="' + o.id + '" aria-pressed="' + f + '"'); }
  function page(o) {
    return function (p) {
      courantOutil = o.id;
      var h = I.entete("Outils", o.titre, { sous: esc(o.sous) });
      return h + '<div id="op-racine" data-outil="' + o.id + '">' + o.html(p || {}) + dessinEtoile(o) + '</div>';
    };
  }
  function apres(o) {
    return function (p) {
      arreterTout(); courantOutil = o.id; racine = document.getElementById("op-racine");
      var on = document.querySelectorAll(".onglet"); Array.prototype.forEach.call(on, function (b) { var a = b.getAttribute("data-onglet") === "outils"; b.classList.toggle("actif", a); b.setAttribute("aria-current", a ? "page" : "false"); });
      if (o.init) o.init(p || {});
      if (o.maj) o.maj();
    };
  }

  // ================= PRODUITS ET DÉCHETS =================
  var CODE = {}; DON.codes.forEach(function (c) { CODE[c[0]] = c[1]; });
  var CHIFFRE = { "2": "gaz qui s'échappe", "3": "inflammable (liquide ou gaz)", "4": "solide inflammable", "5": "comburant (attise le feu)", "6": "toxique ou infectieux", "7": "radioactif", "8": "corrosif", "9": "réaction violente possible" };
  function codesDe(o) { return o[3].split(";").map(function (x) { var p = x.split(":"); return { groupe: p[0], code: p[1] }; }); }
  function plaque(code, onu) { return '<div class="op-plaque" role="img" aria-label="Panneau orange ' + esc(code) + ' sur ' + esc(onu) + '"><b>' + esc(code) + '</b><b>' + esc(onu) + '</b></div>'; }
  function sensCode(c) {
    if (!CODE[c]) return "";
    var ch = c.replace("X", "").split("").map(function (x, i) { return x === "0" || x === "2" && i > 0 ? "" : x + " : " + CHIFFRE[x]; }).filter(Boolean);
    return '<p><b>' + esc(c) + '</b> : ' + esc(CODE[c]) + '.</p>' + (c.charAt(0) === "X" ? '<p><b>Le X veut dire : réaction dangereuse avec l\'eau.</b> Ne mets pas d\'eau sans l\'avis d\'un spécialiste.</p>' : "") + (ch.length ? '<p class="doux">Chiffres : ' + esc(ch.filter(function (x, i) { return ch.indexOf(x) === i; }).join(" ; ")) + '.</p>' : "");
  }
  outil({ id: "adr", groupe: "produits", titre: "Codes de danger", sous: "Panneau orange et numéros ONU", ic: "ic-loupe", mots: "adr onu kemler transport matiere dangereuse plaque",
    html: function () {
      return RAPPEL + texte("Numéro ONU ou nom du produit", "rech", "", 'maxlength="40" placeholder="Exemple : 1203 ou acétone"') + '<div id="op-res" class="op-liste" aria-live="polite"></div>' +
        texte("Ou lire le numéro du haut du panneau (danger)", "code", "", 'maxlength="4" placeholder="Exemple : 33 ou X423"') + res("sens") +
        carte('<h3>Lire un panneau orange</h3><p>En haut : le numéro de danger. En bas : le numéro ONU, qui désigne la matière.</p><p class="doux">Un chiffre doublé veut dire un danger plus fort. Certaines combinaisons ont leur propre sens : regarde la signification complète.</p>') +
        carte('<h3>Cette liste n\'est pas complète</h3><p class="doux">Elle contient ' + DON.onu.length + ' numéros courants, relevés dans l\'édition 2013 de l\'ADR. L\'édition en vigueur est plus récente : vérifie toujours. Pour un autre produit : rubrique 14 de la fiche de données de sécurité, document de transport, tableau A de l\'ADR en vigueur, ou ton conseiller à la sécurité.</p>') +
        sources("adrA", "adrC", "adrP", "inrsAdr");
    },
    maj: function () {
      var t = plat(v("rech", "")).replace(/^\s*(onu|un)\s*/, "").trim(), l = [];
      if (t) l = DON.onu.filter(function (o) { return /^\d+$/.test(t) ? o[0].indexOf(t) === 0 : plat(o[1]).indexOf(t) >= 0; });
      dire(!t ? '<p class="doux">Tape un numéro ou un nom.</p>' : !l.length ? carte('<p>Pas dans la liste de l\'appli. Cela ne veut pas dire que le produit est sans danger : regarde la rubrique 14 de sa fiche de données de sécurité.</p>') : l.slice(0, 12).map(function (o) {
        var cs = codesDe(o), avec = cs.filter(function (c) { return c.code; });
        var h = '<h3>ONU ' + esc(o[0]) + ' · ' + esc(o[1]) + '</h3><p class="doux">Classe ' + esc(o[2]) + '</p>';
        if (!avec.length) h += '<p>Pas de numéro de danger pour cette matière dans le tableau A : panneau avec numéro non prévu en citerne ou en vrac.</p>';
        else {
          var vus = [];
          avec.forEach(function (c) { if (c.code.indexOf(" ou ") < 0 && vus.indexOf(c.code) < 0) vus.push(c.code); });
          h += '<p>' + cs.map(function (c) { return (c.groupe ? "Groupe d'emballage " + c.groupe + " : " : "Numéro de danger : ") + (c.code || "aucun"); }).map(esc).join("<br>") + '</p>';
          if (o[0] === "2031") vus = ["885", "85", "80"];
          h += vus.map(function (c) { return plaque(c, o[0]) + sensCode(c); }).join("");
        }
        return carte(h);
      }).join("") + (l.length > 12 ? '<p class="doux">' + l.length + ' résultats : précise ta recherche.</p>' : ""));
      var c = String(v("code", "")).toUpperCase().replace(/\s/g, "");
      dire(!c ? '<p class="doux">Le sens du numéro apparaîtra ici.</p>' : CODE[c] ? sensCode(c) : '<p>Ce numéro n\'est pas dans la liste officielle relevée. Vérifie la lecture du panneau.</p>', "sens");
    } });

  outil({ id: "clp", groupe: "produits", titre: "Pictogrammes de danger", sous: "Les 9 losanges des étiquettes", ic: "ic2-papillon", mots: "clp sgh etiquette produit chimique toxique corrosif inflammable",
    html: function () {
      return RAPPEL + DON.pictos.map(function (p) {
        return carte('<div class="op-picto"><div class="op-losange" role="img" aria-label="' + esc(p.nom) + '">' + p.svg + '</div><div><h3>' + esc(p.nom) + '</h3><p class="doux">' + esc(p.code + " · " + p.court) + '</p></div></div><p>' + esc(p.sens.join(" ")) + '</p><p><b>Se protéger :</b> ' + esc(p.prot.join(" ")) + '</p>');
      }).join("") + carte('<p>Les pictogrammes ne disent pas tout : lis les phrases de l\'étiquette et la fiche de données de sécurité (rubrique 8 pour les protections).</p>') + sources("clpAff", "clpDec", "clpMem", "clpUE", "s6015");
    } });

  var FAM = [["infl", "Inflammables", 1], ["comb", "Comburants", 1], ["acide", "Acides", 0], ["base", "Bases", 0], ["tox", "Très toxiques, cancérogènes (CMR)", 0], ["hydro", "Dégagent un gaz avec l'eau", 1], ["pyro", "Pyrophoriques et auto-échauffants", 1], ["perox", "Peroxydes organiques", 1], ["explo", "Explosibles et autoréactifs", 1], ["gaz", "Gaz sous pression", 1], ["brule", "Carton, bois, chiffons", 0]];
  // Chaque case vient d'une règle écrite par l'INRS ; rien n'est déclaré « compatible ».
  function verdict(a, b) {
    var x = FAM[a][0], y = FAM[b][0];
    function paire(u, w) { return (x === u && y === w) || (x === w && y === u); }
    function a1(u) { return x === u || y === u; }
    if (a === b) return x === "explo" || x === "pyro" ? [2, "Même famille : les isoler aussi les uns des autres."] : [0, "Même famille : pas forcément compatibles. Lis la rubrique 10 de chaque fiche de données de sécurité."];
    if (paire("acide", "base")) return [3, "Jamais ensemble : réaction violente entre acides et bases. Bacs de rétention séparés."];
    if (a1("comb") && (a1("infl") || a1("brule") || a1("pyro") || a1("perox"))) return [3, "Jamais ensemble : un comburant attise le feu de tout ce qui brûle."];
    if (a1("perox") && (a1("infl") || a1("brule") || a1("acide") || a1("base"))) return [3, "Jamais ensemble : les peroxydes se gardent loin de tout ce qui brûle, des acides et des bases."];
    if (a1("hydro") && (a1("acide") || a1("base"))) return [3, "Jamais ensemble : ces produits ne doivent pas toucher l'eau, donc pas non plus les solutions aqueuses."];
    if (x === "brule" || y === "brule") { var autre = x === "brule" ? b : a; return FAM[autre][2] ? [2, "Séparer : produit à danger d'incendie ou d'explosion, à isoler."] : [0, "Pas de règle précise relevée : lis la rubrique 7 et 10 de la fiche de données de sécurité."]; }
    if (FAM[a][2] || FAM[b][2]) return [2, "Séparer : un produit à danger physique (feu, explosion, gaz) s'isole des autres produits."];
    if (a1("tox")) return [2, "Séparer : les très toxiques et CMR vont dans une enceinte dédiée, sur rétention."];
    return [0, "Pas de règle précise relevée : lis la fiche de données de sécurité."];
  }
  var MOTIF = ["?", "", "S", "X"];
  outil({ id: "stock", groupe: "produits", titre: "Stocker ensemble ?", sous: "Compatibilité par familles", ic: "ic2-puzzle", mots: "stockage compatibilite incompatible acide base comburant inflammable",
    html: function () {
      var opts = FAM.map(function (f, i) { return [String(i), f[1]]; });
      return RAPPEL + choix("Premier produit", "fa", opts, "2") + choix("Deuxième produit", "fb", opts, "3") + res() +
        carte('<h3>Tableau complet</h3><p class="doux"><b>X</b> jamais ensemble · <b>S</b> séparer · <b>?</b> vérifier la fiche. Aucune case ne garantit que deux produits sont compatibles. Fais glisser le tableau de côté.</p><div class="op-defile"><table class="op-matrice"><tr><th></th>' + FAM.map(function (f, i) { return '<th>' + (i + 1) + '</th>'; }).join("") + '</tr>' + FAM.map(function (f, i) { return '<tr><th scope="row">' + (i + 1) + '. ' + esc(f[1]) + '</th>' + FAM.map(function (g, j) { var r = verdict(i, j); return '<td class="op-v' + r[0] + '">' + MOTIF[r[0]] + '</td>'; }).join("") + '</tr>'; }).join("") + '</table></div>') +
        carte('<h3>Règles de base</h3><ul class="op-puces"><li>Pas de produit sans sa fiche de données de sécurité et son étiquette.</li><li>Incompatibles : séparation réelle, bacs de rétention distincts, jamais l\'un au-dessus de l\'autre.</li><li>Inflammables : à part, enceinte ventilée.</li><li>Bouteilles de gaz : debout, attachées, de préférence dehors.</li><li>Les déchets suivent les mêmes règles que les produits neufs.</li></ul>') +
        sources("s6015", "s6455", "s753", "s2162", "clpMem");
    },
    maj: function () { var a = +v("fa", "2"), b = +v("fb", "3"), r = verdict(a, b); var z = el("res"); if (z) z.className = "carte accent op-res op-bord" + r[0]; dire('<div class="op-grand">' + ["À vérifier", "", "À séparer", "Jamais ensemble"][r[0]] + '</div><p>' + esc(r[1]) + '</p>'); } });

  var UNITES_DECHET = [["kg", "kg"], ["t", "tonnes"], ["L", "litres"], ["m3", "m³"], ["unités", "unités"]];
  function lotParId(i) { return D().lots.filter(function (x) { return x.id === i; })[0]; }
  outil({ id: "dechets", groupe: "produits", titre: "Suivi des déchets", sous: "Entrées, départs, destinataires", ic: "ic2-panier", mots: "dechet lot registre bordereau tableur export",
    html: function (p) {
      var o = D(), edit = lu("edit", ""), x = edit ? lotParId(edit) : null;
      var stock = {}; o.lots.forEach(function (l) { if (!l.sortie) stock[l.unite] = (stock[l.unite] || 0) + l.qte; });
      var h = carte('<p>Ce suivi t\'aide à t\'organiser. Il <b>ne remplace pas</b> le registre réglementaire ni le bordereau Trackdéchets, obligatoire pour les déchets dangereux.</p>', "op-alerte");
      h += carte('<h3>En stock</h3><p>' + (Object.keys(stock).length ? Object.keys(stock).map(function (u) { return fmt(stock[u], 3) + " " + (u === "m3" ? "m³" : u); }).map(esc).join(" · ") : "Rien en stock.") + '</p>');
      h += '<div class="form">' + '<h3>' + (x ? "Modifier le lot" : "Nouveau lot") + '</h3>' + texte("Désignation du déchet", "nom") + deux(champ("Quantité", "qte"), choix("Unité", "unite", UNITES_DECHET)) +
        deux(champ("Date d'entrée", "entree", I.aujourdhui(), 'type="date"'), champ("Date de départ", "sortie", "", 'type="date"')) +
        deux(texte("Code déchet (6 chiffres)", "code", "", 'maxlength="10"'), texte("Numéro ONU s'il y en a", "onu", "", 'maxlength="4" inputmode="numeric"')) +
        texte("Destinataire", "dest") + texte("Transporteur", "transp") + texte("Numéro de bordereau", "bsd") +
        boutons(bouton("garder", x ? "Enregistrer" : "Ajouter le lot"), x ? bouton("annuler", "Annuler", "discret") : "") + '</div>';
      h += '<div class="liste">' + (o.lots.length ? o.lots.slice().reverse().map(function (l) { return '<div class="ligne"><div class="corps"><b>' + esc(l.nom) + '</b><span class="doux petit">' + esc(fmt(l.qte, 3) + " " + l.unite + " · entré le " + I.dateCourte(l.entree) + (l.sortie ? " · parti le " + I.dateCourte(l.sortie) : " · en stock") + (l.dest ? " · " + l.dest : "")) + '</span><div class="boutons">' + bouton("modifier", "Modifier", "discret", 'data-id="' + l.id + '"') + bouton("suppr", "Supprimer", "danger", 'data-id="' + l.id + '"') + '</div></div></div>'; }).join("") : '<div class="vide">Aucun lot noté.</div>') + '</div>';
      h += bouton("export", "Exporter vers un tableur", "second plein");
      return h + sources("reg", "track");
    },
    act: {
      garder: function () {
        var nom = String(v("nom", "")).trim(), qte = nb("qte");
        if (!nom || !(qte > 0)) { I.toast("Indique la désignation et une quantité."); return; }
        var ent = v("entree", I.aujourdhui()), sor = v("sortie", "");
        if (sor && ent && sor < ent) { I.toast("La date de départ est avant la date d'entrée."); return; }
        var o = D(), x = lu("edit", "") ? lotParId(lu("edit")) : null;
        if (!x) { x = { id: I.id() }; o.lots.push(x); }
        x.nom = nom; x.qte = qte; x.unite = v("unite", "kg"); x.entree = ent; x.sortie = sor; ["code", "onu", "dest", "transp", "bsd"].forEach(function (k) { x[k] = String(v(k, "")).trim(); });
        sauver(); videLot(); I.rafraichir(); I.toast("Lot enregistré.");
      },
      annuler: function () { videLot(); I.rafraichir(); },
      modifier: function (b) { var x = lotParId(b.getAttribute("data-id")); if (!x) return; videLot(); E[cle("edit")] = x.id; ["nom", "unite", "entree", "sortie", "code", "onu", "dest", "transp", "bsd"].forEach(function (k) { E[cle(k)] = x[k] || ""; }); E[cle("qte")] = String(x.qte).replace(".", ","); I.rafraichir(); window.scrollTo(0, 0); },
      suppr: function (b) { var i = b.getAttribute("data-id"); confirmer("Supprimer ce lot ?", "Il sera retiré du suivi.", function () { var o = D(); o.lots = o.lots.filter(function (x) { return x.id !== i; }); sauver(); videLot(); I.rafraichir(); }); },
      "export": function () {
        if (!D().lots.length) { I.toast("Aucun lot à exporter."); return; }
        csv("suivi-dechets-" + I.aujourdhui() + ".csv", [["Désignation", "Quantité", "Unité", "Entrée", "Départ", "Code déchet", "Numéro ONU", "Destinataire", "Transporteur", "Bordereau"]].concat(D().lots.map(function (l) { return [l.nom, String(l.qte).replace(".", ","), l.unite, l.entree, l.sortie, l.code, l.onu, l.dest, l.transp, l.bsd]; })));
      }
    } });
  function videLot() { ["edit", "nom", "qte", "unite", "entree", "sortie", "code", "onu", "dest", "transp", "bsd"].forEach(function (k) { delete E[cle(k)]; }); }

  function appel(numero, lib, sous) { return '<a class="op-appel" href="tel:' + numero.replace(/\s/g, "") + '"><b>' + esc(numero) + '</b><span>' + esc(lib) + (sous ? " · " + esc(sous) : "") + '</span></a>'; }
  outil({ id: "fuite", groupe: "produits", titre: "Fuite ou déversement", sous: "Les gestes dans l'ordre et les numéros", ic: "ic-pleine1", mots: "urgence accident renverse fuite pompiers samu antipoison",
    html: function () {
      var g = [
        ["Ne fonce pas", "Ne touche pas, ne marche pas dedans, ne respire pas au-dessus. Ta sécurité d'abord."],
        ["Protéger", "Écarte tout le monde de la zone. Déclenche l'alarme si le danger peut s'étendre."],
        ["Alerter", "Appelle les secours internes, puis 18 ou 112. Dis le lieu, le produit (étiquette, panneau orange, sans t'exposer) et le nombre de victimes."],
        ["Couper les causes de feu", "Si c'est sans risque : pas de flamme, pas d'étincelle, moteurs arrêtés. Aère ; coupe le gaz si besoin."],
        ["Secourir", "Produit sur la peau ou dans les yeux : rincer à grande eau au moins 15 minutes, retirer les vêtements souillés. Avis médical même sans douleur. Ne jamais faire vomir."],
        ["Petite quantité seulement", "Uniquement si tu es formé et équipé, après lecture de la fiche de données de sécurité (rubrique 6) : absorbant inerte, puis rincer si le produit supporte l'eau. Grande quantité : évacue et laisse faire les équipes équipées."],
        ["Rien à l'égout", "Ni égout, ni sol, ni cours d'eau. Préviens un responsable."],
        ["Déchets", "Absorbant et équipements souillés dans des récipients fermés et étanches, traités comme le produit : déchets dangereux."]
      ];
      return carte('<h3>Urgences : touche pour appeler</h3>' + appel("18", "Pompiers") + appel("112", "Urgences, partout en Europe") + appel("15", "SAMU") + appel("17", "Police") + appel("114", "Par message, si tu ne peux pas parler ou entendre") + appel("01 45 42 59 59", "Centre antipoison", "numéro ORFILA, jour et nuit") + appel("01 40 05 48 48", "Antipoison Paris")) +
        RAPPEL + '<ol class="op-etapes">' + g.map(function (x) { return '<li class="carte"><h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p></li>'; }).join("") + '</ol>' +
        carte('<p class="doux">Certains produits réagissent avec l\'eau (numéro de danger commençant par X) : pas d\'eau sans avis d\'un spécialiste.</p>') + sources("urg", "ft18", "s753", "num", "orfila", "cap", "adrP");
    } });

  function volumeCuve(forme, a, b, c, h) {
    if (forme === "debout") { var H = b; return { total: Math.PI * a * a / 4 * H, rempli: Math.PI * a * a / 4 * Math.min(h, H), max: H }; }
    var r = a / 2, L = b, x = Math.min(h, a), s = r * r * Math.acos((r - x) / r) - (r - x) * Math.sqrt(Math.max(0, 2 * r * x - x * x));
    return { total: Math.PI * r * r * L, rempli: s * L, max: a };
  }
  function parSol(L, W, a, b) { var best = { n: 0, i: 0, j: 0 }; for (var i = 0; i * b <= W + 1e-9; i++) { var j = Math.floor((W - i * b) / a + 1e-9), n = i * Math.floor(L / a + 1e-9) + j * Math.floor(L / b + 1e-9); if (n > best.n) best = { n: n, i: i, j: j }; } return best; }
  outil({ id: "volumes", groupe: "produits", titre: "Volumes et remplissage", sous: "Cuve, fût, benne, palettes", ic: "ic2-diamant", mots: "cuve citerne fut benne palette camion semi litres",
    html: function () {
      var f = lu("forme", "couchee");
      var h = segments("forme", [["couchee", "Cuve couchée"], ["debout", "Debout ou fût"], ["benne", "Benne"], ["palette", "Palettes"]]);
      if (f === "couchee") h += deux(champ("Diamètre intérieur (m)", "d", "1,2"), champ("Longueur (m)", "long", "2")) + champ("Hauteur de liquide (m)", "h", "");
      else if (f === "debout") h += deux(champ("Diamètre intérieur (m)", "d", "0,57"), champ("Hauteur (m)", "long", "0,85")) + champ("Hauteur de liquide (m)", "h", "");
      else if (f === "benne") h += deux(champ("Longueur au fond (m)", "lb", "3"), champ("Longueur en haut (m)", "lt", "3,6")) + deux(champ("Largeur (m)", "larg", "1,8"), champ("Hauteur (m)", "haut", "1")) + champ("Hauteur de remplissage (m)", "h", "");
      else h += deux(champ("Longueur du plancher (m)", "pl", "13,6"), champ("Largeur du plancher (m)", "pw", "2,45")) + deux(champ("Palette : longueur (m)", "pa", "1,2"), champ("Palette : largeur (m)", "pb", "0,8")) + deux(champ("Niveaux empilés", "niv", "1"), champ("Poids d'une palette chargée (kg)", "poids", "")) + champ("Charge utile du camion (kg)", "charge", "");
      return h + res() + (f === "palette" ? carte('<p class="doux">Calcul géométrique au sol, sans jeu entre palettes. Vérifie le poids par essieu, l\'arrimage et le plan de chargement du transporteur.</p>') : carte('<p class="doux">Formes idéales, fonds plats. Une cuve à fonds bombés contient un peu plus : prends le tableau de jauge du fabricant s\'il existe.</p>'));
    },
    maj: function () {
      var f = lu("forme", "couchee");
      if (f === "palette") {
        var L = nb("pl"), W = nb("pw"), a = nb("pa"), b = nb("pb"), niv = nb("niv") || 1, p = nb("poids"), c = nb("charge");
        if (!pos(L, W, a, b)) return dire(VIDE);
        if (L > 100 || W > 20 || a < 0.1 || b < 0.1) return dire("<p>Ces dimensions ne sont pas réalistes.</p>");
        var r = parSol(L, W, a, b), tot = r.n * Math.max(1, Math.floor(niv)), lim = pos(p, c) ? Math.floor(c / p) : Infinity;
        var det = [["Au sol", r.n + " palettes"], ["Disposition", r.i + " file(s) dans la longueur, " + r.j + " file(s) en travers"], ["Avec empilage", tot + " palettes"]];
        if (isFinite(lim)) det.push(["Limite de poids", lim + " palettes"], ["Poids chargé", fmt(Math.min(tot, lim) * p, 0) + " kg"]);
        return dire(grand(Math.min(tot, lim) + " palettes", lim < tot ? "C'est le poids qui limite." : "") + paires(det));
      }
      var h = nb("h"), total, rempli, max;
      if (f === "benne") { var lb = nb("lb"), lt = nb("lt"), la = nb("larg"), H = nb("haut"); if (!pos(lb, lt, la, H)) return dire(VIDE); max = H; var x = Math.min(h >= 0 ? h : 0, H); total = la * H * (lb + lt) / 2; rempli = la * x * (lb + lb + (lt - lb) * x / H) / 2; }
      else { var d = nb("d"), l = nb("long"); if (!pos(d, l)) return dire(VIDE); var z = volumeCuve(f, d, l, 0, h >= 0 ? h : 0); total = z.total; rempli = z.rempli; max = z.max; }
      var li = [["Volume total", fmt(total * 1000, 1) + " L (" + fmt(total, 3) + " m³)"]];
      if (h >= 0) li.push(["Contenu", fmt(rempli * 1000, 1) + " L"], ["Reste libre", fmt((total - rempli) * 1000, 1) + " L"], ["Remplissage", fmt(100 * rempli / total, 1) + " %"]);
      dire(grand(h >= 0 ? fmt(rempli * 1000, 0) + " L" : fmt(total * 1000, 0) + " L", h >= 0 ? (h > max ? "Hauteur limitée à " + fmt(max, 3) + " m." : "dans le récipient") : "volume total") + paires(li));
    } });

  var CONV = {
    masse: ["Masse", [["mg", 1e-6], ["g", 0.001], ["kg", 1], ["tonne", 1000], ["livre", 0.45359237], ["once", 0.028349523125]]],
    volume: ["Volume", [["mL", 0.001], ["cL", 0.01], ["litre", 1], ["hL", 100], ["m³", 1000], ["gallon américain", 3.785411784], ["gallon impérial", 4.54609]]],
    longueur: ["Longueur", [["mm", 0.001], ["cm", 0.01], ["mètre", 1], ["km", 1000], ["pouce", 0.0254], ["pied", 0.3048], ["mile", 1609.344]]],
    surface: ["Surface", [["cm²", 0.0001], ["m²", 1], ["hectare", 10000], ["km²", 1000000], ["pied²", 0.09290304]]],
    pression: ["Pression", [["pascal", 1], ["kPa", 1000], ["MPa", 1000000], ["mbar", 100], ["bar", 100000], ["psi", 6894.757293168], ["atmosphère", 101325]]],
    energie: ["Énergie", [["joule", 1], ["kJ", 1000], ["MJ", 1000000], ["Wh", 3600], ["kWh", 3600000], ["kcal", 4184]]],
    temp: ["Température", [["degré Celsius", 0], ["degré Fahrenheit", 0], ["kelvin", 0]]],
    dens: ["Densité", []]
  };
  function convertir(g, x, de, vers) {
    var l = CONV[g][1];
    if (g === "temp") { var c = de === 0 ? x : de === 1 ? (x - 32) / 1.8 : x - 273.15; return vers === 0 ? c : vers === 1 ? c * 1.8 + 32 : c + 273.15; }
    return x * l[de][1] / l[vers][1];
  }
  outil({ id: "convert", groupe: "produits", titre: "Convertisseur", sous: "Masse, volume, densité, pression…", ic: "ic2-de", mots: "unite conversion temperature pression energie litre kilo",
    html: function () {
      var g = lu("g", "masse");
      var h = choix("Grandeur", "g", Object.keys(CONV).map(function (k) { return [k, CONV[k][0]]; }), "masse");
      if (g === "dens") h += choix("Je cherche", "quoi", [["m", "la masse"], ["v", "le volume"], ["d", "la densité"]]) + (lu("quoi", "m") !== "m" ? champ("Masse (kg)", "m") : "") + (lu("quoi", "m") !== "v" ? champ("Volume (L)", "vol") : "") + (lu("quoi", "m") !== "d" ? champ("Densité (kg par litre)", "dens", "") : "") + res() + carte('<p class="doux">La densité d\'un produit est écrite dans la rubrique 9 de sa fiche de données de sécurité.</p>');
      else { var u = CONV[g][1].map(function (x, i) { return [String(i), x[0]]; }); h += champ("Valeur", "x", "1", 'autocomplete="off" inputmode="text"') + deux(choix("De", "de_" + g, u, "0"), choix("Vers", "vers_" + g, u, "1")) + res(); }
      return h;
    },
    maj: function (t) {
      if (t && (t.id === "op-g" || t.id === "op-quoi")) return I.rafraichir();
      var g = lu("g", "masse");
      if (g === "dens") {
        var c = v("quoi", "m"); if (t && t.id === "op-quoi") return;
        var m = nb("m"), vo = nb("vol"), d = nb("dens");
        if (c === "m") return dire(pos(vo, d) ? grand(fmt(vo * d, 3) + " kg") : VIDE);
        if (c === "v") return dire(pos(m, d) ? grand(fmt(m / d, 3) + " L") : VIDE);
        return dire(pos(m, vo) ? grand(fmt(m / vo, 4) + " kg/L") : VIDE);
      }
      var x = nb("x"), de = +v("de_" + g, "0"), vers = +v("vers_" + g, "1");
      if (!isFinite(x)) return dire('<p class="doux">Tape un nombre.</p>');
      var r = convertir(g, x, de, vers);
      dire(grand(fmt(r, Math.abs(r) < 0.01 ? 9 : 4) + " " + CONV[g][1][vers][0], fmt(x, 6) + " " + CONV[g][1][de][0]));
    } });
  // ================= AU TRAVAIL =================
  // Signature au doigt : le dessin est gardé en image
  function signature(n) {
    var c = el(n); if (!c) return; var x = c.getContext("2d"), trace = false;
    function fond() { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = "#111"; x.lineWidth = 3; x.lineCap = "round"; x.lineJoin = "round"; }
    fond();
    if (E[cle(n)]) { var im = new Image(); im.onload = function () { x.drawImage(im, 0, 0); }; im.src = E[cle(n)]; }
    function ou(e) { var b = c.getBoundingClientRect(); return [(e.clientX - b.left) * c.width / b.width, (e.clientY - b.top) * c.height / b.height]; }
    c.onpointerdown = function (e) { trace = true; try { c.setPointerCapture(e.pointerId); } catch (z) { } var p = ou(e); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + 0.1, p[1]); x.stroke(); e.preventDefault(); };
    c.onpointermove = function (e) { if (!trace) return; var p = ou(e); x.lineTo(p[0], p[1]); x.stroke(); };
    c.onpointerup = c.onpointercancel = function () { if (!trace) return; trace = false; E[cle(n)] = c.toDataURL("image/png"); };
  }
  function zoneSignature(n) { return '<div class="champ op-champ">Signature (avec le doigt)<canvas id="op-' + n + '" class="op-signature" width="600" height="220" aria-label="Zone de signature"></canvas></div>' + bouton("effacerSign", "Effacer la signature", "discret", 'data-n="' + n + '"'); }
  function effacerSign(b) { delete E[cle(b.getAttribute("data-n"))]; I.rafraichir(); }

  var CONTROLES = ["Documents du transport présents et complets", "Permis et certificats du conducteur valides", "Marchandise bien calée et arrimée", "Emballages fermés, sans fuite, étiquettes lisibles", "Produits incompatibles séparés", "Poids total et répartition vérifiés", "Pneus, feux, freins, rétroviseurs contrôlés", "Extincteurs présents et en état", "Équipements de protection et de signalisation à bord", "Matières dangereuses : consignes écrites en cabine", "Matières dangereuses : panneaux orange et étiquettes posés", "Portes, bâches et hayon verrouillés"];
  function points() { var o = D(); if (!o.points) o.points = CONTROLES.slice(); return o.points; }
  function pdfDepart(d) {
    exporterPdf("controle-depart-" + d.date + ".pdf", function (p) {
      p.ecrire("Contrôle avant départ", 18, true); p.ecrire("Date : " + d.date + " à " + d.heure); p.ecrire("Véhicule : " + (d.vehicule || "non indiqué")); p.ecrire("Conducteur : " + (d.conducteur || "non indiqué")); p.ecrire("Destination : " + (d.destination || "non indiquée")); p.saut();
      d.points.forEach(function (x) { p.ecrire("[" + ({ oui: "Conforme", non: "NON CONFORME", so: "Sans objet", "": "Non vérifié" })[x.r] + "]  " + x.t); });
      p.saut(); if (d.remarque) p.ecrire("Remarques : " + d.remarque);
      if (d.sign) { p.saut(); p.ecrire("Signature :", 11, true); return p.image(d.sign, 240, 90); }
    });
  }
  outil({ id: "depart", groupe: "travail", titre: "Contrôle avant départ", sous: "Liste à cocher, date et signature", ic: "coche1", mots: "camion chargement verification check signature transport",
    html: function () {
      var etats = lu("etats", {});
      var h = deux(texte("Véhicule", "vehicule"), texte("Conducteur", "conducteur")) + deux(texte("Destination", "destination"), champ("Date", "date", I.aujourdhui(), 'type="date"'));
      h += '<div class="liste">' + points().map(function (t, i) { var r = etats[i] || ""; return '<div class="ligne"><div class="corps"><b>' + esc(t) + '</b><div class="segments op-seg">' + [["oui", "Conforme"], ["non", "Non"], ["so", "Sans objet"]].map(function (s) { return '<button type="button" data-op="etat" data-i="' + i + '" data-v="' + s[0] + '" class="' + (r === s[0] ? "actif" : "") + '" aria-pressed="' + (r === s[0]) + '">' + s[1] + '</button>'; }).join("") + '</div></div></div>'; }).join("") + '</div>';
      h += zone("Remarques", "remarque") + zoneSignature("sign") + bouton("valider", "Valider le contrôle", "plein");
      var l = D().departs;
      if (l.length) h += '<section class="section"><h2>Derniers contrôles</h2><div class="liste">' + l.slice().reverse().map(function (d) { var nbn = d.points.filter(function (x) { return x.r === "non"; }).length; return '<div class="ligne"><div class="corps"><b>' + esc(I.dateCourte(d.date) + " · " + (d.vehicule || "véhicule")) + '</b><span class="doux petit">' + esc((d.conducteur || "") + (nbn ? " · " + nbn + " point(s) non conforme(s)" : " · tout est conforme ou sans objet")) + '</span><div class="boutons">' + bouton("pdf", "PDF", "second", 'data-id="' + d.id + '"') + bouton("suppr", "Supprimer", "danger", 'data-id="' + d.id + '"') + '</div></div></div>'; }).join("") + '</div></section>';
      h += carte('<h3>Modifier la liste</h3>' + texte("Nouveau point", "nouveau", "", 'maxlength="120"') + boutons(bouton("ajouter", "Ajouter", "second"), bouton("retirer", "Retirer le dernier", "discret"), bouton("origine", "Liste d'origine", "discret")) + '<p class="doux">Cette liste est un aide-mémoire : elle ne remplace pas les contrôles exigés par la réglementation ni les consignes de ton entreprise.</p>');
      return h + sources("inrsAdr");
    },
    init: function () { signature("sign"); },
    act: {
      etat: function (b) { var e = lu("etats", {}); e[b.getAttribute("data-i")] = b.getAttribute("data-v"); E[cle("etats")] = e; Array.prototype.forEach.call(b.parentNode.children, function (x) { x.className = x === b ? "actif" : ""; x.setAttribute("aria-pressed", x === b); }); },
      effacerSign: effacerSign,
      valider: function () {
        var etats = lu("etats", {}), reste = points().filter(function (t, i) { return !etats[i]; }).length;
        if (reste) { I.toast("Il reste " + reste + " point(s) à cocher."); return; }
        if (!E[cle("sign")]) { I.toast("Il manque la signature."); return; }
        var maintenant = new Date(), o = D();
        o.departs.push({ id: I.id(), date: v("date", I.aujourdhui()) || I.aujourdhui(), heure: I.pad(maintenant.getHours()) + ":" + I.pad(maintenant.getMinutes()), vehicule: v("vehicule", ""), conducteur: v("conducteur", ""), destination: v("destination", ""), remarque: v("remarque", ""), sign: E[cle("sign")], points: points().map(function (t, i) { return { t: t, r: etats[i] }; }) });
        while (o.departs.length > 20) o.departs.shift();
        sauver(); ["etats", "sign", "remarque", "destination"].forEach(function (k) { delete E[cle(k)]; }); I.rafraichir(); I.toast("Contrôle enregistré.");
      },
      pdf: function (b) { var d = D().departs.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0]; if (d) pdfDepart(d); },
      suppr: function (b) { var i = b.getAttribute("data-id"); confirmer("Supprimer ce contrôle ?", "La fiche et sa signature seront effacées.", function () { var o = D(); o.departs = o.departs.filter(function (x) { return x.id !== i; }); sauver(); I.rafraichir(); }); },
      ajouter: function () { var t = String(v("nouveau", "")).trim(); if (!t) return; points().push(t); sauver(); delete E[cle("nouveau")]; delete E[cle("etats")]; I.rafraichir(); },
      retirer: function () { if (points().length > 1) { points().pop(); sauver(); delete E[cle("etats")]; I.rafraichir(); } },
      origine: function () { D().points = CONTROLES.slice(); sauver(); delete E[cle("etats")]; I.rafraichir(); }
    } });

  var photosConstat = [];
  outil({ id: "constat", groupe: "travail", titre: "Constat avec photos", sous: "Décrire, photographier, PDF", ic: "ic-photo", mots: "rapport incident photo pdf anomalie degat",
    html: function () {
      return texte("Titre du constat", "titre", "", 'maxlength="100"') + deux(champ("Date", "date", I.aujourdhui(), 'type="date"'), champ("Heure", "heure", I.pad(new Date().getHours()) + ":" + I.pad(new Date().getMinutes()), 'type="time"')) + texte("Lieu", "lieu") + texte("Rédigé par", "auteur") + zone("Ce qui a été constaté", "desc") + zone("Ce qui a été fait ou reste à faire", "actions") +
        entreePhoto("photo", "Ajouter une photo") + '<div class="op-photos">' + photosConstat.map(function (p, i) { return carte('<img src="' + p.url + '" alt="Photo ' + (i + 1) + '">' + '<label class="champ">Légende<input id="op-leg' + i + '" maxlength="160" value="' + esc(p.leg) + '"></label>' + bouton("oter", "Retirer la photo", "danger", 'data-i="' + i + '"')); }).join("") + '</div>' +
        zoneSignature("sign") + boutons(bouton("pdf", "Créer le PDF"), bouton("vider", "Nouveau constat", "discret")) + carte('<p class="doux">Les photos restent le temps que l\'appli est ouverte : crée le PDF avant de la fermer.</p>');
    },
    init: function () { signature("sign"); },
    maj: function (t) { if (t && /^op-leg/.test(t.id)) photosConstat[+t.id.slice(6)].leg = t.value; },
    fichier: function (f) { if (photosConstat.length >= 12) { I.toast("12 photos au maximum."); return; } lireImage(f, 1600).then(function (c) { photosConstat.push({ url: c.toDataURL("image/jpeg", 0.82), leg: "" }); if (racine) I.rafraichir(); }).catch(function () { I.toast("Photo illisible."); }); },
    act: {
      effacerSign: effacerSign,
      oter: function (b) { photosConstat.splice(+b.getAttribute("data-i"), 1); I.rafraichir(); },
      vider: function () { confirmer("Tout effacer ?", "Le texte et les photos de ce constat seront supprimés.", function () { photosConstat = []; ["titre", "date", "heure", "lieu", "auteur", "desc", "actions", "sign"].forEach(function (k) { delete E[cle(k)]; }); I.rafraichir(); }); },
      pdf: function () {
        var t = String(v("titre", "")).trim(), d = String(v("desc", "")).trim();
        if (!t && !d && !photosConstat.length) { I.toast("Écris un titre, une description ou ajoute une photo."); return; }
        var date = v("date", I.aujourdhui()), sign = E[cle("sign")], ph = photosConstat.slice(), h = v("heure", ""), lieu = v("lieu", ""), aut = v("auteur", ""), act = v("actions", "");
        exporterPdf("constat-" + date + ".pdf", function (p) {
          p.ecrire(t || "Constat", 18, true); p.ecrire("Date : " + date + (h ? " à " + h : "")); if (lieu) p.ecrire("Lieu : " + lieu); if (aut) p.ecrire("Rédigé par : " + aut);
          p.saut(); p.ecrire("Constatations", 13, true); p.ecrire(d || "Aucune description."); if (act) { p.saut(); p.ecrire("Actions", 13, true); p.ecrire(act); }
          var suite = Promise.resolve();
          ph.forEach(function (x, i) { suite = suite.then(function () { p.saut(); return p.image(x.url, 510, 320).then(function () { p.ecrire("Photo " + (i + 1) + (x.leg ? " : " + x.leg : ""), 10); }); }); });
          return suite.then(function () { if (sign) { p.saut(); p.ecrire("Signature", 11, true); return p.image(sign, 240, 90); } });
        });
      }
    } });

  var scan = { source: null, coins: [], pages: [] };
  function coinsDefaut(c) { var a = c.width * 0.08, b = c.height * 0.08; return [{ x: a, y: b }, { x: c.width - a, y: b }, { x: c.width - a, y: c.height - b }, { x: a, y: c.height - b }]; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  outil({ id: "scanner", groupe: "travail", titre: "Scanner", sous: "Photo redressée, plusieurs pages, PDF", ic: "ic2-papier", mots: "scan document numeriser pdf bon de livraison facture",
    html: function () {
      var h = entreePhoto("photo", scan.source ? "Reprendre la photo" : "Photographier un document");
      if (scan.source) h += carte('<p>Glisse les points <b>1</b> (haut gauche), <b>2</b> (haut droite), <b>3</b> (bas droite) et <b>4</b> (bas gauche) sur les coins de la feuille.</p>') + '<canvas id="op-toile" class="op-toile" aria-label="Photo à recadrer"></canvas>' + choix("Rendu", "rendu", [["couleur", "Couleur renforcée"], ["gris", "Gris contrasté"], ["nb", "Noir et blanc"]]) + bouton("ajouter", "Redresser et ajouter la page", "plein");
      if (scan.pages.length) h += '<section class="section"><h2>' + scan.pages.length + ' page(s)</h2><div class="op-photos">' + scan.pages.map(function (p, i) { return carte('<img src="' + p.url + '" alt="Page ' + (i + 1) + '">' + boutons(i ? bouton("monter", "Monter", "discret", 'data-i="' + i + '"') : "", bouton("oter", "Retirer", "danger", 'data-i="' + i + '"'))); }).join("") + '</div></section>' + texte("Nom du fichier", "nom", "document", 'maxlength="60"') + boutons(bouton("pdf", "Créer le PDF"), bouton("vider", "Tout effacer", "discret"));
      return h + res();
    },
    init: function () { var c = el("toile"); if (c && scan.source) pointeur(c, scan.source, scan.coins, 4, function (x, k) { x.strokeStyle = "#ff3b30"; x.lineWidth = 3 * k; x.beginPath(); scan.coins.forEach(function (p, i) { if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); }); x.closePath(); x.stroke(); }, function () { }); dire(scan.source || scan.pages.length ? "" : '<p class="doux">Pose la feuille sur un fond foncé, bien éclairée.</p>'); },
    fichier: function (f) { lireImage(f, 1800).then(function (c) { scan.source = c; scan.coins = coinsDefaut(c); if (racine) I.rafraichir(); }).catch(function () { I.toast("Photo illisible."); }); },
    act: {
      ajouter: function () {
        var k = scan.coins, l = Math.max(dist(k[0], k[1]), dist(k[3], k[2])), h = Math.max(dist(k[0], k[3]), dist(k[1], k[2]));
        if (l < 20 || h < 20) { I.toast("Les points sont trop rapprochés."); return; }
        var e = Math.min(1, 1600 / Math.max(l, h)), c = redresser(scan.source, k, Math.round(l * e), Math.round(h * e));
        if (!c) { I.toast("Ces quatre points ne forment pas une feuille."); return; }
        var f = filtrer(c, v("rendu", "couleur"));
        scan.pages.push({ url: f.toDataURL("image/jpeg", 0.85), l: f.width, h: f.height }); scan.source = null; scan.coins = []; I.rafraichir(); I.toast("Page ajoutée.");
      },
      monter: function (b) { var i = +b.getAttribute("data-i"); var t = scan.pages[i - 1]; scan.pages[i - 1] = scan.pages[i]; scan.pages[i] = t; I.rafraichir(); },
      oter: function (b) { scan.pages.splice(+b.getAttribute("data-i"), 1); I.rafraichir(); },
      vider: function () { confirmer("Tout effacer ?", "Toutes les pages scannées seront supprimées.", function () { scan = { source: null, coins: [], pages: [] }; I.rafraichir(); }); },
      pdf: function () {
        var nom = String(v("nom", "document")).replace(/[^\wÀ-ÿ -]/g, "").trim() || "document", pages = scan.pages.slice();
        I.toast("Préparation du PDF…");
        charger("pdf-lib.min.js", "PDFLib").then(function (L) {
          return L.PDFDocument.create().then(function (doc) {
            var suite = Promise.resolve();
            pages.forEach(function (x) { suite = suite.then(function () { return doc.embedJpg(x.url).then(function (im) { var pays = x.l > x.h, W = pays ? 841.89 : 595.28, H = pays ? 595.28 : 841.89, k = Math.min(W / im.width, H / im.height), pg = doc.addPage([W, H]); pg.drawImage(im, { x: (W - im.width * k) / 2, y: (H - im.height * k) / 2, width: im.width * k, height: im.height * k }); }); }); });
            return suite.then(function () { return doc.save(); });
          });
        }).then(function (o) { window.__dernierPdf = o; enregistrerBinaire(nom + ".pdf", o, "application/pdf"); }).catch(function () { I.toast("Le PDF n'a pas pu être créé."); });
      }
    } });

  var dernierCode = null;
  function decoder(Z, canvas) {
    var h = new Map(); h.set(Z.DecodeHintType.TRY_HARDER, true);
    var lecteur = new Z.MultiFormatReader(); lecteur.setHints(h);
    try { return lecteur.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(canvas)))); } catch (e) { }
    try { return lecteur.decodeWithState(new Z.BinaryBitmap(new Z.GlobalHistogramBinarizer(new Z.HTMLCanvasElementLuminanceSource(canvas)))); } catch (e2) { return null; }
  }
  function variante(source, larg, angle) {
    var k = Math.min(1, larg / Math.max(source.width, source.height)), w = Math.round(source.width * k), h = Math.round(source.height * k);
    var c = document.createElement("canvas"); c.width = angle ? h : w; c.height = angle ? w : h; var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    if (angle) { x.translate(h, 0); x.rotate(Math.PI / 2); } x.drawImage(source, 0, 0, w, h); return c;
  }
  function trouve(r, Z) {
    var t = r.getText(), f = String(Z.BarcodeFormat[r.getBarcodeFormat()] || "").replace(/_/g, " ");
    dernierCode = t;
    var web = /^https?:\/\/[^\s]+$/i.test(t);
    dire('<h3>Code lu</h3><p class="op-code">' + esc(t) + '</p><p class="doux">Type : ' + esc(({ "QR CODE": "code carré", "DATA MATRIX": "code carré Data Matrix", "PDF 417": "code 417", "AZTEC": "code Aztec" })[f] || "code-barres " + f) + '</p>' + boutons(bouton("copier", "Copier", "second"), web ? '<a class="bouton discret" href="' + esc(t) + '" target="_blank" rel="noopener">Ouvrir l\'adresse</a>' : "") + (web ? '<p class="doux">N\'ouvre que si tu fais confiance à l\'origine de ce code.</p>' : ""));
    try { if (navigator.vibrate) navigator.vibrate(80); } catch (e) { }
  }
  outil({ id: "codes", groupe: "travail", titre: "Lecteur de codes", sous: "Codes-barres et codes carrés", ic: "ic-loupe", mots: "code barre qr carre scanner article reference",
    html: function () { return boutons(bouton("direct", "Lire en direct"), entreePhoto("photo", "Lire sur une photo")) + '<video id="op-video" class="op-video" playsinline muted hidden></video>' + res(); },
    init: function () { dire('<p class="doux">Cadre le code bien à plat et net.</p>'); },
    fichier: function (f) {
      dire('<p>Lecture en cours…</p>');
      Promise.all([charger("zxing.min.js", "ZXing"), lireImage(f, 2400)]).then(function (a) {
        var Z = a[0], r = null, essais = [[1600, 0], [1000, 0], [2400, 0], [600, 0], [1600, 1], [1000, 1]];
        for (var i = 0; i < essais.length && !r; i++) r = decoder(Z, variante(a[1], essais[i][0], essais[i][1]));
        if (r) trouve(r, Z); else dire('<p>Aucun code trouvé sur cette photo. Reprends-la plus près, bien droite et nette.</p>');
      }).catch(function () { dire('<p>Photo illisible.</p>'); });
    },
    act: {
      direct: function () {
        var vd = el("video"); arreterTout(); dire('<p>Ouverture de la caméra…</p>');
        charger("zxing.min.js", "ZXing").then(function (Z) {
          camera(vd, function () {
            dire('<p>Vise le code.</p>'); var i = 0;
            var t = chaque(350, function () { if (!vd.videoWidth) return; var c = document.createElement("canvas"); c.width = vd.videoWidth; c.height = vd.videoHeight; c.getContext("2d").drawImage(vd, 0, 0); var r = decoder(Z, variante(c, 1000, i++ % 2)); if (r) { arreterTout(); vd.hidden = true; trouve(r, Z); } });
          }, function () { dire('<p>' + PAS_DIRECT + '</p>'); });
        });
      },
      copier: function () { if (dernierCode != null) I.copier(dernierCode); }
    } });

  function minutes(h) { var m = /^(\d{1,2}):(\d{2})$/.exec(h || ""); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN; }
  function travail(deb, fin, pause) { var a = minutes(deb), b = minutes(fin); if (isNaN(a) || isNaN(b)) return NaN; var d = b - a; if (d <= 0) d += 1440; d -= pause || 0; return d > 0 ? d : NaN; }
  function lundiDe(s) { var d = I.dateDe(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return I.iso(d); }
  outil({ id: "heures", groupe: "travail", titre: "Heures d'équipe", sous: "Temps travaillé par personne", ic: "ic-minuteur", mots: "horaire pointage temps de travail nuit total semaine",
    html: function () {
      var l = D().heures, sem = lundiDe(v("date", I.aujourdhui()) || I.aujourdhui()), fin = I.dateDe(sem); fin.setDate(fin.getDate() + 6); fin = I.iso(fin);
      var liste = l.filter(function (x) { return x.date >= sem && x.date <= fin; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.nom < b.nom ? -1 : 1; });
      var tot = {}; liste.forEach(function (x) { tot[x.nom] = (tot[x.nom] || 0) + x.min; });
      var h = texte("Personne", "nom", "", 'maxlength="40"') + champ("Date", "date", I.aujourdhui(), 'type="date"') + deux(champ("Arrivée", "deb", "08:00", 'type="time"'), champ("Départ", "fin", "16:00", 'type="time"')) + champ("Pause non payée (minutes)", "pause", "30") + res() + bouton("ajouter", "Noter ces heures", "plein") +
        carte('<h3>Semaine du ' + esc(I.dateCourte(sem)) + '</h3>' + (liste.length ? paires(Object.keys(tot).map(function (n) { return [n, duree(tot[n])]; }).concat([["Total de l'équipe", duree(liste.reduce(function (s, x) { return s + x.min; }, 0))]])) : '<p class="doux">Rien de noté cette semaine.</p>'));
      h += '<div class="liste">' + liste.map(function (x) { return '<div class="ligne"><div class="corps"><b>' + esc(x.nom + " · " + duree(x.min)) + '</b><span class="doux petit">' + esc(I.dateCourte(x.date) + " · " + x.deb + " à " + x.fin + " · pause " + x.pause + " min") + '</span></div>' + bouton("suppr", "Retirer", "danger", 'data-id="' + x.id + '"') + '</div>'; }).join("") + '</div>';
      return h + bouton("export", "Exporter vers un tableur", "second plein") + carte('<p class="doux">Additionne les heures notées. Ne calcule pas les majorations ni les droits : vérifie avec ton accord d\'entreprise.</p>');
    },
    maj: function (t) { if (t && t.id === "op-date" && t.value) return I.rafraichir(); var p = nb("pause"); var m = travail(v("deb", "08:00"), v("fin", "16:00"), isNaN(p) ? 0 : p); dire(isNaN(m) ? '<p class="doux">Vérifie les heures et la pause.</p>' : grand(duree(m), minutes(v("fin", "16:00")) <= minutes(v("deb", "08:00")) ? "Poste qui passe minuit." : "temps travaillé")); },
    act: {
      ajouter: function () { var nom = String(v("nom", "")).trim(), p = nb("pause"), m = travail(v("deb", "08:00"), v("fin", "16:00"), isNaN(p) ? 0 : p); if (!nom || isNaN(m) || p < 0) { I.toast("Indique la personne et des heures valables."); return; } D().heures.push({ id: I.id(), nom: nom, date: v("date", I.aujourdhui()) || I.aujourdhui(), deb: v("deb", "08:00"), fin: v("fin", "16:00"), pause: p || 0, min: m }); sauver(); delete E[cle("nom")]; I.rafraichir(); I.toast("Heures notées."); },
      suppr: function (b) { var o = D(), i = b.getAttribute("data-id"); confirmer("Retirer ces heures ?", "La ligne sera effacée.", function () { o.heures = o.heures.filter(function (x) { return x.id !== i; }); sauver(); I.rafraichir(); }); },
      "export": function () { if (!D().heures.length) { I.toast("Rien à exporter."); return; } csv("heures-equipe.csv", [["Personne", "Date", "Arrivée", "Départ", "Pause (min)", "Travaillé (min)", "Travaillé"]].concat(D().heures.map(function (x) { return [x.nom, x.date, x.deb, x.fin, x.pause, x.min, duree(x.min)]; }))); }
    } });

  var MODELES = [["MMMMMRRAAAAARR", "2 équipes, matin puis après-midi, semaine du lundi au vendredi"], ["MMAANNRRRR", "3 équipes en continu : 2 matins, 2 après-midi, 2 nuits, 4 repos"], ["MMMMMRRAAAAARRNNNNNRR", "3 équipes, une semaine chacune, week-ends de repos"]];
  var LETTRE = { M: "Matin", A: "Après-midi", N: "Nuit", J: "Journée", R: "Repos" };
  function roulement() { var o = D(); if (!o.roul) o.roul = { cycle: MODELES[0][0], debut: lundiDe(I.aujourdhui()), equipes: 2, decal: 7 }; return o.roul; }
  function posteDe(r, date, equipe) { var a = I.dateDe(r.debut), b = I.dateDe(date), j = Math.round((b - a) / 86400000), n = r.cycle.length; return r.cycle.charAt((((j + equipe * r.decal) % n) + n) % n); }
  outil({ id: "roulement", groupe: "travail", titre: "Roulement d'équipe", sous: "Calendrier 2x8, 3x8 ou à toi", ic: "ic-agenda", mots: "planning poste matin nuit 3x8 2x8 cycle calendrier",
    html: function () {
      var r = roulement(), eq = Math.min(+lu("eq", 0), r.equipes - 1), mois = lu("mois", I.aujourdhui().slice(0, 7)), base = I.dateDe(mois + "-01");
      var noms = []; for (var i = 0; i < r.equipes; i++) noms.push([String(i), "Équipe " + String.fromCharCode(65 + i)]);
      var h = segments("eq", noms.slice(0, 5), "0");
      h += '<div class="mois-nav">' + bouton("mois", "Avant", "discret", 'data-v="-1"') + '<b>' + esc(base.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })) + '</b>' + bouton("mois", "Après", "discret", 'data-v="1"') + '</div>';
      h += '<div class="op-cal">' + ["L", "M", "M", "J", "V", "S", "D"].map(function (j) { return '<span class="op-jsem">' + j + '</span>'; }).join("");
      var vide = (base.getDay() + 6) % 7, nbj = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
      for (i = 0; i < vide; i++) h += '<span></span>';
      for (i = 1; i <= nbj; i++) { var d = mois + "-" + I.pad(i), p = posteDe(r, d, eq); h += '<span class="op-jour op-p' + p + (d === I.aujourdhui() ? " op-auj" : "") + '" data-date="' + d + '"><small>' + i + '</small><b>' + p + '</b></span>'; }
      h += '</div><p class="doux">M matin · A après-midi · N nuit · J journée · R repos</p>';
      h += carte('<h3>Régler le roulement</h3>' + choix("Modèle", "modele", [["", "Choisir un modèle"]].concat(MODELES), "") + texte("Cycle jour par jour (lettres M, A, N, J, R)", "cycle", r.cycle, 'maxlength="84" autocapitalize="characters"') + champ("Premier jour du cycle pour l'équipe A", "debut", r.debut, 'type="date"') + deux(champ("Nombre d'équipes (1 à 5)", "equipes", String(r.equipes)), champ("Décalage entre équipes (jours)", "decal", String(r.decal))) + bouton("appliquer", "Appliquer") + '<p class="doux">Modèles à adapter à ton entreprise : ils ne vérifient pas les règles de repos.</p>');
      return h;
    },
    maj: function (t) { if (t && t.id === "op-modele" && t.value) { var n = t.value.length === 10 ? [5, 2] : t.value.length === 14 ? [2, 7] : [3, 7]; mettre("cycle", t.value); mettre("equipes", String(n[0])); mettre("decal", String(n[1])); } },
    act: {
      mois: function (b) { var d = I.dateDe(lu("mois", I.aujourdhui().slice(0, 7)) + "-01"); d.setMonth(d.getMonth() + +b.getAttribute("data-v")); E[cle("mois")] = I.iso(d).slice(0, 7); I.rafraichir(); },
      appliquer: function () {
        var r = roulement(), c = String(v("cycle", r.cycle)).toUpperCase().replace(/[\s,-]/g, ""), n = nb("equipes"), dec = nb("decal"), deb = v("debut", r.debut);
        if (!/^[MANJR]+$/.test(c)) { I.toast("Le cycle ne doit contenir que M, A, N, J et R."); return; }
        if (!(n >= 1 && n <= 5 && n % 1 === 0) || !(dec >= 0 && dec % 1 === 0) || !deb) { I.toast("Vérifie le nombre d'équipes, le décalage et la date."); return; }
        r.cycle = c; r.equipes = n; r.decal = dec; r.debut = deb; sauver(); ["cycle", "equipes", "decal", "debut", "modele"].forEach(function (k) { delete E[cle(k)]; }); I.rafraichir(); I.toast("Roulement enregistré.");
      }
    } });

  function decision() { var o = D(); if (!o.decision) o.decision = { sujet: "", criteres: [{ n: "Prix", p: 3 }, { n: "Délai", p: 2 }, { n: "Sécurité", p: 5 }], options: [{ n: "Choix A", notes: [] }, { n: "Choix B", notes: [] }] }; return o.decision; }
  function scores(d) { var sp = d.criteres.reduce(function (s, c) { return s + c.p; }, 0); return d.options.map(function (o) { var t = 0, manque = 0; d.criteres.forEach(function (c, i) { if (o.notes[i] == null) manque++; else t += c.p * o.notes[i]; }); return { n: o.n, s: sp ? t / sp : 0, manque: manque }; }); }
  outil({ id: "decision", groupe: "travail", titre: "Tableau de décision", sous: "Comparer des choix avec des poids", ic: "ic2-trophee", mots: "comparer choisir fournisseur note critere pondere",
    html: function () {
      var d = decision();
      var h = texte("La décision à prendre", "sujet", d.sujet, 'maxlength="120"') + carte('<h3>Critères et importance (1 à 5)</h3>' + d.criteres.map(function (c, i) { return deux(texte("Critère " + (i + 1), "cn" + i, c.n, 'maxlength="40"'), choix("Importance", "cp" + i, [1, 2, 3, 4, 5].map(function (x) { return [String(x), String(x)]; }), String(c.p))); }).join("") + boutons(bouton("plusC", "Ajouter un critère", "second"), bouton("moinsC", "Retirer le dernier", "discret")));
      h += d.options.map(function (o, j) { return carte(texte("Choix " + (j + 1), "on" + j, o.n, 'maxlength="40"') + d.criteres.map(function (c, i) { return choix("Note : " + c.n + " (0 à 10)", "nt" + j + "_" + i, [["", "Pas noté"]].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (x) { return [String(x), String(x)]; })), o.notes[i] == null ? "" : String(o.notes[i])); }).join("")); }).join("");
      return h + boutons(bouton("plusO", "Ajouter un choix", "second"), bouton("moinsO", "Retirer le dernier choix", "discret")) + res() + carte('<p class="doux">Note haute = bon. Pour le prix, un prix bas mérite une note haute. Le résultat aide à réfléchir, il ne décide pas à ta place.</p>');
    },
    maj: function (t) {
      var d = decision();
      if (t) {
        var m, id = t.id.slice(3);
        if (id === "sujet") d.sujet = t.value; else if ((m = /^cn(\d+)$/.exec(id))) d.criteres[+m[1]].n = t.value; else if ((m = /^cp(\d+)$/.exec(id))) d.criteres[+m[1]].p = +t.value; else if ((m = /^on(\d+)$/.exec(id))) d.options[+m[1]].n = t.value; else if ((m = /^nt(\d+)_(\d+)$/.exec(id))) d.options[+m[1]].notes[+m[2]] = t.value === "" ? null : +t.value;
        delete E[cle(id)]; sauver();
      }
      var s = scores(d).sort(function (a, b) { return b.s - a.s; }), incomplet = s.some(function (x) { return x.manque; }), egal = s.length > 1 && Math.abs(s[0].s - s[1].s) < 0.005;
      dire('<h3>Résultat sur 10</h3>' + paires(s.map(function (x) { return [x.n || "Sans nom", fmt(x.s, 2) + (x.manque ? " (notes manquantes)" : "")]; })) + (incomplet ? '<p>Note tous les critères pour comparer.</p>' : egal ? '<p>Égalité en tête : ajoute un critère ou revois les poids.</p>' : '<p><b>' + esc(s[0].n) + '</b> arrive en tête.</p>'));
    },
    act: {
      plusC: function () { var d = decision(); if (d.criteres.length < 8) { d.criteres.push({ n: "Nouveau critère", p: 3 }); sauver(); I.rafraichir(); } },
      moinsC: function () { var d = decision(); if (d.criteres.length > 1) { d.criteres.pop(); d.options.forEach(function (o) { o.notes.length = Math.min(o.notes.length, d.criteres.length); }); sauver(); I.rafraichir(); } },
      plusO: function () { var d = decision(); if (d.options.length < 6) { d.options.push({ n: "Choix " + String.fromCharCode(65 + d.options.length), notes: [] }); sauver(); I.rafraichir(); } },
      moinsO: function () { var d = decision(); if (d.options.length > 2) { d.options.pop(); sauver(); I.rafraichir(); } }
    } });

  var reu = { i: -1, debut: 0, cumul: [], marche: false, sonne: {} };
  function sujets() { var o = D(); if (!o.reunion) o.reunion = [{ n: "Point sécurité", m: 5 }, { n: "Activité du jour", m: 10 }, { n: "Questions", m: 5 }]; return o.reunion; }
  function passeSujet(i) { return (reu.cumul[i] || 0) + (reu.marche && reu.i === i ? (Date.now() - reu.debut) / 1000 : 0); }
  function figer() { if (reu.marche) { reu.cumul[reu.i] = passeSujet(reu.i); reu.marche = false; } }
  outil({ id: "reunion", groupe: "travail", titre: "Minuteur de réunion", sous: "Un temps pour chaque sujet", ic: "ic-minuteur", mots: "chrono reunion temps de parole sujet",
    html: function () {
      var l = sujets(), h = res();
      h += boutons(bouton("jouer", reu.marche ? "Pause" : reu.i < 0 ? "Démarrer" : "Reprendre"), bouton("suivant", "Sujet suivant", "second"), bouton("zero", "Remettre à zéro", "discret"));
      h += '<div class="liste">' + l.map(function (s, i) { return '<div class="ligne"><div class="corps"><b>' + esc(s.n) + '</b><span class="doux petit">' + esc(s.m + " min prévues · passé : " + chrono(passeSujet(i))) + (i === reu.i ? " · en cours" : "") + '</span></div>' + bouton("oter", "Retirer", "danger", 'data-i="' + i + '"') + '</div>'; }).join("") + '</div>';
      return h + carte(texte("Nouveau sujet", "nom", "", 'maxlength="60"') + champ("Minutes", "min", "5") + bouton("ajouter", "Ajouter", "second"));
    },
    init: function () {
      function montrer() {
        var l = sujets(), total = l.reduce(function (s, x) { return s + x.m; }, 0), passe = l.reduce(function (s, x, i) { return s + passeSujet(i); }, 0), s = l[reu.i];
        if (!s) return dire('<p>Réunion prévue : <b>' + total + ' minutes</b>, ' + l.length + ' sujet(s).</p>');
        var reste = s.m * 60 - passeSujet(reu.i);
        if (reste <= 0 && !reu.sonne[reu.i]) { reu.sonne[reu.i] = true; try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) { } }
        dire('<p><b>' + esc(s.n) + '</b></p><div class="op-grand' + (reste < 0 ? " op-depasse" : "") + '">' + chrono(reste < 0 ? -reste : reste) + '</div><p class="doux">' + (reste < 0 ? "de dépassement" : "restantes") + ' · réunion : ' + chrono(passe) + ' sur ' + total + ':00</p>');
      }
      montrer(); chaque(500, montrer);
    },
    act: {
      jouer: function () { if (!sujets().length) return; if (reu.marche) figer(); else { if (reu.i < 0) reu.i = 0; reu.debut = Date.now(); reu.marche = true; } I.rafraichir(); },
      suivant: function () { var l = sujets(); if (reu.i >= l.length - 1) { figer(); I.rafraichir(); I.toast("C'était le dernier sujet."); return; } var m = reu.marche; figer(); reu.i++; if (m) { reu.debut = Date.now(); reu.marche = true; } I.rafraichir(); },
      zero: function () { reu = { i: -1, debut: 0, cumul: [], marche: false, sonne: {} }; I.rafraichir(); },
      ajouter: function () { var n = String(v("nom", "")).trim(), m = nb("min"); if (!n || !(m > 0 && m <= 600)) { I.toast("Indique un sujet et des minutes."); return; } sujets().push({ n: n, m: m }); sauver(); delete E[cle("nom")]; I.rafraichir(); },
      oter: function (b) { sujets().splice(+b.getAttribute("data-i"), 1); reu = { i: -1, debut: 0, cumul: [], marche: false, sonne: {} }; sauver(); I.rafraichir(); }
    } });

  var direct = { debut: 0, cumul: 0 };
  function coutTotal(sec) {
    var h = sec / 3600, n = nb("nb") || 0, t = nb("taux") || 0, r = { gens: n * t * h, prod: 0, frais: 0 };
    if (lu("type", "reunion") === "arret") { r.prod = (nb("cadence") || 0) * (nb("marge") || 0) * h; r.frais = nb("frais") || 0; }
    r.total = r.gens + r.prod + r.frais; return r;
  }
  outil({ id: "cout", groupe: "travail", titre: "Coût d'un arrêt", sous: "Ou d'une réunion, en euros", ic: "ic2-diamant", mots: "cout reunion arret panne production argent",
    html: function () {
      var a = lu("type", "reunion") === "arret";
      return segments("type", [["reunion", "Réunion"], ["arret", "Arrêt de production"]]) + deux(champ("Personnes concernées", "nb", "5"), champ("Coût d'une heure par personne (€)", "taux", "30")) + champ("Durée (minutes)", "min", "60") +
        (a ? deux(champ("Unités non produites par heure", "cadence", ""), champ("Marge perdue par unité (€)", "marge", "")) + champ("Frais fixes en plus (€)", "frais", "") : "") + res() + boutons(bouton("direct", direct.debut ? "Arrêter le compteur" : "Compteur en direct", "second"), bouton("zero", "Remettre à zéro", "discret")) + res("live") + carte('<p class="doux">Le coût d\'une heure doit inclure les charges. C\'est une estimation.</p>');
    },
    maj: function () {
      var m = nb("min");
      if (!pos(nb("nb"), nb("taux")) && lu("type", "reunion") !== "arret") return dire(VIDE);
      if (!(m >= 0)) return dire(VIDE);
      var r = coutTotal(m * 60), l = [["Temps des personnes", eur(r.gens)]];
      if (lu("type", "reunion") === "arret") l.push(["Marge perdue", eur(r.prod)], ["Frais fixes", eur(r.frais)]);
      dire(grand(eur(r.total), "pour " + duree(m)) + paires(l));
    },
    init: function () { function m() { var s = direct.cumul + (direct.debut ? (Date.now() - direct.debut) / 1000 : 0); dire(s ? grand(eur(coutTotal(s).total), "compteur : " + chrono(s)) : '<p class="doux">Le compteur en direct s\'affiche ici.</p>', "live"); } m(); chaque(500, m); },
    act: {
      direct: function (b) { if (direct.debut) { direct.cumul += (Date.now() - direct.debut) / 1000; direct.debut = 0; } else direct.debut = Date.now(); b.textContent = direct.debut ? "Arrêter le compteur" : "Compteur en direct"; },
      zero: function () { direct = { debut: 0, cumul: 0 }; I.rafraichir(); }
    } });

  // Sonomètre : pondération A calculée sur le spectre
  function poidsA(f) { var f2 = f * f; var r = (148693636 * f2 * f2) / ((f2 + 424.36) * Math.sqrt((f2 + 11599.29) * (f2 + 544496.41)) * (f2 + 148693636)); return r * r * Math.pow(10, 0.2); }
  var son = { brut: null, n: 0, somme: 0, max: -999 };
  outil({ id: "son", groupe: "travail", titre: "Sonomètre", sous: "Niveau de bruit, à titre indicatif", ic: "ic-son", mots: "bruit decibel db micro volume sonore",
    html: function () {
      var k = D().etalon.son;
      return res() + boutons(bouton("jouer", "Démarrer"), bouton("stop", "Arrêter", "discret")) +
        carte('<h3>Étalonnage</h3><p class="doux">' + (k == null ? "Pas encore fait : les valeurs sont approximatives." : "Fait (réglage de " + fmt(k, 1) + " dB).") + ' Mesure le même son avec un vrai sonomètre, tape sa valeur, puis valide.</p>' + champ("Valeur du vrai sonomètre (dB)", "ref", "") + boutons(bouton("etalonner", "Étalonner", "second"), bouton("oublier", "Effacer l'étalonnage", "discret"))) +
        carte('<h3>Repères au travail (moyenne sur 8 heures)</h3>' + paires([["80 dB(A)", "première action de l'employeur"], ["85 dB(A)", "action renforcée"], ["87 dB(A)", "limite à ne pas dépasser, protections comprises"]]) + '<p class="doux">Un téléphone n\'est pas un instrument de mesure : seul un mesurage fait dans les règles compte.</p>', "op-alerte") + sources("bruit");
    },
    init: function () { dire('<p class="doux">Touche « Démarrer ».</p>'); },
    act: {
      jouer: function () {
        arreterTout(); son = { brut: null, n: 0, somme: 0, max: -999 };
        var non = function () { dire('<p>Le micro n\'est pas disponible dans cette version de l\'appli, ou tu l\'as refusé.</p>'); };
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return non();
        var mort = false; alArret(function () { mort = true; }); dire('<p>Ouverture du micro…</p>');
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (flux) {
          var couper = function () { flux.getTracks().forEach(function (t) { t.stop(); }); };
          if (mort) return couper();
          var ctx = new AC(), an = ctx.createAnalyser(); an.fftSize = 4096; ctx.createMediaStreamSource(flux).connect(an); if (ctx.resume) ctx.resume();
          alArret(function () { couper(); ctx.close(); });
          var t = new Float32Array(an.fftSize), pa = [];
          chaque(250, function () {
            an.getFloatTimeDomainData(t);
            var i, e = 0; for (i = 0; i < t.length; i++) e += t[i] * t[i]; e /= t.length;
            // part des graves et aigus atténuée selon la courbe A, d'après le spectre
            var sp = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(sp);
            var tot = 0, ta = 0; for (i = 1; i < sp.length; i++) { var p = Math.pow(10, sp[i] / 10); if (!isFinite(p)) continue; tot += p; ta += p * (pa[i] || (pa[i] = poidsA(i * ctx.sampleRate / an.fftSize))); }
            if (!(e > 0) || !(tot > 0)) return dire('<p>Aucun son capté.</p>');
            son.brut = 10 * Math.log(e * ta / tot) / Math.LN10;
            var k = D().etalon.son, val = son.brut + (k == null ? 94 : k);
            son.n++; son.somme += Math.pow(10, val / 10); if (son.n > 2) son.max = Math.max(son.max, val);
            dire(grand(fmt(val, 0) + " dB(A)", k == null ? "non étalonné, à titre indicatif" : "étalonné, à titre indicatif") + paires([["Moyenne", fmt(10 * Math.log(son.somme / son.n) / Math.LN10, 0) + " dB(A)"], ["Maximum", son.max > -999 ? fmt(son.max, 0) + " dB(A)" : "…"]]));
          });
        }).catch(function () { if (!mort) non(); });
      },
      stop: function () { arreterTout(); I.toast("Micro coupé."); },
      etalonner: function () { var r = nb("ref"); if (!(r > 20 && r < 140)) { I.toast("Tape la valeur lue sur le vrai sonomètre."); return; } if (son.brut == null) { I.toast("Démarre d'abord la mesure."); return; } D().etalon.son = r - son.brut; sauver(); I.toast("Étalonnage enregistré."); },
      oublier: function () { delete D().etalon.son; sauver(); I.rafraichir(); }
    } });
  // ================= BRICOLAGE =================
  var mes = { source: null, pts: [] };
  var REFS = { a4: ["Feuille A4", 210, 297], carte: ["Carte bancaire", 85.6, 53.98] };
  function distanceSurPlan(pts, l, h) {
    var H = homographie(pts.slice(0, 4), [{ x: 0, y: 0 }, { x: l, y: 0 }, { x: l, y: h }, { x: 0, y: h }]); if (!H) return NaN;
    var w = function (p) { return H[6] * p.x + H[7] * p.y + H[8]; };
    if (w(pts[4]) * w(pts[0]) <= 0 || w(pts[5]) * w(pts[0]) <= 0) return NaN;
    return dist(projeter(H, pts[4]), projeter(H, pts[5]));
  }
  function mesure(pts, ref, pixel) {
    var r = REFS[ref], large = dist(pts[0], pts[1]) + dist(pts[3], pts[2]), haut = dist(pts[0], pts[3]) + dist(pts[1], pts[2]);
    var l = large >= haut ? Math.max(r[1], r[2]) : Math.min(r[1], r[2]), h = large >= haut ? Math.min(r[1], r[2]) : Math.max(r[1], r[2]);
    var d = distanceSurPlan(pts, l, h); if (!isFinite(d)) return null;
    // erreur : on bouge chaque point posé de quelques pixels et on regarde l'effet sur le résultat
    var s = 0;
    for (var i = 0; i < 6; i++) ["x", "y"].forEach(function (k) {
      var m = 0; [-pixel, pixel].forEach(function (e) { var c = pts.map(function (p) { return { x: p.x, y: p.y }; }); c[i][k] += e; var x = distanceSurPlan(c, l, h); if (isFinite(x)) m = Math.max(m, Math.abs(x - d)); });
      s += m * m;
    });
    return { mm: d, err: Math.sqrt(s + Math.pow(0.02 * d, 2)) };
  }
  outil({ id: "mesurer", groupe: "brico", titre: "Mesurer sur photo", sous: "Avec une feuille A4 ou une carte", ic: "ic-photo", mots: "mesure dimension longueur photo a4 metre",
    html: function () {
      var h = choix("Repère posé à plat", "ref", [["a4", "Feuille A4 (21 × 29,7 cm)"], ["carte", "Carte bancaire (85,6 × 54 mm)"]]) + entreePhoto("photo", mes.source ? "Reprendre la photo" : "Prendre la photo");
      if (mes.source) h += carte('<p>Touche les 4 coins du repère en tournant : <b>1</b> haut gauche, <b>2</b> haut droite, <b>3</b> bas droite, <b>4</b> bas gauche. Puis les 2 bouts à mesurer : <b>5</b> et <b>6</b>. Tu peux glisser un point.</p>') + '<canvas id="op-toile" class="op-toile" aria-label="Photo à mesurer"></canvas>' + boutons(bouton("defaire", "Retirer le dernier point", "discret"), bouton("vider", "Effacer les points", "discret"));
      return h + res() + carte('<p><b>Ce n\'est jamais une cote de découpe.</b> Le repère et la longueur mesurée doivent être sur la même surface plate. Rien en hauteur ni en profondeur. Vérifie au mètre.</p>', "op-alerte") + sources("iso216", "iso7810");
    },
    init: function () { var c = el("toile"); if (c && mes.source) mes.peindre = pointeur(c, mes.source, mes.pts, 6, function (x, k) { x.lineWidth = 3 * k; x.strokeStyle = "#ffd60a"; x.beginPath(); mes.pts.slice(0, 4).forEach(function (p, i) { if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); }); if (mes.pts.length >= 4) x.closePath(); x.stroke(); if (mes.pts.length === 6) { x.strokeStyle = "#00e5ff"; x.beginPath(); x.moveTo(mes.pts[4].x, mes.pts[4].y); x.lineTo(mes.pts[5].x, mes.pts[5].y); x.stroke(); } }, function () { PAR_ID.mesurer.maj(); }); },
    maj: function () {
      if (!mes.source) return dire('<p class="doux">Prends la photo le plus en face possible, repère entier et net, près de ce que tu mesures.</p>');
      if (mes.pts.length < 6) return dire('<p>' + (mes.pts.length < 4 ? "Coins du repère : " + mes.pts.length + " sur 4." : "Bouts à mesurer : " + (mes.pts.length - 4) + " sur 2.") + '</p>');
      var c = el("toile"), k = c ? c.width / (c.getBoundingClientRect().width || c.width) : 1;
      var r = mesure(mes.pts, v("ref", "a4"), 4 * k);
      if (!r) return dire('<p>Points impossibles : reprends les 4 coins dans l\'ordre.</p>');
      var cm = r.mm / 10, e = Math.max(0.1, r.err / 10);
      dire(grand("environ " + (cm >= 100 ? fmt(cm / 100, 2) + " m" : fmt(cm, cm < 10 ? 1 : 0) + " cm"), "erreur possible : au moins " + fmt(e, 1) + " cm en plus ou en moins") + (r.err / r.mm > 0.1 ? '<p><b>Erreur forte : rapproche-toi ou prends la photo plus en face.</b></p>' : ""));
    },
    fichier: function (f) { lireImage(f, 2000).then(function (c) { mes.source = c; mes.pts = []; if (racine) I.rafraichir(); }).catch(function () { I.toast("Photo illisible."); }); },
    act: {
      defaire: function () { mes.pts.pop(); if (mes.peindre) mes.peindre(); PAR_ID.mesurer.maj(); },
      vider: function () { mes.pts.length = 0; if (mes.peindre) mes.peindre(); PAR_ID.mesurer.maj(); }
    } });

  // Inclinaison : direction de la pesanteur
  function gravite(f, rien) {
    var recu = false, lisse = null;
    ecouter(window, "devicemotion", function (e) {
      var g = e.accelerationIncludingGravity; if (!g || g.x == null || g.z == null) return;
      recu = true; lisse = lisse ? { x: lisse.x + 0.25 * (g.x - lisse.x), y: lisse.y + 0.25 * (g.y - lisse.y), z: lisse.z + 0.25 * (g.z - lisse.z) } : { x: g.x, y: g.y, z: g.z };
      var n = Math.hypot(lisse.x, lisse.y, lisse.z); if (n > 1) f({ x: lisse.x / n, y: lisse.y / n, z: lisse.z / n });
    });
    var t = setTimeout(function () { if (!recu) rien(); }, 1500); alArret(function () { clearTimeout(t); });
  }
  var DEG = 180 / Math.PI;
  var ang = { source: null, pts: [], zero: 0, brut: null };
  function angleTrois(a, s, b) { var x = Math.atan2(a.y - s.y, a.x - s.x), y = Math.atan2(b.y - s.y, b.x - s.x), d = Math.abs(x - y) * DEG; return d > 180 ? 360 - d : d; }
  outil({ id: "angle", groupe: "brico", titre: "Mesurer un angle", sous: "Au capteur ou sur une photo", ic: "ic2-puzzle", mots: "angle inclinaison pente degre rapporteur",
    html: function () {
      var h = segments("mode", [["capteur", "Capteur"], ["photo", "Sur photo"]]);
      if (lu("mode", "capteur") === "capteur") h += res() + boutons(bouton("zero", "Mettre à zéro ici"), bouton("absolu", "Revenir à l'horizontale", "discret")) + carte('<p class="doux">Pose un bord du téléphone contre la surface, écran face à toi. « Mettre à zéro ici » mesure ensuite l\'écart avec cette position.</p>');
      else { h += entreePhoto("photo", ang.source ? "Reprendre la photo" : "Prendre la photo"); if (ang.source) h += carte('<p>Touche 3 points : <b>1</b> sur un côté, <b>2</b> au sommet de l\'angle, <b>3</b> sur l\'autre côté.</p>') + '<canvas id="op-toile" class="op-toile" aria-label="Photo"></canvas>' + bouton("vider", "Effacer les points", "discret"); h += res() + carte('<p class="doux">Prends la photo bien en face : de biais, l\'angle est faux.</p>'); }
      return h;
    },
    init: function () {
      if (lu("mode", "capteur") === "capteur") {
        dire('<p class="doux">Lecture du capteur…</p>');
        gravite(function (g) {
          if (Math.abs(g.z) > 0.9) return dire('<p>Tiens le téléphone debout, sur un de ses bords.</p>');
          var a = Math.atan2(g.x, g.y) * DEG; ang.brut = a;
          var e = a - ang.zero; e = ((e + 540) % 360) - 180; if (!ang.zero) { e = ((a % 90) + 90) % 90; if (e > 45) e -= 90; }
          dire(grand(fmt(Math.abs(e), 1) + " °", ang.zero ? "écart avec la position de départ" : "écart avec l'horizontale ou la verticale") + (ang.zero ? "" : '<p class="doux">Pente : ' + (Math.abs(e) < 44.9 ? fmt(Math.abs(Math.tan(e / DEG)) * 100, 1) + " %" : "100 %") + '</p>'));
        }, function () { dire('<p>Ce téléphone ne donne pas son inclinaison ici.</p>'); });
      } else if (ang.source) ang.peindre = pointeur(el("toile"), ang.source, ang.pts, 3, function (x, k) { x.strokeStyle = "#ffd60a"; x.lineWidth = 3 * k; x.beginPath(); ang.pts.forEach(function (p, i) { if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); }); x.stroke(); }, function () { PAR_ID.angle.maj(); });
    },
    maj: function () { if (lu("mode", "capteur") !== "photo") return; if (ang.pts.length < 3) return dire('<p class="doux">' + (ang.source ? ang.pts.length + " point(s) sur 3." : "Choisis une photo.") + '</p>'); dire(grand(fmt(angleTrois(ang.pts[0], ang.pts[1], ang.pts[2]), 1) + " °", "angle au point 2, à quelques degrés près")); },
    fichier: function (f) { lireImage(f, 1800).then(function (c) { ang.source = c; ang.pts = []; if (racine) I.rafraichir(); }).catch(function () { I.toast("Photo illisible."); }); },
    act: { zero: function () { if (ang.brut == null) return; ang.zero = ang.brut || 0.0001; I.toast("Zéro pris ici."); }, absolu: function () { ang.zero = 0; }, vider: function () { ang.pts.length = 0; if (ang.peindre) ang.peindre(); PAR_ID.angle.maj(); } } });

  var niv = null;
  outil({ id: "niveau", groupe: "brico", titre: "Niveau à bulle", sous: "À plat ou sur la tranche", ic: "ic-pleine3", mots: "niveau bulle horizontal droit aplomb etalonnage",
    html: function () {
      return '<div class="op-niveau"><div class="op-cible"></div><div class="op-bulle" id="op-bulle"></div></div>' + res() + boutons(bouton("etalonner", "Étalonner ici"), bouton("oublier", "Effacer l'étalonnage", "discret")) + carte('<p class="doux">Pour étalonner : pose le téléphone sur une surface que tu sais bien horizontale (ou bien verticale, s\'il est sur la tranche), puis touche « Étalonner ici ».</p>');
    },
    init: function () {
      niv = null; dire('<p class="doux">Lecture du capteur…</p>');
      gravite(function (g) {
        var plat0 = Math.abs(g.z) > 0.7, k = D().etalon, e = (plat0 ? k.plat : k.tranche) || { x: 0, y: 0 }, x, y;
        if (plat0) { x = Math.asin(g.x) * DEG; y = Math.asin(g.y) * DEG; }
        else { var a = Math.atan2(g.x, g.y) * DEG; x = ((a % 90) + 90) % 90; if (x > 45) x -= 90; y = 0; }
        niv = { plat: plat0, x: x, y: y };
        x -= e.x; y -= e.y;
        var b = el("bulle"), droit = Math.abs(x) < 0.5 && Math.abs(y) < 0.5;
        if (b) { b.style.left = (50 + Math.max(-42, Math.min(42, x * 4))) + "%"; b.style.top = (50 - Math.max(-42, Math.min(42, y * 4))) + "%"; b.classList.toggle("op-droit", droit); }
        dire(grand(droit ? "De niveau" : plat0 ? fmt(Math.abs(x), 1) + " ° · " + fmt(Math.abs(y), 1) + " °" : fmt(Math.abs(x), 1) + " °", plat0 ? "à plat : gauche-droite et haut-bas" : "sur la tranche") + ((plat0 ? k.plat : k.tranche) ? '<p class="doux">Étalonné.</p>' : ""));
      }, function () { dire('<p>Ce téléphone ne donne pas son inclinaison ici.</p>'); });
    },
    act: { etalonner: function () { if (!niv) { I.toast("Aucune mesure du capteur."); return; } D().etalon[niv.plat ? "plat" : "tranche"] = { x: niv.x, y: niv.y }; sauver(); I.toast("Étalonnage enregistré."); }, oublier: function () { delete D().etalon.plat; delete D().etalon.tranche; sauver(); I.toast("Étalonnage effacé."); } } });

  outil({ id: "revet", groupe: "brico", titre: "Peinture et sols", sous: "Peinture, carrelage, parquet", ic: "ic2-crayon", mots: "peinture carrelage parquet surface pot paquet chute",
    html: function () {
      var t = lu("t", "peinture"), h = segments("t", [["peinture", "Peinture"], ["carrelage", "Carrelage"], ["parquet", "Parquet"]]);
      if (t === "peinture") h += deux(champ("Tour de la pièce ou largeur du mur (m)", "larg", ""), champ("Hauteur (m)", "haut", "2,5")) + champ("Portes et fenêtres à enlever (m²)", "ouv", "0") + champ("Plafond ou autre surface en plus (m²)", "plus", "0") + deux(champ("Nombre de couches", "couches", "2"), champ("Rendement écrit sur le pot (m² par litre)", "rend", "")) + champ("Contenance d'un pot (L)", "pot", "");
      else {
        h += deux(champ("Longueur de la pièce (m)", "long", ""), champ("Largeur (m)", "large", "")) + champ("Marge pour les chutes (%), à ton choix", "chute", "10");
        if (t === "carrelage") h += deux(champ("Carreau : longueur (cm)", "cl", "60"), champ("Carreau : largeur (cm)", "cw", "60")) + champ("Carreaux par boîte", "boite", "");
        else h += champ("Surface d'un paquet (m²)", "paquet", "");
      }
      return h + res() + carte('<p class="doux">' + (t === "peinture" ? "Le rendement change avec le support et la peinture : prends celui du pot." : "Plus de coupes (pose en diagonale, petite pièce) veut dire plus de chutes. Vérifie la marge avec la notice ou le poseur, et garde quelques pièces en réserve.") + '</p>');
    },
    maj: function () {
      var t = lu("t", "peinture");
      if (t === "peinture") {
        var l = nb("larg"), h = nb("haut"), o = nb("ouv") || 0, p = nb("plus") || 0, c = nb("couches"), r = nb("rend"), pot = nb("pot");
        if (!pos(l, h, c, r)) return dire('<p class="doux">Remplis les dimensions, les couches et le rendement du pot.</p>');
        var s = Math.max(0, l * h - o + p), lit = s * c / r, li = [["Surface à peindre", fmt(s, 2) + " m²"], ["Peinture", fmt(lit, 2) + " L"]];
        if (pot > 0) li.push(["Pots à acheter", String(Math.ceil(lit / pot - 1e-9))]);
        return dire(grand(fmt(lit, 1) + " L", pot > 0 ? Math.ceil(lit / pot - 1e-9) + " pot(s)" : "de peinture") + paires(li));
      }
      var a = nb("long"), b = nb("large"), ch = nb("chute");
      if (!pos(a, b) || !(ch >= 0)) return dire(VIDE);
      var surf = a * b, avec = surf * (1 + ch / 100), lj = [["Surface de la pièce", fmt(surf, 2) + " m²"], ["Avec les chutes", fmt(avec, 2) + " m²"]];
      if (t === "carrelage") {
        var cl = nb("cl") / 100, cw = nb("cw") / 100, bo = nb("boite"); if (!pos(cl, cw)) return dire(VIDE);
        var n = Math.ceil(avec / (cl * cw) - 1e-9); lj.push(["Carreaux", String(n)]); if (bo > 0) lj.push(["Boîtes", String(Math.ceil(n / bo))]);
        return dire(grand(n + " carreaux", bo > 0 ? Math.ceil(n / bo) + " boîte(s)" : "") + paires(lj));
      }
      var pq = nb("paquet"); if (!(pq > 0)) return dire(grand(fmt(avec, 2) + " m²", "à acheter") + paires(lj));
      dire(grand(Math.ceil(avec / pq - 1e-9) + " paquets", fmt(Math.ceil(avec / pq - 1e-9) * pq, 2) + " m² achetés") + paires(lj));
    } });

  var DOSE = { courant: { nom: "Béton courant (dalle)", 35: [100, 5, 8, 17], 25: [70, 3.5, 5.5, 11] }, arme: { nom: "Béton armé", 35: [90, 4, 7, 17], 25: [65, 3, 5, 12] }, mortier: { nom: "Mortier courant", 35: [100, 10, 0, 17], 25: [70, 7, 0, 11] } };
  outil({ id: "beton", groupe: "brico", titre: "Béton et mortier", sous: "Nombre de sacs, sable, eau", ic: "ic-pleine1", mots: "beton mortier ciment sac dalle chape sable gravier",
    html: function () {
      var mode = lu("mode", "ciment");
      var h = segments("mode", [["ciment", "Sac de ciment"], ["pret", "Sac prêt à gâcher"]]) + choix("Ouvrage", "ouv", mode === "ciment" ? [["courant", DOSE.courant.nom], ["arme", DOSE.arme.nom], ["mortier", DOSE.mortier.nom]] : [["courant", "Béton"], ["mortier", "Mortier"]]) + deux(champ("Longueur (m)", "long", ""), champ("Largeur (m)", "larg", "")) + champ("Épaisseur (cm)", "ep", "10") + choix("Poids d'un sac", "sac", [["35", "35 kg"], ["25", "25 kg"]]);
      return h + res() + carte('<p class="doux">Quantités indicatives des fabricants, à ajuster selon l\'humidité du sable. Prévois une petite réserve. Pour un ouvrage porteur, fais valider le dosage et le ferraillage par un professionnel.</p>') + sources("lafarge", "vicat", "vicatB", "vicatM");
    },
    maj: function () {
      var mode = lu("mode", "ciment"), o = v("ouv", "courant"), a = nb("long"), b = nb("larg"), e = nb("ep"), sac = v("sac", "35");
      if (!pos(a, b, e)) return dire(VIDE);
      var vol = a * b * e / 100, litres = vol * 1000;
      if (mode === "pret") {
        if (o === "mortier") { var bas = a * b * e * 20, haut = a * b * e * 22, n1 = Math.ceil(bas / +sac - 1e-9), n2 = Math.ceil(haut / +sac - 1e-9); return dire(grand(n1 === n2 ? n1 + " sacs" : n1 + " à " + n2 + " sacs", "de mortier prêt à gâcher de " + sac + " kg") + paires([["Volume", fmt(litres, 0) + " L"], ["Poids de mortier", fmt(bas, 0) + " à " + fmt(haut, 0) + " kg"]])); }
        var parM3 = sac === "35" ? 55 : 80, n = Math.ceil(vol * parM3 - 1e-9);
        return dire(grand(n + " sacs", "de béton prêt à gâcher de " + sac + " kg") + paires([["Volume", fmt(litres, 0) + " L (" + fmt(vol, 3) + " m³)"], ["Poids total", fmt(n * +sac, 0) + " kg"]]));
      }
      var d = (DOSE[o] || DOSE.courant)[sac], k = litres / d[0], nbs = Math.ceil(k - 1e-9);
      var l = [["Volume", fmt(litres, 0) + " L (" + fmt(vol, 3) + " m³)"], ["Sacs de ciment de " + sac + " kg", String(nbs)], ["Sable", fmt(k * d[1], 0) + " seaux de 10 L"]];
      if (d[2]) l.push(["Gravillons", fmt(k * d[2], 0) + " seaux de 10 L"]);
      l.push(["Eau", "environ " + fmt(k * d[3], 0) + " L"]);
      dire(grand(nbs + " sacs", "de ciment") + paires(l));
    } });

  var CHEVILLES = [[5, 35, "3 à 4"], [6, 40, "4 à 5"], [8, 50, "4,5 à 6"], [10, 60, "6 à 8"]];
  var MURS = { beton: ["Béton ou pierre", "Foret à béton"], pleine: ["Brique pleine", "Foret à béton"], creux: ["Brique ou bloc creux", "Foret à béton"], cellulaire: ["Béton cellulaire", "Foret à béton"], platre: ["Plaque de plâtre", "Foret au bon diamètre"] };
  outil({ id: "vis", groupe: "brico", titre: "Vis, chevilles et forets", sous: "Selon le mur et la vis", ic: "ic2-cle", mots: "vis cheville foret percer mur fixation",
    html: function () {
      return choix("Ton mur", "mur", Object.keys(MURS).map(function (k) { return [k, MURS[k][0]]; })) + choix("Diamètre de ta vis", "vis", [["3", "3 mm"], ["3.5", "3,5 mm"], ["4", "4 mm"], ["4.5", "4,5 mm"], ["5", "5 mm"], ["6", "6 mm"], ["7", "7 mm"], ["8", "8 mm"]], "5") + res() +
        carte('<p><b>Avant de percer :</b> vérifie qu\'il n\'y a ni câble ni tuyau derrière (détecteur). Pour une charge lourde, un élément en hauteur ou un doute sur le mur, regarde les charges admises par le fabricant ou demande à un professionnel.</p>', "op-alerte") + carte('<p class="doux">Cotes d\'une cheville universelle précise (DuoPower de Fischer). Une autre cheville a ses propres cotes : lis sa boîte.</p>') + sources("fischer");
    },
    maj: function () {
      var vis = +v("vis", "5"), mur = v("mur", "beton"), l = CHEVILLES.filter(function (c) { var p = c[2].replace(/,/g, ".").split(" à "); return vis >= +p[0] && vis <= +p[1]; });
      if (!l.length) return dire('<p>Pas de cheville vérifiée pour cette vis.</p>');
      dire(l.map(function (c) { return grand("Cheville de " + c[0] + " mm", MURS[mur][1] + " de " + c[0] + " mm") + paires([["Trou : profondeur au moins", c[1] + " mm (modèle court)"], ["Vis acceptées", c[2] + " mm"]]); }).join("") + (mur === "platre" ? '<p class="doux">Plaque de plâtre : la charge admise est faible. Vérifie la fiche du fabricant.</p>' : ""));
    } });

  outil({ id: "elec", groupe: "brico", titre: "Électricité", sous: "Watts, ampères et coût", ic: "ic2-bougie", mots: "electricite watt ampere volt kilowatt consommation cout",
    html: function () {
      var t = lu("type", "mono");
      return segments("type", [["mono", "Prise ordinaire"], ["tri", "Triphasé"]]) + choix("Je connais", "connu", [["w", "la puissance (watts)"], ["a", "l'intensité (ampères)"]]) + champ("Valeur", "val", "") + deux(champ("Tension (volts)", "u_" + t, t === "tri" ? "400" : "230"), champ("Facteur de puissance (1 pour un chauffage)", "cos", "1")) + deux(champ("Heures d'utilisation par jour", "h", "1"), champ("Prix du kWh sur ta facture (€)", "prix", "")) + res() +
        carte('<p><b>Ce calcul ne dit pas quel câble, quelle prise ni quel disjoncteur poser.</b> Pour toute installation ou modification, fais appel à un électricien.</p>', "op-alerte");
    },
    maj: function () {
      var t = lu("type", "mono"), x = nb("val"), u = nb("u_" + t), cos = nb("cos"), h = nb("h"), prix = nb("prix"), k = t === "tri" ? Math.sqrt(3) : 1;
      if (!pos(x, u, cos) || cos > 1) return dire('<p class="doux">Remplis la valeur, la tension et un facteur entre 0 et 1.</p>');
      var w = v("connu", "w") === "w" ? x : x * u * cos * k, a = w / (u * cos * k), l = [["Puissance", fmt(w, 1) + " W"], ["Intensité", fmt(a, 2) + " A"]];
      if (h >= 0 && h <= 24) { var kwh = w / 1000 * h; l.push(["Énergie par jour", fmt(kwh, 3) + " kWh"], ["Énergie par an", fmt(kwh * 365, 1) + " kWh"]); if (prix > 0) l.push(["Coût par jour", eur(kwh * prix)], ["Coût par an", eur(kwh * prix * 365)]); }
      dire(grand(v("connu", "w") === "w" ? fmt(a, 2) + " A" : fmt(w, 0) + " W") + paires(l));
    } });

  var piste = null;
  function ecranBlanc() {
    var d = document.createElement("div"); d.className = "op-blanc"; d.innerHTML = '<button type="button" class="bouton discret">Fermer la lumière</button>';
    document.body.appendChild(d); var fin = function () { d.remove(); }; d.querySelector("button").onclick = fin; alArret(fin);
  }
  outil({ id: "lampe", groupe: "brico", titre: "Lampe, loupe, boussole", sous: "Trois outils de poche", ic: "ic-pleine1", mots: "lampe torche lumiere loupe zoom boussole nord",
    html: function () {
      var m = lu("mode", "lampe"), h = segments("mode", [["lampe", "Lampe"], ["loupe", "Loupe"], ["boussole", "Boussole"]]);
      if (m === "lampe") h += (N && N.lampe ? boutons(bouton("allumer", "Allumer la lampe"), bouton("eteindre", "Éteindre", "discret")) : carte('<p>La lampe du téléphone n\'est pas encore reliée dans cette version. L\'écran blanc éclaire à sa place : monte la luminosité.</p>')) + bouton("blanc", "Écran blanc", "second plein");
      else if (m === "loupe") h += boutons(bouton("loupe", "Loupe en direct"), entreePhoto("photo", "Photo à agrandir")) + '<label class="champ">Grossissement<input type="range" id="op-zoom" min="1" max="6" step="0.5" value="' + esc(lu("zoom", "2")) + '"></label><div class="op-loupe"><video id="op-video" playsinline muted hidden></video><img id="op-img" alt="Photo agrandie" hidden></div>' + res();
      else h += '<div class="op-boussole"><div class="op-aiguille" id="op-aiguille"><b>N</b></div><div class="op-repere"></div></div>' + res() + carte('<p class="doux">Tiens le téléphone à plat, loin du métal et des aimants. Si la direction est fausse, fais quelques huit en l\'air.</p>');
      return h;
    },
    init: function () {
      var m = lu("mode", "lampe");
      if (m === "lampe") alArret(function () { if (piste && N && N.lampe) { piste = null; try { N.lampe(false); } catch (e) { } } });
      if (m === "boussole") {
        var recu = false; dire('<p class="doux">Lecture de la boussole…</p>');
        var lire = function (e) {
          var a = e.alpha, cap = null;
          if (typeof e.webkitCompassHeading === "number") cap = e.webkitCompassHeading; else if (a != null && (e.type === "deviceorientationabsolute" || e.absolute)) cap = (360 - a) % 360;
          if (cap == null) return;
          recu = true; var ecran = (window.screen && screen.orientation && screen.orientation.angle) || 0; cap = (cap + ecran + 360) % 360;
          var g = el("aiguille"); if (g) g.style.transform = "rotate(" + (-cap) + "deg)";
          dire(grand(Math.round(cap) % 360 + " °", ["Nord", "Nord-est", "Est", "Sud-est", "Sud", "Sud-ouest", "Ouest", "Nord-ouest"][Math.round(cap / 45) % 8]));
        };
        ecouter(window, "deviceorientationabsolute", lire); ecouter(window, "deviceorientation", lire);
        var t = setTimeout(function () { if (!recu) dire('<p>Ce téléphone ne donne pas la direction du nord ici.</p>'); }, 2000); alArret(function () { clearTimeout(t); });
      }
    },
    maj: function () { var z = +v("zoom", "2"); qq(".op-loupe video, .op-loupe img").forEach(function (x) { x.style.transform = "scale(" + z + ")"; }); },
    fichier: function (f) { lireImage(f, 2400).then(function (c) { arreterTout(); var i = el("img"), vd = el("video"); if (!i) return; vd.hidden = true; i.src = c.toDataURL("image/jpeg", 0.9); i.hidden = false; }).catch(function () { I.toast("Photo illisible."); }); },
    act: {
      allumer: function () { var ok = N.lampe(true); if (ok === false) { I.toast("Lampe indisponible."); return; } piste = true; if (!arrets.length) alArret(function () { if (piste) { piste = null; try { N.lampe(false); } catch (e) { } } }); },
      eteindre: function () { piste = null; N.lampe(false); },
      blanc: ecranBlanc,
      loupe: function () { var vd = el("video"); arreterTout(); el("img").hidden = true; camera(vd, function () { PAR_ID.lampe.maj(); dire(""); }, function () { dire('<p>' + PAS_DIRECT + '</p>'); }); }
    } });
  // ================= TOUS LES JOURS =================
  // Calcul sans « eval » : lecture de l'expression signe par signe. « 200 + 20 % » donne 240.
  function calculer(s) {
    var t = String(s).replace(/\s/g, "").replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
    var j = t.match(/\d+(\.\d*)?|\.\d+|[-+*\/()%]/g); if (!j || j.join("") !== t) return NaN;
    var i = 0, prof = 0;
    function facteur() {
      var x = j[i];
      if (x === "-" || x === "+") { if (++prof > 200) return { v: NaN }; i++; var f = facteur(); return { v: x === "-" ? -f.v : f.v, pc: f.pc }; }
      var v0;
      if (x === "(") { if (++prof > 200) return { v: NaN }; i++; v0 = somme(); if (j[i] !== ")") return { v: NaN }; i++; }
      else if (x !== undefined && /^[\d.]/.test(x)) { v0 = parseFloat(x); i++; }
      else return { v: NaN };
      if (j[i] === "%") { i++; return { v: v0 / 100, pc: true }; }
      return { v: v0 };
    }
    function terme() { var a = facteur(); while (j[i] === "*" || j[i] === "/") { var op = j[i++], b = facteur(); a = { v: op === "*" ? a.v * b.v : a.v / b.v }; } return a; }
    function somme() { var a = terme().v; while (j[i] === "+" || j[i] === "-") { var op = j[i++], b = terme(), x = b.pc ? a * b.v : b.v; a = op === "+" ? a + x : a - x; } return a; }
    var r = somme(); return i === j.length && isFinite(r) ? parseFloat(r.toPrecision(12)) : NaN;
  }
  function ecrit(x) { return String(x).replace(".", ","); }
  var TOUCHES = ["MC", "MR", "M+", "M−", "(", ")", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "C", "0", ",", "=", "Effacer un signe"];
  outil({ id: "calc", groupe: "jours", titre: "Calculatrice", sous: "Pourcentages, TVA, mémoire", ic: "ic2-de", mots: "calcul tva pourcentage prix hors taxe",
    html: function () {
      var o = D();
      return champ("Calcul", "expr", "", 'autocomplete="off" inputmode="none" maxlength="120"') + res() + '<p class="doux" id="op-mem">' + (o.calcM ? "En mémoire : " + esc(fmt(o.calcM, 8)) : "Mémoire vide.") + '</p><div class="op-clavier">' + TOUCHES.map(function (t) { return '<button type="button" class="bouton ' + (/^\d$|,/.test(t) ? "discret" : t === "=" ? "" : "second") + (t.length > 3 ? " op-large" : "") + '" data-op="t" data-v="' + t + '">' + t + '</button>'; }).join("") + '</div>' +
        carte('<h3>TVA</h3>' + champ("Montant (€)", "montant", "") + deux(choix("Taux", "taux", [["20", "20 %"], ["10", "10 %"], ["5.5", "5,5 %"], ["2.1", "2,1 %"]]), choix("Ce montant est", "sens", [["ht", "hors taxes"], ["ttc", "toutes taxes comprises"]])) + res("tva") + '<p class="doux">Taux de France métropolitaine.</p>') +
        carte('<h3>Historique</h3>' + (o.calcH.length ? '<div class="op-histo">' + o.calcH.slice().reverse().map(function (l) { return '<button type="button" class="ligne" data-op="reprendre" data-v="' + esc(l[1]) + '">' + esc(l[0] + " = " + l[1]) + '</button>'; }).join("") + '</div>' + bouton("vider", "Effacer l'historique", "discret") : '<p class="doux">Aucun calcul.</p>')) + sources("tva");
    },
    maj: function () {
      var e = v("expr", ""), r = calculer(e);
      dire(!e ? '<div class="op-grand">0</div>' : isNaN(r) ? '<p class="doux">Calcul incomplet ou impossible.</p>' : grand(fmt(r, 8)));
      var m = nb("montant"), t = +v("taux", "20") / 100;
      if (!(m >= 0)) return dire('<p class="doux">Tape un montant.</p>', "tva");
      var ht = v("sens", "ht") === "ht" ? m : m / (1 + t);
      dire(paires([["Hors taxes", eur(ht)], ["TVA", eur(ht * t)], ["Toutes taxes comprises", eur(ht * (1 + t))]]), "tva");
    },
    act: {
      t: function (b) {
        var k = b.getAttribute("data-v"), o = D(), e = String(v("expr", "")), r = calculer(e);
        if (k === "C") e = "";
        else if (k === "Effacer un signe") e = e.slice(0, -1);
        else if (k === "=") { if (isNaN(r)) { I.toast("Calcul impossible."); return; } o.calcH.push([e, ecrit(r)]); while (o.calcH.length > 30) o.calcH.shift(); sauver(); mettre("expr", ecrit(r)); I.rafraichir(); return; }
        else if (k === "MC" || k === "M+" || k === "M−") { if (k === "MC") o.calcM = 0; else { if (isNaN(r)) { I.toast("Rien à mettre en mémoire."); return; } o.calcM = parseFloat((o.calcM + (k === "M+" ? r : -r)).toPrecision(12)); } sauver(); el("mem").textContent = o.calcM ? "En mémoire : " + fmt(o.calcM, 8) : "Mémoire vide."; return; }
        else if (k === "MR") e += ecrit(o.calcM < 0 ? "(" + o.calcM + ")" : o.calcM);
        else e += k;
        mettre("expr", e); PAR_ID.calc.maj();
      },
      reprendre: function (b) { mettre("expr", b.getAttribute("data-v")); PAR_ID.calc.maj(); window.scrollTo(0, 0); },
      vider: function () { D().calcH = []; sauver(); I.rafraichir(); }
    } });

  outil({ id: "musique", groupe: "jours", titre: "Quelle est cette musique ?", sous: "Ouvrir un reconnaisseur, noter le titre", ic: "ic-micro", mots: "musique chanson titre shazam reconnaitre",
    html: function () {
      var l = D().morceaux;
      return carte('<p>Super Papa ne reconnaît pas la musique tout seul : il n\'y a pas de moteur gratuit à mettre dedans. Ces boutons ouvrent un outil qui sait le faire.</p>') +
        boutons(bouton("shazam", "Ouvrir Shazam"), bouton("assistant", "Assistant vocal", "second")) + '<p class="doux">Avec l\'assistant, demande : « Quelle est cette chanson ? »</p>' +
        carte('<h3>Noter un morceau</h3>' + texte("Titre", "titre") + texte("Artiste", "artiste") + bouton("noter", "Garder", "second")) +
        '<div class="liste">' + (l.length ? l.slice().reverse().map(function (m) { return '<div class="ligne"><div class="corps"><b>' + esc(m.t) + '</b><span class="doux petit">' + esc((m.a ? m.a + " · " : "") + I.dateCourte(m.d)) + '</span></div>' + bouton("oter", "Retirer", "danger", 'data-id="' + m.id + '"') + '</div>'; }).join("") : '<div class="vide">Aucun morceau noté.</div>') + '</div>';
    },
    act: {
      shazam: function () { if (N && N.ouvrirOuInstaller) N.ouvrirOuInstaller("com.shazam.android"); else I.ouvrirLien("https://play.google.com/store/apps/details?id=com.shazam.android"); },
      assistant: function () { if (!N || !N.assistantVocal || N.assistantVocal() === false) I.toast("Aucun assistant vocal trouvé ici."); },
      noter: function () { var t = String(v("titre", "")).trim(); if (!t) { I.toast("Indique au moins le titre."); return; } D().morceaux.push({ id: I.id(), t: t, a: String(v("artiste", "")).trim(), d: I.aujourdhui() }); sauver(); delete E[cle("titre")]; delete E[cle("artiste")]; I.rafraichir(); },
      oter: function (b) { var o = D(); o.morceaux = o.morceaux.filter(function (m) { return m.id !== b.getAttribute("data-id"); }); sauver(); I.rafraichir(); }
    } });

  function pret(capital, taux, mois, assurance) {
    var r = taux / 100 / 12, m = r === 0 ? capital / mois : capital * r / (1 - Math.pow(1 + r, -mois)), c = Math.round(m * 100), reste = Math.round(capital * 100), tab = [], ti = 0;
    for (var i = 1; i <= mois; i++) { var int = Math.round(reste * r), pr = i === mois ? reste : Math.min(reste, c - int); reste -= pr; ti += int; tab.push({ n: i, m: (pr + int) / 100, i: int / 100, c: pr / 100, r: reste / 100 }); }
    return { mensualite: c / 100, interets: ti / 100, assurance: (assurance || 0) * mois, total: capital + ti / 100 + (assurance || 0) * mois, tableau: tab };
  }
  var dernierPret = null;
  outil({ id: "prets", groupe: "jours", titre: "Prêts et crédits", sous: "Mensualité, tableau, coût total", ic: "ic2-diamant", mots: "credit pret emprunt mensualite interet banque",
    html: function () { return champ("Montant emprunté (€)", "capital", "") + deux(champ("Taux par an (%), hors assurance", "taux", ""), champ("Durée (mois)", "mois", "48")) + champ("Assurance et frais par mois (€)", "ass", "0") + res() + boutons(bouton("voir", "Voir le tableau", "second"), bouton("export", "Exporter vers un tableur", "discret")) + '<div id="op-tab"></div>' + carte('<p class="doux">Calcul à mensualités constantes, à titre indicatif. L\'offre de la banque fait foi : compare les taux annuels effectifs globaux, qui incluent les frais.</p>'); },
    maj: function () {
      var c = nb("capital"), t = nb("taux"), m = nb("mois"), a = nb("ass") || 0, z = el("tab"); if (z) z.innerHTML = ""; dernierPret = null;
      if (!(c > 0 && c <= 1e9 && t >= 0 && t <= 100 && m >= 1 && m <= 600 && m % 1 === 0 && a >= 0)) return dire('<p class="doux">Montant, taux (0 à 100) et durée en mois (1 à 600).</p>');
      var p = dernierPret = pret(c, t, m, a);
      dire(grand(eur(p.mensualite + a), "par mois") + paires([["Mensualité du prêt", eur(p.mensualite)], ["Total des intérêts", eur(p.interets)], ["Assurance et frais", eur(p.assurance)], ["Coût du crédit", eur(p.interets + p.assurance)], ["Total remboursé", eur(p.total)], ["Dernière mensualité du prêt", eur(p.tableau[p.tableau.length - 1].m)]]));
    },
    act: {
      voir: function () { if (!dernierPret) { I.toast("Remplis d'abord le prêt."); return; } el("tab").innerHTML = '<div class="op-defile"><table class="op-table"><tr><th>Mois</th><th>Payé</th><th>Intérêts</th><th>Capital</th><th>Reste dû</th></tr>' + dernierPret.tableau.map(function (l) { return '<tr><td>' + l.n + '</td><td>' + fmt(l.m) + '</td><td>' + fmt(l.i) + '</td><td>' + fmt(l.c) + '</td><td>' + fmt(l.r) + '</td></tr>'; }).join("") + '</table></div>'; },
      "export": function () { if (!dernierPret) { I.toast("Remplis d'abord le prêt."); return; } csv("tableau-pret.csv", [["Mois", "Payé", "Intérêts", "Capital", "Reste dû"]].concat(dernierPret.tableau.map(function (l) { return [l.n, ecrit(l.m), ecrit(l.i), ecrit(l.c), ecrit(l.r)]; }))); }
    } });

  function partager(centimes, parts) {
    var tot = parts.reduce(function (s, p) { return s + p; }, 0), r = parts.map(function (p) { return Math.floor(centimes * p / tot); }), reste = centimes - r.reduce(function (s, x) { return s + x; }, 0);
    for (var i = 0; reste > 0; i = (i + 1) % r.length) if (parts[i] > 0) { r[i]++; reste--; }
    return r;
  }
  outil({ id: "addition", groupe: "jours", titre: "Partager l'addition", sous: "À parts égales ou non", ic: "ic-toque", mots: "addition restaurant partage note pourboire",
    html: function () { return champ("Total de l'addition (€)", "total", "") + deux(champ("Nombre de personnes", "nb", "2"), champ("Pourboire (%)", "pb", "0")) + texte("Parts, si elles sont inégales (exemple : 2 1 1)", "parts", "", 'maxlength="80"') + res(); },
    maj: function () {
      var t = nb("total"), n = nb("nb"), pb = nb("pb") || 0, s = String(v("parts", "")).trim(), parts;
      if (!(t > 0 && t < 1e9) || pb < 0) return dire(VIDE);
      if (s) { parts = s.split(/[\s;\/]+/).map(nombre); if (parts.some(function (x) { return !(x >= 0); }) || !parts.some(function (x) { return x > 0; }) || parts.length > 100) return dire('<p>Parts : des nombres séparés par des espaces.</p>'); }
      else { if (!(n >= 1 && n <= 100 && n % 1 === 0)) return dire('<p class="doux">Nombre de personnes : de 1 à 100.</p>'); parts = []; for (var i = 0; i < n; i++) parts.push(1); }
      var total = Math.round(t * (1 + pb / 100) * 100), r = partager(total, parts), egal = !s && r.every(function (x) { return x === r[0]; });
      dire(grand(egal ? eur(r[0] / 100) : eur(total / 100), egal ? "par personne" : "à partager") + paires((egal ? [] : r.map(function (x, i) { return ["Personne " + (i + 1), eur(x / 100)]; })).concat([["Total avec pourboire", eur(total / 100)]])));
    } });

  function hasard(n) { var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do { window.crypto.getRandomValues(a); } while (a[0] >= lim); return a[0] % n; }
  var JEUX = { min: "abcdefghijkmnopqrstuvwxyz", maj: "ABCDEFGHJKLMNPQRSTUVWXYZ", chi: "23456789", sym: "!@#$%&*+-=?_.:" };
  function motDePasse(long, jeux) {
    var tout = jeux.map(function (j) { return JEUX[j]; }).join(""), m = jeux.map(function (j) { return JEUX[j].charAt(hasard(JEUX[j].length)); });
    while (m.length < long) m.push(tout.charAt(hasard(tout.length)));
    for (var i = m.length - 1; i > 0; i--) { var k = hasard(i + 1), t = m[i]; m[i] = m[k]; m[k] = t; }
    return { mot: m.join(""), bits: long * Math.log(tout.length) / Math.LN2 };
  }
  var secret = null;
  outil({ id: "passe", groupe: "jours", titre: "Mots de passe solides", sous: "Tirés au hasard, jamais enregistrés", ic: "ic-cadenas", mots: "mot de passe securite generer code secret",
    html: function () {
      var cases = [["min", "Lettres minuscules"], ["maj", "Lettres majuscules"], ["chi", "Chiffres"], ["sym", "Signes"]];
      return '<label class="champ">Longueur : <span id="op-lv">' + esc(lu("long", "16")) + '</span><input type="range" id="op-long" min="10" max="40" value="' + esc(lu("long", "16")) + '"></label>' + cases.map(function (c) { return '<label class="bascule"><input type="checkbox" id="op-' + c[0] + '"' + (lu(c[0], true) ? " checked" : "") + '>' + c[1] + '</label>'; }).join("") + bouton("tirer", "Nouveau mot de passe", "plein") + res() + carte('<p class="doux">Il n\'est gardé nulle part : range-le dans un coffre à mots de passe. Un mot de passe différent pour chaque compte.</p>');
    },
    init: function () { secret = null; alArret(function () { secret = null; }); },
    maj: function (t) { var lv = el("lv"); if (!lv) return; lv.textContent = v("long", "16"); if (t || !secret) dire('<p class="doux">Touche le bouton pour en créer un.</p>'); },
    act: {
      tirer: function () {
        if (!window.crypto || !crypto.getRandomValues) { I.toast("Ce téléphone ne permet pas un tirage sûr."); return; }
        var j = ["min", "maj", "chi", "sym"].filter(function (k) { return v(k, true); }); if (!j.length) { I.toast("Coche au moins une famille."); return; }
        var r = motDePasse(+v("long", "16"), j); secret = r.mot;
        dire('<p class="op-code">' + esc(r.mot) + '</p><p>' + (r.bits >= 80 ? "Très solide." : r.bits >= 60 ? "Solide." : "Correct : allonge-le pour être plus tranquille.") + '</p>' + bouton("copier", "Copier", "second"));
      },
      copier: function () { if (secret) I.copier(secret); }
    } });

  // ---------- Branchement ----------
  OUTILS.forEach(function (o) { PAGES["op_" + o.id] = page(o); APRES["op_" + o.id] = apres(o); I.NOMS["op_" + o.id] = o.titre; });
  function tuile(o) { return '<button class="tuile" data-act="aller" data-page="op_' + o.id + '" data-mots="' + esc(plat(o.titre + " " + o.sous + " " + o.mots + " " + G[o.groupe])) + '">' + I.ico(o.ic) + '<b>' + esc(o.titre) + '</b><span>' + esc(o.sous) + '</span></button>'; }
  function plat(s) { s = String(s).toLowerCase(); return s.normalize ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : s; }
  var ancienOutils = PAGES.outils, ancienApres = APRES.outils, recherche = "";
  PAGES.outils = function (p) {
    var h = ancienOutils ? ancienOutils(p) : I.entete("Boîte à outils", "Outils", {});
    var i = h.indexOf('<div class="grille2">'); if (i < 0) i = h.length;
    var tete = h.slice(0, i), base = h.slice(i);
    var fav = D().fav.map(function (x) { return PAR_ID[x]; }).filter(Boolean);
    var haut = '<label class="champ">Chercher un outil<input id="op-cherche" type="search" autocomplete="off" value="' + esc(recherche) + '" placeholder="Exemple : béton, déchet, PDF"></label><p class="doux" id="op-aucun" hidden>Aucun outil trouvé.</p>';
    if (fav.length) haut += '<section class="section op-groupe"><h2>Favoris</h2><div class="grille2">' + fav.map(tuile).join("") + '</div></section>';
    var bas = "";
    ["travail", "produits", "brico", "jours"].forEach(function (g) { bas += '<section class="section op-groupe"><h2>' + G[g] + '</h2><div class="grille2">' + OUTILS.filter(function (o) { return o.groupe === g; }).map(tuile).join("") + '</div></section>'; });
    return tete + haut + '<div class="op-base">' + base + '</div>' + bas;
  };
  function filtrerOutils() {
    var z = document.getElementById("op-cherche"); if (!z) return;
    var t = plat(recherche).trim().split(/\s+/), vus = 0;
    Array.prototype.forEach.call(document.querySelectorAll("#ecran .tuile"), function (b) { var m = b.getAttribute("data-mots") || plat(b.textContent), ok = t.every(function (x) { return m.indexOf(x) >= 0; }); b.style.display = ok ? "" : "none"; if (ok) vus++; });
    Array.prototype.forEach.call(document.querySelectorAll("#ecran .op-groupe"), function (s) { s.style.display = Array.prototype.some.call(s.querySelectorAll(".tuile"), function (b) { return b.style.display !== "none"; }) ? "" : "none"; });
    var a = document.getElementById("op-aucun"); if (a) a.hidden = vus > 0;
  }
  APRES.outils = function (p) { arreterTout(); if (ancienApres) ancienApres(p); filtrerOutils(); };

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-op]"); if (!b) return;
    var a = b.getAttribute("data-op");
    if (a === "confirmer") { I.fermerFenetre(); if (confirmation) confirmation(); confirmation = null; return; }
    var o = PAR_ID[courantOutil]; if (!o) return;
    if (a === "favori") { var f = D().fav, k = f.indexOf(o.id); if (k >= 0) f.splice(k, 1); else f.push(o.id); sauver(); I.rafraichir(); return; }
    if (a === "seg") { mettre(b.getAttribute("data-n"), b.getAttribute("data-v")); I.rafraichir(); return; }
    if (o.act && o.act[a]) o.act[a](b);
  });
  function saisie(e) {
    var t = e.target;
    if (t.id === "op-cherche") { recherche = t.value; filtrerOutils(); return; }
    if (!racine || !t.id || t.id.indexOf("op-") !== 0 || !racine.contains(t)) return;
    var o = PAR_ID[courantOutil]; if (!o) return;
    if (t.getAttribute("data-fichier")) { if (e.type === "change" && t.files && t.files[0] && o.fichier) { var f = t.files[0]; t.value = ""; o.fichier(f, t.id.slice(3)); } return; }
    E[cle(t.id.slice(3))] = t.type === "checkbox" ? t.checked : t.value;
    if (o.maj) o.maj(t);
  }
  document.addEventListener("input", saisie);
  document.addEventListener("change", saisie);
  if (window.MutationObserver) new MutationObserver(function () { if (racine && !document.contains(racine)) { racine = null; arreterTout(); } }).observe(document.getElementById("ecran"), { childList: true });
  // Au retour, on relance seulement les capteurs et les minuteurs, sans redessiner la page :
  // sinon la photo que l'appareil photo vient de rendre serait perdue.
  document.addEventListener("visibilitychange", function () {
    if (!racine) return;
    if (document.hidden) { arreterTout(); return; }
    var o = PAR_ID[courantOutil];
    if (o && o.init && /^(angle|niveau|lampe|reunion|cout)$/.test(o.id) && I.courant().page === "op_" + o.id) { arreterTout(); o.init(); }
  });

  App._outilsPlus = { outils: OUTILS, etat: E, homographie: homographie, projeter: projeter };
  if (I.courant() && I.courant().page === "outils") I.rafraichir();
})();
