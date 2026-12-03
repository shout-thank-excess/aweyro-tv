buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath("com.android.tools.build:gradle:9.5.2")
        classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.10")
    }
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }

    configurations.configureEach {
        resolutionStrategy.force(
            "com.fasterxml.jackson.core:jackson-databind:2.14.3",
            "com.fasterxml.jackson.core:jackson-core:2.14.3",
            "com.fasterxml.jackson.core:jackson-annotations:2.14.3",
            "com.fasterxml.jackson.datatype:jackson-datatype-json-org:2.14.3",
        )
    }
}

tasks.register("clean").configure {
    delete("build")
}
