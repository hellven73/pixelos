import { wallpaperStyle } from "./wallpapers";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  KeyRound,
  LockKeyhole,
  Grid3X3,
  ArrowRight,
  Check,
} from "lucide-react";
import {
  createWorkspaceLock,
  readWorkspaceLock,
  removeWorkspaceLock,
  validateCredential,
  verifyWorkspaceLock,
  lockLabel,
  type LockMethod,
  type LocalLock,
} from "./workspaceLock";
import { useOS } from "./store";
import "./workspaceLock.css";

const methods: LockMethod[] = ["password", "pin", "pattern"];
const dotPosition = (n: number) => ({
  x: ((n - 1) % 3) * 33.333 + 16.667,
  y: Math.floor((n - 1) / 3) * 33.333 + 16.667,
});
function PatternInput({
  value,
  onChange,
  label,
  disabled,
}: {
  value: string;
  onChange: (s: string) => void;
  label: string;
  disabled: boolean;
}) {
  const points = value ? value.split("-").map(Number) : [];
  const current = useRef(points);
  current.current = points;
  const grid = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  function add(n: number) {
    if (current.current.includes(n) || disabled) return;
    const list = [...current.current];
    if (list.length) {
      const a = dotPosition(list[list.length - 1]),
        b = dotPosition(n);
      const middle = Array.from({ length: 9 }, (_, i) => i + 1).find((p) => {
        const pos = dotPosition(p);
        return (
          Math.abs(pos.x - (a.x + b.x) / 2) < 0.1 &&
          Math.abs(pos.y - (a.y + b.y) / 2) < 0.1
        );
      });
      if (middle && !list.includes(middle)) list.push(middle);
    }
    list.push(n);
    current.current = list;
    onChange(list.join("-"));
  }
  function point(e: PointerEvent<HTMLDivElement>) {
    const box = grid.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100,
      y = ((e.clientY - box.top) / box.height) * 100;
    const n = Array.from({ length: 9 }, (_, i) => i + 1).find((n) => {
      const p = dotPosition(n);
      return Math.hypot(x - p.x, y - p.y) < 11;
    });
    if (n) add(n);
    setCursor({ x, y });
  }
  return (
    <div className="px-pattern-field">
      <span className="px-lock-label">{label}</span>
      <div
        className="px-pattern"
        ref={grid}
        role="group"
        aria-label={label}
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return;
          active.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          point(e);
        }}
        onPointerMove={(e) => {
          if (active.current === e.pointerId) point(e);
        }}
        onPointerUp={(e) => {
          if (active.current === e.pointerId) {
            point(e);
            active.current = null;
            setCursor(null);
          }
        }}
        onPointerCancel={() => {
          active.current = null;
          setCursor(null);
        }}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {points.length > 1 && (
            <polyline
              points={points
                .map((n) => {
                  const p = dotPosition(n);
                  return p.x + "," + p.y;
                })
                .join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {cursor && points.length > 0 && (
            <line
              x1={dotPosition(points[points.length - 1]).x}
              y1={dotPosition(points[points.length - 1]).y}
              x2={cursor.x}
              y2={cursor.y}
              stroke="currentColor"
              opacity=".4"
              strokeWidth="1.5"
            />
          )}
        </svg>
        {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
          <button
            type="button"
            key={n}
            disabled={disabled}
            aria-label={label + " point " + n}
            aria-pressed={points.includes(n)}
            onClick={(e) => {
              if (e.detail === 0) add(n);
            }}
            className={points.includes(n) ? "chosen" : ""}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="px-pattern-footer">
        <span aria-live="polite">{points.length} points</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            current.current = [];
            onChange("");
          }}
        >
          Clear pattern
        </button>
      </div>
    </div>
  );
}
export function CredentialInput({
  method,
  value,
  onChange,
  label,
  disabled = false,
  autoFocus = false,
}: {
  method: LockMethod;
  value: string;
  onChange: (s: string) => void;
  label: string;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  if (method === "pattern")
    return <PatternInput {...{ value, onChange, label, disabled }} />;
  return (
    <label className="px-credential">
      <span className="px-lock-label">{label}</span>
      <input
        type="password"
        inputMode={method === "pin" ? "numeric" : "text"}
        value={value}
        onChange={(e) =>
          onChange(
            method === "pin"
              ? e.target.value.replace(/\D/g, "").slice(0, 8)
              : e.target.value.slice(0, 128),
          )
        }
        autoComplete="off"
        autoFocus={autoFocus}
        disabled={disabled}
        placeholder={method === "pin" ? "6–8 digits" : "At least 8 characters"}
      />
    </label>
  );
}
export function LockSettings({
  onSaved,
  onBusy,
}: {
  onSaved?: () => void;
  onBusy?: (busy: boolean) => void;
}) {
  const [existing, setExisting] = useState<LocalLock | null>(readWorkspaceLock);
  const [method, setMethod] = useState<LockMethod>(() =>
    existing?.version === 1 ? existing.method : "pin",
  );
  const [value, setValue] = useState(""),
    [confirm, setConfirm] = useState(""),
    [current, setCurrent] = useState("");
  const [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  async function change(remove = false) {
    if (busy) return;
    setStatus("");
    if (!remove) {
      const error = validateCredential(method, value);
      if (error) {
        setStatus(error);
        return;
      }
      if (value !== confirm) {
        setStatus("The two entries do not match.");
        return;
      }
    }
    const fresh = readWorkspaceLock();
    if (JSON.stringify(fresh) !== JSON.stringify(existing)) {
      setStatus(
        "The lock changed in another tab. Reopen Screen lock settings.",
      );
      return;
    }
    setBusy(true);
    onBusy?.(true);
    try {
      if (existing) {
        const result = await verifyWorkspaceLock(current);
        if (!result.ok) {
          setStatus(result.message);
          setCurrent("");
          return;
        }
      }
      if (remove) {
        removeWorkspaceLock();
        setExisting(null);
        setStatus("Screen lock removed.");
      } else {
        const next = await createWorkspaceLock(method, value);
        setExisting(next);
        setStatus("Screen lock saved.");
        onSaved?.();
      }
      setValue("");
      setConfirm("");
      setCurrent("");
    } catch (e) {
      setStatus(
        e instanceof Error ? e.message : "Could not update the screen lock.",
      );
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  }
  if (existing?.version === 0)
    return (
      <p role="alert">
        The local lock configuration is unavailable. No changes can be made
        here.
      </p>
    );
  return (
    <section className="px-lock-settings" aria-label="Local screen lock">
      <p className="px-lock-note">
        Optional local screen lock. It does not encrypt files or replace your
        PixelID password.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void change();
        }}
      >
        {existing?.version === 1 && (
          <CredentialInput
            method={existing.method}
            label={"Current " + lockLabel(existing.method).toLowerCase()}
            value={current}
            onChange={setCurrent}
            disabled={busy}
          />
        )}
        <div className="px-lock-methods" role="group" aria-label="Lock method">
          {methods.map((m) => {
            const Icon =
              m === "password" ? KeyRound : m === "pin" ? LockKeyhole : Grid3X3;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={method === m}
                disabled={busy}
                onClick={() => {
                  setMethod(m);
                  setValue("");
                  setConfirm("");
                  setStatus("");
                }}
              >
                <Icon size={17} />
                {lockLabel(m)}
              </button>
            );
          })}
        </div>
        <div
          className={
            "px-lock-inputs " + (method === "pattern" ? "pattern-pair" : "")
          }
        >
          <CredentialInput
            method={method}
            label={"New " + lockLabel(method).toLowerCase()}
            value={value}
            onChange={setValue}
            disabled={busy}
          />
          <CredentialInput
            method={method}
            label={"Confirm " + lockLabel(method).toLowerCase()}
            value={confirm}
            onChange={setConfirm}
            disabled={busy}
          />
        </div>
        <div className="px-lock-actions">
          <button type="submit" className="px-lock-primary" disabled={busy}>
            <Check size={16} />
            {busy ? "Saving…" : "Save screen lock"}
          </button>
          {existing && (
            <button
              type="button"
              className="px-lock-secondary"
              disabled={busy}
              onClick={() => void change(true)}
            >
              Remove lock
            </button>
          )}
        </div>
        {status && (
          <p role="status" className="px-lock-status">
            {status}
          </p>
        )}
      </form>
    </section>
  );
}
export function WorkspaceLockScreen({
  onUnlock,
  active,
}: {
  onUnlock: () => void;
  active: boolean;
}) {
  const [record] = useState(readWorkspaceLock);
  const [value, setValue] = useState(""),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(new Date());
  const name = useOS((s) => s.settings.name);
  const settings = useOS((s) => s.settings);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (active)
      root.current
        ?.querySelector<HTMLElement>("input, .px-pattern button, button")
        ?.focus({ preventScroll: true });
  }, [active]);
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  async function unlock() {
    if (busy) return;
    if (!record) {
      onUnlock();
      return;
    }
    if (record.version !== 1) return;
    setBusy(true);
    try {
      const result = await verifyWorkspaceLock(value);
      if (result.ok) {
        setValue("");
        onUnlock();
      } else {
        setStatus(result.message);
        setValue("");
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Could not verify your lock.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main
      ref={root}
      className={
        "px-workspace-lock" +
        (settings.lockWallpaper ? " px-lock-wallpaper" : "")
      }
      style={
        settings.lockWallpaper
          ? wallpaperStyle(settings.lockWallpaper, settings.customLockWallpaper)
          : undefined
      }
      aria-label="PixelOS lock screen"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="px-lock-clock">
        <p>
          {clock.toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
        <strong>
          {clock.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </strong>
      </div>
      <section className="px-lock-card">
        <span className="px-lock-mark">
          <LockKeyhole size={29} />
        </span>
        <h1>{name || "Guest"}</h1>
        {record?.version === 0 ? (
          <p role="alert">The local screen lock could not be read.</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void unlock();
            }}
          >
            {record?.version === 1 && (
              <CredentialInput
                method={record.method}
                label={lockLabel(record.method)}
                value={value}
                onChange={setValue}
                autoFocus={active}
                disabled={busy}
              />
            )}
            <button
              className="px-lock-primary"
              disabled={busy}
              type="submit"
              autoFocus={active && !record}
            >
              {busy ? "Checking…" : record ? "Unlock" : "Enter PixelOS"}
              <ArrowRight size={17} />
            </button>
            {status && (
              <p role="status" className="px-lock-status">
                {status}
              </p>
            )}
          </form>
        )}
        <small>Local screen lock · workspace is not encrypted</small>
      </section>
    </main>
  );
}
