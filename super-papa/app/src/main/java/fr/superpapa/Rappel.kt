package fr.superpapa

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Rappels des rendez-vous et échéances : l'appli envoie la liste, le téléphone sonne à l'heure, même appli fermée. */
object Rappel {
    const val CANAL = "rappels"
    private const val MAX = 40
    const val ACTION_FAIT = "fr.superpapa.FAIT"
    const val ACTION_PLUS_TARD = "fr.superpapa.PLUS_TARD"
    private const val REPORTS = "reports"
    private const val FAITS = "faits_notif"

    private fun prefs(c: Context) = c.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE)

    fun enregistrer(c: Context, json: String) {
        val prefs = c.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE)
        annulerTout(c, prefs.getString("rappels", "[]") ?: "[]")
        prefs.edit().putString("rappels", json).apply()
        programmer(c)
    }

    private fun intention(c: Context, n: Int, o: JSONObject? = null): PendingIntent {
        val i = Intent(c, RecepteurRappel::class.java).putExtra("n", n)
        if (o != null) remplir(i, o)
        return PendingIntent.getBroadcast(c, 1000 + n, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun remplir(i: Intent, o: JSONObject): Intent = i.putExtra("titre", o.optString("titre")).putExtra("texte", o.optString("texte"))
        .putExtra("ref", o.optString("ref")).putExtra("tache", o.optBoolean("tache")).putExtra("page", o.optString("page"))

    private fun cle(o: JSONObject): String = o.optString("ref").ifEmpty { o.optString("titre") + "|" + o.optString("texte") }

    private fun codeReport(cle: String): Int = 5000 + (cle.hashCode() and 0x7fffffff) % 100000

    private fun intentionReport(c: Context, o: JSONObject): PendingIntent {
        val k = cle(o)
        val i = remplir(Intent(c, RecepteurRappel::class.java), o).putExtra("n", 0).putExtra("report", k)
        return PendingIntent.getBroadcast(c, codeReport(k), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun sonner(c: Context, quand: Long, pi: PendingIntent) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
            else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
        } catch (e: SecurityException) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi) }
    }

    private fun lireReports(c: Context): MutableList<JSONObject> = try {
        val l = JSONArray(prefs(c).getString(REPORTS, "[]") ?: "[]")
        (0 until l.length()).map { l.getJSONObject(it) }.toMutableList()
    } catch (e: Exception) { mutableListOf() }

    private fun ecrireReports(c: Context, l: List<JSONObject>) {
        val t = JSONArray(); l.forEach { t.put(it) }
        prefs(c).edit().putString(REPORTS, t.toString()).apply()
    }

    fun oublierReport(c: Context, k: String) {
        val l = lireReports(c)
        if (l.removeAll { cle(it) == k }) ecrireReports(c, l)
    }

    /** « Dans 1 heure » : ce rappel sonnera de nouveau, même après un redémarrage du téléphone. */
    fun reporter(c: Context, i: Intent) {
        val o = JSONObject().put("titre", i.getStringExtra("titre") ?: "Rappel").put("texte", i.getStringExtra("texte") ?: "")
            .put("ref", i.getStringExtra("ref") ?: "").put("tache", i.getBooleanExtra("tache", false)).put("page", i.getStringExtra("page") ?: "")
            .put("quand", System.currentTimeMillis() + 3_600_000L)
        val l = lireReports(c); l.removeAll { cle(it) == cle(o) }; l.add(o); ecrireReports(c, l)
        sonner(c, o.optLong("quand"), intentionReport(c, o))
    }

    /** L'appli donne la liste de ce qui existe encore : les rappels repoussés d'éléments faits ou supprimés sont annulés. */
    fun reportsValides(c: Context, json: String) {
        val valides = try { val l = JSONArray(json); (0 until l.length()).map { l.optString(it) }.toHashSet() } catch (e: Exception) { return }
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val l = lireReports(c)
        val morts = l.filter { val r = it.optString("ref"); r.isNotEmpty() && r !in valides }
        if (morts.isEmpty()) return
        morts.forEach { am.cancel(intentionReport(c, it)) }
        l.removeAll(morts); ecrireReports(c, l)
    }

    /** « Fait » : la tâche sera cochée à la prochaine ouverture de l'appli. */
    fun noterFait(c: Context, ref: String) {
        val l = HashSet(prefs(c).getStringSet(FAITS, emptySet<String>()) ?: emptySet<String>())
        l.add(ref + "|" + SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()))
        prefs(c).edit().putStringSet(FAITS, l).apply()
    }

    @Synchronized
    fun prendreFaits(c: Context): String {
        val l = prefs(c).getStringSet(FAITS, emptySet<String>()) ?: emptySet<String>()
        val t = JSONArray()
        l.forEach { t.put(JSONObject().put("id", it.substringBefore("|")).put("le", it.substringAfter("|", ""))) }
        if (l.isNotEmpty()) prefs(c).edit().remove(FAITS).apply()
        return t.toString()
    }

    private fun annulerTout(c: Context, json: String) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        for (n in 0 until MAX) am.cancel(intention(c, n))
    }

    fun programmer(c: Context) {
        val json = prefs(c).getString("rappels", "[]") ?: "[]"
        val maintenant = System.currentTimeMillis()
        try {
            val l = JSONArray(json)
            val futurs = (0 until l.length()).map { l.getJSONObject(it) }.filter { it.optLong("quand") > maintenant }.sortedBy { it.optLong("quand") }.take(MAX)
            futurs.forEachIndexed { n, o -> sonner(c, o.optLong("quand"), intention(c, n, o)) }
        } catch (e: Exception) { }
        try {
            val reports = lireReports(c)
            // Un rappel repoussé manqué de plus d'un jour (téléphone éteint) est abandonné
            if (reports.removeAll { it.optLong("quand") < maintenant - 86_400_000L }) ecrireReports(c, reports)
            reports.forEach { sonner(c, maxOf(it.optLong("quand"), maintenant + 5_000L), intentionReport(c, it)) }
        } catch (e: Exception) { }
    }

    fun notifier(c: Context, titre: String, texte: String, n: Int, ref: String = "", tache: Boolean = false, page: String = "") {
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel(CANAL, "Rappels", NotificationManager.IMPORTANCE_HIGH))
        val idn = 2000 + n + (System.currentTimeMillis() % 1000).toInt()
        val drapeaux = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val vers = Intent(c, MainActivity::class.java)
        if (page.isNotEmpty()) vers.putExtra("page", page)
        val ouvrir = PendingIntent.getActivity(c, if (page.isEmpty()) 0 else 1 + (page.hashCode() and 0xffff), vers, drapeaux)
        fun bouton(libelle: String, action: String): android.app.Notification.Action {
            val i = Intent(c, RecepteurRappel::class.java).setAction(action).putExtra("idn", idn).putExtra("titre", titre)
                .putExtra("texte", texte).putExtra("ref", ref).putExtra("tache", tache).putExtra("page", page)
            val pi = PendingIntent.getBroadcast(c, idn, i, drapeaux)
            @Suppress("DEPRECATION")
            return android.app.Notification.Action.Builder(0, libelle, pi).build()
        }
        val b = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(c, CANAL) else @Suppress("DEPRECATION") android.app.Notification.Builder(c)
        b.setSmallIcon(R.drawable.ic_avant).setContentTitle(titre).setContentText(texte)
            .setStyle(android.app.Notification.BigTextStyle().bigText(texte))
            .setContentIntent(ouvrir).setAutoCancel(true)
            .addAction(bouton("Fait", ACTION_FAIT)).addAction(bouton("Dans 1 heure", ACTION_PLUS_TARD))
        try { nm.notify(idn, b.build()) } catch (e: SecurityException) { }
    }
}

class RecepteurRappel : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == Rappel.ACTION_FAIT || i.action == Rappel.ACTION_PLUS_TARD) {
            (c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(i.getIntExtra("idn", 0))
            val ref = i.getStringExtra("ref") ?: ""
            if (i.action == Rappel.ACTION_PLUS_TARD) Rappel.reporter(c, i)
            else {
                if (i.getBooleanExtra("tache", false) && ref.isNotEmpty()) Rappel.noterFait(c, ref)
                Rappel.oublierReport(c, ref.ifEmpty { (i.getStringExtra("titre") ?: "") + "|" + (i.getStringExtra("texte") ?: "") })
            }
            return
        }
        i.getStringExtra("report")?.let { Rappel.oublierReport(c, it) }
        Rappel.notifier(c, i.getStringExtra("titre") ?: "Rappel", i.getStringExtra("texte") ?: "", i.getIntExtra("n", 0),
            i.getStringExtra("ref") ?: "", i.getBooleanExtra("tache", false), i.getStringExtra("page") ?: "")
        Rappel.programmer(c)
    }
}

class RecepteurDemarrage : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Rappel.programmer(c)
        // Programmations de la domotique : on remet aussi leurs alarmes après le redémarrage du téléphone
        try { Domotique.reprogrammer(c) } catch (e: Throwable) { }
    }
}
