import { useExperience } from "../core/experience";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  Cloud,
  Download,
  LogOut,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { pixelID, pixelIDPortal } from "../core/pixelid";
import { useOS } from "../core/store";
import { parseBackup } from "../core/backup";
export default function PixelIDAccount() {
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(""),
    [factor, setFactor] = useState<string | null>(null),
    [code, setCode] = useState(""),
    [name, setName] = useState("");
  async function refresh() {
    const { data, error } = await pixelID.auth.getUser();
    if (error || !data.user) {
      setUser(null);
      setFactor(null);
      setName("");
      setReady(true);
      return;
    }
    setUser(data.user);
    const assurance = await pixelID.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance.error) throw assurance.error;
    if (
      assurance.data.nextLevel === "aal2" &&
      assurance.data.currentLevel !== "aal2"
    ) {
      const factors = await pixelID.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      const id = factors.data.totp.find((f) => f.status === "verified")?.id;
      if (!id)
        throw Error(
          "Complete two-step verification in PixelID before backing up.",
        );
      setFactor(id);
      setReady(true);
      return;
    }
    setFactor(null);
    const profile = await pixelID
      .from("pixelid_profiles")
      .select("display_name")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profile.error) throw profile.error;
    setName(profile.data?.display_name || "");
    setReady(true);
  }
  useEffect(() => {
    let active = true;
    const load = () => {
      if (active)
        refresh().catch((e) => {
          if (active) {
            setStatus(e.message);
            setReady(true);
          }
        });
    };
    load();
    const sub = pixelID.auth.onAuthStateChange(() => {
      setTimeout(load, 0);
    });
    return () => {
      active = false;
      sub.data.subscription.unsubscribe();
    };
  }, []);
  async function run(work: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setStatus("");
    try {
      await work();
    } catch (e) {
      setStatus(
        e instanceof Error ? e.message : "Could not complete this request.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function sync(direction: "save" | "restore") {
    if (!user || factor) return;
    const verified = await pixelID.auth.getUser();
    if (verified.error) throw verified.error;
    if (verified.data.user?.id !== user.id)
      throw Error("Your session changed. Sign in again.");
    if (direction === "save") {
      const s = useOS.getState();
      const payload = {
        experience: useExperience.getState(),
        files: s.files,
        notes: s.notes,
        tasks: s.tasks,
        events: s.events,
        settings: s.settings,
        installed: s.installed,
        dock: s.dock,
        icons: s.icons,
        code: s.code,
        bookmarks: s.bookmarks,
      };
      if (new Blob([JSON.stringify(payload)]).size > 8 * 1024 * 1024)
        throw Error("Cloud backup limit is 8 MB. Export larger files locally.");
      const r = await pixelID.from("pixelos_workspaces").upsert({
        user_id: user.id,
        payload,
        updated_at: new Date().toISOString(),
      });
      if (r.error) throw r.error;
      setStatus("Private PixelOS backup saved to your PixelID account.");
    } else {
      const r = await pixelID
        .from("pixelos_workspaces")
        .select("payload")
        .eq("user_id", user.id)
        .maybeSingle();
      if (r.error) throw r.error;
      if (!r.data)
        throw Error("No cloud workspace backup exists for this account yet.");
      const restored = parseBackup(r.data.payload);
      if (
        confirm(
          "Replace this local workspace with your PixelID backup? Export a local backup in Settings → Storage first.",
        )
      ) {
        const { experience, ...workspace } = restored;
        useOS.setState({ ...workspace, windows: [] });
        if (experience) useExperience.getState().patch(experience);
        setStatus("Your cloud workspace was restored.");
      }
    }
  }
  return (
    <section className="pixelid-account">
      <div className="pixelid-account-title">
        <ShieldCheck size={28} />
        <div>
          <h3>PixelID</h3>
          <p>One account. Everything Pixel.</p>
        </div>
      </div>
      <p>
        Your existing workspace stays on this device. Cloud backups upload only
        when you choose Save.
      </p>
      <a
        className="pixelid-portal-link"
        href={pixelIDPortal}
        target="_blank"
        rel="noopener noreferrer"
      >
        <ExternalLink size={16} />
        Manage your PixelID profile, security and privacy
      </a>
      {!ready ? (
        <p role="status">Checking your PixelID session…</p>
      ) : user ? (
        <div className="account-form">
          <p>
            {name ? name + " · " : ""}
            {user.email}
          </p>
          {factor && (
            <form
              className="account-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  const r = await pixelID.auth.mfa.challengeAndVerify({
                    factorId: factor,
                    code,
                  });
                  if (r.error) throw r.error;
                  setCode("");
                  await refresh();
                  setStatus("Two-step verification complete.");
                });
              }}
            >
              <label>
                Authenticator code
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  required
                />
              </label>
              <button className="primary" disabled={busy}>
                Verify PixelID
              </button>
            </form>
          )}
          <button
            disabled={busy || !!factor}
            onClick={() => void run(() => sync("save"))}
          >
            <Cloud size={16} />
            Save private cloud backup
          </button>
          <button
            disabled={busy || !!factor}
            onClick={() => void run(() => sync("restore"))}
          >
            <Download size={16} />
            Restore cloud workspace
          </button>
          <button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const r = await pixelID.auth.signOut({ scope: "local" });
                if (r.error) throw r.error;
                setUser(null);
                setFactor(null);
                setStatus("Signed out. Your local workspace is unchanged.");
              })
            }
          >
            <LogOut size={16} />
            Sign out of PixelOS
          </button>
        </div>
      ) : (
        <form
          className="account-form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const r = await pixelID.auth.signInWithPassword({
                email,
                password,
              });
              if (r.error) throw r.error;
              setPassword("");
              await refresh();
            });
          }}
        >
          <p>
            Use your PixelID email and password. Each website keeps its own
            sign-in session.
          </p>
          <label>
            Email
            <input
              name="pixelid-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Password
            <input
              name="pixelid-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={7}
              autoComplete="current-password"
              placeholder="At least 7 characters"
              required
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Connecting…" : "Sign in with PixelID"}
          </button>
          <a
            href={pixelIDPortal + "?mode=signup"}
            target="_blank"
            rel="noopener noreferrer"
          >
            Create your PixelID
          </a>
          <a
            href={pixelIDPortal + "?mode=recover"}
            target="_blank"
            rel="noopener noreferrer"
          >
            Reset your password in PixelID
          </a>
        </form>
      )}
      {status && (
        <p className="settings-status" role="status">
          {status}
        </p>
      )}
    </section>
  );
}
