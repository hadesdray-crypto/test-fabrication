package fr.monarchitecte

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.provider.Settings
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import android.speech.tts.Voice
import android.util.Base64
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Locale

private const val ADRESSE = "file:///android_asset/www/index.html"
private const val MAJ = "https://raw.githubusercontent.com/hadesdray-crypto/test-fabrication/main/architecte/version.json"
private const val AUTORITE = "fr.monarchitecte.fichiers"
private const val ETIQUETTE = "ARCHITECTE"
private const val CHOIX = 41
private const val DICTEE = 42
private const val ENREGISTRER = 43
private const val POSITION = 9
private const val CAMERA = 10
private const val ACCES = 11

// Mon Architecte : la page est dans l'appli (assets/www). Ce fichier est la coque : WebView et pont « Natif ».
class MainActivity : Activity() {
    private lateinit var cadre: FrameLayout
    private var web: WebView? = null
    private var pageChargee = false
    private var essaiDemande = false
    private var essaiLance = false
    private var plantages = 0
    private var dernierPlantage = 0L

    private var rappelFichiers: ValueCallback<Array<Uri>>? = null
    private var photoEnCours: File? = null
    private var rappelPosition: GeolocationPermissions.Callback? = null
    private var originePosition = ""
    private var demandeCamera: PermissionRequest? = null
    private var photoApresAccord = false
    @Volatile private var aEnregistrer: File? = null

    private var tts: TextToSpeech? = null
    @Volatile private var ttsPret = false
    private var vueImpression: WebView? = null

    // gros fichier reçu de la page en plusieurs morceaux
    private var fichierMorceaux: File? = null
    private var fluxMorceaux: FileOutputStream? = null
    private var resteB64 = ""

    private var apkEnAttente: File? = null
    private var majEnCours = false

    override fun onCreate(etat: Bundle?) {
        super.onCreate(etat)
        cadre = FrameLayout(this)
        cadre.setBackgroundColor(Color.parseColor("#f4f1ea"))
        setContentView(cadre)
        // marges égales aux barres du système : aucun bouton caché (Android 15 et plus)
        ViewCompat.setOnApplyWindowInsetsListener(cadre) { v, ins ->
            val types = WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or
                (if (Build.VERSION.SDK_INT >= 35) WindowInsetsCompat.Type.ime() else 0)
            val b = ins.getInsets(types)
            v.setPadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        val barres = WindowCompat.getInsetsController(window, cadre)
        barres.isAppearanceLightStatusBars = true
        barres.isAppearanceLightNavigationBars = true

        // fichier en attente de « où enregistrer », si Android a relancé l'appli pendant le choix
        aEnregistrer = etat?.getString("aEnregistrer")?.let { File(it) }

        tts = TextToSpeech(this) { st ->
            ttsPret = (st == TextToSpeech.SUCCESS)
            if (ttsPret) {
                tts?.language = Locale.FRANCE
                js("window.voixPretes && window.voixPretes()")
            }
        }

        essaiDemande = intent?.getBooleanExtra("autotest", false) == true
        creerPage()

        if (etat == null) File(cacheDir, "maj").listFiles()?.forEach { it.delete() }
        // au tout premier lancement, les accès sont demandés une seule fois (caméra pour mesurer, position pour « ici ») ; ensuite, plus jamais d'office
        val reglages = getSharedPreferences("coque", MODE_PRIVATE)
        if (etat == null && !essaiDemande && !reglages.getBoolean("accesDemandes", false)) {
            reglages.edit().putBoolean("accesDemandes", true).apply()
            val manque = arrayOf(Manifest.permission.CAMERA, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
                .filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
            if (manque.isNotEmpty()) cadre.postDelayed({ if (!isFinishing) requestPermissions(manque.toTypedArray(), ACCES) }, 1200)
        }
        cadre.postDelayed({ if (!essaiDemande && !essaiLance) verifierMaj(false) }, 4000)
    }

    @Suppress("DEPRECATION")
    private fun creerPage() {
        val w = WebView(this)
        web = w
        pageChargee = false
        w.setBackgroundColor(Color.parseColor("#f4f1ea"))
        cadre.addView(w, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))

        val s = w.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.databaseEnabled = true
        s.allowFileAccess = false // file:///android_asset reste lisible
        s.allowUniversalAccessFromFileURLs = true // la page interroge les services en ligne (cadastre, etc.)
        s.setGeolocationEnabled(true)
        s.mediaPlaybackRequiresUserGesture = false // l'image de la caméra démarre seule (mesure, code-barres)
        w.addJavascriptInterface(Pont(), "Natif")

        w.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (!r.isForMainFrame) return false
                val u = r.url
                if (u.toString().startsWith("file:///android_asset/")) return false
                // liens externes : ouverts dans l'appli correspondante
                if (u.scheme in listOf("http", "https", "mailto", "tel", "geo")) ouvrirDehors(u)
                return true
            }
            override fun onPageFinished(v: WebView, url: String) {
                pageChargee = true
                lancerEssai()
            }
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) {
                if (r.isForMainFrame) Log.i(ETIQUETTE, "Erreur de chargement : " + e.description)
            }
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean {
                relancerPage(v)
                return true
            }
        }

        w.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                val lieu = if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) " (ligne " + m.lineNumber() + " de " + m.sourceId().substringAfterLast('/') + ")" else ""
                Log.i(ETIQUETTE, m.message() + lieu)
                return true
            }
            override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                if (positionAutorisee()) callback.invoke(origin, true, false)
                else {
                    rappelPosition = callback
                    originePosition = origin
                    requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), POSITION)
                }
            }
            // La page demande la caméra (mesure d'une pièce, code-barres) : seulement l'image, seulement pour la page de l'appli.
            override fun onPermissionRequest(r: PermissionRequest) {
                runOnUiThread {
                    val video = r.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
                    if (!video || !r.origin.toString().startsWith("file://")) { r.deny(); return@runOnUiThread }
                    if (cameraAutorisee()) r.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                    else {
                        demandeCamera?.deny()
                        demandeCamera = r
                        requestPermissions(arrayOf(Manifest.permission.CAMERA), CAMERA)
                    }
                }
            }
            override fun onPermissionRequestCanceled(r: PermissionRequest) { if (demandeCamera == r) demandeCamera = null }
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                rappelFichiers?.onReceiveValue(null)
                rappelFichiers = cb
                photoEnCours = null
                // « Prendre une photo » : l'appareil photo du téléphone ; s'il manque, on passe au choix d'un fichier
                if (p.isCaptureEnabled) {
                    // l'appli déclare la caméra : Android exige l'accord avant d'ouvrir l'appareil photo
                    if (!cameraAutorisee()) { photoApresAccord = true; requestPermissions(arrayOf(Manifest.permission.CAMERA), CAMERA); return true }
                    if (lancerPhoto()) return true
                }
                val types = p.acceptTypes?.filter { it.contains("/") } ?: emptyList()
                val i = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(if (types.size == 1) types[0] else "*/*")
                if (types.size > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toTypedArray())
                if (p.mode == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                return try { startActivityForResult(i, CHOIX); true } catch (e: Exception) { rappelFichiers = null; false }
            }
        }
        w.loadUrl(ADRESSE)
    }

    /** Le moteur de la page s'est arrêté (mémoire, pilote graphique) : on refait une page au lieu de planter. */
    private fun relancerPage(morte: WebView) {
        if (morte !== web) return
        Log.i(ETIQUETTE, "Le moteur de la page s'est arrêté : rechargement.")
        if (essaiLance) Log.i(ETIQUETTE, "AUTOTEST FIN ECHEC moteur de page arrêté")
        cadre.removeView(morte)
        morte.destroy()
        web = null
        rappelFichiers = null
        rappelPosition = null
        val t = SystemClock.elapsedRealtime()
        plantages = if (t - dernierPlantage < 60000) plantages + 1 else 1
        dernierPlantage = t
        if (plantages <= 3) creerPage()
        else if (!isFinishing) AlertDialog.Builder(this).setTitle("Problème d'affichage")
            .setMessage("La page s'arrête à répétition. Fermez les autres applications puis rouvrez Mon Architecte.")
            .setCancelable(false).setPositiveButton("Fermer") { _, _ -> finish() }.show()
    }

    private fun js(code: String) { runOnUiThread { web?.evaluateJavascript(code, null) } }

    private fun message(texte: String) { runOnUiThread { Toast.makeText(this, texte, Toast.LENGTH_LONG).show() } }

    private fun ouvrirDehors(u: Uri) {
        try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (e: Exception) { message("Aucune application pour ouvrir ce lien.") }
    }

    private fun cameraAutorisee(): Boolean = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED

    private fun lancerPhoto(): Boolean = try {
        val f = File(File(cacheDir, "partage").apply { mkdirs() }, "photo-" + System.currentTimeMillis() + ".jpg")
        val u = adresseFichier(f)
        val a = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, u)
            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        a.clipData = ClipData.newRawUri("", u)
        photoEnCours = f
        startActivityForResult(a, CHOIX)
        true
    } catch (e: Exception) { photoEnCours = null; false }

    private fun positionAutorisee(): Boolean =
        checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
        checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    override fun onRequestPermissionsResult(code: Int, perms: Array<out String>, res: IntArray) {
        super.onRequestPermissionsResult(code, perms, res)
        if (code == CAMERA) {
            val oui = cameraAutorisee()
            demandeCamera?.let { if (oui) it.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) else it.deny() }
            demandeCamera = null
            if (photoApresAccord) {
                photoApresAccord = false
                if (!(oui && lancerPhoto())) {
                    rappelFichiers?.onReceiveValue(null)
                    rappelFichiers = null
                    if (!oui) message("Sans l'appareil photo, choisissez une image déjà enregistrée.")
                }
            }
            return
        }
        if (code != POSITION) return
        rappelPosition?.invoke(originePosition, positionAutorisee(), false)
        rappelPosition = null
    }

    // ---------- essai automatique (fabrication) ----------
    private fun lancerEssai() {
        if (!essaiDemande || !pageChargee) return
        essaiDemande = false
        essaiLance = true
        cadre.postDelayed({ js("window.autotest && window.autotest()") }, 500)
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        setIntent(i)
        if (i.getBooleanExtra("autotest", false)) { essaiDemande = true; lancerEssai() }
    }

    // ---------- cycle de vie ----------
    override fun onPause() {
        web?.evaluateJavascript("window.appPause && window.appPause()", null)
        web?.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        web?.onResume()
        val f = apkEnAttente
        if (f != null && f.exists() && (Build.VERSION.SDK_INT < 26 || packageManager.canRequestPackageInstalls())) installer(f)
    }

    override fun onSaveInstanceState(sortie: Bundle) {
        super.onSaveInstanceState(sortie)
        aEnregistrer?.let { sortie.putString("aEnregistrer", it.path) }
    }

    override fun onDestroy() {
        tts?.shutdown()
        try { fluxMorceaux?.close() } catch (e: Exception) { }
        web?.let { cadre.removeView(it); it.destroy() }
        web = null
        super.onDestroy()
    }

    // la flèche retour d'Android revient en arrière dans l'appli
    @Deprecated("API Activity")
    override fun onBackPressed() {
        val w = web
        if (w == null) { demanderQuitter(); return }
        w.evaluateJavascript("window.retourArriere ? window.retourArriere() : false") { r ->
            if (r != "true") demanderQuitter()
        }
    }

    private fun demanderQuitter() {
        if (isFinishing) return
        AlertDialog.Builder(this).setTitle("Quitter l'application ?").setMessage("Voulez-vous fermer Mon Architecte ?")
            .setPositiveButton("Quitter") { _, _ -> finish() }.setNegativeButton("Rester", null).show()
    }

    @Deprecated("API Activity")
    override fun onActivityResult(code: Int, resultat: Int, data: Intent?) {
        super.onActivityResult(code, resultat, data)
        if (code == DICTEE) {
            val t = data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() ?: ""
            rendreDictee(t)
            return
        }
        if (code == ENREGISTRER) {
            val source = aEnregistrer
            aEnregistrer = null
            val u = data?.data
            if (resultat == RESULT_OK && u != null && source != null) Thread {
                val ok = try {
                    contentResolver.openOutputStream(u, "wt")?.use { sortie -> source.inputStream().use { it.copyTo(sortie) }; true } ?: false
                } catch (e: Exception) { false }
                source.delete()
                message(if (ok) "Fichier enregistré." else "Enregistrement impossible à cet endroit.")
            }.start()
            else source?.delete()
            return
        }
        if (code != CHOIX) return
        val photo = photoEnCours
        photoEnCours = null
        val res: Array<Uri>? = if (resultat != RESULT_OK) null
            else if (photo != null) (if (photo.length() > 0) arrayOf(adresseFichier(photo)) else null)
            else data?.clipData?.let { c -> Array(c.itemCount) { k -> c.getItemAt(k).uri } } ?: data?.data?.let { arrayOf(it) }
        rappelFichiers?.onReceiveValue(res)
        rappelFichiers = null
    }

    private fun rendreDictee(t: String) { js("window.recevoirDictee && window.recevoirDictee(" + JSONObject.quote(t) + ")") }

    // ---------- fichiers ----------
    private fun adresseFichier(f: File): Uri = FileProvider.getUriForFile(this, AUTORITE, f)

    private fun nomSur(n: String) = n.substringAfterLast('/').replace(Regex("[^\\p{L}\\p{N} ._()-]"), "_").trimStart('.').takeLast(120).ifBlank { "document" }

    private fun fichierPartage(nom: String): File {
        val dossier = File(cacheDir, "partage").apply { mkdirs() }
        // on efface seulement les anciens fichiers : une appli peut être encore en train de lire le dernier
        dossier.listFiles()?.filter { it.lastModified() < System.currentTimeMillis() - 3600000 }?.forEach { it.delete() }
        return File(dossier, nomSur(nom))
    }

    private fun partagerLeFichier(f: File, type: String) {
        val uri = adresseFichier(f)
        val i = Intent(Intent.ACTION_SEND).setType(type.ifBlank { "*/*" }).putExtra(Intent.EXTRA_STREAM, uri)
            .putExtra(Intent.EXTRA_SUBJECT, f.name.substringBeforeLast('.')).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        i.clipData = ClipData.newRawUri("", uri)
        runOnUiThread {
            try { startActivity(Intent.createChooser(i, "Envoyer avec…")) } catch (e: Exception) { message("Envoi impossible.") }
        }
    }

    private fun enregistrerLeFichier(f: File, type: String) {
        runOnUiThread {
            aEnregistrer = f
            val i = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type.ifBlank { "*/*" }).putExtra(Intent.EXTRA_TITLE, f.name)
            try { startActivityForResult(i, ENREGISTRER) }
            catch (e: Exception) { aEnregistrer = null; message("Utilisez plutôt « Envoyer » sur ce téléphone.") }
        }
    }

    // ---------- impression ----------
    private fun lancerImpression(html: String, titre: String, paysage: Boolean, format: String) {
        val w = WebView(this)
        vueImpression = w
        w.webViewClient = object : WebViewClient() {
            private var fait = false
            override fun onPageFinished(v: WebView, url: String) {
                if (fait) return
                fait = true
                // petite attente : les images du document finissent de se dessiner
                v.postDelayed({
                    try {
                        val taille = if (format.equals("A3", true)) PrintAttributes.MediaSize.ISO_A3 else PrintAttributes.MediaSize.ISO_A4
                        val reglages = PrintAttributes.Builder().setMediaSize(if (paysage) taille.asLandscape() else taille.asPortrait()).build()
                        val nom = titre.ifBlank { "Mon Architecte" }
                        (getSystemService(Context.PRINT_SERVICE) as PrintManager).print(nom, v.createPrintDocumentAdapter(nom), reglages)
                    } catch (e: Exception) { message("Impression indisponible sur ce téléphone.") }
                }, 500)
            }
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean {
                if (v === vueImpression) vueImpression = null
                v.destroy()
                message("Impression interrompue.")
                return true
            }
        }
        w.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
    }

    // ---------- mise à jour de l'appli, directement depuis l'appli ----------
    private fun versionLocale(): Long {
        val i = packageManager.getPackageInfo(packageName, 0)
        return if (Build.VERSION.SDK_INT >= 28) i.longVersionCode else @Suppress("DEPRECATION") i.versionCode.toLong()
    }
    private fun nomVersion(): String = packageManager.getPackageInfo(packageName, 0).versionName ?: ""

    private fun verifierMaj(manuel: Boolean) {
        Thread {
            try {
                val c = URL(MAJ + "?t=" + System.currentTimeMillis()).openConnection() as HttpURLConnection
                c.connectTimeout = 15000
                c.readTimeout = 15000
                c.useCaches = false
                val j = JSONObject(c.inputStream.bufferedReader().use { it.readText() })
                val code = j.getLong("code")
                if (code > versionLocale()) {
                    val liste = j.optJSONArray("changes")
                    val texte = StringBuilder()
                    if (liste != null) for (k in 0 until liste.length()) texte.append("• ").append(liste.getString(k)).append("\n")
                    val nom = j.optString("nom", "1.0.$code")
                    val adresse = j.getString("apk")
                    val sha = j.getString("sha256")
                    runOnUiThread { proposerMaj(nom, texte.toString(), adresse, sha, code) }
                } else if (manuel) message("L'appli est à jour (version " + nomVersion() + ").")
            } catch (e: Exception) {
                if (manuel) message("Impossible de vérifier pour le moment. Vérifiez la connexion Internet.")
            }
        }.start()
    }

    private fun proposerMaj(nom: String, changements: String, adresse: String, sha: String, code: Long) {
        if (isFinishing || isDestroyed || majEnCours) return
        majEnCours = true
        val txt = TextView(this).apply { text = "Ce qui change :\n\n" + changements + "\nVos projets sont gardés."; textSize = 16f; setPadding(60, 30, 60, 10) }
        val defile = ScrollView(this).apply { addView(txt) }
        AlertDialog.Builder(this)
            .setTitle("Nouvelle version " + nom)
            .setView(defile)
            .setPositiveButton("Mettre à jour") { _, _ -> telecharger(adresse, sha, code) }
            .setNegativeButton("Plus tard") { _, _ -> majEnCours = false }
            .setOnCancelListener { majEnCours = false }
            .show()
    }

    private fun telecharger(adresse: String, sha: String, code: Long) {
        val barre = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100 }
        val txt = TextView(this).apply { text = "Téléchargement… 0 %"; textSize = 18f }
        val boite = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(60, 40, 60, 20); addView(txt); addView(barre) }
        val d = AlertDialog.Builder(this).setTitle("Mise à jour").setView(boite).setCancelable(false).show()
        Thread {
            val dossier = File(cacheDir, "maj").apply { mkdirs() }
            dossier.listFiles()?.forEach { it.delete() }
            val f = File(dossier, "architecte-$code.apk")
            try {
                if (!adresse.startsWith("https://")) throw Exception("adresse refusée")
                val c = URL(adresse).openConnection() as HttpURLConnection
                c.connectTimeout = 20000
                c.readTimeout = 30000
                if (c.responseCode != 200) throw Exception("réponse " + c.responseCode)
                val total = c.contentLength.toLong()
                val empreinte = MessageDigest.getInstance("SHA-256")
                c.inputStream.use { entree -> f.outputStream().use { sortie ->
                    val tampon = ByteArray(32768)
                    var lu = 0L
                    var avant = -1
                    while (true) {
                        val n = entree.read(tampon)
                        if (n < 0) break
                        sortie.write(tampon, 0, n)
                        empreinte.update(tampon, 0, n)
                        lu += n
                        val pc = if (total > 0) (lu * 100 / total).toInt() else -1
                        if (pc != avant) { avant = pc; runOnUiThread { barre.progress = pc; txt.text = "Téléchargement… $pc %" } }
                    }
                } }
                val obtenu = empreinte.digest().joinToString("") { "%02x".format(it) }
                if (!obtenu.equals(sha, true)) throw Exception("fichier abîmé")
                runOnUiThread { majEnCours = false; if (!isDestroyed) { d.dismiss(); installer(f) } }
            } catch (e: Exception) {
                Log.i(ETIQUETTE, "Mise à jour : $e")
                f.delete()
                runOnUiThread { majEnCours = false; if (!isDestroyed) d.dismiss(); message("Mise à jour interrompue. Réessayez avec une bonne connexion.") }
            }
        }.start()
    }

    private fun installer(f: File) {
        if (isFinishing) return
        if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
            apkEnAttente = f
            AlertDialog.Builder(this).setTitle("Une seule fois")
                .setMessage("Android demande d'autoriser cette appli à installer ses mises à jour. Activez « Autoriser », puis revenez : l'installation continue toute seule.")
                .setPositiveButton("Continuer") { _, _ ->
                    try { startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))) } catch (e: Exception) { }
                }
                .setNegativeButton("Annuler") { _, _ -> apkEnAttente = null }.show()
            return
        }
        apkEnAttente = null
        val i = Intent(Intent.ACTION_VIEW).setDataAndType(adresseFichier(f), "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        try { startActivity(i) } catch (e: Exception) { message("Installation impossible sur ce téléphone.") }
    }

    // ---------- pont avec la page : window.Natif ----------
    inner class Pont {
        @JavascriptInterface
        fun partagerTexte(texte: String) {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texte)
            runOnUiThread { try { startActivity(Intent.createChooser(i, "Envoyer avec…")) } catch (e: Exception) { message("Envoi impossible.") } }
        }

        @JavascriptInterface
        fun copier(texte: String) {
            runOnUiThread { (getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("texte", texte)) }
        }

        @JavascriptInterface
        fun ouvrir(url: String) {
            val u = Uri.parse(url)
            if (u.scheme == "https") runOnUiThread { ouvrirDehors(u) }
        }

        @JavascriptInterface
        fun partagerBinaire(b64: String, type: String, nom: String) {
            try {
                val f = fichierPartage(nom)
                f.writeBytes(Base64.decode(b64, Base64.DEFAULT))
                partagerLeFichier(f, type)
            } catch (e: Throwable) { message("Envoi impossible.") }
        }

        @JavascriptInterface
        fun enregistrerBinaire(b64: String, type: String, nom: String) {
            try {
                val f = fichierPartage(nom)
                f.writeBytes(Base64.decode(b64, Base64.DEFAULT))
                enregistrerLeFichier(f, type)
            } catch (e: Throwable) { message("Enregistrement impossible.") }
        }

        // gros fichiers : debutFichier, puis morceauFichier autant de fois que nécessaire, puis finFichier
        @JavascriptInterface
        fun debutFichier(nom: String) {
            try {
                fluxMorceaux?.close()
                val f = fichierPartage(nom)
                resteB64 = ""
                fichierMorceaux = f
                fluxMorceaux = FileOutputStream(f)
            } catch (e: Exception) { fluxMorceaux = null; fichierMorceaux = null }
        }

        @JavascriptInterface
        fun morceauFichier(b64: String) {
            val flux = fluxMorceaux ?: return
            try {
                // un morceau coupé n'importe où est accepté : le reste attend le morceau suivant
                val t = resteB64 + b64
                val n = t.length - t.length % 4
                flux.write(Base64.decode(t.substring(0, n), Base64.DEFAULT))
                resteB64 = t.substring(n)
            } catch (e: Throwable) {
                try { flux.close() } catch (x: Exception) { }
                fluxMorceaux = null
                fichierMorceaux?.delete()
                fichierMorceaux = null
            }
        }

        @JavascriptInterface
        fun finFichier(type: String, action: String) {
            val flux = fluxMorceaux
            val f = fichierMorceaux
            fluxMorceaux = null
            fichierMorceaux = null
            try {
                if (flux == null || f == null) throw Exception("aucun fichier")
                flux.close()
                if (resteB64.isNotEmpty()) throw Exception("fichier incomplet")
                if (action == "enregistrer") enregistrerLeFichier(f, type) else partagerLeFichier(f, type)
            } catch (e: Exception) { message("Le fichier n'a pas pu être préparé (place insuffisante ?).") }
        }

        @JavascriptInterface
        fun imprimer(html: String, titre: String, paysage: Boolean, format: String) {
            runOnUiThread { lancerImpression(html, titre, paysage, format) }
        }

        @JavascriptInterface
        fun dicter() {
            val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "fr-FR")
                .putExtra(RecognizerIntent.EXTRA_PROMPT, "Parlez…")
            runOnUiThread {
                try { startActivityForResult(i, DICTEE) }
                catch (e: Exception) { message("Dictée non disponible sur ce téléphone."); rendreDictee("") }
            }
        }

        @JavascriptInterface
        fun voix(): String {
            val a = JSONArray()
            val t = tts ?: return a.toString()
            if (!ttsPret) return a.toString()
            try {
                val liste: Set<Voice> = t.voices ?: emptySet()
                liste.filter { it.locale.language == "fr" }
                    .sortedWith(compareBy<Voice>({ it.isNetworkConnectionRequired }, { it.name }))
                    .forEach { a.put(JSONObject().put("nom", it.name).put("langue", it.locale.toLanguageTag()).put("horsLigne", !it.isNetworkConnectionRequired)) }
            } catch (e: Exception) { }
            return a.toString()
        }

        @JavascriptInterface
        fun parler(texte: String, nomVoix: String, aigu: Float, vitesse: Float) {
            val t = tts ?: return
            if (!ttsPret) return
            try {
                val v = t.voices?.firstOrNull { it.name == nomVoix }
                if (v != null) t.voice = v else t.language = Locale.FRANCE
            } catch (e: Exception) { }
            t.setPitch(aigu.coerceIn(0.5f, 2f))
            t.setSpeechRate(vitesse.coerceIn(0.5f, 2f))
            t.speak(texte, TextToSpeech.QUEUE_FLUSH, null, "lecture")
        }

        @JavascriptInterface
        fun taire() { tts?.stop() }

        @JavascriptInterface
        fun version(): String = nomVersion()

        @JavascriptInterface
        fun verifierMiseAJour() { runOnUiThread { verifierMaj(true) } }
    }
}
