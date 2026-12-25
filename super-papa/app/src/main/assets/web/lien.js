/* Messagerie entre Super Papa et Assistant Mairie : le même fichier dans les deux applis.
   Le chiffrement, l'envoi et la réception sont dans Lien.kt (pont window.LienNatif). Réglages : window.LIEN_CFG = {autre, titre, phrases, mots, fond, carte, ...} */
(function () {
  'use strict';
  var N = window.LienNatif || null;
  function C() { return window.LIEN_CFG || {}; }
  function v(k, d) { var x = C()[k]; return x == null || x === '' ? d : x; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function json(t, d) { try { return JSON.parse(t); } catch (e) { return d; } }
  function autre() { return v('autre', 'Super Maman'); }
  var hote = null, R = null, vue = 'fil', msg = '', dernier = null, br = null, tri = 'tous', efface = null, apercus = {}, attente = false, coupe = false, montres = 40;
  function brouillon() { return { titre: '', perso: false, texte: '', piece: null, grand: true }; }
  function etat() { return N ? json(N.etat(), {}) : {}; }
  function quand(t) {
    var d = new Date(t), a = new Date(), h = ('0' + d.getHours()).slice(-2) + ' h ' + ('0' + d.getMinutes()).slice(-2);
    if (d.toDateString() === a.toDateString()) return 'Aujourd’hui à ' + h;
    var hier = new Date(a); hier.setDate(a.getDate() - 1); if (d.toDateString() === hier.toDateString()) return 'Hier à ' + h;
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' à ' + h;
  }
  function style() {
    var bord = v('bord', '#3a424c'), carte = v('carte', '#1f242a'), acc = v('accent', '#c9a45c'), doux = v('doux', '#a3abb4'), sur = v('surAccent', '#15181c');
    return ':host{all:initial}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}' +
      '.p{position:fixed;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;background:' + v('fond', '#15181c') + ';color:' + v('texte', '#ece7df') + ';font:17px/1.45 ' + v('police', 'system-ui,Roboto,"Noto Sans",sans-serif') + '}' +
      '.h{display:flex;align-items:center;justify-content:space-between;padding:calc(14px + max(env(safe-area-inset-top,0px),0px)) 16px 12px;border-bottom:1px solid ' + bord + '}.h button{margin-left:12px;flex:none}h1{font-size:22px;line-height:1.2;margin:0;font-weight:700}h2{font-size:18px;margin:24px 0 8px;font-weight:700}p{margin:0 0 12px}.d{color:' + doux + ';font-size:15px}' +
      '.s{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:16px 16px calc(40px + max(env(safe-area-inset-bottom,0px),0px))}.m{max-width:620px;margin:0 auto}' +
      'button{font:inherit;font-weight:600;min-height:48px;padding:10px 16px;border-radius:12px;border:1px solid ' + bord + ';background:' + carte + ';color:inherit;cursor:pointer}button.a,button.on{background:' + acc + ';border-color:' + acc + ';color:' + sur + '}button.w{display:block;width:100%;margin-top:12px}button:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid ' + acc + ';outline-offset:2px}' +
      '.r{display:flex;flex-wrap:wrap;margin:0 -4px 4px}.r button{margin:4px}label{display:block;font-weight:600;margin:14px 0 6px}textarea,input[type=text]{width:100%;font:inherit;color:inherit;background:' + carte + ';border:1px solid ' + bord + ';border-radius:12px;padding:12px}textarea{min-height:120px;resize:vertical}textarea::placeholder,input::placeholder{color:' + doux + ';opacity:1}' +
      '.phrase{display:block;width:100%;text-align:left;font-weight:500;margin:8px 0}.i{border:1px solid ' + bord + ';border-radius:16px;padding:14px;margin:0 0 12px;background:' + carte + '}.i.moi{margin-left:32px;border-color:' + acc + '}.i.autre{margin-right:32px}.i.neuf{border-width:2px;border-color:' + acc + '}.i p{white-space:pre-wrap;overflow-wrap:anywhere}.i .t{font-weight:700}.i .r button{min-height:44px;padding:8px 12px;font-size:15px}' +
      'img{display:block;max-width:100%;border-radius:12px;margin:0 0 10px;max-height:320px}.image{display:block;padding:0;border:0;background:none;width:100%;text-align:left}.b{margin:0 0 14px;padding:12px;border-radius:12px;border:1px solid ' + acc + '}.code{font:700 20px/1.6 monospace;letter-spacing:1px;overflow-wrap:anywhere;padding:14px;border:1px dashed ' + acc + ';border-radius:12px;margin:0 0 12px;user-select:all;-webkit-user-select:all}' +
      '.c{display:flex;align-items:flex-start;font-weight:500;margin:14px 0}.c input{width:24px;height:24px;margin:0 12px 0 0;flex:none;accent-color:' + acc + '}.g{display:flex;align-items:center;justify-content:space-between;border-top:1px solid ' + bord + ';padding:12px 0}.g button{flex:none;margin-left:12px}.apercu{border:1px solid ' + bord + ';border-radius:18px;padding:22px 16px;text-align:center;background:#1b1518;color:#f6ece4;margin:12px 0}.apercu b{display:block;font:700 22px/1.3 Georgia,serif;margin:8px 0}.apercu span{color:#e0be78}.apercu p{white-space:pre-wrap;overflow-wrap:anywhere}.apercu img{margin:10px auto}';
  }
  var ETATS = { attente: 'En attente de connexion', envoye: 'Parti', recu: 'Reçu sur l’autre téléphone', vu: 'Vu' };
  function tete(t, retour) { return '<div class="p" role="dialog" aria-modal="true" aria-label="' + esc(t) + '"><div class="h"><h1>' + esc(t) + '</h1><button data-a="' + (retour ? 'retour' : 'fermer') + '">' + (retour ? 'Retour' : 'Fermer') + '</button></div><div class="s"><div class="m">' + (msg ? '<p class="b" role="status">' + esc(msg) + '</p>' : ''); }
  var FIN = '</div></div></div>';

  function vueLier(e) {
    var h = tete(v('titre', 'Messages'));
    if (!N) return h + '<p>Les messages fonctionnent dans l’application installée sur le téléphone, avec la dernière version.</p>' + FIN;
    if (e.relie) {
      h += '<p>Envoie ce code à ' + esc(autre()) + '. Dans son application, il suffit d’ouvrir la même page et de toucher « J’ai reçu un code ».</p><div class="code">' + esc(e.code) + '</div><button class="a w" data-a="partager-code">Envoyer le code</button><button class="w" data-a="copier-code">Copier le code</button><button class="w" data-a="verifier">Vérifier si c’est relié</button><p class="d" style="margin-top:14px">En attente de l’autre téléphone. Ce code ouvre votre conversation : ne le donne à personne d’autre.</p>' + zoneCouper();
      return h + FIN;
    }
    h += '<p>Reliez vos deux téléphones une seule fois. Ensuite, vous pouvez vous envoyer des mots doux, des photos et des vidéos.</p><button class="a w" data-a="creer">Créer notre code</button><p class="d" style="margin-top:8px">À faire sur un seul des deux téléphones.</p>';
    h += '<h2>J’ai reçu un code</h2><label for="co">Colle ici le message reçu, ou écris le code</label><textarea id="co" style="min-height:90px" placeholder="COEUR-…"></textarea><button class="w" data-a="rejoindre">Relier les téléphones</button>';
    h += '<p class="d" style="margin-top:18px">Vos messages sont chiffrés sur le téléphone avant de partir. Ils passent par un relais gratuit sur Internet qui ne peut pas les lire. Aucun compte, aucun numéro.</p>';
    return h + FIN;
  }
  function zoneCouper() { return '<h2>Couper le lien</h2>' + (coupe ? '<p>Les deux téléphones ne pourront plus s’écrire. Les messages déjà reçus restent.</p><div class="r"><button class="a" data-a="couper-oui">Oui, couper</button><button data-a="couper-non">Garder le lien</button></div>' : '<button data-a="couper">Couper le lien entre les téléphones</button>'); }

  function vueFil(e) {
    var l = json(N.messages(), []), tous = l.length;
    if (tri === 'recus') l = l.filter(function (m) { return m.de === 'autre'; }); else if (tri === 'envoyes') l = l.filter(function (m) { return m.de === 'moi'; }); else if (tri === 'favoris') l = l.filter(function (m) { return m.favori; }); else if (tri === 'images') l = l.filter(function (m) { return m.fichier; });
    l.sort(function (a, b) { return (b.recuLe || b.t) - (a.recuLe || a.t); });
    var h = tete(v('titre', 'Messages')) + '<button class="a w" style="margin-top:0" data-a="ecrire">Écrire à ' + esc(autre()) + '</button><button class="w" data-a="reglages">Réglages des messages</button>';
    if (e.erreur && json(N.messages(), []).some(function (m) { return m.etat === 'attente'; })) h += '<p class="b" style="margin-top:14px">Un message attend : ' + esc(e.erreur) + '. Il partira tout seul. <button data-a="relancer">Réessayer</button></p>';
    if (tous) h += '<h2>Nos messages</h2><div class="r" role="group" aria-label="Trier">' + [['tous', 'Tous'], ['recus', 'Reçus'], ['envoyes', 'Envoyés'], ['images', 'Photos et vidéos'], ['favoris', 'Préférés']].map(function (t) { return '<button data-a="tri" data-v="' + t[0] + '" class="' + (tri === t[0] ? 'on' : '') + '" aria-pressed="' + (tri === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    if (!l.length) h += '<p class="d" style="margin-top:18px">' + (tous ? 'Rien dans cette liste.' : 'Aucun message pour l’instant. Le premier mot est à toi.') + '</p>';
    l.slice(0, montres).forEach(function (m) {
      var film = /^video/.test(m.mime || ''), i = '" data-i="' + esc(m.id) + '">';
      h += '<div class="i ' + (m.de === 'moi' ? 'moi' : 'autre') + (m.etat === 'nouveau' ? ' neuf' : '') + '"><p class="d" style="margin:0 0 6px">' + (m.de === 'moi' ? 'Moi' : esc(autre())) + ' · ' + quand(m.t) + '</p>' + (m.titre ? '<p class="t">' + esc(m.titre) + '</p>' : '');
      if (m.fichier) { if (!(m.id in apercus)) apercus[m.id] = N.apercu(m.id); h += '<button class="image" data-a="voir' + i + (apercus[m.id] ? '<img alt="' + (film ? 'Vidéo' : 'Photo') + '" src="' + apercus[m.id] + '">' : '') + '<span class="d">' + (film ? 'Toucher pour lire la vidéo' : 'Toucher pour agrandir') + '</span></button>'; }
      if (m.texte) h += '<p>' + esc(m.texte) + '</p>';
      h += (m.de === 'moi' ? '<p class="d" style="margin:0">' + (ETATS[m.etat] || '') + '</p>' : '') + '<div class="r">' + (efface === m.id ? '<button class="a" data-a="effacer-oui' + i + 'Oui, effacer ici</button><button data-a="effacer-non">Garder</button>' :
        (m.de === 'autre' ? '<button data-a="voir' + i + 'Revoir en grand</button>' : '') + '<button data-a="favori' + i + (m.favori ? 'Retirer des préférés' : 'Préféré') + '</button>' + (m.fichier ? '<button data-a="galerie' + i + 'Garder dans la galerie</button>' : '') + '<button data-a="partager' + i + 'Partager</button><button data-a="effacer' + i + 'Effacer</button>') + '</div></div>';
    });
    if (l.length > montres) h += '<button class="w" data-a="plus">Voir les messages plus anciens</button>';
    return h + FIN;
  }

  function vueEcrire() {
    var h = tete('Écrire à ' + autre(), true), P = v('phrases', []), M = v('mots', []);
    h += '<h2 style="margin-top:0">1. Choisis une phrase, ou écris la tienne</h2>' + P.map(function (p, i) { return '<button class="phrase ' + (!br.perso && br.titre === p ? 'on' : '') + '" data-a="phrase" data-v="' + i + '" aria-pressed="' + (!br.perso && br.titre === p) + '">' + esc(p) + '</button>'; }).join('') + '<button class="phrase ' + (br.perso ? 'on' : '') + '" data-a="perso" aria-pressed="' + br.perso + '">Ma propre phrase</button><button class="phrase ' + (!br.perso && !br.titre ? 'on' : '') + '" data-a="sans" aria-pressed="' + (!br.perso && !br.titre) + '">Sans phrase</button>';
    if (br.perso) h += '<label for="ti">Ta phrase, affichée en grand</label><input type="text" id="ti" maxlength="180" value="' + esc(br.titre) + '">';
    h += '<h2>2. Ton message</h2><textarea id="tx" maxlength="3000" aria-label="Ton message" placeholder="Écris ce que tu veux">' + esc(br.texte) + '</textarea>' + (M.length ? '<p class="d" style="margin:10px 0 4px">Pas d’idée ? Touche un mot doux pour l’ajouter.</p><div class="r">' + M.map(function (m, i) { return '<button data-a="mot" data-v="' + i + '">' + esc(m) + '</button>'; }).join('') + '</div>' : '');
    h += '<h2>3. Une photo ou une vidéo</h2>';
    if (attente) h += '<p class="b" role="status">Préparation en cours. Pour une vidéo, cela peut prendre une minute.</p>';
    else if (br.piece) h += (br.piece.apercu ? '<img alt="Aperçu de ce qui sera envoyé" src="' + br.piece.apercu + '">' : '') + '<p class="d">' + (/^video/.test(br.piece.mime) ? 'Vidéo' : 'Photo') + ' prête, ' + (br.piece.taille / 1e6).toFixed(1).replace('.', ',') + ' Mo</p><button data-a="retirer">Retirer</button>';
    else h += '<div class="r"><button data-a="choisir" data-v="galerie">Choisir dans la galerie</button><button data-a="choisir" data-v="photo">Prendre une photo</button><button data-a="choisir" data-v="film">Filmer</button></div>';
    h += '<h2>4. Comment il arrive</h2><label class="c"><input type="checkbox" id="gr"' + (br.grand ? ' checked' : '') + '><span>L’afficher en grand sur son écran</span></label><p class="d">Il s’affiche si ' + esc(autre()) + ' l’a autorisé dans ses réglages. Sinon, il arrive en notification.</p>';
    if (br.titre || br.texte || br.piece) h += '<div class="apercu" aria-label="Aperçu du message"><span>' + esc(v('moi', 'Super Papa')) + '</span>' + (br.titre ? '<b>' + esc(br.titre) + '</b>' : '') + (br.piece && br.piece.apercu ? '<img alt="" src="' + br.piece.apercu + '">' : '') + '<p id="ap">' + esc(br.texte) + '</p></div>';
    return h + '<button class="a w" data-a="envoyer">Envoyer à ' + esc(autre()) + '</button>' + FIN;
  }

  function vueReglages(e) {
    var h = tete('Réglages des messages', true), A = [['grand', 'En grand sur mon écran'], ['notif', 'En notification'], ['discret', 'Discret : sans montrer le contenu']];
    h += '<h2 style="margin-top:0">Quand je reçois un message</h2>' + A.map(function (x) { return '<button class="phrase ' + (e.affichage === x[0] ? 'on' : '') + '" data-a="reglage" data-c="affichage" data-v="' + x[0] + '" aria-pressed="' + (e.affichage === x[0]) + '">' + x[1] + '</button>'; }).join('');
    h += '<label class="c"><input type="checkbox" data-a="coche" data-c="verrou"' + (e.verrou === 'oui' ? ' checked' : '') + '><span>L’afficher aussi quand le téléphone est verrouillé. Attention, une personne à côté peut le lire.</span></label>';
    h += '<label class="c"><input type="checkbox" data-a="coche" data-c="immediat"' + (e.immediat === 'oui' ? ' checked' : '') + '><span>Recevoir tout de suite. Une petite ligne « Relié à ' + esc(autre()) + ' » reste dans les notifications. Sans ça, l’appli regarde environ toutes les 15 minutes.</span></label>';
    h += '<h2>Autorisations d’Android</h2>';
    [['notifs', 'Notifications', 'Pour être prévenu.'], ['dessus', 'Afficher par-dessus les autres applis', 'Pour voir le message en grand tout de suite.'], ['batterie', 'Rester actif en arrière-plan', 'Pour recevoir même quand l’appli est fermée.']].forEach(function (x) { h += '<div class="g"><div><b>' + x[1] + '</b><br><span class="d">' + (e[x[0]] ? 'Autorisé' : x[2]) + '</span></div>' + (e[x[0]] ? '' : '<button class="a" data-a="autoriser" data-v="' + x[0] + '">Autoriser</button>') + '</div>'; });
    return h + zoneCouper() + FIN;
  }

  function dessine(haut) {
    if (!hote) return; var s = R.querySelector('.s'), y = s && !haut ? s.scrollTop : 0, e = etat();
    R.querySelector('#v').innerHTML = !N || !e.relie || !e.ensemble ? vueLier(e) : vue === 'ecrire' ? vueEcrire() : vue === 'reglages' ? vueReglages(e) : vueFil(e);
    R.querySelector('.s').scrollTop = y;
  }
  function note() { if (!R || !br) return; var t = R.querySelector('#tx'), i = R.querySelector('#ti'), g = R.querySelector('#gr'); if (t) br.texte = t.value; if (i) br.titre = i.value; if (g) br.grand = g.checked; }
  function copie(t) { try { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(a); a.select(); var k = document.execCommand('copy'); a.remove(); return k; } catch (e) { return false; } }
  function clic(ev) {
    var b = ev.target.closest && ev.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a'), id = b.getAttribute('data-i'), x = b.getAttribute('data-v'), e;
    note(); msg = ''; if (!/^effacer/.test(a)) efface = null; if (!/^couper/.test(a)) coupe = false;
    switch (a) {
      case 'fermer': return ferme();
      case 'retour': retourVue(); return;
      case 'creer': N.creer(); break;
      case 'partager-code': if (C().partager) C().partager('Notre code', 'Notre code pour nous écrire dans l’application : ' + etat().code + '\nOuvre la page des messages, touche « J’ai reçu un code » et colle ce message.'); return;
      case 'copier-code': msg = copie(etat().code) ? 'Code copié.' : 'La copie n’a pas marché : garde le doigt appuyé sur le code.'; break;
      case 'verifier': N.resaluer(); N.relancer(); msg = 'Je regarde si l’autre téléphone a répondu…'; break;
      case 'rejoindre': e = N.rejoindre(R.querySelector('#co').value); msg = e || 'Code accepté. J’attends la réponse de l’autre téléphone.'; if (e) { var garde = R.querySelector('#co').value; dessine(true); R.querySelector('#co').value = garde; return; } break;
      case 'couper': coupe = true; break; case 'couper-non': break;
      case 'couper-oui': N.couper(); vue = 'fil'; msg = 'Le lien est en train d’être coupé.'; break;
      case 'ecrire': vue = 'ecrire'; dessine(true); return;
      case 'reglages': vue = 'reglages'; dessine(true); return;
      case 'relancer': N.relancer(); msg = 'Nouvel essai en cours.'; break;
      case 'tri': tri = x; break; case 'plus': montres += 40; break;
      case 'voir': N.ouvrir(id); return;
      case 'favori': N.favori(id); break;
      case 'galerie': if (N.galerie(id)) msg = 'Copié dans la galerie, dossier « Souvenirs ».'; break;
      case 'partager': N.partager(id); return;
      case 'effacer': efface = id; break; case 'effacer-non': break;
      case 'effacer-oui': N.supprimer(id); delete apercus[id]; msg = 'Message effacé de ce téléphone.'; break;
      case 'phrase': br.titre = v('phrases', [])[+x]; br.perso = false; break;
      case 'perso': if (!br.perso) br.titre = ''; br.perso = true; break; case 'sans': br.titre = ''; br.perso = false; break;
      case 'mot': br.texte = (br.texte.trim() ? br.texte.trim() + '\n' : '') + v('mots', [])[+x]; var tx = R.querySelector('#tx'); if (tx) tx.value = br.texte; break;
      case 'choisir': N.choisir(x); return;
      case 'retirer': if (br.piece) N.jeterPiece(br.piece.fichier); br.piece = null; break;
      case 'envoyer':
        if (attente) { msg = 'La photo ou la vidéo se prépare encore.'; break; }
        if (!br.titre.trim() && !br.texte.trim() && !br.piece) { msg = 'Écris un mot ou ajoute une photo.'; break; }
        if (N.envoyer(JSON.stringify({ titre: br.titre.trim(), texte: br.texte.trim(), grand: br.grand, fichier: br.piece ? br.piece.fichier : '', mime: br.piece ? br.piece.mime : '' }))) { br = brouillon(); vue = 'fil'; tri = 'tous'; msg = 'C’est parti. La ligne sous ton message dit quand il est reçu et vu.'; } else msg = 'L’envoi n’a pas marché. Ton message est toujours là.';
        dessine(true); return;
      case 'reglage': N.reglage(b.getAttribute('data-c'), x); break;
      case 'coche': N.reglage(b.getAttribute('data-c'), b.checked ? 'oui' : 'non'); return;
      case 'autoriser': N.autoriser(x); return;
    }
    dessine(!!msg);
  }
  function retourVue() { msg = ''; coupe = false; vue = 'fil'; dessine(true); }
  function ouvre() {
    if (hote) { dessine(); return; } dernier = document.activeElement; br = br || brouillon(); msg = ''; vue = 'fil'; efface = null; coupe = false; montres = 40;
    hote = document.createElement('div'); hote.id = 'lien'; hote.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147482000';
    R = hote.attachShadow({ mode: 'open' }); R.innerHTML = '<style>' + style() + '</style><div id="v"></div>'; document.body.appendChild(hote); R.addEventListener('click', clic);
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointermove', 'pointerup', 'click', 'keydown'].forEach(function (k) { hote.addEventListener(k, function (e) { if (k === 'keydown' && e.key === 'Escape') LIEN.fermer(); e.stopPropagation(); }, { passive: true }); });
    dessine(true); setTimeout(function () { if (N && hote) { N.lus(); N.relancer(); } }, 1500);
  }
  function ferme() { if (!hote) return false; note(); hote.remove(); hote = R = null; try { if (dernier && dernier.focus) dernier.focus({ preventScroll: true }); } catch (e) {} if (C().apres) C().apres(); return true; }
  var minuterie;
  var LIEN = window.LIEN = {
    ouvrir: ouvre,
    /* flèche retour d'Android : d'abord la page précédente des messages, puis on ferme */
    fermer: function () { if (!hote) return false; if (vue !== 'fil') { note(); retourVue(); return true; } return ferme(); },
    ouvert: function () { return !!hote; },
    nouveaux: function () { return N ? json(N.messages(), []).filter(function (m) { return m.de === 'autre' && m.etat === 'nouveau'; }).length : 0; },
    change: function () { clearTimeout(minuterie); minuterie = setTimeout(function () { if (hote) { note(); if (vue === 'fil') dessine(); } else if (C().apres) C().apres(); }, 250); },
    relie: function () { msg = 'C’est relié. Vous pouvez vous écrire.'; if (hote) { vue = 'fil'; dessine(true); } },
    sansReseau: function () { note(); msg = 'Code gardé, mais pas de connexion. Rouvre cette page avec Internet.'; dessine(true); },
    revenu: function () { if (hote && vue === 'reglages') dessine(); },
    prepare: function () { note(); attente = true; dessine(); },
    piece: function (t) { note(); attente = false; br = br || brouillon(); var p = json(t, {}); if (p.erreur) msg = p.erreur; else if (p.fichier) { if (br.piece) N.jeterPiece(br.piece.fichier); br.piece = p; msg = ''; } dessine(!!p.erreur); },
    essai: null
  };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-lien]'); if (b) { e.preventDefault(); e.stopPropagation(); ouvre(); } }, true);
})();
