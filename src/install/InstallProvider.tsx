import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  Download,
  Check,
  X,
  ExternalLink,
  Copy,
  Smartphone,
  Monitor,
  Command,
} from "lucide-react";
import { useOS } from "../core/store";
import { installPlatform, installUrl, chromeInstallLink } from "./platform";
import "./install.css";
interface BrowserInstallEvent extends Event {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
let pending: BrowserInstallEvent | null = null;
const subscribers = new Set<() => void>();
let observedInstalled = false;
const changed = () => subscribers.forEach((fn) => fn());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    pending = e as BrowserInstallEvent;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    pending = null;
    observedInstalled = true;
    changed();
  });
}
const InstallContext = createContext<{ open: () => void; installed: boolean }>({
  open: () => {},
  installed: false,
});
export function InstallButton({
  className = "",
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const ctx = useContext(InstallContext);
  return (
    <button className={"install-entry " + className} onClick={ctx.open}>
      {ctx.installed ? <Check size={18} /> : <Download size={18} />}
      <span>
        {children || (ctx.installed ? "PixelOS installed" : "Install PixelOS")}
      </span>
    </button>
  );
}
export function InstallProvider({ children }: { children: ReactNode }) {
  const settings = useOS((s) => s.settings);
  const [open, setOpen] = useState(() =>
    new URLSearchParams(location.search).has("install"),
  );
  const [available, setAvailable] = useState(!!pending);
  const standalone = () =>
    matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const [installed, setInstalled] = useState(
    () => standalone() || observedInstalled,
  );
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLElement>(null);
  const platform = installPlatform(
    navigator.userAgent,
    navigator.platform,
    navigator.maxTouchPoints,
  );
  const url = installUrl(location.href);
  const chrome = chromeInstallLink(url);
  useEffect(() => {
    const refresh = () => {
      setAvailable(!!pending);
      setInstalled(standalone() || observedInstalled);
    };
    subscribers.add(refresh);
    const mode = matchMedia("(display-mode: standalone)");
    mode.addEventListener("change", refresh);
    return () => {
      subscribers.delete(refresh);
      mode.removeEventListener("change", refresh);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const shell = document.querySelector(".pixelos");
    shell?.setAttribute("inert", "");
    dialog.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
      if (e.key === "Tab") {
        const nodes = Array.from(
          dialog.current?.querySelectorAll<HTMLElement>(
            "button:not(:disabled),a[href],input:not(:disabled)",
          ) || [],
        );
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    return () => {
      shell?.removeAttribute("inert");
      document.removeEventListener("keydown", key, true);
      previous?.focus();
    };
  }, [open]);
  async function install() {
    const event = pending;
    if (!event) return;
    pending = null;
    changed();
    setBusy(true);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      setStatus(
        choice.outcome === "accepted"
          ? "Install request accepted. Complete any remaining browser steps."
          : "Installation cancelled. You can use the browser menu to install later.",
      );
    } catch {
      setStatus(
        "This browser could not show the install prompt. Use the steps below in Chrome or Safari.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied. Open it in your browser to install.");
    } catch {
      setStatus("Select and copy the address shown below.");
    }
  }
  return (
    <InstallContext.Provider
      value={{
        open: () => {
          setStatus("");
          setOpen(true);
        },
        installed,
      }}
    >
      {children}
      {open &&
        createPortal(
          <div
            className={"install-overlay theme-" + settings.theme}
            style={{ "--accent": settings.accent } as React.CSSProperties}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <section
              className="install-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="install-title"
              ref={dialog}
            >
              <button
                className="install-close"
                aria-label="Close installation"
                onClick={() => setOpen(false)}
              >
                <X size={21} />
              </button>
              <div className="install-logo">
                <Command size={37} />
              </div>
              <span className="install-eyebrow">YOUR WORLD. ONE TAP AWAY.</span>
              <h1 id="install-title">
                {installed
                  ? "At home on your device."
                  : "Take PixelOS with you."}
              </h1>
              <p>
                {installed
                  ? "PixelOS is running in standalone mode or your browser reported a completed installation."
                  : "Add PixelOS to your home screen and open it in its own app window."}
              </p>
              <div className="install-benefits">
                <span>
                  <Smartphone size={17} />
                  Home screen icon
                </span>
                <span>
                  <Monitor size={17} />
                  Standalone app
                </span>
              </div>
              {available && !installed && (
                <button
                  className="primary install-native"
                  disabled={busy}
                  onClick={install}
                >
                  <Download size={18} />
                  {busy ? "Opening installation…" : "Install app"}
                </button>
              )}
              {installed ? (
                <div className="install-success">
                  <Check size={19} />
                  You’re ready to go.
                </div>
              ) : (
                <div className="install-instructions">
                  <h2>
                    {available
                      ? "Another way to install"
                      : platform === "ios"
                        ? "Install on iPhone or iPad"
                        : platform === "android"
                          ? "Install on Android"
                          : "Install on your computer"}
                  </h2>
                  {platform === "ios" ? (
                    <ol>
                      <li>
                        Open this PixelOS link in <strong>Safari</strong>.
                      </li>
                      <li>
                        Tap <strong>Share</strong>, then{" "}
                        <strong>Add to Home Screen</strong>.
                      </li>
                      <li>
                        Confirm <strong>Add</strong>, then launch the PixelOS
                        icon.
                      </li>
                    </ol>
                  ) : platform === "android" ? (
                    <ol>
                      <li>
                        Open this PixelOS link in <strong>Chrome</strong>,
                        outside ChatGPT.
                      </li>
                      <li>
                        Open Chrome’s <strong>⋮ menu</strong>.
                      </li>
                      <li>
                        Tap <strong>Add to Home screen</strong> or{" "}
                        <strong>Install app</strong>, then confirm.
                      </li>
                    </ol>
                  ) : (
                    <ol>
                      <li>
                        Open this PixelOS link in{" "}
                        <strong>Chrome or Edge</strong>.
                      </li>
                      <li>
                        Choose the <strong>Install</strong> icon in the address
                        bar or your browser’s app menu.
                      </li>
                      <li>
                        Confirm installation, then launch PixelOS from your
                        apps.
                      </li>
                    </ol>
                  )}
                  <p className="install-browser-note">
                    If you see ChatGPT’s “Edit site” bar, you’re in its embedded
                    viewer. Open PixelOS in your browser first. You may be asked
                    to sign in to access your private site.
                  </p>
                </div>
              )}
              {!installed && (
                <div className="install-links">
                  {platform === "android" && chrome && (
                    <a className="primary" href={chrome}>
                      <ExternalLink size={17} />
                      Open in Chrome
                    </a>
                  )}
                  <button onClick={copy}>
                    <Copy size={17} />
                    Copy app link
                  </button>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={17} />
                    Open site
                  </a>
                </div>
              )}
              <label className="install-address">
                <span>PixelOS app link</span>
                <input
                  aria-label="PixelOS app link"
                  readOnly
                  value={url}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              {status && (
                <p className="install-status" role="status">
                  {status}
                </p>
              )}
              <small className="install-footnote">
                Installed as a web app. Internet is needed for connected apps.
                Installation does not remove third-party website restrictions.
              </small>
            </section>
          </div>,
          document.body,
        )}
    </InstallContext.Provider>
  );
}
