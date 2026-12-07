import { useRef, useState } from "react";
import { Upload, X, Check } from "lucide-react";
import { useOS, flushStorage } from "../core/store";
import { dateKey, mergeCalendar, type ImportResult } from "./ical";
import { previewCalendar } from "./importClient";
const offset = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
export default function ImportDialog({
  close,
  done,
}: {
  close: () => void;
  done: (ids: string[], message: string) => void;
}) {
  const s = useOS();
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [name, setName] = useState("Pasted calendar");
  const [range, setRange] = useState({
    from: offset(-30),
    to: offset(365),
    color: s.settings.accent,
  });
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  let preview: { added: number; duplicates: number; error: string } = {
    added: 0,
    duplicates: 0,
    error: "",
  };
  if (result)
    try {
      preview = { ...mergeCalendar(s.events, result.events), error: "" };
    } catch (e) {
      preview.error = (e as Error).message;
    }
  async function choose(f: File) {
    setError("");
    setResult(null);
    if (f.size > 2097152) {
      setError("Choose an ICS file smaller than 2 MB.");
      return;
    }
    try {
      setText(await f.text());
      setName(f.name);
    } catch {
      setError("The file could not be read.");
    }
  }
  async function parse() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await previewCalendar(text, range));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!result || busy) return;
    setBusy(true);
    try {
      const current = useOS.getState().events;
      const merged = mergeCalendar(current, result.events);
      const ids = new Set(current.map((e) => e.id));
      s.setEvents(merged.events);
      await flushStorage();
      done(
        merged.events.filter((e) => !ids.has(e.id)).map((e) => e.id),
        `${merged.added} events imported. ${merged.duplicates} duplicates skipped.`,
      );
      close();
    } catch (e) {
      setError("Import could not be saved: " + (e as Error).message);
    } finally { setBusy(false); }
  }
  return (
    <div className="app-modal calendar-import-modal">
      <section
        className="calendar-import-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Import calendar"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files[0]) void choose(e.dataTransfer.files[0]);
        }}
      >
        <header>
          <div>
            <span className="eyebrow">BRING YOUR PLANS ALONG</span>
            <h2>Import calendar</h2>
          </div>
          <button
            disabled={busy}
            aria-label="Close calendar import"
            onClick={close}
          >
            <X size={19} />
          </button>
        </header>
        <p>
          Select an .ics file or paste its text. Existing plans stay safe;
          duplicate imported occurrences are skipped.
        </p>
        <button
          className="calendar-choose-file"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          <Upload size={18} />
          Choose .ics file
        </button>
        <input
          hidden
          ref={file}
          type="file"
          accept=".ics,text/calendar"
          onChange={(e) => {
            if (e.target.files?.[0]) void choose(e.target.files[0]);
            e.target.value = "";
          }}
        />
        {text && (
          <small className="muted">
            {name} · {(new Blob([text]).size / 1024).toFixed(1)} KB
          </small>
        )}
        <details className="calendar-paste">
          <summary>Paste ICS text instead</summary>
          <textarea
            aria-label="ICS calendar text"
            rows={5}
            placeholder={"BEGIN:VCALENDAR\n…\nEND:VCALENDAR"}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setName("Pasted calendar");
              setResult(null);
            }}
          />
        </details>
        <div className="calendar-import-options">
          <label>
            From
            <input
              aria-label="Import from date"
              type="date"
              value={range.from}
              onChange={(e) => {
                setRange({ ...range, from: e.target.value });
                setResult(null);
              }}
            />
          </label>
          <label>
            Until
            <input
              aria-label="Import until date"
              type="date"
              value={range.to}
              onChange={(e) => {
                setRange({ ...range, to: e.target.value });
                setResult(null);
              }}
            />
          </label>
          <label>
            Colour
            <input
              type="color"
              aria-label="Imported event colour"
              value={range.color}
              onChange={(e) => {
                setRange({ ...range, color: e.target.value });
                setResult(null);
              }}
            />
          </label>
        </div>
        <button
          className="primary"
          disabled={busy || !text.trim()}
          onClick={parse}
        >
          {busy ? "Reading your calendar…" : "Preview events"}
        </button>
        {busy && (
          <p role="status">Reading dates, timezones and repeating events…</p>
        )}
        {error && (
          <p className="calendar-error" role="alert">
            {error}
          </p>
        )}
        {result && (
          <>
            <div className="calendar-import-summary">
              <strong>{preview.added} new events</strong>
              <small>
                {preview.duplicates} duplicates · {result.skipped} skipped
              </small>
            </div>
            {!result.events.length && (
              <p>No events in this date range. Try another range.</p>
            )}
            <div className="calendar-import-preview">
              {result.events.slice(0, 50).map((e) => (
                <article key={e.id}>
                  <i style={{ background: e.color }} />
                  <div>
                    <strong>{e.title}</strong>
                    <small>
                      {e.date} · {e.allDay ? "All day" : e.time}
                      {e.location ? " · " + e.location : ""}
                    </small>
                  </div>
                </article>
              ))}
            </div>
            {result.events.length > 50 && (
              <small>
                Showing the first 50 of {result.events.length} occurrences.
              </small>
            )}
            {result.warnings.map((w) => (
              <p className="calendar-warning" key={w}>
                {w}
              </p>
            ))}
            {preview.error && <p className="calendar-error">{preview.error}</p>}
            <button
              className="primary"
              disabled={busy || !preview.added || !!preview.error}
              onClick={confirm}
            >
              <Check size={16} />
              Import {preview.added} events
            </button>
          </>
        )}
      </section>
    </div>
  );
}
