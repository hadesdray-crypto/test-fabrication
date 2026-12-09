package fr.superpapa

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.net.wifi.WifiManager
import android.os.Build
import android.os.SystemClock
import android.util.Log
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.ConnectException
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NoRouteToHostException
import java.net.Socket
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.security.MessageDigest
import java.security.SecureRandom
import java.security.cert.X509Certificate
import java.util.ArrayList
import java.util.Calendar
import java.util.LinkedHashMap
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLException
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager

/**
 * Domotique : envoi de commandes aux appareils de la maison (http, udp, tcp, websocket, réveil réseau, cloud Tuya),
 * découverte des appareils du réseau et programmations à heure fixe.
 * Toutes les fonctions « réseau » sont bloquantes : ne jamais les appeler sur le fil principal.
 */
object Domotique {
    private const val ETIQUETTE = "SUPERPAPA"
    private const val CLE_PROG = "domo_prog"
    private const val MAX_PROG = 50
    private const val CODE_BASE = 5000
    private const val CANAL = "domotique"
    private const val MAX_REPONSES = 200
    private const val DUREE_DECOUVERTE = 5500L

    // ------------------------------------------------------------------ Outils communs

    private fun erreur(message: String): JSONObject = JSONObject().put("ok", false).put("erreur", message)

    private fun messageErreur(e: Throwable): String = when (e) {
        is UnknownHostException -> "Appareil introuvable : vérifie l'adresse."
        is SocketTimeoutException -> "L'appareil n'a pas répondu à temps."
        is ConnectException -> "Connexion refusée : l'appareil est éteint ou l'adresse est fausse."
        is NoRouteToHostException -> "Appareil injoignable : vérifie que le téléphone est sur le même Wi-Fi."
        is SSLException -> "Erreur de connexion sécurisée (certificat)."
        is JSONException -> "Requête ou réponse illisible."
        is IllegalArgumentException -> "Requête ou adresse invalide."
        is IOException -> "Erreur réseau : " + (e.message ?: "inconnue")
        else -> "Erreur : " + (e.message ?: e.javaClass.simpleName)
    }

    private fun portValide(p: Int): Boolean = p in 1..65535

    private val clientNormal: OkHttpClient by lazy { OkHttpClient.Builder().build() }

    /** Accepte tout certificat et tout nom d'hôte (appareils de la maison avec certificat maison). */
    private val clientTolerant: OkHttpClient by lazy {
        val toutAccepter = object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
            override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = arrayOf()
        }
        val ssl = SSLContext.getInstance("TLS")
        ssl.init(null, arrayOf<TrustManager>(toutAccepter), SecureRandom())
        OkHttpClient.Builder()
            .sslSocketFactory(ssl.socketFactory, toutAccepter)
            .hostnameVerifier { _, _ -> true }
            .build()
    }

    private fun client(ignorerCertificat: Boolean, delai: Long): OkHttpClient {
        val base = if (ignorerCertificat) clientTolerant else clientNormal
        return base.newBuilder()
            .connectTimeout(delai, TimeUnit.MILLISECONDS)
            .readTimeout(delai, TimeUnit.MILLISECONDS)
            .writeTimeout(delai, TimeUnit.MILLISECONDS)
            .callTimeout(delai, TimeUnit.MILLISECONDS)
            .build()
    }

    // ------------------------------------------------------------------ Exécution d'une requête

    /** Exécute une requête (champ « type ») et rend toujours un objet {ok, ...}. Bloquant. */
    fun executer(ctx: Context, requete: JSONObject): JSONObject {
        return try {
            when (requete.optString("type", "")) {
                "http" -> http(requete)
                "udp" -> udp(requete)
                "tcp" -> tcp(requete)
                "ws" -> ws(requete)
                "wol" -> wol(requete)
                "tuya" -> tuya(requete)
                else -> erreur("Type de requête inconnu.")
            }
        } catch (e: ErreurTuya) {
            erreur(e.message ?: "Erreur Tuya.")
        } catch (e: Throwable) {
            Log.i(ETIQUETTE, "domotique: " + e.toString())
            erreur(messageErreur(e))
        }
    }

    // ---- http

    private fun http(r: JSONObject): JSONObject {
        val url = r.optString("url", "").trim()
        if (url.isEmpty()) return erreur("Adresse manquante.")
        val methode = r.optString("methode", "GET").trim().uppercase(Locale.ROOT).ifEmpty { "GET" }
        val delai = r.optLong("delai", 8000L).coerceIn(500L, 60000L)
        val ignorer = r.optBoolean("ignorerCertificat", false)
        val corps: String? = if (r.has("corps") && !r.isNull("corps")) r.optString("corps", "") else null

        val b = Request.Builder().url(url)
        var typeContenu: String? = null
        val entetes = r.optJSONObject("entetes")
        if (entetes != null) {
            val cles = entetes.keys()
            while (cles.hasNext()) {
                val k = cles.next()
                val v = entetes.optString(k, "")
                if (k.equals("Content-Type", true)) typeContenu = v else b.header(k, v)
            }
        }
        val besoinCorps = methode == "POST" || methode == "PUT" || methode == "PATCH"
        val corpsPermis = methode != "GET" && methode != "HEAD"
        val debut = corps?.trimStart() ?: ""
        val typeTexte = typeContenu
            ?: if (debut.startsWith("{") || debut.startsWith("[")) "application/json; charset=utf-8" else "text/plain; charset=utf-8"
        val type = typeTexte.toMediaTypeOrNull()
        val body: RequestBody? =
            if (besoinCorps) (corps ?: "").toRequestBody(type)
            else if (corpsPermis && corps != null) corps.toRequestBody(type)
            else null
        b.method(methode, body)

        return client(ignorer, delai).newCall(b.build()).execute().use { rep ->
            val texte = rep.peekBody(1_000_000L).string()
            val res = JSONObject().put("ok", rep.isSuccessful).put("statut", rep.code).put("corps", texte)
            if (!rep.isSuccessful) res.put("erreur", "L'appareil a répondu avec le code " + rep.code + ".")
            res
        }
    }

    // ---- udp

    /** Écoute un socket UDP pendant « duree » ms ; chaque paquet reçu est transmis (hôte, texte). */
    private fun ecouterUdp(s: DatagramSocket, duree: Long, traiter: (String, String) -> Unit) {
        val fin = SystemClock.elapsedRealtime() + duree
        val tampon = ByteArray(8192)
        while (true) {
            val reste = fin - SystemClock.elapsedRealtime()
            if (reste <= 0L) break
            s.soTimeout = reste.coerceIn(1L, 500L).toInt()
            val p = DatagramPacket(tampon, tampon.size)
            try {
                s.receive(p)
            } catch (e: SocketTimeoutException) {
                continue
            }
            val hote = p.address?.hostAddress ?: ""
            traiter(hote, String(p.data, 0, p.length, Charsets.UTF_8))
        }
    }

    private fun udp(r: JSONObject): JSONObject {
        val hote = r.optString("hote", "").trim()
        val port = r.optInt("port", 0)
        if (hote.isEmpty() || !portValide(port)) return erreur("Adresse ou port manquant.")
        val message = r.optString("message", "")
        val diffusion = r.optBoolean("diffusion", false)
        val attente = r.optLong("attente", 1500L).coerceIn(100L, 30000L)
        val reponses = JSONArray()
        DatagramSocket().use { s ->
            s.broadcast = diffusion
            val data = message.toByteArray(Charsets.UTF_8)
            s.send(DatagramPacket(data, data.size, InetAddress.getByName(hote), port))
            ecouterUdp(s, attente) { h, texte ->
                if (reponses.length() < MAX_REPONSES) reponses.put(JSONObject().put("hote", h).put("texte", texte))
            }
        }
        return JSONObject().put("ok", true).put("reponses", reponses)
    }

    // ---- tcp

    private fun tcp(r: JSONObject): JSONObject {
        val hote = r.optString("hote", "").trim()
        val port = r.optInt("port", 0)
        if (hote.isEmpty() || !portValide(port)) return erreur("Adresse ou port manquant.")
        val message = r.optString("message", "")
        val attente = r.optLong("attente", 1500L).coerceIn(100L, 30000L)
        val texte = Socket().use { s ->
            s.connect(InetSocketAddress(hote, port), minOf(attente + 2000L, 8000L).toInt())
            s.tcpNoDelay = true
            if (message.isNotEmpty()) {
                val sortieReseau = s.getOutputStream()
                sortieReseau.write(message.toByteArray(Charsets.UTF_8))
                sortieReseau.flush()
            }
            val entree = s.getInputStream()
            val tampon = ByteArray(4096)
            val sortie = ByteArrayOutputStream()
            val fin = SystemClock.elapsedRealtime() + attente
            while (true) {
                val reste = fin - SystemClock.elapsedRealtime()
                if (reste <= 0L || sortie.size() > 1_000_000) break
                s.soTimeout = reste.coerceIn(1L, 1000L).toInt()
                try {
                    val n = entree.read(tampon)
                    if (n < 0) break
                    sortie.write(tampon, 0, n)
                } catch (e: SocketTimeoutException) {
                    // rien reçu pour l'instant : on continue d'attendre
                }
            }
            String(sortie.toByteArray(), Charsets.UTF_8)
        }
        val reponses = JSONArray()
        if (texte.isNotEmpty()) reponses.put(texte)
        return JSONObject().put("ok", true).put("reponses", reponses)
    }

    // ---- websocket

    private fun ws(r: JSONObject): JSONObject {
        val url = r.optString("url", "").trim()
        if (url.isEmpty()) return erreur("Adresse manquante.")
        val attente = r.optLong("attente", 5000L).coerceIn(500L, 45000L)
        val ignorer = r.optBoolean("ignorerCertificat", false)
        val pause = r.optLong("pause", 0L).coerceIn(0L, 5000L)
        val messages = ArrayList<String>()
        val liste = r.optJSONArray("messages")
        if (liste != null) for (i in 0 until liste.length()) messages.add(liste.optString(i, ""))

        val recus = JSONArray()
        val ouvert = CountDownLatch(1)
        val fini = CountDownLatch(1)
        val echec = AtomicReference<String?>(null)
        val clientWs = client(ignorer, 10000L).newBuilder()
            .readTimeout(0L, TimeUnit.MILLISECONDS)
            .callTimeout(0L, TimeUnit.MILLISECONDS)
            .build()
        val ecouteur = object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) { ouvert.countDown() }
            override fun onMessage(webSocket: WebSocket, text: String) {
                synchronized(recus) { if (recus.length() < MAX_REPONSES) recus.put(text) }
            }
            override fun onMessage(webSocket: WebSocket, bytes: ByteString) {
                synchronized(recus) { if (recus.length() < MAX_REPONSES) recus.put(bytes.utf8()) }
            }
            override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                try { webSocket.close(code, null) } catch (e: Throwable) { }
                fini.countDown()
            }
            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) { fini.countDown() }
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                echec.set(messageErreur(t))
                ouvert.countDown()
                fini.countDown()
            }
        }
        val sock = clientWs.newWebSocket(Request.Builder().url(url).build(), ecouteur)
        try {
            if (!ouvert.await(10L, TimeUnit.SECONDS)) {
                sock.cancel()
                return erreur("L'appareil n'a pas répondu à temps.")
            }
            val e1 = echec.get()
            if (e1 != null) return erreur(e1)
            for ((i, m) in messages.withIndex()) {
                if (i > 0 && pause > 0L) Thread.sleep(pause)
                sock.send(m)
            }
            fini.await(attente, TimeUnit.MILLISECONDS)
        } finally {
            try { sock.close(1000, null) } catch (e: Throwable) { }
        }
        val e2 = echec.get()
        val copie = synchronized(recus) { JSONArray(recus.toString()) }
        if (e2 != null && copie.length() == 0) return erreur(e2)
        return JSONObject().put("ok", true).put("reponses", copie)
    }

    // ---- réveil réseau (Wake-on-LAN)

    private fun wol(r: JSONObject): JSONObject {
        val mac = r.optString("mac", "").trim()
        val groupes = mac.split(':', '-').filter { it.isNotEmpty() }
        if (groupes.size != 6 || groupes.any { it.length > 2 }) return erreur("Adresse MAC invalide (exemple : AA:BB:CC:DD:EE:FF).")
        val octets = ByteArray(6)
        for (i in 0 until 6) octets[i] = groupes[i].toInt(16).toByte()
        val paquet = ByteArray(6 + 16 * 6)
        for (i in 0 until 6) paquet[i] = 0xFF.toByte()
        for (k in 0 until 16) System.arraycopy(octets, 0, paquet, 6 + k * 6, 6)
        val diffusion = r.optString("diffusion", "255.255.255.255").trim().ifEmpty { "255.255.255.255" }
        val port = r.optInt("port", 9).let { if (portValide(it)) it else 9 }
        DatagramSocket().use { s ->
            s.broadcast = true
            s.send(DatagramPacket(paquet, paquet.size, InetAddress.getByName(diffusion), port))
        }
        return JSONObject().put("ok", true)
    }

    // ---- cloud Tuya

    private class ErreurTuya(message: String) : Exception(message)
    private class Jeton(val valeur: String, val expireMs: Long)
    private class RepTuya(val statut: Int, val corps: String)

    private val jetons = ConcurrentHashMap<String, Jeton>()

    private fun hex(b: ByteArray): String {
        val sb = StringBuilder(b.size * 2)
        for (x in b) sb.append(String.format(Locale.ROOT, "%02x", x.toInt() and 0xFF))
        return sb.toString()
    }

    internal fun sha256Hex(texte: String): String =
        hex(MessageDigest.getInstance("SHA-256").digest(texte.toByteArray(Charsets.UTF_8)))

    /** Chaîne à signer Tuya : MÉTHODE \n sha256(corps) \n (en-têtes vides) \n chemin. */
    internal fun chaineASigner(methode: String, corps: String?, chemin: String): String =
        methode.uppercase(Locale.ROOT) + "\n" + sha256Hex(corps ?: "") + "\n" + "" + "\n" + chemin

    /**
     * Signature Tuya : HMAC-SHA256(secret) de clientId + jeton + t + nonce + chaîneÀSigner, en hexadécimal majuscules.
     * Pour la demande de jeton, « jeton » est vide.
     */
    internal fun signer(clientId: String, jeton: String, t: String, nonce: String, chaine: String, secret: String): String {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(secret.toByteArray(Charsets.UTF_8), "HmacSHA256"))
        val donnees = clientId + jeton + t + nonce + chaine
        return hex(mac.doFinal(donnees.toByteArray(Charsets.UTF_8))).uppercase(Locale.ROOT)
    }

    /** Tuya exige les paramètres de la requête triés par nom, dans le chemin signé comme dans l'appel. */
    private fun normaliserChemin(chemin: String): String {
        val i = chemin.indexOf('?')
        if (i < 0 || i == chemin.length - 1) return chemin
        val params = chemin.substring(i + 1).split('&').filter { it.isNotEmpty() }.sortedBy { it.substringBefore('=') }
        return chemin.substring(0, i) + "?" + params.joinToString("&")
    }

    private fun appelTuya(hote: String, clientId: String, secret: String, jeton: String, methode: String, chemin: String, corps: String?): RepTuya {
        val t = System.currentTimeMillis().toString()
        val nonce = UUID.randomUUID().toString()
        val sign = signer(clientId, jeton, t, nonce, chaineASigner(methode, corps, chemin), secret)
        val b = Request.Builder().url(hote + chemin)
            .header("client_id", clientId)
            .header("sign", sign)
            .header("t", t)
            .header("sign_method", "HMAC-SHA256")
            .header("nonce", nonce)
        if (jeton.isNotEmpty()) b.header("access_token", jeton)
        val type = "application/json".toMediaTypeOrNull()
        val besoinCorps = methode == "POST" || methode == "PUT" || methode == "PATCH"
        val corpsPermis = methode != "GET" && methode != "HEAD"
        val body: RequestBody? =
            if (besoinCorps) (corps ?: "").toRequestBody(type)
            else if (corpsPermis && corps != null) corps.toRequestBody(type)
            else null
        b.method(methode, body)
        return client(false, 10000L).newCall(b.build()).execute().use { rep ->
            RepTuya(rep.code, rep.peekBody(1_000_000L).string())
        }
    }

    private fun obtenirJeton(cle: String, hote: String, clientId: String, secret: String, forcer: Boolean): String {
        val maintenant = System.currentTimeMillis()
        if (!forcer) {
            val j = jetons[cle]
            if (j != null && j.expireMs > maintenant) return j.valeur
        }
        val rep = appelTuya(hote, clientId, secret, "", "GET", "/v1.0/token?grant_type=1", null)
        val json = JSONObject(rep.corps)
        if (!json.optBoolean("success", false)) {
            throw ErreurTuya("Tuya a refusé l'accès : " + json.optString("msg", "identifiants incorrects") + " (code " + json.optInt("code", 0) + ").")
        }
        val res = json.optJSONObject("result") ?: throw ErreurTuya("Réponse Tuya inattendue.")
        val jeton = res.optString("access_token", "")
        if (jeton.isEmpty()) throw ErreurTuya("Réponse Tuya inattendue (pas de jeton).")
        val dureeS = res.optLong("expire_time", 7200L)
        jetons[cle] = Jeton(jeton, maintenant + maxOf(60L, dureeS - 120L) * 1000L)
        return jeton
    }

    private fun tuya(r: JSONObject): JSONObject {
        val region = r.optString("region", "eu").trim().lowercase(Locale.ROOT)
        val hote = when (region) {
            "eu" -> "https://openapi.tuyaeu.com"
            "us" -> "https://openapi.tuyaus.com"
            "cn" -> "https://openapi.tuyacn.com"
            "in" -> "https://openapi.tuyain.com"
            else -> return erreur("Région Tuya inconnue (eu, us, cn ou in).")
        }
        val clientId = r.optString("clientId", "").trim()
        val secret = r.optString("secret", "").trim()
        if (clientId.isEmpty() || secret.isEmpty()) return erreur("Identifiants Tuya manquants.")
        val methode = r.optString("methode", "GET").trim().uppercase(Locale.ROOT).ifEmpty { "GET" }
        var chemin = r.optString("chemin", "").trim()
        if (chemin.isEmpty()) return erreur("Chemin Tuya manquant.")
        if (!chemin.startsWith("/")) chemin = "/$chemin"
        chemin = normaliserChemin(chemin)
        val corps: String? = r.opt("corps")?.takeIf { it != JSONObject.NULL }?.toString()?.takeIf { it.isNotEmpty() }
        val cle = "$region:$clientId"

        for (essai in 0..1) {
            val jeton = obtenirJeton(cle, hote, clientId, secret, essai > 0)
            val rep = appelTuya(hote, clientId, secret, jeton, methode, chemin, corps)
            val json = try { JSONObject(rep.corps) } catch (e: Exception) { null }
            if (essai == 0 && json != null && !json.optBoolean("success", true)) {
                val code = json.optInt("code", 0)
                if (code == 1010 || code == 1011) { jetons.remove(cle); continue }
            }
            val ok = rep.statut in 200..299 && (json?.optBoolean("success", true) ?: true)
            val res = JSONObject().put("ok", ok).put("statut", rep.statut).put("corps", rep.corps)
            if (!ok) res.put("erreur", "Tuya a répondu : " + (json?.optString("msg", "") ?: "") + " (code " + (json?.optInt("code", rep.statut) ?: rep.statut) + ").")
            return res
        }
        return erreur("Jeton Tuya refusé.")
    }

    // ------------------------------------------------------------------ Découverte des appareils

    /** Résultats de la découverte, dédoublonnés par type + hôte + port. */
    private class Trouvailles {
        private val liste = LinkedHashMap<String, JSONObject>()

        @Synchronized
        fun ajouter(type: String, nom: String, hote: String, port: Int, info: Map<String, String>) {
            val cle = if (hote.isNotEmpty()) "$type|$hote|$port" else "$type|$nom"
            val existant = liste[cle]
            if (existant == null) {
                if (liste.size >= 300) return
                val o = JSONObject().put("type", type).put("nom", nom).put("hote", hote).put("port", port)
                val i = JSONObject()
                for ((k, v) in info) i.put(k, v)
                o.put("info", i)
                liste[cle] = o
            } else {
                if (existant.optString("nom", "").isEmpty() && nom.isNotEmpty()) existant.put("nom", nom)
                var i = existant.optJSONObject("info")
                if (i == null) { i = JSONObject(); existant.put("info", i) }
                for ((k, v) in info) if (!i.has(k)) i.put(k, v)
            }
        }

        @Synchronized
        fun versJson(): JSONArray {
            val a = JSONArray()
            for (o in liste.values) a.put(o)
            return a
        }
    }

    private val SERVICES_NSD = listOf(
        "_hue._tcp." to "hue",
        "_shelly._tcp." to "shelly",
        "_esphomelib._tcp." to "esphome",
        "_home-assistant._tcp." to "homeassistant",
        "_googlecast._tcp." to "chromecast",
        "_hap._tcp." to "homekit",
        "_http._tcp." to "http"
    )

    /** Cherche les appareils du réseau (~6 s). Bloquant : à appeler hors du fil principal. */
    fun decouvrir(ctx: Context): JSONArray {
        val trouvailles = Trouvailles()
        var verrou: WifiManager.MulticastLock? = null
        try {
            try {
                val wm = ctx.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
                verrou = wm?.createMulticastLock("superpapa-domotique")
                verrou?.setReferenceCounted(false)
                verrou?.acquire()
            } catch (e: Throwable) {
                Log.i(ETIQUETTE, "domotique: verrou multidiffusion impossible " + e.toString())
            }
            val fils = ArrayList<Thread>()
            fun lancer(nom: String, travail: () -> Unit) {
                val th = Thread {
                    try { travail() } catch (e: Throwable) { Log.i(ETIQUETTE, "domotique: $nom " + e.toString()) }
                }
                th.name = nom
                th.isDaemon = true
                th.start()
                fils.add(th)
            }
            lancer("domo-nsd") { decouvrirNsd(ctx, trouvailles, DUREE_DECOUVERTE) }
            lancer("domo-ssdp") { decouvrirSsdp(trouvailles, DUREE_DECOUVERTE) }
            lancer("domo-yeelight") { decouvrirYeelight(trouvailles, DUREE_DECOUVERTE) }
            lancer("domo-wiz") { decouvrirWiz(ctx, trouvailles, DUREE_DECOUVERTE) }
            val limite = SystemClock.elapsedRealtime() + 6500L
            for (th in fils) {
                val reste = limite - SystemClock.elapsedRealtime()
                if (reste > 0L) th.join(reste)
            }
        } catch (e: Throwable) {
            Log.i(ETIQUETTE, "domotique: découverte " + e.toString())
        } finally {
            try { verrou?.let { if (it.isHeld) it.release() } } catch (e: Throwable) { }
        }
        return trouvailles.versJson()
    }

    private fun decouvrirNsd(ctx: Context, t: Trouvailles, duree: Long) {
        val nsd = ctx.applicationContext.getSystemService(Context.NSD_SERVICE) as? NsdManager ?: return
        val file = LinkedBlockingQueue<Pair<NsdServiceInfo, String>>()
        val ecoutes = ArrayList<NsdManager.DiscoveryListener>()
        val arret = AtomicBoolean(false)
        for ((service, type) in SERVICES_NSD) {
            val ec = object : NsdManager.DiscoveryListener {
                override fun onStartDiscoveryFailed(serviceType: String?, errorCode: Int) { }
                override fun onStopDiscoveryFailed(serviceType: String?, errorCode: Int) { }
                override fun onDiscoveryStarted(serviceType: String?) { }
                override fun onDiscoveryStopped(serviceType: String?) { }
                override fun onServiceFound(serviceInfo: NsdServiceInfo?) {
                    if (serviceInfo != null && !arret.get()) file.offer(Pair(serviceInfo, type))
                }
                override fun onServiceLost(serviceInfo: NsdServiceInfo?) { }
            }
            try {
                nsd.discoverServices(service, NsdManager.PROTOCOL_DNS_SD, ec)
                ecoutes.add(ec)
            } catch (e: Throwable) { }
        }
        val fin = SystemClock.elapsedRealtime() + duree
        try {
            while (SystemClock.elapsedRealtime() < fin) {
                val elt = file.poll(200L, TimeUnit.MILLISECONDS) ?: continue
                resoudreNsd(nsd, elt.first, elt.second, t, fin)
            }
        } finally {
            arret.set(true)
            for (ec in ecoutes) {
                try { nsd.stopServiceDiscovery(ec) } catch (e: Throwable) { }
            }
        }
    }

    /** Résout un service à la fois (Android refuse deux résolutions en même temps sur les versions anciennes). */
    @Suppress("DEPRECATION")
    private fun resoudreNsd(nsd: NsdManager, info: NsdServiceInfo, type: String, t: Trouvailles, fin: Long) {
        val verrou = CountDownLatch(1)
        val ecoute = object : NsdManager.ResolveListener {
            override fun onResolveFailed(serviceInfo: NsdServiceInfo?, errorCode: Int) { verrou.countDown() }
            override fun onServiceResolved(serviceInfo: NsdServiceInfo?) {
                try {
                    if (serviceInfo != null) enregistrerNsd(serviceInfo, type, t)
                } catch (e: Throwable) {
                } finally {
                    verrou.countDown()
                }
            }
        }
        try {
            nsd.resolveService(info, ecoute)
        } catch (e: Throwable) {
            return
        }
        val reste = minOf(2500L, fin - SystemClock.elapsedRealtime())
        if (reste > 0L) verrou.await(reste, TimeUnit.MILLISECONDS)
    }

    @Suppress("DEPRECATION")
    private fun enregistrerNsd(s: NsdServiceInfo, type: String, t: Trouvailles) {
        val info = LinkedHashMap<String, String>()
        info["service"] = s.serviceName ?: ""
        try {
            val attributs = s.attributes
            if (attributs != null) {
                for ((k, v) in attributs) info[k] = if (v == null) "" else String(v, Charsets.UTF_8)
            }
        } catch (e: Throwable) { }
        var hote = s.host?.hostAddress ?: ""
        val pc = hote.indexOf('%')
        if (pc >= 0) hote = hote.substring(0, pc)
        val nom = info["fn"] ?: info["friendlyname"] ?: s.serviceName ?: ""
        t.ajouter(type, nom, hote, s.port, info)
    }

    /** Lit les lignes « Nom: valeur » d'une réponse SSDP ; noms en majuscules. */
    private fun entetesHttp(texte: String): Map<String, String> {
        val m = LinkedHashMap<String, String>()
        for (ligne in texte.split("\r\n", "\n")) {
            val i = ligne.indexOf(':')
            if (i > 0) m[ligne.substring(0, i).trim().uppercase(Locale.ROOT)] = ligne.substring(i + 1).trim()
        }
        return m
    }

    private fun envoyerPlusieursFois(s: DatagramSocket, data: ByteArray, adresse: InetAddress, port: Int) {
        for (i in 0 until 2) {
            try { s.send(DatagramPacket(data, data.size, adresse, port)) } catch (e: Throwable) { }
            try { Thread.sleep(150L) } catch (e: InterruptedException) { return }
        }
    }

    private fun decouvrirSsdp(t: Trouvailles, duree: Long) {
        DatagramSocket().use { s ->
            val requete = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: ssdp:all\r\n\r\n")
                .toByteArray(Charsets.US_ASCII)
            envoyerPlusieursFois(s, requete, InetAddress.getByName("239.255.255.250"), 1900)
            ecouterUdp(s, duree) { hote, texte ->
                val h = entetesHttp(texte)
                val loc = h["LOCATION"] ?: ""
                var port = 0
                if (loc.isNotEmpty()) {
                    try { port = maxOf(Uri.parse(loc).port, 0) } catch (e: Throwable) { }
                }
                val info = LinkedHashMap<String, String>()
                for (cle in listOf("LOCATION", "SERVER", "ST", "USN")) {
                    val v = h[cle]
                    if (!v.isNullOrEmpty()) info[cle.lowercase(Locale.ROOT)] = v
                }
                val nom = (h["SERVER"] ?: "").ifEmpty { h["USN"] ?: h["ST"] ?: "" }
                t.ajouter("ssdp", nom, hote, port, info)
            }
        }
    }

    private fun decouvrirYeelight(t: Trouvailles, duree: Long) {
        DatagramSocket().use { s ->
            val requete = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1982\r\nMAN: \"ssdp:discover\"\r\nST: wifi_bulb\r\n\r\n")
                .toByteArray(Charsets.US_ASCII)
            envoyerPlusieursFois(s, requete, InetAddress.getByName("239.255.255.250"), 1982)
            ecouterUdp(s, duree) { hote, texte ->
                val h = entetesHttp(texte)
                if (h.containsKey("LOCATION") || h.containsKey("MODEL")) {
                    var hoteAmpoule = hote
                    var port = 55443
                    try {
                        val u = Uri.parse(h["LOCATION"] ?: "")
                        val hu = u.host
                        if (!hu.isNullOrEmpty()) hoteAmpoule = hu
                        if (u.port > 0) port = u.port
                    } catch (e: Throwable) { }
                    val info = LinkedHashMap<String, String>()
                    for ((k, v) in h) if (v.isNotEmpty()) info[k.lowercase(Locale.ROOT)] = v
                    val nom = (h["NAME"] ?: "").ifEmpty { "Yeelight " + (h["MODEL"] ?: "") }.trim()
                    t.ajouter("yeelight", nom, hoteAmpoule, port, info)
                }
            }
        }
    }

    /** Adresse de diffusion du réseau Wi-Fi actuel (ex. 192.168.1.255), ou null si inconnue. */
    @Suppress("DEPRECATION")
    private fun diffusionReseau(ctx: Context): InetAddress? = try {
        val wm = ctx.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
        val d = wm?.dhcpInfo
        if (d == null || d.ipAddress == 0 || d.netmask == 0) {
            null
        } else {
            val b = (d.ipAddress and d.netmask) or d.netmask.inv()
            InetAddress.getByAddress(
                byteArrayOf((b and 0xFF).toByte(), ((b shr 8) and 0xFF).toByte(), ((b shr 16) and 0xFF).toByte(), ((b shr 24) and 0xFF).toByte())
            )
        }
    } catch (e: Throwable) {
        null
    }

    private fun decouvrirWiz(ctx: Context, t: Trouvailles, duree: Long) {
        DatagramSocket().use { s ->
            s.broadcast = true
            val requete = "{\"method\":\"getPilot\",\"params\":{}}".toByteArray(Charsets.UTF_8)
            envoyerPlusieursFois(s, requete, InetAddress.getByName("255.255.255.255"), 38899)
            val reseau = diffusionReseau(ctx)
            if (reseau != null) envoyerPlusieursFois(s, requete, reseau, 38899)
            ecouterUdp(s, duree) { hote, texte ->
                val j = try { JSONObject(texte) } catch (e: Exception) { null }
                if (j != null && (j.has("result") || j.has("method"))) {
                    val res = j.optJSONObject("result")
                    val info = LinkedHashMap<String, String>()
                    if (res != null) {
                        val cles = res.keys()
                        while (cles.hasNext()) {
                            val k = cles.next()
                            info[k] = res.optString(k, "")
                        }
                    }
                    val mac = res?.optString("mac", "") ?: ""
                    t.ajouter("wiz", if (mac.isEmpty()) "WiZ" else "WiZ $mac", hote, 38899, info)
                }
            }
        }
    }

    // ------------------------------------------------------------------ Programmations

    private fun lireListe(c: Context): JSONArray = try {
        JSONArray(c.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE).getString(CLE_PROG, "[]") ?: "[]")
    } catch (e: Throwable) {
        JSONArray()
    }

    private fun intention(c: Context, index: Int, id: String, creer: Boolean): PendingIntent? {
        val i = Intent(c, RecepteurDomotique::class.java).putExtra("id", id)
        val drapeaux = if (creer) PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        else PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getBroadcast(c, CODE_BASE + index, i, drapeaux)
    }

    private fun annulerAlarmes(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        for (n in 0 until MAX_PROG) {
            try {
                val pi = intention(c, n, "", false)
                if (pi != null) { am.cancel(pi); pi.cancel() }
            } catch (e: Throwable) { }
        }
    }

    private fun joursDe(p: JSONObject): List<Int> {
        val res = ArrayList<Int>()
        val a = p.optJSONArray("jours")
        if (a != null) for (i in 0 until a.length()) {
            val j = a.optInt(i, 0)
            if (j in 1..7 && !res.contains(j)) res.add(j)
        }
        return res
    }

    /** Prochaine occurrence (ms) strictement après « depuis » ; jours : 1 = lundi … 7 = dimanche, vide = tous les jours. */
    internal fun prochaine(heure: String, jours: List<Int>, depuis: Long): Long? {
        val morceaux = heure.trim().split(':')
        if (morceaux.size < 2) return null
        val h = morceaux[0].trim().toIntOrNull() ?: return null
        val m = morceaux[1].trim().toIntOrNull() ?: return null
        if (h !in 0..23 || m !in 0..59) return null
        for (d in 0..7) {
            val cal = Calendar.getInstance()
            cal.timeInMillis = depuis
            cal.add(Calendar.DAY_OF_YEAR, d)
            cal.set(Calendar.HOUR_OF_DAY, h)
            cal.set(Calendar.MINUTE, m)
            cal.set(Calendar.SECOND, 0)
            cal.set(Calendar.MILLISECOND, 0)
            if (cal.timeInMillis <= depuis) continue
            val dc = cal.get(Calendar.DAY_OF_WEEK)
            val iso = if (dc == Calendar.SUNDAY) 7 else dc - 1
            if (jours.isEmpty() || jours.contains(iso)) return cal.timeInMillis
        }
        return null
    }

    /** Enregistre la liste des programmations, annule les anciennes alarmes et programme les prochaines. */
    fun programmer(ctx: Context, json: String) {
        try {
            val c = ctx.applicationContext
            val source = JSONArray(json)
            val propre = JSONArray()
            for (i in 0 until source.length()) {
                if (propre.length() >= MAX_PROG) break
                val o = source.optJSONObject(i) ?: continue
                propre.put(o)
            }
            annulerAlarmes(c)
            c.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE).edit().putString(CLE_PROG, propre.toString()).apply()
            planifier(c)
        } catch (e: Throwable) {
            Log.i(ETIQUETTE, "domotique: programmer " + e.toString())
        }
    }

    /** Reprogramme les alarmes d'après la liste enregistrée (démarrage du téléphone, après une alarme). */
    fun reprogrammer(ctx: Context) {
        try { planifier(ctx.applicationContext) } catch (e: Throwable) { }
    }

    private fun planifier(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val liste = lireListe(c)
        val maintenant = System.currentTimeMillis()
        for (i in 0 until minOf(liste.length(), MAX_PROG)) {
            try {
                val p = liste.optJSONObject(i) ?: continue
                if (!p.optBoolean("actif", true)) continue
                val quand = prochaine(p.optString("heure", ""), joursDe(p), maintenant + 1000L) ?: continue
                val pi = intention(c, i, p.optString("id", i.toString()), true) ?: continue
                try {
                    if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
                    else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
                } catch (e: SecurityException) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
                }
            } catch (e: Throwable) {
                Log.i(ETIQUETTE, "domotique: planifier " + e.toString())
            }
        }
    }

    /** Exécute les actions d'une programmation (appelé par le récepteur, hors fil principal), puis notifie. */
    internal fun lancerProgrammation(c: Context, id: String) {
        val liste = lireListe(c)
        var trouve: JSONObject? = null
        var index = 0
        for (i in 0 until liste.length()) {
            val p = liste.optJSONObject(i) ?: continue
            if (p.optString("id", i.toString()) == id) { trouve = p; index = i; break }
        }
        val prog = trouve ?: return
        val actions = prog.optJSONArray("actions") ?: JSONArray()
        val limite = SystemClock.elapsedRealtime() + 45_000L
        var echecs = 0
        for (k in 0 until actions.length()) {
            val a = actions.optJSONObject(k) ?: continue
            if (SystemClock.elapsedRealtime() > limite) { echecs++; continue }
            val r = executer(c, a)
            if (!r.optBoolean("ok", false)) echecs++
        }
        val nom = prog.optString("nom", "").ifEmpty { "sans nom" }
        val texte = if (echecs == 0) "Programmation « $nom » exécutée" else "Programmation « $nom » : $echecs action(s) en échec"
        notifier(c, "Domotique", texte, index)
    }

    private fun notifier(c: Context, titre: String, texte: String, n: Int) {
        try {
            val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel(CANAL, "Domotique", NotificationManager.IMPORTANCE_LOW))
            val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(c, CANAL) else @Suppress("DEPRECATION") Notification.Builder(c)
            b.setSmallIcon(R.drawable.ic_avant).setContentTitle(titre).setContentText(texte).setAutoCancel(true)
            if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(10_000L)
            nm.notify(3000 + n, b.build())
        } catch (e: Throwable) {
            Log.i(ETIQUETTE, "domotique: notification " + e.toString())
        }
    }
}

/** Reçoit l'heure d'une programmation : exécute ses actions en arrière-plan puis reprogramme la suivante. */
class RecepteurDomotique : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val ctx = c.applicationContext
        try { Domotique.reprogrammer(ctx) } catch (e: Throwable) { }
        val id = i.getStringExtra("id") ?: ""
        val attente = try { goAsync() } catch (e: Throwable) { null }
        try {
            Thread {
                try {
                    Domotique.lancerProgrammation(ctx, id)
                } catch (e: Throwable) {
                    Log.i("SUPERPAPA", "domotique: programmation " + e.toString())
                } finally {
                    try { attente?.finish() } catch (e: Throwable) { }
                }
            }.start()
        } catch (e: Throwable) {
            try { attente?.finish() } catch (e2: Throwable) { }
        }
    }
}
