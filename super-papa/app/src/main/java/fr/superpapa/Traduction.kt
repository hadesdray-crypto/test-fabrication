package fr.superpapa

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.util.Base64
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.nl.languageid.LanguageIdentification
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.TranslatorOptions
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.TextRecognizerOptionsInterface
import com.google.mlkit.vision.text.chinese.ChineseTextRecognizerOptions
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions
import com.google.mlkit.vision.text.japanese.JapaneseTextRecognizerOptions
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit

/** Traduction et lecture de fichiers, sur le téléphone. Méthodes en cascade : si l'une échoue, on passe à la suivante. */
object Traduction {

    private fun rendre(a: MainActivity, f: String, o: JSONObject) = a.appelerJs("App.$f(" + JSONObject.quote(o.toString()) + ")")

    fun detecter(a: MainActivity, texte: String) {
        Thread {
            val r = JSONObject()
            try {
                val id = LanguageIdentification.getClient()
                val code = Tasks.await(id.identifyLanguage(texte.take(2000)), 20, TimeUnit.SECONDS)
                id.close()
                r.put("langue", code ?: "und")
            } catch (e: Throwable) { r.put("langue", "und") }
            rendre(a, "langueDetectee", r)
        }.start()
    }

    fun traduire(a: MainActivity, texte: String, source: String, cible: String) {
        Thread {
            val r = JSONObject()
            try {
                val src = TranslateLanguage.fromLanguageTag(source) ?: throw Exception("Langue de départ non prise en charge : $source")
                val dst = TranslateLanguage.fromLanguageTag(cible) ?: throw Exception("Langue d'arrivée non prise en charge : $cible")
                if (src == dst) { r.put("texte", texte); rendre(a, "traduit", r); return@Thread }
                val tr = Translation.getClient(TranslatorOptions.Builder().setSourceLanguage(src).setTargetLanguage(dst).build())
                a.appelerJs("App.etatTraduction('Préparation de la langue (téléchargée une seule fois, environ 30 Mo)…')")
                Tasks.await(tr.downloadModelIfNeeded(DownloadConditions.Builder().build()), 10, TimeUnit.MINUTES)
                val paras = texte.split("\n")
                val sortie = StringBuilder()
                paras.forEachIndexed { i, p ->
                    if (p.isBlank()) sortie.append("\n")
                    else sortie.append(Tasks.await(tr.translate(p), 2, TimeUnit.MINUTES)).append("\n")
                    if (i % 5 == 0) a.appelerJs("App.progresTraduction(${(100 * (i + 1)) / paras.size})")
                }
                tr.close()
                r.put("texte", sortie.toString().trimEnd())
            } catch (e: Throwable) { r.put("erreur", (e.cause?.message ?: e.message ?: "erreur inconnue")) }
            rendre(a, "traduit", r)
        }.start()
    }

    /** Méthode de secours : l'appli Google Traduction si elle est là, sinon le site de traduction. */
    fun avecAppli(a: MainActivity, texte: String): Boolean {
        try {
            val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texte).setPackage("com.google.android.apps.translate")
            a.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true
        } catch (e: Exception) { }
        return a.ouvrirExterne("https://translate.google.com/?sl=auto&tl=fr&op=translate&text=" + Uri.encode(texte.take(4500)))
    }

    private fun ocr(b: Bitmap, o: TextRecognizerOptionsInterface): String? = try {
        val rec = TextRecognition.getClient(o)
        val t = Tasks.await(rec.process(InputImage.fromBitmap(b, 0)), 60, TimeUnit.SECONDS)
        rec.close(); t.text
    } catch (e: Throwable) { null }

    private fun utiles(s: String?) = s?.count { it.isLetterOrDigit() } ?: 0

    /** Lecture en cascade : alphabet latin, puis chinois, japonais, coréen, devanagari ; on garde la meilleure. */
    private fun lireBitmap(b: Bitmap, prefere: TextRecognizerOptionsInterface?): Pair<String, TextRecognizerOptionsInterface?> {
        if (prefere != null) { val t = ocr(b, prefere); if (utiles(t) > 5) return Pair(t!!, prefere) }
        val latin = TextRecognizerOptions.DEFAULT_OPTIONS
        var meilleur = ocr(b, latin) ?: ""; var choix: TextRecognizerOptionsInterface? = latin
        val nonLatin = meilleur.count { it.isLetter() && it.code > 0x2000 }
        if (utiles(meilleur) < 40 || nonLatin > 0) {
            for (o in listOf<TextRecognizerOptionsInterface>(ChineseTextRecognizerOptions.Builder().build(), JapaneseTextRecognizerOptions.Builder().build(),
                KoreanTextRecognizerOptions.Builder().build(), DevanagariTextRecognizerOptions.Builder().build())) {
                val t = ocr(b, o) ?: continue
                if (utiles(t) > utiles(meilleur) * 1.3) { meilleur = t; choix = o }
            }
        }
        return Pair(meilleur, choix)
    }

    fun lireImage(a: MainActivity, dataUrl: String) {
        Thread {
            val r = JSONObject()
            try {
                val octets = Base64.decode(dataUrl.substringAfter(","), Base64.DEFAULT)
                val b = BitmapFactory.decodeByteArray(octets, 0, octets.size) ?: throw Exception("Image illisible")
                val (t, _) = lireBitmap(b, null)
                r.put("texte", t)
            } catch (e: Throwable) { r.put("erreur", e.message ?: "lecture impossible") }
            rendre(a, "texteLu", r)
        }.start()
    }

    fun lirePdf(a: MainActivity, dataUrl: String) {
        Thread {
            val r = JSONObject()
            try {
                val d = File(a.cacheDir, "traduction"); d.mkdirs()
                val f = File(d, "fichier.pdf")
                f.writeBytes(Base64.decode(dataUrl.substringAfter(","), Base64.DEFAULT))
                val pfd = ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY)
                val rendu = PdfRenderer(pfd)
                val n = minOf(rendu.pageCount, 80)
                val sortie = StringBuilder()
                var choix: TextRecognizerOptionsInterface? = null
                for (i in 0 until n) {
                    val pg = rendu.openPage(i)
                    val largeur = 1600
                    val h = (pg.height.toFloat() * largeur / pg.width).toInt().coerceAtLeast(1)
                    val b = Bitmap.createBitmap(largeur, h, Bitmap.Config.ARGB_8888)
                    b.eraseColor(Color.WHITE)
                    pg.render(b, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                    pg.close()
                    val (t, c) = lireBitmap(b, choix); choix = c
                    b.recycle()
                    if (t.isNotBlank()) sortie.append(t).append("\n\n")
                    a.appelerJs("App.progresLecture(${(100 * (i + 1)) / n})")
                }
                val totalPages = rendu.pageCount
                rendu.close(); pfd.close(); f.delete()
                r.put("texte", sortie.toString().trim()).put("pages", n).put("total", totalPages)
            } catch (e: Throwable) { r.put("erreur", e.message ?: "PDF illisible") }
            rendre(a, "texteLu", r)
        }.start()
    }
}
