/* Le personnage qui explique l'appli : le même fichier dans toutes les applis.
   Réglages propres à chaque appli : window.GUIDE_CFG = {nom, dessin(), pages:{id:[titre, texte]}, page(), lirePage(), visite:[[titre, texte]], dire(t, r), taire(), voix(), lire(), ecrire(r), bas, tutoie, couleurs} */
(function () {
  'use strict';
  var CLE = 'guide-v1';
  function C() { return window.GUIDE_CFG || {}; }
  function v(k, d) { var x = C()[k]; return x == null || x === '' ? d : x; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var DEF = { venue: 'souvent', nouvelles: true, voixHaute: false, arrivee: 'glisse', cote: 'droite', taille: 60, voix: '', aigu: 1, vitesse: 1, volume: 1, vues: {}, jour: '' };
  var G = null;
  function R() {
    if (G) return G; var r = null; try { r = C().lire ? C().lire() : JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) {}
    G = r && typeof r === 'object' ? r : {}; var d = C().defaut || {}; for (var k in DEF) if (G[k] === undefined) G[k] = d[k] !== undefined ? d[k] : JSON.parse(JSON.stringify(DEF[k])); return G;
  }
  function garde() { try { if (C().ecrire) C().ecrire(G); else localStorage.setItem(CLE, JSON.stringify(G)); } catch (e) {} }
  function tu(a, b) { return v('tutoie', true) ? a : b; }
  var hote = null, S = null, vue = '', parle = false, etape = 0, derniere = '', LN = window.LienNatif || null;
  function nom() { return v('nom', 'Le guide'); }
  function lenom() { return v('lenom', nom()); }
  function style() {
    var acc = v('accent', '#c9a45c'), bord = v('bord', '#3a424c'), carte = v('carte', '#1f242a'), fond = v('fond', '#15181c'), doux = v('doux', '#a3abb4'), sur = v('surAccent', '#15181c');
    return ':host{all:initial}[hidden]{display:none!important}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}.z{font:16px/1.45 ' + v('police', 'system-ui,Roboto,"Noto Sans",sans-serif') + ';color:' + v('texte', '#ece7df') + '}' +
      '.lui{position:fixed;bottom:calc(' + v('bas', 84) + 'px + max(env(safe-area-inset-bottom,0px),0px));padding:0;border:0;background:none;cursor:pointer;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}.lui.droite{right:4px}.lui.gauche{left:4px}.lui svg{transition:transform .45s ease-out}.range.droite svg{transform:translateX(46%)}.range.gauche svg{transform:translateX(-46%)}.lui svg{display:block;overflow:visible}' +
      '.yeux{animation:cligne 5s infinite;transform-box:fill-box;transform-origin:center}@keyframes cligne{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}.parle .bouche{animation:bouge .28s infinite alternate;transform-box:fill-box;transform-origin:center}@keyframes bouge{from{transform:scaleY(.45)}to{transform:scaleY(1.35)}}' +
      '.vient.glisse{animation:glisse .5s ease-out}@keyframes glisse{from{transform:translateX(140px)}}.gauche.vient.glisse{animation-name:glisseg}@keyframes glisseg{from{transform:translateX(-140px)}}.vient.saute{animation:saute .7s ease-out}@keyframes saute{0%{transform:translateY(160px)}60%{transform:translateY(-22px)}80%{transform:translateY(6px)}}.vient.doux{animation:doux .8s}@keyframes doux{from{opacity:0}}' +
      '@media (prefers-reduced-motion:reduce){.lui,.yeux,.bouche{animation:none!important}}' +
      '.voile{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px}.f{width:100%;max-width:560px;max-height:calc(100% - 8px);display:flex;flex-direction:column;background:' + fond + ';border:1px solid ' + bord + ';border-radius:18px;margin-bottom:max(env(safe-area-inset-bottom,0px),0px)}.f .h{display:flex;align-items:center;padding:14px 16px;border-bottom:1px solid ' + bord + '}.f .h b{flex:1;font-size:19px;margin:0 12px}.c{overflow-y:auto;padding:16px;-webkit-overflow-scrolling:touch}' +
      'button.k,.k{font:inherit;font-weight:600;min-height:48px;padding:10px 16px;border-radius:12px;border:1px solid ' + bord + ';background:' + carte + ';color:inherit;cursor:pointer}.k.on,.k.a{background:' + acc + ';border-color:' + acc + ';color:' + sur + '}.w{display:block;width:100%;margin-top:10px;text-align:left}.w.a{text-align:center}.r{display:flex;flex-wrap:wrap;margin:0 -4px}.r .k{margin:4px}.p{margin:0 0 12px;white-space:pre-line}.d{color:' + doux + ';font-size:15px}h2{font-size:17px;margin:22px 0 8px}label.o{display:flex;align-items:center;min-height:48px}label.o input{width:24px;height:24px;margin:0 12px 0 0;flex:none;accent-color:' + acc + '}label.g{display:block;margin:12px 0 4px;font-weight:600}input[type=range]{width:100%;height:36px;accent-color:' + acc + '}select{width:100%;min-height:48px;font:inherit;color:inherit;background:' + carte + ';border:1px solid ' + bord + ';border-radius:12px;padding:8px 12px}' +
      '.bulle{position:fixed;bottom:calc(' + (v('bas', 84) + 12) + 'px + max(env(safe-area-inset-bottom,0px),0px));max-width:min(300px,calc(100vw - 110px));background:' + carte + ';border:1px solid ' + acc + ';border-radius:16px;padding:12px 14px;box-shadow:0 6px 18px rgba(0,0,0,.35)}.bulle p{margin:0 0 8px}.bulle .k{min-height:44px;padding:8px 12px;font-size:15px}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid ' + acc + ';outline-offset:2px}';
  }
  function dessin(t) { return '<svg viewBox="' + v('cadre', '0 0 100 110') + '" width="' + t + '" height="' + Math.round(t * v('ratio', 1.1)) + '" aria-hidden="true">' + (C().dessin ? C().dessin() : '') + '</svg>'; }
  function pageId() { try { return String(C().page ? C().page() : ''); } catch (e) { return ''; } }
  function fiche() { var P = v('pages', {}), p = P[pageId()] || (C().fiche ? C().fiche() : null); return p || v('defautPage', [tu('Cette page', 'Cette page'), 'Touchez un bouton pour l’utiliser. La flèche retour du téléphone revient en arrière.']); }
  function dire(t) {
    parle = true; var r = R(); marque();
    if (C().dire) C().dire(t, r);
    else if (LN && LN.dire) LN.dire(t, r.voix || '', +r.aigu, +r.vitesse, +r.volume);
    else if (window.speechSynthesis) { var u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.pitch = +r.aigu; u.rate = +r.vitesse; u.volume = +r.volume; u.onend = fini; u.onerror = fini; speechSynthesis.cancel(); speechSynthesis.speak(u); }
    else fini();
  }
  function taire() { try { if (C().taire) C().taire(); else if (LN && LN.taire) LN.taire(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} fini(); }
  function fini() { parle = false; marque(); ranger(); }
  var tr;
  function ranger() { clearTimeout(tr); var b = S && S.querySelector('.lui'); if (!b) return; b.classList.remove('range'); tr = setTimeout(function () { var x = S && S.querySelector('.lui'), z = S && S.querySelector('#bulle'); if (x && !parle && !(z && z.innerHTML)) x.classList.add('range'); }, 2600); }
  function marque() { if (!S) return; [].forEach.call(S.querySelectorAll('.lui,.f'), function (x) { x.classList.toggle('parle', parle); }); var b = S.querySelector('[data-g=silence]'); if (b) b.hidden = !parle; }
  function listeVoix() { try { return C().voix ? C().voix() : LN && LN.voixGuide ? JSON.parse(LN.voixGuide()) : []; } catch (e) { return []; } }

  var VENUES = [['toujours', 'À chaque page'], ['souvent', 'Sur les pages nouvelles'], ['parfois', 'Une fois par jour'], ['appel', 'Seulement quand je le touche'], ['jamais', 'Jamais, je le cache']];
  function opt(k, l) { var r = R(); return '<div class="r">' + l.map(function (o) { return '<button class="k ' + (String(r[k]) === String(o[0]) ? 'on' : '') + '" data-g="opt" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (String(r[k]) === String(o[0])) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function glisse(k, t, a, b, p) { return '<label class="g" for="g-' + k + '">' + t + '</label><input type="range" id="g-' + k + '" data-r="' + k + '" min="' + a + '" max="' + b + '" step="' + p + '" value="' + R()[k] + '">'; }
  function corps() {
    var f = fiche(), V = v('visite', []), r = R();
    if (vue === 'menu') return '<p class="p"><b>' + esc(f[0]) + '</b>\n' + esc(f[1]) + '</p><button class="k w a" data-g="expliquer">Explique-moi à voix haute</button><button class="k w" data-g="page">Lis-moi toute la page</button>' + (V.length ? '<button class="k w" data-g="visite">Visite de l’appli, de A à Z</button>' : '') + '<button class="k w" data-g="reglages">Régler ' + esc(lenom()) + ' : voix, présence, taille</button><button class="k w" data-g="silence" hidden>Arrêter de parler</button>';
    if (vue === 'visite') { var e = V[etape]; return '<p class="d">' + (etape + 1) + ' sur ' + V.length + '</p><h2 style="margin-top:0">' + esc(e[0]) + '</h2><p class="p">' + esc(e[1]) + '</p><div class="r">' + (etape ? '<button class="k" data-g="avant">Précédent</button>' : '') + '<button class="k" data-g="ecoute">Écouter</button>' + (e[2] && C().aller ? '<button class="k" data-g="montre">Montre-moi</button>' : '') + '<button class="k a" data-g="apres">' + (etape < V.length - 1 ? 'Suivant' : 'Terminer') + '</button></div><button class="k w" data-g="silence" hidden>Arrêter de parler</button>'; }
    var L = listeVoix(), h = '<h2 style="margin-top:0">Quand vient-il ?</h2>' + opt('venue', VENUES);
    h += '<h2>Pourquoi vient-il ?</h2><label class="o"><input type="checkbox" data-c="nouvelles"' + (r.nouvelles ? ' checked' : '') + '><span>Pour expliquer la page ouverte</span></label><label class="o"><input type="checkbox" data-c="voixHaute"' + (r.voixHaute ? ' checked' : '') + '><span>Et il le dit à voix haute, sans attendre</span></label>';
    h += '<h2>Comment arrive-t-il ?</h2>' + opt('arrivee', [['glisse', 'En glissant'], ['saute', 'En sautant'], ['doux', 'En douceur']]) + '<h2>De quel côté ?</h2>' + opt('cote', [['gauche', 'À gauche'], ['droite', 'À droite']]) + '<h2>Sa taille</h2>' + opt('taille', [[50, 'Petit'], [60, 'Moyen'], [88, 'Grand']]);
    h += '<h2>Sa voix</h2>' + (L.length ? '<label class="g" for="g-voix">Choisir une voix</label><select id="g-voix" data-s="voix"><option value="">Voix du téléphone</option>' + L.map(function (x, i) { return '<option value="' + esc(x.nom) + '"' + (r.voix === x.nom ? ' selected' : '') + '>Voix ' + (i + 1) + (x.reseau ? ' (avec connexion)' : ' (sans connexion)') + '</option>'; }).join('') + '</select>' : '') + glisse('vitesse', 'Vitesse : lente à rapide', 0.5, 1.8, 0.05) + glisse('aigu', 'Hauteur : grave à aiguë', 0.5, 1.8, 0.05) + (C().sansVolume ? '' : glisse('volume', 'Volume : doux à fort', 0.1, 1, 0.05));
    return h + '<button class="k w a" data-g="essai">Écouter sa voix</button><button class="k w" data-g="defaut">Remettre les réglages du début</button>';
  }
  function dessine(vient) {
    pose(); var r = R(), cache = r.venue === 'jamais' && !vue, lui = S.querySelector('#lui'), bas = S.querySelector('#bas');
    lui.innerHTML = cache || vue ? '' : '<button class="lui ' + r.cote + (vient ? ' vient ' + r.arrivee : '') + '" data-g="ouvre" aria-label="' + esc(nom()) + ' : aide sur cette page">' + dessin(+r.taille) + '</button>';
    if (!vue) bas.innerHTML = ''; else { var c = bas.querySelector('.c'), y = c ? c.scrollTop : 0, m = bas.getAttribute('data-v') === vue; bas.innerHTML = '<div class="voile" data-g="fond"><div class="f" role="dialog" aria-modal="true" aria-label="' + esc(nom()) + '"><div class="h">' + dessin(46) + '<b>' + esc(vue === 'reglages' ? 'Régler ' + lenom() : nom()) + '</b><button class="k" data-g="' + (vue === 'menu' || seul ? 'ferme' : 'retour') + '">' + (vue === 'menu' || seul ? 'Fermer' : 'Retour') + '</button></div><div class="c">' + corps() + '</div></div></div>'; bas.setAttribute('data-v', vue); if (m) bas.querySelector('.c').scrollTop = y; }
    marque(); ranger();
  }
  var seul = false, tb;
  function bulle() {
    var f = fiche(), r = R(), z = S.querySelector('#bulle'); if (!z) return;
    z.innerHTML = '<div class="bulle" style="' + r.cote.replace('droite', 'right').replace('gauche', 'left') + ':' + (+r.taille + 18) + 'px"><p><b>' + esc(f[0]) + '</b><br>' + esc(f[1].length > 170 ? f[1].slice(0, f[1].lastIndexOf(' ', 165)) + '…' : f[1]) + '</p><button class="k a" data-g="ouvre">En savoir plus</button> <button class="k" data-g="chut">Merci</button></div>';
    clearTimeout(tb); tb = setTimeout(chut, 14000); if (r.voixHaute) dire(f[0] + '. ' + f[1]);
  }
  function chut() { clearTimeout(tb); var z = S && S.querySelector('#bulle'); if (z) z.innerHTML = ''; ranger(); }
  function pose() {
    if (hote) return; if (!pose.vu) { pose.vu = 1; document.addEventListener('scroll', function () { /* bulleTouche */ if (window.pageYOffset > 90) chut(); }, { passive: true }); } hote = document.createElement('div'); hote.id = 'guide'; hote.style.cssText = 'position:static'; S = hote.attachShadow({ mode: 'open' });
    S.innerHTML = '<style>' + style() + '</style><div class="z"><div id="lui"></div><div id="bulle" aria-live="polite"></div><div id="bas"></div></div>'; document.body.appendChild(hote);
    hote.style.position = 'relative'; hote.style.zIndex = v('plan', 40); S.addEventListener('click', clic); S.addEventListener('change', change);
    ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'change', 'input'].forEach(function (k) { hote.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
  }
  function change(e) { var t = e.target, r = R(); if (t.dataset.r) r[t.dataset.r] = +t.value; else if (t.dataset.c) r[t.dataset.c] = t.checked; else if (t.dataset.s) r[t.dataset.s] = t.value; else return; garde(); if (t.dataset.r || t.dataset.s) essai(); }
  function essai() { dire(v('bonjour', 'Bonjour, je suis ' + lenom() + '. Je t’explique toute l’application.')); }
  function clic(e) {
    var b = e.target.closest && e.target.closest('[data-g]'); if (!b) return; var a = b.getAttribute('data-g'), f = fiche(), V = v('visite', []), r = R();
    if (a === 'fond') { if (e.target === b) ferme(); return; }
    if (a === 'ouvre') { chut(); seul = false; vue = 'menu'; dessine(); }
    else if (a === 'chut') { chut(); taire(); }
    else if (a === 'ferme') ferme();
    else if (a === 'retour') { taire(); vue = 'menu'; dessine(); }
    else if (a === 'expliquer') dire(f[0] + '. ' + f[1]);
    else if (a === 'page') { var t = ''; try { t = C().lirePage ? C().lirePage() : document.body.innerText; } catch (x) {} dire(t || 'Il n’y a rien à lire ici.'); }
    else if (a === 'silence') taire();
    else if (a === 'visite') { etape = 0; vue = 'visite'; dessine(); dire(V[0][0] + '. ' + V[0][1]); }
    else if (a === 'avant' || a === 'apres') { if (a === 'apres' && etape >= V.length - 1) { ferme(); return; } etape += a === 'apres' ? 1 : -1; dessine(); S.querySelector('.c').scrollTop = 0; dire(V[etape][0] + '. ' + V[etape][1]); }
    else if (a === 'ecoute') dire(V[etape][0] + '. ' + V[etape][1]);
    else if (a === 'montre') { ferme(); C().aller(V[etape][2]); }
    else if (a === 'reglages') { vue = 'reglages'; dessine(); }
    else if (a === 'opt') { var k = b.dataset.k; r[k] = k === 'taille' ? +b.dataset.v : b.dataset.v; garde(); dessine(); }
    else if (a === 'essai') essai();
    else if (a === 'defaut') { var vues = r.vues; G = {}; for (var q in DEF) G[q] = C().defaut && C().defaut[q] !== undefined ? C().defaut[q] : DEF[q]; G.vues = vues; garde(); dessine(); }
  }
  function ferme() { if (!vue) return false; taire(); vue = ''; seul = false; dessine(); return true; }
  window.GUIDE = {
    /* à appeler à chaque changement de page */
    page: function () {
      if (window.__autotest && !window.__guideEssai) { return; }
      var r = R(), p = pageId(); if (p === derniere) { if (!hote) dessine(); return; } derniere = p; pose(); chut(); if (vue) { vue = ''; } taire();
      var j = new Date().toDateString(), connu = !!v('pages', {})[p] || !!(C().fiche && C().fiche()), vient = r.nouvelles && connu && (r.venue === 'toujours' || (r.venue === 'souvent' && !r.vues[p]) || (r.venue === 'parfois' && r.jour !== j));
      if (vient) { r.vues[p] = 1; r.jour = j; garde(); }
      dessine(vient); if (vient) setTimeout(function () { if (derniere === p && !vue) bulle(); }, 600);
    },
    fini: fini, arrete: function () { parle = false; }, taire: taire,
    fermer: function () { if (vue === 'reglages' || vue === 'visite') { if (seul) return ferme(); taire(); vue = 'menu'; dessine(); return true; } return ferme(); },
    reglages: function () { pose(); chut(); vue = 'reglages'; seul = true; dessine(); },
    ouvrir: function () { pose(); chut(); vue = 'menu'; seul = false; dessine(); },
    voixPrete: function () { if (vue === 'reglages') dessine(); }
  };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-guide]'); if (b) { e.preventDefault(); e.stopPropagation(); window.GUIDE[b.getAttribute('data-guide') === 'ouvrir' ? 'ouvrir' : 'reglages'](); } }, true);
})();
