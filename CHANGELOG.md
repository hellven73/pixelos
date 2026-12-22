# 4.2.0 — 22 December 2026

- Added recognisable app-specific icons and Liquid Glass, Mono and Neon icon packs.
- Added Pixel Lens for image uploads, camera scanning, local text extraction, QR/barcode detection and translation.
- Added Pixel Memory named workspace snapshots and restore points.
- Added Pixel Wrapped with private, opt-in local usage tracking and yearly recap cards.
- Added Pixel Themes controls for fonts and interaction sound packs.
- Pixel Game Hub ports now open directly inside Pixel GX with fullscreen and pointer-lock support.

# 4.1.1 — 22 December 2026

- Pixel Game Hub game ports now open as supported embeds inside Pixel GX.
- Added fullscreen, pointer lock and popup support for compatible browser games.
- PixelOS now shows release patch notes as a notification once per version.

# 4.1.0 — 22 December 2026

- Added PixelWallpapers with 38 curated designs, original local art, credited online NASA images, favourites, category search, random previews, imports and independent desktop/lock-screen selection.
- New original app pictograms and compact top-right notification cards with app identity, focus and dismiss controls on desktop and phone.

- Monolith plays on each fresh visit, including direct app links, without repeating first-run setup. Optional local password, PIN and pattern lock in setup and Settings → Screen lock; credential verification gates startup and Lock workspace, uses a local salted verifier and does not encrypt workspace data.
- Redesigned first-run setup in monochrome with an original 9.2-second 3D chrome sculpture, experimental wordmark, camera motion and live desktop reveal. Skipping and reduced-motion support remain available.
- New cinematic first-run entrance with PixelID registration and sign-in, guest personalisation, accessible reduced-motion transitions and a replay link at `?welcome=1`. Direct app links bypass the entrance; existing local workspaces remain intact.
- Refined glass desktop chrome, active window and dock states, dock-aware layouts and keyboard tiling.
- Improved PixelFiles navigation, sorting, selection, previews and recursive trash recovery.
- Notification centre with unread filtering, read status, date groups and Focus control.
- Existing workspace data, app catalogue, branding, and phone shell retained.

# 3.0.0 — 13 December 2026

- New Orbit desktop, unified glass UI, refined dock, window motion, boot and phone treatments.
- Persistent draggable/resizable widgets, sandboxed PixelStudio, focus timers and live activity controls.
- Registered website applications, search history/calendar/web actions, live city weather, television discovery/watchlists and PixelX controller launcher.
- Store wallpaper/theme galleries and widget entry point; interface brightness and mode selection.
- Preserve existing PixelID and workspace data; include new experience data in explicit snapshots.
- Protect small pending saves during reload, sequence IndexedDB writes and match versioned offline assets across response Vary headers.
- Gate Pages releases on desktop/phone browser checks; retain existing deployment infrastructure.

# Changelog

## 0.3.1 — 2026-11-29

- Added PixelFlow to the desktop, phone app library, search and Store.
- Existing workspaces receive it once without resetting files, notes or layout. Later uninstalls stay respected.
- Opens the independent hosted PixelFlow app with an external fallback. GitHub Pages awaits the separate repository.


## 0.3.0 — 2026-11-29

- Added ICS file/drop/text import with range preview, recurrence expansion, timezone conversion, duplicates and Undo.
- Added calendar export, search, Upcoming, locations, notes, end times and all-day/multi-day editing.
- Added finger-tracking pages, edge resistance, flick-sensitive springs and fluid recent-card/sheet dismissal.
- Parsing runs off the main thread; import confirmation awaits local storage.


## 0.2.1 — 2026-11-28

- Added shared Install PixelOS controls in the phone Control centre, desktop menu and Settings, plus a direct `?install=1` installation guide.
- Added single-use browser install prompt handling, real installed/standalone detection, Android/iOS/desktop instructions, copy-link and Android Chrome handoff.
- Added a stable manifest identity, regular 512 px icon and iOS home-screen metadata.
- Routed ordinary YouTube pages to external browsing, avoiding the blocked embedded response shown in the reported Android screenshot.
- Verified installation guide open/copy/close behavior and YouTube external-link/no-iframe behavior in the rendered preview. Actual installation on physical devices remains unverified.

## 0.2.0 — 2026-11-28

- Added a dedicated phone OS shell with paged home screens, clock/focus widgets, dock, fullscreen applications, app library and recent-app carousel.
- Added home swipes, pull-down control/notification panels, bottom-bar multitasking, swipe-to-close cards, drag-to-dismiss sheets, edge-back and swipe-up visual unlocking, with accessible button alternatives.
- Added phone-specific Notes, Code, Settings and Files interactions, keyboard viewport sizing, safe-area support, fixed viewport anchoring and reduced-motion support.
- Changed all PixelOS ecosystem launch URLs to GitHub Pages and migrated legacy PixelArcade bookmarks/history/typed addresses.
- Replaced embedded search results with external results links and added an explicit fallback for pages that block embedding.
- Browser-verified the main gesture paths, file navigation, notes, calculator, app-library launching, GitHub URL migration and seven app widths at 410 px. Added route, pagination and gesture unit coverage; physical device/offline tests remain pending.

## 0.1.0 — 2026-11-28

- Added independent PixelOS React/TypeScript desktop with purple wallpaper and custom SVG branding.
- Implemented reusable windows, dock, four virtual desktops, overview, search, theme tokens, boot, visual lock, controls and notification service.
- Added local Files/Notes/Terminal/Code/Browser/Calculator/Tasks/Calendar/Music/Photos/Settings/Store applications and trusted SDK.
- Embedded existing PixelArcade, PixelAI and PixelMail with external fallbacks; no original project changes.
- Added IndexedDB persistence, safe backup restore, corrupt snapshot recovery, file graph validation, sandboxed code execution and sanitized Markdown.
- Added optional Supabase auth/manual workspace backup UI and owner-only database policies; not configured or backend-tested.
- Added PWA icons/manifest/generated precache, responsive mobile mode, CI/deployment workflow and tests.
- Browser-verified selected desktop workflows and recorded all verification limits; full production readiness remains open.

## PixelID integration — 2026-11-29

- Added PixelID to the desktop/app library and native Account settings.
- Connected the approved shared identity backend, TOTP challenge and explicit private cloud backups.
- Added central profile/signup/recovery links and a seven-character sign-in minimum.
- Preserved local data and the existing PixelFlow app.
- Passed 70 local checks; hosted Auth/OAuth/email configuration still requires verification.
