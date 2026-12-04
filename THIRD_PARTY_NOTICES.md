# Third-party notices

Aweyro TV uses third-party software. This file records direct runtime and build dependencies; it does not grant rights to the Aweyro TV project itself.

## JavaScript

- `@tauri-apps/api` 2.13.0 and `@tauri-apps/cli` 2.13.0 are distributed under MIT and Apache License 2.0. Their license texts are preserved in `licenses/tauri-api/` and `licenses/tauri-cli/`.
- `esbuild` 0.28.2 is distributed under MIT. Its license text is preserved in `licenses/esbuild/`.

## Rust

Rust dependencies are declared and version-locked in `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`. Their individual licenses and notices remain with their upstream projects and package sources.

## Python

- `yt-dlp` is declared in `requirements.txt`. Refer to the license and notices in the [upstream yt-dlp repository](https://github.com/yt-dlp/yt-dlp).

## Android

Android dependencies are declared in `src-tauri/gen/android/app/build.gradle.kts`. The built APK retains license metadata for included libraries where provided by those packages; review upstream notices for AndroidX, Android Gradle, Kotlin, and Material Components dependencies before redistribution.

Aweyro TV's own project code is licensed under GPL-3.0-or-later. This does not change the separate licenses and notices for third-party components documented above.
