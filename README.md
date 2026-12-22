# PixelOS 4.1

**One account. Every app. Everything connected.**

A local-first browser operating system with a dedicated phone interface, a glass desktop, movable windows and a floating dock. Built on the existing PixelOS workspace and PixelID integration.

Run `npm ci`, `npm run dev`, `npm test` and `npm run build`. GitHub Pages deploys the production `dist/` directory through `.github/workflows/pages.yml` (the repository's existing workflow). Build output supports relative project paths and offline precaching.

## New in 4.1

- Refined original desktop chrome with adaptive translucent panels, compact window controls and an active-app dock indicator.
- Window layouts respect dock position and size. Use the Window menu or Ctrl+Shift+arrow keys (left/right/fill/centre).
- PixelFiles adds clickable breadcrumbs, sort controls, range selection, quick preview and improved trash recovery. Files remain browser-local.
- Notifications have unread counts, Today/Earlier sections, mark-as-read controls and a Focus toggle. Existing local data and the phone shell are retained.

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

## PixelOS Desktop V2 (preview)

Electron opens ordinary HTTPS websites inside Pixel GX using sandboxed native views. Browser tabs, native back/forward/reload, window resizing and app focus are coordinated with the web shell. Background tabs may be unloaded by Pixel Control; native history inside an unloaded tab is reset. Views hide if the shell is obscured or a system panel opens. Native permissions, popups and downloads remain denied; network and device restrictions are unchanged. Registered PixelOS apps use their existing integrations. The web edition still supports only approved embeds and APIs.

[Download desktop builds](https://github.com/hellven73/pixelos/releases). The preview requires internet, uses a separate local profile and is not commercially signed/notarized. Respect device installation policies; some authentication, media and permission-dependent features may not work. Run `node --test desktop/policy.test.cjs desktop/view-policy.test.cjs` for desktop policy checks.

## Pixel GX Adaptive

The web edition automatically selects a native PixelOS app, a Wikipedia plaintext reader, PixelSearch, or an explicit provider-supported embed. The approved embed catalog includes Scratch project players and OpenStreetMap's exported map iframe; URLs are validated and arbitrary sites remain unavailable. No general proxy, frame-restriction bypass, cloud browser or external-tab fallback is provided. Desktop Chromium retains its existing native tabs. Search previews show metadata already returned by the search provider, not screenshots or scraped pages. Pixel Control can organise open tabs by route type and opt into automatic grouping. The bookmark panel can manually merge cloud bookmarks or replace only the bookmark list in an existing private PixelID workspace backup: the user must authenticate and explicitly trigger transfer; an optimistic timestamp check avoids overwriting a concurrent backup. No history is synced and no database migration or paid service is required. A private workspace backup must exist before bookmark transfer.

Cloud-rendering evaluation: static GitHub Pages cannot run remote browser sessions. A remote renderer would need separate infrastructure and could change how device/network restrictions are enforced. No remote browsing service is configured, and authorised content uses the official embed and API routes instead. Browser security restrictions remain in effect.

### PixelChess

PixelChess is a bundled offline 3D chess game (with an accessible 2D fallback). Its World Circuit features eight computer rivals, local Elo progression, practice and two-player play. Progress and unfinished ranked games are saved in the current browser/device, not to PixelID. The leaderboard represents computer rivals, not real online rankings. Launch it from the app library, PixelStore or say “Hey Pixel, open PixelChess.”
