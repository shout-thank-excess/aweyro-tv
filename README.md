<div align="center">

# 📺 Aweyro TV

**A remote-first TV channel surfer for Android TV and Linux**

Turn 🎬 YouTube search results into numbered, customizable channels with a simple TV guide.

[🌐 Website](https://jimmy10017.github.io/aweyro-tv-website/) · [⬇️ Downloads](https://github.com/shout-thank-excess/aweyro-tv/releases) · [💻 Source code](https://github.com/shout-thank-excess/aweyro-tv) · [📜 Dependency notices](THIRD_PARTY_NOTICES.md)

![License](https://img.shields.io/badge/license-GPL--3.0--or--later-blue) ![Android](https://img.shields.io/badge/Android%20TV-7.0%2B-green) ![Linux](https://img.shields.io/badge/Linux-AppImage-orange)

![Aweyro TV fullscreen player and remote-opened channel menu mockup](assets/veyro-tv-ui-mockup.svg)

*Representative UI mockup, not a device screenshot.*

</div>

---

## 🤔 What is Aweyro TV?

Remember flipping through channels on a set-top box? Aweyro TV brings that feeling to YouTube.

- 🔍 It **searches YouTube** for videos on topics like movies, comedy and music.
- 📡 It **groups them into numbered "channels"** that you flip through with your remote.
- 🗓️ It **shows a TV guide** with what's playing now and what's next.

> ℹ️ **Good to know:** These are YouTube search collections, not licensed broadcast channels. Aweyro TV never downloads videos. It plays them through YouTube's embedded player.

---

## ✨ Features

- 🕹️ **Remote-first design.** It starts fullscreen on Android TV, with channel switching, guide browsing and settings all on the remote.
- 🚀 **Easy first-run setup.** Pick your interface language, discovery language and theme. Everything is saved and can be changed later.
- 🤖 **Automatic discovery.** Built-in or custom channels fill themselves with videos.
- 📖 **TV guide overlay.** See the current and upcoming videos with estimated local start times.
- 🎨 **Five theme presets.** The interface is available in English, Spanish, Hindi and Arabic.
- 🔒 **Private and local.** There are no accounts and no cloud sync. Channels and history stay on your device.

---

## 💻 Supported Platforms

| Platform | Package | Requirements | Notes |
| --- | --- | --- | --- |
| 📺 Android TV / TV boxes | Universal or ABI-specific APK | Android 7.0 (API 24), ARMv7, ARM64, x86 or x86_64 | Use the universal APK for any supported device, or choose a smaller ABI-specific APK. **MENU** opens options; **Up/Down** changes channel during playback. |
| 🐧 Linux desktop | x86_64 AppImage | GTK 3 and WebKitGTK 4.1 | Built on CachyOS. Other distros may need these runtime packages. |

> ⚠️ **Testing status:** Android 7 behavior has been checked in an Android TV emulator. Physical TV and Linux desktop UI testing have not been performed.

---

## 🚀 Quick Start

### 📺 Android TV
1. Download the APK from the [Releases page](https://github.com/shout-thank-excess/aweyro-tv/releases).
2. Choose the APK matching your device architecture (ARM64 for most newer TVs, ARMv7 for older 32-bit ARM devices, or x86/x86_64 for Intel devices).
3. Install it on your TV or TV box.
4. Follow the first-run setup, then start watching.

### 🐧 Linux (AppImage)
Download the AppImage from [Releases](https://github.com/shout-thank-excess/aweyro-tv/releases). If it won't start, install the GTK 3 and WebKitGTK 4.1 runtime packages.

### 🌐 Linux / Browser (run from source)
1. Extract this folder.
2. Install the search dependency:

   ```bash
   python -m pip install -r requirements.txt
   ```

3. Start the website and local discovery service:

   ```bash
   python server.py
   ```

4. Open **http://localhost:8000** and keep the terminal open while you use the app.

---

## 📸 Screenshots

These are captures of the running app in the Android TV emulator, not photos of a physical TV.

| First-run setup | Channel menu | Guide and queue |
| --- | --- | --- |
| ![First-run language and theme setup](assets/screenshots/veyro-tv-android-first-run.png) | ![Remote-opened channel menu](assets/screenshots/veyro-tv-android-channel-menu.png) | ![Guide and channel queue](assets/screenshots/veyro-tv-android-guide.png) |

---

## 🎮 Using the App

### 📺 Android remote controls

| Action | Button |
| --- | --- |
| Open channel list, guide and settings | **MENU** (or the on-screen menu button) |
| Next / previous channel while watching | **Up / Down** |
| Move selection while the menu is open | **Up / Down** |
| Enter a channel number | Press number keys; the channel number updates inline in the playback controls, then playback switches 2 seconds after the last digit |

The app opens in an immersive full-screen layout. Titles and controls hide after 5.5 seconds of playback and return when you press a key or touch the screen.

### 📡 Channels

- The lineup starts with **50 built-in collections**, in this order: Movies, Classic Movies, Independent Films, Action & Adventure Movies, Science Fiction & Fantasy Movies, Romance & Drama Movies, Mystery & Thriller Movies, Family & Animated Movies, Documentaries, Technology, Music, Education, News, Sports, Gaming, Travel, Food & Cooking, Science & Nature, Comedy, Comedy Shows, History & Culture, Health & Fitness, Animals, Art & Design, Business & Finance, DIY & Crafts, Kids & Family, Podcasts & Interviews, Horror Movies, Western Movies, Short Films, Anime, Cartoons, Live Concerts, Classical Music, Jazz & Blues, Dance, Stand-Up Comedy, Cooking Shows, Home & Garden, Cars & Motorsports, Space & Astronomy, Language Learning, Philosophy & Ideas, Architecture, Fashion & Style, Personal Development, Board Games & Tabletop, Outdoor Adventures, and World Cinema.
- You can **add up to 50 of your own channels** with custom topics from Settings or the TV remote menu.
- Each channel card has a **Guide** button next to **Watch**.

### 🗓️ The Guide

The guide opens as an overlay. It shows the current and upcoming videos with estimated start times based on known durations. Select any item to play it from the beginning.

### ⏯️ How playback works

- The first time you watch a channel, it starts a random unplayed video at its **1/3 or 2/3 point**, never at 0:00, when the duration is known. If the duration is unknown, it starts at the beginning.
- Later videos start at 0:00 and play through the queue once before discovery refills it.
- Only **one shared YouTube player** runs. Other channels don't play or download in the background.
- Each channel saves its video position and off-air time. When you return, it **catches up** by the elapsed time. This is approximate when a video's duration is unknown.
- Pause, seek and skip controls are disabled. Touches/clicks on the video and remote media-transport keys do not pause or skip; use the remote for channel switching and menus.
- Channel switching reuses one YouTube player and updates channel selection without rebuilding the channel lists.
- If YouTube blocks autoplay, press **Play**. Videos that fail to embed are skipped where possible.

### 🌍 Language

- On Android TV, setup asks for your interface language and discovery language. On the website, discovery starts in **Any language**.
- You can pick the discovery language from a broad ISO list, or type a name or code.
- Language **influences search wording but does not guarantee** the spoken language of a video.
- Spoken-language labels mean:
  - ✅ **Confirmed:** explicit audio-language metadata exists.
  - 🤔 **Likely:** inferred from the title, description or script.
  - ❓ **Unknown:** neither of the above.

---

## 🔎 Automatic Discovery

- 🆕 On first launch, each channel is filled to **at least 10 queued videos**, and the first channel with results starts playing. Channels are searched in lineup order, so earlier channels can play while later ones load.
- 🔄 When a queue runs out, the app fetches up to 10 more.
- 🛡️ Discovery is capped at **50 new videos per channel per day**. Failed searches keep earlier results, show the error and retry up to 3 times per session with backoff. You can also press **Discover now** in Settings.
- 🧹 Duplicate video IDs are skipped, and existing videos are kept.
- 📊 A progress bar under the player shows discovery status and disappears when the run finishes.
- 🗄️ **Website:** results are stored in `data/mytv.sqlite3`. It uses the local Python server and `yt-dlp`.
- 📱 **Android and packaged app:** search runs through Tauri's native network client with no Python process. Results, channel state and history stay in the app's local storage.

---

## ⚠️ Limitations

- YouTube search here relies on **interfaces that aren't official, stable APIs**. YouTube can change or block them, or restrict embedding for individual videos.
- Search results don't guarantee that every video will play.
- The Movies category may return trailers, clips or films of varying availability. Full-length films and 24 hours of playback aren't guaranteed.
- If YouTube is unavailable or changes its search interface, retry later.

---

## 🔐 Local Data and Privacy

Each device keeps its own discovery database and browser history. There is no account and no cloud sync. The existing browser storage key (`my-tv-2.0-state`) is retained, so previously added channels and videos are preserved.

---

## 🛠️ For Developers

<details>
<summary><b>🤖 Android compatibility details</b></summary>

- Supports Android 7.0 (API 24) and newer on 32-bit ARMv7, 64-bit ARM and x86_64. Android 6 (API 23) is not supported by this Tauri 2 build.
- The frontend is bundled for **Chromium 53**, the WebView commonly shipped with Android 7, with shims for older JavaScript and DOM APIs.
- An ES5-compatible Tauri IPC bridge is used because WebView 53 can't parse Tauri's newer injected IPC script.
- Jackson is pinned to **2.14.3**. Version 2.15.3 references `java.lang.BootstrapMethodError`, which Android 7 lacks, and it crashed the app at startup.
- The coral, plum and green icon is authored in `assets/my-tv-icon.svg`. Android 7-compatible launcher icons are in the `mipmap-*` resources.

</details>

<details>
<summary><b>📦 Build an Android APK</b></summary>

**Prerequisites:**
- Node.js
- JDK 17 or newer
- Rust with the `aarch64-linux-android`, `armv7-linux-androideabi`, `i686-linux-android` and `x86_64-linux-android` targets
- Android SDK platform 36 with its NDK

**Build** from the project root:

```bash
npm ci
npm run tauri -- android build --target aarch64 armv7 i686 x86_64 --apk --ci --split-per-abi
```

The signed ABI-specific APKs are written to `src-tauri/gen/android/app/build/outputs/apk/`. Each contains only the native library for its target architecture. Omit `--split-per-abi` to build one universal APK for all four supported architectures.
Android release builds require a configured keystore and fail instead of silently producing an unsigned APK.

To configure Android release signing locally, create `src-tauri/gen/android/keystore.properties` (ignored by Git) with `storeFile`, `storePassword`, `keyAlias`, and `keyPassword`. The Gradle release build uses this signing configuration automatically. Do not commit the properties file or keystore.

The release APK is signed with the configured keystore. Source-build services that must sign with their own key (such as F-Droid) can explicitly opt into an unsigned build by setting `FDROID_BUILD=1`.

</details>

<details>
<summary><b>🧪 yt-dlp client probe</b></summary>

`discovery_client_probe.py` compares YouTube client variants against the existing search workload.

```bash
source .venv/bin/activate
python discovery_client_probe.py
```

The probe is read-only. Its results don't prove that videos will be playable or in the selected spoken language.

</details>

---

## 📄 License

Aweyro TV project code is licensed under [GNU GPL-3.0-or-later](LICENSE). Third-party dependencies remain under their own terms. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and the `licenses/` folder.
