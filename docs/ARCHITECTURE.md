# Architecture

The app is a client-only Vite build. `main.tsx` waits for persisted state hydration, recovers invalid snapshots, mounts the shell and registers the service worker.

- `phone/PhoneShell.tsx`: dedicated touch home, fullscreen app host, recents, control/notification sheets and visual lock. `layout.ts` chooses phone mode and paginates installed apps. `gestures.ts` classifies intentional swipes; `GestureSurfaces.tsx` captures sheet/card drags without hijacking application scrolling. `phone.css` scopes phone-specific layouts and safe areas.
- `core/links.ts`: canonical GitHub ecosystem URLs, legacy launch migration, and external search classification.
- `Shell.tsx`: desktop/menu/dock, shortcuts, virtual workspaces, palette, notification/control centres, widgets, visual boot and lock.
- `core/Window.tsx`: shared window frame and pointer operations. Drag/resize update element geometry while moving and commit state at pointer release; this avoids saving a full IndexedDB snapshot on every pointer movement.
- `core/store.ts`: typed Zustand state with IndexedDB JSON persistence. Shared VFS methods prevent folder cycles, invalid parents and duplicate names. Trash is recursive. Window geometry and focus are isolated by ID.
- `core/types.ts` and `core/registry.ts`: app manifest types, consistent Lucide icons, metadata, permissions, offline flags and installation membership.
- `core/sdk.ts`: trusted built-in app launch, notification and filesystem facade. External frames never receive this capability object.
- `core/backup.ts`: explicit data allowlist, bounds, path checks, file graph validation and safe restore. Corrupt origin snapshots are preserved under `pixelos-recovery` for user export.
- `core/math.ts`: arithmetic parser, not eval/Function.
- `core/terminal.ts`: command interpreter, not a physical shell.
- `core/cloud.ts`: optional Supabase public client; no privileged secrets.
- `apps/`: lazy-loaded React modules with an error boundary per application. Apps stay mounted while minimized so supported audio can continue.
- `style.css`: central theme variables and shared app/chrome styles. System reduced-motion takes priority.
- `scripts/offline.mjs`: generates versioned asset precache from the exact production bundle. Only same-origin static files are handled. External apps/API requests are excluded.

## State and persistence

Metadata and imported media are currently one logical IndexedDB workspace snapshot. This is simple and portable at small scale but saving very large binary data has a cost. Before supporting large libraries, move blobs into separate IndexedDB records, add debounced metadata writes and explicit durable-save indicators. Albums/playlists currently use separate localStorage records and are not part of cloud or JSON workspace backup.

## Adding a built-in app

1. Add an AppId and AppManifest with a Lucide icon, actual permissions, version and offline capability.
2. Add a lazy module and mapping in `apps/index.tsx`.
3. Use `pixelSDK` / `useOS` for trusted local data and notifications.
4. Verify standalone and concurrent windows, mobile layout, storage/errors and offline support before setting its offline flag.
5. Keep app-dependent remote code in sandboxed frames. Do not give third-party code `pixelSDK`, `allow-top-navigation` or parent-origin access.

Store installation changes the app registry availability in the current workspace. It does not pretend to install native system software. Remote updates are delivered as a new frontend release and service worker cache.

Calendar interchange is isolated in src/calendar. ical.js parses ICS in a bounded Worker; the preview confirms a duplicate-safe merge into the shared event store. Event metadata is validated during backup/hydration. Phone motion uses cancellable requestAnimationFrame springs in src/phone/motion.ts and DOM transforms, avoiding React renders per drag frame.
