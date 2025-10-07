import org.jetbrains.kotlin.gradle.tasks.KotlinCompile

plugins {
    kotlin("jvm") version "1.9.10"
    application
    id("com.github.johnrengelman.shadow") version "8.1.1"
    kotlin("plugin.serialization") version "2.0.0"
}

group = "io.initialcapacity"
version = "1.0-SNAPSHOT"

application {
    mainClass.set("io.initialcapacity.web.AppKt")
}

repositories {
    mavenCentral()
    maven { url = uri("https://maven.pkg.jetbrains.space/public/p/ktor/eap") } // optional EAP releases
}

kotlin {
    jvmToolchain(17)
}

dependencies {
    // --- Ktor Server ---
    implementation("io.ktor:ktor-server-core:2.3.5")
    implementation("io.ktor:ktor-server-netty:2.3.5")
    implementation("io.ktor:ktor-server-content-negotiation:2.3.5")
    implementation("io.ktor:ktor-serialization-kotlinx-json:2.3.5")
    implementation("io.ktor:ktor-server-cors:2.3.5")

    // --- Ktor Client ---
    implementation("io.ktor:ktor-client-core:2.3.5")
    implementation("io.ktor:ktor-client-cio:2.3.5")
    implementation("io.ktor:ktor-client-content-negotiation:2.3.5")
    implementation("io.ktor:ktor-serialization-kotlinx-json:2.3.5")

    // --- Kotlin ---
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.7.3")

    // --- Logging ---
    implementation("ch.qos.logback:logback-classic:1.4.11")

    testImplementation(kotlin("test"))
    testImplementation("io.ktor:ktor-server-tests:2.3.5")

    //implementation("io.ktor:ktor-server-core:$ktorVersion")
    //implementation("io.ktor:ktor-server-netty:$ktorVersion")
    //implementation("io.ktor:ktor-server-content-negotiation:$ktorVersion")
    //      implementation("io.ktor:ktor-serialization-kotlinx-json:$ktorVersion")
    //implementation("io.ktor:ktor-server-cors:$ktorVersion")
    //implementation("io.ktor:ktor-server-partial-content::2.3.5")

}

// Ensure Kotlin and Java targets are aligned
tasks.withType<KotlinCompile> {
    kotlinOptions.jvmTarget = "17"
}

tasks.withType<JavaCompile> {
    targetCompatibility = "17"
    sourceCompatibility = "17"
}

// Shadow/fat JAR configuration
tasks.withType<com.github.jengelman.gradle.plugins.shadow.tasks.ShadowJar> {
    archiveClassifier.set("all")
    mergeServiceFiles()
    manifest {
        attributes["Main-Class"] = "io.initialcapacity.web.AppKt"
    }
}
