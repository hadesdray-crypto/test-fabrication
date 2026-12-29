# Mon Architecte

Appli Android : une page (`app/src/main/assets/www/index.html`) dans une coque Kotlin (`MainActivity.kt`).

- Fabrication, essais sur téléphones virtuels et publication : `.github/workflows/architecte.yml`.
- Mise à jour intégrée : `version.json` (écrit par la fabrication). Liste des nouveautés : `changements.json`.
- Captures des essais : branche `architecte-captures`.
- La clé `cle/architecte.jks` doit rester la même, sinon les mises à jour ne s'installent plus par-dessus.

## Pont entre la page et le téléphone (`window.Natif`)

`partagerTexte(texte)`, `copier(texte)`, `ouvrir(url)` (https), `partagerBinaire(b64,type,nom)`,
`enregistrerBinaire(b64,type,nom)`, `debutFichier(nom)` / `morceauFichier(b64)` / `finFichier(type,"partager"|"enregistrer")`,
`imprimer(html,titre,paysage,"A4"|"A3")`, `dicter()` → `window.recevoirDictee(texte)`, `voix()`,
`parler(texte,nomVoix,aigu,vitesse)`, `taire()`, `version()`, `verifierMiseAJour()`.

La page peut définir : `window.retourArriere()` (renvoie `true` si traité), `window.appPause()`,
`window.voixPretes()`, `window.autotest()` (doit finir par `console.log("AUTOTEST FIN OK")` ou `"AUTOTEST FIN ECHEC"`,
sans toucher aux projets enregistrés).

## Sources de la page (`source/src`)

`ui.js` (écrans), `pages2.js` (Tasseau, chantier pas à pas, précision, réseaux, rue, soleil et climat, normes, objets),
`modele.js` (géométrie), `plan.js` (plan au doigt), `vue3d.js` (relief), `exports.js` (PDF, DXF, GLB), `adresse.js` (cartes officielles),
`terrain.js` (rue, climat, soleil), `reseaux.js` (électricité, eau, évacuations, chauffage, air, consommation), `normes.js` (règles et sources),
`mur.js` (mur vu de face, notes), `mesure.js` (caméra et photo), `codebarre.js` (lecture et produits), `modeles3d.js` (objets personnels),
`robot.js` (Tasseau), `meubles.js`, `matieres.js`, `outils.js`, `stock.js`.

Refaire la page : dans `source/`, `npm install` puis `./fabriquer.sh`, et copier `www/` dans `app/src/main/assets/www/`.

## Accès du téléphone

Caméra (mesure d'une pièce, code-barres, photo d'un plan) et position : demandés une fois au premier lancement, puis seulement si la fonction est utilisée.
