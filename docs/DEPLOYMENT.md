# Deployment

## Current build

The static build has no required backend and runs in local guest mode. Do not point it at the existing PixelMail project. Existing PixelArcade/PixelMail sources were read for integration only.

## GitHub Pages

The existing deployment uses `hellven73/pixelos` and `.github/workflows/pages.yml`. Changes are tested on a pull request before merging to `main`. The workflow installs Chromium and runs unit tests, the production build and Playwright desktop/mobile/offline flows before publishing the Pages artifact. Browser failure stops deployment.

The existing application URL is `https://hellven73.github.io/pixelos/` (HTTP 200 verified during the 3.0 upgrade). The release status is recorded in the pull request and Actions run.

Vite uses relative asset paths (`base: './'`), so deployment works at a project subpath. No server API or history-router fallback is required. Upload only `dist/` to another static host.

## PixelID workspace backups

The application retains the existing PixelID Supabase project, PKCE session storage and optional MFA handling in `src/core/pixelid.ts` and `src/apps/PixelIDAccount.tsx`. Public publishable project configuration is not a server credential. Never add a service-role key to the static build.

The `pixelos_workspaces` table stores one JSON payload per owner. Existing owner-only RLS definitions are in `supabase/schema.sql`; this release does not apply production database changes. Local and explicit cloud snapshots now also contain validated widget layouts/source, website shortcuts, timer preferences, watchlist and interface settings. Restore validates the payload before replacing local state. Live authenticated and two-user isolation checks remain unverified without account sessions.

Optional legacy `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` configuration remains supported by the existing code. It is separate from the PixelID integration and is not configured by this release.

## Free-tier capacity

Checked against the linked official pages on 28 November 2026; provider limits can change.

- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): published site maximum 1 GB, soft bandwidth limit 100 GB/month, deployment timeout 10 minutes. The ten-builds/hour soft limit excludes custom Actions workflows. Pages is available for public repositories on GitHub Free. Review permitted-use restrictions before running a commercial service or sensitive account transactions.
- [Supabase pricing](https://supabase.com/pricing): Free lists two active projects, 500 MB database, 1 GB file storage, 50,000 monthly active users, 5 GB egress plus 5 GB cached egress. Free projects can pause after one week of inactivity. This PixelOS build uses no paid service and does not create a Supabase project.
- Current frontend output is roughly 2.5 MB uncompressed. Actual network transfer is smaller with HTTP compression. Imported user media lives in browser storage, not the static repository.
- A cloud snapshot can approach 8 MB per user; this intentionally conservative feature is unsuitable for large media libraries. Move blobs to owner-scoped object storage and implement incremental sync before scaling.

## PWA

Build first. `scripts/offline.mjs` generates an exact hashed-release cache covering app chunks, formatting plugins, wallpaper and icons. External fonts have system fallbacks and are not required offline. Third-party browser pages/Arcade/AI/Mail need internet. A complete successful first online cache installation is required. Updates are offered in the system menu; applying one reloads the app. Unfinished save/refresh behavior and update activation need real browser tests before production readiness is claimed.
