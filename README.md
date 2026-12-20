# PixelOS 3.0

**One account. Every app. Everything connected.**

A local-first browser operating system with a dedicated phone interface, a glass desktop, movable windows and a floating dock. Built on the existing PixelOS workspace and PixelID integration.

Run `npm ci`, `npm run dev`, `npm test` and `npm run build`. GitHub Pages deploys the production `dist/` directory through `.github/workflows/pages.yml` (the repository's existing workflow). Build output supports relative project paths and offline precaching.

## PixelTube and app icons

- PixelTube includes an in-app discovery feed, category and title/channel search, official YouTube embedded playback, theatre mode and a local watchlist. PixelRaid (@pixelrdx) is featured on the homepage.
- The catalogue uses public, documented YouTube Atom channel feeds and is refreshed during CI builds; if a channel cannot be refreshed, its previous bundled snapshot remains available. The starter catalogue contains up to 15 uploads per configured channel. Search covers that catalogue, not all of YouTube; the popularity sort uses feed-provided view counts rather than claiming to be YouTube Trending. No API key, sign-in, downloads or alternate media routing.
- YouTube remains responsible for playback, advertisements, region, age and embedding restrictions. Videos not permitted for embedding are unavailable inside the player.
- The shared app icon palette uses distinct colours and familiar, original symbols throughout the desktop, dock, launcher, store and phone interface.

## New in 3.0

- Original Orbit wallpaper, unified dark/light/OLED/glass treatments, refined app icons, animated boot assembly and window/dock motion.
- Draggable, resizable widgets on four desktops. Clock, calendar, tasks, notes, photo, system information and custom widget types use real local data.
- PixelStudio widget editor with CodeMirror, sandboxed live previews, templates, JSON import/export and local widget library.
- Persistent focus timers and world clocks; a live activity island for timers and PixelMusic controls.
- Website application registration, removal and desktop/phone library entries; Spotlight searches apps, websites, local files, notes, settings and calendar events, with external web search and recent queries.
- PixelWeather city search and five-day forecasts from Open-Meteo.
- PixelEntertainment television discovery, genre filtering, episodes and local watchlists using TVMaze. Connected player embedding is optional, with an external link. Playback availability and rights belong to the external operator.
- PixelX console launcher with controller support, connected to the existing PixelArcade library.
- Interface brightness, manual phone/desktop selection and lock screen clock typefaces.
- New experience data included in explicit local exports and existing private PixelID cloud backups. Old workspace backups remain compatible.

Existing Files, Notes, Calendar/ICS, Calculator, Code, Terminal, Tasks, media apps, PixelID, window management, phone gestures and PWA support are retained. App destinations use the existing GitHub Pages registry. PixelStudy opens the full public GitHub app in a Study window without a separate sign-in or shared password. Study progress stays in this browser; its AI requests use the existing server backend.

## Privacy and limits

Guest data belongs to this browser profile. The decorative lock screen is not account authentication. Cloud backups upload only when selected in PixelID; automatic cross-device synchronisation is not implemented. Export backups before changing browser profiles or clearing storage. Snapshot size remains limited to 8 MB for cloud and 25 MB per imported file.

Custom widgets run in opaque-origin `allow-scripts` frames without parent access. CSP blocks remote fetch, images/fonts and form submission. This is not CPU isolation or a guarantee against navigation inside the widget frame. Import code you trust.

Weather and television discovery require network access. The catalogue does not claim trending rankings, movie coverage, licensed playback or cross-origin continue-watching. PixelX delegates game history, favourites and supported scores to PixelArcade. Physical controller, Android/iOS installation and live two-account cloud isolation need device/account verification.

See [release coverage](docs/PIXELUI-3.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md) and [security](docs/SECURITY.md).

## PixelOS Desktop (preview)

The separate Electron desktop preview loads the published PixelOS workspace and adds a native, isolated HTTPS viewer to Pixel GX. Registered Pixel apps still launch normally. On an unsupported HTTPS address, use **Open website** in desktop Pixel GX. The viewer opens in its own PixelOS desktop window with an address bar, back, forward and reload. It is not integrated into web-mode tabs, history, split screen or resource counters. Standard Chromium security and system networking remain enabled; no proxy, TLS exception, or filter bypass is added. The viewer denies permission requests, downloads and pop-up windows. Desktop OS data uses a separate browser profile. Internet is required to load PixelOS; some authentication flows, device permissions and protected media may not work in this preview. Use only where the device owner permits the application; it is not a replacement for an approved managed browser.

See [desktop releases](https://github.com/hellven73/pixelos/releases). Packages are experimental and are not commercially signed/notarized. Device security warnings and installation policies must be respected. Desktop source policy tests: `node --test desktop/policy.test.cjs`. The web version remains unchanged except for the desktop download link and feature detection.
