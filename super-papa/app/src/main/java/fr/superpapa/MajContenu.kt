package fr.superpapa

import android.content.Context
import android.webkit.MimeTypeMap
import android.webkit.WebResourceResponse
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * Mise à jour directement dans l'appli, sans rien réinstaller : les pages et contenus nouveaux
 * sont téléchargés, vérifiés un par un, puis l'appli repart aussitôt sur la nouvelle version.
 * Si une mise à jour demande une nouvelle appli complète, on passe à la méthode suivante (Maj).
 */
object MajContenu {
    const val ADRESSE = "https://raw.githubusercontent.com/hadesdray-crypto/test-fabrication/main/super-papa/web-version.json"
    @Volatile private var occupe = false

    private fun dossier(c: Context) = File(c.filesDir, "web")
    fun versionIntegree(c: Context): Int = try { c.assets.open("web/version-web.txt").bufferedReader().use { it.readText().trim().toInt() } } catch (e: Exception) { 0 }
    private fun versionTelechargee(c: Context): Int = try { File(dossier(c), "version-web.txt").readText().trim().toInt() } catch (e: Exception) { 0 }
    /** Les fichiers téléchargés ne servent que s'ils sont plus récents que ceux livrés avec l'appli. */
    fun utiliseTelechargement(c: Context) = versionTelechargee(c) > versionIntegree(c)
    fun versionActive(c: Context) = maxOf(versionTelechargee(c), versionIntegree(c))

    /** Après l'installation d'une appli plus récente, les anciens fichiers téléchargés ne servent plus : on les efface. */
    fun nettoyer(c: Context) { if (!utiliseTelechargement(c)) dossier(c).deleteRecursively() }

    /** Sert les pages : version téléchargée si elle existe, sinon celle livrée avec l'appli. */
    class Lecteur(private val c: Context) : WebViewAssetLoader.PathHandler {
        private val integre = WebViewAssetLoader.AssetsPathHandler(c)
        override fun handle(path: String): WebResourceResponse? {
            if (path.startsWith("web/") && utiliseTelechargement(c)) {
                val f = File(dossier(c), path.removePrefix("web/"))
                if (f.isFile && f.canonicalPath.startsWith(dossier(c).canonicalPath)) {
                    val ext = f.extension.lowercase()
                    val type = when (ext) { "js" -> "text/javascript"; "css" -> "text/css"; "html" -> "text/html"; "json" -> "application/json"; else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext) ?: "application/octet-stream" }
                    return WebResourceResponse(type, "utf-8", FileInputStream(f))
                }
            }
            return integre.handle(path)
        }
    }

    fun lire(url: String): String? = try {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 10_000; c.readTimeout = 15_000; c.useCaches = false
        val t = if (c.responseCode in 200..299) c.inputStream.bufferedReader().use { it.readText() } else null
        c.disconnect(); t
    } catch (e: Exception) { null }

    /** Télécharge et vérifie tous les fichiers, puis remplace l'ancienne version d'un coup. Retourne null si tout est bon. */
    fun installer(c: Context, manifeste: JSONObject, forcerCode: Int? = null, progres: (Int) -> Unit): String? {
        if (occupe) return "Une mise à jour est déjà en cours."
        occupe = true
        try {
            val fichiers: JSONArray = manifeste.optJSONArray("fichiers") ?: return "Liste des fichiers absente."
            val tmp = File(c.filesDir, "web-nouveau"); tmp.deleteRecursively(); tmp.mkdirs()
            for (i in 0 until fichiers.length()) {
                val o = fichiers.getJSONObject(i)
                val nom = o.getString("nom")
                if (nom.contains("..") || nom.startsWith("/") || nom.contains("\\")) return "Nom de fichier refusé : $nom"
                val f = File(tmp, nom); f.parentFile?.mkdirs()
                var erreur: String? = "Téléchargement impossible : vérifie Internet puis réessaie."
                for (essai in 1..3) { // trois essais par fichier
                    if (telecharger(o.getString("url"), f) && sha256(f) == o.optString("sha256").lowercase()) { erreur = null; break }
                    f.delete()
                }
                if (erreur != null) { tmp.deleteRecursively(); return erreur }
                progres((100 * (i + 1)) / fichiers.length())
            }
            File(tmp, "version-web.txt").writeText((forcerCode ?: manifeste.optInt("code")).toString())
            val actuel = dossier(c)
            actuel.deleteRecursively() // l'ancienne version ne sert plus
            if (!tmp.renameTo(actuel)) { tmp.copyRecursively(actuel, true); tmp.deleteRecursively() }
            return null
        } catch (e: Exception) {
            return "Mise à jour interrompue : ${e.message}"
        } finally { occupe = false }
    }

    /** Pour le test automatique : manifeste construit sur les fichiers livrés, téléchargés depuis la version publiée « sha ». */
    /** Tous les fichiers de la page, sous-dossiers compris (ex. bijoux/…). */
    private fun lister(c: Context, dossier: String, prefixe: String, sortie: MutableList<String>) {
        for (nom in c.assets.list(dossier) ?: emptyArray()) {
            val enfants = c.assets.list("$dossier/$nom")
            if (enfants != null && enfants.isNotEmpty()) lister(c, "$dossier/$nom", "$prefixe$nom/", sortie) else sortie.add(prefixe + nom)
        }
    }

    fun manifesteTest(c: Context, sha: String): JSONObject {
        val l = JSONArray()
        val noms = ArrayList<String>(); lister(c, "web", "", noms)
        for (nom in noms) {
            if (nom == "version-web.txt") continue
            val md = MessageDigest.getInstance("SHA-256")
            c.assets.open("web/$nom").use { s -> val t = ByteArray(65536); var n = s.read(t); while (n > 0) { md.update(t, 0, n); n = s.read(t) } }
            l.put(JSONObject().put("nom", nom).put("sha256", md.digest().joinToString("") { "%02x".format(it) })
                .put("url", "https://raw.githubusercontent.com/hadesdray-crypto/test-fabrication/$sha/super-papa/app/src/main/assets/web/$nom"))
        }
        return JSONObject().put("code", 0).put("fichiers", l)
    }
    fun effacer(c: Context) { dossier(c).deleteRecursively() }

    private fun telecharger(url: String, f: File): Boolean = try {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15_000; c.readTimeout = 30_000; c.useCaches = false
        val ok = c.responseCode in 200..299
        if (ok) c.inputStream.use { ins -> FileOutputStream(f).use { ins.copyTo(it) } }
        c.disconnect(); ok
    } catch (e: Exception) { false }

    private fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { s -> val t = ByteArray(64 * 1024); var n = s.read(t); while (n > 0) { md.update(t, 0, n); n = s.read(t) } }
        return md.digest().joinToString("") { "%02x".format(it) }
    }
}
