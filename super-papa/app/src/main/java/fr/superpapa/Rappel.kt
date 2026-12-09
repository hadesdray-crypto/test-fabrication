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

/** Rappels des rendez-vous et échéances : l'appli envoie la liste, le téléphone sonne à l'heure, même appli fermée. */
object Rappel {
    const val CANAL = "rappels"
    private const val MAX = 40

    fun enregistrer(c: Context, json: String) {
        val prefs = c.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE)
        annulerTout(c, prefs.getString("rappels", "[]") ?: "[]")
        prefs.edit().putString("rappels", json).apply()
        programmer(c)
    }

    private fun intention(c: Context, n: Int, titre: String = "", texte: String = ""): PendingIntent =
        PendingIntent.getBroadcast(c, 1000 + n, Intent(c, RecepteurRappel::class.java).putExtra("titre", titre).putExtra("texte", texte).putExtra("n", n),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    private fun annulerTout(c: Context, json: String) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        for (n in 0 until MAX) am.cancel(intention(c, n))
    }

    fun programmer(c: Context) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val json = c.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE).getString("rappels", "[]") ?: "[]"
        val maintenant = System.currentTimeMillis()
        try {
            val l = JSONArray(json)
            val futurs = (0 until l.length()).map { l.getJSONObject(it) }.filter { it.optLong("quand") > maintenant }.sortedBy { it.optLong("quand") }.take(MAX)
            futurs.forEachIndexed { n, o ->
                val pi = intention(c, n, o.optString("titre"), o.optString("texte"))
                val quand = o.optLong("quand")
                try {
                    if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
                    else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi)
                } catch (e: SecurityException) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quand, pi) }
            }
        } catch (e: Exception) { }
    }

    fun notifier(c: Context, titre: String, texte: String, n: Int) {
        val nm = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(NotificationChannel(CANAL, "Rappels", NotificationManager.IMPORTANCE_HIGH))
        val ouvrir = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val b = if (Build.VERSION.SDK_INT >= 26) android.app.Notification.Builder(c, CANAL) else @Suppress("DEPRECATION") android.app.Notification.Builder(c)
        b.setSmallIcon(R.drawable.ic_avant).setContentTitle(titre).setContentText(texte)
            .setStyle(android.app.Notification.BigTextStyle().bigText(texte))
            .setContentIntent(ouvrir).setAutoCancel(true)
        try { nm.notify(2000 + n + (System.currentTimeMillis() % 1000).toInt(), b.build()) } catch (e: SecurityException) { }
    }
}

class RecepteurRappel : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        Rappel.notifier(c, i.getStringExtra("titre") ?: "Rappel", i.getStringExtra("texte") ?: "", i.getIntExtra("n", 0))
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
