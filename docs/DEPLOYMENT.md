# Deployment

## Current build

The static build has no required backend and runs in local guest mode. Do not point it at the existing PixelMail project. Existing PixelArcade/PixelMail sources were read for integration only.

## GitHub Pages

The requested repository must exist and be accessible to the connected GitHub app. The connector in this session cannot create repositories, and browser GitHub sign-in was declined; `hellven73/pixelos` was not created. Do not claim its URL is live.

Once an empty repository exists:

```sh
git remote add github https://github.com/hellven73/pixelos.git
git push -u github main
```

Keep the existing source remote if present. Use the independent `github` remote above. In repository Settings → Pages select **GitHub Actions**. The supplied workflow runs unit tests, build and Playwright desktop/mobile/offline tests before deployment. It cannot deploy until those checks pass. The expected project URL would be `https://hellven73.github.io/pixelos/`, but that address is not verified or active from this build.

Vite uses relative asset paths (`base: './'`), so deployment works at a project subpath. No server API or history-router fallback is required. Upload only `dist/` to another static host.

## Optional dedicated Supabase project

1. Choose a dedicated free project; do not use another app's private database.
2. Apply `supabase/schema.sql` once. It creates one owner-only JSON workspace row per authenticated user.
3. Set the public project URL and anon/publishable key in `.env.local` (local) or repository variables `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (Pages workflow). Never use a service-role key.
4. Configure exact site and redirect URLs in Supabase Auth, email confirmations and a supported email sender.
5. Rebuild; Settings → Account will show the real account UI. Without both variables it stays guest-only.
6. Add/verify a complete password-recovery UI before offering recovery in production. The current interface requests a reset email; it does not implement the final change-password step.
7. Follow the two-account RLS checklist before accepting user files. Cloud sync is manual backup/restore, not an automatic merge. Binary media shares the 8 MB snapshot cap; a storage bucket/incremental protocol is future work.

## Free-tier capacity

Checked against the linked official pages on 28 November 2026; provider limits can change.

- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): published site maximum 1 GB, soft bandwidth limit 100 GB/month, deployment timeout 10 minutes. The ten-builds/hour soft limit excludes custom Actions workflows. Pages is available for public repositories on GitHub Free. Review permitted-use restrictions before running a commercial service or sensitive account transactions.
- [Supabase pricing](https://supabase.com/pricing): Free lists two active projects, 500 MB database, 1 GB file storage, 50,000 monthly active users, 5 GB egress plus 5 GB cached egress. Free projects can pause after one week of inactivity. This PixelOS build uses no paid service and does not create a Supabase project.
- Current frontend output is roughly 2.5 MB uncompressed. Actual network transfer is smaller with HTTP compression. Imported user media lives in browser storage, not the static repository.
- A cloud snapshot can approach 8 MB per user; this intentionally conservative feature is unsuitable for large media libraries. Move blobs to owner-scoped object storage and implement incremental sync before scaling.

## PWA

Build first. `scripts/offline.mjs` generates an exact hashed-release cache covering app chunks, formatting plugins, wallpaper and icons. External fonts have system fallbacks and are not required offline. Third-party browser pages/Arcade/AI/Mail need internet. A complete successful first online cache installation is required. Updates are offered in the system menu; applying one reloads the app. Unfinished save/refresh behavior and update activation need real browser tests before production readiness is claimed.
