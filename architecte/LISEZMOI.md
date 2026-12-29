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
