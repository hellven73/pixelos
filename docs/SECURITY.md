# Security and data boundaries

PixelOS is a browser application. It does not offer native OS hardware access, kernel isolation, filesystem encryption or a security boundary between trusted bundled apps.

- Guest data is readable by people using the same browser profile. The visual lock screen is not authentication. Logout retains local data.
- Rich Markdown is sanitized with DOMPurify. File content is displayed as text or image/audio, not executed.
- Code previews use `sandbox="allow-scripts"` without `allow-same-origin`. A preview CSP disables networking, forms, external scripts and navigation side effects. Console messages are accepted only from that preview's exact contentWindow and are rendered as React text. User JavaScript can still consume CPU/memory in its iframe; it is not a resource-limited virtual machine.
- External browser/ecosystem frames use explicit sandbox capabilities and no top-navigation. Cross-origin rules protect the parent workspace. Sign-ins may be blocked by embedding or third-party cookie rules; use the supplied external links.
- Import limits: local file 25 MB, wallpaper 5 MB, project ZIP 10 MB compressed / 5 MB selected expanded text and at most 100 files. ZIPs are read as text into a virtual project, never extracted onto the host filesystem. A decompression allocation can precede the expanded-text limit check; do not import untrusted archive bombs. Add streaming archive size validation before allowing a public project-upload service.
- Backup import validates expected fields and graph consistency, strips unrecognized fields and only restores known application IDs. Corrupt IndexedDB snapshots are preserved separately, then defaults recover the guest workspace.
- Storage write failures notify the user. Export regular backups; browser eviction, private mode or clearing data can remove local content. Instant refresh during an unfinished IndexedDB transaction can lose the newest change; a durable-save indicator is a future improvement.
- Supabase configuration is optional and uses only a public anon/publishable client key. Never put service-role keys in VITE_ variables or source. Row Level Security policies scope every workspace operation to authenticated `auth.uid() = user_id` and exclude anonymous access.
- Cloud snapshots are explicitly initiated, limited to 8 MB, validated on restore and stored in an owner row. No cloud project/schema was provisioned or verified during this build. Before enabling it, test two real user accounts and anonymous access using `docs/TESTING.md`.
- Notification reminders run while the app is open; there is no server worker promising background delivery.

## Deferred release gates

Real phone/tablet testing; offline install and update tests; two-user RLS/auth/password recovery tests; abuse/rate limit review for a public cloud deployment; robust archive bomb defenses; CSP/HTTP header review for the final host. These are tracked requirements, not completed security claims.
