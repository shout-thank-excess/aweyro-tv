# Third-party notices

Aweyro TV uses third-party software. This file records direct runtime and build dependencies; it does not grant rights to the Aweyro TV project itself.

## JavaScript

- `@tauri-apps/api` 2.13.0 and `@tauri-apps/cli` 2.13.0 are distributed under MIT and Apache License 2.0. Their license texts are preserved in `licenses/tauri-api/` and `licenses/tauri-cli/`.
- `@tauri-apps/plugin-opener` 2.7.3 is distributed under MIT or Apache License 2.0. Its license texts are preserved in `licenses/tauri-plugin-opener/`.
- `esbuild` 0.28.2 is distributed under MIT. Its license text is preserved in `licenses/esbuild/`.

## Rust

Rust dependencies are declared and version-locked in `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`. The direct `tauri-plugin-opener` dependency is available under MIT or Apache License 2.0; its license texts are preserved in `licenses/tauri-plugin-opener/`. Other dependencies retain their upstream licenses and notices.

## Python

- `yt-dlp` is declared in `requirements.txt`. Refer to the license and notices in the [upstream yt-dlp repository](https://github.com/yt-dlp/yt-dlp).

## Android

Android dependencies are declared in `src-tauri/gen/android/app/build.gradle.kts`. The built APK retains license metadata for included libraries where provided by those packages; review upstream notices for AndroidX, Android Gradle, Kotlin, and Material Components dependencies before redistribution.

Aweyro TV's own project code is licensed under GPL-3.0-or-later. This does not change the separate licenses and notices for third-party components documented above.

## Project artwork and screenshots

The repository includes project icons, a UI mockup, and screenshots. The existing project license explicitly covers project code, and no separate asset license or rights statement is present in the repository. Do not infer that the code license grants rights to redistribute those assets; their rights holder must confirm applicable permissions before asset redistribution.
