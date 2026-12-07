# Development checklist

No complete phase is claimed: several source features are implemented but still require browser/device or backend verification. See FEATURES.md and TESTING.md for coverage and evidence.

## Phase 1 — Core OS
- [x] Desktop shell, dock, menu, boot, theme tokens and app registry implemented
- [x] Actual desktop visuals inspected
- [x] Drag, snap and minimise/restore exercised
- [ ] Eight-edge resize, all saved window controls and settings persistence fully asserted
- [ ] Complete keyboard/accessibility and all-theme audit

## Phase 2 — Local apps
- [x] Files, Notes, Terminal, Code, Browser, Calculator, Settings, Music, Photos, Calendar and Tasks implemented
- [x] Browser checks: Files/Notes refresh persistence, calculator, search, code sandbox/console
- [x] Core unit tests and production build pass
- [ ] Full upload/download/ZIP/media/calendar/tasks/concurrency browser suite
- [ ] Rich WYSIWYG notes, ID3/artwork/visualizer, subtasks and remaining feature gaps

## Phase 3 — Cloud
- [x] Functional guest fallback
- [x] Optional Supabase client UI, manual snapshots and owner-only SQL supplied
- [ ] Dedicated project provisioned and configured
- [ ] Auth, two-user RLS and password recovery end-to-end verified
- [ ] Incremental cloud storage and automatic conflict-safe sync

## Phase 4 — Ecosystem
- [x] Original Arcade/AI/Mail source inspected without mutations
- [x] Window integrations with honest restrictions/external links implemented
- [x] Curated manifest store and universal search implemented
- [ ] Deployed-origin integration sign-in/embedding checks
- [ ] Store screenshots, granular permissions and external packages

## Phase 5 — Advanced
- [x] Four desktops, overview/picker, fixed clock/focus widgets, notification history and control centre implemented
- [ ] Live window thumbnails, movable widgets, grouped/per-app notifications
- [ ] Advanced transition/performance measurements

## Phase 6 — Production
- [x] Dedicated phone OS shell and touch navigation implemented
- [x] Main gesture paths, phone Notes/Files and seven app widths browser-verified at 410 px
- [x] GitHub Pages launch migration and external search fallback tested
- [x] PWA manifest, icons, generated offline precache and update notification implemented
- [x] Source stage commits, docs, CI workflow and automated tests supplied
- [ ] Mobile/tablet, offline/install/update and full console browser verification
- [ ] Supabase configuration/security tests
- [ ] GitHub repository creation/access and Pages deployment
- [ ] Final hosted deployment status confirmed

## Calendar and motion update
- [x] ICS parser, worker, range preview, duplicates, Undo and export
- [x] Search, Upcoming, all-day/multi-day editing and event details
- [x] Finger-tracking pages, velocity-sensitive springs, sheet/card motion
- [x] Automated interchange and motion checks
- [x] Rendered phone text import, preview, Upcoming and refresh checks
- [ ] Physical phone file selection/drop and touch performance validation
