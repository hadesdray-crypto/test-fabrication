package fr.superpapa

import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale

/** Voix de lecture : moteur de voix du téléphone (voix sans connexion et voix avec connexion). */
object Voix {
    private var tts: TextToSpeech? = null
    @Volatile private var prete = false
    private var activite: MainActivity? = null

    fun demarrer(a: MainActivity) {
        activite = a
        if (tts != null) { if (prete) a.appelerJs("App.voixPrete && App.voixPrete()"); return }
        tts = TextToSpeech(a.applicationContext) { etat ->
            prete = etat == TextToSpeech.SUCCESS
            if (prete) {
                try { tts?.language = Locale.FRANCE } catch (e: Exception) { }
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(id: String?) { activite?.appelerJs("App.debutParole && App.debutParole()") }
                    override fun onDone(id: String?) { activite?.appelerJs("App.finParole && App.finParole()") }
                    @Deprecated("ancien") override fun onError(id: String?) { activite?.appelerJs("App.finParole && App.finParole()") }
                })
            }
            activite?.appelerJs("App.voixPrete && App.voixPrete()")
        }
    }

    /** Liste des voix : les françaises d'abord. */
    fun liste(): String {
        val r = JSONArray()
        val t = tts ?: return "[]"
        if (!prete) return "[]"
        try {
            val toutes = t.voices?.toList() ?: emptyList()
            val tri = toutes.filter { it.locale.language == "fr" }.sortedWith(compareBy({ it.isNetworkConnectionRequired }, { it.name })) +
                toutes.filter { it.locale.language != "fr" && (it.locale.language == "en") }.sortedBy { it.name }.take(6)
            for (v in tri) {
                val pasInstallee = v.features?.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) == true
                if (pasInstallee && !v.isNetworkConnectionRequired) continue
                r.put(JSONObject().put("nom", v.name).put("langue", v.locale.toLanguageTag()).put("reseau", v.isNetworkConnectionRequired).put("qualite", v.quality))
            }
        } catch (e: Exception) { }
        return r.toString()
    }

    fun parler(texte: String, nom: String, hauteur: Float, vitesse: Float) {
        val t = tts ?: return
        if (!prete) return
        try {
            if (nom.isNotBlank()) t.voices?.firstOrNull { it.name == nom }?.let { t.voice = it } else t.language = Locale.FRANCE
            t.setPitch(hauteur.coerceIn(0.5f, 2f)); t.setSpeechRate(vitesse.coerceIn(0.5f, 2f))
            // Texte long : découpé en morceaux que le moteur accepte
            val max = TextToSpeech.getMaxSpeechInputLength() - 50
            val morceaux = ArrayList<String>()
            var reste = texte.trim()
            while (reste.length > max) {
                var cut = reste.lastIndexOf(". ", max); if (cut < max / 2) cut = reste.lastIndexOf(' ', max); if (cut <= 0) cut = max
                morceaux.add(reste.substring(0, cut + 1)); reste = reste.substring(cut + 1).trim()
            }
            if (reste.isNotEmpty()) morceaux.add(reste)
            morceaux.forEachIndexed { i, m -> t.speak(m, if (i == 0) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD, Bundle(), "p$i") }
        } catch (e: Exception) { }
    }

    fun taire() { try { tts?.stop() } catch (e: Exception) { } }

    fun arreterTout() { try { tts?.stop(); tts?.shutdown() } catch (e: Exception) { }; tts = null; prete = false }
}
