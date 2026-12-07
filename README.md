# PixelOS

**Your entire digital world. One desktop.**

An independent, local-first browser workspace with a purple, black and white identity. Built with React, TypeScript, Vite, Zustand, IndexedDB, CodeMirror, Lucide, Prettier and browser-native APIs. It does not modify PixelArcade or PixelMail.

## Run

```sh
npm ci
npm run dev
npm test
npm run build
```

Build output is `dist/`. Serve it over HTTPS (or localhost) for service workers. `npm run dev` uses a lightweight development worker; offline precaching is produced by `npm run build`.

## Install PixelOS

Open the hosted site in Chrome on Android, Safari on iPhone/iPad, or Chrome/Edge on a computer. Choose **Install PixelOS** in the phone Control centre, desktop system menu or Settings → Install app. You can also add `?install=1` to the site URL to open the guide directly.

Supported browsers offer their real install prompt when available. Otherwise the guide shows the platform's manual installation steps, a copyable app link and an Android Open in Chrome handoff. If you see ChatGPT's Edit site bar, open the site outside its embedded viewer before installing. The site remains private and may require sign-in in that browser.

PixelOS installs as a standalone web app, not a supplied APK/IPA or an app-store listing. The installation UI was browser-checked; physical device installation remains unverified. Installing does not grant hardware capabilities or remove website embedding restrictions. Ordinary YouTube pages now use external browsing.

## Phone experience (0.2.0)

PixelOS now uses a dedicated phone shell at widths up to 700 px. Use `?view=phone` to preview its 410 px layout on a desktop. The same saved apps and data are shared with the desktop shell.

- Home screen with paged app grid, bottom dock, app library and clock/focus widgets.
- Fullscreen app screens, recent-app cards, home/back controls and gesture navigation.
- Swipe left/right for home pages, up for the app library, up from the bottom bar for recents, down from the status bar for controls/notifications, up on a recent card to close it, down on a panel handle to dismiss, right from an app's left edge to return home, and up to unlock the visual lock screen.
- Notes uses separate list/editor screens, Code uses Editor/Preview tabs, Files supports single-tap folders and an explicit file-open command, and Settings has a phone category picker.
- The phone viewport responds to browser keyboard height and safe areas. Physical Android/iOS keyboard and system-edge behavior still needs device checks.
- PixelArcade/AI/Mail launch through GitHub Pages. Existing PixelArcade domain bookmarks/history are remapped. Text web searches open externally with a persistent results link instead of a blocked embedded Google frame.

See Settings → Gestures for the in-app guide. All gestures retain button alternatives.

## What's implemented

- Desktop shortcuts, pointer dragging, selection rectangle, context menus, four virtual workspaces, persisted icon positions, clock/focus widgets and visual lock screen.
- A reusable window manager: move, resize on eight edges, focus, minimise, maximise, edge snap, explicit split-screen buttons, multiple instances, restore after refresh, overview and moving windows between workspaces.
- Floating dock: magnification, pin/unpin, drag reorder, running indicators, restored minimised windows, sizes, positions and auto-hide.
- Search apps, files, notes and settings; launch commands; calculate; keyboard navigation; Ctrl/Cmd + K.
- Four themes, custom accents and wallpaper uploads, blur/transparency, reduced motion, focus and notifications. Battery/network indicators only reflect available browser APIs.
- Functional local Files, Notes, Terminal, Code, Browser, Calculator, Tasks, Calendar, Music, Photos, Settings and curated Store. See [feature coverage](docs/FEATURES.md) for exact boundaries.
- Optional Supabase account UI and manual private workspace backup/restore. Not configured or authenticated in the delivered deployment. No cloud features are claimed verified.
- Versioned PWA precaching, manifest, icons, standalone display and update detection. Real offline/device installation verification remains pending.

## Verification

Core unit tests and TypeScript/production build pass. Actual desktop browser checks covered file/folder creation and refresh persistence, note persistence, dragging, snapping, minimise/restore, calculator results, search launch, CodeMirror preview and console output. The preview environment subsequently rejected browser access, preventing the remaining mobile/offline/media/production checks. [Full results and unverified areas](docs/TESTING.md).

Playwright desktop/mobile/offline tests are supplied for CI. They were not executed in this environment and must pass before a GitHub Pages workflow can deploy.

## Hosting and accounts

The app can run without a backend or paid service. [Deployment](docs/DEPLOYMENT.md) includes GitHub Pages and optional Supabase setup. [Architecture](docs/ARCHITECTURE.md), [security](docs/SECURITY.md), [development checklist](docs/CHECKLIST.md), and [changelog](CHANGELOG.md) are maintained alongside the code.

The requested `hellven73/pixelos` repository could not be created: the connected GitHub tool has no repository creation action, and the separate browser sign-in was declined. The code is kept in an independent project; no existing repository was written to. Once the empty repository exists and is accessible, the source can be pushed and Pages enabled.

## Local data

Files, notes, code, preferences, tasks, events and window arrangements use IndexedDB. Media albums/playlists use localStorage. Guest data belongs to the browser profile, not an authenticated user. Export backups in Settings → Storage. The main JSON backup currently excludes album/playlist membership, browsing history, notifications, calculation history and open windows. Large file imports are limited to 25 MB per item. Browser quotas vary.

Cloud uploads are explicit and limited to an 8 MB workspace snapshot. Large media should remain local. Logging out does not clear local data. Use separate browser profiles for separate local users.

## Next improvements

Priorities: complete real mobile/offline and media tests; provision a dedicated free cloud project and validate two-user isolation; replace snapshots with incremental sync/object storage; add a complete password-recovery screen; enrich the window overview and thumbnail previews; then add more desktop widgets and third-party app sandbox permissions. No phase containing unverified work is marked finished.

Calendar supports .ics file/drop/text import with preview, export, search and Upcoming. Phone swipes follow your finger and settle with springs. See docs/FEATURES.md for import limits.

## PixelFlow (0.3.1)

Open **PixelFlow** from the desktop icon, phone app library, search or Store. Existing workspaces receive it once without resetting local data. It opens the independent hosted PixelFlow feed in an OS window, with **Open externally** for fullscreen play or when the hosting sign-in gate blocks embedding. The current link is the hosted preview; switch `ecosystemUrls.flow` to GitHub Pages once the separate `hellven73/pixelflow` repository exists and deployment succeeds.
