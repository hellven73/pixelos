# PixelOS for Android

Native Android WebView host for the live PixelOS workspace. Android 8 or newer; a current Android System WebView is recommended. No Play Store account, API key or paid dependency is needed.

## Updates

PixelOS web features arrive through the existing GitHub Pages deployment. Cold-launch the app or use the app menu's **Refresh features** while online. Refresh can discard unsaved work; local PixelOS storage persists. The website's existing offline cache can retain previously loaded content, but first launch and connected services need internet.

Android wrapper changes trigger `.github/workflows/android.yml`. Main-branch builds use a private persistent signing key and increasing version code, then publish a signed APK to GitHub Releases. Installing an update uses Android's normal confirmation and retains app storage when the package ID and key match. No silent installer or restriction bypass is included.

## Signing

GitHub repository secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` contain the private release keystore and password. Alias: `pixelos`. Do not regenerate, commit or expose the key. Release signing is restricted to main-branch builds; pull requests receive only a debug build. Keep the same signing secrets for every version.

## Build

Use JDK 17, Gradle 8.9 and Android SDK 35. `gradle -p android testDebugUnitTest lintDebug assembleDebug` builds a test APK. CI installs these tools. A release requires the signing environment used in the workflow. Unit tests verify the top-level navigation boundary; lint and APK signature verification also run.

## Behaviour and limitations

HTTPS-only Pixel ecosystem navigation, Android Back, fullscreen video, an explicit document picker and optional Android location permission for PixelMaps are supported. Website and device/network restrictions still apply. There is no native JavaScript bridge, certificate override or arbitrary-site proxy. Some third-party OAuth flows require a supported full browser and won't work here. Browser blob downloads and camera/microphone capture are not implemented in this initial wrapper. Local AI performance depends on System WebView and device capabilities; Electron native browsing is desktop-only. Android package data is separate from an existing browser/PWA installation; use PixelID or an existing backup to transfer supported data.
