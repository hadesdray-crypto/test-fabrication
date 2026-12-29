/* Tasseau, le chef de chantier : une salopette avec des yeux et des mains. Dessin, bulle, explications. */
let style = false;
const CSS = `
.tas{display:block;overflow:visible}
.tas .corps{animation:tas-flotte 3.6s ease-in-out infinite}
.tas .paup{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0);animation:tas-cligne 4.8s infinite}
.tas .main-d,.tas .main-g{transform-box:fill-box;transform-origin:50% 50%}
.tas .main-g{animation:tas-main 3.6s ease-in-out infinite}
.tas .main-d{animation:tas-main 3.6s ease-in-out -1.8s infinite}
.tas.parle .main-d{animation:tas-geste .7s ease-in-out infinite}
.tas.parle .main-g{animation:tas-geste .9s ease-in-out -.3s infinite}
.tas.parle .pup{animation:tas-yeux 1.4s ease-in-out infinite}
.tas.salue .main-d{animation:tas-salut .5s ease-in-out 4}
@keyframes tas-flotte{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes tas-cligne{0%,93%,100%{transform:scaleY(0)}95.5%,97%{transform:scaleY(1)}}
@keyframes tas-main{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
@keyframes tas-geste{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-7px) rotate(-14deg)}}
@keyframes tas-yeux{0%,100%{transform:translate(0,0)}30%{transform:translate(1.5px,-1px)}65%{transform:translate(-1.5px,.5px)}}
@keyframes tas-salut{0%,100%{transform:translateY(-10px) rotate(-24deg)}50%{transform:translateY(-10px) rotate(20deg)}}
@media (prefers-reduced-motion:reduce){.tas *{animation:none!important}}
.tas-bt{position:absolute;left:8px;bottom:8px;width:66px;height:84px;border-radius:16px;z-index:4;padding:0;background:none}
.tas-bt svg{width:66px;height:84px;filter:drop-shadow(0 3px 5px #0005)}
.tas-bulle{position:absolute;left:78px;bottom:26px;max-width:min(300px,calc(100% - 150px));background:var(--carte);color:var(--texte);border:2px solid var(--accent);border-radius:14px 14px 14px 4px;padding:9px 12px;font-size:15px;line-height:1.35;z-index:4;box-shadow:0 6px 20px #0004;text-align:left}
.tas-bulle b{display:block;margin-bottom:2px}
.tas-tete{display:flex;align-items:flex-end;margin:0 0 12px}.tas-tete svg{width:84px;height:108px;flex:none;margin-right:10px}.tas-tete p{flex:1;background:var(--carte);border:2px solid var(--accent);border-radius:14px 14px 14px 4px;padding:10px 13px;margin:0 0 14px}
.tas-mini{width:34px;height:44px;flex:none}
.etape{display:flex;width:100%;text-align:left;align-items:center;padding:12px 0;border-bottom:1px solid var(--bord)}
.etape i{flex:none;width:34px;height:34px;border-radius:50%;border:2px solid var(--bord);margin-right:12px;font-style:normal;font-weight:700;display:flex;align-items:center;justify-content:center}
.etape.fait i{background:var(--bon);border-color:var(--bon);color:var(--carte)}.etape.ici i{border-color:var(--accent);color:var(--accent)}
.etape span{flex:1}.etape small{display:block;color:var(--doux);font-size:14px}.etape u{text-decoration:none;font-weight:600;color:var(--accent);margin-left:8px;flex:none}
@media(max-width:819px){.avec-pan .tas-bt,.avec-pan .tas-bulle{display:none}}
`;
const NS = "http://www.w3.org/2000/svg";
/* Dessin de Tasseau. Renvoie un élément <svg> avec parle(oui), salue(). */
export function tasseau(classe = "") {
  if (!style) { style = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
  const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 120 156"); s.setAttribute("class", "tas " + classe); s.setAttribute("aria-hidden", "true");
  const gant = (cl, x, mir) => `<g class="${cl}"><g transform="translate(${x} 96) scale(${mir} 1)"><path d="M-9 4c-4-8 0-17 8-18 2-5 8-5 9-0 3-3 8-1 7 4 4-1 6 4 3 7 2 6-2 12-9 13-8 1-15-1-18-6z" fill="#fbfaf6" stroke="#22303c" stroke-width="2.4" stroke-linejoin="round"/><path d="M-1-13v6M7-12v6M13-8l-2 5" stroke="#22303c" stroke-width="1.8" stroke-linecap="round" fill="none"/><rect x="-11" y="7" width="20" height="7" rx="3.5" fill="#e98a3a" stroke="#22303c" stroke-width="2"/></g></g>`;
  const oeil = (x) => `<g><ellipse cx="${x}" cy="33" rx="12.5" ry="15" fill="#fff" stroke="#22303c" stroke-width="2.6"/><g class="pup"><circle cx="${x + 1}" cy="36" r="6.4" fill="#22303c"/><circle cx="${x + 3.4}" cy="33.4" r="2.1" fill="#fff"/></g><rect class="paup" x="${x - 14}" y="16.5" width="28" height="33" rx="12" fill="#3b6ea8" stroke="#22303c" stroke-width="2"/></g>`;
  s.innerHTML = `<ellipse cx="60" cy="151" rx="30" ry="4.5" fill="#000" opacity=".18"/>
<g class="corps">
 <path d="M46 80 38 54c-1-5 6-7 8-2l9 26zM74 80l8-26c1-5-6-7-8-2l-9 26z" fill="#2f5d94" stroke="#22303c" stroke-width="2.4" stroke-linejoin="round"/>
 <path d="M33 118h54l3 26c.4 4-2 6-6 6H68c-3 0-5-2-5-5l-1-14h-4l-1 14c0 3-2 5-5 5H36c-4 0-6.4-2-6-6z" fill="#3b6ea8" stroke="#22303c" stroke-width="2.4" stroke-linejoin="round"/>
 <path d="M31 141h23M66 141h23" stroke="#a9c7ea" stroke-width="5" opacity=".55"/>
 <path d="M40 76h40c2 0 3 1 3.3 3l5 37c.3 2-1 4-3 4H34.700c-2 0-3.3-2-3-4l5-37c.3-2 1.3-3 3.3-3z" fill="#3b6ea8" stroke="#22303c" stroke-width="2.4" stroke-linejoin="round"/>
 <path d="M33 106h54" stroke="#22303c" stroke-width="2"/>
 <path d="M36.5 110.500h47M41 80.500h38" stroke="#a9c7ea" stroke-width="1.3" stroke-dasharray="3 2.6" fill="none"/>
 <path d="M48 85h24v15c0 3-2 5-5 5H53c-3 0-5-2-5-5z" fill="#356299" stroke="#22303c" stroke-width="2" stroke-linejoin="round"/>
 <path d="M50.5 88h19" stroke="#a9c7ea" stroke-width="1.2" stroke-dasharray="3 2.6"/>
 <path d="M54 86V73l2.5-4 2.5 4v13z" fill="#f2c230" stroke="#22303c" stroke-width="1.7" stroke-linejoin="round"/><path d="M54 76h5" stroke="#22303c" stroke-width="1.4"/>
 <path d="M62 86V71h6v15z" fill="#f6f1e4" stroke="#22303c" stroke-width="1.7" stroke-linejoin="round"/><path d="M64 74h2M64 78h4M64 82h2" stroke="#c2571a" stroke-width="1.3"/>
 <circle cx="45" cy="81" r="3.6" fill="#e2b04a" stroke="#22303c" stroke-width="1.8"/><circle cx="75" cy="81" r="3.6" fill="#e2b04a" stroke="#22303c" stroke-width="1.8"/>
 ${oeil(46)}${oeil(74)}
</g>${gant("main-g", 13, 1)}${gant("main-d", 107, -1)}`;
  s.parle = (v) => s.classList.toggle("parle", !!v);
  s.salue = () => { s.classList.remove("salue"); void s.getBoundingClientRect(); s.classList.add("salue"); setTimeout(() => s.classList.remove("salue"), 2200); };
  return s;
}
/* Ce que Tasseau explique, endroit par endroit. */
export const EXPLICATIONS = {
  accueil: ["Bienvenue sur le chantier", "Je suis {nom}, votre chef de chantier. Choisissez comment commencer. Le plus rapide : « À partir de mon adresse ». Je vais chercher les murs, le terrain et la fiche de la maison tout seul."],
  plan: ["Le plan", "Voici la maison vue d’en haut. Glissez un doigt pour bouger, écartez deux doigts pour agrandir. En bas, choisissez un outil. Touchez une pièce, un mur ou un meuble pour le changer."],
  piece: ["Tracer une pièce", "Posez le doigt, glissez en diagonale, puis lâchez. Les mesures s’affichent pendant le tracé. Les murs se collent tout seuls aux autres."],
  mur: ["Tracer un mur", "Glissez d’un bout à l’autre du mur. Continuez pour le mur suivant. Touchez « Terminer » quand c’est fini."],
  porte: ["Poser une porte", "Touchez un mur : la porte se pose à cet endroit. Ensuite, glissez-la le long du mur."],
  fenetre: ["Poser une fenêtre", "Touchez un mur : la fenêtre se pose à cet endroit. Ensuite, glissez-la le long du mur."],
  zone: ["Dehors", "Glissez en diagonale pour tracer une terrasse, une allée, une pelouse ou une piscine."],
  cote: ["Mesurer", "Glissez d’un point à un autre : la distance s’affiche et reste sur le plan."],
  gomme: ["Effacer", "Touchez ce qu’il faut enlever. « Annuler », en haut, le remet."],
  echelle: ["Mettre à l’échelle", "Glissez le doigt sur une longueur que vous connaissez, par exemple un mur. Puis donnez sa vraie longueur."],
  texte: ["Écrire", "Touchez l’endroit où poser le texte."],
  sel_piece: ["Cette pièce", "Changez sa taille, son sol et la couleur de ses murs. « Aménager tout seul » pose les meubles pour vous. Touchez encore pour une autre idée."],
  sel_mur: ["Ce mur", "Réglez sa longueur et son épaisseur. Glissez-le pour le déplacer. « Voir de face » permet d’écrire dessus et de placer chaque prise au centimètre."],
  sel_ouv: ["Cette ouverture", "Glissez-la le long du mur. « Changer le sens » la retourne. Réglez sa largeur, sa hauteur et sa couleur."],
  sel_meuble: ["Cet objet", "Glissez-le pour le déplacer : il se colle au mur. « Tourner » le fait pivoter. Vous pouvez changer sa taille et ses couleurs."],
  sel_esc: ["L’escalier", "Je vérifie que les marches sont confortables. « Régler tout seul » trouve les bonnes dimensions. Le trou dans le plancher du dessus se fait tout seul."],
  sel_zone: ["Cette zone", "Choisissez terrasse, pelouse, allée ou piscine. Glissez les ronds blancs pour changer sa forme."],
  dehors: ["La maison en relief", "Tournez autour avec un doigt, approchez avec deux doigts. Touchez un mur, un sol ou un meuble pour le changer. Touchez le toit pour le régler."],
  coupe: ["Le niveau ouvert", "Le toit est enlevé pour voir dedans. Touchez un meuble puis glissez-le. Touchez un mur ou un sol pour changer sa matière."],
  visite: ["La visite", "Vous marchez dans la maison. Le rond en bas à gauche fait avancer. Glissez le doigt sur l’image pour tourner la tête. Le petit plan montre où vous êtes."],
  reseaux: ["Les réseaux", "Voici les fils et les tuyaux. Chaque couleur est un réseau : électricité, eau froide, eau chaude, évacuations. Les pointillés sont des tracés supposés."],
};
export const PAGES = {
  "Façades et coupe": "Voici la maison vue de face, de côté, ou coupée en deux. Choisissez la vue, puis gardez l’image si elle vous plaît.",
  "Image de fond": "Posez la photo d’un plan sous le dessin, réglez sa taille, puis redessinez par-dessus.",
  "Modèles prêts": "Choisissez une maison toute faite. Vous pourrez tout changer ensuite.",
  "Photo": "Je fabrique une belle image de la maison, avec de vraies ombres. Vous pouvez ensuite la garder ou l’envoyer.",
  "Pièce par pièce": "Donnez le nom et les mesures de chaque pièce. Je les pose côte à côte.",
  "Remplacer par…": "Choisissez l’objet qui prend la place de l’ancien.",
  "Le projet": "Tout ce qui concerne la maison entière est ici : étages, toit, réseaux, soleil, contrôle, documents.",
  "Mur": "Voici le mur vu de face. Dessinez dessus au doigt, écrivez, mesurez, et posez les prises à la bonne hauteur. Tout se retrouve en relief.",
  "Meubles et équipements": "Choisissez une famille en haut, ou cherchez un mot. Touchez un objet : il se pose dans la pièce. « Mes objets » range vos modèles en trois dimensions et vos produits scannés.",
  "Plus d’outils": "Tous les outils sont rangés ici : dessiner, mesurer avec la caméra, les réseaux, le soleil, les documents.",
  "Étages": "Ajoutez un étage avec les mêmes murs extérieurs. Réglez la hauteur sous plafond de chaque niveau.",
  "Toit et façades": "Choisissez la forme du toit, sa pente et sa couverture. Changez aussi la matière des façades.",
  "Contrôle du projet": "Je vérifie le plan : portes bloquées, pièces trop petites, pièces sans fenêtre, escalier. Touchez une ligne pour aller voir.",
  "Surfaces": "Voici la surface de chaque pièce, murs déduits.",
  "Quantités et budget": "Je compte la peinture, les sols et les meubles. Entrez vos prix : le total se calcule tout seul.",
  "Documents": "Je prépare des plans à l’échelle, un brouillon de dossier pour la mairie et des fichiers pour un professionnel.",
  "Versions": "Gardez une idée sous un nom, essayez autre chose, puis revenez quand vous voulez.",
  "Travaux": "Dites quels murs sont à construire ou à démolir. Je montre la maison avant et après.",
  "Adresse et terrain": "Voici la fiche officielle de la maison : cadastre, surface, urbanisme, risques. Chaque ligne dit d’où elle vient.",
  "Ma maison par l’adresse": "Écrivez ou dictez l’adresse. Je cherche la maison dans les bases de l’État, puis je trace ses murs extérieurs.",
  "Réseaux de la maison": "Je trace l’électricité, l’eau et les évacuations d’après ce qui est posé dans la maison. Je vérifie aussi le nombre de prises par pièce.",
  "Rue et réseaux": "Je cherche ce qui est connu sous la rue et autour : câbles, canalisations, regards. Quand ce n’est pas connu, je trace un chemin supposé, en pointillés.",
  "Soleil et climat": "Je montre où est le soleil à chaque heure, les pièces qui en reçoivent le plus, et le temps qu’il fait ici mois par mois depuis dix ans.",
  "Pour un plan précis": "Voici ce que je sais déjà, et ce qu’il me manque pour être exact. Chaque ligne propose la façon la plus simple de l’obtenir.",
  "Le chantier pas à pas": "Suivez les étapes dans l’ordre. Je coche ce qui est fait et je vous emmène à la suivante.",
  "Normes et repères": "Les règles utiles, expliquées simplement, avec leur source. Pour des travaux, faites toujours confirmer par un professionnel.",
  "Mes objets": "Ajoutez vos propres objets : un fichier en trois dimensions, ou un produit scanné par son code-barres.",
  "Consommation": "J’estime l’électricité et le chauffage de la maison sur un an. Ce sont des ordres de grandeur.",
  "Réglages": "Changez les couleurs de l’appli, ma voix, et sauvegardez vos maisons.",
  "Aide": "Le mode d’emploi, sujet par sujet. Touchez « Écouter » et je le lis.",
  "Mon Architecte": "Choisissez comment commencer. Vos maisons déjà dessinées sont plus bas.",
};
/* Les étapes du chantier, avec leur état. */
export function etapes(p, An, vus = {}) {
  const n0 = p.niveaux[0], tous = p.niveaux, nb = (f) => tous.reduce((t, n) => t + f(n), 0), pieces = An.reduce((t, A) => t + A.pieces.length, 0);
  const a = (id) => tous.some((n) => n.meubles.some((m) => m.type === id));
  return [
    { id: "terrain", nom: "Le terrain", detail: p.lieu ? p.lieu.adresse : "Relier la maison à son adresse : terrain, voisins, soleil.", fait: !!p.lieu },
    { id: "murs", nom: "Les murs et les pièces", detail: pieces ? `${pieces} pièce${pieces > 1 ? "s" : ""} tracée${pieces > 1 ? "s" : ""}.` : "Tracer les pièces, ou les mesurer avec la caméra.", fait: pieces > (p.lieu ? 1 : 0) },
    { id: "ouvertures", nom: "Les portes et les fenêtres", detail: "Une porte pour entrer dans chaque pièce, des fenêtres pour la lumière.", fait: nb((n) => n.ouv.length) >= Math.max(2, pieces) },
    { id: "etages", nom: "Les étages et le toit", detail: `${tous.length} niveau${tous.length > 1 ? "x" : ""}, toit ${{ "2pans": "à deux pans", "4pans": "à quatre pans", "1pan": "à un pan", plat: "plat" }[p.toit.type]}.`, fait: !!vus.etages },
    { id: "meubles", nom: "Les meubles", detail: "Aménager tout seul, ou poser les meubles un par un.", fait: nb((n) => n.meubles.filter((m) => m.alt < 150).length) >= 3 },
    { id: "matieres", nom: "Les sols et les couleurs", detail: "Parquet, carrelage, peinture, papier peint.", fait: tous.some((n) => n.etiq.some((e) => e.sol || e.mur)) },
    { id: "reseaux", nom: "L’électricité et l’eau", detail: "Tableau, prises, arrivée d’eau, évacuations.", fait: a("tableau-electrique") && nb((n) => n.meubles.filter((m) => /^prise/.test(m.type)).length) > 3 },
    { id: "controle", nom: "Le contrôle", detail: "Vérifier que rien ne coince.", fait: !!vus.controle },
    { id: "documents", nom: "Les plans à donner", detail: "Plans à l’échelle, dossier de mairie, budget.", fait: !!vus.documents },
  ].map((e, i) => Object.assign(e, { no: i + 1, n0 }));
}
