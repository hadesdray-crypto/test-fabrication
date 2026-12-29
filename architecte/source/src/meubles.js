import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* Mobilier et équipements. Catalogue en cm ; groupes 3D en mètres, origine au
   centre du sol de l'objet, avant vers +z, dos à -z. */

export const CATEGORIES = [
  ['salon', 'Salon'], ['sejour', 'Salle à manger'], ['chambre', 'Chambre'], ['enfant', 'Enfant'],
  ['cuisine', 'Cuisine'], ['bain', 'Salle de bain'], ['wc', 'WC'], ['bureau', 'Bureau'],
  ['rangement', 'Rangement'], ['entree', 'Entrée'], ['buanderie', 'Buanderie'], ['luminaire', 'Luminaires'],
  ['deco', 'Décoration'], ['technique', 'Chauffage, électricité, VMC'], ['exterieur', 'Jardin et terrasse'], ['garage', 'Garage'],
].map(([id, nom]) => ({ id, nom }));

export const CATALOGUE = [];
const PAR_ID = new Map();
let catCourante = '';
const cat = c => { catCourante = c; };
/* id, nom, l, p, h, c1, c2, forme, tags, {alt, pose, ...options} */
function a(id, nom, l, p, h, c1, c2, forme, tags, o = {}) {
  const { alt = 0, pose = 'sol', ...opt } = o;
  const x = { id, nom, cat: catCourante, l, p, h, alt, pose, c1, c2, forme, tags: tags.split(' ') };
  CATALOGUE.push(x);
  PAR_ID.set(id, { ...x, opt });
}

const CHENE = '#b8895a', NOYER = '#6f4a32', BLANC = '#f2f0ea', NOIR = '#2a2b2e', INOX = '#b9bec2',
  CERAM = '#f7f7f4', GRIS = '#8e9194', SAUGE = '#8fa085', BLEU = '#3f5872', TERRE = '#bd6d4c',
  BEIGE = '#cfc0a8', VERT = '#4f7a45', LAITON = '#b99554', PIN = '#d3ab74';
const MUR = { pose: 'mur' }, LIBRE = { pose: 'libre' };

cat('salon');
a('canape-2', 'Canapé 2 places', 160, 90, 85, '#7d8b8f', NOYER, 'canape', 'canape canape-2 sofa', { ...MUR, n: 2 });
a('canape-3', 'Canapé 3 places', 210, 90, 85, '#b9ab97', NOYER, 'canape', 'canape canape-3 sofa', { ...MUR, n: 3 });
a('canape-angle', 'Canapé d’angle', 260, 190, 85, '#70767d', NOIR, 'canapeAngle', 'canape canape-angle sofa', MUR);
a('canape-convertible', 'Canapé convertible', 195, 95, 88, BLEU, NOIR, 'canape', 'canape convertible clic-clac', { ...MUR, n: 2 });
a('meridienne', 'Méridienne', 80, 170, 80, TERRE, NOYER, 'meridienne', 'meridienne chaise-longue', LIBRE);
a('fauteuil', 'Fauteuil', 80, 85, 85, '#c49a4a', NOYER, 'canape', 'fauteuil', { ...LIBRE, n: 1 });
a('fauteuil-scandinave', 'Fauteuil scandinave', 68, 75, 90, SAUGE, CHENE, 'fauteuilBois', 'fauteuil scandinave', LIBRE);
a('fauteuil-relax', 'Fauteuil relax', 85, 95, 105, NOYER, NOIR, 'canape', 'fauteuil relax', { ...LIBRE, n: 1, haut: true });
a('pouf', 'Pouf rond', 55, 55, 42, TERRE, NOYER, 'pouf', 'pouf assise', LIBRE);
a('table-basse', 'Table basse rectangulaire', 110, 60, 42, CHENE, NOIR, 'table', 'table-basse', LIBRE);
a('table-basse-ronde', 'Table basse ronde', 80, 80, 40, NOYER, NOIR, 'tableRonde', 'table-basse ronde', LIBRE);
a('table-appoint', 'Table d’appoint', 45, 45, 55, CHENE, NOIR, 'tableRonde', 'appoint bout-de-canape', LIBRE);
a('meuble-tv', 'Meuble télé', 180, 42, 50, CHENE, NOIR, 'meuble', 'meuble-tv', { ...MUR, portes: 3, pieds: 14 });
a('tele', 'Télévision sur pied', 123, 28, 76, '#111316', NOIR, 'tele', 'tele television', MUR);
a('tele-murale', 'Télévision murale', 145, 8, 84, '#111316', NOIR, 'ecranMural', 'tele tele-murale television', { ...MUR, alt: 95 });
a('bibliotheque', 'Bibliothèque', 100, 32, 200, BLANC, CHENE, 'etagere', 'bibliotheque rangement', { ...MUR, niv: 5, livres: true, fond: true });
a('bibliotheque-large', 'Grande bibliothèque', 200, 35, 220, NOYER, CHENE, 'etagere', 'bibliotheque rangement', { ...MUR, niv: 6, col: 3, livres: true, fond: true });
a('etagere-murale', 'Étagère murale', 90, 22, 30, CHENE, NOIR, 'tablette', 'etagere murale', { ...MUR, alt: 140 });
a('vitrine', 'Vitrine', 80, 40, 180, NOIR, LAITON, 'vitrine', 'vitrine', MUR);
a('cheminee', 'Cheminée', 140, 45, 115, '#e8e3d8', NOIR, 'cheminee', 'cheminee feu', MUR);
a('piano-droit', 'Piano droit', 150, 60, 120, '#161616', CERAM, 'piano', 'piano', MUR);
a('piano-queue', 'Piano à queue', 150, 180, 100, '#141414', CERAM, 'pianoQueue', 'piano queue', LIBRE);
a('tapis', 'Tapis rectangulaire', 200, 140, 1.5, '#cbbda3', '#8c6f57', 'tapis', 'tapis', LIBRE);
a('tapis-rond', 'Tapis rond', 160, 160, 1.5, '#b9876a', '#e4d6c0', 'tapis', 'tapis rond', { ...LIBRE, rond: true });
a('enceinte', 'Enceinte colonne', 22, 28, 100, NOIR, GRIS, 'enceinte', 'enceinte son', MUR);

cat('sejour');
a('table-ronde-2', 'Table bistrot et 2 chaises', 160, 70, 88, CHENE, NOIR, 'repas', 'table table-2', { ...LIBRE, n: 2, rond: true });
a('table-4', 'Table 4 personnes', 130, 170, 88, CHENE, NOIR, 'repas', 'table table-4', { ...LIBRE, n: 4 });
a('table-6', 'Table 6 personnes', 180, 180, 88, CHENE, NOIR, 'repas', 'table table-6', { ...LIBRE, n: 6 });
a('table-8', 'Table 8 personnes', 240, 190, 88, NOYER, NOIR, 'repas', 'table table-8', { ...LIBRE, n: 8 });
a('table-ronde-4', 'Table ronde et 4 chaises', 180, 180, 88, BLANC, CHENE, 'repas', 'table table-4 ronde', { ...LIBRE, n: 4, rond: true });
a('table-seule', 'Table rectangulaire', 160, 90, 75, CHENE, NOIR, 'table', 'table', LIBRE);
a('table-ronde', 'Table ronde', 110, 110, 75, NOYER, NOIR, 'tableRonde', 'table ronde', LIBRE);
a('chaise', 'Chaise', 45, 50, 88, CHENE, BEIGE, 'chaise', 'chaise', LIBRE);
a('chaise-moderne', 'Chaise coque', 48, 52, 82, BLANC, CHENE, 'chaiseCoque', 'chaise coque', LIBRE);
a('tabouret-bar', 'Tabouret de bar', 40, 42, 95, NOIR, CHENE, 'tabouret', 'tabouret bar', LIBRE);
a('banc', 'Banc', 140, 35, 46, CHENE, NOIR, 'table', 'banc assise', LIBRE);
a('buffet', 'Buffet', 160, 45, 80, SAUGE, CHENE, 'meuble', 'buffet rangement', { ...MUR, portes: 4, pieds: 16 });
a('vaisselier', 'Vaisselier', 120, 45, 200, BLANC, CHENE, 'vaisselier', 'vaisselier rangement', MUR);
a('bar', 'Meuble bar', 140, 55, 110, NOYER, '#d9d6cf', 'ilot', 'bar comptoir', LIBRE);

cat('chambre');
a('lit-90', 'Lit 90 x 190', 100, 200, 95, '#d7d2c8', CHENE, 'lit', 'lit lit-90', MUR);
a('lit-140', 'Lit 140 x 190', 150, 200, 100, '#9fb0b8', CHENE, 'lit', 'lit lit-140', MUR);
a('lit-160', 'Lit 160 x 200', 170, 212, 105, '#c8b7a0', NOYER, 'lit', 'lit lit-160', MUR);
a('lit-180', 'Lit 180 x 200', 190, 212, 110, '#6d7a70', NOYER, 'lit', 'lit lit-180', MUR);
a('chevet', 'Table de chevet', 45, 40, 50, CHENE, NOIR, 'meuble', 'chevet', { ...MUR, tiroirs: 2, pieds: 14 });
a('armoire', 'Armoire 2 portes', 100, 60, 200, BLANC, CHENE, 'armoire', 'armoire rangement', { ...MUR, portes: 2 });
a('armoire-3', 'Armoire 3 portes', 150, 60, 220, CHENE, NOIR, 'armoire', 'armoire rangement', { ...MUR, portes: 3 });
a('dressing', 'Dressing ouvert', 200, 60, 220, BLANC, CHENE, 'dressing', 'dressing penderie rangement', MUR);
a('penderie', 'Penderie portante', 120, 50, 170, NOIR, BEIGE, 'penderie', 'penderie portant', MUR);
a('commode', 'Commode 3 tiroirs', 100, 48, 82, BLANC, CHENE, 'meuble', 'commode rangement', { ...MUR, tiroirs: 3, pieds: 12 });
a('commode-haute', 'Chiffonnier', 60, 45, 120, CHENE, NOIR, 'meuble', 'commode chiffonnier', { ...MUR, tiroirs: 5, pieds: 10 });
a('coiffeuse', 'Coiffeuse avec miroir', 100, 45, 135, BLANC, LAITON, 'coiffeuse', 'coiffeuse', MUR);
a('bout-de-lit', 'Banc bout de lit', 120, 40, 46, TERRE, NOYER, 'banquette', 'banc bout-de-lit', LIBRE);
a('miroir-psyche', 'Miroir sur pied', 55, 45, 170, CHENE, INOX, 'psyche', 'miroir psyche', LIBRE);

cat('enfant');
a('lit-enfant', 'Lit enfant 90 x 190', 98, 196, 75, '#e8b25a', BLANC, 'lit', 'lit lit-90 enfant', MUR);
a('lits-superposes', 'Lits superposés', 100, 200, 170, '#7fa8bd', PIN, 'superposes', 'lit superposes enfant', MUR);
a('lit-mezzanine', 'Lit mezzanine', 100, 200, 185, SAUGE, PIN, 'superposes', 'lit mezzanine enfant', { ...MUR, mezza: true });
a('lit-bebe', 'Lit bébé', 68, 128, 92, BLANC, '#bcd9d0', 'litBebe', 'lit-bebe lit bebe', MUR);
a('table-a-langer', 'Table à langer', 80, 55, 100, BLANC, '#bcd9d0', 'langer', 'table-a-langer bebe', MUR);
a('coffre-jouets', 'Coffre à jouets', 80, 40, 48, '#d97f5f', PIN, 'coffre', 'coffre jouets', MUR);
a('bureau-enfant', 'Bureau enfant', 90, 55, 65, PIN, BLANC, 'bureau', 'bureau enfant', MUR);
a('table-enfant', 'Petite table et 2 chaises', 120, 60, 60, '#e8b25a', PIN, 'repas', 'table enfant', { ...LIBRE, n: 2, petit: true });
a('tipi', 'Tipi', 110, 110, 150, '#e9dfcc', PIN, 'tipi', 'tipi jeu enfant', LIBRE);
a('cheval-bascule', 'Cheval à bascule', 30, 80, 65, PIN, TERRE, 'bascule', 'jouet cheval enfant', LIBRE);

cat('cuisine');
const CUI = { ...MUR };
a('meuble-bas-60', 'Meuble bas 60', 60, 60, 90, SAUGE, '#4a4642', 'bas', 'meuble-bas-60 meuble-bas cuisine', { ...CUI, portes: 1 });
a('meuble-bas-120', 'Meuble bas 120', 120, 60, 90, SAUGE, '#4a4642', 'bas', 'meuble-bas-120 meuble-bas cuisine', { ...CUI, portes: 2 });
a('meuble-bas-tiroirs', 'Meuble bas à tiroirs', 60, 60, 90, SAUGE, '#4a4642', 'bas', 'meuble-bas tiroirs cuisine', { ...CUI, tiroirs: 3 });
a('meuble-angle', 'Meuble bas d’angle', 90, 90, 90, SAUGE, '#4a4642', 'angle', 'meuble-angle meuble-bas cuisine', CUI);
a('meuble-haut-60', 'Meuble haut 60', 60, 35, 70, BLANC, INOX, 'haut', 'meuble-haut-60 meuble-haut cuisine', { ...CUI, alt: 145, portes: 1 });
a('meuble-haut-120', 'Meuble haut 120', 120, 35, 70, BLANC, INOX, 'haut', 'meuble-haut-120 meuble-haut cuisine', { ...CUI, alt: 145, portes: 2 });
a('colonne-rangement', 'Colonne de rangement', 60, 60, 215, SAUGE, INOX, 'colonne', 'colonne cuisine rangement', CUI);
a('four-colonne', 'Colonne four et micro-ondes', 60, 60, 215, SAUGE, INOX, 'colonne', 'four-colonne four cuisine', { ...CUI, four: true });
a('colonne-frigo', 'Réfrigérateur encastré', 60, 60, 215, SAUGE, INOX, 'colonne', 'frigo encastre cuisine', { ...CUI, frigo: true });
a('frigo', 'Réfrigérateur combiné', 60, 65, 185, INOX, NOIR, 'frigo', 'frigo cuisine', CUI);
a('frigo-americain', 'Réfrigérateur américain', 91, 72, 178, INOX, NOIR, 'frigo', 'frigo americain cuisine', { ...CUI, double: true });
a('cave-a-vin', 'Cave à vin', 60, 60, 87, NOIR, INOX, 'cave', 'cave-a-vin cuisine', CUI);
a('evier', 'Évier double bac sur meuble', 120, 60, 112, SAUGE, INOX, 'evier', 'evier cuisine', { ...CUI, bacs: 2 });
a('evier-60', 'Évier 1 bac sur meuble', 80, 60, 112, SAUGE, INOX, 'evier', 'evier cuisine', { ...CUI, bacs: 1 });
a('plaque', 'Plaque de cuisson sur meuble', 60, 60, 91, SAUGE, '#151618', 'plaque', 'plaque cuisson cuisine', CUI);
a('cuisiniere', 'Cuisinière', 60, 60, 90, INOX, '#151618', 'cuisiniere', 'cuisiniere plaque four cuisine', CUI);
a('hotte', 'Hotte murale', 60, 50, 80, INOX, NOIR, 'hotte', 'hotte cuisine', { ...CUI, alt: 155 });
a('hotte-ilot', 'Hotte d’îlot', 90, 60, 95, INOX, NOIR, 'hotte', 'hotte ilot-hotte cuisine', { pose: 'plafond', alt: 155, ilot: true });
a('ilot', 'Îlot central', 180, 90, 90, SAUGE, '#d9d6cf', 'ilot', 'ilot cuisine', LIBRE);
a('lave-vaisselle', 'Lave-vaisselle', 60, 60, 85, INOX, NOIR, 'electro', 'lave-vaisselle cuisine', { ...CUI, type: 'vaisselle' });
a('micro-ondes', 'Micro-ondes posé', 50, 38, 30, INOX, NOIR, 'microondes', 'micro-ondes cuisine', { ...CUI, alt: 90 });
a('cafetiere', 'Machine à café', 22, 38, 36, NOIR, INOX, 'cafetiere', 'cafetiere cuisine', { ...CUI, alt: 90 });
a('poubelle-cuisine', 'Poubelle à pédale', 35, 35, 62, INOX, NOIR, 'poubelle', 'poubelle cuisine', MUR);
a('plan-snack', 'Plan snack', 140, 45, 108, CHENE, NOIR, 'table', 'bar snack cuisine', CUI);

cat('bain');
a('baignoire-170', 'Baignoire 170 x 70', 170, 70, 60, CERAM, INOX, 'baignoire', 'baignoire-170 baignoire', MUR);
a('baignoire-ilot', 'Baignoire îlot', 175, 80, 90, CERAM, INOX, 'baignoireIlot', 'baignoire ilot-bain', LIBRE);
a('baignoire-angle', 'Baignoire d’angle', 140, 140, 60, CERAM, INOX, 'baignoireAngle', 'baignoire angle', MUR);
a('douche-90', 'Douche 90 x 90', 90, 90, 210, CERAM, INOX, 'douche', 'douche-90 douche', MUR);
a('douche-120', 'Douche 120 x 80', 120, 80, 210, CERAM, INOX, 'douche', 'douche-120 douche', MUR);
a('douche-italienne', 'Douche à l’italienne', 140, 90, 210, '#8f8b84', NOIR, 'douche', 'douche douche-italienne', { ...MUR, italienne: true });
a('vasque', 'Meuble vasque', 60, 46, 105, CHENE, INOX, 'vasque', 'vasque lavabo', { ...MUR, n: 1 });
a('double-vasque', 'Meuble double vasque', 120, 46, 105, CHENE, INOX, 'vasque', 'vasque double-vasque lavabo', { ...MUR, n: 2 });
a('lavabo-colonne', 'Lavabo sur colonne', 60, 48, 105, CERAM, INOX, 'lavabo', 'lavabo vasque', MUR);
a('seche-serviettes', 'Sèche-serviettes', 55, 10, 120, BLANC, '#c98d5a', 'secheServ', 'seche-serviettes radiateur', { ...MUR, alt: 30 });
a('miroir-bain', 'Miroir lumineux', 80, 4, 70, '#cfdde3', BLANC, 'miroir', 'miroir bain', { ...MUR, alt: 115, lumineux: true });
a('armoire-toilette', 'Armoire de toilette', 60, 16, 70, BLANC, '#cfdde3', 'pharmacie', 'miroir armoire-toilette', { ...MUR, alt: 120 });
a('colonne-bain', 'Colonne de salle de bain', 35, 35, 170, BLANC, CHENE, 'armoire', 'colonne rangement bain', { ...MUR, portes: 1 });
a('panier-bain', 'Panier à linge', 40, 40, 60, '#c9a878', NOYER, 'panier', 'panier linge', MUR);

cat('wc');
a('wc', 'WC à poser', 37, 68, 80, CERAM, INOX, 'wc', 'wc toilette', MUR);
a('wc-suspendu', 'WC suspendu', 50, 62, 115, CERAM, INOX, 'wc', 'wc wc-suspendu toilette', { ...MUR, suspendu: true });
a('lave-mains', 'Lave-mains', 40, 25, 100, CERAM, INOX, 'lavemains', 'lave-mains lavabo', MUR);
a('bidet', 'Bidet', 37, 56, 50, CERAM, INOX, 'bidet', 'bidet', MUR);
a('urinoir', 'Urinoir', 35, 33, 60, CERAM, INOX, 'urinoir', 'urinoir', { ...MUR, alt: 45 });
a('meuble-wc', 'Meuble au-dessus des WC', 65, 22, 180, BLANC, CHENE, 'pontWc', 'meuble-wc rangement', MUR);
a('derouleur', 'Dérouleur papier', 16, 12, 12, INOX, BLANC, 'derouleur', 'derouleur papier', { ...MUR, alt: 65 });
a('brosse-wc', 'Brosse WC', 12, 12, 40, INOX, NOIR, 'brosse', 'brosse wc-accessoire', MUR);

cat('bureau');
a('bureau-120', 'Bureau 120', 120, 60, 75, CHENE, NOIR, 'bureau', 'bureau bureau-120', MUR);
a('bureau-160', 'Grand bureau 160', 160, 80, 75, NOYER, NOIR, 'bureau', 'bureau bureau-160', MUR);
a('bureau-angle', 'Bureau d’angle', 160, 140, 75, BLANC, NOIR, 'bureauAngle', 'bureau bureau-angle', MUR);
a('bureau-assis-debout', 'Bureau assis-debout', 140, 70, 110, CHENE, GRIS, 'bureau', 'bureau assis-debout', MUR);
a('chaise-bureau', 'Chaise de bureau', 62, 62, 100, NOIR, GRIS, 'chaiseBureau', 'chaise-bureau', LIBRE);
a('caisson', 'Caisson à tiroirs', 42, 55, 60, BLANC, INOX, 'meuble', 'caisson rangement', { ...MUR, tiroirs: 3, pieds: 4 });
a('ordinateur', 'Ordinateur et clavier', 60, 40, 45, '#1a1d22', INOX, 'ordinateur', 'ordinateur ecran', { ...LIBRE, alt: 75 });
a('imprimante', 'Imprimante', 45, 36, 22, '#d5d6d8', NOIR, 'imprimante', 'imprimante', { ...MUR, alt: 75 });
a('classeur', 'Armoire de classement', 80, 42, 195, GRIS, INOX, 'armoire', 'armoire classeur rangement', { ...MUR, portes: 2 });

cat('rangement');
a('placard-coulissant', 'Placard à portes coulissantes', 180, 65, 240, BLANC, '#cfdde3', 'coulissant', 'placard armoire dressing rangement', MUR);
a('etagere-cube', 'Étagère à cases 4 x 4', 147, 39, 147, BLANC, TERRE, 'etagere', 'etagere cases rangement', { ...MUR, niv: 4, col: 4, boites: true, fond: false });
a('etagere-cube-2', 'Étagère à cases 2 x 2', 77, 39, 77, CHENE, BLEU, 'etagere', 'etagere cases rangement', { ...MUR, niv: 2, col: 2, boites: true });
a('etagere-metal', 'Étagère métallique', 90, 40, 180, INOX, '#c9a878', 'rayonnage', 'etagere cellier rangement', MUR);
a('coffre', 'Malle de rangement', 100, 45, 50, NOYER, LAITON, 'coffre', 'coffre malle rangement', MUR);
a('bibliotheque-basse', 'Bibliothèque basse', 120, 30, 80, CHENE, NOIR, 'etagere', 'bibliotheque rangement', { ...MUR, niv: 2, col: 2, livres: true, fond: true });
a('cartons', 'Cartons empilés', 60, 45, 90, '#b9925f', '#d9c28f', 'cartons', 'cartons rangement', MUR);

cat('entree');
a('console', 'Console d’entrée', 100, 30, 80, NOYER, LAITON, 'console', 'console', MUR);
a('meuble-chaussures', 'Meuble à chaussures', 80, 25, 110, BLANC, CHENE, 'chaussures', 'meuble-chaussures rangement', MUR);
a('portemanteau', 'Portemanteau sur pied', 50, 50, 178, NOIR, BEIGE, 'portemanteau', 'portemanteau entree', MUR);
a('patere', 'Patères murales', 80, 12, 25, CHENE, NOIR, 'patere', 'patere portemanteau', { ...MUR, alt: 160 });
a('vestiaire', 'Vestiaire d’entrée', 100, 40, 190, CHENE, NOIR, 'vestiaire', 'vestiaire entree rangement', MUR);
a('banc-entree', 'Banc coffre d’entrée', 90, 38, 48, SAUGE, CHENE, 'banquette', 'banc entree', MUR);
a('porte-parapluies', 'Porte-parapluies', 22, 22, 80, NOIR, TERRE, 'parapluies', 'parapluie entree', MUR);
a('miroir-entree', 'Grand miroir mural', 60, 4, 160, '#cfdde3', NOIR, 'miroir', 'miroir entree', { ...MUR, alt: 30 });

cat('buanderie');
a('lave-linge', 'Lave-linge', 60, 60, 85, BLANC, NOIR, 'electro', 'lave-linge', { ...MUR, type: 'linge' });
a('seche-linge', 'Sèche-linge', 60, 62, 85, BLANC, GRIS, 'electro', 'seche-linge', { ...MUR, type: 'seche' });
a('colonne-linge', 'Lave-linge et sèche-linge superposés', 60, 62, 172, BLANC, NOIR, 'electro', 'lave-linge seche-linge colonne', { ...MUR, type: 'colonne' });
a('etendoir', 'Séchoir à linge', 60, 140, 100, INOX, '#9fb7c6', 'etendoir', 'etendoir sechoir', LIBRE);
a('table-repasser', 'Table à repasser', 40, 130, 90, '#8fb0c0', INOX, 'repasser', 'repassage', LIBRE);
a('bac-laver', 'Bac à laver', 60, 50, 90, CERAM, INOX, 'baclaver', 'bac evier-buanderie', MUR);
a('aspirateur', 'Aspirateur balai', 28, 26, 115, '#8a4f7d', INOX, 'aspirateur', 'aspirateur menage', MUR);

cat('luminaire');
const PLAF = (h, o = {}) => ({ pose: 'plafond', alt: 250 - h, ...o });
a('plafonnier', 'Plafonnier rond', 40, 40, 9, BLANC, '#fff1d0', 'plafonnier', 'plafonnier lumiere', PLAF(9));
a('suspension', 'Suspension cloche', 40, 40, 80, TERRE, NOIR, 'suspension', 'suspension lumiere', PLAF(80));
a('suspension-globe', 'Suspension globe', 35, 35, 90, '#fff3da', LAITON, 'suspension', 'suspension lumiere globe', PLAF(90, { globe: true }));
a('suspension-triple', 'Suspension triple', 110, 22, 75, NOIR, LAITON, 'triple', 'suspension lumiere table', PLAF(75));
a('lustre', 'Lustre à branches', 70, 70, 65, LAITON, '#fff1d0', 'lustre', 'lustre suspension lumiere', PLAF(65));
a('spot', 'Spot encastré', 10, 10, 3, INOX, '#fff5dc', 'spot', 'spot lumiere', PLAF(3));
a('rail-spots', 'Rail de spots', 100, 12, 18, NOIR, '#fff1d0', 'rail', 'spot rail lumiere', PLAF(18));
a('reglette', 'Réglette LED', 120, 8, 6, BLANC, '#f4fbff', 'reglette', 'reglette neon lumiere', PLAF(6));
a('applique', 'Applique murale', 18, 16, 28, LAITON, '#fff1d0', 'applique', 'applique lumiere', { ...MUR, alt: 165 });
a('lampadaire', 'Lampadaire', 45, 45, 165, '#efe4cc', NOIR, 'lampe', 'lampadaire lumiere', MUR);
a('lampadaire-arc', 'Lampadaire arqué', 40, 140, 200, NOIR, INOX, 'arc', 'lampadaire arc lumiere', LIBRE);
a('lampe-table', 'Lampe à poser', 30, 30, 48, '#f0e2c4', TERRE, 'lampe', 'lampe lumiere', { ...LIBRE, alt: 75 });
a('lanterne', 'Lanterne extérieure', 20, 24, 36, NOIR, '#ffe5ae', 'lanterne', 'lanterne applique exterieur lumiere', { ...MUR, alt: 180 });

cat('deco');
a('plante', 'Grande plante d’intérieur', 70, 70, 160, VERT, TERRE, 'plante', 'plante', LIBRE);
a('palmier', 'Palmier d’intérieur', 90, 90, 180, '#5d8a4a', BLANC, 'palmier', 'plante palmier', LIBRE);
a('plante-moyenne', 'Plante en pot', 45, 45, 80, '#5c8c50', BLANC, 'plante', 'plante', { ...LIBRE, petite: true });
a('plante-petite', 'Petite plante', 22, 22, 30, '#6a9a55', TERRE, 'plante', 'plante petite', { ...LIBRE, alt: 75, petite: true });
a('cactus', 'Cactus', 40, 30, 90, '#5f8a5a', TERRE, 'cactus', 'plante cactus', LIBRE);
a('vase', 'Vase et branches', 35, 35, 75, BLEU, '#9a7d55', 'vase', 'vase deco', LIBRE);
a('tableau', 'Tableau', 60, 4, 80, TERRE, NOIR, 'tableau', 'tableau cadre', { ...MUR, alt: 120 });
a('tableau-grand', 'Grand tableau', 140, 4, 90, BLEU, CHENE, 'tableau', 'tableau cadre', { ...MUR, alt: 120 });
a('triptyque', 'Trois cadres', 130, 3, 55, SAUGE, NOIR, 'triptyque', 'tableau cadre triptyque', { ...MUR, alt: 135 });
a('miroir', 'Miroir rond', 70, 4, 70, '#cfdde3', LAITON, 'miroirRond', 'miroir', { ...MUR, alt: 120 });
a('rideaux', 'Rideaux', 180, 16, 240, '#d8c8ac', NOIR, 'rideaux', 'rideaux', MUR);
a('store', 'Store enrouleur', 120, 8, 140, '#e6dfd0', INOX, 'store', 'store', { ...MUR, alt: 95 });
a('horloge', 'Horloge murale', 40, 5, 40, BLANC, NOIR, 'horloge', 'horloge', { ...MUR, alt: 175 });
a('aquarium', 'Aquarium sur meuble', 100, 40, 120, NOIR, '#4fa3c7', 'aquarium', 'aquarium', MUR);
a('sculpture', 'Sculpture sur socle', 35, 35, 140, LAITON, BLANC, 'sculpture', 'sculpture deco', LIBRE);
a('coussins', 'Coussins de sol', 70, 70, 30, TERRE, '#c49a4a', 'coussins', 'coussin deco', LIBRE);

cat('technique');
a('radiateur', 'Radiateur', 100, 10, 60, BLANC, INOX, 'radiateur', 'radiateur chauffage', { ...MUR, alt: 12 });
a('radiateur-vertical', 'Radiateur vertical', 50, 10, 160, '#45484c', INOX, 'radiateur', 'radiateur chauffage vertical', { ...MUR, alt: 15 });
a('poele', 'Poêle à bois', 55, 50, 110, '#1f2023', INOX, 'poele', 'poele chauffage', MUR);
a('poele-granules', 'Poêle à granulés', 55, 55, 105, '#8c2f2a', NOIR, 'poele', 'poele granules chauffage', { ...MUR, granules: true });
a('chauffe-eau', 'Chauffe-eau 200 L', 57, 60, 170, BLANC, INOX, 'chauffeEau', 'chauffe-eau ballon', MUR);
a('chaudiere', 'Chaudière murale', 45, 36, 75, BLANC, GRIS, 'chaudiere', 'chaudiere chauffage', { ...MUR, alt: 120 });
a('pompe-a-chaleur', 'Pompe à chaleur (unité extérieure)', 90, 35, 70, '#d9dad8', NOIR, 'pac', 'pac pompe-a-chaleur climatisation', MUR);
a('climatiseur', 'Climatiseur mural', 85, 22, 30, BLANC, GRIS, 'clim', 'climatiseur clim', { ...MUR, alt: 205 });
a('tableau-electrique', 'Tableau électrique', 40, 12, 65, BLANC, NOIR, 'tableauElec', 'tableau-electrique electricite', { ...MUR, alt: 100 });
const AP = alt => ({ ...MUR, alt });
a('prise', 'Prise de courant', 8, 2, 8, BLANC, NOIR, 'prise', 'prise electricite', { ...AP(30), n: 1 });
a('prise-double', 'Prise double', 16, 2, 8, BLANC, NOIR, 'prise', 'prise prise-double electricite', { ...AP(30), n: 2 });
a('interrupteur', 'Interrupteur', 8, 2, 8, BLANC, '#d7d5ce', 'interrupteur', 'interrupteur electricite', AP(105));
a('va-et-vient', 'Interrupteur double', 8, 2, 8, BLANC, '#d7d5ce', 'interrupteur', 'interrupteur va-et-vient electricite', { ...AP(105), n: 2 });
a('rj45', 'Prise réseau RJ45', 8, 2, 8, BLANC, NOIR, 'rj45', 'rj45 reseau electricite', AP(30));
a('prise-tv', 'Prise télé', 8, 3, 8, BLANC, INOX, 'priseTv', 'prise-tv antenne electricite', AP(30));
a('thermostat', 'Thermostat', 12, 3, 10, BLANC, '#2d6f8a', 'thermostat', 'thermostat chauffage', AP(150));
a('interphone', 'Interphone vidéo', 15, 4, 22, BLANC, NOIR, 'interphone', 'interphone', AP(140));
a('box-internet', 'Box internet', 24, 17, 9, NOIR, '#4fd08a', 'box', 'box internet reseau', AP(40));
a('compteur', 'Compteur électrique', 22, 14, 34, '#cddc4a', NOIR, 'compteur', 'compteur electricite', AP(120));
a('detecteur-fumee', 'Détecteur de fumée', 12, 12, 5, BLANC, '#d8432f', 'detecteur', 'detecteur-fumee securite', PLAF(5));
a('vmc', 'Bouche VMC', 16, 16, 4, BLANC, GRIS, 'vmc', 'vmc ventilation', PLAF(4));
a('caisson-vmc', 'Caisson VMC (combles)', 50, 40, 30, GRIS, '#c9ccce', 'caissonVmc', 'vmc caisson ventilation', LIBRE);
a('arrivee-eau', 'Arrivée d’eau et compteur', 24, 14, 30, '#3f7fd0', NOIR, 'arriveeEau', 'eau arrivee compteur vanne robinet', AP(25));
a('regard-egout', 'Regard des eaux usées', 40, 40, 6, GRIS, NOIR, 'regardEgout', 'egout regard evacuation sortie tout-a-l-egout', LIBRE);
a('grille-aeration', 'Grille d’aération', 30, 3, 15, BLANC, GRIS, 'grille', 'grille aeration ventilation', AP(220));

cat('exterieur');
a('arbre', 'Arbre', 250, 250, 400, '#55803f', '#6f5138', 'arbre', 'arbre jardin', LIBRE);
a('arbre-fruitier', 'Arbre fruitier', 200, 200, 280, '#679247', '#7a5a3d', 'arbre', 'arbre fruitier jardin', { ...LIBRE, fruits: true });
a('sapin', 'Sapin', 160, 160, 350, '#2f5a3c', '#6f5138', 'sapin', 'arbre sapin jardin', LIBRE);
a('haie', 'Haie', 200, 60, 150, '#47703a', '#6f5138', 'haie', 'haie jardin', LIBRE);
a('buisson', 'Buisson', 90, 90, 80, '#5b8844', '#c96f8a', 'buisson', 'buisson jardin', LIBRE);
a('massif-fleurs', 'Massif de fleurs', 150, 60, 40, '#5d8c48', '#d9596f', 'massif', 'fleurs massif jardin', LIBRE);
a('salon-jardin', 'Salon de jardin', 220, 200, 80, '#e6ded0', '#4d4a45', 'salonJardin', 'salon-jardin terrasse', LIBRE);
a('table-jardin', 'Table de jardin et 4 chaises', 180, 180, 88, '#3f5a50', '#3f5a50', 'repas', 'table-jardin terrasse', { ...LIBRE, n: 4, rond: true });
a('table-pique-nique', 'Table de pique-nique', 180, 150, 75, PIN, NOYER, 'piquenique', 'pique-nique table terrasse', LIBRE);
a('chaise-longue', 'Bain de soleil', 70, 195, 90, '#e8e0cf', CHENE, 'transat', 'transat chaise-longue terrasse', LIBRE);
a('parasol', 'Parasol', 270, 270, 245, '#d9c4a0', NOYER, 'parasol', 'parasol terrasse', LIBRE);
a('barbecue', 'Barbecue', 120, 60, 110, NOIR, INOX, 'barbecue', 'barbecue terrasse', LIBRE);
a('piscine', 'Piscine rectangulaire', 600, 300, 25, '#49aacd', '#d9d2c3', 'piscine', 'piscine jardin', LIBRE);
a('piscine-ronde', 'Piscine hors-sol ronde', 360, 360, 90, '#49aacd', '#7b8791', 'piscineRonde', 'piscine jardin', LIBRE);
a('spa', 'Spa 4 places', 200, 200, 85, '#e9ecee', '#6d4c35', 'spa', 'spa jacuzzi', LIBRE);
a('abri-jardin', 'Abri de jardin', 250, 200, 220, PIN, '#4b4f55', 'abri', 'abri cabane jardin', LIBRE);
a('pergola', 'Pergola', 350, 300, 250, '#4a4d52', CHENE, 'pergola', 'pergola terrasse', LIBRE);
a('bac-potager', 'Bac potager', 120, 80, 60, PIN, '#5f9148', 'potager', 'potager jardin', LIBRE);
a('serre', 'Serre de jardin', 250, 190, 210, INOX, '#cfe6df', 'serre', 'serre jardin', LIBRE);
a('cloture', 'Clôture à lames', 200, 8, 150, '#8a6a4b', '#5a4634', 'cloture', 'cloture', LIBRE);
a('portail', 'Portail', 350, 10, 160, '#3f444a', INOX, 'portail', 'portail cloture', LIBRE);
a('balancoire', 'Balançoire', 220, 140, 220, '#3f7d8c', '#d9a441', 'balancoire', 'balancoire jeu jardin', LIBRE);
a('toboggan', 'Toboggan', 60, 220, 130, '#d9a441', '#3f7d8c', 'toboggan', 'toboggan jeu jardin', LIBRE);
a('trampoline', 'Trampoline', 300, 300, 250, '#2b3137', '#3d6f9e', 'trampoline', 'trampoline jeu jardin', LIBRE);
a('bac-a-sable', 'Bac à sable', 120, 120, 25, PIN, '#dcc692', 'bacSable', 'sable jeu jardin', LIBRE);
a('fontaine', 'Fontaine', 100, 100, 110, '#c6beae', '#6fb6d0', 'fontaine', 'fontaine jardin', LIBRE);
a('lampadaire-jardin', 'Borne lumineuse', 18, 18, 70, '#3f444a', '#ffe5ae', 'borne', 'borne lumiere jardin', LIBRE);
a('recuperateur-eau', 'Récupérateur d’eau', 60, 60, 100, '#3d5a3f', NOIR, 'cuve', 'recuperateur eau jardin', MUR);
a('niche', 'Niche pour chien', 80, 100, 80, TERRE, '#4b4f55', 'niche', 'niche chien jardin', LIBRE);

cat('garage');
a('voiture', 'Voiture citadine', 180, 410, 148, '#8c2f36', NOIR, 'voiture', 'voiture auto', LIBRE);
a('voiture-suv', 'Voiture familiale (SUV)', 190, 460, 170, '#3d5872', NOIR, 'voiture', 'voiture suv auto', { ...LIBRE, suv: true });
a('moto', 'Moto', 75, 210, 115, '#26282c', '#b5352c', 'moto', 'moto', LIBRE);
a('velo', 'Vélo', 55, 175, 105, '#2f7d6d', NOIR, 'velo', 'velo', LIBRE);
a('etabli', 'Établi', 160, 70, 160, PIN, '#45484c', 'etabli', 'etabli bricolage', MUR);
a('servante', 'Servante d’atelier', 70, 45, 90, '#b5352c', NOIR, 'servante', 'outils servante', MUR);
a('etagere-garage', 'Rayonnage de garage', 180, 50, 200, '#45628a', '#c9a878', 'rayonnage', 'etagere rangement garage', MUR);
a('armoire-outils', 'Armoire métallique', 90, 45, 180, '#45484c', INOX, 'armoire', 'armoire outils garage', { ...MUR, portes: 2 });
a('pneus', 'Pile de pneus', 65, 65, 88, '#1c1d1f', INOX, 'pneus', 'pneus garage', MUR);
a('tondeuse', 'Tondeuse', 55, 150, 105, '#3f8a46', NOIR, 'tondeuse', 'tondeuse jardin', LIBRE);
a('borne-recharge', 'Borne de recharge', 24, 14, 38, BLANC, '#3fbf7f', 'borneRecharge', 'borne recharge electricite', AP(100));
a('congelateur', 'Congélateur coffre', 110, 65, 85, BLANC, GRIS, 'congelateur', 'congelateur', MUR);

/* ================= matériaux partagés ================= */
const cache = new Map();
const TYPES = {
  bois: { roughness: 0.6 }, tissu: { roughness: 0.97 }, metal: { roughness: 0.32, metalness: 0.55 },
  laque: { roughness: 0.42 }, ceramique: { roughness: 0.16, metalness: 0.04 }, plante: { roughness: 0.85, flatShading: true },
  noir: { roughness: 0.18, metalness: 0.2 }, miroir: { roughness: 0.06, metalness: 0.75 },
  verre: { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.26, depthWrite: false },
  eau: { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.82 },
  double: { roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide },
  facettes: { roughness: 0.9, side: THREE.DoubleSide, flatShading: true },
  filet: { transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false },
};
function mat(type, couleur) {
  const k = type + couleur;
  let m = cache.get(k);
  if (!m) {
    m = type === 'lum'
      ? new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.9, roughness: 0.5 })
      : new THREE.MeshStandardMaterial({ color: couleur, ...TYPES[type] });
    cache.set(k, m);
  }
  return m;
}
const bois = c => mat('bois', c), tissu = c => mat('tissu', c), metal = c => mat('metal', c), laque = c => mat('laque', c),
  cer = c => mat('ceramique', c), vert = c => mat('plante', c), lum = c => mat('lum', c), brillant = c => mat('noir', c);
const verre = () => mat('verre', '#bfe0ea'), glace = c => mat('miroir', c), eau = c => mat('eau', c);
/* éclaircit (k>0) ou assombrit (k<0) */
function ton(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
}

/* ================= constructeur (cotes en cm) ================= */
const U = 0.01;
const V = (x, y, z) => new THREE.Vector3(x * U, y * U, z * U);
function outils(g) {
  const add = (geo, m, x, y, z) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x * U, y * U, z * U);
    o.castShadow = o.receiveShadow = !m.transparent;
    g.add(o);
    return o;
  };
  const B = {
    g,
    /* boîte définie par ses limites, arrondie de r */
    b(x0, x1, y0, y1, z0, z1, m, r = 0.6) {
      const w = Math.max(x1 - x0, 0.1), h = Math.max(y1 - y0, 0.1), d = Math.max(z1 - z0, 0.1);
      const rr = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
      const geo = rr >= 0.5 ? new RoundedBoxGeometry(w * U, h * U, d * U, rr > 3 ? 3 : 1, rr * U)
        : new THREE.BoxGeometry(w * U, h * U, d * U);
      return add(geo, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    },
    /* cylindre vertical (r en bas, r2 en haut) */
    c(x, y0, y1, z, r, m, r2 = r, n = 18) {
      return add(new THREE.CylinderGeometry(r2 * U, r * U, Math.max(y1 - y0, 0.1) * U, n), m, x, (y0 + y1) / 2, z);
    },
    /* cylindre elliptique vertical */
    ce(x, y0, y1, z, rx, rz, m, n = 28) {
      const o = B.c(x, y0, y1, z, 1, m, 1, n);
      o.scale.set(rx, 1, rz);
      return o;
    },
    cx(x0, x1, y, z, r, m, n = 14) {
      const o = B.c((x0 + x1) / 2, y - (x1 - x0) / 2, y + (x1 - x0) / 2, z, r, m, r, n);
      o.rotation.z = Math.PI / 2;
      return o;
    },
    cz(x, y, z0, z1, r, m, n = 18) {
      const o = B.c(x, y - (z1 - z0) / 2, y + (z1 - z0) / 2, (z0 + z1) / 2, r, m, r, n);
      o.rotation.x = Math.PI / 2;
      return o;
    },
    /* barre ronde entre deux points */
    t(p1, p2, r, m, n = 8) {
      const a1 = V(...p1), b1 = V(...p2), d = b1.clone().sub(a1);
      const o = add(new THREE.CylinderGeometry(r * U, r * U, d.length(), n), m, 0, 0, 0);
      o.position.copy(a1).addScaledVector(d, 0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      return o;
    },
    /* tube courbe (robinetterie, arceaux) */
    tube(pts, r, m, seg = 20) {
      const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal');
      return add(new THREE.TubeGeometry(c, seg, r * U, 8, false), m, 0, 0, 0);
    },
    s(x, y, z, rx, ry, rz, m, n = 16) {
      const o = add(new THREE.SphereGeometry(1, n, Math.max(8, n * 0.7 | 0)), m, x, y, z);
      o.scale.set(rx * U, ry * U, rz * U);
      return o;
    },
    feuillage(x, y, z, rx, ry, rz, m, d = 1) {
      const o = add(new THREE.IcosahedronGeometry(1, d), m, x, y, z);
      o.scale.set(rx * U, ry * U, rz * U);
      return o;
    },
    /* profil de révolution [[rayon, hauteur]] */
    l(x, z, profil, m, sx = 1, sz = 1, n = 28) {
      const o = add(new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r * U, y * U)), n), m, x, 0, z);
      o.scale.set(sx, 1, sz);
      return o;
    },
    tor(x, y, z, R, r, m, plan = 'xz', sx = 1, sz = 1) {
      const o = add(new THREE.TorusGeometry(R * U, r * U, 8, 28), m, x, y, z);
      if (plan === 'xz') { o.rotation.x = Math.PI / 2; o.scale.set(sx, sz, 1); }
      if (plan === 'yz') o.rotation.y = Math.PI / 2;
      return o;
    },
    /* prisme : contour [[x,z]] extrudé de y0 à y1 */
    ext(pts, y0, y1, m, trous = []) {
      const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x * U, -z * U)));
      for (const t of trous) sh.holes.push(new THREE.Path(t.map(([x, z]) => new THREE.Vector2(x * U, -z * U))));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: (y1 - y0) * U, bevelEnabled: false, curveSegments: 16 });
      geo.rotateX(-Math.PI / 2);
      return add(geo, m, 0, y0, 0);
    },
    /* pignon / toit : contour [[x,y]] extrudé de z0 à z1 */
    face(pts, z0, z1, m) {
      const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * U, y * U)));
      const geo = new THREE.ExtrudeGeometry(sh, { depth: (z1 - z0) * U, bevelEnabled: false });
      return add(geo, m, 0, 0, z0);
    },
    pieds(x, z, h, r, m, evase = 0, y0 = 0) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1])
        B.t([sx * (x + evase), y0 + r * 0.15, sz * (z + evase)], [sx * x, y0 + h, sz * z], r, m);
    },
    /* façade : portes ou tiroirs avec poignées, devant le plan z */
    facades(x0, x1, y0, y1, z, mf, mp, { portes = 0, tiroirs = 0 } = {}) {
      const j = 0.35, ep = 1.8;
      if (tiroirs) {
        const h = (y1 - y0) / tiroirs, w = x1 - x0;
        for (let i = 0; i < tiroirs; i++) {
          const b = y0 + i * h;
          B.b(x0 + j, x1 - j, b + j, b + h - j, z, z + ep, mf, 0.5);
          const lg = Math.min(w * 0.35, 22);
          B.b((x0 + x1) / 2 - lg / 2, (x0 + x1) / 2 + lg / 2, b + h - 5.2, b + h - 3.8, z + ep, z + ep + 2, mp, 0.6);
        }
        return;
      }
      const w = (x1 - x0) / portes;
      for (let i = 0; i < portes; i++) {
        const g0 = x0 + i * w;
        B.b(g0 + j, g0 + w - j, y0 + j, y1 - j, z, z + ep, mf, 0.5);
        const droite = portes === 1 || i % 2 === 0, px = droite ? g0 + w - 4 : g0 + 4;
        const lg = Math.min((y1 - y0) * 0.25, 24), cy = y0 > 120 ? y0 + lg / 2 + 5 : Math.min(y1 - lg / 2 - 5, Math.max(y0 + lg / 2 + 5, 100));
        B.b(px - 0.7, px + 0.7, cy - lg / 2, cy + lg / 2, z + ep, z + ep + 2.2, mp, 0.6);
      }
    },
    lum(x, y, z, couleur, force = 1, portee = 4) {
      g.userData.lumiere = { x: x * U, y: y * U, z: z * U, couleur, force, portee };
    },
  };
  return B;
}

/* ================= formes 3D ================= */
/* f(B, l, p, h, c1, c2, o) ; x ∈ [-l/2, l/2], y ∈ [0, h], z ∈ [-p/2, p/2] */
const F = {};

F.canape = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, t = tissu(c1), t2 = tissu(ton(c1, 0.12));
  const acc = Math.min(o.n === 1 ? 14 : 20, l * 0.18), pied = Math.min(9, h * 0.12), assise = h * 0.5;
  const dos = Math.min(22, p * 0.28);
  B.pieds(x - 6, z - 6, pied, 2.2, bois(c2), 1.5);
  B.b(-x, x, pied, assise - 10, -z, z - 2, t, 4);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? acc : 0), s * x + (s < 0 ? acc : 0), pied, h * 0.72, -z, z, t, 7);
  B.b(-x + acc, x - acc, assise - 10, h * (o.haut ? 0.95 : 0.85), -z, -z + dos * 0.7, t, 6);
  const n = o.n || 2, w = (l - 2 * acc) / n;
  for (let i = 0; i < n; i++) {
    const a0 = -x + acc + i * w;
    B.b(a0 + 0.4, a0 + w - 0.4, assise - 10, assise + 4, -z + dos * 0.55, z, t2, 5);
    const k = B.b(a0 + 0.8, a0 + w - 0.8, assise + 3, h, -z + dos * 0.55, -z + dos * 1.25, t2, 7);
    k.rotation.x = -0.09;
    if (o.haut) B.b(a0 + 3, a0 + w - 3, h - 14, h, -z + 6, -z + dos * 1.2, t2, 6);
  }
  if (o.n > 1) for (const s of [-1, 1]) {
    const q = B.b(s * (x - acc - 24) - 17, s * (x - acc - 24) + 17, assise + 5, assise + 33, -z + dos * 1.25, -z + dos * 1.25 + 10, tissu(s < 0 ? '#c78a4e' : ton(c1, -0.35)), 5);
    q.rotation.set(-0.2, 0, s * 0.12);
  }
};

F.canapeAngle = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, t = tissu(c1), t2 = tissu(ton(c1, 0.12));
  const prof = Math.min(95, p * 0.6, l * 0.45), pied = 7, assise = h * 0.5, dos = 18, acc = 18;
  for (const [a0, b0] of [[-x + 7, -z + 7], [x - 7, -z + 7], [-x + 7, -z + prof - 8], [x - 7, z - 8], [x - prof + 8, z - 8], [x - prof + 8, -z + prof - 8]])
    B.c(a0, 0, pied, b0, 2.4, bois(c2), 3);
  B.b(-x, x, pied, assise - 10, -z, -z + prof, t, 4);
  B.b(x - prof, x, pied, assise - 10, -z + prof - 4, z, t, 4);
  B.b(-x + acc, x, assise - 10, h * 0.86, -z, -z + dos, t, 6);
  B.b(x - dos, x, assise - 10, h * 0.86, -z + dos, z - 1, t, 6);
  B.b(-x, -x + acc, pied, h * 0.7, -z, -z + prof, t, 7);
  const n = 2, w = (l - acc - prof) / n;
  for (let i = 0; i < n; i++) {
    const a0 = -x + acc + i * w;
    B.b(a0 + 0.4, a0 + w - 0.4, assise - 10, assise + 4, -z + dos - 2, -z + prof, t2, 5);
    B.b(a0 + 0.8, a0 + w - 0.8, assise + 3, h, -z + dos - 3, -z + dos + 14, t2, 7);
  }
  B.b(x - prof + 0.4, x - dos + 2, assise - 10, assise + 4, -z + dos - 2, z, t2, 5);
  B.b(x - dos - 14, x - dos + 3, assise + 3, h, -z + dos + 2, -z + prof - 2, t2, 7);
  B.b(x - dos - 14, x - dos + 3, assise + 3, h - 3, -z + prof, z - 6, t2, 7);
  const q = B.b(-x + acc + 4, -x + acc + 40, assise + 5, assise + 34, -z + dos + 14, -z + dos + 24, tissu('#c78a4e'), 5);
  q.rotation.x = -0.2;
};

F.meridienne = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, t = tissu(c1);
  B.pieds(x - 7, z - 8, 14, 2.4, bois(c2), 1);
  B.b(-x, x, 14, 30, -z, z, t, 5);
  B.b(-x + 2, x - 2, 28, 44, -z + 2, z - 2, tissu(ton(c1, 0.12)), 7);
  const d = B.b(-x + 2, x - 2, 40, h - 2, -z + 4, -z + 24, t, 9);
  d.rotation.x = -0.08;
  B.b(-x, -x + 12, 30, 62, -z, -z + p * 0.55, t, 6);
  B.cx(-x + 14, x - 4, 52, -z + 32, 8, tissu(ton(c1, -0.2)));
};

F.fauteuilBois = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, t = tissu(c1), w = bois(c2);
  for (const s of [-1, 1]) {
    B.t([s * (x - 3), 0.5, z - 3], [s * (x - 5), 56, z - 9], 2.4, w);
    B.t([s * (x - 3), 0.5, -z + 3], [s * (x - 8), h * 0.75, -z + 10], 2.4, w);
    B.b(s * x - (s > 0 ? 8 : 0), s * x + (s < 0 ? 8 : 0), 55, 59, -z + 8, z - 3, w, 1.8);
  }
  B.t([-x + 5, 27, z - 7], [x - 5, 27, z - 7], 1.8, w);
  B.b(-x + 6, x - 6, 30, 45, -z + 12, z, t, 6);
  const d = B.b(-x + 7, x - 7, 42, h - 0.5, -z + 8, -z + 20, t, 6);
  d.rotation.x = -0.14;
};

F.pouf = (B, l, p, h, c1, c2) => {
  const r = l / 2;
  B.l(0, 0, [[0, 4], [r * 0.82, 4], [r * 0.96, 9], [r, h * 0.55], [r * 0.93, h - 4], [r * 0.6, h - 0.6], [0, h]], tissu(c1), 1, p / l);
  B.tor(0, h - 5, 0, r * 0.93, 0.8, tissu(ton(c1, -0.25)), 'xz', 1, p / l);
  B.pieds(r * 0.5, p * 0.25, 5, 2, bois(c2));
};

F.table = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ep = Math.min(4, h * 0.08);
  B.b(-x, x, h - ep, h, -z, z, bois(c1), 1.2);
  const i = Math.min(8, l * 0.08, p * 0.15);
  B.b(-x + i, x - i, h - ep - 5, h - ep, -z + i, z - i, bois(ton(c1, -0.18)), 0.5);
  B.pieds(x - i - 1, z - i - 1, h - ep - 1, Math.min(2.8, l * 0.03), metal(c2));
  if (h < 50) B.b(-x + i, x - i, h * 0.32, h * 0.32 + 2, -z + i, z - i, bois(c1), 0.5);
};

F.tableRonde = (B, l, p, h, c1, c2) => {
  const rx = l / 2, rz = p / 2;
  B.ce(0, h - 3.5, h, 0, rx, rz, bois(c1), 36);
  if (h < 60) {
    for (let i = 0; i < 3; i++) {
      const an = i * 2.094 + 0.5, s = Math.sin(an), c = Math.cos(an);
      B.t([s * rx * 0.72, 1, c * rz * 0.72], [s * rx * 0.45, h - 3, c * rz * 0.45], 1.8, metal(c2));
    }
    B.ce(0, h * 0.35, h * 0.35 + 1.5, 0, rx * 0.55, rz * 0.55, bois(ton(c1, -0.15)));
  } else {
    B.c(0, 2, h - 3, 0, 4, metal(c2), 3);
    B.ce(0, 0, 2.5, 0, rx * 0.5, rz * 0.5, metal(c2));
    B.c(0, h - 6, h - 3.5, 0, 10, metal(c2));
  }
};

/* chaise tournée : (cx,cz) centre, ry orientation (0 = face à +z) */
function chaiseA(B, cx, cz, ry, w, d, h, c1, c2, assise = 46) {
  const g = new THREE.Group(), S = outils(g), x = w / 2, z = d / 2, mb = bois(c1);
  S.pieds(x - 3, z - 3, assise - 3, 1.7, mb, 0.8);
  S.b(-x, x, assise - 4, assise, -z, z, mb, 1.5);
  S.b(-x + 2, x - 2, assise - 0.5, assise + 2.5, -z + 4, z - 1, tissu(c2), 1.4);
  for (const s of [-1, 1]) S.t([s * (x - 2.5), assise - 2, -z + 3], [s * (x - 2.5), h - 4, -z + 1.8], 1.6, mb);
  S.b(-x + 0.5, x - 0.5, h - 13, h, -z, -z + 3.4, mb, 1.4);
  S.b(-x + 4, x - 4, assise + (h - assise) * 0.36, assise + (h - assise) * 0.36 + 5, -z + 0.8, -z + 3, mb, 0.8);
  g.position.set(cx * U, 0, cz * U);
  g.rotation.y = ry;
  B.g.add(g);
}
F.chaise = (B, l, p, h, c1, c2) => chaiseA(B, 0, 0, 0, l, p, h, c1, c2);

F.chaiseCoque = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.pieds(x - 10, z - 10, 43, 1.6, bois(c2), 7);
  B.b(-x + 1, x - 1, 42, 47, -z + 4, z, m, 2.4);
  const d = B.b(-x + 3, x - 3, 46, h - 1, -z + 2, -z + 7, m, 2.4);
  d.rotation.x = -0.1;
  B.b(-x + 6, x - 6, 46.5, 49, -z + 11, z - 3, tissu(ton(c2, 0.2)), 1.2);
};

F.tabouret = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.ce(0, h - 7, h, 0, x * 0.9, z * 0.86, tissu(c1));
  B.ce(0, h - 10, h - 7, 0, x * 0.82, z * 0.78, bois(c2));
  B.pieds(x * 0.55, z * 0.55, h - 9, 1.5, metal(c1), Math.min(x, z) * 0.42 - 1.5);
  B.tor(0, h * 0.32, 0, x * 0.82, 1, metal(INOX), 'xz', 1, z / x);
};

F.repas = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, petit = o.petit;
  const th = petit ? h * 0.82 : 75, assise = petit ? 30 : 46, cw = petit ? 30 : 44, cp = petit ? 32 : 46;
  const mc = petit ? c2 : (c2 === NOIR ? ton(c1, -0.12) : c2);
  const coussin = petit ? c1 : BEIGE;
  if (o.n === 2) {
    const tl = Math.max(l - 2 * cp * 0.8, 30), rz = Math.min(z, tl / 2);
    if (o.rond) { B.ce(0, th - 3.5, th, 0, tl / 2, rz, bois(c1), 32); B.c(0, 2, th - 3, 0, 3.5, metal(c2)); B.ce(0, 0, 2, 0, tl * 0.3, rz * 0.6, metal(c2)); }
    else { B.b(-tl / 2, tl / 2, th - 3.5, th, -z, z, bois(c1), 1); B.pieds(tl / 2 - 5, z - 5, th - 3, 2, bois(c2)); }
    for (const s of [-1, 1]) chaiseA(B, s * (x - cp / 2), 0, -s * Math.PI / 2, Math.min(cw, p), cp, h, mc, coussin, assise);
    return;
  }
  if (o.rond) {
    const R = Math.min(x, z) * 0.62;
    B.ce(0, th - 3.5, th, 0, R, R, bois(c1), 36);
    B.c(0, 2, th - 3, 0, 4.5, metal(c2), 3.5);
    B.ce(0, 0, 2.5, 0, R * 0.55, R * 0.55, metal(c2));
    chaiseA(B, 0, -z + cp / 2, 0, cw, cp, h, mc, coussin, assise);
    chaiseA(B, 0, z - cp / 2, Math.PI, cw, cp, h, mc, coussin, assise);
    chaiseA(B, -x + cp / 2, 0, Math.PI / 2, cw, cp, h, mc, coussin, assise);
    chaiseA(B, x - cp / 2, 0, -Math.PI / 2, cw, cp, h, mc, coussin, assise);
    return;
  }
  const bouts = o.n >= 6, cote = bouts ? (o.n - 2) / 2 : o.n / 2;
  const tx = x - (bouts ? cp * 0.62 : 0), tz = z - cp * 0.62;
  B.b(-tx, tx, th - 4, th, -tz, tz, bois(c1), 1.2);
  B.b(-tx + 7, tx - 7, th - 10, th - 4, -tz + 7, tz - 7, bois(ton(c1, -0.18)), 0.5);
  B.pieds(tx - 8, tz - 8, th - 4, 2.8, metal(c2));
  for (let i = 0; i < cote; i++) {
    const cx = -tx + (2 * tx) * (i + 0.5) / cote;
    chaiseA(B, cx, -z + cp / 2, 0, cw, cp, h, mc, coussin, assise);
    chaiseA(B, cx, z - cp / 2, Math.PI, cw, cp, h, mc, coussin, assise);
  }
  if (bouts) for (const s of [-1, 1]) chaiseA(B, s * (x - cp / 2), 0, -s * Math.PI / 2, cw, cp, h, mc, coussin, assise);
};

F.meuble = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, pied = o.pieds || 0, corps = bois(c2 === CHENE ? CHENE : c1);
  if (pied) B.pieds(x - 5, z - 7, pied, Math.min(1.8, pied * 0.3 + 0.6), metal(c2 === CHENE ? NOIR : c2), 1);
  B.b(-x, x, pied, h - 2.5, -z, z - 4.2, corps, 0.6);
  B.b(-x, x, h - 2.5, h, -z, z, bois(c2 === CHENE ? CHENE : ton(c1, -0.06)), 0.8);
  B.facades(-x + 0.5, x - 0.5, pied + 0.5, h - 3, z - 4.2, bois(c1), metal(c2 === CHENE ? LAITON : c2), o.tiroirs ? { tiroirs: o.tiroirs } : { portes: o.portes || 2 });
};

F.armoire = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.b(-x + 2, x - 2, 0, 7, -z + 2, z - 8, laque(ton(c1, -0.35)));
  B.b(-x, x, 7, h - 2, -z, z - 4, m, 0.6);
  B.b(-x, x, h - 2.5, h, -z, z, bois(c2 === INOX ? ton(c1, -0.12) : c2), 0.5);
  B.facades(-x, x, 7, h - 2.6, z - 4, m, metal(c2), { portes: o.portes || 2 });
};

F.coulissant = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1), al = metal(INOX);
  B.b(-x, x, 0, h, -z, z - 8, m, 0.5);
  B.b(-x, x, h - 3, h, z - 8, z, al, 0.3);
  B.b(-x, x, 0, 2, z - 8, z, al, 0.3);
  const n = l > 230 ? 3 : 2, w = l / n;
  for (let i = 0; i < n; i++) {
    const a0 = -x + i * w, zz = i % 2 ? z - 4 : z - 7.5;
    B.b(a0, a0 + w + (i < n - 1 ? 3 : 0), 2, h - 3, zz, zz + 2.6, al, 0.4);
    B.b(a0 + 3, a0 + w - (i < n - 1 ? 0 : 3), 5, h - 6, zz + 2, zz + 3.4, i % 2 ? glace(c2) : m, 0.3);
  }
};

F.dressing = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1), w = bois(c2);
  B.b(-x, x, 0, h, -z, -z + 1.5, laque(ton(c1, -0.12)), 0);
  for (const a0 of [-x, -x + l * 0.62 - 1, x - 2]) B.b(a0, a0 + 2, 0, h, -z, z, m);
  B.b(-x, x, h - 2, h, -z, z, m);
  B.b(-x, x, h - 38, h - 36, -z, z, w);
  B.cx(-x + 2, -x + l * 0.62, h - 45, 0, 1.3, metal(INOX));
  const teintes = ['#3f5872', '#d9d4c8', '#9c4235', '#2a2b2e', '#8fa085', '#c49a4a', '#7c93a5'];
  const zone = l * 0.62 - 12, nb = Math.max(3, Math.floor(zone / 11));
  for (let i = 0; i < nb; i++) {
    const cx = -x + 8 + zone * (i + 0.5) / nb, bas = h - 130 - (i * 37 % 30);
    B.b(cx - 2.6, cx + 2.6, bas, h - 49, -z * 0.66, z * 0.66, tissu(teintes[i % 7]), 2.4);
  }
  B.facades(-x + 2, -x + l * 0.62 - 1, 6, 46, z - 3, w, metal(NOIR), { tiroirs: 2 });
  B.b(-x + 2, -x + l * 0.62 - 1, 0, 46, -z + 1.5, z - 3, m);
  for (let k = 0; k < 4; k++) {
    const y = 8 + k * (h - 46) / 4;
    B.b(-x + l * 0.62, x - 2, y, y + 2, -z, z - 2, w);
    for (let j = 0; j < 2; j++) B.b(-x + l * 0.65 + j * l * 0.16, -x + l * 0.78 + j * l * 0.16, y + 2, y + 10 + ((k + j) % 3) * 6, -z + 8, z - 10, tissu(teintes[(k * 2 + j) % 7]), 2.5);
  }
};

F.penderie = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  for (const s of [-1, 1]) {
    B.cz(s * (x - 1.5), 2, -z, z, 1.5, m, 8);
    B.t([s * (x - 1.5), 2, 0], [s * (x - 1.5), h - 1.5, 0], 1.5, m);
  }
  B.cx(-x, x, h - 1.5, 0, 1.5, m);
  B.cx(-x, x, 18, 0, 1.2, m);
  const t = [c2, BLEU, '#9c4235', '#f2f0ea', SAUGE, '#2a2b2e'];
  for (let i = 0; i < 6; i++) {
    const cx = -x + 14 + i * (l - 28) / 5;
    B.tube([[cx, h - 1, 0], [cx, h - 8, 0]], 0.4, m, 4);
    B.b(cx - 3, cx + 3, h - 90 - (i % 3) * 14, h - 9, -z * 0.8, z * 0.8, tissu(t[i]), 2.8);
  }
};

F.etagere = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = bois(c1), niv = o.niv || 4, col = o.col || (l > 130 ? 2 : 1), ep = 2.2;
  for (let i = 0; i <= col; i++) {
    const a0 = -x + (l - ep) * i / col;
    B.b(a0, a0 + ep, 0, h, -z, z, m, 0.4);
  }
  for (let k = 0; k <= niv; k++) {
    const y = (h - ep) * k / niv;
    B.b(-x + ep, x - ep, y, y + ep, -z, z - 0.3, m, 0.3);
  }
  if (o.fond) B.b(-x + 1, x - 1, 1, h - 1, -z, -z + 0.8, bois(ton(c1, -0.14)), 0);
  const teintes = ['#8c2f36', '#2f5c85', '#e0d6bf', '#3f6b4c', '#c49a4a', '#3a3a3e', '#bd6d4c'];
  const cw = (l - ep) / col, ch = (h - ep) / niv;
  for (let i = 0; i < col; i++) for (let k = 0; k < niv; k++) {
    const a0 = -x + i * cw + ep, w = cw - ep, y = k * ch + ep, q = i * 3 + k * 5;
    if (o.boites) { if (q % 3 !== 1) B.b(a0 + 1.5, a0 + w - 1.5, y, y + ch - ep - 4, -z + 3, z - 2, tissu(q % 2 ? c2 : ton(c2, 0.45)), 1.5); }
    else if (o.livres && B.g.children.length < 34) {
      /* un bloc de livres par case */
      let pos = a0 + 1 + (q % 3) * 3;
      const nb = col * niv > 8 ? 1 : 3;
      for (let j = 0; j < nb; j++) {
        const lg = Math.min(w * (nb === 1 ? 0.72 : 0.24), a0 + w - 1 - pos);
        if (lg < 3) break;
        livres(B, pos, lg, y, Math.min(ch - ep - 2, 30), -z + 3, z - 4, teintes, q + j);
        pos += lg + 2;
      }
    }
  }
};
/* rangée de livres : un seul maillage à couleurs par sommet */
function livres(B, x0, lg, y, hmax, z0, z1, teintes, graine) {
  const pos = [], col = [], c = new THREE.Color();
  let a0 = x0, i = graine;
  while (a0 < x0 + lg - 1.5) {
    const w = 2.2 + (i * 7 % 5) * 0.5, hh = hmax * (0.68 + (i * 13 % 7) * 0.045);
    const fin = Math.min(a0 + w, x0 + lg);
    const g = new THREE.BoxGeometry((fin - a0 - 0.15) * U, hh * U, (z1 - z0) * U * (0.8 + (i % 3) * 0.1)).toNonIndexed();
    g.translate((a0 + fin) / 2 * U, (y + hh / 2) * U, (z0 + z1) / 2 * U);
    c.set(teintes[i % teintes.length]);
    const pa = g.attributes.position.array;
    for (let k = 0; k < pa.length; k += 3) { pos.push(pa[k], pa[k + 1], pa[k + 2]); col.push(c.r, c.g, c.b); }
    g.dispose();
    a0 = fin; i++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  let m = cache.get('livres');
  if (!m) cache.set('livres', m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  const o = new THREE.Mesh(geo, m);
  o.castShadow = o.receiveShadow = true;
  B.g.add(o);
}

F.tablette = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 6, 9, -z, z, bois(c1), 0.6);
  for (const s of [-1, 1]) B.b(s * (x - 10) - 1, s * (x - 10) + 1, 0, 6, -z, z * 0.4, metal(c2), 0.3);
  livres(B, -x + 6, l * 0.34, 9, h - 9, -z + 2, z - 3, ['#8c2f36', '#2f5c85', '#e0d6bf', '#3f6b4c'], 2);
  B.c(x - 14, 9, 19, 0, 4.5, cer(TERRE), 6);
  B.feuillage(x - 14, 23, 0, 8, 7, 8, vert(VERT));
};

F.vitrine = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  B.pieds(x - 3, z - 3, 14, 1.4, m);
  B.b(-x, x, 14, 40, -z, z - 2, laque(c1));
  B.facades(-x, x, 14, 40, z - 2, laque(c1), metal(c2), { portes: 2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * (x - 1) - 1, sx * (x - 1) + 1, 40, h - 2, sz * (z - 1) - 1, sz * (z - 1) + 1, m, 0.4);
  B.b(-x, x, h - 2.5, h, -z, z, laque(c1));
  for (let k = 0; k < 3; k++) {
    const y = 40 + k * (h - 42) / 3;
    B.b(-x + 2, x - 2, y, y + 1, -z + 2, z - 2, verre(), 0);
    B.l(-x * 0.45, 0, [[0, y + 1], [5, y + 1], [7, y + 9], [4, y + 16], [5, y + 19]], cer(k % 2 ? CERAM : TERRE));
    B.c(x * 0.4, y + 1, y + 10, 0, 6, cer(k % 2 ? BLEU : CERAM), 8);
  }
  B.b(-x + 2, x - 2, 40, h - 2.5, z - 1.4, z - 0.8, verre(), 0);
};

F.vaisselier = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.pieds(x - 5, z - 6, 9, 2, bois(c2));
  B.b(-x, x, 9, 86, -z, z - 4, m);
  B.facades(-x, x, 9, 86, z - 4, m, metal(LAITON), { portes: 3 });
  B.b(-x, x, 86, 89, -z, z, bois(c2));
  for (const a0 of [-x, -1, x - 2]) B.b(a0, a0 + 2, 89, h - 3, -z, -z + p * 0.65, m, 0.3);
  B.b(-x, x, 89, h - 3, -z, -z + 1, bois(ton(c2, -0.1)), 0);
  for (const y of [125, 160]) B.b(-x, x, Math.min(y, h - 20), Math.min(y, h - 20) + 2, -z, -z + p * 0.62, m, 0.3);
  B.b(-x, x, h - 4, h, -z, -z + p * 0.72, m, 1);
  for (let i = 0; i < 6; i++) {
    const cx = -x + l * (i + 0.5) / 6;
    const o = B.cz(cx, 101, -z + 2, -z + 3, 10, cer(i % 2 ? CERAM : BLEU));
    o.rotation.x = Math.PI / 2 - 0.12;
    B.c(cx, 127, 137, -z + 12, 4, cer(i % 3 ? CERAM : TERRE), 5);
  }
};

F.ilot = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1), deb = Math.min(28, p * 0.3);
  B.b(-x + 5, x - 5, 0, 9, -z + 5, z - deb - 5, laque(NOIR), 0.3);
  B.b(-x + 3, x - 3, 9, h - 4, -z + 4, z - deb, m);
  B.b(-x, x, h - 4, h, -z, z, cer(c2), 0.8);
  /* rangements côté arrière, côté repas lisse avec débord */
  const n = Math.max(1, Math.round(l / 60)), w = (l - 6) / n;
  for (let i = 0; i < n; i++) {
    const a0 = -x + 3 + i * w;
    B.b(a0 + 0.4, a0 + w - 0.4, 9.4, h - 4.4, -z + 2.4, -z + 4, m, 0.4);
    B.b(a0 + w / 2 - 9, a0 + w / 2 + 9, h - 11, h - 9.6, -z + 0.8, -z + 2.4, metal(INOX), 0.5);
  }
  for (let i = 0; i < 9; i++) {
    const cx = -x + 8 + i * (l - 16) / 8;
    B.b(cx - 2, cx + 2, 9, h - 4, z - deb, z - deb + 1.6, bois(CHENE), 0.7);
  }
};

function caisson(B, l, p, h, c1, c2, o, sansPlan) {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.b(-x, x, 0, 10, -z, z - 8, laque('#3a3a3c'), 0.3);
  if (sansPlan) {
    /* caisson ouvert sous l'évier */
    B.b(-x, x, 10, h - 20, -z, z - 4.2, m, 0.3);
    for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 1.8 : 0), s * x + (s < 0 ? 1.8 : 0), h - 20, h - 4, -z, z - 4.2, m, 0.3);
    B.b(-x + 1.8, x - 1.8, h - 20, h - 4, -z, -z + 1.5, m, 0);
  } else B.b(-x, x, 10, h - 4, -z, z - 4.2, m, 0.3);
  if (!sansPlan) B.b(-x, x, h - 4, h, -z, z, cer(c2), 0.6);
  B.facades(-x, x, 10, h - 4.5, z - 4.2, m, metal(INOX), o.tiroirs ? { tiroirs: o.tiroirs } : { portes: o.portes || (l > 80 ? 2 : 1) });
}
F.bas = (B, l, p, h, c1, c2, o) => caisson(B, l, p, h, c1, c2, o);

F.angle = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1), prof = Math.min(60, l * 0.7, p * 0.7);
  const forme = (i, j) => [[-x, -z], [x, -z], [x, -z + prof - j], [-x + prof - j, -z + prof - j], [-x + prof - j, z - i], [-x, z - i]];
  B.ext(forme(0, 7), 0, 10, laque('#3a3a3c'));
  B.ext(forme(0, 3), 10, h - 4, m);
  B.ext(forme(0, 0), h - 4, h, cer(c2));
  B.b(-x + prof, x - 0.5, 10.5, h - 4.5, -z + prof - 3, -z + prof - 1.2, m, 0.4);
  B.b(-x + prof - 3, -x + prof - 1.2, 10.5, h - 4.5, -z + prof, z - 0.5, m, 0.4);
  B.b(-x + prof + 3, -x + prof + 4.4, h - 30, h - 10, -z + prof - 1.2, -z + prof + 1, metal(INOX), 0.5);
  B.b(-x + prof - 1.2, -x + prof + 1, h - 30, h - 10, -z + prof + 3, -z + prof + 4.4, metal(INOX), 0.5);
};

F.haut = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.b(-x, x, 0, h, -z, z - 4.2, m, 0.3);
  B.facades(-x, x, 0, h, z - 4.2, m, metal(c2), { portes: o.portes || 1 });
  /* poignées en bas des portes */
  B.b(-x + 2, x - 2, -0.0, 0.8, -z + 2, z - 6, lum('#fff2d8'), 0);
};

F.colonne = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = laque(c1), poi = metal(c2), zf = z - 4.2;
  B.b(-x, x, 0, 10, -z, z - 8, laque('#3a3a3c'), 0.3);
  B.b(-x, x, 10, h, -z, zf, m, 0.3);
  if (o.four) {
    B.facades(-x, x, 10, 70, zf, m, poi, { tiroirs: 2 });
    for (const [y0, y1] of [[71, 131], [132, 172]]) {
      B.b(-x + 0.8, x - 0.8, y0, y1, zf, zf + 2, metal(INOX), 0.4);
      B.b(-x + 4, x - 4, y0 + 4, y1 - 13, zf + 1.8, zf + 2.4, brillant('#17181b'), 0);
      B.cx(-x + 8, x - 8, y1 - 8, zf + 3.2, 1, metal(INOX));
      B.b(-6, 6, y1 - 4.5, y1 - 2, zf + 2, zf + 2.3, lum('#7fd4ff'), 0);
    }
    B.facades(-x, x, 173, h, zf, m, poi, { portes: 1 });
  } else {
    const coupe = o.frigo ? h * 0.62 : h * 0.55;
    B.facades(-x, x, 10, coupe, zf, m, poi, { portes: l > 80 ? 2 : 1 });
    B.facades(-x, x, coupe, h, zf, m, poi, { portes: l > 80 ? 2 : 1 });
  }
};

F.frigo = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = metal(c1), zf = z - 6;
  B.b(-x, x, 1.5, h, -z, zf, metal(ton(c1, -0.15)), 1.5);
  B.pieds(x - 5, z - 12, 2, 2, laque(c2));
  if (o.double) {
    for (const s of [-1, 1]) {
      B.b(s < 0 ? -x : 0.3, s < 0 ? -0.3 : x, 3, h, zf + 0.5, zf + 4, m, 1.5);
      B.b(s * 4 - 1, s * 4 + 1, 55, h - 35, zf + 4, z, metal(INOX), 0.9);
    }
    B.b(-x * 0.75, -x * 0.25, 100, 138, zf + 3.6, zf + 4.4, brillant(c2), 0.5);
    B.b(-x * 0.66, -x * 0.34, 128, 134, zf + 4.2, zf + 4.6, lum('#7fd4ff'), 0);
  } else {
    const c = h * 0.36;
    B.b(-x, x, 3, c - 0.4, zf + 0.5, zf + 4, m, 1.5);
    B.b(-x, x, c + 0.4, h, zf + 0.5, zf + 4, m, 1.5);
    B.b(x - 7, x - 5, c - 32, c - 6, zf + 4, z, metal(INOX), 0.9);
    B.b(x - 7, x - 5, c + 8, c + 48, zf + 4, z, metal(INOX), 0.9);
  }
};

F.cave = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.b(-x, x, 0, h, -z, z - 8, m, 1);
  for (const s of [-1, 1]) B.b(s * (x - 3) - 3, s * (x - 3) + 3, 0, h, z - 8, z - 3, m, 0.5);
  B.b(-x + 6, x - 6, 0, 9, z - 8, z - 3, m);
  B.b(-x + 6, x - 6, h - 7, h, z - 8, z - 3, m);
  for (let k = 0; k < 4; k++) {
    const y = 16 + k * (h - 28) / 4;
    B.b(-x + 6, x - 6, y - 5, y - 3.5, z - 8, z - 6.5, bois(CHENE), 0);
    for (let i = 0; i < 4; i++) B.cz(-x + 12 + i * (l - 24) / 3, y + 1, z - 8, z - 6, 4.2, brillant(i % 2 ? '#3c1420' : '#203b26'), 12);
  }
  B.b(-x + 6, x - 6, 9, h - 7, z - 5, z - 4, verre(), 0);
  B.b(x - 5, x - 3.5, h * 0.35, h * 0.75, z - 3, z, metal(c2), 0.6);
};

function robinet(B, x, y, z, haut, portee, m) {
  B.c(x, y, y + 4, z, 2.4, m, 1.8, 12);
  B.tube([[x, y + 3, z], [x, y + haut - 5, z], [x, y + haut - 1.1, z + 3], [x, y + haut - 1.1, z + portee - 3], [x, y + haut - 6, z + portee]], 1.1, m, 18);
  B.t([x + 1, y + 6, z], [x + 7, y + 9, z], 0.8, m);
}
F.evier = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, hp = h - 22;
  caisson(B, l, p, hp, c1, '#4a4642', { portes: l > 70 ? 2 : 1 }, true);
  const nb = o.bacs, w = Math.min((l - 16) / nb, 46), x0 = -w * nb / 2;
  const trous = [], plan = cer('#4a4642');
  for (let i = 0; i < nb; i++) {
    const a0 = x0 + i * w + 2, a1 = x0 + (i + 1) * w - 2, b0 = -z + 14, b1 = z - 7;
    trous.push([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]);
    const ino = metal(c2);
    B.b(a0, a1, hp - 18, hp - 16.5, b0, b1, ino, 0);
    B.b(a0, a0 + 1.2, hp - 17, hp + 0.6, b0, b1, ino, 0);
    B.b(a1 - 1.2, a1, hp - 17, hp + 0.6, b0, b1, ino, 0);
    B.b(a0, a1, hp - 17, hp + 0.6, b0, b0 + 1.2, ino, 0);
    B.b(a0, a1, hp - 17, hp + 0.6, b1 - 1.2, b1, ino, 0);
    B.c((a0 + a1) / 2, hp - 16.6, hp - 16, (b0 + b1) / 2, 3, metal('#55585c'));
  }
  /* plan percé : le caisson s'arrête sous les bacs */
  B.ext([[-x, -z], [x, -z], [x, z], [-x, z]], hp - 4, hp, plan, trous);
  robinet(B, 0, hp, -z + 7, 22, 20, metal(c2));
};

function foyers(B, l, p, y) {
  const x = l / 2, z = p / 2;
  for (const [sx, sz, r] of [[-1, -1, 0.17], [1, -1, 0.13], [-1, 1, 0.13], [1, 1, 0.17]])
    B.tor(sx * x * 0.46, y, sz * z * 0.45, Math.min(l, p) * r, 0.25, laque('#8d9096'));
}
F.plaque = (B, l, p, h, c1, c2) => {
  caisson(B, l, p, h - 1, c1, '#4a4642', { tiroirs: 3 });
  const x = l / 2 - 2, z = p / 2 - 4;
  B.b(-x, x, h - 1, h - 0.25, -z, z, brillant(c2), 0.3);
  foyers(B, x * 2, z * 2, h - 0.25);
};

F.cuisiniere = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1), zf = z - 4;
  B.pieds(x - 4, z - 8, 6, 1.8, laque(NOIR));
  B.b(-x, x, 6, h - 2, -z, zf, m, 1);
  B.b(-x, x, h - 2, h - 0.25, -z, zf, brillant(c2), 0.4);
  foyers(B, l - 4, p - 10, h - 0.25);
  B.b(-x + 1, x - 1, 24, h - 18, zf, zf + 1.5, m);
  B.b(-x + 7, x - 7, 32, h - 32, zf + 1, zf + 1.9, brillant(c2), 0);
  B.cx(-x + 6, x - 6, h - 23, zf + 3, 1, metal(INOX));
  for (let i = 0; i < 5; i++) B.cz(-x + l * (i + 0.5) / 5, h - 9, zf, z, 2.2, laque(NOIR), 12);
};

F.hotte = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = metal(c1), e = 6;
  B.b(-x, x, 0, e, -z, z, m, 0.6);
  const zc = o.ilot ? 0 : -z + 14, hx = Math.min(14, x * 0.5);
  const g = new THREE.CylinderGeometry(Math.SQRT1_2, 1 * Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const haut = pa.getY(i) > 0, sx = Math.sign(pa.getX(i)) || 0, sz = Math.sign(pa.getZ(i)) || 0;
    pa.setXYZ(i, sx * (haut ? hx : x - 1) * U, (haut ? 24 : e) * U, (haut ? zc + sz * 13 : sz > 0 ? z - 1 : -z) * U);
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  B.g.add(mesh);
  B.b(-hx, hx, 23, h, zc - 13, zc + 13, m, 0.5);
  B.b(-x * 0.7, -x * 0.4, -0.0, 0.5, z - 14, z - 8, lum('#fff2d8'), 0);
  B.b(x * 0.4, x * 0.7, -0.0, 0.5, z - 14, z - 8, lum('#fff2d8'), 0);
  B.b(-9, 9, 1.5, 4.5, z - 0.3, z, brillant(c2), 0);
};

F.electro = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, zf = z - 5;
  const bloc = (y0, hh, type) => {
    const m = type === 'vaisselle' ? metal(c1) : laque(c1), y1 = y0 + hh;
    B.b(-x, x, y0 + 1, y1, -z, zf, m, 1.5);
    B.b(-x + 0.5, x - 0.5, y1 - 14, y1 - 1, zf, zf + 1.6, type === 'vaisselle' ? brillant(c2) : m, 0.5);
    B.b(-5, 12, y1 - 10, y1 - 5, zf + 1.5, zf + 1.9, lum(type === 'seche' ? '#ffc36b' : '#7fd4ff'), 0);
    if (type === 'vaisselle') {
      B.b(-x + 0.5, x - 0.5, y0 + 9, y1 - 15, zf, zf + 2, m, 0.6);
      B.cx(-x + 8, x - 8, y1 - 19, zf + 3.5, 1.2, metal(INOX));
      return;
    }
    B.cz(x - 9, y1 - 7.5, zf + 1, zf + 4, 3.6, metal(INOX));
    B.b(-x + 4, -x + 18, y1 - 11, y1 - 4, zf + 1.4, zf + 2, laque(ton(c1, -0.12)), 0.5);
    const cy = y0 + (hh - 14) / 2 + 1, r = Math.min(x * 0.66, (hh - 14) * 0.38);
    B.tor(0, cy, zf + 2, r, 2.6, metal(type === 'seche' ? c2 : INOX), 'xy');
    B.cz(0, cy, zf - 0.4, zf + 0.6, r, brillant('#24313d'), 28);
    B.s(0, cy, zf + 0.6, r * 0.86, r * 0.86, 3.2, verre());
    B.b(r - 1, r + 2.5, cy - 4, cy + 4, zf + 2, zf + 5, metal(INOX), 1);
  };
  B.pieds(x - 5, z - 10, 2, 2, laque(NOIR));
  if (o.type === 'colonne') { bloc(0, h / 2 - 0.5, 'linge'); bloc(h / 2 - 0.5, h / 2 + 0.5, 'seche'); }
  else bloc(0, h, o.type);
};

F.microondes = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, zf = z - 2;
  B.pieds(x - 4, z - 6, 2, 1.5, laque(NOIR));
  B.b(-x, x, 1.5, h, -z, zf, metal(c1), 1.5);
  B.b(-x + 2, x * 0.45, 4, h - 3, zf, zf + 0.8, brillant(c2), 0.3);
  B.b(x * 0.45 - 3.5, x * 0.45 - 2, 5, h - 5, zf + 0.8, z, metal(INOX), 0.6);
  B.b(x * 0.55, x - 2, h - 9, h - 4, zf, zf + 0.5, lum('#7fd4ff'), 0);
  B.cz(x * 0.76, 10, zf, z, 3, metal(INOX));
};

F.cafetiere = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h - 2, -z, -z + p * 0.45, laque(c1), 3);
  B.b(-x, x, h - 14, h, -z, z - 4, laque(c1), 3);
  B.b(-x + 2, x - 2, 0, 3, -z, z, metal(c2), 0.8);
  B.c(0, h - 19, h - 14, z - 12, 3, metal(c2));
  B.c(0, 3, 11, z - 11, 3.4, cer(CERAM), 4.2);
  B.c(0, h - 1, h + 0, 0, x * 0.5, metal(c2));
};

F.poubelle = (B, l, p, h, c1, c2) => {
  const rx = l / 2, rz = p / 2 - 2;
  B.ce(0, 0, 3, -2, rx, rz, laque(c2));
  B.ce(0, 3, h - 5, -2, rx * 0.96, rz * 0.96, metal(c1));
  B.l(0, -2, [[rx, h - 5], [rx * 0.9, h - 2], [rx * 0.4, h], [0, h]], metal(c1), 1, rz / rx);
  B.b(-6, 6, 0, 2.5, p / 2 - 7, p / 2, laque(c2), 0.8);
};

F.baignoire = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = cer(c1);
  const creux = (mx, mz, r, n = 6) => {
    const pts = [];
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
      for (let i = 0; i <= n; i++) {
        const an = (a0 + i / n) * Math.PI / 2;
        pts.push([sx * (mx - r) + Math.cos(an) * r, sz * (mz - r) + Math.sin(an) * r]);
      }
    return pts;
  };
  const contour = [[-x, -z], [x, -z], [x, z], [-x, z]];
  const hb = h - 9;
  B.ext(contour, 0, 8, m);
  B.ext(contour, 8, hb - 4, m, [creux(x - 9, z - 9, 20)]);
  B.ext(contour, hb - 4, hb, m, [creux(x - 7, z - 7, 20)]);
  B.ext(creux(x - 9, z - 9, 20), 8, 9, cer(ton(c1, -0.06)));
  B.ext(creux(x - 10, z - 10, 18), 9, hb - 13, eau('#a9d6e5'));
  B.c(-x + 4.5, hb, h, 0, 1.4, metal(c2));
  B.cx(-x + 4, -x + 18, h - 1.3, 0, 1.3, metal(c2));
  for (const s of [-1, 1]) B.c(-x + 4.5, hb, hb + 4, s * 9, 2, metal(c2));
  B.c(-x * 0.6, 9, 9.6, 0, 2.6, metal(c2));
};

F.baignoireIlot = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, hb = Math.min(60, h * 0.7), sz = (p - 10) / l;
  const za = 5;
  B.l(0, za, [[0, 0], [x * 0.66, 0], [x * 0.82, 8], [x * 0.96, hb - 8], [x, hb - 1], [x - 1.5, hb], [x - 4, hb - 1], [x * 0.84, 18], [x * 0.6, 11], [0, 10]], cer(c1), 1, sz, 36);
  B.ce(0, 11, hb - 14, za, x * 0.83, x * 0.83 * sz, eau('#a9d6e5'));
  const m = metal(c2);
  B.c(0, 0, 2, -z + 4, 4, m);
  B.tube([[0, 1, -z + 4], [0, h - 8, -z + 4], [0, h - 1.4, -z + 8], [0, h - 2, -z + 17], [0, h - 8, -z + 20]], 1.4, m);
  B.cx(-6, 6, h - 14, -z + 4, 1.1, m);
};

F.baignoireAngle = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = cer(c1);
  const cont = d => {
    const pts = [[-x + d, -z + d], [x - d, -z + d], [x - d, -z + p * 0.45]];
    for (let i = 1; i < 10; i++) {
      const t = i / 10, u = 1 - t;
      pts.push([u * u * (x - d) + 2 * u * t * (x * 0.85 - d) + t * t * (-x + l * 0.45), u * u * (-z + p * 0.45) + 2 * u * t * (z * 0.85 - d) + t * t * (z - d)]);
    }
    pts.push([-x + d, z - d]);
    return pts;
  };
  B.ext(cont(0), 0, 10, m);
  B.ext(cont(0), 10, h - 8, m, [cont(11)]);
  B.ext(cont(11), 10, h - 23, eau('#a9d6e5'));
  B.c(-x + 7, h - 8, h, -z + 7, 2, metal(c2));
  B.t([-x + 7, h - 1.5, -z + 7], [-x + 18, h - 1.5, -z + 18], 1.5, metal(c2));
};

F.douche = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, rec = o.italienne ? 1.5 : 6, m = metal(c2);
  B.b(-x, x, 0, rec, -z, z, cer(c1), o.italienne ? 0 : 1.5);
  if (o.italienne) B.b(-x + 8, x - 8, rec, rec + 0.3, -z + 6, -z + 12, metal(INOX), 0);
  else { B.b(-x + 5, x - 5, rec, rec + 0.4, -z + 5, z - 5, cer(ton(c1, -0.05)), 0); B.c(x * 0.5, rec, rec + 1, -z * 0.5, 5, metal(INOX)); }
  /* parois : face avant (partie fixe) et côté droit */
  const hp = h - 10, fin = o.italienne ? x * 0.2 : x - 1;
  B.b(o.italienne ? -x : -x + 1, fin, rec, hp, z - 2.4, z - 1.6, verre(), 0);
  B.b(-x, fin, hp, hp + 1.6, z - 3, z - 1, m, 0.3);
  B.b(-x, -x + 1.6, rec, hp, z - 3, z - 1, m, 0.3);
  B.b(fin - 1.2, fin, rec, hp, z - 3, z - 1, m, 0.3);
  if (!o.italienne) {
    B.b(x - 2.4, x - 1.6, rec, hp, -z, z - 2, verre(), 0);
    B.b(x - 3, x - 1, hp, hp + 1.6, -z, z - 1, m, 0.3);
    B.b(x - 3, x - 1, rec, rec + 1.6, -z, z - 1, m, 0.3);
    B.b(-x + 1, x - 1, rec, rec + 1.6, z - 3, z - 1, m, 0.3);
    B.b(-2, -0.6, 85, 115, z - 1.6, z, m, 0.6);
  }
  const bx = -x + Math.min(35, l * 0.3);
  B.c(bx, 95, h - 4, -z + 3, 1.3, m);
  B.tube([[bx, h - 6, -z + 3], [bx, h - 1, -z + 9], [bx, h - 1, -z + 26]], 1.2, m, 12);
  B.c(bx, h - 4, h - 1, -z + 28, 11, m);
  B.b(bx - 10, bx + 10, 105, 110, -z + 1.5, -z + 7, m, 2);
  B.tube([[bx + 9, 107, -z + 6], [bx + 22, 80, -z + 8], [bx + 16, 140, -z + 7]], 0.6, m, 16);
  B.c(bx + 16, 138, 150, -z + 7, 1.6, m, 3.4);
};

F.vasque = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, ht = Math.min(84, h - 20), m = bois(c1);
  B.pieds(x - 4, z - 7, 28, 1.6, metal(NOIR));
  B.b(-x, x, 28, ht - 3, -z, z - 4, m);
  B.facades(-x, x, 28, ht - 3, z - 4, m, metal(NOIR), { tiroirs: 2 });
  B.b(-x, x, ht - 3, ht, -z, z - 1, cer('#e9e7e1'), 0.6);
  const n = o.n, w = l / n;
  for (let i = 0; i < n; i++) {
    const cx = -x + w * (i + 0.5), rx = Math.min(w * 0.4, 26), rz = p * 0.34;
    B.l(cx, 3, [[0, ht], [rx * 0.6, ht], [rx * 0.92, ht + 5], [rx, ht + 12], [rx - 1.4, ht + 12.4], [rx * 0.8, ht + 4], [0, ht + 3]], cer(CERAM), 1, rz / rx);
    B.c(cx, ht + 3, ht + 3.6, 3, 2, metal(c2));
    robinet(B, cx, ht, -z + 4, h - ht, 14, metal(c2));
  }
};

F.lavabo = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ht = h - 18, m = cer(c1), sz = p / l;
  B.l(0, -z + p * 0.3, [[11, 0], [10, 3], [7, 20], [7, ht - 25], [10, ht - 14]], m, 1, 0.85);
  B.l(0, 0, [[0, ht - 17], [x * 0.5, ht - 16], [x * 0.92, ht - 8], [x, ht], [x - 3, ht], [x * 0.75, ht - 9], [0, ht - 11]], m, 1, sz, 32);
  B.b(-x * 0.7, x * 0.7, ht - 6, ht, -z, -z + 9, m, 2);
  robinet(B, 0, ht, -z + 5, 18, 14, metal(c2));
  B.c(0, ht - 11, ht - 10.4, 2, 2.2, metal(c2));
};

F.secheServ = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  for (const s of [-1, 1]) {
    B.c(s * (x - 2), 0, h, -z + 4, 2, m);
    for (const y of [10, h - 10]) B.cz(s * (x - 2), y, -z, -z + 4, 1.4, m, 8);
  }
  const n = Math.floor(h / 8);
  for (let i = 0; i < n; i++) if (i % 5 !== 4) B.cx(-x + 3, x - 3, 5 + i * (h - 10) / (n - 1), -z + 5.2, 1.2, m, 8);
  B.b(-x + 8, x * 0.45, h * 0.36, h * 0.72, -z + 5.5, z, tissu(c2), 1.5);
};

F.miroir = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2;
  if (o.lumineux) {
    B.b(-x, x, 0, h, -z, z - 1.5, lum('#fff6e2'), 1);
    B.b(-x + 2.5, x - 2.5, 2.5, h - 2.5, z - 1.5, z, glace(c1), 0.5);
  } else {
    B.b(-x, x, 0, h, -z, z - 1, metal(c2), 1);
    B.b(-x + 3, x - 3, 3, h - 3, z - 1, z, glace(c1), 0);
  }
};

F.miroirRond = (B, l, p, h, c1, c2) => {
  const x = l / 2, y = h / 2, z = p / 2;
  const o = B.cz(0, y, -z, z - 1, 1, metal(c2), 48);
  o.scale.set(x, 1, y);
  const v = B.cz(0, y, z - 1, z, 1, glace(c1), 48);
  v.scale.set(x - 2.5, 1, y - 2.5);
};

F.pharmacie = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, n = l > 45 ? 2 : 1, w = l / n;
  B.b(-x, x, 0, h, -z, z - 2, laque(c1));
  for (let i = 0; i < n; i++) B.b(-x + i * w + 0.3, -x + (i + 1) * w - 0.3, 0.3, h - 0.3, z - 2, z - 0.5, glace(c2), 0.3);
  for (let i = 0; i < n; i++) B.b(-x + (i + 0.5) * w - 5, -x + (i + 0.5) * w + 5, 2, 3, z - 0.5, z, metal(INOX), 0);
};

F.panier = (B, l, p, h, c1, c2) => {
  const r = l / 2, sz = p / l;
  B.l(0, 0, [[0, 0], [r * 0.82, 0], [r * 0.96, h - 6], [r, h - 5]], tissu(c1), 1, sz);
  for (let i = 1; i < 5; i++) B.tor(0, h * i / 6, 0, r * (0.82 + 0.14 * i / 6), 0.7, tissu(ton(c1, -0.2)), 'xz', 1, sz);
  B.ce(0, h - 6, h - 2.5, 0, r, p / 2, bois(c2));
  B.c(0, h - 2.5, h, 0, 3, bois(c2), 2.4);
};

F.wc = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = cer(c1);
  const rx = Math.min(18.5, x);
  if (o.suspendu) {
    B.b(-x, x, 0, h - 2, -z, -z + 12, laque(BLANC), 0.6);
    B.b(-x, x, h - 2, h, -z, -z + 12.5, bois(CHENE), 0.5);
    B.b(-12, 12, h - 25, h - 9, -z + 12, -z + 13, metal(c2), 0.6);
    B.b(-0.3, 0.3, h - 23, h - 11, -z + 12.9, -z + 13.1, metal('#777b80'), 0);
    const rz = (p - 12) / 2, cz = -z + 12 + rz;
    B.l(0, cz, [[0, 16], [rx * 0.5, 17], [rx * 0.82, 24], [rx, 38], [rx, 42], [0, 42]], m, 1, rz / rx, 32);
    B.ce(0, 42, 44.5, cz, rx, rz, m);
    B.ce(0, 44.5, 46, cz, rx - 0.5, rz - 0.5, laque(BLANC));
    B.b(-rx * 0.75, rx * 0.75, 30, 44, -z + 11, cz - rz * 0.3, m, 3);
    return;
  }
  const res = 18, rz = (p - res + 6) / 2, cz = z - rz;
  B.b(-x, x, 36, h - 3, -z, -z + res, m, 3);
  B.b(-x, x, h - 3, h - 0.8, -z, -z + res + 0.5, m, 1);
  B.c(0, h - 0.8, h, -z + res / 2, 3, metal(c2));
  B.b(-x * 0.7, x * 0.7, 0, 36, -z + 3, cz, m, 5);
  B.l(0, cz, [[0, 0], [rx * 0.62, 0], [rx * 0.56, 14], [rx * 0.9, 30], [rx, 38], [rx, 40], [0, 40]], m, 1, rz / rx, 32);
  B.ce(0, 40, 42.5, cz, rx, rz, m);
  B.ce(0, 42.5, 44, cz, rx - 0.6, rz - 0.6, laque(BLANC));
};

F.lavemains = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ht = h - 14;
  B.b(-x, x, ht - 12, ht - 2, -z, z, cer(c1), 4);
  B.b(-x + 3, x - 3, ht - 2.5, ht - 1.9, -z + 7, z - 3, cer(ton(c1, -0.1)), 0);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 3 : 0), s * x + (s < 0 ? 3 : 0), ht - 3, ht, -z, z, cer(c1), 1);
  B.b(-x, x, ht - 3, ht, z - 3, z, cer(c1), 1);
  B.b(-x, x, ht - 3, ht, -z, -z + 7, cer(c1), 1);
  robinet(B, 0, ht, -z + 3.5, 14, 9, metal(c2));
  B.tube([[0, ht - 12, -2], [0, ht - 30, -2], [0, ht - 34, -z + 4]], 1.6, metal(c2), 10);
  B.c(0, 0, ht - 33, -z + 4, 1.6, metal(c2));
};

F.bidet = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ht = h - 10, m = cer(c1), sz = p / l;
  B.l(0, 0, [[0, 0], [x * 0.6, 0], [x * 0.55, 14], [x * 0.85, 28], [x, ht - 2], [x - 1.5, ht], [x - 4.5, ht - 1], [x * 0.6, ht - 10], [0, ht - 11]], m, 1, sz, 32);
  B.b(-x * 0.7, x * 0.7, ht - 8, ht, -z + 2, -z + 13, m, 3);
  robinet(B, 0, ht, -z + 7, 10, 10, metal(c2));
};

F.urinoir = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = cer(c1);
  B.b(-x, x, 0, h - 4, -z, -z + 10, m, 4);
  B.l(0, 0, [[0, 0], [x * 0.55, 3], [x * 0.95, 20], [x, 30], [x - 3, 30], [x * 0.6, 14], [0, 10]], m, 1, z / x, 28);
  B.c(0, h - 4, h, -z + 5, 1.6, metal(c2));
  B.c(0, h - 2, h - 0.4, -z + 5, 3, metal(c2));
};

F.pontWc = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 2 : 0), s * x + (s < 0 ? 2 : 0), 0, h, -z, z, m, 0.4);
  B.b(-x + 2, x - 2, 115, h, -z, z - 2, m, 0.4);
  B.facades(-x + 2, x - 2, 135, h - 1, z - 2, m, metal(NOIR), { portes: 2 });
  B.b(-x + 2, x - 2, 112, 115, -z, z, bois(c2), 0.4);
  B.c(-12, 115, 127, 0, 5.5, cer(TERRE), 5);
  B.feuillage(-12, 130, 0, 7, 5, 7, vert(VERT));
  B.c(8, 115, 126, 0, 5, cer(CERAM));
};

F.derouleur = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, -x + 3, h * 0.4, h, -z, -z + 1.5, metal(c1), 0.5);
  B.tube([[-x + 1.5, h - 2, -z + 1], [-x + 1.5, h * 0.5, 0], [x, h * 0.5, 0]], 0.7, metal(c1), 12);
  B.cx(-x + 4, x - 1, h * 0.5, 0, Math.min(z, h / 2), laque(c2), 20);
  B.b(-x + 4, x - 1, 0, h * 0.5, z - 0.6, z, laque(c2), 0);
};

F.brosse = (B, l, p, h, c1, c2) => {
  B.ce(0, 0, h * 0.4, 0, l / 2, p / 2, metal(c1));
  B.c(0, h * 0.4, h - 3, 0, 1, metal(c1));
  B.c(0, h - 8, h, 0, 1.7, laque(c2));
};

F.bureau = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, lever = h > 95, th = lever ? h - 2 : h;
  B.b(-x, x, th - 3, th, -z, z, bois(c1), 1);
  if (lever) {
    for (const s of [-1, 1]) {
      B.b(s * (x - 14) - 3.5, s * (x - 14) + 3.5, 3, th - 3, -6, 6, metal(c2), 1);
      B.b(s * (x - 14) - 4, s * (x - 14) + 4, 0, 3, -z + 3, z - 3, metal(c2), 1);
    }
    B.b(x - 28, x - 10, th - 5, th - 3, z - 3, z, brillant(NOIR), 0.5);
    B.cz(-x * 0.55, th + 1, -z + 10, -z + 20, 1, metal(c2));
    return;
  }
  for (const s of [-1, 1]) {
    for (const sz of [-1, 1]) B.b(s * (x - 4) - 1.6, s * (x - 4) + 1.6, 0, th - 3, sz * (z - 5) - 1.6, sz * (z - 5) + 1.6, metal(c2), 0.6);
  }
  B.b(-x + 4, x - 4, th - 20, th - 6, -z + 4, -z + 5.5, metal(c2), 0.3);
  const w = Math.min(42, l * 0.34);
  B.b(x - 7 - w, x - 7, th - 17, th - 3, -z + 6, z - 5, laque(ton(c1, -0.08)), 0.5);
  B.facades(x - 7 - w, x - 7, th - 17, th - 3.5, z - 5, bois(c1), metal(c2), { tiroirs: 1 });
};

F.bureauAngle = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, pr = Math.min(70, p * 0.55, l * 0.55);
  B.ext([[-x, -z], [x, -z], [x, -z + pr], [-x + pr + 18, -z + pr], [-x + pr, -z + pr + 18], [-x + pr, z], [-x, z]], h - 3, h, bois(c1));
  for (const [a0, b0] of [[-x + 4, -z + 4], [x - 4, -z + 4], [x - 4, -z + pr - 4], [-x + 4, z - 4], [-x + pr - 4, z - 4]])
    B.b(a0 - 1.8, a0 + 1.8, 0, h - 3, b0 - 1.8, b0 + 1.8, metal(c2), 0.6);
  B.b(x - 48, x - 8, 8, h - 3, -z + 6, -z + pr - 8, laque(c1));
  B.facades(x - 48, x - 8, 8, h - 4, -z + pr - 8, laque(c1), metal(c2), { tiroirs: 3 });
};

F.chaiseBureau = (B, l, p, h, c1, c2) => {
  const r = Math.min(l, p) / 2, t = tissu(c1), m = metal(c2);
  for (let i = 0; i < 5; i++) {
    const an = i * 1.2566, s = Math.sin(an) * (r - 3.5), c = Math.cos(an) * (r - 3.5);
    B.t([0, 10, 0], [s, 6, c], 2, m);
    B.s(s, 3.2, c, 3.2, 3.2, 3.2, laque(NOIR), 10);
  }
  B.c(0, 8, 42, 0, 3, m);
  const x = l / 2, z = p / 2;
  B.b(-x * 0.76, x * 0.76, 42, 51, -z * 0.6, z * 0.82, t, 4);
  B.b(-4, 4, 44, 66, -z * 0.82, -z * 0.66, m, 1);
  B.b(-x * 0.68, x * 0.68, 60, h, -z * 0.92, -z * 0.66, t, 5);
  for (const s of [-1, 1]) {
    B.t([s * x * 0.82, 46, 0], [s * x * 0.82, 64, 0], 1.6, m);
    B.b(s * x * 0.82 - 3.5, s * x * 0.82 + 3.5, 63, 67, -z * 0.35, z * 0.45, laque(NOIR), 1.8);
    B.t([s * x * 0.82, 46, 0], [s * x * 0.5, 46, 0], 1.4, m);
  }
};

F.ordinateur = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.ce(0, 0, 1.2, -z + 8, 11, 8, metal(c2));
  B.b(-2.5, 2.5, 1, 18, -z + 6, -z + 8.5, metal(c2), 0.6);
  B.b(-x, x, 11, h, -z + 8, -z + 11, brillant(c1), 0.8);
  B.b(-x + 1.5, x - 1.5, 12.5, h - 1.5, -z + 10.8, -z + 11.2, lum('#2f5578'), 0);
  B.b(-x + 8, x - 16, 0, 2, z - 15, z, laque('#d8d9db'), 0.8);
  B.b(-x + 10, x - 18, 1.8, 2.4, z - 13, z - 2, laque('#8b8d92'), 0);
  B.s(x - 7, 1.8, z - 7, 3.2, 1.8, 5.2, laque('#d8d9db'), 12);
};

F.imprimante = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h - 4, -z, z - 6, laque(c1), 2);
  B.b(-x + 1, x - 1, h - 4, h - 1, -z + 1, z - 7, laque(c2), 1);
  B.b(-x * 0.6, x * 0.6, h - 3, h, -z, -z + 9, laque(c1), 0.5);
  B.b(-x * 0.65, x * 0.65, 3, 6, z - 6.5, z - 5.5, laque(c2), 0);
  B.b(-x * 0.6, x * 0.6, 2, 3, z - 8, z, laque(c2), 0.4);
  B.b(-x * 0.5, x * 0.5, 3, 3.5, z - 10, z - 1, laque(CERAM), 0);
  B.b(x - 14, x - 3, h - 11, h - 7, z - 6.3, z - 5.8, lum('#7fd4ff'), 0);
};

F.lit = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, w = bois(c2), pied = Math.min(12, h * 0.14), sommier = pied + 16, mat_ = Math.min(sommier + 22, h - 10);
  B.pieds(x - 6, z - 7, pied, 2.6, w);
  B.b(-x, x, pied, sommier, -z + 4, z, w, 2);
  B.b(-x, x, 3, h, -z, -z + 7, w, 2.5);
  B.b(-x + 5, x - 5, mat_ - 4, h - 8, -z + 6, -z + 10, tissu(ton(c1, -0.12)), 2);
  B.b(-x + 3, x - 3, sommier - 1, mat_, -z + 7, z - 2, tissu('#f4f2ec'), 5);
  B.b(-x + 1.5, x - 1.5, sommier + 4, mat_ + 4, -z + p * 0.34, z - 0.8, tissu(c1), 4);
  B.b(-x + 1.3, x - 1.3, mat_ + 1.5, mat_ + 6, -z + p * 0.31, -z + p * 0.42, tissu('#f8f6f1'), 2.2);
  B.b(-x + 1, x - 1, mat_ - 1, mat_ + 5.5, z - p * 0.24, z - p * 0.08, tissu(ton(c1, -0.3)), 2.4);
  const n = l > 115 ? 2 : 1, ow = (l - 14) / n;
  for (let i = 0; i < n; i++) {
    const a0 = -x + 7 + i * ow;
    const o = B.b(a0 + 3, a0 + ow - 3, mat_ - 0.5, mat_ + 12, -z + 14, -z + 46, tissu(CERAM), 6);
    o.rotation.x = -0.18;
  }
};

F.superposes = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, w = bois(c2), haut = h - 50;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * x - (sx > 0 ? 6 : 0), sx * x + (sx < 0 ? 6 : 0), 0, h - (sz > 0 ? 6 : 0), sz * z - (sz > 0 ? 6 : 0), sz * z + (sz < 0 ? 6 : 0), w, 1.5);
  const couche = y => {
    B.b(-x + 1, x - 1, y, y + 10, -z + 2, z - 2, w, 1);
    B.b(-x + 4, x - 4, y + 9, y + 23, -z + 5, z - 5, tissu('#f4f2ec'), 4);
    B.b(-x + 3, x - 3, y + 14, y + 26, -z + p * 0.34, z - 4, tissu(c1), 4);
    B.b(-x + 14, x - 14, y + 22, y + 31, -z + 10, -z + 38, tissu(CERAM), 4.5);
  };
  if (!o.mezza) couche(18);
  else {
    B.b(-x + 4, x - 4, 72, 75, -z + 4, -z + 64, bois(ton(c2, 0.15)), 0.8);
    B.b(-x + 6, -x + 40, 0, 72, -z + 6, -z + 60, laque(c1), 0.8);
  }
  couche(haut - 30);
  const top = haut - 30;
  for (const sx of [-1, 1]) {
    B.b(sx * (x - 3) - 1.5, sx * (x - 3) + 1.5, top + 36, top + 42, -z + 6, sx > 0 ? z * 0.3 : z - 6, w, 0.8);
  }
  for (const sz of [-1, 1]) B.b(-x + 6, x - 6, top + 36, top + 42, sz * (z - 3) - 1.5, sz * (z - 3) + 1.5, w, 0.8);
  /* échelle côté droit avant */
  for (const zz of [z * 0.42, z * 0.72]) B.t([x - 2.2, 0, zz], [x - 2.2, top + 40, zz], 2, w);
  for (let y = 22; y < top + 6; y += 26) B.t([x - 2.2, y, z * 0.42], [x - 2.2, y, z * 0.72], 1.6, w);
};

F.litBebe = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, w = laque(c1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * x - (sx > 0 ? 4 : 0), sx * x + (sx < 0 ? 4 : 0), 0, h, sz * z - (sz > 0 ? 4 : 0), sz * z + (sz < 0 ? 4 : 0), w, 1.6);
  for (const s of [-1, 1]) {
    B.b(-x + 4, x - 4, 30, h - 6, s * (z - 2) - 1, s * (z - 2) + 1, w, 0.6);
    for (const y of [28, h - 9]) B.b(s * (x - 2) - 1.2, s * (x - 2) + 1.2, y, y + 4, -z + 4, z - 4, w, 0.6);
    for (let i = 1; i < 10; i++) B.c(s * (x - 2), 30, h - 8, -z + p * i / 10, 0.9, w, 0.9, 6);
  }
  B.b(-x + 3, x - 3, 30, 34, -z + 3, z - 3, w);
  B.b(-x + 4, x - 4, 34, 44, -z + 4, z - 4, tissu('#f6f4ee'), 3);
  B.b(-x + 5, x - 5, 42, 47, -2, z - 5, tissu(c2), 2);
};

F.langer = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ht = h - 10, m = laque(c1);
  B.pieds(x - 4, z - 6, 10, 2, bois(PIN));
  B.b(-x, x, 10, ht, -z, z - 4, m);
  B.facades(-x, x, 10, ht - 1, z - 4, m, bois(PIN), { tiroirs: 3 });
  B.b(-x, x, ht, ht + 3, -z, z, m, 0.6);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 2.5 : 0), s * x + (s < 0 ? 2.5 : 0), ht + 2, h, -z, z - 6, m, 1);
  B.b(-x + 2.5, x - 2.5, ht + 2, h, -z, -z + 2.5, m, 1);
  B.b(-x + 8, x - 8, ht + 3, ht + 8, -z + 5, z - 5, tissu(c2), 2.4);
};

F.coffre = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = bois(c1);
  B.pieds(x - 4, z - 4, 4, 2, bois(ton(c1, -0.35)));
  B.b(-x + 1, x - 1, 3, h - 10, -z + 1, z - 2, m, 2);
  B.b(-x, x, h - 10, h, -z, z - 0.5, m, 4);
  for (const s of [-1, 1]) B.b(s * x * 0.55 - 2, s * x * 0.55 + 2, 3, h - 10, z - 2, z - 1, metal(c2), 0.3);
  B.b(-4, 4, h - 16, h - 7, z - 1, z, metal(c2), 0.8);
};

F.cartons = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  const carton = (x0, x1, y0, y1, z0, z1, k) => {
    B.b(x0, x1, y0, y1, z0, z1, tissu(ton(c1, k)), 0.6);
    const cx = (x0 + x1) / 2;
    B.b(cx - 3, cx + 3, y0 + (y1 - y0) * 0.6, y1 + 0.15, z0 - 0.1, z1 + 0.15, laque(c2), 0);
  };
  carton(-x, x, 0, h * 0.4, -z, z, 0);
  carton(-x + 4, x - 10, h * 0.4 + 0.3, h * 0.73, -z + 2, z - 6, 0.08);
  carton(-x + 10, x - 6, h * 0.73 + 0.3, h - 0.2, -z + 6, z - 3, -0.08);
};

F.tipi = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = tissu(c1);
  const g = new THREE.ConeGeometry(1, 1, 8, 1, true, Math.PI / 8 + Math.PI / 4, Math.PI * 1.75);
  const c = new THREE.Mesh(g, mat('double', c1));
  c.scale.set(x * 0.98 * U, h * 0.84 * U, z * 0.98 * U);
  c.position.y = h * 0.42 * U;
  c.rotation.y = -Math.PI / 4;
  c.castShadow = c.receiveShadow = true;
  B.g.add(c);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    B.t([sx * (x - 2), 1, sz * (z - 2)], [-sx * x * 0.14, h - 1.5, -sz * z * 0.14], 1.5, bois(c2));
  B.ce(0, 0, 3, 0, x * 0.7, z * 0.7, tissu(ton(c1, -0.2)));
  B.b(-18, 18, 3, 13, -z * 0.45, z * 0.05, tissu(TERRE), 5);
  B.tor(0, h * 0.8, 0, 7, 1, m, 'xz');
};

F.bascule = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, w = bois(c1);
  for (const s of [-1, 1]) B.tube([[s * (x - 3), 9, -z + 2], [s * (x - 3), 2.2, -z * 0.45], [s * (x - 3), 2.2, z * 0.45], [s * (x - 3), 9, z - 2]], 2, bois(c2), 24);
  for (const s of [-1, 1]) for (const zz of [-0.35, 0.3]) B.t([s * (x - 3), 3, z * zz], [s * 5, h * 0.52, z * zz * 0.8], 2, w);
  B.b(-8, 8, h * 0.45, h * 0.66, -z * 0.5, z * 0.4, w, 6);
  B.t([0, h * 0.58, z * 0.3], [0, h - 10, z * 0.52], 5, w);
  B.b(-6, 6, h - 17, h - 3, z * 0.4, z * 0.82, w, 5);
  for (const s of [-1, 1]) B.c(s * 3.5, h - 5, h, z * 0.46, 2, w, 0.5, 8);
  B.cx(-x, x, h - 11, z * 0.52, 1.2, bois(c2));
  B.b(-8.5, 8.5, h * 0.64, h * 0.7, -z * 0.28, z * 0.08, tissu(c2), 2);
  B.t([0, h * 0.6, -z * 0.45], [0, h * 0.35, -z * 0.7], 3, tissu(c2));
};

F.banquette = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.pieds(x - 5, z - 5, h - 14, 2, bois(c2), 1);
  B.b(-x, x, h - 16, h - 8, -z, z, bois(c2), 1);
  B.b(-x + 1, x - 1, h - 9, h, -z + 1, z - 1, tissu(c1), 3.5);
  for (let i = 1; i < 4; i++) B.s(-x + l * i / 4, h - 0.8, 0, 1.6, 0.8, 1.6, tissu(ton(c1, -0.3)), 8);
};

F.psyche = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, w = bois(c1);
  for (const s of [-1, 1]) {
    B.t([s * (x - 2), 2, z - 2], [s * (x - 2), h * 0.62, 0], 2, w);
    B.t([s * (x - 2), 2, -z + 2], [s * (x - 2), h * 0.62, 0], 2, w);
  }
  B.cx(-x + 2, x - 2, 12, 0, 1.4, w);
  const g = new THREE.Group(), S = outils(g), mx = x - 6;
  const hh = h * 0.34;
  S.b(-mx, mx, -hh, hh, -2, 2, w, 1.8);
  S.b(-mx + 4, mx - 4, -hh + 4, hh - 4, 1.6, 2.3, glace('#cfdde3'), 0);
  g.position.set(0, (h - hh - 1) * U, 0);
  g.rotation.x = -0.03;
  B.g.add(g);
  B.cx(-x, x, h * 0.62, 0, 1.6, metal(c2));
};

F.coiffeuse = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ht = 76, m = laque(c1);
  B.pieds(x - 5, z - 5, ht - 14, 1.7, metal(c2), 2);
  B.b(-x, x, ht - 14, ht - 2, -z, z - 2.2, m);
  B.facades(-x, x, ht - 14, ht - 2, z - 3, m, metal(c2), { tiroirs: 1 });
  B.b(-x, x, ht - 2, ht, -z, z, m, 0.6);
  const r = Math.min((h - ht - 4) / 2, x * 0.55), cy = h - r;
  B.cz(0, cy, -z + 2, -z + 4, r, metal(c2), 36);
  B.cz(0, cy, -z + 4, -z + 4.6, r - 2, glace('#cfdde3'), 36);
  B.c(0, ht, cy - r + 2, -z + 3, 1.4, metal(c2));
  B.c(-x * 0.62, ht, ht + 12, -2, 3.5, verre());
  B.c(-x * 0.62, ht + 12, ht + 15, -2, 1.8, metal(c2));
  B.c(x * 0.6, ht, ht + 8, -4, 4, cer(TERRE), 5);
};

F.console = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, h - 3, h, -z, z, bois(c1), 1);
  B.b(-x + 4, x - 4, h - 13, h - 3, -z + 2, z - 3, bois(c1), 0.5);
  B.facades(-x + 4, x - 4, h - 13, h - 3.3, z - 3, bois(ton(c1, 0.1)), metal(c2), { tiroirs: 1 });
  B.pieds(x - 5, z - 5, h - 12, 1.5, metal(c2), 1);
  B.b(-x + 5, x - 5, 16, 18, -z + 4, z - 4, bois(c1), 0.5);
};

F.chaussures = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.pieds(x - 4, z - 4, 6, 1.6, bois(c2));
  B.b(-x, x, 6, h - 2.5, -z, z - 4, m);
  B.b(-x, x, h - 2.5, h, -z, z, bois(c2), 0.5);
  for (let i = 0; i < 3; i++) {
    const y0 = 6 + i * (h - 9) / 3, y1 = y0 + (h - 9) / 3;
    B.b(-x + 0.4, x - 0.4, y0 + 0.4, y1 - 0.4, z - 4, z - 2.2, m, 0.5);
    B.b(-12, 12, y1 - 5, y1 - 3.4, z - 2.2, z, bois(c2), 0.6);
  }
};

F.portemanteau = (B, l, p, h, c1, c2) => {
  const r = Math.min(l, p) / 2, m = metal(c1);
  B.ce(0, 0, 3, 0, l / 2, p / 2, m);
  B.c(0, 3, h, 0, 2, m);
  for (let i = 0; i < 6; i++) {
    const an = i * 1.047, y = i % 2 ? h - 6 : h - 20, s = Math.sin(an), c = Math.cos(an);
    B.t([0, y - 8, 0], [s * r * 0.66, y, c * r * 0.66], 1.1, m);
    B.s(s * r * 0.66, y, c * r * 0.66, 2, 2, 2, bois(CHENE), 8);
  }
  B.b(-14, 14, h - 85, h - 20, 2, r * 0.8, tissu(c2), 6);
};

F.patere = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, h * 0.3, h, -z, -z + 2.5, bois(c1), 0.8);
  const n = Math.max(3, Math.round(l / 18));
  for (let i = 0; i < n; i++) {
    const cx = -x + l * (i + 0.5) / n;
    B.tube([[cx, h * 0.75, -z + 2], [cx, h * 0.6, -z + 6], [cx, h * 0.12, z - 3], [cx, h * 0.34, z - 1]], 0.9, metal(c2), 12);
  }
  B.b(-x + 4, -x + 18, 0, h * 0.5, z - 7, z - 2, tissu(TERRE), 2);
};

F.vestiaire = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, w = bois(c1);
  B.b(-x, x, 0, 42, -z, z - 3, w);
  B.facades(-x, x, 3, 41, z - 3, laque(BLANC), metal(c2), { portes: 2 });
  B.b(-x + 3, x - 3, 42, 49, -z + 3, z - 2, tissu(SAUGE), 3);
  B.b(-x, x, 42, h, -z, -z + 2, bois(ton(c1, 0.12)), 0.3);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 3 : 0), s * x + (s < 0 ? 3 : 0), 42, h, -z, z - 6, w, 0.6);
  B.b(-x, x, h - 28, h - 25, -z, z - 2, w);
  B.b(-x, x, h - 3, h, -z, z, w);
  for (let i = 0; i < 4; i++) B.cz(-x + l * (i + 0.5) / 4, h - 42, -z + 2, -z + 10, 1.2, metal(c2), 8);
  B.b(-x + 9, -x + 35, h - 110, h - 40, -z + 6, -z + 20, tissu(BLEU), 6);
  B.b(x * 0.1, x * 0.75, h - 25, h - 10, -z + 6, z - 8, tissu(BEIGE), 4);
};

F.parapluies = (B, l, p, h, c1, c2) => {
  const r = l / 2, m = metal(c1);
  B.ce(0, 0, 2, 0, r, p / 2, m);
  B.l(0, 0, [[r * 0.8, 2], [r, 48]], mat('double', c1), 1, p / l);
  B.tor(0, 48, 0, r - 0.8, 0.8, m, 'xz', 1, p / l);
  for (const [sx, col] of [[-1, c2], [1, BLEU]]) {
    B.t([sx * 2, 6, 0], [sx * 5, h - 8, sx * 2], 0.7, m);
    B.c(sx * 3.6, 25, 66, sx, 3.2, tissu(col), 0.8, 10);
    B.tube([[sx * 5, h - 9, sx * 2], [sx * 5.3, h - 1.2, sx * 2], [sx * 8, h - 3, sx * 2]], 1, bois(NOYER), 10);
  }
};

F.etendoir = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1), ht = h - 6;
  for (const s of [-1, 1]) {
    B.t([-x + 2, 1, s * (z - 8)], [x - 2, ht, s * (z - 8)], 1, m);
    B.t([x - 2, 1, s * (z - 8)], [-x + 2, ht, s * (z - 8)], 1, m);
    B.t([-x + 1, ht, s * (z - 1)], [x - 1, ht, s * (z - 1)], 1, m);
  }
  for (let i = 0; i < 6; i++) B.t([-x + 1 + i * (l - 2) / 5, ht, -z + 1], [-x + 1 + i * (l - 2) / 5, ht, z - 1], 0.7, m);
  B.b(-x * 0.6 - 9, -x * 0.6 + 9, ht - 45, h, -z * 0.6, -z * 0.1, tissu(c2), 1.5);
  B.b(x * 0.2 - 10, x * 0.2 + 10, ht - 30, h - 1, z * 0.15, z * 0.7, tissu('#f2f0ea'), 1.5);
};

F.repasser = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c2), ht = h - 14;
  const forme = [[-x * 0.8, -z], [x * 0.8, -z], [x * 0.8, z * 0.45], [x * 0.55, z * 0.75], [x * 0.2, z], [-x * 0.2, z], [-x * 0.55, z * 0.75], [-x * 0.8, z * 0.45]];
  B.ext(forme, ht - 3, ht, tissu(c1));
  for (const s of [-1, 1]) {
    B.t([s * x * 0.55, 1.5, -z * 0.6], [s * x * 0.4, ht - 3, z * 0.35], 1.4, m);
    B.t([s * x * 0.4, 1.5, z * 0.55], [s * x * 0.55, ht - 3, -z * 0.4], 1.4, m);
  }
  for (const zz of [-0.6, 0.55]) B.cx(-x, x, 1.5, z * zz, 1.5, m, 8);
  B.b(-6, 6, ht, ht + 4, -z + 10, -z + 34, laque(BLANC), 1.5);
  B.tube([[0, ht + 4, -z + 13], [0, h - 1.2, -z + 18], [0, h - 1.2, -z + 26], [0, ht + 4, -z + 31]], 1.2, laque(TERRE), 14);
};

F.baclaver = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ht = h - 20, m = cer(c1);
  B.pieds(x - 5, z - 6, ht - 28, 2, metal(c2));
  B.b(-x, x, ht - 30, ht - 26, -z, z, m);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 4 : 0), s * x + (s < 0 ? 4 : 0), ht - 28, ht, -z, z, m, 1.5);
  B.b(-x, x, ht - 28, ht, z - 4, z, m, 1.5);
  B.b(-x, x, ht - 28, ht, -z, -z + 8, m, 1.5);
  B.c(0, ht - 26, ht - 25.4, 0, 3, metal(c2));
  robinet(B, 0, ht, -z + 4, 20, 18, metal(c2));
  B.b(-x + 6, x - 6, 16, 18, -z + 6, z - 6, bois(PIN), 0.4);
};

F.aspirateur = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, 7, z - 11, z, laque(c1), 3);
  B.t([0, 5, z - 8], [0, h - 40, -z + 7], 1.8, metal(c2));
  B.c(0, h - 52, h - 30, -z + 7, 6, laque(c1));
  B.c(0, h - 66, h - 52, -z + 7, 5, verre());
  B.b(-4, 4, h - 34, h - 14, -z, -z + 9, laque(NOIR), 2);
  B.tube([[0, h - 30, -z + 7], [0, h - 1.6, -z + 7], [0, h - 4, -z + 15], [0, h - 28, -z + 12]], 1.6, laque(NOIR), 18);
};

F.tele = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x * 0.4, x * 0.4, 0, 1.6, -z, z, metal(c2), 0.6);
  B.b(-3, 3, 1, 14, -z * 0.35, -z * 0.35 + 3, metal(c2), 0.8);
  B.b(-x, x, 7, h, -3, 0, brillant(c2), 0.6);
  B.b(-x + 1, x - 1, 8.5, h - 1, -0.1, 0.4, brillant(c1), 0);
  B.b(x - 7, x - 5, 7.4, 8, 0, 0.6, lum('#ff5b4a'), 0);
};
F.ecranMural = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x * 0.3, x * 0.3, h * 0.3, h * 0.7, -z, -z + 4, metal(c2));
  B.b(-x, x, 0, h, -z + 3, z - 0.5, brillant(c2), 0.6);
  B.b(-x + 1, x - 1, 1.5, h - 1, z - 0.8, z, brillant(c1), 0);
};

F.cheminee = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = cer(c1), ox = x * 0.55, oh = h * 0.62;
  B.b(-x, x, 0, 8, -z, z, cer(ton(c1, -0.18)), 1);
  for (const s of [-1, 1]) B.b(s > 0 ? ox : -x + 5, s > 0 ? x - 5 : -ox, 8, oh, -z, z - 8, m, 1);
  B.b(-x + 5, x - 5, oh, h - 8, -z, z - 8, m, 1);
  B.b(-x, x, h - 8, h, -z, z - 1, bois(CHENE), 1);
  B.b(-ox, ox, 8, oh, -z, -z + 5, laque('#1b1a19'), 0);
  for (let i = 0; i < 3; i++) B.cx(-ox * 0.65, ox * 0.65, 13 + (i === 2 ? 7 : 0), -z + 14 + (i === 1 ? 12 : i === 2 ? 6 : 0), 4, bois('#4a2f1f'));
  for (const [a0, hh, col] of [[-0.3, 28, '#ff7a1e'], [0.05, 40, '#ff9d2a'], [0.35, 24, '#ffb640']])
    B.c(ox * a0, 18, 18 + hh, -z + 16, 8, lum(col), 0.3, 10);
  B.b(-ox, ox, 8, oh, z - 9.5, z - 9, verre(), 0);
  for (const s of [-1, 1]) B.b(s * ox - 1.5, s * ox + 1.5, 8, oh, z - 9, z - 7, metal(c2), 0.4);
  B.lum(0, 35, z, '#ff9140', 0.8, 3);
};

F.piano = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = brillant(c1);
  B.b(-x, x, 8, h - 3, -z, -z + p * 0.55, m, 1);
  B.b(-x, x, h - 3, h, -z, -z + p * 0.6, m, 1);
  B.b(-x + 2, x - 2, 0, 9, -z + 2, -z + p * 0.5, m);
  B.b(-x, x, 62, 70, -z + p * 0.5, z - 2, m, 1);
  B.b(-x + 9, x - 9, 70, 72.4, -z + p * 0.62, z - 4, laque(c2), 0.3);
  const n = 30, w = (l - 18) / n;
  for (let i = 1; i < n; i++) if (![0, 3].includes(i % 7)) B.b(-x + 9 + i * w - 1, -x + 9 + i * w + 1, 72.3, 73.6, -z + p * 0.62, -z + p * 0.78, m, 0);
  for (const s of [-1, 1]) {
    B.b(s * x - (s > 0 ? 9 : 0), s * x + (s < 0 ? 9 : 0), 62, 77, -z + p * 0.5, z, m, 2);
    B.b(s * (x - 5) - 3.5, s * (x - 5) + 3.5, 0, 62, z - 10, z - 3, m, 1.5);
  }
  const d = B.b(-x * 0.42, x * 0.42, 77, 97, -z + p * 0.56, -z + p * 0.59, m, 0.5);
  d.rotation.x = -0.15;
};

F.pianoQueue = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = brillant(c1), ht = h - 6;
  const forme = [[-x, z - 25], [-x, -z + 40], [-x * 0.75, -z + 5], [-x * 0.3, -z], [x * 0.1, -z + 12], [x * 0.2, -z + p * 0.3], [x * 0.75, -z + p * 0.48], [x, -z + p * 0.62], [x, z - 25]];
  B.ext(forme, ht - 26, ht, m);
  B.ext(forme, ht + 0.6, h - 3.5, brillant(ton(c1, 0.08)));
  for (const [a0, b0] of [[-x + 10, z - 35], [x - 10, z - 35], [-x * 0.4, -z + 22]]) {
    B.c(a0, 4, ht - 26, b0, 3, m, 5.5);
    B.c(a0, 0, 4, b0, 3, metal(LAITON));
  }
  B.b(-x, x, ht - 26, ht - 18, z - 26, z, m, 1.5);
  B.b(-x + 8, x - 8, ht - 18, ht - 15.5, z - 18, z - 3, laque(c2), 0.3);
  const n = 30, w = (l - 16) / n;
  for (let i = 1; i < n; i++) if (![0, 3].includes(i % 7)) B.b(-x + 8 + i * w - 1, -x + 8 + i * w + 1, ht - 15.6, ht - 14.4, z - 18, z - 9, m, 0);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 8 : 0), s * x + (s < 0 ? 8 : 0), ht - 18, ht - 10, z - 26, z, m, 2);
  const d = B.b(-x * 0.45, x * 0.45, ht - 6, h, z - 40, z - 38, m, 0.4);
  d.rotation.x = -0.2;
};

F.tapis = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2;
  if (o.rond) {
    B.ce(0, 0, h * 0.7, 0, x, z, tissu(c2), 48);
    B.ce(0, 0, h * 0.85, 0, x * 0.82, z * 0.82, tissu(c1), 48);
    B.ce(0, 0, h, 0, x * 0.36, z * 0.36, tissu(ton(c1, 0.2)), 36);
    return;
  }
  B.b(-x, x, 0, h * 0.7, -z, z, tissu(c1), 0);
  const i = Math.min(x, z) * 0.14, t = i * 0.3, m = tissu(c2);
  for (const s of [-1, 1]) {
    B.b(-x + i, x - i, 0, h, s * (z - i) - t / 2, s * (z - i) + t / 2, m, 0);
    B.b(s * (x - i) - t / 2, s * (x - i) + t / 2, 0, h * 0.98, -z + i, z - i, m, 0);
  }
  const d = Math.min(x, z) * 0.38;
  B.ext([[0, -d], [d * 1.4, 0], [0, d], [-d * 1.4, 0]], 0, h * 0.95, m);
  B.ext([[0, -d * 0.55], [d * 0.77, 0], [0, d * 0.55], [-d * 0.77, 0]], 0, h, tissu(ton(c1, 0.25)));
};

F.enceinte = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 2, h, -z, z - 1.5, bois(c1), 1.5);
  B.pieds(x - 3, z - 4, 2.5, 1.2, metal(c2));
  for (const [y, r] of [[h * 0.3, x * 0.7], [h * 0.55, x * 0.7], [h * 0.82, x * 0.4]]) {
    B.tor(0, y, z - 1.5, r, 0.8, metal(c2), 'xy');
    B.cz(0, y, z - 2, z - 1, r, laque('#131313'), 20);
    B.s(0, y, z - 1.2, r * 0.35, r * 0.35, 1.2, metal(c2), 10);
  }
};

/* ----- luminaires ----- */
F.plafonnier = (B, l, p, h, c1, c2) => {
  B.ce(0, h * 0.6, h, 0, l / 2, p / 2, laque(c1), 36);
  B.ce(0, h * 0.4, h * 0.6, 0, l * 0.47, p * 0.47, laque(c1), 36);
  B.s(0, h * 0.42, 0, l * 0.43, h * 0.42, p * 0.43, lum(c2), 24);
  B.lum(0, -2, 0, '#ffedcc', 1.2, 6);
};

F.suspension = (B, l, p, h, c1, c2, o) => {
  const r = l / 2, sz = p / l;
  B.c(0, h - 2, h, 0, Math.min(6, r), metal(c2));
  if (o.globe) {
    B.c(0, l - 1, h - 1, 0, 0.6, metal(c2), 0.6, 6);
    B.s(0, r, 0, r, r, p / 2, lum(c1), 28);
    B.c(0, l - 2, l + 3, 0, 4, metal(c2));
    B.lum(0, r, 0, '#ffe3ad', 1.1, 5);
    return;
  }
  const hb = Math.min(28, h * 0.45);
  B.c(0, hb, h - 1, 0, 0.4, laque(c2), 0.4, 6);
  B.c(0, hb - 2, hb + 5, 0, 3, metal(c2));
  B.l(0, 0, [[r, 0], [r * 0.93, hb * 0.45], [r * 0.66, hb * 0.8], [r * 0.25, hb], [0, hb]], mat('double', c1), 1, sz, 32);
  B.s(0, hb * 0.34, 0, r * 0.3, r * 0.3, r * 0.3 * sz, lum('#ffeec4'));
  B.lum(0, hb * 0.2, 0, '#ffdca0', 1.1, 5);
};

F.triple = (B, l, p, h, c1, c2) => {
  const x = l / 2, r = Math.min(p / 2, l / 7), hb = 18;
  B.b(-x * 0.75, x * 0.75, h - 3, h, -4, 4, metal(c2), 0.8);
  for (let i = -1; i <= 1; i++) {
    const cx = i * (x - r), drop = i === 0 ? 0 : 6;
    B.t([i * x * 0.6, h - 2, 0], [cx, hb + drop, 0], 0.4, laque(c1), 6);
    B.l(cx, 0, [[r, drop], [r * 0.85, drop + hb * 0.6], [r * 0.3, drop + hb], [0, drop + hb]], mat('double', c1), 1, p / 2 / r);
    B.s(cx, drop + 6, 0, r * 0.4, r * 0.4, r * 0.4, lum('#ffeec4'), 12);
  }
  B.lum(0, 3, 0, '#ffdca0', 1.3, 5);
};

F.lustre = (B, l, p, h, c1, c2) => {
  const r = l / 2 - 5, sz = (p / 2 - 5) / r, m = metal(c1);
  B.c(0, h - 3, h, 0, 7, m);
  B.c(0, 18, h - 2, 0, 1.2, m);
  B.s(0, 18, 0, 6, 8, 6, m);
  B.s(0, 5, 0, 3, 5, 3, m);
  for (let i = 0; i < 6; i++) {
    const an = i * 1.0472, s = Math.sin(an), c = Math.cos(an);
    B.tube([[0, 20, 0], [s * r * 0.45, 8, c * r * sz * 0.45], [s * r * 0.8, 9, c * r * sz * 0.8], [s * r, 24, c * r * sz]], 0.9, m, 16);
    B.c(s * r, 23, 26, c * r * sz, 3.5, m, 5);
    B.c(s * r, 26, 33, c * r * sz, 1.4, laque(CERAM));
    B.s(s * r, 37, c * r * sz, 2.4, 4.5, 2.4, lum(c2), 10);
  }
  B.lum(0, 25, 0, '#ffe0a8', 1.4, 6);
};

F.spot = (B, l, p, h, c1, c2) => {
  B.ce(0, h * 0.35, h, 0, l / 2, p / 2, metal(c1));
  B.ce(0, 0, h * 0.35, 0, l * 0.32, p * 0.32, lum(c2));
  B.tor(0, h * 0.35, 0, l * 0.4, h * 0.3, metal(c1), 'xz', 1, p / l);
  B.lum(0, -3, 0, '#fff1d4', 0.6, 3.5);
};

F.rail = (B, l, p, h, c1, c2) => {
  const x = l / 2, m = metal(c1);
  B.b(-x, x, h - 3, h, -2, 2, m, 0.6);
  const n = Math.max(2, Math.round(l / 30));
  for (let i = 0; i < n; i++) {
    const cx = -x + l * (i + 0.5) / n, zz = (i % 2 ? 1 : -1);
    B.c(cx, h - 8, h - 3, 0, 1, m);
    const g = new THREE.Group(), S = outils(g);
    S.c(0, -5, 5, 0, 4.6, m, 3.6);
    S.c(0, -5.4, -4.8, 0, 3.8, lum(c2));
    g.position.set(cx * U, (h - 12) * U, 0);
    g.rotation.x = zz * 0.4;
    B.g.add(g);
  }
  B.lum(0, 0, 0, '#ffedcc', 1.1, 5);
};

F.reglette = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, h * 0.5, h, -z, z, laque(c1), 0.8);
  B.b(-x + 3, x - 3, 0, h * 0.5, -z + 1, z - 1, lum(c2), 2);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 3 : 0), s * x + (s < 0 ? 3 : 0), 0, h, -z, z, laque(c1), 0.5);
  B.lum(0, -3, 0, '#f2f8ff', 1.3, 5);
};

F.applique = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  B.b(-x * 0.5, x * 0.5, h * 0.15, h * 0.6, -z, -z + 1.5, m, 0.6);
  B.tube([[0, h * 0.3, -z + 1], [0, h * 0.2, 0], [0, h * 0.4, z - x]], 0.8, m, 12);
  B.l(0, z - x, [[x, h * 0.4], [x * 0.66, h]], new THREE.MeshStandardMaterial({ color: c2, emissive: c2, emissiveIntensity: 0.55, side: THREE.DoubleSide, roughness: 0.8 }));
  B.s(0, h * 0.66, z - x, x * 0.35, x * 0.45, x * 0.35, lum('#fff0c8'), 12);
  B.c(0, 0, h * 0.3, -z + 3, 1, m);
  B.lum(0, h * 0.7, z, '#ffdca0', 0.7, 3.5);
};

F.lampe = (B, l, p, h, c1, c2) => {
  const r = l / 2, sz = p / l, sol = h > 90, ha = sol ? 30 : h * 0.42;
  const abat = new THREE.MeshStandardMaterial({ color: c1, emissive: c1, emissiveIntensity: 0.42, side: THREE.DoubleSide, roughness: 0.9 });
  B.l(0, 0, [[r, h - ha], [r * 0.68, h]], abat, 1, sz);
  B.tor(0, h - ha, 0, r - 0.4, 0.4, tissu(ton(c1, -0.25)), 'xz', 1, sz);
  B.s(0, h - ha * 0.55, 0, r * 0.25, r * 0.3, r * 0.25, lum('#fff0c8'), 12);
  if (sol) {
    B.ce(0, 0, 3, 0, r * 0.75, p * 0.375, metal(c2));
    B.c(0, 3, h - ha * 0.6, 0, 1.2, metal(c2));
  } else {
    B.l(0, 0, [[0, 0], [r * 0.45, 0], [r * 0.62, h * 0.14], [r * 0.5, h * 0.3], [r * 0.14, h * 0.4], [0, h * 0.4]], cer(c2), 1, sz);
    B.c(0, h * 0.38, h - ha * 0.5, 0, 0.8, metal(LAITON));
  }
  B.lum(0, h - ha * 0.55, 0, '#ffd99a', sol ? 1 : 0.6, sol ? 4.5 : 2.5);
};

F.arc = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c2);
  B.ce(0, 0, 6, -z + 17, 17, 17, cer('#d9d6cf'));
  B.tube([[0, 5, -z + 17], [0, h * 0.62, -z + 14], [0, h * 0.95, -z + p * 0.3], [0, h - 1.4, -z + p * 0.55], [0, h * 0.93, z - x], [0, h * 0.85, z - x]], 1.4, m, 36);
  B.s(0, h * 0.8, z - x, x, h * 0.07, x, metal(c1), 24);
  B.s(0, h * 0.76, z - x, x * 0.6, h * 0.02, x * 0.6, lum('#fff0c8'), 16);
  B.lum(0, h * 0.72, z - x, '#ffd99a', 1, 4.5);
};

F.lanterne = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1), cz = z - x * 0.9;
  B.b(-x * 0.5, x * 0.5, h * 0.3, h * 0.8, -z, -z + 2, m, 0.5);
  B.tube([[0, h * 0.7, -z + 1], [0, h - 1, -z + 5], [0, h * 0.88, cz]], 0.8, m, 12);
  B.c(0, h * 0.72, h * 0.86, cz, x * 0.9, m, x * 0.2, 4);
  B.b(-x * 0.5, x * 0.5, h * 0.22, h * 0.72, cz - x * 0.5, cz + x * 0.5, lum(c2), 0.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.c(sx * x * 0.55, h * 0.2, h * 0.73, cz + sz * x * 0.55, 0.7, m);
  B.c(0, 0, h * 0.22, cz, 1, m, x * 0.8, 4);
  B.b(-x, x, h * 0.18, h * 0.22, cz - x * 0.62, cz + x * 0.62, m, 0.4);
  B.lum(0, h * 0.45, z, '#ffd58a', 0.8, 5);
};

/* ----- décoration ----- */
function pot(B, r, hp, m, sz = 1) {
  B.l(0, 0, [[0, 0], [r * 0.72, 0], [r, hp - 3], [r, hp], [r - 2, hp], [r - 2.5, hp - 3], [0, hp - 3]], m, 1, sz);
  B.ce(0, hp - 4, hp - 2, 0, r - 2, (r - 2) * sz, tissu('#4a3526'));
}
F.plante = (B, l, p, h, c1, c2, o) => {
  const r = l / 2, sz = p / l, hp = h * (o.petite ? 0.36 : 0.24);
  pot(B, r * (o.petite ? 0.6 : 0.42), hp, cer(c2), sz);
  if (o.petite) {
    for (const [a0, y, b0, k, t] of [[0, 0.72, 0, 0.62, 0], [-0.42, 0.62, 0.2, 0.45, 0.15], [0.42, 0.66, -0.18, 0.46, -0.12], [0.1, 0.64, 0.45, 0.4, 0.08], [-0.15, 0.68, -0.45, 0.4, -0.05]])
      B.feuillage(a0 * r, y * h, b0 * r, r * k, h * 0.24, r * k * sz, vert(ton(c1, t)));
    B.feuillage(0, h * 0.82, 0, r * 0.5, h * 0.18, r * 0.5 * sz, vert(ton(c1, 0.2)));
    B.feuillage(r * 0.62, h * 0.6, 0, r * 0.38, h * 0.16, r * 0.38 * sz, vert(c1));
    B.feuillage(-r * 0.62, h * 0.6, 0, r * 0.38, h * 0.16, r * 0.38 * sz, vert(c1));
    return;
  }
  B.c(0, hp - 3, h * 0.72, 0, 1.8, bois('#6d5138'), 1);
  const g = new THREE.SphereGeometry(1, 8, 6);
  const n = 30;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), an = i * 2.3999, y = hp + 14 + t * (h - hp - 24);
    const rr = r * (0.62 - 0.34 * Math.pow(t, 3)) * (0.85 + (i % 3) * 0.075);
    const f = new THREE.Mesh(g, vert(ton(c1, ((i % 4) - 1.5) * 0.09)));
    f.position.set(Math.sin(an) * rr * U, y * U, Math.cos(an) * rr * sz * U);
    f.scale.set(r * 0.19 * U, 1.3 * U, r * 0.38 * U);
    f.rotation.set(0.35 - 0.7 * t, an, (i % 2 ? 0.2 : -0.2), 'YXZ');
    f.castShadow = true;
    B.g.add(f);
  }
  B.feuillage(0, h - 7, 0, r * 0.22, 7, r * 0.22 * sz, vert(ton(c1, 0.15)));
};

F.palmier = (B, l, p, h, c1, c2) => {
  const r = l / 2, sz = p / l;
  pot(B, r * 0.36, h * 0.22, cer(c2), sz);
  B.c(0, h * 0.18, h * 0.55, 0, 4, bois('#8a6a45'), 2.6, 8);
  for (let i = 0; i < 9; i++) {
    const an = i * 0.698, s = Math.sin(an), c = Math.cos(an) * sz, k = i % 3;
    const top = h * (0.93 - k * 0.09);
    B.tube([[0, h * 0.52, 0], [s * r * 0.4, top, c * r * 0.4], [s * r * 0.9, top - h * 0.16, c * r * 0.9]], 0.7, vert(c1), 10);
    for (const [u, y, w] of [[0.26, h * 0.52 + (top - h * 0.52) * 0.75, 0.16], [0.44, top - 1, 0.2], [0.62, top - h * 0.035, 0.22], [0.78, top - h * 0.085, 0.18], [0.92, top - h * 0.15, 0.1]]) {
      const f = B.s(s * r * u, y, c * r * u, r * w * 1.15, 1.2, r * 0.2, vert(ton(c1, (k - 1) * 0.14)), 8);
      f.rotation.set(0.25 + u * 0.55, an, 0, 'YXZ');
    }
  }
  B.feuillage(0, h - 8, 0, 7, 8, 7 * sz, vert(ton(c1, 0.15)));
};

F.cactus = (B, l, p, h, c1, c2) => {
  const m = vert(c1), hp = h * 0.24, r = Math.min(l, p);
  pot(B, r * 0.42, hp, cer(c2));
  const colonne = (x, y0, y1, rr) => { B.c(x, y0, y1 - rr, 0, rr, m, rr, 10); B.feuillage(x, y1 - rr, 0, rr, rr, rr, m, 1); };
  colonne(0, hp - 3, h, r * 0.19);
  const bx = l / 2 - r * 0.11;
  B.cx(-bx, 0, h * 0.5, 0, r * 0.11, m, 10);
  colonne(-bx, h * 0.47, h * 0.78, r * 0.11);
  B.cx(0, bx, h * 0.42, 0, r * 0.11, m, 10);
  colonne(bx, h * 0.39, h * 0.64, r * 0.11);
};

F.vase = (B, l, p, h, c1, c2) => {
  const r = l / 2, hv = h * 0.48, sz = p / l;
  B.l(0, 0, [[0, 0], [r * 0.42, 0], [r * 0.68, hv * 0.35], [r * 0.6, hv * 0.65], [r * 0.22, hv * 0.86], [r * 0.3, hv]], cer(c1), 1, sz);
  const pts = [[-1, 0.9, 0.1], [0.95, 0.82, -0.2], [0.15, 1, 0.2], [-0.45, 0.9, -0.9], [0.4, 0.86, 0.9]];
  for (const [a0, y, b0] of pts) {
    B.tube([[0, hv * 0.8, 0], [a0 * r * 0.35, h * y * 0.82, b0 * r * sz * 0.35], [a0 * (r - 3), h * y - 3, b0 * (r - 3) * sz]], 0.35, bois(c2), 10);
    B.feuillage(a0 * (r - 3), h * y - 3, b0 * (r - 3) * sz, 3, 3, 3 * sz, tissu('#e8d9c0'), 0);
  }
};

function toile(B, x0, x1, y0, y1, z0, z1, c, k) {
  const w = x1 - x0, h = y1 - y0;
  B.b(x0, x1, y0, y1, z0, z1 - 0.3, laque('#ece3d0'), 0);
  B.b(x0, x1, y0, y0 + h * (0.34 + k * 0.05), z0, z1 - 0.15, laque(ton(c, -0.15)), 0);
  B.face([[x0, y0 + h * 0.3], [x0 + w * (0.3 + k * 0.1), y0 + h * 0.62], [x0 + w * 0.7, y0 + h * 0.3]], z0, z1 - 0.1, laque(c));
  B.cz(x0 + w * (0.7 - k * 0.2), y0 + h * 0.72, z0, z1, Math.min(w, h) * 0.13, laque(k % 2 ? TERRE : '#d9a441'), 24);
}
F.tableau = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, c = 3.5, m = bois(c2);
  for (const s of [-1, 1]) {
    B.b(-x, x, s > 0 ? h - c : 0, s > 0 ? h : c, -z, z, m, 0.5);
    B.b(s > 0 ? x - c : -x, s > 0 ? x : -x + c, c, h - c, -z, z, m, 0.5);
  }
  toile(B, -x + c, x - c, c, h - c, -z, z - 1, c1, l > h ? 1 : 0);
};
F.triptyque = (B, l, p, h, c1, c2) => {
  const w = (l - 12) / 3, z = p / 2;
  [c1, TERRE, BLEU].forEach((col, i) => {
    const x0 = -l / 2 + i * (w + 6);
    B.b(x0, x0 + w, 0, h, -z, z - 0.8, bois(c2), 0.3);
    toile(B, x0 + 2.5, x0 + w - 2.5, 2.5, h - 2.5, -z + 0.5, z, col, i);
  });
};

F.rideaux = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, t = tissu(c1), larg = l * 0.27;
  B.cx(-x + 2, x - 2, h - 2.5, 0, 1.3, metal(c2));
  for (const s of [-1, 1]) {
    B.s(s * (x - 2.2), h - 2.5, 0, 2.2, 2.5, 2.2, metal(c2), 10);
    const pts = [], n = 6, x0 = s < 0 ? -x + 3 : x - 3 - larg;
    for (let i = 0; i <= n * 4; i++) pts.push([x0 + larg * i / (n * 4), Math.sin(i * Math.PI / 2) * (z - 1.5) + 0.9]);
    const retour = pts.map(([a0, b0]) => [a0, b0 - 1.8]).reverse();
    B.ext([...pts, ...retour], 1, h - 5, t);
    for (let i = 0; i < 4; i++) B.tor(x0 + larg * (i + 0.5) / 4, h - 3.5, 0, 2, 0.4, metal(c2), 'yz');
  }
  B.b(-x + 2, -x + 3, h - 6, h - 5, -z, z, t, 0);
};

F.store = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.cx(-x + 1.5, x - 1.5, h - 4, 0, Math.min(4, z), metal(c2));
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 1.5 : 0), s * x + (s < 0 ? 1.5 : 0), h - 8, h, -z, z, metal(c2), 0.4);
  B.b(-x + 2.5, x - 2.5, 4, h - 4, -0.4, 0.4, tissu(c1), 0);
  B.b(-x + 2, x - 2, 1.5, 4.5, -1.5, 1.5, metal(c2), 1);
  B.c(x - 5, 0, h - 6, z - 0.5, 0.3, metal(c2), 0.3, 6);
};

F.horloge = (B, l, p, h, c1, c2) => {
  const x = l / 2, y = h / 2, z = p / 2;
  B.cz(0, y, -z, z - 1.5, x - 0.5, laque(c1), 40);
  B.tor(0, y, z - 1.5, x - 1.2, 1.2, metal(c2), 'xy');
  for (let i = 0; i < 12; i++) {
    const an = i * Math.PI / 6, r = x * 0.78;
    B.cz(Math.sin(an) * r, y + Math.cos(an) * r, z - 1.6, z - 1, i % 3 ? 0.5 : 1, laque(c2), 8);
  }
  B.t([0, y, z - 0.8], [-x * 0.36, y + x * 0.22, z - 0.8], 0.7, laque(c2));
  B.t([0, y, z - 0.5], [x * 0.28, y + x * 0.58, z - 0.5], 0.45, laque(c2));
  B.cz(0, y, z - 1, z, 1.4, metal(LAITON), 10);
};

F.aquarium = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, hm = h * 0.6, m = laque(c1);
  B.b(-x, x, 0, hm, -z, z - 2, m);
  B.facades(-x, x, 3, hm - 1, z - 2.2, m, metal(INOX), { portes: 2 });
  B.b(-x + 1, x - 1, hm, hm + 4, -z + 1, z - 1, tissu('#c9b183'), 1);
  B.b(-x + 1, x - 1, hm + 4, h - 8, -z + 1, z - 1, eau(c2), 0);
  B.b(-x, x, h - 6, h, -z, z, m, 1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * (x - 0.6) - 0.6, sx * (x - 0.6) + 0.6, hm, h - 6, sz * (z - 0.6) - 0.6, sz * (z - 0.6) + 0.6, metal(c1), 0);
  for (const [a0, col] of [[-0.5, '#ff8a2a'], [0.1, '#ffd23a'], [0.55, '#e8483c']]) {
    B.s(a0 * x, hm + 18 + a0 * 10, z - 0.9, 4, 2.4, 0.8, lum(col), 10);
    B.s(a0 * x - 5, hm + 18 + a0 * 10, z - 0.9, 2, 2.4, 0.6, lum(col), 8);
  }
  for (const a0 of [-0.75, -0.62, 0.78]) B.tube([[a0 * x, hm + 3, z - 2], [a0 * x + 3, hm + 14, z - 1], [a0 * x - 2, hm + 26, z - 1.2]], 0.9, vert(VERT), 10);
};

F.sculpture = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, hs = h * 0.66, m = metal(c1);
  B.b(-x, x, 0, 3, -z, z, cer(c2), 0.5);
  B.b(-x * 0.75, x * 0.75, 3, hs - 3, -z * 0.75, z * 0.75, cer(c2), 0.8);
  B.b(-x * 0.9, x * 0.9, hs - 3, hs, -z * 0.9, z * 0.9, cer(c2), 0.5);
  const r = (h - hs - 4) * 0.36, cy = hs + 4 + r;
  B.c(0, hs, hs + 5, 0, 5, m, 2);
  const t = B.tor(0, cy, 0, r, r * 0.22, m, 'xy');
  t.rotation.y = 0.5;
  B.s(0, h - (h - hs) * 0.14, 0, (h - hs) * 0.14, (h - hs) * 0.14, (h - hs) * 0.14, m);
};

F.coussins = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h * 0.5, -z, z, tissu(c1), h * 0.22);
  B.b(-x * 0.85, x * 0.8, h * 0.45, h * 0.86, -z * 0.82, z * 0.85, tissu(c2), h * 0.19);
  B.s(0, h * 0.86, 0, 2.5, 1.2, 2.5, tissu(c1), 8);
  const q = B.b(-x * 0.55, x * 0.4, h * 0.82, h, -z * 0.6, z * 0.15, tissu(ton(c1, 0.3)), h * 0.08);
  q.rotation.y = 0.4;
};

/* ----- technique ----- */
F.radiateur = (B, l, p, h, c1) => {
  const x = l / 2, z = p / 2, m = laque(c1), vertical = h > l * 1.4;
  const n = vertical ? Math.max(3, Math.round(l / 8)) : Math.max(4, Math.round(l / 8)), w = l / n;
  for (let i = 0; i < n; i++) B.b(-x + i * w + 0.5, -x + (i + 1) * w - 0.5, 0, h, -z + 3, z, m, 2.5);
  for (const y of [6, h - 9]) B.b(-x + 1, x - 1, y, y + 4, -z + 3.5, z - 3, m, 1);
  for (const s of [-1, 1]) B.b(s * x * 0.7 - 2, s * x * 0.7 + 2, h * 0.2, h * 0.8, -z, -z + 4, metal(INOX), 0.5);
  B.cz(x - w / 2, 3, z - 2, z, 2.6, metal(INOX), 12);
};

F.poele = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  B.pieds(x - 6, z - 8, 12, 2.4, metal(NOIR));
  const hc = h - (o.granules ? 4 : 42);
  B.b(-x, x, 12, hc, -z, z - 3, o.granules ? laque(c1) : m, o.granules ? 7 : 3);
  B.b(-x * 0.72, x * 0.72, hc * 0.36, hc - 8, z - 3, z - 1.5, metal('#141414'), 0.8);
  B.b(-x * 0.6, x * 0.6, hc * 0.41, hc - 13, z - 1.8, z - 1, brillant('#1a1210'), 0);
  for (const [a0, hh, col] of [[-0.25, 14, '#ff7a1e'], [0.05, 22, '#ff9d2a'], [0.3, 12, '#ffb640']])
    B.c(x * a0, hc * 0.43, hc * 0.43 + hh, z - 1.1, 4, lum(col), 0.2, 8);
  B.b(x * 0.45, x * 0.55, hc * 0.46, hc * 0.7, z - 1.5, z, metal(c2), 0.8);
  if (o.granules) {
    B.b(-x + 3, x - 3, hc, h, -z + 3, z - 7, metal(c2), 1.5);
  } else {
    B.b(-x, x, hc, hc + 3, -z, z, m, 1);
    B.c(0, hc + 3, h, -z + 14, 8, m);
    B.tor(0, h - 6, -z + 14, 8.2, 0.8, metal(c2), 'xz');
  }
  B.lum(0, hc * 0.55, z, '#ff8a35', 0.7, 2.5);
};

F.chauffeEau = (B, l, p, h, c1, c2) => {
  const r = Math.min(l / 2, p / 2 - 1.5), m = laque(c1), zc = p / 2 - r;
  B.pieds(r * 0.6, r * 0.6, 16, 2, metal(c2));
  B.l(0, zc, [[0, 12], [r * 0.7, 13], [r, 19], [r, h - 7], [r * 0.7, h - 1], [0, h]], m, l / 2 / r, 1, 32);
  B.tor(0, 32, zc, r, 0.6, metal(c2), 'xz');
  B.b(-10, 10, 20, 30, p / 2 - 3, p / 2, laque('#c9ccce'), 0.8);
  B.c(-6, 0, 16, zc - 6, 1.4, metal('#3f7fb5'));
  B.c(6, 0, 16, zc - 6, 1.4, metal('#b5443f'));
  B.b(-5, 5, h - 20, h - 14, -p / 2, zc - r + 1, metal(c2), 0);
};

F.chaudiere = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 10, h - 6, -z, z - 1.5, laque(c1), 2);
  B.b(-x + 3, x - 3, 14, 24, z - 2, z - 0.8, laque(c2), 0.6);
  B.b(-6, 6, 17, 22, z - 1, z - 0.4, lum('#7fd4ff'), 0);
  for (const s of [-1, 1]) B.cz(s * 11, 19, z - 1.5, z, 2.4, metal(INOX), 12);
  for (const a0 of [-14, -5, 5, 14]) B.c(a0, 0, 11, -2, 1.3, metal('#b87333'));
  B.c(0, h - 7, h, -z + 10, 6, metal(INOX));
};

F.pac = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1), r = Math.min(h * 0.38, l * 0.28);
  for (const s of [-1, 1]) B.b(s * x * 0.65 - 4, s * x * 0.65 + 4, 0, 5, -z, z - 1, metal(c2), 0.5);
  B.b(-x, x, 5, h, -z, z - 3, m, 2);
  const cx = -x + r + 6, cy = 5 + (h - 5) / 2;
  B.cz(cx, cy, z - 3.2, z - 2.6, r, laque('#22252a'), 32);
  for (let i = 1; i <= 3; i++) B.tor(cx, cy, z - 1.2, r * i / 3, 0.5, metal(INOX), 'xy');
  for (let i = 0; i < 4; i++) {
    const an = i * Math.PI / 4;
    B.t([cx - Math.cos(an) * r, cy - Math.sin(an) * r, z - 0.6], [cx + Math.cos(an) * r, cy + Math.sin(an) * r, z - 0.6], 0.5, metal(INOX), 6);
  }
  B.cz(cx, cy, z - 2, z, 4, laque(c2), 16);
  for (let y = 16; y < h - 10; y += 7) B.b(x * 0.45, x - 6, y, y + 2, z - 3, z - 2.4, laque(c2), 0);
};

F.clim = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.b(-x, x, 5, h, -z, z - 1, m, 6);
  B.b(-x + 2, x - 2, h * 0.36, h - 3, z - 3, z, m, 1.4);
  B.b(-x + 6, x - 6, 2, 8, -z + 4, z - 3, laque(c2), 1);
  const v = B.b(-x + 8, x - 8, 0.6, 2.4, z - 9, z - 1, m, 0.6);
  v.rotation.x = 0.3;
  B.b(x * 0.55, x * 0.75, h * 0.42, h * 0.5, z - 0.3, z, lum('#7fd4ff'), 0);
  B.b(-1, 1, 0, 0.6, 0, 2, laque(c2), 0);
};

F.tableauElec = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h, -z, z - 2, laque(c1), 1);
  B.b(-x + 2, x - 2, 3, h - 3, z - 2, z - 1.4, laque('#d9dbdc'), 0.3);
  const n = 3, w = (l - 10) / 9;
  for (let k = 0; k < n; k++) {
    const y = 8 + k * (h - 16) / n;
    B.b(-x + 4, x - 4, y + 3, y + 8, z - 1.6, z - 1, metal(INOX), 0);
    for (let i = 0; i < 9; i++) if ((i + k * 2) % 8 !== 7) {
      B.b(-x + 5 + i * w, -x + 5 + i * w + w * 0.85, y, y + 11, z - 1.5, z - 0.6, laque(CERAM), 0);
      B.b(-x + 5 + i * w + w * 0.2, -x + 5 + i * w + w * 0.65, y + 5, y + 8, z - 0.6, z, laque(i ? c2 : '#c0392b'), 0);
    }
  }
};

const plaqueMur = (B, l, p, h, c) => B.b(-l / 2, l / 2, 0, h, -p / 2, p / 2 - p * 0.3, laque(c), 0.6);
F.prise = (B, l, p, h, c1, c2, o) => {
  plaqueMur(B, l, p, h, c1);
  const n = o.n || 1, w = l / n, z = p / 2, r = Math.min(w, h) * 0.33;
  for (let i = 0; i < n; i++) {
    const cx = -l / 2 + w * (i + 0.5);
    B.cz(cx, h / 2, z - p * 0.3, z - 0.15, r, laque('#e4e2dc'), 20);
    for (const s of [-1, 1]) B.cz(cx + s * r * 0.45, h / 2, z - 0.2, z, r * 0.16, laque(c2), 8);
    B.cz(cx, h / 2 + r * 0.5, z - 0.2, z, r * 0.13, metal(INOX), 8);
  }
};
F.interrupteur = (B, l, p, h, c1, c2, o) => {
  plaqueMur(B, l, p, h, c1);
  const n = o.n || 1, w = l * 0.7 / n, z = p / 2;
  for (let i = 0; i < n; i++) {
    const a0 = -l * 0.35 + i * w;
    B.b(a0 + 0.1, a0 + w - 0.1, h * 0.15, h * 0.85, z - p * 0.3, z, laque(c2), 0);
    B.b(a0 + w * 0.3, a0 + w * 0.7, h * 0.22, h * 0.26, z - 0.1, z + 0.01, laque('#8f938f'), 0);
  }
};
F.rj45 = (B, l, p, h, c1, c2) => {
  plaqueMur(B, l, p, h, c1);
  const z = p / 2;
  B.b(-l * 0.2, l * 0.2, h * 0.3, h * 0.64, z - p * 0.3, z - 0.2, laque(c2), 0);
  B.b(-l * 0.09, l * 0.09, h * 0.64, h * 0.72, z - p * 0.3, z - 0.2, laque(c2), 0);
  B.b(-l * 0.25, l * 0.25, h * 0.79, h * 0.85, z - p * 0.3, z, laque('#2f7fc1'), 0);
};
F.priseTv = (B, l, p, h, c1, c2) => {
  plaqueMur(B, l, p, h, c1);
  const z = p / 2;
  B.cz(0, h / 2, z - p * 0.3, z, h * 0.17, metal(c2), 16);
  B.tor(0, h / 2, z - p * 0.3, h * 0.26, 0.25, metal(c2), 'xy');
};
F.thermostat = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h, -z, z - 0.8, laque(c1), 1);
  B.b(-x * 0.75, x * 0.3, h * 0.25, h * 0.8, z - 0.9, z - 0.5, lum(c2), 0);
  B.cz(x * 0.64, h * 0.52, z - 0.8, z, Math.min(2.2, x * 0.28), metal(INOX), 20);
};
F.interphone = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h, -z, z - 1, laque(c1), 1.2);
  B.b(-x + 1.5, x - 1.5, h * 0.42, h - 2, z - 1.1, z - 0.6, brillant(c2), 0);
  for (let i = -1; i <= 1; i++) B.cz(i * 3.5, h * 0.18, z - 1, z, 1.3, metal(INOX), 12);
};
F.box = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0.8, h, -z, z - 0.5, laque(c1), 2);
  B.pieds(x - 3, z - 3, 1, 0.8, laque(c1));
  for (let i = 0; i < 4; i++) B.b(-5 + i * 3, -4 + i * 3, h * 0.45, h * 0.58, z - 0.6, z, lum(c2), 0);
};
F.compteur = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h, -z, -z + p * 0.3, laque('#e6e6e2'), 0.8);
  B.b(-x + 2, x - 2, 3, h - 3, -z + p * 0.3, z - 1, laque(c1), 3);
  B.b(-x + 5, x - 5, h * 0.55, h * 0.78, z - 1.2, z - 0.7, lum('#9fd8a0'), 0);
  for (const s of [-1, 1]) B.cz(s * 3.5, h * 0.32, z - 1, z, 1.8, laque(c2), 12);
};
F.detecteur = (B, l, p, h, c1, c2) => {
  B.ce(0, h * 0.55, h, 0, l / 2, p / 2, laque(c1), 32);
  B.ce(0, h * 0.2, h * 0.55, 0, l * 0.4, p * 0.4, laque(ton(c1, -0.08)), 32);
  B.ce(0, 0, h * 0.2, 0, l * 0.22, p * 0.22, laque(c1));
  B.tor(0, h * 0.5, 0, l * 0.42, 0.25, laque('#9a9d9f'), 'xz', 1, p / l);
  B.s(l * 0.28, h * 0.3, 0, 0.6, 0.6, 0.6, lum(c2), 8);
};
F.vmc = (B, l, p, h, c1, c2) => {
  B.ce(0, h * 0.6, h, 0, l / 2, p / 2, laque(c1), 32);
  B.tor(0, h * 0.5, 0, l * 0.4, h * 0.14, laque(c1), 'xz', 1, p / l);
  B.ce(0, h * 0.5, h * 0.62, 0, l * 0.36, p * 0.36, laque(c2));
  B.ce(0, 0, h * 0.3, 0, l * 0.27, p * 0.27, laque(c1), 32);
  B.c(0, h * 0.2, h * 0.6, 0, 1, laque(c1));
};
F.caissonVmc = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, r = Math.min(8, h * 0.3);
  B.b(-x + 9, x - 9, 0, h - 4, -z + 9, z - 9, laque(c1), 3);
  for (const s of [-1, 1]) {
    B.cx(s > 0 ? x - 10 : -x, s > 0 ? x : -x + 10, h * 0.45, 0, r, metal(c2), 20);
    B.cz(-x * 0.32, h * 0.45, s > 0 ? z - 10 : -z, s > 0 ? z : -z + 10, r * 0.75, metal(c2), 20);
    B.cz(x * 0.32, h * 0.45, s > 0 ? z - 10 : -z, s > 0 ? z : -z + 10, r * 0.75, metal(c2), 20);
  }
  B.c(0, h - 5, h, 0, 9, metal(c2));
};
F.grille = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 0, h, -z, z - 1.5, laque(c2), 0.3);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 1.5 : 0), s * x + (s < 0 ? 1.5 : 0), 0, h, z - 1.5, z, laque(c1), 0);
  for (let i = 0; i <= 5; i++) B.b(-x + 1.5, x - 1.5, i * (h - 1.4) / 5, i * (h - 1.4) / 5 + 1.4, z - 1.5, z, laque(c1), 0);
};

/* ----- extérieur ----- */
F.arbre = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, t = bois(c2);
  B.c(0, 0, h * 0.5, 0, l * 0.055, t, l * 0.035, 10);
  for (const [a0, b0] of [[-0.45, 0.1], [0.4, -0.2], [0.1, 0.42]]) B.t([0, h * 0.34, 0], [a0 * x, h * 0.58, b0 * z], l * 0.018, t);
  const boules = [[0, 0.74, 0, 0.7, 0.26, 0], [-0.5, 0.62, 0.1, 0.5, 0.18, -0.12], [0.5, 0.64, -0.1, 0.5, 0.19, 0.1],
    [0.05, 0.6, 0.5, 0.5, 0.17, 0.05], [-0.1, 0.63, -0.5, 0.5, 0.18, -0.05], [0, 0.86, 0, 0.45, 0.14, 0.18]];
  for (const [a0, y, b0, r, ry, k] of boules) B.feuillage(a0 * x, y * h, b0 * z, r * x, ry * h, r * z, vert(ton(c1, k)));
  if (o.fruits) for (let i = 0; i < 14; i++) {
    const an = i * 2.4, k = 0.55 + (i % 3) * 0.14;
    B.s(Math.sin(an) * x * k * 1.05, h * (0.55 + (i % 5) * 0.06), Math.cos(an) * z * k * 1.05, 5, 5, 5, laque('#d9452f'), 8);
  }
};

F.sapin = (B, l, p, h, c1, c2) => {
  B.c(0, 0, h * 0.16, 0, l * 0.07, bois(c2), l * 0.06, 8);
  for (let i = 0; i < 5; i++) {
    const y0 = h * (0.12 + i * 0.16), r = l / 2 * (1 - i * 0.165);
    const o = B.c(0, y0, Math.min(h, y0 + h * 0.3), 0, r, vert(ton(c1, i * 0.05)), 0.5, 12);
    o.scale.z = p / l;
  }
  B.c(0, h * 0.9, h, 0, l * 0.06, vert(ton(c1, 0.25)), 0.2, 8);
};

F.haie = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x + 3, x - 3, 6, h - 10, -z + 7, z - 7, vert(ton(c1, -0.15)), 10);
  const n = Math.max(3, Math.round(l / 34)), w = l / n, r = w * 0.66;
  for (let i = 0; i < n; i++) {
    const cx = Math.max(-x + r, Math.min(x - r, -x + w * (i + 0.5)));
    B.feuillage(cx, h * 0.76, 0, r, h * 0.24, z, vert(ton(c1, (i % 3 - 1) * 0.08)));
    B.feuillage(cx, h * 0.42, 0, r, h * 0.3, z, vert(ton(c1, ((i + 1) % 3 - 1) * 0.08)));
    B.c(cx, 0, 14, 0, 2.5, bois(c2));
  }
};

F.buisson = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  for (const [a0, y, b0, r, k] of [[0, 0.6, 0, 0.66, 0], [-0.45, 0.4, 0.2, 0.55, -0.1], [0.45, 0.42, -0.2, 0.55, 0.1], [0.1, 0.38, 0.45, 0.55, 0.05], [-0.1, 0.38, -0.45, 0.55, -0.05]])
    B.feuillage(a0 * x, y * h, b0 * z, r * x, h * 0.4, r * z, vert(ton(c1, k)));
  for (let i = 0; i < 12; i++) {
    const an = i * 2.4, k = 0.42 + (i % 3) * 0.13;
    B.feuillage(Math.sin(an) * x * k, h * (0.66 + (i % 4) * 0.075), Math.cos(an) * z * k, 4.5, 4.5, 4.5, tissu(c2), 0);
  }
};

F.massif = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.ce(0, 0, 6, 0, x, z, tissu('#6b4a32'), 24);
  const fl = [c2, '#f2d24b', '#f4f0ea', '#8d6cc4'];
  let k = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const cx = -x * 0.68 + i * x * 0.34, cz = (j ? 1 : -1) * z * 0.34 + (i % 2 ? 4 : -4);
    B.feuillage(cx, h * 0.34, cz, x * 0.2, h * 0.3, z * 0.36, vert(ton(c1, (i % 3 - 1) * 0.1)), 0);
    B.feuillage(cx + 3, h - 5, cz, 6, 5, 6, tissu(fl[k % 4]), 0);
    B.feuillage(cx - 9, h * 0.68, cz + 6, 4.5, 4, 4.5, tissu(fl[(k + 1) % 4]), 0);
    k++;
  }
};

F.salonJardin = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c2), t = tissu(c1);
  const siege = (cx, cz, w, ry) => {
    const g = new THREE.Group(), S = outils(g), a0 = w / 2;
    S.pieds(a0 - 5, 33, 10, 2, m);
    S.b(-a0, a0, 9, 26, -38, 38, m, 3);
    S.b(-a0, a0, 26, h, -38, -26, m, 3);
    for (const s of [-1, 1]) S.b(s * a0 - (s > 0 ? 9 : 0), s * a0 + (s < 0 ? 9 : 0), 25, 56, -38, 38, m, 3);
    const n = w > 100 ? 3 : 1, cw = (w - 18) / n;
    for (let i = 0; i < n; i++) {
      S.b(-a0 + 9 + i * cw + 0.3, -a0 + 9 + (i + 1) * cw - 0.3, 26, 40, -26, 37, t, 4);
      S.b(-a0 + 9 + i * cw + 1, -a0 + 9 + (i + 1) * cw - 1, 40, h - 3, -28, -15, t, 5);
    }
    g.position.set(cx * U, 0, cz * U);
    g.rotation.y = ry;
    B.g.add(g);
  };
  siege(0, -z + 38, Math.min(l - 10, 190), 0);
  const fw = Math.min(74, p - 84);
  siege(-x + 38, z - fw / 2, fw, Math.PI / 2);
  siege(x - 38, z - fw / 2, fw, -Math.PI / 2);
  const tw = Math.max(20, x - 80), zc = z - fw / 2;
  B.b(-tw, tw, 34, 38, zc - 28, zc + 28, bois(CHENE), 1);
  B.pieds(tw - 4, 22, 1, 1.5, m);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.c(sx * (tw - 4), 0, 34, zc + sz * 22, 2, m);
};

F.piquenique = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, w = bois(c1), s = bois(c2);
  for (let i = 0; i < 4; i++) B.b(-x, x, h - 4, h, -34 + i * 17.3, -34 + i * 17.3 + 16, w, 0.6);
  for (const sz of [-1, 1]) B.b(-x, x, 42, 46, sz > 0 ? z - 27 : -z, sz > 0 ? z : -z + 27, w, 0.8);
  for (const sx of [-1, 1]) {
    const cx = sx * (x - 20);
    B.t([cx, 2, -z + 22], [cx, h - 5, -22], 3.2, s);
    B.t([cx, 2, z - 22], [cx, h - 5, 22], 3.2, s);
    B.b(cx - 3, cx + 3, 37, 42, -z + 4, z - 4, s, 0.8);
    B.b(cx - 3, cx + 3, h - 8, h - 4, -32, 32, s, 0.8);
  }
};

F.transat = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, w = bois(c2), t = tissu(c1);
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 5 : 0), s * x + (s < 0 ? 5 : 0), 24, 30, -z, z, w, 1.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * (x - 5) - 2.5, sx * (x - 5) + 2.5, 0, 25, sz * (z - 12) - 2.5, sz * (z - 12) + 2.5, w, 1);
  B.b(-x + 5, x - 5, 28, 36, -z * 0.3, z - 2, t, 3.5);
  const an = 0.75, lg = p * 0.36, z0 = -z * 0.3, y0 = 32;
  const zm = z0 - Math.cos(an) * lg / 2, ym = y0 + Math.sin(an) * lg / 2;
  const d = B.b(-x + 5, x - 5, ym - 4, ym + 4, zm - lg / 2, zm + lg / 2, t, 3.5);
  d.rotation.x = an;
  const ze = z0 - Math.cos(an) * (lg - 8), ye = y0 + Math.sin(an) * (lg - 8);
  const c = B.cx(-x * 0.55, x * 0.55, ye + 4, ze + 4, 6, tissu(TERRE));
  c.scale.set(1, 1, 1);
  B.t([x - 8, 28, -z + 14], [x - 8, ye - 5, ze - 2], 1.5, w);
  B.t([-x + 8, 28, -z + 14], [-x + 8, ye - 5, ze - 2], 1.5, w);
  B.cx(-x, x, 8, -z + 12, 8, laque(NOIR), 16);
};

F.parasol = (B, l, p, h, c1, c2) => {
  const r = l / 2, sz = p / l;
  B.ce(0, 0, 9, 0, 28, 28, cer('#77797b'));
  B.c(0, 8, h - 6, 0, 2.4, bois(c2));
  const toileM = mat('facettes', c1);
  B.l(0, 0, [[r, h - 48], [r * 0.6, h - 24], [2, h - 6]], toileM, 1, sz, 8);
  B.l(0, 0, [[r, h - 56], [r, h - 48]], toileM, 1, sz, 8);
  for (let i = 0; i < 8; i++) {
    const an = i * Math.PI / 4;
    B.t([0, h - 40, 0], [Math.sin(an) * r * 0.66, h - 29, Math.cos(an) * r * 0.66 * sz], 0.8, bois(c2), 6);
  }
  B.s(0, h - 3, 0, 3, 3, 3, bois(c2), 10);
};

F.barbecue = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1), w = x * 0.6;
  for (const sx of [-1, 1]) {
    B.b(sx * w - 2, sx * w + 2, 8, 80, -z * 0.55 - 2, -z * 0.55 + 2, m, 0.5);
    B.b(sx * w - 2, sx * w + 2, 8, 80, z * 0.55 - 2, z * 0.55 + 2, m, 0.5);
    B.cx(sx * w - 3, sx * w + 3, 8, z * 0.55, 8, laque(NOIR), 16);
    B.cz(sx * w, 4, -z * 0.55 - 3, -z * 0.55 + 3, 4, laque(NOIR), 10);
    B.b(sx > 0 ? w : -x, sx > 0 ? x : -w, 80, 83, -z * 0.65, z * 0.65, metal(c2), 0.8);
  }
  B.b(-w, w, 24, 27, -z * 0.6, z * 0.6, m);
  B.b(-w, w, 68, 85, -z * 0.8, z * 0.8, m, 5);
  const c = B.cx(-w, w, 85, 0, 1, m, 24);
  c.scale.set(h - 85, 1, z * 0.8);
  B.cx(-w * 0.6, w * 0.6, 93, z - 2, 2, metal(c2));
  for (const s of [-1, 1]) B.t([s * w * 0.55, 93, z - 3], [s * w * 0.55, 95, z * 0.62], 1, metal(c2), 6);
  for (let i = -2; i <= 2; i++) B.cz(i * w * 0.3, 74, z * 0.8, z * 0.8 + 3, 2.6, metal(c2), 12);
  B.c(-w * 0.45, h - 4, h, 0, 4, metal(c2));
};

F.piscine = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = cer(c2), b = Math.min(30, l * 0.08);
  B.ext([[-x, -z], [x, -z], [x, z], [-x, z]], h - 6, h, m, [[[-x + b, -z + b], [x - b, -z + b], [x - b, z - b], [-x + b, z - b]]]);
  B.ext([[-x + 3, -z + 3], [x - 3, -z + 3], [x - 3, z - 3], [-x + 3, z - 3]], 0, h - 6, cer(ton(c2, -0.1)), [[[-x + b, -z + b], [x - b, -z + b], [x - b, z - b], [-x + b, z - b]]]);
  B.b(-x + b, x - b, 0, 2, -z + b, z - b, cer(ton(c1, -0.25)), 0);
  B.b(-x + b, x - b, 2, h - 9, -z + b, z - b, eau(c1), 0);
  for (let i = 0; i < 3; i++) B.b(x - b - 28 * (i + 1), x - b - 28 * i, 2, h - 10 - i * 5, -z + b, -z + b + 70, cer(ton(c1, 0.35)), 0);
};

F.piscineRonde = (B, l, p, h, c1, c2) => {
  const x = l / 2, sz = p / l;
  B.l(0, 0, [[x - 5, 0], [x - 5, h - 8], [x - 14, h - 8], [x - 14, 4]], mat('double', c2), 1, sz, 40);
  B.tor(0, h - 7, 0, x - 7, 7, laque(ton(c1, -0.35)), 'xz', 1, sz);
  B.ce(0, 0, 4, 0, x - 10, (x - 10) * sz, cer(ton(c1, -0.2)), 40);
  B.ce(0, 4, h - 16, 0, x - 14, (x - 14) * sz, eau(c1), 40);
  for (let i = 0; i < 8; i++) {
    const an = i * Math.PI / 4;
    B.c(Math.sin(an) * (x - 4), 0, h - 8, Math.cos(an) * (x - 4) * sz, 3, metal(INOX), 3, 8);
  }
};

F.spa = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  const oct = (k) => [[-x * k + 30 * k, -z * k], [x * k - 30 * k, -z * k], [x * k, -z * k + 30 * k], [x * k, z * k - 30 * k], [x * k - 30 * k, z * k], [-x * k + 30 * k, z * k], [-x * k, z * k - 30 * k], [-x * k, -z * k + 30 * k]];
  B.ext(oct(0.97), 0, h - 9, bois(c2));
  B.ext(oct(1), h - 9, h, cer(c1), [oct(0.76)]);
  B.ext(oct(0.76), h - 9, h - 6, eau('#58bcd8'));
  for (const [a0, b0] of [[-0.35, -0.3], [0.3, 0.32], [0.38, -0.25], [-0.2, 0.36], [0.02, 0]])
    B.ce(a0 * x, h - 6, h - 5.6, b0 * z, 11, 11, laque('#dff4fa'), 14);
};

F.abri = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = bois(c1), hm = h * 0.76;
  B.b(-x + 8, x - 8, 0, hm, -z + 8, z - 8, m, 1);
  B.face([[-x + 8, hm], [x - 8, hm], [0, h - 7]], -z + 8, z - 8, m);
  const pente = (h - 4 - hm) / x;
  for (const s of [-1, 1]) B.face([[0, h - 5], [s * x, h - 5 - pente * x], [s * x, h - pente * x], [0, h]], -z, z, laque(c2));
  B.b(-38, 38, 0, hm - 12, z - 8, z - 6, bois(ton(c1, -0.25)), 0.5);
  for (const a0 of [-19, 0, 19]) B.b(a0 - 0.5, a0 + 0.5, 3, hm - 15, z - 6, z - 5.6, bois(ton(c1, -0.45)), 0);
  B.b(24, 30, hm * 0.45, hm * 0.45 + 3, z - 6, z - 4, metal(NOIR), 0.5);
  for (let y = 25; y < hm; y += 28) for (const s of [-1, 1]) B.b(s > 0 ? 40 : -x + 8, s > 0 ? x - 8 : -40, y, y + 1.2, z - 8, z - 7.4, bois(ton(c1, -0.3)), 0);
};

F.pergola = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * x - (sx > 0 ? 12 : 0), sx * x + (sx < 0 ? 12 : 0), 0, h - 6, sz * z - (sz > 0 ? 12 : 0), sz * z + (sz < 0 ? 12 : 0), m, 1);
  for (const s of [-1, 1]) {
    B.b(-x, x, h - 18, h - 4, s > 0 ? z - 10 : -z, s > 0 ? z : -z + 10, m, 0.8);
    B.b(s > 0 ? x - 10 : -x, s > 0 ? x : -x + 10, h - 18, h - 4, -z + 10, z - 10, m, 0.8);
  }
  const n = Math.round(l / 28);
  for (let i = 1; i < n; i++) B.b(-x + i * l / n - 3, -x + i * l / n + 3, h - 6, h, -z, z, bois(c2), 0.8);
};

F.potager = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = bois(c1), hb = h - 18;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * x - (sx > 0 ? 7 : 0), sx * x + (sx < 0 ? 7 : 0), 0, hb + 3, sz * z - (sz > 0 ? 7 : 0), sz * z + (sz < 0 ? 7 : 0), bois(ton(c1, -0.25)), 1);
  for (let k = 0; k < 3; k++) {
    const y0 = 3 + k * (hb - 3) / 3, y1 = y0 + (hb - 3) / 3 - 0.8;
    for (const s of [-1, 1]) {
      B.b(-x + 2, x - 2, y0, y1, s * (z - 3) - 1.5, s * (z - 3) + 1.5, m, 0.5);
      B.b(s * (x - 3) - 1.5, s * (x - 3) + 1.5, y0, y1, -z + 4, z - 4, m, 0.5);
    }
  }
  B.b(-x + 4, x - 4, hb - 8, hb - 2, -z + 4, z - 4, tissu('#5a3d29'), 0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++)
    B.feuillage(-x + l * (i + 0.5) / 4, hb + 5 + ((i + j) % 2) * 3, (j ? 1 : -1) * z * 0.42, l / 11, 9 + ((i + j) % 2) * 3, z * 0.3, vert(ton(c2, ((i + j * 2) % 3 - 1) * 0.15)), 0);
  for (let i = 0; i < 3; i++) B.feuillage(-x * 0.5 + i * x * 0.5, h - 4, -z * 0.42, 4, 4, 4, laque('#d9452f'), 0);
};

F.serre = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1), v = mat('verre', c2), hm = h * 0.72;
  for (const sz of [-z + 2, 0, z - 2]) {
    for (const s of [-1, 1]) { B.b(s > 0 ? x - 4 : -x, s > 0 ? x : -x + 4, 0, hm, sz - 2, sz + 2, m, 0); B.t([s * (x - 2), hm, sz], [0, h - 2, sz], 2, m); }
  }
  for (const s of [-1, 1]) {
    B.b(s > 0 ? x - 4 : -x, s > 0 ? x : -x + 4, 0, 5, -z, z, m, 0);
    B.b(s > 0 ? x - 4 : -x, s > 0 ? x : -x + 4, hm - 3, hm, -z, z, m, 0);
    B.b(s * (x - 2) - 0.4, s * (x - 2) + 0.4, 5, hm - 3, -z + 2, z - 2, v, 0);
    B.face([[0, h - 2], [s * (x - 2), hm], [s * (x - 2), hm + 0.8], [0, h - 1.2]], -z + 2, z - 2, v);
  }
  B.b(-2, 2, h - 4, h, -z, z, m, 0);
  for (const sz of [-z + 2, z - 2]) B.face([[-x + 3, 5], [x - 3, 5], [x - 3, hm], [0, h - 3], [-x + 3, hm]], sz - 0.3, sz + 0.3, v);
  for (const a0 of [-32, 32]) B.b(a0 - 1.5, a0 + 1.5, 0, hm, z - 3, z, m, 0);
  B.b(-x + 8, -x + 55, 0, 30, -z + 8, z - 8, bois(PIN), 1);
  for (let i = 0; i < 4; i++) B.feuillage(-x + 30, 45, -z + p * (i + 0.7) / 4.4, 18, 18, 14, vert(VERT), 0);
};

F.cloture = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  for (const s of [-1, 1]) B.b(s * x - (s > 0 ? 8 : 0), s * x + (s < 0 ? 8 : 0), 0, h, -z, z, bois(c2), 1);
  const n = Math.max(3, Math.round((h - 8) / 16)), e = (h - 10) / n;
  for (let i = 0; i < n; i++) B.b(-x + 7, x - 7, 6 + i * e, 6 + i * e + e - 2.5, -1.2, 1.2, bois(ton(c1, (i % 3 - 1) * 0.06)), 0.6);
};

F.portail = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  for (const s of [-1, 1]) {
    B.b(s * x - (s > 0 ? 10 : 0), s * x + (s < 0 ? 10 : 0), 0, h, -z, z, cer('#d5cfc2'), 1);
    const a0 = s < 0 ? -x + 11 : 1, a1 = s < 0 ? -1 : x - 11;
    for (const y of [8, h * 0.58, h - 18]) B.b(a0, a1, y, y + 6, -2.5, 2.5, m, 0.8);
    for (const xx of [a0, a1 - 5]) B.b(xx, xx + 5, 8, h - 12, -2.5, 2.5, m, 0.8);
    B.b(a0 + 4, a1 - 4, 12, h * 0.58, -0.8, 0.8, m, 0);
    const n = 8;
    for (let i = 1; i < n; i++) B.c(a0 + (a1 - a0) * i / n, h * 0.6, h - 16, 0, 1.2, m, 1.2, 8);
  }
  B.b(-6, -3, h * 0.48, h * 0.55, 2.5, z, metal(c2), 0.6);
};

F.balancoire = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  for (const s of [-1, 1]) {
    for (const sz of [-1, 1]) B.t([s * (x - 4), 2, sz * (z - 4)], [s * (x - 8), h - 6, 0], 4, m);
    B.t([s * (x - 6), h * 0.45, -z * 0.55], [s * (x - 6), h * 0.45, z * 0.55], 2.5, m);
  }
  B.cx(-x + 4, x - 4, h - 5, 0, 5, m);
  for (const [cx, hs] of [[-x * 0.42, 55], [x * 0.42, 48]]) {
    for (const s of [-1, 1]) B.c(cx + s * 19, hs, h - 8, 0, 0.7, metal(INOX), 0.7, 6);
    B.b(cx - 22, cx + 22, hs - 4, hs, -9, 9, laque(c2), 1.6);
  }
};

F.toboggan = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c2), pl = -z + p * 0.34, hp = h - 40;
  for (const s of [-1, 1]) {
    B.t([s * (x - 4), 2, -z + 3], [s * (x - 7), hp, pl - 22], 2.6, m);
    B.t([s * (x - 6), 2, pl], [s * (x - 7), h - 3, pl], 2.6, m);
    B.tube([[s * (x - 6), h - 3, pl], [s * (x - 7), h - 2.6, pl - 12], [s * (x - 7), hp, pl - 22]], 2.4, m, 10);
    B.tube([[s * (x - 3), hp + 14, pl], [s * (x - 3), hp * 0.62, pl + (z - pl) * 0.36], [s * (x - 3), 30, z - 30], [s * (x - 3), 30, z - 3]], 3, laque(c1), 30);
  }
  for (let i = 1; i < 4; i++) {
    const t = i / 4;
    B.cx(-x + 6, x - 6, hp * t, -z + 3 + (pl - 25 + z) * t, 2.4, m);
  }
  B.b(-x + 6, x - 6, hp - 4, hp, pl - 24, pl + 3, laque(c1), 1.5);
  const g = new THREE.BufferGeometry(), pts = [[hp, pl], [hp * 0.6, pl + (z - pl) * 0.36], [20, z - 30], [20, z - 2]], v = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [y0, z0] = pts[i], [y1, z1] = pts[i + 1], w = x - 4;
    for (const [a0, y, b] of [[-w, y0, z0], [-w, y1, z1], [w, y1, z1], [-w, y0, z0], [w, y1, z1], [w, y0, z0]]) v.push(a0 * U, y * U, b * U);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, mat('double', c1));
  o.castShadow = o.receiveShadow = true;
  B.g.add(o);
  for (const s of [-1, 1]) B.c(s * (x - 4), 0, 30, z - 15, 2.4, m);
};

F.trampoline = (B, l, p, h, c1, c2) => {
  const x = l / 2, sz = p / l, r = x - 10, m = metal(INOX), ht = 80;
  B.ce(0, ht - 2, ht, 0, r - 12, (r - 12) * sz, tissu(c1), 40);
  B.tor(0, ht, 0, r - 6, 9, tissu(c2), 'xz', 1, sz);
  const filet = mat('filet', '#1f2428');
  B.l(0, 0, [[r - 4, ht], [r + 2, h - 4]], filet, 1, sz, 32).castShadow = false;
  B.tor(0, h - 3, 0, r + 2, 3, tissu(c2), 'xz', 1, sz);
  for (let i = 0; i < 8; i++) {
    const an = i * Math.PI / 4, s = Math.sin(an), c = Math.cos(an) * sz;
    B.t([s * (r + 5), 0, c * (r + 5)], [s * (r - 6), ht, c * (r - 6)], 3, m);
    B.t([s * (r - 2), ht, c * (r - 2)], [s * (r + 4), h - 3, c * (r + 4)], 2.4, m);
    B.s(s * (r + 4), h - 3, c * (r + 4), 4, 3, 4, tissu(c2), 8);
  }
};

F.bacSable = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = bois(c1);
  for (const s of [-1, 1]) {
    B.b(-x, x, 0, h - 3, s * (z - 6) - 6, s * (z - 6) + 6, m, 1.5);
    B.b(s * (x - 6) - 6, s * (x - 6) + 6, 0, h - 3, -z + 12, z - 12, m, 1.5);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * x - (sx > 0 ? 24 : 0), sx * x + (sx < 0 ? 24 : 0), h - 3, h, sz * z - (sz > 0 ? 24 : 0), sz * z + (sz < 0 ? 24 : 0), bois(ton(c1, -0.2)), 1);
  B.b(-x + 11, x - 11, 0, h - 10, -z + 11, z - 11, tissu(c2), 0);
  B.c(-x * 0.3, h - 10, h - 1, z * 0.2, 8, laque('#d9452f'), 10);
  B.c(x * 0.3, h - 10, h - 4, -z * 0.2, 14, tissu(c2), 3);
};

F.fontaine = (B, l, p, h, c1, c2) => {
  const r = l / 2, sz = p / l, m = cer(c1);
  B.l(0, 0, [[0, 0], [r * 0.9, 0], [r, 28], [r * 0.95, 33], [r * 0.86, 33], [r * 0.82, 14], [0, 14]], m, 1, sz, 36);
  B.ce(0, 14, 27, 0, r * 0.83, r * 0.83 * sz, eau(c2), 36);
  B.l(0, 0, [[12, 14], [8, 30], [7, h * 0.62], [10, h * 0.66], [r * 0.46, h * 0.76], [r * 0.42, h * 0.78], [6, h * 0.72], [0, h * 0.72]], m, 1, sz);
  B.ce(0, h * 0.72, h * 0.76, 0, r * 0.39, r * 0.39 * sz, eau(c2));
  B.c(0, h * 0.72, h - 8, 0, 3, m);
  B.s(0, h - 6, 0, 5, 6, 5, m);
  for (let i = 0; i < 6; i++) {
    const an = i * 1.047, s = Math.sin(an) * r, c = Math.cos(an) * r * sz;
    B.tube([[0, h - 3, 0], [s * 0.3, h - 8, c * 0.3], [s * 0.5, 28, c * 0.5]], 0.5, eau(c2), 12);
  }
};

F.borne = (B, l, p, h, c1, c2) => {
  const rx = l / 2, rz = p / 2;
  B.ce(0, 0, 2, 0, rx, rz, metal(c1));
  B.ce(0, 2, h - 20, 0, rx * 0.62, rz * 0.62, metal(c1));
  B.ce(0, h - 20, h - 6, 0, rx * 0.72, rz * 0.72, lum(c2));
  for (let i = 0; i < 4; i++) {
    const an = i * Math.PI / 2 + Math.PI / 4;
    B.c(Math.sin(an) * rx * 0.74, h - 21, h - 5, Math.cos(an) * rz * 0.74, 0.7, metal(c1));
  }
  B.ce(0, h - 6, h - 2, 0, rx, rz, metal(c1));
  B.ce(0, h - 2, h, 0, rx * 0.6, rz * 0.6, metal(c1));
  B.lum(0, h - 13, 0, '#ffdc98', 0.6, 3);
};

F.cuve = (B, l, p, h, c1, c2) => {
  const r = Math.min(l, p - 6) / 2, m = laque(c1), zc = p / 2 - 6 - r;
  B.l(0, zc, [[0, 0], [r * 0.86, 0], [r * 0.98, h * 0.35], [r, h * 0.6], [r * 0.9, h - 4]], m, l / 2 / r, 1);
  B.ce(0, h - 5, h, zc, l / 2 * 0.94, r * 0.94, laque(ton(c1, -0.2)));
  for (const k of [0.3, 0.68]) { const t = B.tor(0, h * k, zc, r, 0.8, laque(ton(c1, -0.2)), 'xz'); t.scale.x = l / 2 / r; }
  B.cz(0, 15, p / 2 - 8, p / 2 - 1.5, 1.8, metal(LAITON), 10);
  B.c(0, 12, 20, p / 2 - 1.5, 1.5, metal(LAITON), 1.5, 8);
  B.b(-4, 4, h - 14, h - 8, -p / 2, zc - r + 3, laque(c2), 0);
};

F.niche = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = bois(c1), hm = h * 0.62;
  B.pieds(x - 10, z - 12, 6, 3, bois(NOYER));
  B.b(-x + 6, x - 6, 5, hm, -z + 6, z - 8, m, 1);
  B.face([[-x + 6, hm], [x - 6, hm], [0, h - 6]], -z + 6, z - 8, m);
  const pente = (h - 4 - hm) / x;
  for (const s of [-1, 1]) B.face([[0, h - 5], [s * x, h - 5 - pente * x], [s * x, h - pente * x], [0, h]], -z, z, laque(c2));
  const porte = [[-15, 6], [15, 6], [15, 32]];
  for (let i = 1; i < 9; i++) porte.push([15 * Math.cos(i * Math.PI / 9), 32 + 15 * Math.sin(i * Math.PI / 9)]);
  porte.push([-15, 32]);
  B.face(porte, z - 8, z - 7.4, laque('#1d1a18'));
};

/* ----- garage ----- */
function roue(B, x, y, z, r, ep, c = '#c4c8cc') {
  B.cx(x - ep / 2, x + ep / 2, y, z, r, mat('tissu', '#1b1c1f'), 22);
  B.cx(x - ep / 2 - 0.4, x + ep / 2 + 0.4, y, z, r * 0.62, metal(c), 18);
  B.cx(x - ep / 2 - 0.8, x + ep / 2 + 0.8, y, z, r * 0.16, metal('#55585d'), 10);
}
F.voiture = (B, l, p, h, c1, c2, o) => {
  const x = l / 2, z = p / 2, r = h * (o.suv ? 0.215 : 0.21), m = mat('noir', c1);
  const zr = z - p * 0.2;
  for (const sx of [-1, 1]) for (const zz of [-z + p * 0.18, zr]) roue(B, sx * (x - 14), r, zz, r, 21);
  /* carrosserie de profil (z, y) extrudée en largeur */
  const profil = (pts, demi, mt) => {
    const o2 = B.face(pts.map(([zz, yy]) => [zz, yy]), -demi, demi, mt);
    o2.rotation.y = -Math.PI / 2;
    o2.position.set(demi * U, 0, 0);
    return o2;
  };
  const passage = (c, pts) => { for (let i = 0; i <= 8; i++) { const an = Math.PI - i * Math.PI / 8; pts.push([c + Math.cos(an) * (r + 4), r + Math.sin(an) * (r + 4)]); } };
  const bas = [[-z + 2, r * 0.8]];
  passage(-z + p * 0.18, bas);
  passage(zr, bas);
  const ceinture = h * 0.58;
  bas.push([z - 3, r * 0.75], [z, h * 0.34], [z - 6, h * 0.45], [z - p * 0.24, ceinture], [-z + 8, ceinture + 2], [-z, h * 0.45]);
  profil(bas, x - 8, m);
  const av = z - p * 0.27, ar = o.suv ? -z + 14 : -z + p * 0.1;
  profil([[ar - 4, ceinture], [av + 6, ceinture - 1], [av - p * 0.13, h - 5], [ar + p * 0.08, h - 4]], x - 17, brillant('#1d2730'));
  profil([[ar + p * 0.07, h - 5], [av - p * 0.12, h - 6], [av - p * 0.17, h - 0.5], [ar + p * 0.12, h]], x - 16, m);
  for (const zz of [(ar + av) / 2 - p * 0.03]) for (const s of [-1, 1]) B.b(s * (x - 17) - 0.8, s * (x - 17) + 0.8, ceinture, h - 4, zz - 3, zz + 3, m, 0);
  for (const s of [-1, 1]) {
    B.b(s * x - (s > 0 ? 13 : 0), s * x + (s < 0 ? 13 : 0), ceinture - 3, ceinture + 9, av - 12, av - 4, m, 3);
    B.b(s * (x * 0.58) - 14, s * (x * 0.58) + 14, h * 0.36, h * 0.43, z - 5, z - 1, lum('#f4f7e8'), 2);
    B.b(s * (x * 0.62) - 12, s * (x * 0.62) + 12, h * 0.42, h * 0.49, -z + 0.5, -z + 4, lum('#c0241c'), 1.5);
    B.b(s * (x - 8) - 0.6, s * (x - 8) + 0.6, ceinture - 12, ceinture - 9, -8, 6, metal(INOX), 0.4);
  }
  B.b(-x * 0.34, x * 0.34, h * 0.2, h * 0.32, z - 4, z - 0.5, laque(c2), 1.5);
  B.b(-x + 9, x - 9, r * 0.7, r * 1.15, -z + 1, -z + 12, laque(c2), 3);
  B.b(-26, 26, h * 0.29, h * 0.36, -z, -z + 1.5, laque(BLANC), 0.5);
};

F.moto = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, r = 31, m = metal('#8d9196'), noir = laque(c1);
  for (const s of [-1, 1]) {
    B.cx(-6, 6, r, s * (z - r), r, mat('tissu', '#1b1c1f'), 24);
    B.cx(-6.5, 6.5, r, s * (z - r), r * 0.6, m, 18);
    B.cx(-7, 7, r, s * (z - r), r * 0.14, noir, 10);
  }
  for (const s of [-1, 1]) {
    B.t([s * 9, r, z - r], [s * 7, h - 20, z - r - 24], 2.6, m);
    B.t([s * 8, r, -z + r], [s * 8, 46, -8], 3, noir);
  }
  B.b(-12, 12, 28, 58, -22, 24, metal('#4a4d52'), 6);
  B.b(-13, 13, 58, 84, -8, z - r - 16, laque(c2), 11);
  B.b(-11, 11, 64, 76, -z + 38, -2, noir, 5);
  B.b(-9, 9, 62, 74, -z + 14, -z + 44, laque(c2), 5);
  B.cx(-x, x, h - 16, z - r - 26, 1.6, noir);
  for (const s of [-1, 1]) {
    B.cx(s > 0 ? x - 12 : -x, s > 0 ? x : -x + 12, h - 16, z - r - 26, 2.6, mat('tissu', '#151515'));
    B.t([s * x * 0.6, h - 16, z - r - 26], [s * x * 0.78, h - 3, z - r - 28], 0.8, noir);
    B.s(s * x * 0.78, h - 3, z - r - 28, 5, 3, 1.5, noir, 10);
  }
  B.s(0, h - 27, z - r - 14, 10, 10, 9, noir);
  B.s(0, h - 27, z - r - 7, 7, 7, 3, lum('#f4f1d8'), 12);
  B.cz(12, 30, -z + 6, -8, 5, m, 14);
  B.b(-8, 8, 58, 64, -z, -z + 18, noir, 2);
  B.b(-5, 5, 59, 63, -z - 0, -z + 1, lum('#c0241c'), 0);
};

F.velo = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, r = 33, m = metal(c1), noir = laque(c2);
  const az = -z + r + 1.5, fz = z - r - 1.5;
  for (const zz of [az, fz]) {
    B.tor(0, r + 2, zz, r, 2, mat('tissu', '#1b1c1f'), 'yz');
    B.tor(0, r + 2, zz, r - 2.6, 0.7, metal(INOX), 'yz');
    for (let i = 0; i < 6; i++) {
      const an = i * Math.PI / 6;
      B.t([0, r + 2 - Math.sin(an) * (r - 3), zz - Math.cos(an) * (r - 3)], [0, r + 2 + Math.sin(an) * (r - 3), zz + Math.cos(an) * (r - 3)], 0.2, metal(INOX), 4);
    }
    B.cx(-4, 4, r + 2, zz, 2, noir, 8);
  }
  const ped = [0, 30, -8], selle = [0, h - 24, -z + p * 0.34], dir = [0, h - 24, fz - 14];
  B.t(ped, selle, 1.8, m); B.t(ped, dir, 2, m); B.t(selle, dir, 1.6, m);
  B.t(ped, [0, r + 2, az], 1.4, m); B.t(selle, [0, r + 2, az], 1.2, m);
  B.t([0, r + 2, fz], [0, h - 12, fz - 18], 1.6, m);
  B.t(selle, [0, h - 14, -z + p * 0.33], 1.2, metal(INOX));
  B.b(-6, 6, h - 16, h - 11, -z + p * 0.27, -z + p * 0.44, noir, 2);
  B.t([0, h - 12, fz - 18], [0, h - 2, fz - 14], 1.3, metal(INOX));
  B.cx(-x, x, h - 2, fz - 14, 1.3, metal(INOX));
  for (const s of [-1, 1]) {
    B.cx(s > 0 ? x - 10 : -x, s > 0 ? x : -x + 10, h - 2, fz - 14, 2, noir);
    B.t(ped, [s * 9, 30 - s * 13, -8 + s * 9], 1, noir);
    B.b(s * 11 - 5, s * 11 + 5, 30 - s * 13 - 1.5, 30 - s * 13 + 1.5, -8 + s * 9 - 4, -8 + s * 9 + 4, noir, 0.5);
  }
  B.cx(-3, 3, 30, -8, 9, metal('#4a4d52'), 20);
};

F.etabli = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, ht = 90, m = metal(c2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * (x - 4) - 3, sx * (x - 4) + 3, 0, ht - 6, sz * (z - 6) - 3, sz * (z - 6) + 3, m, 0.6);
  B.b(-x, x, ht - 6, ht, -z, z, bois(c1), 1);
  B.b(-x + 4, x - 4, 22, 26, -z + 4, z - 6, bois(c1), 0.5);
  B.b(-x, x, ht, h, -z, -z + 3, bois(ton(c1, 0.15)), 0.5);
  const zf = -z + 3;
  B.b(-x * 0.8, -x * 0.8 + 4, h - 45, h - 15, zf, zf + 2, bois(NOYER), 1);
  B.b(-x * 0.8 - 5, -x * 0.8 + 9, h - 17, h - 10, zf, zf + 4, metal('#55585c'), 1);
  B.face([[-x * 0.55, h - 12], [-x * 0.1, h - 18], [-x * 0.1, h - 26], [-x * 0.55, h - 22]], zf, zf + 0.8, metal(INOX));
  B.b(-x * 0.11, -x * 0.11 + 14, h - 27, h - 14, zf, zf + 3, bois('#b5352c'), 3);
  for (let i = 0; i < 5; i++) {
    const cx = x * 0.15 + i * x * 0.14;
    B.c(cx, h - 40, h - 14, zf + 1.5, 0.7, metal(INOX), 0.7, 6);
    B.c(cx, h - 24, h - 12, zf + 1.5, 2, laque(i % 2 ? '#d9a441' : '#2f5c85'), 2, 8);
  }
  B.b(x - 36, x - 16, ht, ht + 12, z - 24, z - 6, metal('#45628a'), 2);
  B.b(x - 36, x - 16, ht + 5, ht + 14, z - 6, z - 2, metal('#45628a'), 1);
  B.cx(x - 42, x - 10, ht + 4, z - 1, 0.9, metal(INOX), 8);
  B.b(-x * 0.7, -x * 0.3, ht, ht + 16, -4, 18, laque('#b5352c'), 2);
};

F.servante = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cx(sx * (x - 8) - 2.5, sx * (x - 8) + 2.5, 5, sz * (z - 8), 5, laque(c2), 12);
  B.b(-x + 2, x - 2, 10, h - 5, -z, z - 4, laque(c1), 1);
  B.facades(-x + 4, x - 4, 12, h - 7, z - 4, laque(c1), metal(INOX), { tiroirs: 5 });
  B.b(-x, x, h - 5, h, -z, z - 1, laque(c2), 1.5);
  B.cz(x - 1, h - 12, -z + 8, z - 10, 1, metal(INOX), 8);
};

F.rayonnage = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = metal(c1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(sx * x - (sx > 0 ? 4 : 0), sx * x + (sx < 0 ? 4 : 0), 0, h, sz * z - (sz > 0 ? 4 : 0), sz * z + (sz < 0 ? 4 : 0), m, 0.4);
  const n = 4, e = (h - 14) / (n - 1);
  const teintes = [c2, '#8fa0ad', ton(c2, -0.2), '#b5352c', '#3d6655'];
  for (let k = 0; k < n; k++) {
    const y = 8 + k * e;
    B.b(-x, x, y, y + 3, -z, z, m, 0.3);
    if (k < n - 1) for (let i = 0; i < 3; i++) if ((i + k) % 4 !== 3) {
      const w = l / 3, a0 = -x + i * w;
      B.b(a0 + 5, a0 + w - 5 - ((i + k) % 3) * 4, y + 3, y + 3 + Math.min(e - 8, 24 + ((i * 2 + k) % 3) * 7), -z + 5, z - 4, tissu(teintes[(i + k * 2) % 5]), 1.5);
    }
  }
};

F.pneus = (B, l, p, h) => {
  const r = l / 2, e = h / 4, t = e * 0.48;
  for (let i = 0; i < 4; i++) {
    const y = i * e + e / 2;
    B.l(0, 0, [[r * 0.6, y - t], [r - 4, y - t], [r, y - t * 0.5], [r, y + t * 0.5], [r - 4, y + t], [r * 0.6, y + t], [r * 0.6, y - t]], mat('tissu', i % 2 ? '#1b1c1f' : '#232427'), 1, p / l, 28);
  }
  B.ce(0, 0, h - 8, 0, r * 0.5, p * 0.25, metal(INOX));
};

F.tondeuse = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, rc = Math.min(75, p * 0.55);
  for (const s of [-1, 1]) for (const [zz, r] of [[z - 10, 10], [z - rc + 14, 13]]) roue(B, s * (x - 4), r, zz, r, 7);
  B.b(-x + 8, x - 8, 9, 28, z - rc, z, laque(c1), 7);
  B.c(0, 27, 40, z - rc * 0.45, 13, laque(c2), 11);
  B.c(0, 40, 46, z - rc * 0.45, 6, laque(c2));
  for (const s of [-1, 1]) B.t([s * (x - 9), 24, z - rc + 8], [s * (x - 6), h - 2, -z + 3], 1.4, metal(INOX));
  B.cx(-x + 4, x - 4, h - 2, -z + 3, 2, laque(c2));
  B.b(-x + 10, x - 10, 16, 40, z - rc - 24, z - rc + 3, tissu('#2b2d30'), 5);
};

F.borneRecharge = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2;
  B.b(-x, x, 10, h, -z, z - 3, laque(c1), 4);
  B.b(-x * 0.55, x * 0.55, h - 9, h - 6, z - 3.2, z - 2.6, lum(c2), 0);
  B.tor(0, 17, z - 2, 8, 1.2, laque(NOIR), 'xy');
  B.b(-3.5, 3.5, 22, 30, z - 4, z, laque(NOIR), 1.5);
  B.tube([[0, 11, -2], [-4, 3, 0], [3, 2, 1], [6, 11, 1]], 1, laque(NOIR), 16);
};

F.congelateur = (B, l, p, h, c1, c2) => {
  const x = l / 2, z = p / 2, m = laque(c1);
  B.pieds(x - 6, z - 8, 3, 2.4, laque(c2));
  B.b(-x, x, 2.5, h - 9, -z, z - 3, m, 2);
  B.b(-x, x, h - 8.4, h, -z, z - 2, m, 3);
  B.b(-12, 12, h - 12, h - 8, z - 3, z, metal(c2), 1);
  B.b(x - 18, x - 8, 12, 17, z - 3.2, z - 2.6, lum('#7fd4ff'), 0);
};

/* ================= construction ================= */
/* une seule pièce par matière : beaucoup moins d'appels de dessin sur téléphone */
function fusionner(racine) {
  racine.updateMatrixWorld(true);
  const lots = new Map();
  racine.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const nom of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(nom)) g.deleteAttribute(nom);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    if (!lots.has(o.material)) lots.set(o.material, []);
    lots.get(o.material).push(g);
    o.geometry.dispose();
  });
  racine.clear();
  for (const [m, liste] of lots) {
    const o = new THREE.Mesh(liste.length > 1 ? mergeGeometries(liste) : liste[0], m);
    o.castShadow = o.receiveShadow = !m.transparent;
    racine.add(o);
  }
}
const boite = new THREE.Box3();

export function construireMeuble(m) {
  const d = PAR_ID.get(m.type);
  const l = +(m.l || d?.l || 60), p = +(m.p || d?.p || 60), h = +(m.h || d?.h || 60);
  const c1 = m.c1 || d?.c1 || '#b8b2a8', c2 = m.c2 || d?.c2 || '#55585c';
  const groupe = new THREE.Group(), dedans = new THREE.Group();
  groupe.name = m.type || 'meuble';
  groupe.add(dedans);
  const B = outils(dedans);
  if (d && F[d.forme]) F[d.forme](B, l, p, h, c1, c2, d.opt);
  else B.b(-l / 2, l / 2, 0, h, -p / 2, p / 2, laque(c1), 2);

  fusionner(dedans);
  /* ajustement exact à la boîte demandée (petits dépassements de courbes) */
  dedans.updateMatrixWorld(true);
  boite.setFromObject(dedans, true);
  const t = [l * U, h * U, p * U];
  const min = [boite.min.x, boite.min.y, boite.min.z], max = [boite.max.x, boite.max.y, boite.max.z];
  const cible = [-t[0] / 2, 0, -t[2] / 2];
  const ech = [0, 1, 2].map(i => t[i] / Math.max(max[i] - min[i], 1e-5));
  const dec = [0, 1, 2].map(i => cible[i] - min[i] * ech[i]);
  dedans.scale.set(...ech);
  dedans.position.set(...dec);
  groupe.userData.ecart = Math.max(...[0, 1, 2].map(i => Math.max(Math.abs(min[i] - cible[i]), Math.abs(max[i] - cible[i] - t[i])))) / U;
  const lu = dedans.userData.lumiere;
  if (lu) groupe.userData.lumiere = { ...lu, x: lu.x * ech[0] + dec[0], y: lu.y * ech[1] + dec[1], z: lu.z * ech[2] + dec[2] };
  delete dedans.userData.lumiere;
  return groupe;
}

/* ================= symboles de plan ================= */
function crayon(ctx, m) {
  const trait = m.trait || '#333', ep = m.ep || 1.2;
  ctx.strokeStyle = trait; ctx.lineWidth = ep; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const fin = () => { if (m.remplissage) { ctx.fillStyle = m.remplissage; ctx.fill(); } ctx.stroke(); };
  const S = {
    ep, trait,
    r(x0, y0, x1, y1, r = 0) {
      ctx.beginPath();
      const w = x1 - x0, h = y1 - y0;
      if (r > 0 && ctx.roundRect) ctx.roundRect(x0, y0, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
      else ctx.rect(x0, y0, w, h);
      fin();
    },
    e(x, y, rx, ry = rx) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2); fin(); },
    p(pts, ferme = true) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (ferme) { ctx.closePath(); fin(); } else ctx.stroke();
    },
    l(x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); },
    a(x, y, r, a0, a1) { ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke(); },
    point(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = trait; ctx.fill(); },
    tirets(f) { ctx.setLineDash([ep * 4, ep * 3]); f(); ctx.setLineDash([]); },
    texte(t, x, y, taille) {
      ctx.fillStyle = trait; ctx.font = `600 ${taille}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t, x, y);
    },
  };
  return S;
}

/* f(S, x, z, o, e) : x, z = demi-largeur et demi-profondeur ; z négatif = dos */
const Y = {};
const assign = (noms, f) => noms.split(' ').forEach(n => { Y[n] = f; });

Y.canape = (S, x, z, o) => {
  const a1 = Math.min(o.n === 1 ? 14 : 20, x * 0.36), d = Math.min(22, z * 0.56);
  S.r(-x, -z, x, z, 8);
  S.r(-x, -z, -x + a1, z, 6); S.r(x - a1, -z, x, z, 6);
  S.r(-x + a1, -z, x - a1, -z + d, 5);
  const n = o.n || 2, w = 2 * (x - a1) / n;
  for (let i = 0; i < n; i++) S.r(-x + a1 + i * w, -z + d, -x + a1 + (i + 1) * w, z, 6);
};
Y.canapeAngle = (S, x, z) => {
  const pr = Math.min(95, z * 1.2, x * 0.9);
  S.p([[-x, -z], [x, -z], [x, z], [x - pr, z], [x - pr, -z + pr], [-x, -z + pr]]);
  S.p([[-x + 18, -z + pr], [-x + 18, -z + 18], [x - 18, -z + 18], [x - 18, z]], false);
  const w = (2 * x - 18 - pr) / 2;
  S.l(-x + 18 + w, -z + 18, -x + 18 + w, -z + pr);
  S.l(x - pr, -z + 18, x - pr, -z + pr);
  S.l(x - pr, -z + pr, x - 18, -z + pr);
};
Y.meridienne = (S, x, z) => { S.r(-x, -z, x, z, 10); S.r(-x + 4, -z + 3, x - 4, -z + 26, 8); S.r(-x, -z, -x + 12, -z + z * 1.1, 4); };
Y.fauteuilBois = (S, x, z) => { S.r(-x + 6, -z + 8, x - 6, z, 8); S.r(-x, -z + 8, -x + 8, z - 3, 3); S.r(x - 8, -z + 8, x, z - 3, 3); S.r(-x + 7, -z, x - 7, -z + 14, 5); };
assign('pouf panier brosse poubelle', (S, x, z) => { S.e(0, 0, x, z); S.e(0, 0, x * 0.7, z * 0.7); });
assign('tableRonde', (S, x, z) => { S.e(0, 0, x, z); });
assign('table piquenique', (S, x, z, o, e) => {
  if (e.forme === 'piquenique') { S.r(-x, -z, x, -z + 27, 2); S.r(-x, z - 27, x, z, 2); S.r(-x, -34, x, 34, 2); for (const k of [-17, 0, 17]) S.l(-x, k, x, k); return; }
  S.r(-x, -z, x, z, 3);
});
function chaisePlan(S, ctx, cx, cz, an, w, d) {
  ctx.save(); ctx.translate(cx, cz); ctx.rotate(an);
  S.r(-w / 2, -d / 2 + 4, w / 2, d / 2, 7); S.r(-w / 2, -d / 2, w / 2, -d / 2 + 6, 3);
  ctx.restore();
}
Y.repas = (S, x, z, o, e, ctx) => {
  const cp = o.petit ? 32 : 46, cw = o.petit ? 30 : 44;
  if (o.n === 2) {
    const tx = Math.max(x - cp * 0.8, 15);
    for (const s of [-1, 1]) chaisePlan(S, ctx, s * (x - cp / 2), 0, -s * Math.PI / 2, Math.min(cw, 2 * z), cp);
    if (o.rond) S.e(0, 0, tx, Math.min(z, tx)); else S.r(-tx, -z, tx, z, 3);
    return;
  }
  if (o.rond) {
    for (const [cx, cz, an] of [[0, -z + cp / 2, 0], [0, z - cp / 2, Math.PI], [-x + cp / 2, 0, -Math.PI / 2], [x - cp / 2, 0, Math.PI / 2]]) chaisePlan(S, ctx, cx, cz, an, cw, cp);
    S.e(0, 0, Math.min(x, z) * 0.62);
    return;
  }
  const bouts = o.n >= 6, cote = bouts ? (o.n - 2) / 2 : o.n / 2, tx = x - (bouts ? cp * 0.62 : 0), tz = z - cp * 0.62;
  for (let i = 0; i < cote; i++) {
    const cx = -tx + 2 * tx * (i + 0.5) / cote;
    chaisePlan(S, ctx, cx, -z + cp / 2, 0, cw, cp); chaisePlan(S, ctx, cx, z - cp / 2, Math.PI, cw, cp);
  }
  if (bouts) for (const s of [-1, 1]) chaisePlan(S, ctx, s * (x - cp / 2), 0, -s * Math.PI / 2, cw, cp);
  S.r(-tx, -tz, tx, tz, 3);
};
assign('chaise chaiseCoque', (S, x, z) => { S.r(-x, -z + 4, x, z, 8); S.r(-x, -z, x, -z + 7, 3); });
Y.tabouret = (S, x, z) => { S.e(0, 0, x, z); S.e(0, 0, x * 0.55, z * 0.55); };
Y.chaiseBureau = (S, x, z) => {
  for (let i = 0; i < 5; i++) { const a0 = i * 1.2566; S.l(0, 0, Math.sin(a0) * x * 0.95, Math.cos(a0) * z * 0.95); }
  S.r(-x * 0.76, -z * 0.6, x * 0.76, z * 0.82, 10);
  S.r(-x * 0.68, -z * 0.95, x * 0.68, -z * 0.66, 5);
  S.r(-x, -z * 0.35, -x * 0.76, z * 0.45, 3); S.r(x * 0.76, -z * 0.35, x, z * 0.45, 3);
};

const meubleBas = (S, x, z, o) => {
  S.r(-x, -z, x, z);
  S.l(-x, z - 3, x, z - 3);
  const n = o.portes || (o.tiroirs ? 1 : 2);
  for (let i = 1; i < n; i++) S.l(-x + 2 * x * i / n, z - 3, -x + 2 * x * i / n, z);
};
assign('meuble vitrine vaisselier chaussures vestiaire pontWc cave aquarium console', (S, x, z, o, e) => {
  meubleBas(S, x, z, e.forme === 'console' ? { portes: 1 } : o);
  if (e.forme === 'aquarium') { S.e(-x * 0.3, 0, 9, 4); S.e(x * 0.35, -z * 0.2, 9, 4); }
  if (e.forme === 'vitrine') S.r(-x + 4, -z + 4, x - 4, z - 4);
});
assign('armoire coulissant', (S, x, z, o, e) => {
  S.r(-x, -z, x, z);
  S.l(-x, -z, x, z - 6); S.l(-x, z - 6, x, -z);
  S.l(-x, z - 6, x, z - 6);
  if (e.forme === 'coulissant') { S.l(-x, z - 3, x * 0.15, z - 3); S.l(-x * 0.15, z - 1, x, z - 1); }
});
assign('dressing penderie', (S, x, z, o, e) => {
  S.r(-x, -z, x, z);
  S.l(-x + 3, 0, e.forme === 'dressing' ? x * 0.24 : x - 3, 0);
  const fin = e.forme === 'dressing' ? x * 0.2 : x - 6;
  for (let a0 = -x + 8; a0 < fin; a0 += 9) S.l(a0, -z * 0.7, a0 + 4, z * 0.7);
  if (e.forme === 'dressing') { S.l(x * 0.24, -z, x * 0.24, z); S.l(x * 0.24, 0, x, 0); }
});
assign('etagere rayonnage', (S, x, z, o) => {
  S.r(-x, -z, x, z);
  const n = o.col || Math.max(2, Math.round(x / 40));
  for (let i = 1; i < n; i++) S.l(-x + 2 * x * i / n, -z, -x + 2 * x * i / n, z);
  S.l(-x, -z + 3, x, -z + 3);
});
Y.tablette = (S, x, z) => { S.tirets(() => S.r(-x, -z, x, z)); };
assign('coffre cartons congelateur', (S, x, z, o, e) => { S.r(-x, -z, x, z, 3); S.r(-x + 5, -z + 5, x - 5, z - 5, 2); if (e.forme === 'cartons') { S.l(-x, -z, x, z); } else S.l(-6, z - 2.5, 6, z - 2.5); });

Y.lit = (S, x, z) => {
  S.r(-x, -z, x, z, 4);
  S.r(-x, -z, x, -z + 7, 2);
  const n = x > 57 ? 2 : 1, w = (2 * x - 14) / n;
  for (let i = 0; i < n; i++) S.r(-x + 10 + i * w, -z + 14, -x + 4 + (i + 1) * w, -z + 44, 9);
  S.l(-x, -z + z * 0.66, x, -z + z * 0.66);
  S.p([[-x, -z + z * 0.66], [-x + x * 0.6, -z + z * 0.66], [-x, -z + z * 0.66 + x * 0.5]]);
  S.l(-x, -z + z * 0.82, x, -z + z * 0.82);
};
Y.superposes = (S, x, z, o) => {
  Y.lit(S, x, z);
  for (const zz of [z * 0.42, z * 0.72]) S.l(x - 16, zz, x, zz);
  for (let k = z * 0.42; k <= z * 0.73; k += z * 0.1) S.l(x - 16, k, x - 16, k);
  S.r(x - 16, z * 0.42, x, z * 0.72);
  for (let i = 1; i < 4; i++) S.l(x - 16 + i * 4, z * 0.42, x - 16 + i * 4, z * 0.72);
};
Y.litBebe = (S, x, z) => { S.r(-x, -z, x, z, 3); S.r(-x + 5, -z + 5, x - 5, z - 5, 5); S.r(-x + 12, -z + 10, x - 12, -z + 32, 7); };
Y.langer = (S, x, z) => { S.r(-x, -z, x, z, 2); S.r(-x + 8, -z + 5, x - 8, z - 5, 9); };
Y.tipi = (S, x, z) => { S.p([[-x, -z], [x, -z], [x, z], [x * 0.35, z], [-x * 0.35, z], [-x, z]]); S.l(-x, -z, x * 0.35, z); S.l(x, -z, -x * 0.35, z); S.l(-x, z, 0, 0); S.l(x, z, 0, 0); };
Y.bascule = (S, x, z) => { S.l(-x + 3, -z, -x + 3, z); S.l(x - 3, -z, x - 3, z); S.r(-8, -z * 0.5, 8, z * 0.4, 6); S.r(-6, z * 0.4, 6, z * 0.82, 5); S.l(-x, z * 0.52, x, z * 0.52); };
assign('banquette', (S, x, z) => { S.r(-x, -z, x, z, 6); S.r(-x + 3, -z + 3, x - 3, z - 3, 5); });
Y.psyche = (S, x, z) => { S.r(-x, -3, x, 3, 1); S.l(-x + 2, -z, -x + 2, z); S.l(x - 2, -z, x - 2, z); };
Y.coiffeuse = (S, x, z) => { S.r(-x, -z, x, z, 2); S.r(-x * 0.55, -z + 1, x * 0.55, -z + 5, 1); S.e(-x * 0.62, 0, 4); S.e(x * 0.6, -2, 5); };
assign('portemanteau parapluies', (S, x, z) => { S.e(0, 0, x, z); for (let i = 0; i < 6; i++) { const a0 = i * 1.047; S.l(0, 0, Math.sin(a0) * x, Math.cos(a0) * z); } });
Y.patere = (S, x, z) => { S.r(-x, -z, x, -z + 3); for (let i = 0; i < 4; i++) { const cx = -x + x * (i + 0.5) / 2; S.l(cx, -z + 3, cx, z); S.point(cx, z - 1.5, 1.5); } };

/* cuisine */
assign('bas', (S, x, z, o) => meubleBas(S, x, z, o));
Y.haut = (S, x, z) => { S.tirets(() => { S.r(-x, -z, x, z); S.l(-x, -z, x, z); }); };
Y.colonne = (S, x, z, o) => { S.r(-x, -z, x, z); S.l(-x, -z, x, z); S.l(x, -z, -x, z); S.texte(o.four ? 'FOUR' : o.frigo ? 'RÉF' : 'COL', 0, 0, Math.min(x * 0.45, 16)); };
Y.angle = (S, x, z) => {
  const pr = Math.min(60, x * 1.4, z * 1.4);
  S.p([[-x, -z], [x, -z], [x, -z + pr], [-x + pr, -z + pr], [-x + pr, z], [-x, z]]);
  S.l(-x, -z, -x + pr, -z + pr);
};
Y.frigo = (S, x, z, o) => {
  S.r(-x, -z, x, z - 6, 2); S.r(-x, z - 6, o.double ? 0 : x, z - 1, 1); if (o.double) S.r(0, z - 6, x, z - 1, 1);
  S.texte('RÉF', 0, -3, Math.min(x * 0.5, 18));
};
Y.evier = (S, x, z, o) => {
  S.r(-x, -z, x, z);
  const n = o.bacs, w = Math.min((2 * x - 16) / n, 46);
  for (let i = 0; i < n; i++) { const a0 = -w * n / 2 + i * w; S.r(a0 + 2, -z + 14, a0 + w - 2, z - 7, 7); S.e(a0 + w / 2, 3, 2.5); }
  S.e(0, -z + 7, 3); S.l(0, -z + 7, 0, -z + 24);
};
function feux(S, x, z) {
  for (const [sx, sz, r] of [[-1, -1, 0.17], [1, -1, 0.13], [-1, 1, 0.13], [1, 1, 0.17]]) {
    S.e(sx * x * 0.46, sz * z * 0.45, Math.min(x, z) * 2 * r);
    S.e(sx * x * 0.46, sz * z * 0.45, Math.min(x, z) * 0.8 * r);
  }
}
assign('plaque cuisiniere', (S, x, z, o, e) => { S.r(-x, -z, x, z); feux(S, x - 2, z - 4); if (e.forme === 'cuisiniere') for (let i = 0; i < 5; i++) S.point(-x + 2 * x * (i + 0.5) / 5, z - 2, 1.4); });
Y.hotte = (S, x, z, o) => { S.tirets(() => { S.r(-x, -z, x, z); const zc = o.ilot ? 0 : -z + 14; S.r(-14, zc - 13, 14, zc + 13); S.l(-x, z, -14, zc + 13); S.l(x, z, 14, zc + 13); }); };
Y.ilot = (S, x, z) => { S.r(-x, -z, x, z, 2); S.tirets(() => S.r(-x + 3, -z + 4, x - 3, z - Math.min(28, z * 0.6))); };
Y.electro = (S, x, z, o) => {
  S.r(-x, -z, x, z, 3); S.l(-x, z - 6, x, z - 6);
  if (o.type === 'vaisselle') { S.texte('LV', 0, -2, x * 0.55); return; }
  S.e(0, -3, x * 0.62, x * 0.62);
  S.texte(o.type === 'linge' ? 'LL' : o.type === 'seche' ? 'SL' : 'LL+SL', 0, -3, x * (o.type === 'colonne' ? 0.3 : 0.45));
};
Y.microondes = (S, x, z) => { S.r(-x, -z, x, z, 2); S.r(-x + 3, -z + 4, x * 0.45, z - 4); S.point(x * 0.74, 0, 2.5); };
Y.cafetiere = (S, x, z) => { S.r(-x, -z, x, z, 3); S.e(0, z - 11, 4.5); };

/* sanitaires */
Y.baignoire = (S, x, z) => { S.r(-x, -z, x, z, 2); S.r(-x + 9, -z + 8, x - 7, z - 8, Math.min(z - 8, 26)); S.e(-x + 17, 0, 3); S.point(-x + 4.5, 0, 2); };
Y.baignoireIlot = (S, x, z) => { S.e(0, 5, x, z - 5); S.e(0, 5, x - 8, z - 12); S.e(-x * 0.6, 5, 3); S.point(0, -z + 4, 3); S.l(0, -z + 4, 0, -z + 18); };
Y.baignoireAngle = (S, x, z, o, e, ctx) => {
  const forme = d => {
    ctx.beginPath(); ctx.moveTo(-x + d, -z + d); ctx.lineTo(x - d, -z + d); ctx.lineTo(x - d, -z + z * 0.9);
    ctx.quadraticCurveTo(x * 0.85 - d, z * 0.85 - d, -x + x * 0.9, z - d); ctx.lineTo(-x + d, z - d); ctx.closePath();
    ctx.stroke();
  };
  S.p([[-x, -z], [x, -z], [x, -z + z * 0.9], [x * 0.7, x * 0.55], [-x + x * 0.9, z], [-x, z]]);
  forme(10); S.point(-x + 9, -z + 9, 3);
};
Y.douche = (S, x, z, o) => {
  S.r(-x, -z, x, z);
  if (o.italienne) { S.r(-x + 8, -z + 6, x - 8, -z + 12); S.l(-x, z - 2, x * 0.2, z - 2); }
  else { S.l(-x, -z, x, z); S.l(x, -z, -x, z); S.e(0, 0, 6); S.l(-x, z - 3, x - 3, z - 3); S.l(x - 3, -z, x - 3, z - 3); }
  S.e(-x + Math.min(35, x * 0.6), -z + Math.min(28, z * 0.6), 9);
};
Y.vasque = (S, x, z, o) => {
  S.r(-x, -z, x, z, 2);
  const w = 2 * x / o.n;
  for (let i = 0; i < o.n; i++) {
    const cx = -x + w * (i + 0.5);
    S.e(cx, 3, Math.min(w * 0.4, 26), z * 0.68); S.e(cx, 3, 2.2); S.l(cx, -z + 3, cx, -z + 14);
  }
};
Y.lavabo = (S, x, z) => { S.r(-x, -z, x, z, Math.min(x, z) * 0.8); S.e(0, 3, x - 7, z - 8); S.e(0, 3, 2.2); S.l(0, -z + 3, 0, -z + 14); };
assign('lavemains', (S, x, z) => { S.r(-x, -z, x, z, 5); S.r(-x + 4, -z + 7, x - 4, z - 4, 6); S.point(0, -z + 3.5, 1.8); });
Y.wc = (S, x, z, o) => {
  const res = o.suspendu ? 12 : 18, rz = o.suspendu ? z - 6 : (2 * z - res + 6) / 2, cz = o.suspendu ? -z + 12 + rz : z - rz, rx = Math.min(18.5, x);
  S.e(0, cz, rx, rz);
  S.e(0, cz + rz * 0.12, rx * 0.62, rz * 0.66);
  S.r(-x, -z, x, -z + res, o.suspendu ? 1 : 4);
};
Y.bidet = (S, x, z) => { S.e(0, 0, x, z); S.e(0, 4, x * 0.66, z * 0.62); S.point(0, -z + 7, 2); };
Y.urinoir = (S, x, z) => { S.p([[-x, -z], [x, -z], [x, -z + 10], [x * 0.6, z], [-x * 0.6, z], [-x, -z + 10]]); S.e(0, 2, x * 0.55, z * 0.45); };
Y.baclaver = (S, x, z) => { S.r(-x, -z, x, z, 2); S.r(-x + 5, -z + 9, x - 5, z - 5, 5); S.point(0, -z + 4.5, 2); S.e(0, 2, 3); };
Y.derouleur = (S, x, z) => { S.r(-x, -z, x, z, 2); S.l(-x, 0, x, 0); };

assign('secheServ radiateur', (S, x, z, o, e) => {
  S.r(-x, -z + Math.min(3, z * 0.6), x, z, 1.5);
  const n = Math.max(3, Math.round(x / 6));
  for (let i = 1; i < n; i++) S.l(-x + 2 * x * i / n, -z + Math.min(3, z * 0.6), -x + 2 * x * i / n, z);
  S.l(-x * 0.7, -z, -x * 0.7, -z + 3); S.l(x * 0.7, -z, x * 0.7, -z + 3);
});
assign('miroir pharmacie ecranMural tableau triptyque', (S, x, z, o, e) => {
  S.r(-x, -z, x, z);
  if (e.forme === 'miroir') S.l(-x, z - 1, x, z - 1);
  if (e.forme === 'triptyque') { S.l(-x / 3, -z, -x / 3, z); S.l(x / 3, -z, x / 3, z); }
  if (e.forme === 'ecranMural') { S.r(-x * 0.3, -z, x * 0.3, -z + 3); S.texte('TV', 0, z + 11, 12); }
});
Y.miroirRond = (S, x, z) => { S.r(-x, -z, x, z, z); S.l(-x * 0.8, z - 1, x * 0.8, z - 1); };
Y.horloge = (S, x, z) => { S.r(-x, -z, x, z, 1); S.l(0, z, 0, z + 6); S.l(0, z + 6, 5, z + 6); };
Y.tele = (S, x, z) => { S.r(-x * 0.4, -z, x * 0.4, z, 3); S.r(-x, -3, x, 1, 1); };
Y.rideaux = (S, x, z, o, e, ctx) => {
  S.l(-x, 0, x, 0);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    const x0 = s < 0 ? -x + 3 : x - 3 - x * 0.54;
    for (let i = 0; i <= 48; i++) { const a0 = x0 + x * 0.54 * i / 48, b = Math.sin(i * Math.PI / 4) * (z - 1); i ? ctx.lineTo(a0, b) : ctx.moveTo(a0, b); }
    ctx.stroke();
  }
};
Y.store = (S, x, z) => { S.r(-x, -z, x, z); S.l(-x, 0, x, 0); };

Y.tapis = (S, x, z, o) => {
  if (o.rond) { S.e(0, 0, x, z); S.e(0, 0, x * 0.82, z * 0.82); return; }
  S.r(-x, -z, x, z); const i = Math.min(x, z) * 0.14; S.r(-x + i, -z + i, x - i, z - i);
};
Y.enceinte = (S, x, z) => { S.r(-x, -z, x, z, 2); S.e(0, 0, x * 0.65); S.point(0, 0, 2); };
Y.cheminee = (S, x, z) => {
  S.r(-x, -z, x, z);
  S.p([[-x * 0.55, -z], [x * 0.55, -z], [x * 0.55, z - 9], [-x * 0.55, z - 9]]);
  S.p([[-12, -z + 24], [-6, -z + 8], [0, -z + 18], [6, -z + 6], [12, -z + 24]], false);
};
Y.piano = (S, x, z) => {
  S.r(-x, -z, x, -z + z * 1.1); S.r(-x, -z + z * 1.1, x, z, 2);
  S.r(-x + 9, -z + z * 1.25, x - 9, z - 4);
  for (let i = 1; i < 18; i++) S.l(-x + 9 + i * (2 * x - 18) / 18, -z + z * 1.25, -x + 9 + i * (2 * x - 18) / 18, z - 4);
};
Y.pianoQueue = (S, x, z) => {
  S.p([[-x, z - 25], [-x, -z + 40], [-x * 0.75, -z + 5], [-x * 0.3, -z], [x * 0.1, -z + 12], [x * 0.2, -z + z * 0.6], [x * 0.75, -z + z * 0.96], [x, -z + z * 1.24], [x, z - 25]]);
  S.r(-x, z - 25, x, z); S.r(-x + 8, z - 18, x - 8, z - 3);
  for (let i = 1; i < 18; i++) S.l(-x + 8 + i * (2 * x - 16) / 18, z - 18, -x + 8 + i * (2 * x - 16) / 18, z - 3);
};

/* luminaires : cercle barré d'une croix */
const croixCercle = (S, cx, cy, r) => { S.e(cx, cy, r); const k = r * 0.707; S.l(cx - k, cy - k, cx + k, cy + k); S.l(cx + k, cy - k, cx - k, cy + k); };
assign('plafonnier suspension lustre lampe borne', (S, x, z) => { const r = Math.min(x, z); croixCercle(S, 0, 0, r * 0.9); });
Y.spot = (S, x) => { S.e(0, 0, x); S.point(0, 0, x * 0.4); };
Y.triple = (S, x, z) => { S.l(-x, 0, x, 0); const r = Math.min(z, x / 3.5); for (const s of [-1, 0, 1]) croixCercle(S, s * (x - r), 0, r); };
Y.rail = (S, x, z) => { S.r(-x, -2.5, x, 2.5); const n = Math.max(2, Math.round(x / 15)); for (let i = 0; i < n; i++) croixCercle(S, -x + 2 * x * (i + 0.5) / n, 0, z); };
Y.reglette = (S, x, z) => { S.r(-x, -z, x, z); S.l(-x + 3, 0, x - 3, 0); };
assign('applique lanterne', (S, x, z) => { S.r(-x * 0.6, -z, x * 0.6, -z + 2); const r = Math.min(x, z * 0.85); croixCercle(S, 0, z - r, r); S.l(0, -z + 2, 0, z - 2 * r); });
Y.arc = (S, x, z) => { S.e(0, -z + 17, 17); S.l(0, -z + 17, 0, z - 2 * x); croixCercle(S, 0, z - x, x); };

/* décoration et végétation */
function nuage(S, ctx, x, z, n = 11) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a0 = i / n * Math.PI * 2, am = (i - 0.5) / n * Math.PI * 2;
    const px = Math.cos(a0) * x * 0.86, py = Math.sin(a0) * z * 0.86;
    if (!i) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(Math.cos(am) * x * 1.14, Math.sin(am) * z * 1.14, px, py);
  }
  ctx.closePath();
  if (S.remp) { ctx.fillStyle = S.remp; ctx.fill(); }
  ctx.stroke();
}
assign('plante buisson', (S, x, z, o, e, ctx) => { nuage(S, ctx, x, z, 9); for (let i = 0; i < 6; i++) { const a0 = i * 1.047 + 0.3; S.l(0, 0, Math.cos(a0) * x * 0.6, Math.sin(a0) * z * 0.6); } });
assign('arbre', (S, x, z, o, e, ctx) => { nuage(S, ctx, x, z, 14); S.e(0, 0, x * 0.1, z * 0.1); for (let i = 0; i < 5; i++) { const a0 = i * 1.257; S.l(Math.cos(a0) * x * 0.1, Math.sin(a0) * z * 0.1, Math.cos(a0) * x * 0.65, Math.sin(a0) * z * 0.65); } });
Y.sapin = (S, x, z) => { const pts = []; for (let i = 0; i < 24; i++) { const a0 = i * Math.PI / 12, k = i % 2 ? 0.66 : 1; pts.push([Math.cos(a0) * x * k, Math.sin(a0) * z * k]); } S.p(pts); S.point(0, 0, x * 0.07); };
Y.palmier = (S, x, z) => { for (let i = 0; i < 8; i++) { const a0 = i * 0.785; const c = Math.cos(a0), s = Math.sin(a0); S.p([[0, 0], [c * x * 0.55 - s * x * 0.16, s * z * 0.55 + c * z * 0.16], [c * x, s * z], [c * x * 0.55 + s * x * 0.16, s * z * 0.55 - c * z * 0.16]]); } S.e(0, 0, x * 0.12); };
Y.cactus = (S, x, z) => { const r = Math.min(x, z); S.e(0, 0, r * 0.84); S.e(0, 0, r * 0.38); S.e(-x + r * 0.22, 0, r * 0.22); S.e(x - r * 0.22, 0, r * 0.22); };
Y.vase = (S, x, z) => { S.e(0, 0, x * 0.68, z * 0.68); S.e(0, 0, x * 0.28, z * 0.28); for (let i = 0; i < 5; i++) { const a0 = i * 1.257; S.l(0, 0, Math.cos(a0) * x, Math.sin(a0) * z); } };
Y.haie = (S, x, z, o, e, ctx) => {
  const n = Math.max(3, Math.round(x / 17));
  for (let i = 0; i < n; i++) { const r = x / n * 1.3; S.e(Math.max(-x + r, Math.min(x - r, -x + 2 * x * (i + 0.5) / n)), 0, r, z); }
};
Y.massif = (S, x, z) => { S.e(0, 0, x, z); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const cx = -x * 0.66 + i * x * 0.33; S.e(cx, s * z * 0.33, 6); S.point(cx, s * z * 0.33, 2); } };
Y.sculpture = (S, x, z) => { S.r(-x, -z, x, z); S.e(0, 0, x * 0.65, z * 0.3); };
Y.coussins = (S, x, z) => { S.r(-x, -z, x, z, x * 0.3); S.r(-x * 0.8, -z * 0.8, x * 0.8, z * 0.8, x * 0.3); };

/* électricité et technique */
Y.prise = (S, x, z, o) => {
  const n = o.n || 1;
  for (let i = 0; i < n; i++) {
    const cx = n === 1 ? 0 : (i - 0.5) * 16;
    S.l(cx, -z, cx, 4); S.a(cx, 12, 8, Math.PI, Math.PI * 2); S.l(cx - 8, 4, cx + 8, 4);
  }
};
Y.interrupteur = (S, x, z, o) => {
  S.e(0, 8, 5);
  S.l(0, -z, 0, 3);
  S.l(3.5, 11.5, 13, 21); S.l(13, 21, 17, 17);
  if (o.n === 2) { S.l(-3.5, 11.5, -13, 21); S.l(-13, 21, -17, 17); }
};
const picto = lettre => (S, x, z) => { S.l(0, -z, 0, 2); S.r(-9, 2, 9, 18, 2); S.texte(lettre, 0, 10.5, lettre.length > 2 ? 7 : 9); };
Y.rj45 = picto('RJ');
Y.priseTv = picto('TV');
Y.thermostat = picto('T°');
Y.interphone = picto('IV');
Y.compteur = (S, x, z) => { S.r(-x, -z, x, z); S.texte('kWh', 0, 0, Math.min(z * 1.1, 9)); };
Y.box = (S, x, z) => { S.r(-x, -z, x, z, 3); S.texte('BOX', 0, 0, z * 0.8); };
Y.borneRecharge = (S, x, z) => { S.r(-x, -z, x, z, 3); S.p([[2, -6], [-4, 1], [0, 1], [-2, 6], [4, -1], [0, -1]]); };
Y.tableauElec = (S, x, z) => { S.r(-x, -z, x, z); S.p([[-x, -z], [x, -z], [-x, z]]); S.texte('TE', 0, z + 11, 12); };
Y.detecteur = (S, x) => { S.e(0, 0, 9); S.texte('DF', 0, 0.5, 8); };
Y.vmc = (S, x) => { S.e(0, 0, 9); for (let i = 0; i < 3; i++) { const a0 = i * 2.094; S.l(0, 0, Math.cos(a0) * 9, Math.sin(a0) * 9); } };
Y.grille = (S, x, z) => { S.r(-x, -z, x, z + 3); for (let i = 1; i < 6; i++) S.l(-x + i * x / 3, -z, -x + i * x / 3, z + 3); };
Y.caissonVmc = (S, x, z) => { S.r(-x + 9, -z + 9, x - 9, z - 9, 3); S.e(-x + 4, 0, 4, 8); S.e(x - 4, 0, 4, 8); S.e(-x * 0.32, -z + 4, 6, 4); S.e(x * 0.32, -z + 4, 6, 4); S.e(-x * 0.32, z - 4, 6, 4); S.e(x * 0.32, z - 4, 6, 4); S.texte('VMC', 0, 0, 9); };
assign('chauffeEau cuve', (S, x, z, o, e) => { S.e(0, 0, x, z); if (e.forme === 'chauffeEau') S.texte('ECS', 0, 0, x * 0.45); else S.e(0, 0, x * 0.75, z * 0.75); });
Y.chaudiere = (S, x, z) => { S.r(-x, -z, x, z, 2); S.texte('CH', 0, 0, x * 0.55); };
Y.poele = (S, x, z) => { S.r(-x, -z, x, z - 3, 6); S.e(0, -z + 14, 8); S.l(-x * 0.7, z, x * 0.7, z); };
Y.pac = (S, x, z) => { S.r(-x, -z, x, z - 3, 2); S.e(-x * 0.3, z - 3, x * 0.5, 3); S.texte('PAC', 0, -3, z * 0.7); };
Y.clim = (S, x, z) => { S.r(-x, -z, x, z, 4); S.texte('CLIM', 0, 0, z * 0.9); for (const k of [-0.5, 0, 0.5]) { S.l(k * x, z + 4, k * x, z + 16); S.l(k * x - 3, z + 12, k * x, z + 16); S.l(k * x + 3, z + 12, k * x, z + 16); } };

/* extérieur */
Y.salonJardin = (S, x, z, o, e, ctx) => {
  const lc = Math.min(2 * x - 10, 190), fw = Math.min(74, 2 * z - 84);
  const siege = (cx, cz, w, an) => { ctx.save(); ctx.translate(cx, cz); ctx.rotate(an); S.r(-w / 2, -38, w / 2, 38, 6); S.r(-w / 2 + 9, -26, w / 2 - 9, 38, 4); ctx.restore(); };
  siege(0, -z + 38, lc, 0); siege(-x + 38, z - fw / 2, fw, -Math.PI / 2); siege(x - 38, z - fw / 2, fw, Math.PI / 2);
  S.r(-Math.max(20, x - 80), z - fw / 2 - 28, Math.max(20, x - 80), z - fw / 2 + 28, 3);
};
Y.transat = (S, x, z) => { S.r(-x, -z, x, z, 4); S.r(-x + 5, -z + 8, x - 5, -z * 0.3, 8); S.r(-x + 5, -z * 0.3, x - 5, z - 2, 6); };
Y.parasol = (S, x, z) => { const pts = []; for (let i = 0; i < 8; i++) pts.push([Math.cos(i * Math.PI / 4) * x, Math.sin(i * Math.PI / 4) * z]); S.tirets(() => { S.p(pts); for (const [a0, b] of pts) S.l(0, 0, a0, b); }); S.e(0, 0, 6); };
Y.barbecue = (S, x, z) => { S.r(-x, -z * 0.65, x, z * 0.65, 3); S.r(-x * 0.6, -z * 0.8, x * 0.6, z * 0.8, 6); for (let i = -3; i <= 3; i++) S.l(i * x * 0.15, -z * 0.55, i * x * 0.15, z * 0.55); };
Y.piscine = (S, x, z) => { S.r(-x, -z, x, z, 3); const b = Math.min(30, x * 0.16); S.r(-x + b, -z + b, x - b, z - b, 8); for (let i = 1; i <= 3; i++) S.l(x - b - 28 * i, -z + b, x - b - 28 * i, -z + b + 70); S.l(x - b - 84, -z + b + 70, x - b, -z + b + 70); };
assign('piscineRonde fontaine trampoline', (S, x, z, o, e) => { S.e(0, 0, x, z); S.e(0, 0, x * 0.88, z * 0.88); if (e.forme === 'fontaine') { S.e(0, 0, x * 0.45, z * 0.45); S.point(0, 0, 5); } if (e.forme === 'trampoline') for (let i = 0; i < 8; i++) S.point(Math.sin(i * 0.785) * x * 0.94, Math.cos(i * 0.785) * z * 0.94, 4); });
Y.spa = (S, x, z) => { S.r(-x, -z, x, z, 30); S.r(-x * 0.76, -z * 0.76, x * 0.76, z * 0.76, 30); for (const [a0, b] of [[-0.35, -0.3], [0.3, 0.32], [0.38, -0.25], [-0.2, 0.36]]) S.e(a0 * x, b * z, 10); };
Y.abri = (S, x, z) => { S.r(-x, -z, x, z); S.tirets(() => S.r(-x + 8, -z + 8, x - 8, z - 8)); S.l(0, -z, 0, z); S.l(-38, z - 4, 38, z - 4); };
Y.niche = (S, x, z) => { S.r(-x, -z, x, z); S.l(0, -z, 0, z); S.a(0, z, 15, Math.PI, Math.PI * 2); };
Y.pergola = (S, x, z) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.r(sx * x - (sx > 0 ? 12 : 0), sz * z - (sz > 0 ? 12 : 0), sx * x + (sx < 0 ? 12 : 0), sz * z + (sz < 0 ? 12 : 0)); S.tirets(() => { S.r(-x, -z, x, z); const n = Math.round(x / 14); for (let i = 1; i < n; i++) S.l(-x + i * 2 * x / n, -z, -x + i * 2 * x / n, z); }); };
Y.potager = (S, x, z) => { S.r(-x, -z, x, z); S.r(-x + 5, -z + 5, x - 5, z - 5); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) S.e(-x + x * (i + 0.5) / 2, s * z * 0.42, x / 8); };
Y.serre = (S, x, z) => { S.r(-x, -z, x, z); S.l(0, -z, 0, z); S.l(-x, 0, x, 0); S.l(-32, z - 3, 32, z - 3); };
Y.cloture = (S, x, z) => { S.r(-x, -1.5, x, 1.5); S.r(-x, -z, -x + 8, z); S.r(x - 8, -z, x, z); };
Y.portail = (S, x, z) => { S.r(-x, -z, -x + 10, z); S.r(x - 10, -z, x, z); S.r(-x + 11, -2.5, -1, 2.5); S.r(1, -2.5, x - 11, 2.5); S.tirets(() => { S.a(-x + 11, 0, x - 12, 0, Math.PI / 2); S.a(x - 11, 0, x - 12, Math.PI / 2, Math.PI); }); };
Y.balancoire = (S, x, z) => { S.l(-x + 8, 0, x - 8, 0); for (const s of [-1, 1]) { S.l(s * (x - 4), -z, s * (x - 8), 0); S.l(s * (x - 4), z, s * (x - 8), 0); S.r(s * x * 0.42 - 22, -9, s * x * 0.42 + 22, 9, 2); } };
Y.toboggan = (S, x, z) => { const pl = -z + z * 0.68; S.r(-x + 4, pl - 24, x - 4, pl + 3); S.r(-x + 3, pl + 3, x - 3, z, 6); S.l(-x + 9, pl + 3, -x + 9, z - 4); S.l(x - 9, pl + 3, x - 9, z - 4); for (let k = -z + 8; k < pl - 24; k += 12) S.l(-x + 6, k, x - 6, k); S.l(-x + 6, -z, -x + 6, pl - 24); S.l(x - 6, -z, x - 6, pl - 24); };
Y.bacSable = (S, x, z) => { S.r(-x, -z, x, z); S.r(-x + 11, -z + 11, x - 11, z - 11); for (let i = 0; i < 14; i++) S.point(Math.sin(i * 2.4) * x * 0.6, Math.cos(i * 1.7) * z * 0.6, 1.2); };

/* garage */
Y.voiture = (S, x, z) => {
  for (const sx of [-1, 1]) for (const zz of [-z + z * 0.36, z - z * 0.4]) S.r(sx * x * 0.93 - 11, zz - 32, sx * x * 0.93 + 11, zz + 32, 6);
  S.r(-x + 7, -z, x - 7, z, 40);
  S.r(-x + 17, -z + z * 0.3, x - 17, z - z * 0.55, 18);
  S.l(-x + 17, z - z * 0.82, x - 17, z - z * 0.82); S.l(-x + 17, -z + z * 0.5, x - 17, -z + z * 0.5);
  S.r(-x, z - z * 0.6, -x + 9, z - z * 0.54, 3); S.r(x - 9, z - z * 0.6, x, z - z * 0.54, 3);
};
assign('moto velo', (S, x, z, o, e) => {
  S.r(-3, -z, 3, -z + 62, 3); S.r(-3, z - 62, 3, z, 3);
  S.r(e.forme === 'moto' ? -13 : -2, -z + 40, e.forme === 'moto' ? 13 : 2, z - 45, 6);
  S.l(-x, z - 50, x, z - 50);
  S.r(-7, -z * 0.45, 7, -z * 0.2, 5);
});
Y.etabli = (S, x, z) => { S.r(-x, -z, x, z); S.r(-x, -z, x, -z + 3); S.r(x - 36, z - 24, x - 16, z - 2); S.r(-x * 0.7, -4, -x * 0.3, 18, 2); };
Y.servante = (S, x, z) => { S.r(-x, -z, x, z, 3); S.l(-x + 4, z - 4, x - 4, z - 4); };
Y.pneus = (S, x, z) => { S.e(0, 0, x, z); S.e(0, 0, x * 0.6, z * 0.6); };
Y.tondeuse = (S, x, z) => { const rc = Math.min(75, z * 1.1); S.r(-x + 8, z - rc, x - 8, z, 10); S.e(0, z - rc * 0.45, 13); S.l(-x + 8, z - rc + 6, -x + 6, -z); S.l(x - 8, z - rc + 6, x - 6, -z); S.l(-x + 4, -z, x - 4, -z); };
Y.etendoir = (S, x, z) => { S.r(-x, -z, x, z); for (let i = 1; i < 6; i++) S.l(-x + i * x / 3, -z, -x + i * x / 3, z); };
Y.repasser = (S, x, z) => { S.p([[-x * 0.8, -z], [x * 0.8, -z], [x * 0.8, z * 0.45], [x * 0.3, z], [-x * 0.3, z], [-x * 0.8, z * 0.45]]); S.r(-6, -z + 10, 6, -z + 34, 4); };
Y.aspirateur = (S, x, z) => { S.r(-x, z - 11, x, z, 4); S.e(0, -z + 7, 6); S.l(0, z - 11, 0, -z + 13); };
Y.bureau = (S, x, z) => { S.r(-x, -z, x, z, 2); S.r(-x * 0.35, -z + 8, x * 0.35, -z + 13); S.r(-x * 0.3, z - 24, x * 0.3, z - 9, 2); };
Y.bureauAngle = (S, x, z) => { const pr = Math.min(70, z * 1.1, x * 1.1); S.p([[-x, -z], [x, -z], [x, -z + pr], [-x + pr + 18, -z + pr], [-x + pr, -z + pr + 18], [-x + pr, z], [-x, z]]); S.r(x - 48, -z + 6, x - 8, -z + pr - 8); };
Y.ordinateur = (S, x, z) => { S.r(-x, -z + 8, x, -z + 11); S.r(-x + 8, z - 15, x - 16, z, 2); S.e(x - 7, z - 7, 3.2, 5); };
Y.imprimante = (S, x, z) => { S.r(-x, -z, x, z - 6, 3); S.r(-x * 0.6, z - 8, x * 0.6, z, 1); S.r(-x * 0.6, -z, x * 0.6, -z + 9, 1); };

F.arriveeEau = (B, l, p, h, c1, c2) => F.compteur(B, l, p, h, c1, c2);
F.regardEgout = (B, l, p, h, c1, c2) => { B.b(-l / 2, l / 2, 0, h * 0.6, -p / 2, p / 2, laque(c1), 2); B.b(-l * 0.38, l * 0.38, h * 0.6, h, -p * 0.38, p * 0.38, laque(c2), 2); };
Y.arriveeEau = (S, x, z) => { S.r(-x, -z, x, z); S.texte('EAU', 0, 0, Math.min(z * 1.1, 8)); };
Y.regardEgout = (S, x, z) => { S.r(-x, -z, x, z); S.r(-x * 0.7, -z * 0.7, x * 0.7, z * 0.7); S.l(-x * 0.7, -z * 0.7, x * 0.7, z * 0.7); };
export function dessinerSymbole(ctx, m) {
  const d = PAR_ID.get(m.type);
  const x = (m.l || d?.l || 60) / 2, z = (m.p || d?.p || 60) / 2;
  ctx.save();
  ctx.setLineDash([]);
  const S = crayon(ctx, m);
  S.remp = m.remplissage;
  const f = d && Y[d.forme];
  if (f) f(S, x, z, d.opt, d, ctx);
  else { S.r(-x, -z, x, z); S.l(-x * 0.35, -z * 0.35, x * 0.35, z * 0.35); S.l(x * 0.35, -z * 0.35, -x * 0.35, z * 0.35); }
  ctx.restore();
}
