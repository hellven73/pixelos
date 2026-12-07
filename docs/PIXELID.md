# PixelID account integration — 2026-11-29

PixelID is available from the desktop, app library and Settings → Account. It uses the user-approved shared PixelFlow/PixelID Supabase identity pool with an independent per-origin session. This release does not claim OAuth redirect SSO.

Signup, password recovery, profile management and security settings open the central PixelID portal externally. Existing files, notes and preferences stay local; signing in does not upload them. Save/restore controls explicitly transfer a private workspace backup of at most 8 MB. Restoring requires confirmation and validates the payload with the existing backup parser.

The new `pixelos_workspaces` table enforces a verified, unrestricted, live session, ownership and AAL2 when MFA is enrolled. Browser writes cannot choose another owner. Unrelated third-party OAuth client tokens cannot read these backups.

The PixelID and PixelFlow public project URL/key are safe browser configuration. Never use a service-role key in the frontend. Hosted Auth settings, seven-character server policy, production email delivery, callbacks and central OAuth setup still require dashboard configuration and live testing; the UI uses a seven-character minimum.

70 local tests and the production build passed. The upgrade test verifies existing notes, files and custom settings remain unchanged while adding PixelID. Hosted RLS and API denial tests were performed from the PixelID project. Real email/MFA journeys remain unverified.

Rollback: restore source revision 8f0ea72d954ffb73dff3644387cd2320b2f93507. Keep the additive database table until its contents have been backed up and any data-removal decision is explicitly approved. No existing browser data migration deletes data.
