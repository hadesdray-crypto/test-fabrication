package fr.superpapa

import android.app.Activity
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.Gravity
import android.view.WindowInsets
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.TextView
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

/** Lecteur plein écran d'une caméra ou d'une vidéo : rtsp://, http(s) HLS (.m3u8) ou mp4. Retour Android = fermer. */
class CameraActivity : Activity() {
    private var lecteur: ExoPlayer? = null
    private var vueLecteur: PlayerView? = null
    private var message: TextView? = null
    private var url = ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        try { window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) } catch (e: Exception) { }
        url = intent?.getStringExtra("url")?.trim() ?: ""
        val nom = intent?.getStringExtra("nom") ?: ""
        val d = resources.displayMetrics.density

        val racine = FrameLayout(this)
        racine.setBackgroundColor(Color.BLACK)
        try {
            val pv = PlayerView(this)
            pv.setUseController(false)
            racine.addView(pv, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
            vueLecteur = pv
        } catch (e: Throwable) {
            Log.i("SUPERPAPA", "camera: vue du lecteur impossible " + e.toString())
        }

        val msg = TextView(this)
        msg.setTextColor(Color.WHITE)
        msg.textSize = 16f
        msg.gravity = Gravity.CENTER
        msg.setPadding((24 * d).toInt(), (24 * d).toInt(), (24 * d).toInt(), (24 * d).toInt())
        racine.addView(msg, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER))
        message = msg

        if (nom.isNotEmpty()) {
            val titre = TextView(this)
            titre.text = nom
            titre.setTextColor(Color.WHITE)
            titre.textSize = 15f
            titre.setBackgroundColor(0x88000000.toInt())
            titre.setPadding((12 * d).toInt(), (6 * d).toInt(), (12 * d).toInt(), (6 * d).toInt())
            racine.addView(titre, FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.START))
        }

        // Laisse la place aux barres d'Android
        racine.setOnApplyWindowInsetsListener { v, ins ->
            if (Build.VERSION.SDK_INT >= 30) {
                val b = ins.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                v.setPadding(b.left, b.top, b.right, b.bottom)
            } else {
                @Suppress("DEPRECATION")
                v.setPadding(ins.systemWindowInsetLeft, ins.systemWindowInsetTop, ins.systemWindowInsetRight, ins.systemWindowInsetBottom)
            }
            ins
        }
        setContentView(racine)
    }

    override fun onStart() {
        super.onStart()
        demarrer()
    }

    override fun onStop() {
        arreter()
        super.onStop()
    }

    private fun afficher(texte: String) {
        val m = message ?: return
        if (texte.isEmpty()) { m.text = ""; m.visibility = android.view.View.GONE }
        else { m.text = texte; m.visibility = android.view.View.VISIBLE }
    }

    private fun demarrer() {
        if (lecteur != null) return
        val u = url
        val valide = u.startsWith("rtsp://", true) || u.startsWith("rtsps://", true) || u.startsWith("http://", true) || u.startsWith("https://", true)
        if (!valide) {
            afficher("Adresse de caméra non valide.\nElle doit commencer par rtsp://, http:// ou https://.")
            return
        }
        try {
            val p = ExoPlayer.Builder(this).build()
            p.addListener(object : Player.Listener {
                override fun onPlayerError(error: PlaybackException) {
                    Log.i("SUPERPAPA", "camera: erreur de lecture " + error.errorCodeName + " " + (error.message ?: ""))
                    afficher("Impossible de lire cette caméra.\nVérifie l'adresse, l'identifiant, le mot de passe, et que le téléphone est sur le même Wi-Fi que la caméra.")
                }
                override fun onPlaybackStateChanged(playbackState: Int) {
                    when (playbackState) {
                        Player.STATE_BUFFERING -> afficher("Chargement…")
                        Player.STATE_READY -> afficher("")
                        else -> { }
                    }
                }
            })
            vueLecteur?.setPlayer(p)
            val b = MediaItem.Builder().setUri(u)
            if (u.contains(".m3u8", true)) b.setMimeType(MimeTypes.APPLICATION_M3U8)
            p.setMediaItem(b.build())
            p.setPlayWhenReady(true)
            p.prepare()
            lecteur = p
            afficher("Connexion à la caméra…")
        } catch (e: Throwable) {
            Log.i("SUPERPAPA", "camera: démarrage impossible " + e.toString())
            afficher("Impossible de lire cette caméra sur ce téléphone.")
        }
    }

    private fun arreter() {
        try { vueLecteur?.setPlayer(null) } catch (e: Throwable) { }
        try { lecteur?.release() } catch (e: Throwable) { }
        lecteur = null
    }

    override fun onDestroy() {
        arreter()
        super.onDestroy()
    }
}
