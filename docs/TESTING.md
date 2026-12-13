# PixelOS 3.0 validation — 13 December 2026

The current release runs 78 unit tests and a TypeScript/Vite production build. Both pass locally and in GitHub Actions. Playwright runs the production build in desktop Chrome and an emulated Pixel 7; three redundant desktop-only tests are intentionally skipped in the phone project.

The browser suite covers Files/Notes/theme reload persistence, calculator output, offline reload plus lazy application loading, phone home/recents/control centre and width containment, old-domain migration, widget source isolation and drag persistence, timer deadline restore and Island pause, website registration/search, weather forecast rendering, television watchlists/episodes, desktop snap/minimise/restore, lock-screen keyboard controls, interface brightness and simulated controller A/B input. Network catalogue and forecast tests use deterministic API responses; this does not certify third-party production availability.

Browser runs exposed and drove fixes for app-link startup showing Welcome over the requested app, asynchronous save loss during immediate reload and static cache matching during offline imports. The final run and screenshots are attached to [pull request 2](https://github.com/hellven73/pixelos/pull/2). The workflow gates Pages publication on successful tests.

Visual review inspected actual desktop/phone Studio, universal search and Control centre screenshots. The existing PixelOS, Arcade, Study, Mail, Trip and ID Pages URLs returned HTTP 200. This validates their destinations, not their authenticated or playback workflows.

Remaining verification: live PixelID sign-in/MFA and two-user cloud isolation; physical Android/iOS installation and gestures; real controller hardware; Safari/Firefox; real entertainment playback and cross-origin sign-in; measured animation frame rates and large-file reload durability. The lock screen remains decorative, cloud sync remains explicit snapshots, and no unsupported hardware controls or fabricated ecosystem progress are included.

---

Historical verification records follow.

# Installation update verification — 28 November 2026

For 0.2.1, actual rendered preview checks confirmed: the phone Control centre opens the installation guide, copying its URL shows a copied confirmation, closing restores the prior controls/focus, and entering youtube.com shows an external Open website link with zero embedded frames. The guide uses the current origin and project subpath, so local preview links correctly point to localhost while production links use the hosted origin.

Unit tests validate Android/iOS/desktop instruction selection, HTTPS Chrome handoff links, clean URLs, manifest identity/scope/standalone mode, PNG icon dimensions and YouTube domain matching. No synthetic installation event or fake installed state was used in browser checks. A native browser install prompt and actual Android/iOS installation cannot be certified from this preview, which restricts service workers.

Implementation references: [MDN install prompt lifecycle](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Trigger_install_prompt) and [PWA installability](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable). Native prompts are Chromium-dependent and event instances are consumed once; manual platform instructions remain available.

---

# Phone update verification — 28 November 2026

The 0.2.0 update was tested in the rendered Chrome preview with a dedicated 410 px phone shell. This is a browser preview, not physical-device certification.

Observed passing:

- Phone home layout and paged app grid; left swipe changed home page.
- Swipe up on home opened the app library; its top handle dismissed it on a downward drag.
- Pulling down from the right status area opened Control centre.
- Swipe up from the bottom navigation bar opened recent apps.
- Swiping up a recent Files card reduced the open card count from 5 to 4.
- Swiping right from the app’s left edge returned to home.
- Control centre locked the workspace; swipe up unlocked the visual privacy screen.
- Notes list → editor → back workflow, editable title, app-library launch, and calculator produced 84 for 12*(3+4).
- Single-tap Documents folder, selection and explicit text-file open worked.
- Files, Notes, Code, Calculator, Calendar, Tasks and Settings each measured 410 px content width and 410 px scroll width in the fullscreen phone app container.
- Entering the old PixelArcade address in PixelBrowser changed the iframe/address to `https://hellven73.github.io/pixel/`.
- That GitHub URL loaded the actual Arcade homepage in a separate browser tab, redirecting to `/pixel/arcade/#home`.
- A text search displayed an external Google results link and zero embedded result frames.
- Settings theme changes and the touch category picker were exercised. Screenshot layout issues (navigation at top, page shifting after focus) were fixed and navigation position rechecked.

Unit tests cover 25 core cases plus route migration, external search classification, safe URLs, home pagination and swipe direction/tap/diagonal rejection. TypeScript and production builds pass.

Still pending: physical Android/iOS touch/keyboard/reserved edge-gesture tests; full screen-reader/focus audit; native installed-PWA offline/update testing; two-user cloud auth and RLS; real third-party sign-in and all game/media workflows. The preview environment rejects service-worker registration, so an offline failure there is not counted as a working offline test. Browser-extension telemetry errors also remain outside the app’s code.

The supplied Playwright phone suite is updated for the new shell. It has not been run locally in this managed environment; the observed browser checks above used the supported preview browser.

---

# Verification record — 28 November 2026

## Completed

- TypeScript checks and Vite production build succeeded.
- Vitest exercises arithmetic precedence/functions and unsafe input rejection, shared terminal/file operations, duplicate/path/cycle defenses, recursive trash, independent window instances, install availability and backup allowlisting/URL/graph validation.
- Actual rendered desktop checked in Chrome through the supported preview browser. Observed:
  - Boot sequence and custom wallpaper, dock, menu, window frame and application styling.
  - Folder “PixelOS QA” created in Files and visibly restored after refreshing.
  - Notes title/body edits visibly persisted after refreshing.
  - Window drag changed saved geometry; left snap changed geometry to half-screen; minimise, restore and close actions were exercised.
  - Search launched Calculator and `12*(3+4)` produced `84`.
  - PixelCode rendered HTML/CSS in a sandbox. Clicking its script button changed the heading and emitted real `log: Hello from PixelOS!` in the console panel.
  - Appearance UI rendered; changing/reloading themes was exercised, but the final expected light persistence was not established, so it is not counted passed.
- Preview screenshot inspected for Files and Settings at desktop size.

## Not verified / partial

The browser preview later rejected both further interaction and observation through its URL policy. No alternate browser-control route was used. Browser runtime tooling also emitted extension errors unrelated to application source. These are environment limits, not a claim that the complete application has a clean final console.

- Final source contains additional hardening/formatting/offline/mobile changes after those desktop observations. These passed static/build/unit checks but were not rechecked in the browser.
- Resizing was exercised by pointer drag, but a before/after size assertion was not captured; treat eight-edge resize behavior as pending full browser validation.
- Settings refresh persistence requires an explicit expected-theme assertion and transaction completion check.
- Music playback/queue/volume, image rotation/brightness/export, calendar/task reminders, store uninstall/reinstall, Browser tabs/history and ecosystem frames need full rendered workflows.
- Dedicated mobile/tablet viewport/touch/keyboard/safe-area and physical device installation tests remain pending.
- Production offline loading, update activation and installed PWA operation remain pending. The initial dev preview lacked `sw.js`; that error was fixed by adding the dev worker and production precache generation, not subsequently browser-verified.
- Supabase is unconfigured. Auth, password recovery, private cloud sync and RLS isolation have not run against a live backend.
- No completed GitHub repo, Pages workflow run or production Pages deployment.
- No measured 60 FPS performance claim or screen-reader audit.

## Supplied browser suite

`tests/browser/workspace.spec.ts` includes desktop and Pixel 7 scenarios for local files/notes/settings, calculator search and offline lazy app launch. Run against a production build with `npm run test:e2e`. These tests are committed but unrun here. The CI workflow installs Chromium and must pass them before Pages deploys.

## Required two-user cloud checks

1. Register and verify users A and B; confirm password/email validation and recovery.
2. Save A's workspace; A can select/update/delete its own row.
3. B's authenticated requests to select/update/delete A's row return no accessible data or a policy error.
4. B cannot insert/upsert with A's `user_id`; anonymous requests have no access.
5. Sign out and refresh. Confirm no authenticated API access remains and local data retention is clearly explained.
6. Verify size quota rejection, expired session handling, offline failure, corrupted payload validation and restore confirmation.
7. No cloud/auth deployment should be described as production-ready until these tests pass.

## 0.3.0 verification
68 tests pass: ICS recurrence/exclusions, UID-scoped exceptions, timezone conversion, invalid/oversized input, all-day boundaries, duplicates, export roundtrip, persisted JSON validation and swipe/spring thresholds. TypeScript/Vite production build passes. Rendered phone QA verified pasted ICS → worker preview → four occurrences → Upcoming with locations/end times, plus refresh persistence. Import confirmation now waits for the IndexedDB transaction after an immediate-refresh race was observed. File-chooser automation timed out; physical file selection/drop and phone touch performance remain unverified. No physical 60 FPS claim.

Final rendered check after the save fix: import confirmation followed immediately by refresh retained the event; search and Upcoming displayed it. Home-page drags settled to page 2 and back to page 1, with the transform reset after settling. Physical-device touch performance remains pending.

## PixelFlow launcher — 2026-11-29

- 69 unit tests and TypeScript/production build passed for the isolated launcher patch.
- Actual desktop preview showed the PixelFlow desktop icon; double-click opened a connected-app window.
- Both its iframe src and Open externally href exactly matched the independently deployed PixelFlow origin.
- Phone preview: second home screen showed Flow; tapping launched its fullscreen app window.
- The remote Flow document rendered its expected owner-only ChatGPT access gate. Hosted gameplay after signing in was not tested in this browser.
- Existing PixelArcade/AI/Mail destinations stay on GitHub Pages. Flow temporarily uses its hosted preview because the requested new GitHub repository is not available yet.
