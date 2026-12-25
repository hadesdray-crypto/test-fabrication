plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Numéro de version : donné par la fabrication (numéro de passage), sinon 1.
val numero = (System.getenv("NUMERO_VERSION") ?: "1").toInt()

android {
    namespace = "fr.superpapa"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.superpapa"
        minSdk = 24
        targetSdk = 35
        versionCode = numero
        versionName = "1.0.$numero"
    }

    signingConfigs {
        create("superpapa") {
            storeFile = rootProject.file("cle/superpapa.jks")
            storePassword = "superpapa2026"
            keyAlias = "superpapa"
            keyPassword = "superpapa2026"
        }
    }

    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("superpapa") }
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("superpapa")
        }
    }

    buildFeatures { buildConfig = true }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
    // Domotique : requêtes http et websocket vers les appareils de la maison
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    // Caméras : lecteur vidéo (rtsp, hls, mp4)
    implementation("androidx.media3:media3-exoplayer:1.4.1")
    implementation("androidx.media3:media3-ui:1.4.1")
    implementation("androidx.media3:media3-exoplayer-rtsp:1.4.1")
    implementation("androidx.media3:media3-exoplayer-hls:1.4.1")
    // Messages : vidéos allégées sur le téléphone avant l'envoi
    implementation("androidx.media3:media3-transformer:1.4.1")
    implementation("androidx.media3:media3-effect:1.4.1")
    // Traduction sur le téléphone, gratuite (modèles de langue téléchargés une fois)
    implementation("com.google.mlkit:translate:17.0.3")
    implementation("com.google.mlkit:language-id:17.0.6")
    // Lecture du texte des photos et des PDF, sur le téléphone, sans Internet
    implementation("com.google.mlkit:text-recognition:16.0.1")
    implementation("com.google.android.gms:play-services-mlkit-text-recognition-chinese:16.0.1")
    implementation("com.google.android.gms:play-services-mlkit-text-recognition-japanese:16.0.1")
    implementation("com.google.android.gms:play-services-mlkit-text-recognition-korean:16.0.1")
    implementation("com.google.android.gms:play-services-mlkit-text-recognition-devanagari:16.0.1")
}
