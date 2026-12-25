package fr.superpapa

import android.app.Activity
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Typeface
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import android.widget.VideoView
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Messagerie privée entre deux téléphones : Super Papa et Assistant Mairie. Le même fichier sert aux deux applis.
 * - Un code partagé une seule fois relie les deux téléphones. Il donne la clé de chiffrement et l'adresse de la boîte.
 * - Tout est chiffré sur le téléphone (AES-256-GCM) avant de partir. Le relais gratuit (ntfy) ne voit que du texte illisible.
 * - Chaque message est gardé chez l'expéditeur et renvoyé tant que l'autre téléphone n'a pas répondu « bien reçu ».
 */
class Boite(val c: Context, nom: String) {
    private val dossier = File(c.noBackupFilesDir, nom).apply { mkdirs() }
    val medias = File(dossier, "medias").apply { mkdirs() }
    private val morceaux = File(dossier, "morceaux").apply { mkdirs() }
    private val fEtat = File(dossier, "etat.json")
    private val fMessages = File(dossier, "messages.json")
    private val verrou = Any()
    private var etat = lireObjet(fEtat)
    private var liste = lireListe(fMessages)
    private val fMaison = File(dossier, "maison.json")
    private var maison = lireObjet(fMaison)
    var arrivee: ((JSONObject) -> Unit)? = null
    var changement: (() -> Unit)? = null
    @Volatile var derniereErreur = ""

    init { if (etat.optString("moi").isEmpty()) { etat.put("moi", hex(alea(8))); ecrire(fEtat, etat.toString()) } }

    private fun lireObjet(f: File) = try { JSONObject(f.readText()) } catch (e: Exception) { JSONObject() }
    private fun lireListe(f: File) = try { JSONArray(f.readText()) } catch (e: Exception) { JSONArray() }
    /** Écriture sûre : une coupure ne peut pas abîmer le fichier. */
    private fun ecrire(f: File, t: String) { val n = File(f.path + ".neuf"); n.writeText(t); if (!n.renameTo(f)) { f.writeText(t); n.delete() } }

    // ---------- état ----------
    fun <T> avecEtat(f: (JSONObject) -> T): T = synchronized(verrou) { val r = f(etat); ecrire(fEtat, etat.toString()); r }
    fun lis(cle: String, defaut: String = ""): String = synchronized(verrou) { etat.optString(cle, defaut) }
    fun reglage(cle: String, defaut: String) = lis("r_$cle", defaut)
    val relie get() = lis("secret").isNotEmpty()

    fun creerCode(): String {
        val s = alea(16)
        avecEtat { oublier(it); it.put("secret", hex(s)) }
        return code()
    }
    private fun oublier(e: JSONObject) { for (k in listOf("autre", "contact", "secret")) e.remove(k); SERVEURS.indices.forEach { e.remove("depuis$it") } }
    fun code(): String {
        val s = lis("secret"); if (s.isEmpty()) return ""
        return "COEUR-" + base32(octets(s)).chunked(4).joinToString("-")
    }
    /** Rend un texte d'erreur, ou rien si le code est bon. Accepte le message entier dans lequel le code a été reçu. */
    fun rejoindre(texte: String): String {
        val brut = texte.uppercase().replace("Œ", "OE")
        val m = Regex("COEUR[\\s-]*((?:[A-Z2-7][\\s-]*){26})").find(brut) ?: return "Ce code n'est pas complet. Il commence par COEUR et contient 26 lettres ou chiffres."
        val s = debase32(m.groupValues[1].filter { it.isLetterOrDigit() }) ?: return "Ce code contient une erreur."
        if (hex(s) == lis("secret")) return "C'est le code de ce téléphone : il faut le saisir sur l'autre."
        avecEtat { oublier(it); it.put("secret", hex(s)) }
        return ""
    }
    fun couper() { try { if (relie) publier(JSONObject().put("k", "retrait"), null) } catch (e: Exception) { }; avecEtat { oublier(it) }; morceaux.listFiles()?.forEach { it.deleteRecursively() } }

    // ---------- chiffrement ----------
    private fun empreinte(sel: String): ByteArray = MessageDigest.getInstance("SHA-256").run { update(octets(lis("secret"))); update(sel.toByteArray()); digest() }
    private fun sujet() = "sp" + hex(empreinte("boite")).take(40)
    private fun chiffrer(clair: ByteArray): ByteArray {
        val iv = alea(12); val a = Cipher.getInstance("AES/GCM/NoPadding")
        a.init(Cipher.ENCRYPT_MODE, SecretKeySpec(empreinte("cle"), "AES"), GCMParameterSpec(128, iv))
        return iv + a.doFinal(clair)
    }
    private fun dechiffrer(x: ByteArray): ByteArray? = try {
        val a = Cipher.getInstance("AES/GCM/NoPadding")
        a.init(Cipher.DECRYPT_MODE, SecretKeySpec(empreinte("cle"), "AES"), GCMParameterSpec(128, x, 0, 12))
        a.doFinal(x, 12, x.size - 12)
    } catch (e: Exception) { null }

    // ---------- envoi ----------
    /** Essaie le relais principal, puis le relais de secours. */
    private fun publier(tete: JSONObject, donnees: ByteArray?) {
        val t = tete.put("de", lis("moi")).put("v", 1).toString().toByteArray()
        val clair = ByteArrayOutputStream()
        clair.write(byteArrayOf((t.size shr 24).toByte(), (t.size shr 16).toByte(), (t.size shr 8).toByte(), t.size.toByte()))
        clair.write(t); if (donnees != null) clair.write(donnees)
        val x = chiffrer(clair.toByteArray())
        val texte = Base64.encodeToString(x, Base64.NO_WRAP or Base64.URL_SAFE)
        var erreur: Exception? = null
        for (s in SERVEURS) {
            try {
                val h = URL("$s/${sujet()}").openConnection() as HttpURLConnection
                try {
                    h.connectTimeout = 15000; h.readTimeout = 60000; h.doOutput = true
                    h.setRequestProperty("User-Agent", "SuperPapa")
                    val corps: ByteArray
                    if (texte.length <= 3900) { h.requestMethod = "POST"; corps = texte.toByteArray() }
                    else { h.requestMethod = "PUT"; h.setRequestProperty("Filename", "m.bin"); h.setRequestProperty("Content-Type", "application/octet-stream"); corps = x }
                    h.setFixedLengthStreamingMode(corps.size)
                    h.outputStream.use { it.write(corps) }
                    val code = h.responseCode
                    if (code !in 200..299) throw Exception(if (code == 429) "relais trop sollicité" else "relais : réponse $code")
                    h.inputStream.use { it.readBytes() }
                    derniereErreur = ""
                    return
                } finally { h.disconnect() }
            } catch (e: Exception) { erreur = e; Log.i("LIEN", "envoi par $s : $e") }
        }
        derniereErreur = erreur?.message ?: "relais injoignable"
        throw erreur ?: Exception("relais injoignable")
    }

    /** Range un nouveau message et l'envoie. `piece` est un fichier déjà préparé, dans `medias`. */
    fun ajouterMessage(titre: String, texte: String, piece: File?, mime: String, grand: Boolean): JSONObject {
        val m = JSONObject().put("id", hex(alea(8))).put("de", "moi").put("t", System.currentTimeMillis()).put("titre", titre.take(200)).put("texte", texte.take(4000))
            .put("grand", grand).put("etat", "attente").put("fichier", piece?.name ?: "").put("mime", if (piece == null) "" else mime).put("taille", piece?.length() ?: 0L)
        synchronized(verrou) { liste.put(m); garder() }
        changement?.invoke(); return m
    }

    private val envoiEnCours = Any()
    /** Envoie tout ce qui attend. `renvoi` : aussi ce qui est parti sans avoir été reçu. */
    fun envoyerAttente(renvoi: Boolean = false, dejaLa: JSONObject? = null) {
        if (!relie) return
        synchronized(envoiEnCours) {
            val t = System.currentTimeMillis()
            val a = messages().filter { it.optString("de") == "moi" && t - it.optLong("t") < 14 * JOUR && (it.optString("etat") == "attente" || (renvoi && it.optString("etat") == "envoye")) }
            for (m in a) {
                if (!relie) return
                try {
                    envoyerUn(m, dejaLa?.optJSONArray(m.optString("id")))
                    modifier(m.optString("id")) { if (it.optString("etat") == "attente") it.put("etat", "envoye"); it.put("envoyeLe", System.currentTimeMillis()) }
                } catch (e: Exception) { break }
            }
        }
        changement?.invoke()
    }
    private fun envoyerUn(m: JSONObject, deja: JSONArray?) {
        val base = JSONObject().put("k", "msg").put("id", m.optString("id")).put("t", m.optLong("t")).put("titre", m.optString("titre")).put("texte", m.optString("texte")).put("grand", m.optBoolean("grand"))
        val f = m.optString("fichier").let { if (it.isEmpty()) null else File(medias, it) }
        if (f == null || !f.exists()) { publier(base, null); return }
        val total = ((f.length() + MORCEAU - 1) / MORCEAU).toInt().coerceAtLeast(1)
        val la = HashSet<Int>(); if (deja != null) for (i in 0 until deja.length()) la.add(deja.optInt(i))
        f.inputStream().use { e ->
            val tampon = ByteArray(MORCEAU)
            for (n in 0 until total) {
                var lu = 0; while (lu < MORCEAU) { val r = e.read(tampon, lu, MORCEAU - lu); if (r < 0) break; lu += r }
                if (n in la) continue
                publier(JSONObject(base.toString()).put("n", n).put("total", total).put("mime", m.optString("mime")).put("nom", f.name), tampon.copyOf(lu))
            }
        }
    }

    // ---------- réception ----------
    private fun surveille(url: String, attenteMs: Int): HttpURLConnection {
        val h = URL(url).openConnection() as HttpURLConnection
        h.connectTimeout = 15000; h.readTimeout = attenteMs; h.setRequestProperty("User-Agent", "SuperPapa"); return h
    }
    /** Relève les messages gardés par les relais, puis s'arrête. */
    fun relever(): Boolean {
        if (!relie) return true
        reprise()
        var bon = false
        SERVEURS.forEachIndexed { i, s -> try {
            val h = surveille("$s/${sujet()}/json?poll=1&since=${depuis(i)}", 30000)
            try { if (h.responseCode == 200) { h.inputStream.bufferedReader().useLines { l -> l.forEach { ligne(i, it) } }; bon = true } } finally { h.disconnect() }
        } catch (e: Exception) { Log.i("LIEN", "relève $s : $e") } }
        if (bon) avecEtat { it.put("contact", System.currentTimeMillis()) }
        return bon
    }
    /** Reste branché sur le relais principal : les messages arrivent tout de suite. Rend la main quand la connexion tombe. */
    @Volatile private var flux: HttpURLConnection? = null
    fun ecouter(actif: () -> Boolean) {
        val h = surveille("${SERVEURS[0]}/${sujet()}/json?since=${depuis(0)}", 100000); flux = h
        try {
            if (h.responseCode != 200) throw Exception("réponse ${h.responseCode}")
            h.inputStream.bufferedReader().use { r -> while (actif() && relie) { val l = r.readLine() ?: break; ligne(0, l); avecEtat { it.put("contact", System.currentTimeMillis()) } } }
        } finally { flux = null; h.disconnect() }
    }
    fun debrancher() { val h = flux; if (h != null) Thread { try { h.disconnect() } catch (e: Exception) { } }.start() }
    private fun depuis(i: Int) = lis("depuis$i").ifEmpty { "12h" }

    /** Après une longue coupure, les relais ont pu effacer des messages : on redemande, et on renvoie les nôtres. */
    fun reprise() {
        val dernier = lis("contact", "0").toLongOrNull() ?: 0L
        if (dernier > 0 && System.currentTimeMillis() - dernier > 150 * 60000L) {
            avecEtat { it.put("contact", System.currentTimeMillis()) }
            redemander(); envoyerAttente(true); maisonEnvoyer(true)
        } else { envoyerAttente(false); maisonEnvoyer() }
    }
    private fun redemander() {
        val ai = JSONObject()
        morceaux.listFiles()?.forEach { d -> ai.put(d.name, JSONArray(d.list()?.filter { it.toIntOrNull() != null }?.map { it.toInt() } ?: emptyList<Int>())) }
        try { publier(JSONObject().put("k", "redemande").put("ai", ai), null) } catch (e: Exception) { }
    }

    private fun ligne(i: Int, l: String) {
        val j = try { JSONObject(l) } catch (e: Exception) { return }
        if (j.optString("event") != "message") return
        try {
            val piece = j.optJSONObject("attachment")
            val x: ByteArray? = if (piece != null) {
                val h = surveille(piece.optString("url"), 60000)
                try {
                    if (h.responseCode == 200) h.inputStream.use { lireLimite(it) }
                    else { val t = System.currentTimeMillis(); if (t - (lis("redemandeLe", "0").toLongOrNull() ?: 0L) > 30 * 60000L) { avecEtat { it.put("redemandeLe", t) }; redemander() }; null }
                } finally { h.disconnect() }
            } else try { Base64.decode(j.optString("message"), Base64.URL_SAFE) } catch (e: Exception) { null }
            if (x != null && x.size > 28) dechiffrer(x)?.let { recu(it) }
        } catch (e: java.io.IOException) { throw e } // coupure : on garde le repère, ce message sera relu
        catch (e: Exception) { Log.i("LIEN", "message illisible : $e") }
        avecEtat { it.put("depuis$i", j.optString("id")) }
    }
    private fun lireLimite(e: java.io.InputStream): ByteArray? { val s = ByteArrayOutputStream(); val t = ByteArray(65536); var n: Int; while (e.read(t).also { n = it } > 0) { s.write(t, 0, n); if (s.size() > 4 * MORCEAU) return null }; return s.toByteArray() }

    private fun recu(clair: ByteArray) {
        if (clair.size < 4) return
        val n = ((clair[0].toInt() and 255) shl 24) or ((clair[1].toInt() and 255) shl 16) or ((clair[2].toInt() and 255) shl 8) or (clair[3].toInt() and 255)
        if (n < 2 || n > clair.size - 4) return
        val t = JSONObject(String(clair, 4, n)); val de = t.optString("de")
        if (de == lis("moi") || de.isEmpty()) return
        val k = t.optString("k"); val connu = lis("autre")
        if (connu != de) {
            // un téléphone ne peut parler qu'après s'être présenté avec le code
            if (k != "bonjour" && k != "bonjour2" && connu.isNotEmpty()) return
            avecEtat { it.put("autre", de) }
            if (k != "retrait") arrivee?.invoke(JSONObject().put("genre", if (connu.isEmpty()) "relie" else "nouveau"))
        }
        when (k) {
            "bonjour" -> { publier(JSONObject().put("k", "bonjour2"), null); changement?.invoke(); Thread { maisonEnvoyer(true) }.start() }
            "bonjour2" -> { changement?.invoke(); Thread { maisonEnvoyer(true) }.start() }
            "maison" -> maisonRecue(t.optJSONArray("l") ?: JSONArray())
            // un ordre trop vieux n'est jamais exécuté : personne n'attend qu'une lampe s'allume une heure après
            "ordre" -> if (kotlin.math.abs(System.currentTimeMillis() - t.optLong("t")) < 3 * 60000L && ordresVus.add(t.optString("id"))) arrivee?.invoke(JSONObject().put("genre", "ordre").put("id", t.optString("id")).put("cle", t.optString("cle")))
            "ordreFait" -> arrivee?.invoke(JSONObject().put("genre", "ordreFait").put("id", t.optString("id")).put("ok", t.optBoolean("ok")).put("texte", t.optString("texte")))
            "retrait" -> { avecEtat { oublier(it) }; arrivee?.invoke(JSONObject().put("genre", "coupe")); changement?.invoke() }
            "accuse" -> { modifier(t.optString("id")) { if (it.optString("etat") != "vu") it.put("etat", "recu") }; changement?.invoke() }
            "vu" -> { modifier(t.optString("id")) { it.put("etat", "vu") }; changement?.invoke() }
            "redemande" -> { val ai = t.optJSONObject("ai"); Thread { envoyerAttente(true, ai); maisonEnvoyer(true) }.start() }
            "msg" -> message(t, clair.copyOfRange(4 + n, clair.size))
        }
    }
    private fun message(t: JSONObject, donnees: ByteArray) {
        val id = t.optString("id"); if (!Regex("[0-9a-f]{16}").matches(id)) return
        if (trouver(id) != null || (" " + lis("vus") + " ").contains(" $id ")) { publier(JSONObject().put("k", "accuse").put("id", id), null); return }
        var fichier = ""; val mime = t.optString("mime"); val total = t.optInt("total")
        if (total > 0) {
            if (total > MAX_MORCEAUX) return
            val num = t.optInt("n"); if (num !in 0 until total) return
            val d = File(morceaux, id).apply { mkdirs() }
            File(d, "$num.neuf").apply { writeBytes(donnees) }.renameTo(File(d, "$num"))
            if ((0 until total).any { !File(d, "$it").exists() }) return
            val ext = when { mime.startsWith("video/") -> "mp4"; mime == "image/png" -> "png"; else -> "jpg" }
            fichier = "$id.$ext"
            FileOutputStream(File(medias, fichier)).use { s -> for (i in 0 until total) File(d, "$i").inputStream().use { it.copyTo(s) } }
            d.deleteRecursively()
        }
        val m = JSONObject().put("id", id).put("de", "autre").put("t", t.optLong("t")).put("recuLe", System.currentTimeMillis()).put("titre", t.optString("titre").take(200)).put("texte", t.optString("texte").take(4000))
            .put("grand", t.optBoolean("grand")).put("etat", "nouveau").put("fichier", fichier).put("mime", if (fichier.isEmpty()) "" else mime).put("taille", if (fichier.isEmpty()) 0L else File(medias, fichier).length())
        synchronized(verrou) { liste.put(m); garder() }
        avecEtat { e -> e.put("vus", (e.optString("vus").split(" ").takeLast(400) + id).joinToString(" ").trim()) }
        arrivee?.invoke(JSONObject(m.toString()).put("genre", "message")); changement?.invoke()
        publier(JSONObject().put("k", "accuse").put("id", id), null)
    }
    fun bonjour() = publier(JSONObject().put("k", "bonjour"), null)

    // ---------- maison commune ----------
    // Courses, menu, choses à faire, dates, rendez-vous, commandes de la maison : le même contenu sur les deux téléphones.
    // Chaque élément porte l'heure de sa dernière modification : la plus récente l'emporte, dans n'importe quel ordre d'arrivée.
    fun maisonEtat(): String = synchronized(verrou) { val l = JSONArray(); maison.keys().forEach { l.put(maison.getJSONObject(it)) }; l.toString() }
    fun maisonPoser(l: JSONArray) = synchronized(verrou) {
        for (i in 0 until l.length()) {
            val e = l.optJSONObject(i) ?: continue; val id = e.optString("id"); if (!ID_MAISON.matches(id)) continue
            val m = maxOf(System.currentTimeMillis(), (maison.optJSONObject(id)?.optLong("m") ?: 0L) + 1)
            maison.put(id, JSONObject().put("id", id).put("k", e.optString("k")).put("v", e.optJSONObject("v") ?: JSONObject()).put("x", e.optBoolean("x")).put("m", m).put("par", lis("moi")).put("av", 1))
        }
        ecrire(fMaison, maison.toString())
    }
    /** Envoie ce qui a changé ; `tout` : l'ensemble, après une coupure ou à la première rencontre. */
    fun maisonEnvoyer(tout: Boolean = false) {
        if (!relie || lis("autre").isEmpty()) return
        synchronized(envoiEnCours) {
            val vieux = System.currentTimeMillis() - 30 * JOUR
            val l = synchronized(verrou) { maison.keys().asSequence().map { JSONObject(maison.getJSONObject(it).toString()) }.filter { (it.has("av") || tout) && !(it.optBoolean("x") && it.optLong("m") < vieux) }.toList() }
            for (bloc in l.chunked(80)) {
                val envoi = JSONArray(); bloc.forEach { val c = JSONObject(it.toString()); c.remove("av"); envoi.put(c) }
                try { publier(JSONObject().put("k", "maison").put("l", envoi), null) } catch (e: Exception) { return }
                synchronized(verrou) { bloc.forEach { b -> maison.optJSONObject(b.optString("id"))?.let { if (it.optLong("m") == b.optLong("m")) it.remove("av") } }; ecrire(fMaison, maison.toString()) }
            }
        }
    }
    private fun maisonRecue(l: JSONArray) {
        val neufs = JSONArray()
        synchronized(verrou) {
            for (i in 0 until l.length()) {
                val e = l.optJSONObject(i) ?: continue; val id = e.optString("id"); if (!ID_MAISON.matches(id) || e.toString().length > 6000) continue
                val a = maison.optJSONObject(id)
                if (a != null && (a.optLong("m") > e.optLong("m") || (a.optLong("m") == e.optLong("m") && a.optString("par") >= e.optString("par")))) continue
                neufs.put(JSONObject(e.toString()).put("avant", a?.optJSONObject("v") ?: JSONObject.NULL).put("avantX", a == null || a.optBoolean("x")))
                e.remove("av"); maison.put(id, e)
            }
            if (neufs.length() > 0) ecrire(fMaison, maison.toString())
        }
        if (neufs.length() > 0) arrivee?.invoke(JSONObject().put("genre", "maison").put("l", neufs))
    }
    /** Demande au téléphone qui commande la maison de lancer une action qu'il a lui-même choisi de partager. */
    fun ordre(cle: String): String { val id = hex(alea(8)); publier(JSONObject().put("k", "ordre").put("id", id).put("cle", cle).put("t", System.currentTimeMillis()), null); return id }
    fun repondreOrdre(id: String, ok: Boolean, texte: String) = publier(JSONObject().put("k", "ordreFait").put("id", id).put("ok", ok).put("texte", texte), null)
    private val ordresVus = java.util.Collections.synchronizedSet(HashSet<String>())

    // ---------- messages gardés ----------
    private fun garder() = ecrire(fMessages, liste.toString())
    fun messages(): List<JSONObject> = synchronized(verrou) { (0 until liste.length()).map { JSONObject(liste.getJSONObject(it).toString()) } }
    fun trouver(id: String): JSONObject? = messages().firstOrNull { it.optString("id") == id }
    fun modifier(id: String, f: (JSONObject) -> Unit) = synchronized(verrou) { for (i in 0 until liste.length()) { val m = liste.getJSONObject(i); if (m.optString("id") == id) { f(m); garder() } } }
    fun supprimer(id: String) = synchronized(verrou) {
        val n = JSONArray(); for (i in 0 until liste.length()) { val m = liste.getJSONObject(i); if (m.optString("id") == id) { if (m.optString("fichier").isNotEmpty()) File(medias, m.optString("fichier")).delete() } else n.put(m) }
        liste = n; garder()
    }
    fun marquerVu(id: String) {
        val m = trouver(id) ?: return
        if (m.optString("de") != "autre" || m.optString("etat") == "vu") return
        modifier(id) { it.put("etat", "vu") }; changement?.invoke()
        Thread { try { if (relie) publier(JSONObject().put("k", "vu").put("id", id), null) } catch (e: Exception) { } }.start()
    }
    fun fichierDe(m: JSONObject): File? = m.optString("fichier").let { if (it.isEmpty()) null else File(medias, File(it).name).takeIf { f -> f.exists() } }
    fun toutEffacer() { dossier.deleteRecursively() }

    companion object {
        /** Relais publics et gratuits : le deuxième sert si le premier ne répond pas. */
        val SERVEURS = listOf("https://ntfy.sh", "https://ntfy.adminforge.de")
        const val MORCEAU = 1_800_000
        const val MAX_MORCEAUX = 10
        const val MAX_OCTETS = 17_000_000L
        const val JOUR = 86_400_000L
        private val ID_MAISON = Regex("[A-Za-z0-9_-]{1,60}")
        private const val ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
        fun alea(n: Int) = ByteArray(n).also { SecureRandom().nextBytes(it) }
        fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }
        fun octets(h: String) = ByteArray(h.length / 2) { h.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
        fun base32(b: ByteArray): String { val s = StringBuilder(); var v = 0; var n = 0; for (o in b) { v = (v shl 8) or (o.toInt() and 255); n += 8; while (n >= 5) { n -= 5; s.append(ALPHA[(v shr n) and 31]) }; v = v and ((1 shl n) - 1) }; if (n > 0) s.append(ALPHA[(v shl (5 - n)) and 31]); return s.toString() }
        fun debase32(t: String): ByteArray? { val s = ByteArrayOutputStream(); var v = 0; var n = 0; for (ch in t) { val i = ALPHA.indexOf(ch); if (i < 0) return null; v = (v shl 5) or i; n += 5; if (n >= 8) { n -= 8; s.write((v shr n) and 255); v = v and ((1 shl n) - 1) } }; return s.toByteArray().takeIf { it.size == 16 } }
    }
}

/** Ce qui relie la boîte au téléphone : notifications, écran, réception appli fermée. */
object Lien {
    private var boite: Boite? = null
    @Volatile var page: ((String) -> Unit)? = null
    private const val CANAL_MOTS = "mots"
    private const val CANAL_VEILLE = "mots-veille"
    private const val CANAL_MAISON = "maison"
    /** Vrai quand l'appli est devant : pas besoin de notification pour ce qui change sous les yeux. */
    @Volatile var devant = false
    private const val REVEIL = 4300

    fun mairie(c: Context) = c.packageName.contains("mairie")
    fun autre(c: Context) = if (mairie(c)) "Super Papa" else "Super Maman"
    @Synchronized fun boite(c: Context): Boite = boite ?: Boite(c.applicationContext, "lien").also { b ->
        b.arrivee = { arrive(c.applicationContext, it) }
        b.changement = { page?.invoke("LIEN.change && LIEN.change()") }
        boite = b
    }
    /** À l'ouverture de l'appli et au démarrage du téléphone. */
    fun demarrer(c: Context) {
        val b = boite(c); if (!b.relie) return
        reveil(c)
        if (b.reglage("immediat", "oui") == "oui") lancerService(c) else Thread { b.relever() }.start()
    }
    fun arreter(c: Context) {
        c.stopService(Intent(c, LienService::class.java))
        (c.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(intentionReveil(c))
    }
    fun lancerService(c: Context): Boolean = try {
        val i = Intent(c, LienService::class.java)
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i) else c.startService(i); true
    } catch (e: Exception) { false } // Android refuse parfois en arrière-plan : le réveil régulier prend le relais
    private fun intentionReveil(c: Context) = PendingIntent.getBroadcast(c, REVEIL, Intent(c, LienReveil::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    fun reveil(c: Context) {
        try { (c.getSystemService(Context.ALARM_SERVICE) as AlarmManager).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 15 * 60000L, intentionReveil(c)) } catch (e: Exception) { }
    }

    private fun canaux(c: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(NotificationChannel(CANAL_MOTS, "Messages de " + autre(c), NotificationManager.IMPORTANCE_HIGH))
        nm.createNotificationChannel(NotificationChannel(CANAL_MAISON, "La maison commune", NotificationManager.IMPORTANCE_DEFAULT))
        nm.createNotificationChannel(NotificationChannel(CANAL_VEILLE, "Réception des messages", NotificationManager.IMPORTANCE_MIN).apply { setShowBadge(false) })
    }
    private fun constructeur(c: Context, canal: String) = (if (Build.VERSION.SDK_INT >= 26) Notification.Builder(c, canal) else @Suppress("DEPRECATION") Notification.Builder(c)).setSmallIcon(android.R.drawable.ic_dialog_email)
    fun veille(c: Context): Notification {
        canaux(c)
        val ouvre = PendingIntent.getActivity(c, 4001, Intent(c, MainActivity::class.java).putExtra("lien", true), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return constructeur(c, CANAL_VEILLE).setContentTitle("Relié à " + autre(c)).setContentText("Les messages arrivent tout de suite.").setContentIntent(ouvre).setOngoing(true).build()
    }

    private fun arrive(c: Context, m: JSONObject) {
        canaux(c)
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager; val nom = autre(c)
        fun simple(titre: String, texte: String, n: Int) { val o = PendingIntent.getActivity(c, n, Intent(c, MainActivity::class.java).putExtra("lien", true), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            try { nm.notify(n, constructeur(c, CANAL_MOTS).setContentTitle(titre).setContentText(texte).setStyle(Notification.BigTextStyle().bigText(texte)).setContentIntent(o).setAutoCancel(true).build()) } catch (e: Exception) { } }
        when (m.optString("genre")) {
            "maison" -> { page?.invoke("window.MAISON && MAISON.change()"); val t = phrases(c, m.optJSONArray("l") ?: JSONArray()); if (t.isNotEmpty() && !devant && boite(c).reglage("maison", "oui") == "oui") annonce(c, nm, t); return }
            "ordre" -> { Thread { val r = try { MaisonOrdres.executer(c, m.optString("cle")) } catch (e: Throwable) { Pair(false, "Ça n'a pas marché.") }; try { boite(c).repondreOrdre(m.optString("id"), r.first, r.second) } catch (e: Exception) { } }.start(); return }
            "ordreFait" -> { page?.invoke("window.MAISON && MAISON.fait(" + JSONObject.quote(m.toString()) + ")"); return }
            "relie" -> { simple("C'est relié", "Vos deux téléphones peuvent s'écrire et partagent la maison.", 4002); page?.invoke("LIEN.relie && LIEN.relie()"); return }
            "nouveau" -> { simple("Un nouveau téléphone utilise votre code", "Si ce n'est pas le changement de téléphone de $nom, coupe le lien et crée un nouveau code.", 4003); return }
            "coupe" -> { simple("Le lien a été coupé", "$nom a coupé le lien. Les messages déjà reçus sont gardés.", 4004); return }
        }
        val b = boite(c); val mode = b.reglage("affichage", "grand"); val id = m.optString("id"); val n = 5000 + (id.hashCode() and 0xffff)
        val voir = Intent(c, LienMotActivity::class.java).putExtra("id", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_MULTIPLE_TASK)
        val pi = PendingIntent.getActivity(c, n, voir, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val texte = listOf(m.optString("titre"), m.optString("texte")).filter { it.isNotBlank() }.joinToString("\n").ifEmpty { if (m.optString("mime").startsWith("video/")) "Une vidéo pour toi" else "Une photo pour toi" }
        val k = constructeur(c, CANAL_MOTS).setContentTitle("Un message de $nom").setContentIntent(pi).setAutoCancel(true)
        if (mode == "discret") k.setContentText("Touche pour le lire.").setVisibility(Notification.VISIBILITY_SECRET)
        else {
            k.setContentText(texte).setStyle(Notification.BigTextStyle().bigText(texte))
            val f = b.fichierDe(m); if (f != null) Images.miniature(f, m.optString("mime"), 900)?.let { k.setLargeIcon(it).setStyle(Notification.BigPictureStyle().bigPicture(it).setSummaryText(texte)) }
        }
        val grand = mode == "grand" && m.optBoolean("grand")
        val verrouille = (c.getSystemService(Context.KEYGUARD_SERVICE) as android.app.KeyguardManager).isKeyguardLocked
        val surVerrou = b.reglage("verrou", "oui") == "oui"
        if (grand && (!verrouille || surVerrou)) k.setFullScreenIntent(pi, true)
        try { nm.notify(n, k.build()) } catch (e: Exception) { }
        if (grand && peutDessus(c) && (!verrouille || surVerrou)) Handler(Looper.getMainLooper()).post { try { c.startActivity(voir) } catch (e: Exception) { } }
    }
    private fun annonce(c: Context, nm: NotificationManager, l: List<String>) {
        val o = PendingIntent.getActivity(c, 4005, Intent(c, MainActivity::class.java).putExtra("maison", true), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        try { nm.notify(4005, constructeur(c, CANAL_MAISON).setContentTitle("La maison").setContentText(l.first()).setStyle(Notification.BigTextStyle().bigText(l.take(6).joinToString("\n"))).setContentIntent(o).setAutoCancel(true).build()) } catch (e: Exception) { }
    }
    /** Ce qui vient de changer, en phrases courtes. */
    private fun phrases(c: Context, l: JSONArray): List<String> {
        val r = ArrayList<String>(); val nom = autre(c); val moi = if (mairie(c)) "maman" else "papa"; val achats = ArrayList<String>(); val pris = ArrayList<String>()
        for (i in 0 until l.length()) {
            val e = l.getJSONObject(i); val v = e.optJSONObject("v") ?: continue; val a = e.optJSONObject("avant"); val neuf = e.optBoolean("avantX"); if (e.optBoolean("x")) continue
            when (e.optString("k")) {
                "course" -> if (v.optBoolean("fait")) { if (!neuf && a?.optBoolean("fait") == false) pris.add(v.optString("t")) } else if (neuf) achats.add(v.optString("t"))
                "tache" -> if (v.optBoolean("fait")) { if (a?.optBoolean("fait") == false) r.add("Fait par $nom : " + v.optString("t")) } else if (v.optString("qui") == moi && (neuf || a?.optString("qui") != moi)) r.add("$nom te confie : " + v.optString("t")) else if (neuf) r.add("À faire à la maison : " + v.optString("t"))
                "rdv" -> if (neuf) r.add("Nouveau rendez-vous : " + v.optString("titre"))
                "magasin" -> if (v.optString("qui").isNotEmpty() && v.optString("qui") != moi) r.add("$nom part faire les courses. Il manque quelque chose ?")
            }
        }
        if (achats.isNotEmpty()) r.add("Ajouté aux courses : " + achats.take(8).joinToString(", "))
        if (pris.isNotEmpty()) r.add("Déjà pris : " + pris.take(8).joinToString(", "))
        return r
    }
    fun peutDessus(c: Context) = Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c)
    fun peutVeiller(c: Context) = Build.VERSION.SDK_INT < 23 || (c.getSystemService(Context.POWER_SERVICE) as PowerManager).isIgnoringBatteryOptimizations(c.packageName)
    fun peutNotifier(c: Context) = (c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).let { Build.VERSION.SDK_INT < 24 || it.areNotificationsEnabled() }
}

/** Photos et vidéos : réduites avant l'envoi, miniatures. */
object Images {
    fun reduire(source: File, sortie: File, cote: Int = 2000): Boolean {
        val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }; BitmapFactory.decodeFile(source.path, o)
        if (o.outWidth <= 0) return false
        var e = 1; while (maxOf(o.outWidth, o.outHeight) / (e * 2) >= cote) e *= 2
        var b = BitmapFactory.decodeFile(source.path, BitmapFactory.Options().apply { inSampleSize = e }) ?: return false
        val angle = try { when (ExifInterface(source.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1)) { 3 -> 180f; 6 -> 90f; 8 -> 270f; else -> 0f } } catch (x: Exception) { 0f }
        val k = minOf(1f, cote.toFloat() / maxOf(b.width, b.height))
        if (k < 1f || angle != 0f) b = Bitmap.createBitmap(b, 0, 0, b.width, b.height, Matrix().apply { postScale(k, k); postRotate(angle) }, true)
        FileOutputStream(sortie).use { b.compress(Bitmap.CompressFormat.JPEG, 86, it) }
        return sortie.length() > 0
    }
    fun miniature(f: File, mime: String, cote: Int): Bitmap? = try {
        if (mime.startsWith("video/")) { val r = MediaMetadataRetriever(); try { r.setDataSource(f.path); r.getFrameAtTime(0)?.let { b -> val k = minOf(1f, cote.toFloat() / maxOf(b.width, b.height)); Bitmap.createScaledBitmap(b, (b.width * k).toInt().coerceAtLeast(1), (b.height * k).toInt().coerceAtLeast(1), true) } } finally { r.release() } }
        else { val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }; BitmapFactory.decodeFile(f.path, o); var e = 1; while (maxOf(o.outWidth, o.outHeight) / (e * 2) >= cote) e *= 2; BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = e }) }
    } catch (e: Throwable) { null }
    fun enTexte(b: Bitmap): String { val s = ByteArrayOutputStream(); b.compress(Bitmap.CompressFormat.JPEG, 78, s); return "data:image/jpeg;base64," + Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP) }

    /** Allège une vidéo sur le téléphone (540 lignes, environ 1 Mbit par seconde). À appeler sur le fil principal. */
    @androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
    fun allegerVideo(c: Context, source: File, sortie: File, fini: (Boolean) -> Unit) {
        try {
            val codeur = androidx.media3.transformer.DefaultEncoderFactory.Builder(c).setRequestedVideoEncoderSettings(androidx.media3.transformer.VideoEncoderSettings.Builder().setBitrate(1_000_000).build()).build()
            val t = androidx.media3.transformer.Transformer.Builder(c).setVideoMimeType(androidx.media3.common.MimeTypes.VIDEO_H264).setAudioMimeType(androidx.media3.common.MimeTypes.AUDIO_AAC).setEncoderFactory(codeur)
                .addListener(object : androidx.media3.transformer.Transformer.Listener {
                    override fun onCompleted(composition: androidx.media3.transformer.Composition, exportResult: androidx.media3.transformer.ExportResult) { fini(sortie.length() > 0) }
                    override fun onError(composition: androidx.media3.transformer.Composition, exportResult: androidx.media3.transformer.ExportResult, exportException: androidx.media3.transformer.ExportException) { Log.i("LIEN", "vidéo : $exportException"); fini(false) }
                }).build()
            val effets = androidx.media3.transformer.Effects(emptyList(), listOf<androidx.media3.common.Effect>(androidx.media3.effect.Presentation.createForHeight(540)))
            t.start(androidx.media3.transformer.EditedMediaItem.Builder(androidx.media3.common.MediaItem.fromUri(Uri.fromFile(source))).setEffects(effets).build(), sortie.path)
        } catch (e: Throwable) { Log.i("LIEN", "vidéo : $e"); fini(false) }
    }
}

/** Reste branché tant que les deux téléphones sont reliés. */
class LienService : Service() {
    @Volatile private var actif = false
    private var fil: Thread? = null
    override fun onBind(i: Intent?): IBinder? = null
    override fun onStartCommand(i: Intent?, f: Int, n: Int): Int {
        try {
            if (Build.VERSION.SDK_INT >= 34) startForeground(4100, Lien.veille(this), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING)
            else startForeground(4100, Lien.veille(this))
        } catch (e: Exception) { stopSelf(); return START_NOT_STICKY }
        val b = Lien.boite(this)
        if (!b.relie) { stopSelf(); return START_NOT_STICKY }
        if (!actif) {
            actif = true
            fil = Thread {
                var pause = 5000L
                while (actif && b.relie) {
                    val t = System.currentTimeMillis()
                    try { b.relever(); b.ecouter { actif } } catch (e: Exception) { Log.i("LIEN", "écoute : $e") }
                    if (System.currentTimeMillis() - t > 60000L) pause = 5000L
                    if (actif && b.relie) try { Thread.sleep(pause) } catch (e: InterruptedException) { }
                    pause = minOf(pause * 2, 300000L)
                }
                if (!b.relie) stopSelf()
            }.also { it.start() }
        } else fil?.interrupt()
        return START_STICKY
    }
    override fun onDestroy() { actif = false; Lien.boite(this).debrancher(); fil?.interrupt(); super.onDestroy() }
}

/** Secours toutes les 15 minutes, et au démarrage du téléphone. */
class LienReveil : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val b = Lien.boite(c); if (!b.relie) return
        Lien.reveil(c)
        if (b.reglage("immediat", "oui") == "oui") Lien.lancerService(c)
        if (i.action == Intent.ACTION_BOOT_COMPLETED) return
        val r = goAsync(); val veille = (c.getSystemService(Context.POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "superpapa:lien"); veille.acquire(25000)
        Thread { try { b.relever() } catch (e: Exception) { } finally { try { if (veille.isHeld) veille.release() } catch (e: Exception) { }; r.finish() } }.start()
    }
}

/** Choisir ou prendre une photo ou une vidéo, puis la préparer. */
class LienChoixActivity : Activity() {
    private var prise: File? = null
    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        if (s != null) { s.getString("prise")?.let { prise = File(it) }; return }
        val mode = intent.getStringExtra("mode") ?: "galerie"
        // Si l'appli déclare la caméra, Android exige l'accord avant d'ouvrir l'appareil photo.
        if (mode != "galerie" && cameraDeclaree() && checkSelfPermission(android.Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) { requestPermissions(arrayOf(android.Manifest.permission.CAMERA), 7); return }
        lancer(mode)
    }
    private fun cameraDeclaree() = try { packageManager.getPackageInfo(packageName, android.content.pm.PackageManager.GET_PERMISSIONS).requestedPermissions?.contains(android.Manifest.permission.CAMERA) == true } catch (e: Exception) { false }
    override fun onRequestPermissionsResult(c: Int, p: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(c, p, r)
        if (r.firstOrNull() == android.content.pm.PackageManager.PERMISSION_GRANTED) lancer(intent.getStringExtra("mode") ?: "photo") else { rendre("", "", "Sans l'accord pour la caméra, choisis plutôt une photo dans ta galerie.") }
    }
    private fun lancer(mode: String) {
        try {
            if (mode == "galerie") {
                @Suppress("DEPRECATION") startActivityForResult(Intent.createChooser(Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/*", "video/*")), "Choisir une photo ou une vidéo"), 1)
            } else {
                val f = File(File(cacheDir, "partage").apply { mkdirs() }, "lien-" + System.currentTimeMillis() + if (mode == "film") ".mp4" else ".jpg"); prise = f
                val u = FileProvider.getUriForFile(this, "$packageName.fichiers", f)
                val i = Intent(if (mode == "film") MediaStore.ACTION_VIDEO_CAPTURE else MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, u).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                if (mode == "film") i.putExtra(MediaStore.EXTRA_DURATION_LIMIT, 60)
                i.clipData = ClipData.newRawUri("", u)
                @Suppress("DEPRECATION") startActivityForResult(i, 2)
            }
        } catch (e: Exception) { rendre("", "", "Aucune appli pour faire ça sur ce téléphone.") }
    }
    override fun onSaveInstanceState(o: Bundle) { super.onSaveInstanceState(o); prise?.let { o.putString("prise", it.path) } }
    @Deprecated("Résultat de la caméra ou de la galerie")
    override fun onActivityResult(q: Int, r: Int, d: Intent?) {
        super.onActivityResult(q, r, d)
        val p = prise; val u = d?.data
        if (r != RESULT_OK || (q == 1 && u == null) || (q == 2 && (p == null || (p.length() == 0L && u == null)))) { rendre("", "", ""); return }
        Lien.page?.invoke("LIEN.prepare && LIEN.prepare()")
        val c = applicationContext; val b = Lien.boite(c)
        Thread {
            try {
                val mime: String; val source: File
                if (q == 2 && p != null && p.length() > 0) { source = p; mime = if (p.name.endsWith(".mp4")) "video/mp4" else "image/jpeg" }
                else {
                    mime = contentResolver.getType(u!!) ?: "image/jpeg"; source = File(File(c.cacheDir, "partage").apply { mkdirs() }, "lien-choix-" + System.currentTimeMillis())
                    contentResolver.openInputStream(u)!!.use { e -> FileOutputStream(source).use { e.copyTo(it) } }
                }
                val nom = Boite.hex(Boite.alea(8))
                if (mime.startsWith("video/")) {
                    val sortie = File(b.medias, "$nom.mp4")
                    Handler(Looper.getMainLooper()).post { Images.allegerVideo(c, source, sortie) { ok -> Thread {
                        if (!ok || sortie.length() > source.length()) { sortie.delete(); source.copyTo(sortie, true) }
                        source.delete()
                        if (sortie.length() > Boite.MAX_OCTETS) { sortie.delete(); rendre("", "", "Cette vidéo est trop longue. Choisis-en une de deux minutes au plus.") } else rendre(sortie.name, "video/mp4", "")
                    }.start() } }
                } else {
                    val sortie = File(b.medias, "$nom.jpg"); val ok = Images.reduire(source, sortie); source.delete()
                    if (ok) rendre(sortie.name, "image/jpeg", "") else rendre("", "", "Cette image n'a pas pu être ouverte.")
                }
            } catch (e: Throwable) { rendre("", "", "Ce fichier n'a pas pu être ouvert.") }
        }.start()
        finish()
    }
    private fun rendre(fichier: String, mime: String, erreur: String) {
        val j = JSONObject().put("fichier", fichier).put("mime", mime).put("erreur", erreur)
        if (fichier.isNotEmpty()) { val f = File(Lien.boite(applicationContext).medias, fichier); j.put("taille", f.length()); Images.miniature(f, mime, 500)?.let { j.put("apercu", Images.enTexte(it)) } }
        Lien.page?.invoke("LIEN.piece && LIEN.piece(" + JSONObject.quote(j.toString()) + ")")
        runOnUiThread { if (!isFinishing) finish() }
    }
}

/** Le message en grand sur l'écran. */
class LienMotActivity : Activity() {
    private var video: VideoView? = null
    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        val b = Lien.boite(this); val m = b.trouver(intent.getStringExtra("id") ?: "")
        if (m == null) { finish(); return }
        if (b.reglage("verrou", "oui") == "oui") {
            if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
            else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        }
        val fond = Color.parseColor("#1B1518"); val clair = Color.parseColor("#F6ECE4"); val or = Color.parseColor("#E0BE78"); val d = resources.displayMetrics.density
        fun px(v: Int) = (v * d).toInt()
        val racine = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(fond); fitsSystemWindows = true; setPadding(px(22), px(22), px(22), px(16)) }
        fun texte(t: String, taille: Float, couleur: Int, gras: Boolean) = TextView(this).apply { text = t; textSize = taille; setTextColor(couleur); gravity = Gravity.CENTER; if (gras) typeface = Typeface.create("serif", Typeface.BOLD); setPadding(0, px(8), 0, px(8)); setLineSpacing(0f, 1.15f) }
        val corps = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER }
        corps.addView(texte(Lien.autre(this), 16f, or, false))
        if (m.optString("titre").isNotBlank()) corps.addView(texte(m.optString("titre"), 26f, clair, true))
        val f = b.fichierDe(m)
        if (f != null) {
            val haut = (resources.displayMetrics.heightPixels * 0.45f).toInt()
            if (m.optString("mime").startsWith("video/")) {
                val v = VideoView(this); video = v; v.setVideoPath(f.path); v.setOnPreparedListener { it.isLooping = false; v.start() }; v.setOnErrorListener { _, _, _ -> Toast.makeText(this, "Cette vidéo ne se lit pas sur ce téléphone.", Toast.LENGTH_LONG).show(); true }
                v.setOnClickListener { if (v.isPlaying) v.pause() else v.start() }
                corps.addView(v, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, haut).apply { gravity = Gravity.CENTER_HORIZONTAL })
            } else Images.miniature(f, m.optString("mime"), 1600)?.let { corps.addView(ImageView(this).apply { setImageBitmap(it); adjustViewBounds = true; maxHeight = haut; contentDescription = "Photo envoyée par " + Lien.autre(this@LienMotActivity) }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)) }
        }
        if (m.optString("texte").isNotBlank()) corps.addView(texte(m.optString("texte"), 21f, clair, false))
        val defile = ScrollView(this).apply { isFillViewport = true; addView(corps) }
        racine.addView(defile, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        val bas = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        fun bouton(t: String, plein: Boolean, f2: () -> Unit) = Button(this).apply { text = t; isAllCaps = false; textSize = 17f; minHeight = px(54); setTextColor(if (plein) fond else clair); background = android.graphics.drawable.GradientDrawable().apply { cornerRadius = 14 * d; if (plein) setColor(or) else { setColor(fond); setStroke(px(1), clair) } }; setOnClickListener { f2() } }
        val lp = { LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { setMargins(px(5), px(10), px(5), 0) } }
        bas.addView(bouton("Fermer", false) { finish() }, lp())
        bas.addView(bouton("Répondre", true) { startActivity(Intent(this, MainActivity::class.java).putExtra("lien", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish() }, lp())
        racine.addView(bas)
        setContentView(racine)
        @Suppress("DEPRECATION") run { window.statusBarColor = fond; window.navigationBarColor = fond }
        (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(5000 + (m.optString("id").hashCode() and 0xffff))
        racine.visibility = View.VISIBLE
        b.marquerVu(m.optString("id"))
    }
    override fun onPause() { video?.pause(); super.onPause() }
}

/** Fonctions appelées par la page (lien.js). */
class LienPont(private val a: Activity) {
    private val b = Lien.boite(a)
    private val devantOuPas = object : android.app.Application.ActivityLifecycleCallbacks {
        override fun onActivityResumed(x: Activity) { if (x === a) Lien.devant = true }
        override fun onActivityPaused(x: Activity) { if (x === a) Lien.devant = false }
        override fun onActivityCreated(x: Activity, s: Bundle?) { }
        override fun onActivityStarted(x: Activity) { }
        override fun onActivityStopped(x: Activity) { }
        override fun onActivitySaveInstanceState(x: Activity, s: Bundle) { }
        override fun onActivityDestroyed(x: Activity) { }
    }
    init { a.application.registerActivityLifecycleCallbacks(devantOuPas) }
    // ---------- maison commune (maison.js) ----------
    private val fil = java.util.concurrent.Executors.newSingleThreadScheduledExecutor(); private var bientot: java.util.concurrent.ScheduledFuture<*>? = null
    @JavascriptInterface fun maison(): String = b.maisonEtat()
    /** Range les changements tout de suite, puis les envoie groupés. */
    @JavascriptInterface fun maisonPoser(json: String) { try { b.maisonPoser(JSONArray(json)) } catch (e: Exception) { return }; bientot?.cancel(false); bientot = fil.schedule({ try { b.maisonEnvoyer() } catch (e: Exception) { } }, 900, java.util.concurrent.TimeUnit.MILLISECONDS) }
    @JavascriptInterface fun ordre(cle: String, rappel: String) { Thread { val id = try { b.ordre(cle) } catch (e: Exception) { "" }; Lien.page?.invoke("window.MAISON && MAISON.parti(" + JSONObject.quote(rappel) + "," + JSONObject.quote(id) + ")") }.start() }
    /** Actions que ce téléphone accepte de lancer pour l'autre. Elles restent ici : seul leur nom est partagé. */
    @JavascriptInterface fun ordresPermis(json: String) = MaisonOrdres.garder(a.applicationContext, json)
    private fun surEcran(f: () -> Unit) { a.runOnUiThread { try { f() } catch (e: Exception) { Toast.makeText(a, "Impossible sur ce téléphone.", Toast.LENGTH_LONG).show() } } }
    @JavascriptInterface fun etat(): String = JSONObject().put("relie", b.relie).put("ensemble", b.lis("autre").isNotEmpty()).put("code", b.code()).put("affichage", b.reglage("affichage", "grand")).put("verrou", b.reglage("verrou", "oui")).put("immediat", b.reglage("immediat", "oui"))
        .put("dessus", Lien.peutDessus(a)).put("batterie", Lien.peutVeiller(a)).put("notifs", Lien.peutNotifier(a)).put("erreur", b.derniereErreur).toString()
    @JavascriptInterface fun creer(): String { val c = b.creerCode(); Lien.demarrer(a); return c }
    @JavascriptInterface fun rejoindre(texte: String): String { val e = b.rejoindre(texte); if (e.isEmpty()) { Thread { try { b.bonjour() } catch (x: Exception) { Lien.page?.invoke("LIEN.sansReseau && LIEN.sansReseau()") } }.start(); Lien.demarrer(a) }; return e }
    @JavascriptInterface fun resaluer() { Thread { try { if (b.relie) b.bonjour() } catch (e: Exception) { } }.start() }
    @JavascriptInterface fun couper() { Thread { b.couper(); Lien.arreter(a); Lien.page?.invoke("LIEN.change && LIEN.change()") }.start() }
    @JavascriptInterface fun messages(): String = JSONArray(b.messages()).toString()
    @JavascriptInterface fun envoyer(json: String): Boolean {
        val j = JSONObject(json); val nom = File(j.optString("fichier")).name; val f = if (nom.isEmpty()) null else File(b.medias, nom).takeIf { it.exists() }
        if (!b.relie || (j.optString("titre").isBlank() && j.optString("texte").isBlank() && f == null)) return false
        b.ajouterMessage(j.optString("titre"), j.optString("texte"), f, j.optString("mime"), j.optBoolean("grand", true))
        Thread { b.envoyerAttente() }.start(); return true
    }
    @JavascriptInterface fun relancer() { Thread { b.relever() }.start() }
    @JavascriptInterface fun supprimer(id: String) = b.supprimer(id)
    @JavascriptInterface fun jeterPiece(nom: String) { val f = File(b.medias, File(nom).name); if (b.messages().none { it.optString("fichier") == f.name }) f.delete() }
    @JavascriptInterface fun favori(id: String) = b.modifier(id) { it.put("favori", !it.optBoolean("favori")) }
    @JavascriptInterface fun apercu(id: String): String { val m = b.trouver(id) ?: return ""; val f = b.fichierDe(m) ?: return ""; return Images.miniature(f, m.optString("mime"), 700)?.let { Images.enTexte(it) } ?: "" }
    @JavascriptInterface fun ouvrir(id: String) = surEcran { a.startActivity(Intent(a, LienMotActivity::class.java).putExtra("id", id)) }
    @JavascriptInterface fun lus() { b.messages().filter { it.optString("de") == "autre" && it.optString("etat") != "vu" }.forEach { b.marquerVu(it.optString("id")) } }
    @JavascriptInterface fun choisir(mode: String) = surEcran { a.startActivity(Intent(a, LienChoixActivity::class.java).putExtra("mode", mode)) }
    @JavascriptInterface fun reglage(cle: String, valeur: String) { b.avecEtat { it.put("r_$cle", valeur) }; if (cle == "immediat") { if (valeur == "oui") Lien.demarrer(a) else { a.stopService(Intent(a, LienService::class.java)); Lien.reveil(a) } } }
    @JavascriptInterface fun autoriser(quoi: String) = surEcran {
        val u = Uri.parse("package:" + a.packageName)
        when (quoi) {
            "dessus" -> if (Build.VERSION.SDK_INT >= 23) a.startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, u))
            "batterie" -> if (Build.VERSION.SDK_INT >= 23) a.startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, u))
            else -> if (Build.VERSION.SDK_INT >= 33 && a.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && a.shouldShowRequestPermissionRationale(android.Manifest.permission.POST_NOTIFICATIONS).let { r -> r || !a.getSharedPreferences("lien", 0).getBoolean("notif", false) }) { a.getSharedPreferences("lien", 0).edit().putBoolean("notif", true).apply(); a.requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 77) }
                else a.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, u))
        }
    }
    @JavascriptInterface fun partager(id: String) = surEcran {
        val m = b.trouver(id)!!; val f = b.fichierDe(m); val t = listOf(m.optString("titre"), m.optString("texte")).filter { it.isNotBlank() }.joinToString("\n")
        val i = Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_TEXT, t)
        if (f != null) { val p = File(File(a.cacheDir, "partage").apply { mkdirs() }, f.name); f.copyTo(p, true); val u = FileProvider.getUriForFile(a, a.packageName + ".fichiers", p); i.setType(m.optString("mime")).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.clipData = ClipData.newRawUri("", u) } else i.type = "text/plain"
        a.startActivity(Intent.createChooser(i, "Partager"))
    }
    /** Copie dans la galerie du téléphone. */
    @JavascriptInterface fun galerie(id: String): Boolean {
        val m = b.trouver(id) ?: return false; val f = b.fichierDe(m) ?: return false; val film = m.optString("mime").startsWith("video/")
        if (Build.VERSION.SDK_INT < 29) { partager(id); return false }
        return try {
            val v = ContentValues().apply { put(MediaStore.MediaColumns.DISPLAY_NAME, "souvenir-" + f.name); put(MediaStore.MediaColumns.MIME_TYPE, m.optString("mime")); put(MediaStore.MediaColumns.RELATIVE_PATH, (if (film) Environment.DIRECTORY_MOVIES else Environment.DIRECTORY_PICTURES) + "/Souvenirs") }
            val u = a.contentResolver.insert(if (film) MediaStore.Video.Media.EXTERNAL_CONTENT_URI else MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v)!!
            a.contentResolver.openOutputStream(u)!!.use { s -> f.inputStream().use { it.copyTo(s) } }; true
        } catch (e: Exception) { false }
    }

    // ---------- voix du personnage (guide.js) ----------
    private var tts: android.speech.tts.TextToSpeech? = null
    @Volatile private var ttsPret = false
    private var aDire: (() -> Unit)? = null
    init { tts = android.speech.tts.TextToSpeech(a.applicationContext) { ttsPret = it == android.speech.tts.TextToSpeech.SUCCESS; if (ttsPret) { tts?.language = java.util.Locale.FRANCE; tts?.setOnUtteranceProgressListener(object : android.speech.tts.UtteranceProgressListener() {
        override fun onStart(id: String?) { }
        override fun onDone(id: String?) { if (id == "fin") Lien.page?.invoke("window.GUIDE && GUIDE.fini()") }
        @Deprecated("ancien") override fun onError(id: String?) { Lien.page?.invoke("window.GUIDE && GUIDE.fini()") }
    }); aDire?.invoke(); aDire = null; Lien.page?.invoke("window.GUIDE && GUIDE.voixPrete && GUIDE.voixPrete()") } } }
    @JavascriptInterface fun voixGuide(): String { val r = JSONArray(); try { tts?.voices?.filter { it.locale.language == "fr" && !it.features.contains(android.speech.tts.TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) }?.sortedWith(compareBy({ it.isNetworkConnectionRequired }, { it.name }))?.forEach { r.put(JSONObject().put("nom", it.name).put("reseau", it.isNetworkConnectionRequired)) } } catch (e: Exception) { }; return r.toString() }
    @JavascriptInterface fun dire(texte: String, nom: String, aigu: Float, vitesse: Float, volume: Float) {
        val f = { try {
            val t = tts!!; val v = t.voices?.firstOrNull { it.name == nom }; if (v != null) t.voice = v else t.language = java.util.Locale.FRANCE
            t.setPitch(aigu.coerceIn(0.5f, 2f)); t.setSpeechRate(vitesse.coerceIn(0.5f, 2f)); t.stop()
            val p = Bundle().apply { putFloat(android.speech.tts.TextToSpeech.Engine.KEY_PARAM_VOLUME, volume.coerceIn(0f, 1f)) }
            // Android refuse les textes trop longs : on lit par morceaux, coupés aux phrases
            val bouts = ArrayList<String>(); var b = ""; for (ph in texte.split(Regex("(?<=[.!?:])\\s+"))) { if (b.length + ph.length > 1500 && b.isNotEmpty()) { bouts.add(b); b = "" }; b += ph.take(3000) + " " }; if (b.isNotBlank()) bouts.add(b)
            bouts.forEachIndexed { i, x -> t.speak(x, if (i == 0) android.speech.tts.TextToSpeech.QUEUE_FLUSH else android.speech.tts.TextToSpeech.QUEUE_ADD, p, if (i == bouts.size - 1) "fin" else "suite") }
        } catch (e: Exception) { } }
        if (ttsPret) f() else aDire = f
    }
    @JavascriptInterface fun taire() { aDire = null; try { tts?.stop() } catch (e: Exception) { } }
    fun fermer() { a.application.unregisterActivityLifecycleCallbacks(devantOuPas); Lien.devant = false; fil.shutdown(); try { tts?.shutdown() } catch (e: Exception) { }; tts = null }

    /** Essai complet avec les vrais relais : deux boîtes dans le même téléphone s'écrivent. Réponse par LIEN.essai(texte). */
    @JavascriptInterface fun essai() {
        Thread {
            val r = JSONObject(); val x = Boite(a.applicationContext, "essai-a"); val y = Boite(a.applicationContext, "essai-b")
            try {
                var relies = 0; val recus = ArrayList<JSONObject>()
                x.arrivee = { if (it.optString("genre") == "relie") relies++ }; y.arrivee = { if (it.optString("genre") == "relie") relies++ else if (it.optString("genre") == "message") synchronized(recus) { recus.add(it) } }
                /** Le relais met une à deux secondes à rendre un message disponible. */
                fun jusqua(cond: () -> Boolean): Boolean { for (i in 1..14) { x.relever(); y.relever(); if (cond()) return true; Thread.sleep(1500) }; return cond() }
                val code = x.creerCode()
                r.put("codeFaux", y.rejoindre("COEUR-ABC").isNotEmpty()).put("codeBon", y.rejoindre("Voici notre code : " + code.lowercase() + " bisous").isEmpty())
                y.bonjour(); jusqua { relies == 2 }; r.put("relies", relies)
                x.ajouterMessage("C'est juste parce que je pense à toi", "Texte avec accents : é à ç œ, et des lignes.\nBisous.", null, "", true)
                val gros = File(x.medias, "gros.jpg"); val alea = Boite.alea(2_500_000); gros.writeBytes(alea)
                x.ajouterMessage("", "", gros, "image/jpeg", true)
                x.envoyerAttente(); r.put("erreurEnvoi", x.derniereErreur)
                jusqua { synchronized(recus) { recus.size } == 2 && x.messages().count { it.optString("etat") == "recu" } == 2 }
                r.put("texte", recus.any { it.optString("texte").contains("œ") })
                r.put("photo", recus.any { m -> y.fichierDe(m)?.readBytes()?.contentEquals(alea) == true })
                r.put("accuses", x.messages().count { it.optString("etat") == "recu" })
                x.envoyerAttente(true); Thread.sleep(3000); y.relever(); r.put("sansDoublon", y.messages().size == 2)
                y.marquerVu(x.messages()[0].optString("id")); r.put("vu", jusqua { x.messages().any { it.optString("etat") == "vu" } })
                x.maisonPoser(JSONArray("[{\"id\":\"c1\",\"k\":\"course\",\"v\":{\"t\":\"Pâtes\",\"fait\":false}}]")); x.maisonEnvoyer()
                r.put("maison", jusqua { y.maisonEtat().contains("Pâtes") })
                y.maisonPoser(JSONArray("[{\"id\":\"c1\",\"k\":\"course\",\"v\":{\"t\":\"Pâtes\",\"fait\":true}}]")); y.maisonEnvoyer()
                r.put("maisonRetour", jusqua { x.maisonEtat().contains("\"fait\":true") })
                var ordre = ""; y.arrivee = { if (it.optString("genre") == "ordre") { ordre = it.optString("cle"); y.repondreOrdre(it.optString("id"), true, "ok") } }; var fait = false; x.arrivee = { if (it.optString("genre") == "ordreFait") fait = it.optBoolean("ok") }
                x.ordre("lampe"); r.put("ordre", jusqua { fait } && ordre == "lampe")
                y.couper(); r.put("coupe", jusqua { !x.relie } && !y.relie)
                // relais, chacun son tour
                for (s in Boite.SERVEURS) r.put(s, try { (URL("$s/v1/health").openConnection() as HttpURLConnection).run { connectTimeout = 10000; readTimeout = 10000; responseCode } } catch (e: Exception) { e.toString() })
            } catch (e: Throwable) { r.put("erreur", e.toString()) }
            finally { x.toutEffacer(); y.toutEffacer() }
            Log.i("LIEN", "essai : $r")
            Lien.page?.invoke("LIEN.essai && LIEN.essai(" + JSONObject.quote(r.toString()) + ")")
        }.start()
    }
}
