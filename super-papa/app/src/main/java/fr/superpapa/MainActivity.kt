package fr.superpapa

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ContentUris
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.CalendarContract
import android.speech.RecognizerIntent
import android.util.Base64
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.graphics.Rect
import android.view.WindowInsets
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class MainActivity : Activity() {
    lateinit var vue: WebView
    private lateinit var cadre: FrameLayout
    private val principal = Handler(Looper.getMainLooper())
    private var pageChargee = false
    private val enAttente = ArrayList<String>()
    private var choixFichier: android.webkit.ValueCallback<Array<Uri>>? = null
    private var photoUri: Uri? = null
    private var aEnregistrer: String? = null
    private var aEnregistrerOctets: ByteArray? = null
    private var demandeWeb: android.webkit.PermissionRequest? = null
    private var demandeLieu: Pair<String, android.webkit.GeolocationPermissions.Callback>? = null
    private var choixEnAttente = false
    private var lampeId: String? = null
    private var lienPont: LienPont? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        nettoyerApresMaj()
        vue = WebView(this)
        vue.settings.javaScriptEnabled = true
        vue.settings.domStorageEnabled = true
        vue.settings.setGeolocationEnabled(true)
        vue.settings.mediaPlaybackRequiresUserGesture = false
        vue.setBackgroundColor(0xFF15181C.toInt())
        vue.addJavascriptInterface(Pont(), "Natif")
        lienPont = LienPont(this)
        vue.addJavascriptInterface(lienPont!!, "LienNatif")
        vue.addJavascriptInterface(VeillePont(), "VeilleNatif")
        Lien.page = { appelerJs(it) }
        vue.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(w: WebView, cb: android.webkit.ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                choixFichier?.onReceiveValue(null); choixFichier = cb
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED || choixEnAttente) return choisirFichier()
                choixEnAttente = true
                requestPermissions(arrayOf(Manifest.permission.CAMERA), 3)
                return true
            }
            /** Caméra et micro : seulement pour les pages de l'appli, et seulement si la personne accepte. */
            override fun onPermissionRequest(r: android.webkit.PermissionRequest) { runOnUiThread {
                val ok = r.resources.filter { it == android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE || it == android.webkit.PermissionRequest.RESOURCE_AUDIO_CAPTURE }
                if (r.origin.host != "appassets.androidplatform.net" || ok.isEmpty()) { r.deny(); return@runOnUiThread }
                val manque = ok.map { if (it == android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE) Manifest.permission.CAMERA else Manifest.permission.RECORD_AUDIO }.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
                if (manque.isEmpty()) r.grant(ok.toTypedArray()) else { demandeWeb?.deny(); demandeWeb = r; requestPermissions(manque.toTypedArray(), 2) }
            } }
            override fun onPermissionRequestCanceled(r: android.webkit.PermissionRequest) { if (demandeWeb == r) demandeWeb = null }
            override fun onGeolocationPermissionsShowPrompt(origine: String, cb: android.webkit.GeolocationPermissions.Callback) {
                if (Uri.parse(origine).host != "appassets.androidplatform.net") { cb.invoke(origine, false, false); return }
                if (lieuAccorde()) { cb.invoke(origine, true, false); return }
                demandeLieu = Pair(origine, cb)
                requestPermissions(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION), 4)
            }
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                val t = m.message() ?: ""
                if (t.startsWith("AUTOTEST") || m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.i(ETIQUETTE, "page: $t (${m.sourceId()}:${m.lineNumber()})")
                return true
            }
        }
        val chargeur = androidx.webkit.WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", MajContenu.Lecteur(this)).build()
        vue.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, req: android.webkit.WebResourceRequest): android.webkit.WebResourceResponse? =
                chargeur.shouldInterceptRequest(req.url)
            override fun shouldOverrideUrlLoading(view: WebView, req: android.webkit.WebResourceRequest): Boolean {
                val u = req.url
                if (u.host == "appassets.androidplatform.net") return false
                ouvrirExterne(u.toString()); return true
            }
            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean { Log.i(ETIQUETTE, "page: AUTOTEST INFO moteur de page relancé (plantage=${detail.didCrash()})"); recreate(); return true }
            override fun onPageFinished(view: WebView, url: String) {
                pageChargee = true
                for (s in enAttente) vue.evaluateJavascript(s, null)
                enAttente.clear()
            }
        }
        // Cadre autour de la page : il laisse toujours la place aux barres et boutons d'Android (jamais de bouton de l'appli dessous)
        cadre = FrameLayout(this)
        cadre.setBackgroundColor(0xFF15181C.toInt())
        cadre.addView(vue, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        cadre.setOnApplyWindowInsetsListener { v, ins ->
            if (Build.VERSION.SDK_INT >= 30) {
                val b = ins.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                val clavier = ins.getInsets(WindowInsets.Type.ime())
                v.setPadding(b.left, b.top, b.right, maxOf(b.bottom, clavier.bottom))
            } else {
                @Suppress("DEPRECATION")
                v.setPadding(ins.systemWindowInsetLeft, ins.systemWindowInsetTop, ins.systemWindowInsetRight, ins.systemWindowInsetBottom)
            }
            ins
        }
        setContentView(cadre)
        vue.loadUrl("https://appassets.androidplatform.net/assets/web/index.html")
        Voix.demarrer(this)
        demanderAccesUneFois()
        Rappel.programmer(this)
        Lien.demarrer(this)
        traiterIntention(intent)
    }

    private fun lieuAccorde() = checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    /** Galerie, fichiers, et l'appareil photo seulement s'il est autorisé (sinon Android refuse de l'ouvrir). */
    private fun choisirFichier(): Boolean {
        choixEnAttente = false
        val galerie = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
        val choix = Intent.createChooser(galerie, "Choisir un fichier ou prendre une photo")
        photoUri = null
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) try {
            val dossier = File(cacheDir, "photos"); dossier.mkdirs()
            val f = File(dossier, "photo.jpg"); if (f.exists()) f.delete()
            photoUri = FileProvider.getUriForFile(this, "fr.superpapa.fichiers", f)
            val cam = Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).putExtra(android.provider.MediaStore.EXTRA_OUTPUT, photoUri).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            choix.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(cam))
        } catch (e: Exception) { photoUri = null }
        try { @Suppress("DEPRECATION") startActivityForResult(choix, CODE_FICHIER) }
        catch (e: Exception) {
            try { @Suppress("DEPRECATION") startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), CODE_FICHIER) }
            catch (e2: Exception) { val cb = choixFichier; choixFichier = null; cb?.onReceiveValue(null) }
        }
        return true
    }

    private fun eteindreLampe() { lampeId?.let { try { (getSystemService(CAMERA_SERVICE) as android.hardware.camera2.CameraManager).setTorchMode(it, false) } catch (e: Exception) { }; lampeId = null } }

    /** Après une mise à jour : efface l'ancien fichier d'installation et les fichiers temporaires qui ne servent plus. */
    private fun nettoyerApresMaj() {
        val prefs = getSharedPreferences(PREFS, MODE_PRIVATE)
        if (prefs.getInt("version_nettoyee", 0) != BuildConfig.VERSION_CODE) {
            File(filesDir, "maj").deleteRecursively()
            File(cacheDir, "partage").deleteRecursively()
            File(cacheDir, "photos").deleteRecursively()
            File(cacheDir, "traduction").deleteRecursively()
            MajContenu.nettoyer(this)
            prefs.edit().putInt("version_nettoyee", BuildConfig.VERSION_CODE).apply()
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        traiterIntention(intent)
    }

    /** Vérifie les mises à jour à l'ouverture et à chaque retour dans l'appli (au plus toutes les 10 minutes). */
    private var derniereVerif = 0L
    override fun onResume() {
        super.onResume()
        appelerJs("window.LIEN && LIEN.revenu()")
        appelerJs("window.App && App.reprendreFaits && App.reprendreFaits()")
        val t = System.currentTimeMillis()
        if (t - derniereVerif > 10 * 60_000L) { derniereVerif = t; principal.postDelayed({ appelerJs("App.majAuto && App.majAuto()") }, 2500) }
    }

    /** Mode outils : l'écran s'éteint ou on quitte l'appli, les cartouches se mettent en place pour le prochain réveil. */
    override fun onPause() { if (pageChargee) vue.evaluateJavascript("window.MODE_OUTILS && MODE_OUTILS.veille()", null); eteindreLampe(); super.onPause() }

    private var auDessus = false
    private fun auDessusDuVerrou(oui: Boolean) {
        if (oui == auDessus) return
        auDessus = oui
        if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(oui)
        else @Suppress("DEPRECATION") if (oui) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED) else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
    }

    /** Mode outils (mode-outils.js). */
    inner class VeillePont {
        private val garde get() = getSystemService(KEYGUARD_SERVICE) as android.app.KeyguardManager
        @JavascriptInterface fun verrouille(): Boolean = garde.isKeyguardLocked
        @JavascriptInterface fun regler(libre: Boolean, allume: Boolean, lumiere: Float) { runOnUiThread {
            auDessusDuVerrou(libre)
            if (allume) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            val voulue = if (lumiere < 0f) -1f else lumiere.coerceIn(0.004f, 0.2f)
            if (window.attributes.screenBrightness != voulue) window.attributes = window.attributes.apply { screenBrightness = voulue }
        } }
        @JavascriptInterface fun etat(): String = JSONObject().put("auDessus", auDessus).put("allume", window.attributes.flags and android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON != 0).put("lumiere", window.attributes.screenBrightness.toDouble()).toString()
    }

    override fun onDestroy() { fenetreQuitter?.dismiss(); Voix.arreterTout(); lienPont?.fermer(); Lien.page = null; super.onDestroy() }

    private fun traiterIntention(i: Intent?) {
        if (i?.getBooleanExtra("lien", false) == true || i?.getBooleanExtra("maison", false) == true || i?.getStringExtra("page") != null) { auDessusDuVerrou(false); appelerJs("window.MODE_OUTILS && MODE_OUTILS.cacher()") }
        if (i?.getBooleanExtra("lien", false) == true) { i.removeExtra("lien"); appelerJs("window.LIEN && LIEN.ouvrir()") }
        if (i?.getBooleanExtra("maison", false) == true) { i.removeExtra("maison"); appelerJs("App.ouvrirPage && App.ouvrirPage('foyer')") }
        i?.getStringExtra("page")?.let { p -> i?.removeExtra("page"); appelerJs("App.ouvrirPage && App.ouvrirPage(" + JSONObject.quote(p) + ")") }
        if (i?.getBooleanExtra("autotest", false) == true) {
            i.removeExtra("autotest")
            if (i.getBooleanExtra("traduction", false)) appelerJs("window.__exigerTraduction = true;")
            appelerJs("window.__sha = " + JSONObject.quote(i.getStringExtra("sha") ?: "") + ";")
            if (i.getBooleanExtra("simu", false)) appelerJs("window.__domoSimu = true;")
            val script = assets.open("web/autotest.js").bufferedReader().use { it.readText() }
            appelerJs(script)
        }
    }

    /** Repart aussitôt sur la nouvelle version après une mise à jour faite dans l'appli. */
    fun rechargerPage() { principal.post { pageChargee = false; vue.clearCache(false); vue.reload() } }

    fun appelerJs(script: String) {
        principal.post { if (pageChargee) vue.evaluateJavascript(script, null) else enAttente.add(script) }
    }

    /** Premier lancement : on demande une seule fois les accès (notifications, agenda du téléphone), puis plus jamais. */
    private fun demanderAccesUneFois() {
        val prefs = getSharedPreferences(PREFS, MODE_PRIVATE)
        if (prefs.getBoolean("acces_demandes", false) || Build.VERSION.SDK_INT < 23) return
        prefs.edit().putBoolean("acces_demandes", true).apply()
        val liste = ArrayList<String>()
        if (Build.VERSION.SDK_INT >= 33) liste.add(Manifest.permission.POST_NOTIFICATIONS)
        liste.add(Manifest.permission.READ_CALENDAR)
        val manquants = liste.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
        if (manquants.isNotEmpty()) requestPermissions(manquants.toTypedArray(), 1)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 2) {
            val d = demandeWeb; demandeWeb = null
            if (grantResults.isNotEmpty() && grantResults.all { it == PackageManager.PERMISSION_GRANTED }) d?.grant(d.resources) else d?.deny()
            return
        }
        if (requestCode == 3) { if (choixFichier != null) choisirFichier() else choixEnAttente = false; return }
        if (requestCode == 4) { demandeLieu?.let { it.second.invoke(it.first, lieuAccorde(), false) }; demandeLieu = null; return }
        appelerJs("App.accesChanges && App.accesChanges()")
    }

    fun ouvrirExterne(url: String): Boolean = try {
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); true
    } catch (e: Exception) { false }

    @Deprecated("Retour Android : revient en arrière dans l'appli")
    override fun onBackPressed() {
        vue.evaluateJavascript("App.retour()") { r ->
            if (r != "true") proposerDeQuitter()
        }
    }

    private var fenetreQuitter: android.app.AlertDialog? = null

    /** À l'accueil, la flèche retour propose de quitter. La flèche retour pendant la fenêtre la referme. */
    private fun proposerDeQuitter() {
        if (isFinishing || fenetreQuitter?.isShowing == true) return
        val f = android.app.AlertDialog.Builder(this, android.app.AlertDialog.THEME_DEVICE_DEFAULT_DARK)
            .setTitle("Quitter l'application ?")
            .setMessage("Tu veux fermer Super Papa ?")
            .setNegativeButton("Rester", null)
            .setPositiveButton("Quitter") { _, _ -> finishAffinity() }
            .create()
        f.setOnShowListener { f.getButton(android.app.AlertDialog.BUTTON_POSITIVE).setTextColor(0xFFC9A45C.toInt()) }
        fenetreQuitter = f
        f.show()
    }

    @Deprecated("Résultats : dictée, fichier, enregistrement")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            CODE_FICHIER -> {
                val photo = File(File(cacheDir, "photos"), "photo.jpg")
                val u: Uri? = if (resultCode != RESULT_OK) null else (data?.data ?: if (photo.exists() && photo.length() > 0) photoUri else null)
                choixFichier?.onReceiveValue(if (u != null) arrayOf(u) else null); choixFichier = null
            }
            CODE_ENREGISTRER -> {
                val u = data?.data; val octets = aEnregistrerOctets ?: aEnregistrer?.toByteArray(Charsets.UTF_8)
                aEnregistrerOctets = null; aEnregistrer = null
                if (resultCode != RESULT_OK || u == null || octets == null) { appelerJs("App.enregistre(false)"); return }
                try { contentResolver.openOutputStream(u)?.use { it.write(octets) }; appelerJs("App.enregistre(true)") } catch (e: Exception) { appelerJs("App.enregistre(false)") }
            }
            CODE_DICTEE -> {
                val liste = if (resultCode == RESULT_OK) data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) else null
                if (liste.isNullOrEmpty()) appelerJs("App.dicteeErreur('Rien entendu. Touche le micro et parle plus près du téléphone.')")
                else appelerJs("App.dictee(${JSONObject.quote(liste[0])})")
            }
        }
    }

    inner class Pont {
        @JavascriptInterface fun version(): String = "1.0." + maxOf(BuildConfig.VERSION_CODE, MajContenu.versionActive(this@MainActivity))
        @JavascriptInterface fun majFaite(): String {
            val p = getSharedPreferences(PREFS, MODE_PRIVATE); val v = p.getString("maj_faite", "") ?: ""
            if (v.isNotEmpty()) p.edit().remove("maj_faite").apply(); return v
        }
        /** Couleurs du thème choisi : fond derrière les barres d'Android et icônes claires ou foncées. */
        @JavascriptInterface fun couleurs(fond: String, clair: Boolean) {
            principal.post {
                try {
                    val c = android.graphics.Color.parseColor(fond)
                    cadre.setBackgroundColor(c); vue.setBackgroundColor(c)
                    @Suppress("DEPRECATION") run { window.statusBarColor = c; window.navigationBarColor = c }
                    if (Build.VERSION.SDK_INT >= 30) window.insetsController?.setSystemBarsAppearance(
                        if (clair) android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS else 0,
                        android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS)
                } catch (e: Exception) { }
            }
        }
        /** Ouvre l'appli d'un service (livraison de repas, courses) si elle est installée, sinon son site. */
        @JavascriptInterface fun ouvrirAppli(paquets: String, site: String): Boolean {
            for (p in paquets.split(',').map { it.trim() }.filter { it.isNotEmpty() }) {
                val i = packageManager.getLaunchIntentForPackage(p)
                if (i != null) { principal.post { try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { ouvrirExterne(site) } }; return true }
            }
            principal.post { ouvrirExterne(site) }
            return false
        }
        /** Pour le test : la page est-elle bien entre les barres d'Android ? */
        @JavascriptInterface fun bords(): String {
            val r = Rect(); vue.getWindowVisibleDisplayFrame(r)
            val pos = IntArray(2); vue.getLocationOnScreen(pos)
            return JSONObject().put("pageHaut", pos[1]).put("pageBas", pos[1] + vue.height).put("libreHaut", r.top).put("libreBas", r.bottom).put("android", Build.VERSION.SDK_INT).toString()
        }
        /** Pour le test : vraie mise à jour du contenu depuis la version publiée, puis retour à l'état normal. */
        @JavascriptInterface fun testMajContenu(sha: String) {
            Thread {
                val r = try {
                    val m = MajContenu.manifesteTest(this@MainActivity, sha)
                    val err = MajContenu.installer(this@MainActivity, m, MajContenu.versionIntegree(this@MainActivity) + 100000) { }
                    JSONObject().put("erreur", err ?: "").put("fichiers", m.optJSONArray("fichiers")?.length() ?: 0).put("utilise", MajContenu.utiliseTelechargement(this@MainActivity))
                } catch (e: Exception) { JSONObject().put("erreur", e.toString()).put("fichiers", 0).put("utilise", false) }
                appelerJs("App._test && App._test.majContenu && App._test.majContenu(" + JSONObject.quote(r.toString()) + ")")
            }.start()
        }
        /** Copie automatique des données chaque jour dans l'appli (7 derniers jours gardés). */
        @JavascriptInterface fun sauvegardeAuto(json: String): Boolean = try {
            val d = File(filesDir, "sauvegardes"); d.mkdirs()
            val jour = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.FRANCE).format(java.util.Date())
            File(d, "$jour.json").writeText(json)
            d.listFiles()?.sortedByDescending { it.name }?.drop(7)?.forEach { it.delete() }
            true
        } catch (e: Exception) { false }
        @JavascriptInterface fun derniereSauvegarde(): String = try {
            File(filesDir, "sauvegardes").listFiles()?.maxByOrNull { it.name }?.readText() ?: ""
        } catch (e: Exception) { "" }
        /** Accès accordés : notifications (rappels) et agenda du téléphone. */
        @JavascriptInterface fun etatAcces(): String {
            val notif = if (Build.VERSION.SDK_INT >= 33) checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
                else (getSystemService(NOTIFICATION_SERVICE) as android.app.NotificationManager).areNotificationsEnabled()
            val agenda = Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED
            return JSONObject().put("notifications", notif).put("agenda", agenda).toString()
        }
        @JavascriptInterface fun ouvrirReglagesAppli() {
            principal.post { try { startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { } }
        }
        @JavascriptInterface fun sourcePage(): String = if (MajContenu.utiliseTelechargement(this@MainActivity)) "telechargee" else "integree"
        @JavascriptInterface fun effacerTestMaj() { MajContenu.effacer(this@MainActivity) }

        @JavascriptInterface fun dicter() {
            principal.post {
                val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fr-FR")
                    .putExtra(RecognizerIntent.EXTRA_PROMPT, "Je t'écoute")
                try { @Suppress("DEPRECATION") startActivityForResult(i, CODE_DICTEE) }
                catch (e: ActivityNotFoundException) { appelerJs("App.dicteeErreur('La dictée n\\'est pas disponible sur ce téléphone. Utilise le micro du clavier.')") }
            }
        }

        // ---- Voix ----
        @JavascriptInterface fun voix(): String = Voix.liste()
        @JavascriptInterface fun parler(texte: String, nom: String, hauteur: Float, vitesse: Float) { Voix.parler(texte, nom, hauteur, vitesse) }
        @JavascriptInterface fun taire() { Voix.taire() }
        @JavascriptInterface fun reglagesVoixSysteme() {
            principal.post { try { startActivity(Intent("com.android.settings.TTS_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { } }
        }

        // ---- Traduction / lecture de fichiers ----
        @JavascriptInterface fun detecterLangue(texte: String) { Traduction.detecter(this@MainActivity, texte) }
        @JavascriptInterface fun traduire(texte: String, source: String, cible: String) { Traduction.traduire(this@MainActivity, texte, source, cible) }
        @JavascriptInterface fun lireImage(dataUrl: String) { Traduction.lireImage(this@MainActivity, dataUrl) }
        @JavascriptInterface fun lirePdf(dataUrl: String) { Traduction.lirePdf(this@MainActivity, dataUrl) }
        @JavascriptInterface fun traduireAvecAppli(texte: String): Boolean = Traduction.avecAppli(this@MainActivity, texte)

        // ---- Agenda ----
        @JavascriptInterface fun agendaTelephone(debut: Long, fin: Long): String = lireAgenda(debut, fin)
        @JavascriptInterface fun ajouterAgendaTelephone(titre: String, lieu: String, debut: Long, fin: Long, journee: Boolean): Boolean {
            return try {
                val i = Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI)
                    .putExtra(CalendarContract.Events.TITLE, titre).putExtra(CalendarContract.Events.EVENT_LOCATION, lieu)
                    .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, debut).putExtra(CalendarContract.EXTRA_EVENT_END_TIME, fin)
                    .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, journee)
                principal.post { try { startActivity(i) } catch (e: Exception) { appelerJs("App.toast('Aucune appli d\\'agenda trouvée sur ce téléphone.')") } }
                true
            } catch (e: Exception) { false }
        }

        // ---- Rappels ----
        @JavascriptInterface fun rappels(json: String) { Rappel.enregistrer(this@MainActivity, json) }
        /** Tâches cochées avec le bouton « Fait » d'une notification, rendues une seule fois. */
        @JavascriptInterface fun faitsNotification(): String = Rappel.prendreFaits(this@MainActivity)
        @JavascriptInterface fun reportsValides(json: String) { Rappel.reportsValides(this@MainActivity, json) }
        /** Ouvre un document joint à une réservation avec l'appli du téléphone qui sait le lire. */
        @JavascriptInterface fun ouvrirDocument(nom: String, type: String, base64: String): Boolean = try {
            val d = File(cacheDir, "partage/doc"); d.mkdirs()
            d.listFiles()?.forEach { it.delete() }
            val f = File(d, nom.replace(Regex("[^A-Za-z0-9_.-]"), "_").takeLast(80).trimStart('.').ifEmpty { "document" })
            f.writeBytes(Base64.decode(base64, Base64.DEFAULT))
            val u = FileProvider.getUriForFile(this@MainActivity, "fr.superpapa.fichiers", f)
            startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(u, type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (e: Exception) { false }

        // ---- Liens, partage, sauvegarde ----
        @JavascriptInterface fun ouvrir(url: String): Boolean = ouvrirExterne(url)
        @JavascriptInterface fun partagerTexte(titre: String, texte: String) {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, titre).putExtra(Intent.EXTRA_TEXT, texte)
            principal.post { try { startActivity(Intent.createChooser(i, titre)) } catch (e: Exception) { } }
        }
        @JavascriptInterface fun enregistrerFichier(nom: String, contenu: String, type: String) {
            aEnregistrerOctets = null; aEnregistrer = contenu
            principal.post {
                try {
                    @Suppress("DEPRECATION")
                    startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, nom), CODE_ENREGISTRER)
                } catch (e: Exception) {
                    // Secours : partage du fichier
                    aEnregistrer = null
                    try {
                        val d = File(cacheDir, "partage"); d.mkdirs()
                        val f = File(d, nom.replace(Regex("[^A-Za-z0-9_.-]"), "_")); f.writeText(contenu)
                        val u = FileProvider.getUriForFile(this@MainActivity, "fr.superpapa.fichiers", f)
                        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), nom))
                        appelerJs("App.enregistre(true)")
                    } catch (e2: Exception) { appelerJs("App.enregistre(false)") }
                }
            }
        }

        // ---- Mises à jour ----
        @JavascriptInterface fun enregistrerBinaire(nom: String, base64: String, type: String) {
            val octets = try { Base64.decode(base64, Base64.DEFAULT) } catch (e: Exception) { appelerJs("App.enregistre(false)"); return }
            principal.post {
                aEnregistrer = null; aEnregistrerOctets = octets
                try { @Suppress("DEPRECATION") startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, nom), CODE_ENREGISTRER) }
                catch (e: Exception) { aEnregistrerOctets = null; appelerJs("App.enregistre(false)") }
            }
        }
        @JavascriptInterface fun lampe(allume: Boolean): Boolean = try {
            val cm = getSystemService(CAMERA_SERVICE) as android.hardware.camera2.CameraManager
            val c = cm.cameraIdList.firstOrNull { cm.getCameraCharacteristics(it).get(android.hardware.camera2.CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
            if (c == null) false else { cm.setTorchMode(c, allume); lampeId = if (allume) c else null; true }
        } catch (e: Exception) { false }
        @JavascriptInterface fun chercherMaj(): Boolean { Maj.chercher(this@MainActivity); return true }
        @JavascriptInterface fun installerMaj() { Maj.installer(this@MainActivity) }

        // ---- Signalement d'erreur (bouton « ? ») ----
        @JavascriptInterface fun signaler(page: String, texte: String): Boolean {
            if (ADRESSE_SIGNALEMENT.isBlank()) return false
            principal.post {
                try {
                    startActivity(Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:$ADRESSE_SIGNALEMENT"))
                        .putExtra(Intent.EXTRA_SUBJECT, "Super Papa ${BuildConfig.VERSION_NAME} : erreur sur $page")
                        .putExtra(Intent.EXTRA_TEXT, texte))
                } catch (e: Exception) { }
            }
            return true
        }
        @JavascriptInterface fun rapport(texte: String) { Log.i(ETIQUETTE, texte) }

        // ---- Domotique ----
        /** Exécute une requête domotique (http, udp, tcp, ws, wol, tuya) en arrière-plan ; réponse par App.domoReponse(rappel, json). */
        /** « Mon bâtiment » : lit une base publique quand la page n'en a pas le droit elle-même. Seulement ces sites, en lecture. */
        @JavascriptInterface fun lireWeb(url: String, reponse: String) {
            Thread {
                var code = 0; var corps = ""
                try {
                    val u = java.net.URL(url)
                    val permis = u.protocol == "https" && listOf(".gouv.fr", ".geopf.fr", ".ign.fr", ".bdnb.io").any { u.host.endsWith(it) }
                    if (permis) {
                        val c = u.openConnection() as java.net.HttpURLConnection
                        c.connectTimeout = 10_000; c.readTimeout = 20_000; c.instanceFollowRedirects = false; c.setRequestProperty("Accept", "application/json")
                        code = c.responseCode
                        val flux = if (code in 200..299) c.inputStream else c.errorStream
                        val sortie = java.io.ByteArrayOutputStream(); val bloc = ByteArray(16384)
                        flux?.use { e -> while (true) { val n = e.read(bloc); if (n < 0) break; sortie.write(bloc, 0, n); if (sortie.size() > 8_000_000) throw java.io.IOException("trop long") } }
                        corps = sortie.toString("UTF-8"); c.disconnect()
                    }
                } catch (e: Exception) { code = 0; corps = "" }
                appelerJs("App.webReponse && App.webReponse(" + JSONObject.quote(reponse) + "," + code + "," + JSONObject.quote(corps) + ")")
            }.start()
        }
        @JavascriptInterface fun domo(requete: String, rappel: String) {
            Thread {
                val res = try {
                    Domotique.executer(this@MainActivity, JSONObject(requete)).toString()
                } catch (e: Throwable) {
                    "{\"ok\":false,\"erreur\":\"Requête illisible.\"}"
                }
                appelerJs("App.domoReponse(" + JSONObject.quote(rappel) + "," + JSONObject.quote(res) + ")")
            }.start()
        }
        /** Cherche les appareils de la maison (~6 s) ; réponse par App.domoReponse(rappel, liste json). */
        @JavascriptInterface fun domoDecouvrir(rappel: String) {
            Thread {
                val res = try { Domotique.decouvrir(this@MainActivity).toString() } catch (e: Throwable) { "[]" }
                appelerJs("App.domoReponse(" + JSONObject.quote(rappel) + "," + JSONObject.quote(res) + ")")
            }.start()
        }
        @JavascriptInterface fun domoProgrammer(json: String) {
            Thread { try { Domotique.programmer(this@MainActivity, json) } catch (e: Throwable) { } }.start()
        }
        @JavascriptInterface fun domoCamera(url: String, nom: String) {
            principal.post {
                try { startActivity(Intent(this@MainActivity, CameraActivity::class.java).putExtra("url", url).putExtra("nom", nom)) }
                catch (e: Exception) { appelerJs("App.toast('Impossible d\\'ouvrir la caméra.')") }
            }
        }
        /** Lance l'appli si elle est installée (rend true), sinon ouvre sa fiche Play Store (rend false). */
        @JavascriptInterface fun ouvrirOuInstaller(paquet: String): Boolean {
            val p = paquet.trim()
            if (p.isEmpty()) return false
            val i = try { packageManager.getLaunchIntentForPackage(p) } catch (e: Exception) { null }
            if (i != null) {
                principal.post { try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { ouvrirFichePlay(p) } }
                return true
            }
            principal.post { ouvrirFichePlay(p) }
            return false
        }
        private fun ouvrirFichePlay(p: String) {
            try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + Uri.encode(p))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            catch (e: Exception) { ouvrirExterne("https://play.google.com/store/apps/details?id=" + Uri.encode(p)) }
        }
        /** Ouvre l'assistant vocal du téléphone ; rend false s'il n'y en a pas. */
        @JavascriptInterface fun assistantVocal(): Boolean {
            val choix = listOf(Intent(Intent.ACTION_VOICE_COMMAND), Intent("android.intent.action.ASSIST"))
            for (i in choix) {
                val dispo = try { i.resolveActivity(packageManager) != null } catch (e: Exception) { false }
                if (dispo) {
                    principal.post { try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) { } }
                    return true
                }
            }
            return false
        }
        /** Le téléphone est-il connecté à un réseau Wi-Fi ? */
        @Suppress("DEPRECATION")
        @JavascriptInterface fun wifiActif(): Boolean = try {
            val cm = getSystemService(CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
            cm.allNetworks.any { cm.getNetworkCapabilities(it)?.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI) == true }
        } catch (e: Throwable) { false }
    }

    private fun lireAgenda(debut: Long, fin: Long): String {
        val r = JSONArray()
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED) return "null"
        try {
            val b = CalendarContract.Instances.CONTENT_URI.buildUpon()
            ContentUris.appendId(b, debut); ContentUris.appendId(b, fin)
            contentResolver.query(b.build(), arrayOf(CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.EVENT_LOCATION),
                null, null, CalendarContract.Instances.BEGIN + " ASC")?.use { c ->
                while (c.moveToNext() && r.length() < 300) {
                    r.put(JSONObject().put("titre", c.getString(0) ?: "").put("debut", c.getLong(1)).put("fin", c.getLong(2)).put("journee", c.getInt(3) == 1).put("lieu", c.getString(4) ?: ""))
                }
            }
        } catch (e: Exception) { return "null" }
        return r.toString()
    }

    companion object {
        const val ETIQUETTE = "SUPERPAPA"
        const val PREFS = "superpapa"
        const val CODE_DICTEE = 42
        const val CODE_FICHIER = 43
        const val CODE_ENREGISTRER = 44
        /** Adresse de signalement des erreurs : à compléter plus tard. */
        const val ADRESSE_SIGNALEMENT = ""
    }
}
