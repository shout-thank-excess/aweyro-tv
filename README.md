# Veyro TV

**A remote-first TV channel surfer for Android TV and Linux.**

Veyro TV turns YouTube search results into numbered, customizable channel queues with a simple TV guide. Its Android TV experience follows the familiar set-top-box model: fullscreen playback, a channel list, and menus made for a remote.

![Veyro TV fullscreen player and remote-opened channel menu mockup](assets/veyro-tv-ui-mockup.svg)

*Representative UI mockup, not a device screenshot.*

[**Downloads and releases**](https://github.com/shout-thank-excess/Veyro-tv/releases) · [Source code](https://github.com/shout-thank-excess/Veyro-tv) · [Dependency notices](THIRD_PARTY_NOTICES.md)

Veyro TV project code is licensed under [GNU GPL-3.0-or-later](LICENSE). Third-party dependencies and their license notices remain under their respective terms; see `THIRD_PARTY_NOTICES.md` and `licenses/`.

## Platforms

| Platform | Package | Minimum | Notes |
| --- | --- | --- | --- |
| Android TV / TV boxes | Universal ARM APK | Android 7.0 (API 24), ARMv7 or ARM64 | Remote MENU opens the options; Up/Down changes channel during playback. |
| Linux desktop | x86_64 AppImage | GTK 3 and WebKitGTK 4.1 runtime libraries | Built on CachyOS; other distributions may need to install these runtime packages. |

Android 7 behavior has been checked in an Android TV emulator. Physical TV and Linux desktop UI testing have not been performed.

## What it does

- Starts fullscreen on Android TV and supports remote-first channel switching, guide browsing, and settings.
- Offers first-run setup for interface language, discovery language, and theme; settings persist and remain changeable later.
- Automatically discovers videos for built-in or custom channel collections and plays through a queue with a TV guide.
- Keeps channel and playback state local to each device. Veyro TV does not download videos or provide licensed broadcast channels.

## Screenshots

These are captures of the running Veyro TV app, not photographs of a physical TV. Platform labels identify the Android TV emulator.

![Veyro TV Android TV first-run language and theme setup](assets/screenshots/veyro-tv-android-first-run.png)

![Veyro TV Android TV remote-opened channel menu](assets/screenshots/veyro-tv-android-channel-menu.png)

![Veyro TV Android TV guide and channel queue](assets/screenshots/veyro-tv-android-guide.png)

## Run on Linux

1. Extract this folder.
2. Install the search dependency:

   ```bash
   python -m pip install -r requirements.txt
   ```

3. Start the website and local discovery service:

   ```bash
   python server.py
   ```

4. Open **http://localhost:8000** in a browser and keep the terminal open while using the app.

Prebuilt Linux x86_64 AppImage downloads are published with the [Veyro TV releases](https://github.com/shout-thank-excess/Veyro-tv/releases). The AppImage was built on CachyOS Linux; other distributions may need GTK 3 and WebKitGTK 4.1 runtime packages.

## Channels, language, and guide

- The lineup starts with 28 built-in discovery collections, including focused movie categories (classic, independent, action/adventure, science fiction/fantasy, romance/drama, mystery/thriller, and family/animation), comedy, comedy shows, and music. These are YouTube search collections, not licensed linear TV channels. Users can add persistent channels with custom discovery topics from Settings or the TV remote menu.
- On the first Android TV launch, a remote-friendly setup asks for interface language, discovery language, and theme before automatic discovery starts. Choices are saved and can be changed later in Settings. On the website, automatic discovery starts in **Any language**. The preferred discovery language can be selected from a broad ISO language list or entered by name/code. Discover now saves the current selection before searching. Language influences search wording but does not guarantee or verify the spoken language of a video.
- Each channel card has a Guide button beside Watch. The guide opens as an overlay, shows the current and upcoming queue items with estimated local start times based on known durations, and recalculates after playback or selection changes. Select an item to play it from the beginning.
- A channel's first Watch starts a randomly selected unplayed video at either its 1/3 or 2/3 point when duration is known, never at 0:00. Subsequent videos start at 0:00 and continue through each queued video once before discovery refills the queue. If duration is unknown, the first video starts at the beginning.
- Switching channels stops the single shared YouTube player; other channels do not play or download in the background. Each channel saves only its current video position and off-air time, then catches up by that elapsed time when selected again, advancing through known video durations and queue items. No per-channel player or video files are created. Catch-up is approximate when a video's duration is unknown.
- During discovery, a progress bar appears under the player and disappears when the current discovery run completes.
- Settings contains discovery status and the manual Discover action, a persisted interface language (English, Spanish, Hindi, or Arabic), a separate preferred discovery language, five saved theme presets, channel creation, and optional manual search/video-add tools. Language and theme settings are saved together and restored on relaunch. Lightweight menu and channel-selection transitions honor reduced-motion preferences.
- If YouTube blocks autoplay, press **Play** to resume. Videos that fail in the embedded player are skipped where possible.
- Spoken-language labels are **confirmed** only when explicit audio-language metadata exists, **likely** when inferred from title/description or script, and otherwise **unknown**.

## Android compatibility

The Android release supports Android 7.0 (API 24) and newer, and is packaged for both 32-bit ARMv7 and 64-bit ARM devices, including common TV boxes. Android 6 (API 23) is not supported by this Tauri 2 build.

On Android, the app opens in an immersive, full-screen player layout. Playback titles and controls hide after 5.5 seconds of active playback and return when a remote key or pointer input is received. Use the remote's **MENU** key (or the on-screen menu button) to open the channel list, guide, and settings. While watching, **Up/Down** switches to the next/previous channel; while the channel menu is open, those arrows move the selection. Enter a channel number with the remote's number keys to see a side indicator; after 4.5 seconds without another digit, Veyro TV switches to that channel if it exists. An unknown channel number clears the indicator without changing channels.

The Android frontend is bundled for Chromium 53, the WebView version commonly shipped with Android 7, with compatibility shims for older JavaScript and DOM APIs. Android also uses an ES5-compatible Tauri IPC bridge because WebView 53 cannot parse Tauri's newer injected IPC script.

The Android build pins Jackson to 2.14.3 because 2.15.3 references `java.lang.BootstrapMethodError`, which is unavailable on Android 7 and caused startup to crash. The coral, plum, and green Veyro TV icon is authored in `assets/my-tv-icon.svg`; Android 7-compatible density-specific launcher icons are in the Android app's `mipmap-*` resources.

### Build an Android APK

Install Node.js, JDK 17 or newer, Rust with the `aarch64-linux-android` and `armv7-linux-androideabi` targets, and Android SDK platform 36 with its NDK. From the project root, run:

```bash
npm ci
npm run tauri -- android build --target aarch64 armv7 --apk --ci
```

The universal APK is written under `src-tauri/gen/android/app/build/outputs/apk/universal/release/`. Tauri's build command produces an unsigned APK unless Android release signing is configured; sign it with your own keystore before distribution.

## Automatic discovery

- On first launch, the app automatically fills each channel to at least ten queued videos and starts the first available channel when results arrive. Existing saved videos count toward the queue. Channels are searched in lineup order, and completed results are added immediately so earlier channels can play while later channels are still loading. Default channels use several category-specific search phrases, trying alternate phrases when a queue remains short. When a channel's unplayed queue runs out, it searches for another batch of up to ten and continues playback when results arrive.
- Discovery is bounded to up to 50 new videos per channel per day. Search attempts are bounded; failed channel searches preserve successful results, show the error, and retry automatically with backoff up to three times during that app session. You can also use Discover now in Settings.
- On the website, results are stored in `data/mytv.sqlite3`; on Android, discovery results, channel state, and play history stay in the app's local storage.
- Existing channel videos are retained and merged with discovered results; duplicate video IDs are skipped.
- The packaged Tauri app performs YouTube search through its native network client and does not need a separate Python process. The website/PWA uses the local Python server and `yt-dlp`.
- Discovery errors are shown in the app. Retry later if YouTube is unavailable or changes its search interface.

## Search and playback limitations

The website's open-source `yt-dlp` client and the Android app's native YouTube search rely on interfaces that are not official stable search APIs. YouTube can change those interfaces, block requests, or restrict embedding for individual videos. Search results are not a guarantee that every video will play. Veyro TV does not download videos; playback uses YouTube's embedded player.

The Movies category searches for movie-related uploads; results may include trailers, clips, or films of varying availability. The app cannot guarantee full-length films or 24 hours of playback from the discovered queue.

## Local data and devices

Each device keeps its own discovery database and browser history. There is no account or cloud sync. The existing browser storage key (`my-tv-2.0-state`) is retained so previously added channels and videos are preserved.

## yt-dlp client probe

The separate `discovery_client_probe.py` script compares YouTube client variants against the existing search workload. Run it from the working copy:

```bash
source .venv/bin/activate
python discovery_client_probe.py
```

The probe is read-only. Its results are not proof that videos will be playable or in the selected spoken language.
