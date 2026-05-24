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

### Editor (TypeScript)

```bash
cd editor
npm install          # install deps (first time)
npm test             # run vitest e2e suite (requires aapt2/apksigner on PATH)
npm run build        # esbuild bundle → watchapp/src/main/assets/editor/
```

Run a single test file:
```bash
cd editor && npx vitest run test/e2e.test.ts
```

### Fixtures (golden binary reference)

```bash
cd fixtures
make                 # build helloworld APK with aapt2 and extract golden binaries
make dump-resources  # inspect resource table of built APK
make dump-badging    # inspect manifest of built APK
make clean           # remove build artifacts (keeps golden files in helloworld/binary/)
make clean-golden    # also remove golden files
```

Golden files live at `fixtures/helloworld/binary/` and are the ground-truth reference for APK structure. Regenerate them by running `make` from `fixtures/` — they are intentionally excluded from `.gitignore` once committed.

### Watch app (Gradle)

```bash
./gradlew assembleDebug    # build debug APK
./gradlew installDebug     # build and install to connected device/emulator
```

Android SDK is expected at `/usr/lib/android-sdk`. `local.properties` sets `sdk.dir`.

## Architecture

### APK building pipeline (editor)

The editor does **all** APK work in-browser with no native tools:

1. `src/apk/manifest.ts` — generates plain-XML `AndroidManifest.xml` for a WFF resource-only APK (`android:hasCode="false"`, `com.google.wear.watchface.format.version` property)
2. `src/apk/index.ts` — `buildWatchFaceApk()` passes the manifest + resources (base64-encoded) to `vendor/pack-wasm/pack_wasm.js`, which compiles and signs the APK entirely in WebAssembly
3. `src/apk/keystore.ts` — generates RSA-2048 keypair via WebCrypto, stores in IndexedDB, exports as combined PEM (`cert\nprivateKey`) for pack-wasm

**pack-wasm** (`vendor/pack-wasm/`) is a vendored build of [`google/pack`](https://github.com/google/pack) @ commit `7b60931`. It handles AXML encoding, `resources.arsc`, ZIP alignment, and APK Signing v2/v3. Do not edit the vendor directory — rebuild it with `wasm-pack build --target web ./pack-wasm` from a clone of `google/pack` if the upstream needs updating.

### WFF resource reference style

WFF references images by Android resource name, not by filename: `<Image resource="dial" />` maps to `res/drawable/dial.png`. A full `resources.arsc` is therefore required — pack-wasm handles this transparently, but it means every drawable and font name must be a valid Android resource name (lowercase, no hyphens).

### Watch app server

`HttpServer` (Ktor CIO) binds **only to the wlan0 IP** — it refuses to start if not on Wi-Fi. Routes:
- `GET /` and `GET /assets/*` → serve the editor bundle from APK assets (`watchapp/src/main/assets/editor/`)
- `POST /install` → multipart: `apk` (blob) + `slug` (regex `^[a-z][a-z0-9_]*$`); PSK auth via `Authorization: Bearer <psk>`

The editor bundle is committed into `watchapp/src/main/assets/editor/` so Gradle (and F-Droid) don't need Node at build time.

### Stubs requiring Phase 0 device verification

`Validator.kt` and `Installer.kt` are stubs. The real implementations require:
- `watchapp/libs/validator-push-android.aar` (drop in after obtaining from Google)
- Wear OS 6 SDK for `WatchFacePushManager`
- Confirmed that `PUSH_WATCH_FACES` permission is grantable on sideloaded apps (expected yes, proven by Androidify shipping in production)

To wire them up: uncomment the real implementations in both files, add the AAR to `watchapp/libs/`, and uncomment the `fileTree` dependency line in `watchapp/build.gradle.kts`.

### One slot per app

Wear OS 6 allows exactly **1 watch face slot** per marketplace app. `Installer.kt` tracks `activeSlotId` and calls `addWatchFace` on first install, `updateWatchFace` thereafter. The package name is hardcoded to `xyz.hiddencove.wfpush.watchfacepush.user` (never varied).

### Rebuilding pack-wasm

```bash
# Install prerequisites (once)
rustup target add wasm32-unknown-unknown
curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
sudo apt install protobuf-compiler

# Build (from a clone of google/pack)
cd /path/to/pack && wasm-pack build --target web ./pack-wasm

# Copy artifacts
cp pack-wasm/pkg/{pack_wasm.js,pack_wasm.d.ts,pack_wasm_bg.wasm,pack_wasm_bg.wasm.d.ts} \
   /path/to/wfpush/editor/vendor/pack-wasm/
git -C /path/to/pack rev-parse HEAD > /path/to/wfpush/editor/vendor/pack-wasm/COMMIT
```

## Android docs

Fetch Android developer docs with the `.md.txt` suffix for clean markdown:
```
https://developer.android.com/training/wearables/wff/setup.md.txt
```
