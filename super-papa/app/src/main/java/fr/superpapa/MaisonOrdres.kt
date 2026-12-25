package fr.superpapa

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** Actions de la domotique que Super Papa accepte de lancer quand l'autre téléphone le demande. Les adresses et les clés ne sortent jamais d'ici. */
object MaisonOrdres {
    private fun fichier(c: Context) = File(c.noBackupFilesDir, "maison-ordres.json")
    /** {cle: {nom, actions: [requête…]}} : l'ensemble est remplacé à chaque fois. */
    @Synchronized fun garder(c: Context, json: String) { try { JSONObject(json); fichier(c).writeText(json) } catch (e: Exception) { } }
    fun executer(c: Context, cle: String): Pair<Boolean, String> {
        val o = try { JSONObject(synchronized(this) { fichier(c).readText() }).optJSONObject(cle) } catch (e: Exception) { null } ?: return Pair(false, "Cette commande n'est plus partagée.")
        val l = o.optJSONArray("actions") ?: JSONArray(); var bons = 0; var erreur = ""
        for (i in 0 until l.length()) { val r = Domotique.executer(c, l.getJSONObject(i)); if (r.optBoolean("ok", false) && r.optInt("statut", 200) < 400) bons++ else erreur = r.optString("erreur") }
        return if (bons > 0) Pair(true, if (bons == l.length()) "C'est fait." else "Fait en partie : $bons sur ${l.length()}.") else Pair(false, erreur.ifEmpty { "L'appareil ne répond pas." })
    }
}
