plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Numéro de version : donné par la fabrication (numéro de passage), sinon 1.
val numero = (System.getenv("NUMERO_VERSION") ?: "1").toInt()

android {
    namespace = "fr.monarchitecte"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.monarchitecte"
        minSdk = 24
        targetSdk = 35
        versionCode = numero
        versionName = "1.0.$numero"
    }

    // Clé de signature fixe : les mises à jour s'installent par-dessus
    signingConfigs {
        create("architecte") {
            storeFile = rootProject.file("cle/architecte.jks")
            storePassword = "architecte2026"
            keyAlias = "architecte"
            keyPassword = "architecte2026"
        }
    }

    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("architecte") }
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("architecte")
        }
    }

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
    implementation("androidx.core:core:1.13.1")
}
