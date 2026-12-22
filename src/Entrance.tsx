import { useEffect, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Fingerprint,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";
import { useOS } from "./core/store";
import { LockSettings } from "./core/LockControls";
import { appById } from "./core/registry";
import type { Settings } from "./core/types";

export const entranceKey = "pixelos-entrance-v1";
type Step = "start" | "choose" | "guest" | "account" | "security";
type Destination = "guest" | "account";
const portal = appById("pixelid").launchUrl!;

export default function Entrance({
  onEnter,
}: {
  onEnter: (destination: Destination) => void;
}) {
  const [step, setStep] = useState<Step>("start");
  const [name, setName] = useState(useOS.getState().settings.name);
  const [theme, setTheme] = useState<Settings["theme"]>(
    useOS.getState().settings.theme,
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [pending, setPending] = useState<{
    destination: Destination;
    personalize: boolean;
    back: Step;
  }>({ destination: "guest", personalize: false, back: "guest" });
  const motion = useOS((s) => s.settings.motion);
  useEffect(() => {
    if (step !== "start") heading.current?.focus({ preventScroll: true });
  }, [step]);
  function enter(destination: Destination, personalize = false) {
    if (started.current) return;
    started.current = true;
    if (personalize)
      useOS.getState().pref({ name: name.trim() || "Guest", theme });
    onEnter(destination);
  }
  function security(destination: Destination, personalize = false) {
    setPending({ destination, personalize, back: step });
    setStep("security");
  }
  const stepNumber =
    step === "start" ? 1 : step === "choose" ? 2 : step === "security" ? 4 : 3;
  return (
    <main
      className={
        "px-entry px-entry--" + step + (!motion ? " px-entry--still" : "")
      }
      aria-label="PixelOS welcome"
    >
      <div className="px-entry-scene" aria-hidden="true">
        <div className="px-entry-glow" />
      </div>
      <header className="px-entry-top">
        <span className="px-entry-brand">
          <img src={"./icon.svg"} alt="" /> PixelOS
        </span>
        <button
          className="px-entry-subtle"
          disabled={securityBusy}
          onClick={() =>
            step === "security"
              ? enter(pending.destination, pending.personalize)
              : enter("guest")
          }
        >
          Skip setup <ArrowDownRight size={14} />
        </button>
      </header>
      {step === "start" ? (
        <section className="px-entry-hero">
          <h1 ref={heading} tabIndex={-1} aria-label="PixelOS">
            PIXEL<span>OS</span>
          </h1>
          <div className="px-entry-baseline" aria-hidden="true" />
          <p>Make it yours.</p>
          <button
            className="px-entry-primary"
            autoFocus
            onClick={() => setStep("choose")}
          >
            Get started <ArrowRight size={19} />
          </button>
        </section>
      ) : (
        <section
          className="px-entry-panel"
          key={step}
          aria-labelledby="px-entry-heading"
        >
          <div className="px-entry-panel-nav">
            <button
              className="px-entry-subtle"
              disabled={securityBusy}
              onClick={() =>
                setStep(
                  step === "security"
                    ? pending.back
                    : step === "choose"
                      ? "start"
                      : "choose",
                )
              }
            >
              <ArrowLeft size={16} /> Back
            </button>
            <span
              className="px-entry-steps"
              aria-label={"Step " + stepNumber + " of 4"}
            >
              {[1, 2, 3, 4].map((n) => (
                <i key={n} className={n <= stepNumber ? "active" : ""} />
              ))}
            </span>
          </div>
          {step === "choose" ? (
            <>
              <h1 id="px-entry-heading" ref={heading} tabIndex={-1}>
                Your space.
                <br />
                Your choice.
              </h1>
              <p>Connect your Pixel world or jump straight in.</p>
              <div className="px-entry-options">
                <button
                  className="px-entry-option px-entry-option-id"
                  onClick={() => setStep("account")}
                >
                  <span className="px-entry-option-icon">
                    <Fingerprint size={26} />
                  </span>
                  <span>
                    <strong>Create a PixelID</strong>
                    <small>One account across the Pixel ecosystem.</small>
                  </span>
                  <ArrowRight size={18} />
                </button>
                <button
                  className="px-entry-option"
                  onClick={() => setStep("guest")}
                >
                  <span className="px-entry-option-icon">
                    <UserRound size={25} />
                  </span>
                  <span>
                    <strong>Continue as guest</strong>
                    <small>
                      No account needed. Your workspace stays on this device.
                    </small>
                  </span>
                  <ArrowRight size={18} />
                </button>
              </div>
              <button
                className="px-entry-text-button"
                onClick={() => security("account")}
              >
                Already have a PixelID? Sign in <ArrowRight size={14} />
              </button>
            </>
          ) : step === "security" ? (
            <>
              <h1 id="px-entry-heading" ref={heading} tabIndex={-1}>
                Make it private.
              </h1>
              <LockSettings
                onBusy={setSecurityBusy}
                onSaved={() => enter(pending.destination, pending.personalize)}
              />
              <button
                className="px-entry-text-button"
                disabled={securityBusy}
                onClick={() => enter(pending.destination, pending.personalize)}
              >
                Not now — enter PixelOS <ArrowRight size={15} />
              </button>
            </>
          ) : step === "account" ? (
            <>
              <h1 id="px-entry-heading" ref={heading} tabIndex={-1}>
                Meet your PixelID.
              </h1>
              <p>
                Create your account on the official PixelID portal, then sign in
                here. Your local workspace is never uploaded automatically.
              </p>
              <div className="px-entry-account-art">
                <Fingerprint size={46} />
                <span>PixelID</span>
              </div>
              <a
                className="px-entry-primary px-entry-wide"
                href={portal + "?mode=signup"}
                target="_blank"
                rel="noopener noreferrer"
              >
                Create my PixelID <ExternalLink size={17} />
              </a>
              <button
                className="px-entry-secondary px-entry-wide"
                onClick={() => security("account")}
              >
                Continue to PixelID sign-in <ArrowRight size={17} />
              </button>
              <button
                className="px-entry-text-button"
                onClick={() => setStep("guest")}
              >
                I'd rather continue as a guest
              </button>
            </>
          ) : (
            <>
              <h1 id="px-entry-heading" ref={heading} tabIndex={-1}>
                A little more you.
              </h1>
              <p>
                Personalise your local workspace. You can change these anytime.
              </p>
              <label className="px-entry-label" htmlFor="px-entry-name">
                Display name
              </label>
              <input
                id="px-entry-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                placeholder="Guest"
                autoComplete="nickname"
              />
              <span className="px-entry-label" id="px-entry-appearance">
                Appearance
              </span>
              <div
                className="px-entry-themes"
                role="group"
                aria-labelledby="px-entry-appearance"
              >
                {(
                  [
                    { id: "dark", label: "Dark", Icon: Moon },
                    { id: "light", label: "Light", Icon: Sun },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    className={"px-entry-theme px-entry-theme-" + id}
                    aria-pressed={theme === id}
                    onClick={() => setTheme(id)}
                  >
                    <div className="px-entry-theme-preview">
                      <span />
                      <span />
                      <span />
                    </div>
                    <span>
                      <Icon size={15} />
                      {label}
                      {theme === id && <Check size={15} />}
                    </span>
                  </button>
                ))}
              </div>
              <button
                className="px-entry-primary px-entry-wide"
                onClick={() => security("guest", true)}
              >
                Enter PixelOS <ArrowRight size={18} />
              </button>
            </>
          )}
        </section>
      )}
      <footer className="px-entry-footer">
        <span>PixelOS 4.1</span>
      </footer>
    </main>
  );
}
