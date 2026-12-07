
<div align="center">

# 📺 Aweyro TV

### A remote-first TV channel surfer for Android TV and Linux

Turn YouTube search results into numbered, customizable channels — then browse them with the familiar feel of a traditional TV.

[![Visit Website](https://img.shields.io/badge/🌐_VISIT_WEBSITE-Open_Aweyro_TV-6C5CE7?style=for-the-badge&labelColor=171923)](https://jimmy10017.github.io/aweyro-tv-website/)

[![Downloads](https://img.shields.io/badge/⬇_DOWNLOADS-Get_the_App-16A085?style=for-the-badge&labelColor=171923)](https://github.com/shout-thank-excess/aweyro-tv/releases)
[![Source Code](https://img.shields.io/badge/⌘_SOURCE_CODE-View_on_GitHub-34495E?style=for-the-badge&labelColor=171923)](https://github.com/shout-thank-excess/aweyro-tv)

[Dependency notices](THIRD_PARTY_NOTICES.md)

![License](https://img.shields.io/badge/license-GPL--3.0--or--later-blue)
![Android](https://img.shields.io/badge/Android%20TV-7.0%2B-green)
![Linux](https://img.shields.io/badge/Linux-AppImage-orange)

![Aweyro TV fullscreen player and remote-opened channel menu mockup](assets/veyro-tv-ui-mockup.svg)

*Representative UI mockup, not a device screenshot.*

</div>

---

## 📺 What is Aweyro TV?

Remember flipping through channels on a set-top box? **Aweyro TV brings that familiar experience to YouTube.**

Instead of choosing individual videos every time, Aweyro TV organizes YouTube search results into numbered channels. Pick a channel, start watching, and use your remote to move between channels. A built-in TV guide lets you see what is playing and what is coming up next.

- 🔍 **Discover videos:** Search YouTube for topics such as movies, comedy, music, technology and more.
- 📡 **Browse channels:** Organize discovered videos into numbered, customizable channel collections.
- 🗓️ **Use the TV guide:** See the current video and upcoming queue, with estimated start times.

> ℹ️ **Important:** Aweyro TV channels are YouTube search collections, not licensed broadcast channels. The app does not download videos. Playback uses YouTube's embedded player.

---

## ✨ Features

- 🕹️ **Remote-first interface** — Opens fullscreen on Android TV. Switch channels, browse the guide and change settings using a TV remote.
- 🚀 **First-run setup** — Choose your interface language, discovery language and theme. These preferences are saved locally and can be changed later.
- 🤖 **Automatic discovery** — Built-in and custom channels can find and add videos automatically.
- 📖 **TV guide overlay** — Browse the currently playing video and upcoming queue, including estimated local start times.
- 🎨 **Five theme presets** — The interface currently supports English, Spanish, Hindi and Arabic.
- 🔒 **Local and private by design** — No account or cloud sync is required. Channel data and viewing history stay on the device.

---

## 💻 Supported Platforms

| Platform | Package | Requirements | Notes |
| --- | --- | --- | --- |
| 📺 Android TV / TV boxes | Universal or ABI-specific APK | Android 7.0 (API 24)+; ARMv7, ARM64, x86 or x86_64 | Use the universal APK for a supported device, or choose a smaller APK for its architecture. **MENU** opens options; **Up/Down** changes channels during playback. |
| 🐧 Linux desktop | x86_64 AppImage | GTK 3 and WebKitGTK 4.1 | Built on CachyOS. Other distributions may need the corresponding runtime packages. |

> ⚠️ **Testing status:** Android 7 behavior has been checked in an Android TV emulator. Physical Android TV hardware and the Linux desktop UI have not yet been tested.

---

## 🚀 Get Started

### 📺 Android TV

1. Open the [Aweyro TV Releases page](https://github.com/shout-thank-excess/aweyro-tv/releases).
2. Download the APK that matches your device:
   - **ARM64** — most newer Android TVs and TV boxes.
   - **ARMv7** — older 32-bit ARM devices.
   - **x86 / x86_64** — supported Intel-based devices.
   - **Universal APK** — one package for all supported architectures.
3. Install the APK on your TV or TV box.
4. Complete the first-run setup and start watching.

### 🐧 Linux (AppImage)

1. Download the Linux AppImage from [Releases](https://github.com/shout-thank-excess/aweyro-tv/releases).
2. Make the file executable if your desktop does not do this automatically.
3. Launch it. If it does not start, check that the GTK 3 and WebKitGTK 4.1 runtime packages are installed.

### 🌐 Linux / Browser (run from source)

1. Extract the project folder.
2. Install the Python dependencies:

   ```bash
   python -m pip install -r requirements.txt
   ```

3. Start the website and local discovery service:

   ```bash
   python server.py
   ```

4. Open **http://localhost:8000** in your browser.
5. Keep the terminal window open while using the app; the local server provides the discovery service.

---

## 📸 Screenshots

These images are captures from the running app in the Android TV emulator, not photographs of a physical television.

| First-run setup | Channel menu | Guide and queue |
| --- | --- | --- |
| ![First-run language and theme setup](assets/screenshots/veyro-tv-android-first-run.png) | ![Remote-opened channel menu](assets/screenshots/veyro-tv-android-channel-menu.png) | ![Guide and channel queue](assets/screenshots/veyro-tv-android-guide.png) |

---

## 🎮 Using Aweyro TV

### 📺 Android remote controls

| Action | Button |
| --- | --- |
| Open the channel list, guide and settings | **MENU** (or the on-screen menu button) |
| Switch to the next / previous channel while watching | **Up / Down** |
| Move the selection while a menu is open | **Up / Down** |
| Enter a channel number | Press the number keys. The number appears inline in the playback controls; playback switches 2 seconds after the last digit. |

The app opens in an immersive fullscreen layout. Video titles and controls hide after **5.5 seconds** of playback and reappear when you press a key or touch the screen.

### 📡 Channels

- The initial lineup contains **50 built-in collections**, in this order:
  1. Movies
  2. Classic Movies
  3. Independent Films
  4. Action & Adventure Movies
  5. Science Fiction & Fantasy Movies
  6. Romance & Drama Movies
  7. Mystery & Thriller Movies
  8. Family & Animated Movies
  9. Documentaries
  10. Technology
  11. Music
  12. Education
  13. News
  14. Sports
  15. Gaming
  16. Travel
  17. Food & Cooking
  18. Science & Nature
  19. Comedy
  20. Comedy Shows
  21. History & Culture
  22. Health & Fitness
  23. Animals
  24. Art & Design
  25. Business & Finance
  26. DIY & Crafts
  27. Kids & Family
  28. Podcasts & Interviews
  29. Horror Movies
  30. Western Movies
  31. Short Films
  32. Anime
  33. Cartoons
  34. Live Concerts
  35. Classical Music
  36. Jazz & Blues
  37. Dance
  38. Stand-Up Comedy
  39. Cooking Shows
  40. Home & Garden
  41. Cars & Motorsports
  42. Space & Astronomy
  43. Language Learning
  44. Philosophy & Ideas
  45. Architecture
  46. Fashion & Style
  47. Personal Development
  48. Board Games & Tabletop
  49. Outdoor Adventures
  50. World Cinema
- Add up to **50 custom channels** with your own topics from Settings or the TV remote menu.
- Each channel card includes a **Guide** button beside **Watch**.

### 🗓️ The TV guide

The guide opens as an overlay. It shows the current video and upcoming videos in the channel queue, with estimated start times based on known durations. Select any item to play it from the beginning.

### ⏯️ Playback behavior

- The first time you watch a channel, it starts a random unplayed video at its **1/3 or 2/3 point** when the duration is known — never at 0:00. If the duration is unknown, playback starts at the beginning.
- Later videos start at 0:00 and play through the queue once before discovery refills it.
- Only **one shared YouTube player** runs. Other channels do not play or download videos in the background.
- Each channel saves its video position and off-air time. When you return, it **catches up** based on the elapsed time. This is approximate when a video's duration is unknown.
- Pause, seek and skip controls are disabled. Touches/clicks on the video and remote media-transport keys do not pause or skip. Use the remote for channel switching and menus.
- Switching channels reuses the same YouTube player and updates the selected channel without rebuilding the channel lists.
- If YouTube blocks autoplay, press **Play**. Videos that cannot be embedded are skipped where possible.

### 🌍 Language

- On Android TV, first-run setup asks for an interface language and a discovery language. On the website, discovery starts in **Any language**.
- Choose a discovery language from a broad ISO language list, or type a language name or code.
- The selected language influences search wording, but **does not guarantee the spoken language** of a video.
- Spoken-language labels mean:
  - ✅ **Confirmed** — explicit audio-language metadata is available.
  - 🤔 **Likely** — inferred from the title, description or script.
  - ❓ **Unknown** — neither of the above is available.

---

## 🔎 Automatic Video Discovery

Aweyro TV searches for videos and fills channel queues automatically.

- 🆕 **First launch:** Each channel is filled to at least **10 queued videos**. The first channel with results starts playing. Channels are searched in lineup order, so earlier channels can start playing while later channels are still loading.
- 🔄 **Queue refill:** When a channel's queue runs out, the app fetches up to **10 more videos**.
- 🛡️ **Daily limit:** Discovery is capped at **50 new videos per channel per day**. If a search fails, earlier results are kept, the error is shown, and the app retries up to 3 times per session with backoff. You can also select **Discover now** in Settings.
- 🧹 **Duplicate handling:** Duplicate video IDs are skipped, and existing videos are kept.
- 📊 **Progress indicator:** A progress bar below the player shows discovery status and disappears when the run finishes.
- 🗄️ **Website storage:** Results are stored in `data/mytv.sqlite3`. The website uses the local Python server and `yt-dlp`.
- 📱 **Android and packaged app storage:** Search runs through Tauri's native network client without a Python process. Results, channel state and history remain in the app's local storage.

---

## ⚠️ Limitations

- YouTube search relies on interfaces that are **not official, stable APIs**. YouTube may change or block these interfaces, or restrict embedding for individual videos.
- A search result is not guaranteed to play.
- The Movies category may return trailers, clips or films with varying availability. Full-length films and 24-hour playback are not guaranteed.
- If YouTube is unavailable or changes its search interface, try again later.

---

## 🔐 Local Data and Privacy

Each device keeps its own discovery database and browsing history. Aweyro TV does not require an account and does not use cloud sync.

The existing browser storage key, `my-tv-2.0-state`, is retained so previously added channels and videos are preserved.

---

## 🛠️ For Developers

<details>
<summary><strong>🤖 Android compatibility details</strong></summary>

- Supports Android 7.0 (API 24) and newer on 32-bit ARMv7, 64-bit ARM and x86_64. Android 6 (API 23) is not supported by this Tauri 2 build.
- The frontend is bundled for **Chromium 53**, the WebView commonly shipped with Android 7, with shims for older JavaScript and DOM APIs.
- An ES5-compatible Tauri IPC bridge is used because WebView 53 cannot parse Tauri's newer injected IPC script.
- Jackson is pinned to **2.14.3**. Version 2.15.3 references `java.lang.BootstrapMethodError`, which Android 7 lacks, and caused the app to crash at startup.
- The coral, plum and green icon is authored in `assets/my-tv-icon.svg`. Android 7-compatible launcher icons are in the `mipmap-*` resources.

</details>

<details>
<summary><strong>📦 Build an Android APK</strong></summary>

**Prerequisites**

- Node.js
- JDK 17 or newer
- Rust with the `aarch64-linux-android`, `armv7-linux-androideabi`, `i686-linux-android` and `x86_64-linux-android` targets
- Android SDK platform 36 with its NDK

**Build from the project root**

```bash
npm ci
npm run tauri -- android build --target aarch64 armv7 i686 x86_64 --apk --ci --split-per-abi
```

The signed ABI-specific APKs are written to:

```text
src-tauri/gen/android/app/build/outputs/apk/
```

Each APK contains only the native library for its target architecture. Omit `--split-per-abi` to build one universal APK for all four supported architectures.

Android release builds require a configured keystore. The build fails rather than silently producing an unsigned release APK.

**Configure release signing locally**

Create `src-tauri/gen/android/keystore.properties` (this file is ignored by Git) with these properties:

```properties
storeFile=...
storePassword=...
keyAlias=...
keyPassword=...
```

The Gradle release build uses this signing configuration automatically. Do not commit the properties file or keystore.

The release APK is signed with the configured keystore. Source-build services that must sign with their own key, such as F-Droid, can explicitly opt into an unsigned build by setting:

```bash
FDROID_BUILD=1
```

</details>

<details>
<summary><strong>🧪 yt-dlp client probe</strong></summary>

`discovery_client_probe.py` compares YouTube client variants against the existing search workload.

Run it with:

```bash
source .venv/bin/activate
python discovery_client_probe.py
```

The probe is read-only. Its results do not prove that videos will be playable or that they use the selected spoken language.

</details>

---

## 📄 License

Aweyro TV project code is licensed under [GNU GPL-3.0-or-later](LICENSE).

Third-party dependencies remain under their own license terms. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the `licenses/` folder.

---

<div align="center">

**📺 Aweyro TV — Your videos. Your channels. Your TV experience.**

[![Visit Website](https://img.shields.io/badge/🌐_VISIT_WEBSITE-Open_Aweyro_TV-6C5CE7?style=for-the-badge&labelColor=171923)](https://jimmy10017.github.io/aweyro-tv-website/)

</div>
