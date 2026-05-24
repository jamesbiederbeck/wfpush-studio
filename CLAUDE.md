# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

**wfpush-studio**: A Wear OS app + browser editor for building and sideloading Watch Face Format (WFF) watch faces without Android Studio. The watch app runs a local HTTP server; the browser editor builds a fully signed APK in-browser and POSTs it to the watch over Wi-Fi.

## Repository layout

```
wfpush/
├── editor/          # TypeScript browser bundle (esbuild + vitest)
├── watchapp/        # Wear OS app (Kotlin, Compose-for-Wear, Gradle)
├── fixtures/        # Reference WFF APK source + Makefile + golden binary blobs
└── gradle/          # Version catalog (libs.versions.toml) + wrapper
```

## Commands

### Watch app (primary build)

All builds go through `make` from the repo root — do not call `./gradlew` directly.

```bash
make                                        # build (editor bundle + Gradle)
make install DEVICE=<ip>:<port>             # build and install via adb
make run DEVICE=<ip>:<port>                 # install and launch via adb
make clean                                  # remove all build artifacts
```

Default `DEVICE` is read from the `DEVICE` env var or falls back to a hardcoded value in the Makefile. `adb` is at `../platform-tools/adb` (relative to repo root).

The Makefile dependency chain: Kotlin source changes trigger Gradle; editor `src/` changes trigger esbuild first. Gradle config changes (`.kts`, `.toml`, `gradle.properties`) also trigger a rebuild automatically.

### Editor (TypeScript)

```bash
cd editor
npm install          # install deps (first time)
npm run build        # esbuild bundle → watchapp/src/main/assets/editor/
npm test             # run full vitest suite (requires aapt2/apksigner on PATH)
npx vitest run test/e2e.test.ts   # run single test file
```

The editor bundle is committed into `watchapp/src/main/assets/editor/` so Gradle (and F-Droid) don't need Node at build time.

### Fixtures

```bash
cd fixtures
make                 # build helloworld APK with aapt2 and extract golden binaries
make dump-resources  # inspect resource table
make dump-badging    # inspect manifest
make clean           # remove build artifacts (keeps golden files in helloworld/binary/)
make clean-golden    # also remove golden files
```

Golden files live at `fixtures/helloworld/binary/` — the ground-truth reference for APK structure.

### Test script

```bash
bash curl_install_http.sh   # POST fixtures/helloworld APK to a running watch app
```

This sends the helloworld fixture APK to the watch using multipart form-data (`--form`, not `--data-raw`). The PSK in the script must match the one displayed on the watch face.

## Architecture

### Install pipeline (end-to-end)

1. **Editor (browser)** — user edits WFF XML and uploads PNGs/fonts; clicks "Build & Push"
2. **`BuildPanel.ts`** — calls `buildWatchFaceApk()` then `postApk()` (`src/client/push.ts`)
3. **Watch HTTP server** (`POST /install`) — receives multipart `apk` + `slug`; PSK auth via `Authorization: Bearer`
4. **`Validator.kt`** — calls `DwfValidatorFactory.create().validate(apkFile, packageName)`; returns failures list + validation token
5. **`Installer.kt`** — calls `WatchFacePushManager.addWatchFace()` (first time) or `updateWatchFace()` (subsequent); recovers existing `slotId` across restarts via `listWatchFaces()`
6. Watch face is active on the device

### APK building (editor, in-browser)

- `src/apk/manifest.ts` — generates `AndroidManifest.xml` for a WFF resource-only APK (`hasCode="false"`, `com.google.wear.watchface.format.version` property, minSdk=33, targetSdk=35)
- `src/apk/index.ts` — `buildWatchFaceApk()` passes manifest + resources (base64) to **pack-wasm**
- `src/apk/keystore.ts` — RSA-2048 keypair via WebCrypto, stored in IndexedDB, exported as `cert\nprivateKey` PEM for pack-wasm

**pack-wasm** (`vendor/pack-wasm/`) is a vendored WASM build of `google/pack` @ commit `7b60931`. It handles AXML encoding, `resources.arsc`, ZIP alignment, and APK Signing v2/v3. Do not edit the vendor directory.

### WFF APK requirements

The WFF APK that gets pushed to the watch must satisfy:
- Package name matching `<host>.watchfacepush.<id>` (editor hardcodes `xyz.hiddencove.wfpush.watchfacepush.user`)
- `minSdkVersion` ≥ 33
- `android:hasCode="false"`
- Valid WFF XML (the validator rejects `[CLOCK_HOUR_0_11]` template syntax — use `<Template>` with `<Parameter>` only in valid WFF contexts)
- Images referenced by Android resource name: `<Image resource="dial" />` maps to `res/drawable/dial.png`; names must be lowercase with no hyphens

### Watch app server

`HttpServer` (Ktor CIO) binds **only to the wlan0 IP** — refuses to start if not on Wi-Fi. Port is 8080 (set in `AndroidManifest.xml` meta-data, read by `HttpServer.kt`).

Routes:
- `GET /` and `GET /assets/*` → serve editor bundle from APK assets
- `POST /install` → multipart: `apk` (blob) + `slug` (regex `^[a-z][a-z0-9_]*$`); PSK auth

PSK is a 6-digit number stored in `EncryptedSharedPreferences`, generated on first run and displayed on screen. Long-press the PSK on the watch face to rotate it.

### Coroutine threading model

The Ktor route handler runs as a `StandaloneCoroutine` on `Dispatchers.IO`. `WatchFacePushManager` IPC must run to completion on the main thread and must not be cancelled when Ktor's route coroutine is cancelled. `Installer.kt` uses `withContext(NonCancellable + Dispatchers.Main)` to isolate the IPC call.

### Installer slot management

Wear OS 6 allows exactly **1 watch face slot** per app. `Installer.kt` tracks `activeSlotId` in memory. On each call when `activeSlotId == null`, it calls `listWatchFaces()` first to recover any slot from a previous process instance before deciding whether to `addWatchFace` or `updateWatchFace`.

### Editor state

Projects are stored in IndexedDB via Dexie (`wfpush-projects` database). Settings (watch IP, port, PSK) are in `localStorage`. The built-in helloworld sample (`src/samples/`) is a pinned read-only project bundled at build time via esbuild loaders (`.png` → dataurl, `.xml` → text).

### Dependencies

`watchface-push` and `watchface-validator-android` are pulled from Maven (Google + Jitpack for transitive deps). The Jitpack entry in `settings.gradle.kts` is scoped to `com.github.xgouchet` (AXML parser, a transitive dep of the validator). Do not remove it.

### Rebuilding pack-wasm

```bash
rustup target add wasm32-unknown-unknown
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
sudo apt install protobuf-compiler

# From a clone of google/pack:
wasm-pack build --target web ./pack-wasm

cp pack-wasm/pkg/{pack_wasm.js,pack_wasm.d.ts,pack_wasm_bg.wasm,pack_wasm_bg.wasm.d.ts} \
   /path/to/wfpush/editor/vendor/pack-wasm/
git -C /path/to/pack rev-parse HEAD > /path/to/wfpush/editor/vendor/pack-wasm/COMMIT
```

## Android docs

Fetch Android developer docs with the `.md.txt` suffix for clean markdown:
```
https://developer.android.com/training/wearables/wff/setup.md.txt
```
