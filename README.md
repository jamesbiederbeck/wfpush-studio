# wfpush-studio

Design Wear OS watch faces in your browser and push them to your watch over Wi-Fi — no Android Studio, no Play Store.

## How it works

1. Install the watch app on your Pixel Watch
2. Open the IP address shown on the watch face in your browser
3. Write WFF XML, drop in PNG/font assets, click **Build & Push**
4. The watch face appears on your wrist

The browser editor builds a fully signed APK entirely in WebAssembly ([google/pack](https://github.com/google/pack)) and POSTs it to an HTTP server running on the watch. No native tools required on your computer.

## Requirements

- Wear OS 6 (Pixel Watch 3 or later, or emulator)
- Watch and phone/computer on the same Wi-Fi network

## Status

**Work in progress.** The browser APK builder and editor UI are complete and tested. The watch app server is scaffolded. Two pieces remain stubbed pending device verification:

- `Validator.kt` — wraps `DwfValidatorFactory` (needs `validator-push-android.aar`)
- `Installer.kt` — wraps `WatchFacePushManager` (needs Wear OS 6 SDK)

See `CLAUDE.md` for wiring instructions.

## Watch Face Format

Watch faces are written in Google's [Watch Face Format](https://developer.android.com/training/wearables/wff) (WFF) — an XML dialect. Images are referenced by resource name:

```xml
<WatchFace width="450" height="450">
  <Scene>
    <PartImage x="0" y="0" width="450" height="450">
      <Image resource="dial" />   <!-- res/drawable/dial.png -->
    </PartImage>
    <PartText x="125" y="200" width="200" height="50" pivotX="0.5" pivotY="0.5">
      <Text align="CENTER">
        <Font family="SYNC_TO_DEVICE" size="36" color="#FFFFFFFF">
          <Template>%s<Parameter expression="[CLOCK_HOUR_0_11]" />:<Parameter expression="[CLOCK_MINUTE]" /></Template>
        </Font>
      </Text>
    </PartText>
  </Scene>
</WatchFace>
```

## Building

### Editor (TypeScript)

```bash
cd editor
npm install
npm test          # run e2e test (requires Android build-tools 33.0.1)
npm run build     # bundle → watchapp/src/main/assets/editor/
```

### Watch app (Kotlin)

```bash
./gradlew assembleDebug
./gradlew installDebug   # install to connected device
```

### Fixtures (reference APK)

```bash
cd fixtures
make              # build helloworld WFF APK with aapt2
make dump-resources
```

## Security

The watch app binds its HTTP server to the wlan0 IP only (never all interfaces). Every request to `/install` requires `Authorization: Bearer <psk>` where the PSK is a 6-digit code displayed on the watch screen. The signing key for built APKs is generated locally in your browser and stored in IndexedDB — it never leaves your device. Export it from Settings if you want a backup.

## License

Apache 2.0
