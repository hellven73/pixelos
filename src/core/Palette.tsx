import { openAssistant } from "./assistantState";
import { Sparkles } from "lucide-react";
import { useExperience } from "./experience";
import { useEffect, useState, useRef } from "react";
import {
  Search,
  Command,
  FileText,
  Settings,
  Lock,
  Layers,
  Calculator,
  MemoryStick,
  Power,
  CalendarDays,
} from "lucide-react";
import { apps } from "./registry";
import { useOS } from "./store";
import { calculate } from "./math";
import { AppIcon } from "./Icon";
export function Palette({ close }: { close: () => void }) {
  const s = useOS();
  const experience = useExperience();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const lower = q.toLowerCase();
  const record = () => {
    if (q.trim())
      experience.patch({
        recent: [
          q.trim(),
          ...experience.recent.filter((v) => v !== q.trim()),
        ].slice(0, 8),
      });
  };
  let result: number | undefined;
  try {
    if (q.trim() && /[0-9]/.test(q)) result = calculate(q);
  } catch {}
  const results = [
    ...((!q || "pixelai assistant hey pixel voice".includes(lower)) ? [{key: "pixel-assistant", title: "PixelAI assistant", sub: "Voice and typed system commands", icon: <Sparkles />, action: openAssistant}] : []),
    ...experience.websites
      .filter((a) => (a.name + " " + a.url).toLowerCase().includes(lower))
      .map((a) => ({
        key: "web-" + a.id,
        title: a.name,
        sub: a.url,
        icon: <Search />,
        action: () => window.open(a.url, "_blank", "noopener,noreferrer"),
      })),
    ...(q
      ? s.events
          .filter((e) =>
            (e.title + " " + (e.location || "")).toLowerCase().includes(lower),
          )
          .slice(0, 5)
          .map((e) => ({
            key: "event-" + e.id,
            title: e.title,
            sub: "Calendar · " + e.date,
            icon: <FileText />,
            action: () => s.open("calendar"),
          }))
      : []),
    ...apps
      .filter(
        (a) =>
          s.installed.includes(a.id) &&
          (a.name.toLowerCase().includes(lower) ||
            a.category.toLowerCase().includes(lower)),
      )
      .map((a) => ({
        key: a.id,
        title: a.name,
        sub: a.description,
        icon: <AppIcon id={a.id} size={34} />,
        action: () => s.open(a.id),
      })),
    ...(q
      ? s.files
          .filter((f) => !f.trash && f.name.toLowerCase().includes(lower))
          .slice(0, 5)
          .map((f) => ({
            key: f.id,
            title: f.name,
            sub: "Virtual file",
            icon: <FileText />,
            action: () => s.open("files", f.id),
          }))
      : []),
    ...(q
      ? s.notes
          .filter((n) => (n.title + " " + n.body).toLowerCase().includes(lower))
          .slice(0, 4)
          .map((n) => ({
            key: n.id,
            title: n.title,
            sub: "Note · " + n.folder,
            icon: <FileText />,
            action: () => s.open("notes", n.id),
          }))
      : []),
    ...[
      "Appearance",
      "Wallpapers",
      "Dock",
      "Accessibility",
      "Account",
      "Storage",
      "Shortcuts",
    ]
      .filter((t) => q && t.toLowerCase().includes(lower))
      .map((t) => ({
        key: t,
        title: t,
        sub: "Settings",
        icon: <Settings />,
        action: () => s.open("settings", t),
      })),
    ...[
      {
        key: "today",
        title: "Open Today",
        sub: "Calendar, tasks and recent files",
        icon: <CalendarDays />,
        action: () => dispatchEvent(new CustomEvent("pixelos-today")),
      },
      {
        key: "memory",
        title: "Toggle Memory Saver",
        sub: s.settings.memorySaver === false ? "Use full power" : "Suspend background apps",
        icon: <MemoryStick />,
        action: () => s.pref({ memorySaver: s.settings.memorySaver === false }),
      },
      {
        key: "hibernate",
        title: "Hibernate all windows",
        sub: "Suspend every open app",
        icon: <Power />,
        action: () => s.hibernate(),
      },
      {
        key: "lock",
        title: "Lock workspace",
        sub: "Visual privacy screen",
        icon: <Lock />,
        action: () => dispatchEvent(new Event("pixelos-lock")),
      },
      {
        key: "overview",
        title: "Show all windows",
        sub: "Workspace overview",
        icon: <Layers />,
        action: () => dispatchEvent(new Event("pixelos-overview")),
      },
    ].filter((t) => q && t.title.toLowerCase().includes(lower)),
    ...(q
      ? [
          {
            key: "web-search",
            title: "Search the web for “" + q + "”",
            sub: "Opens results in your browser",
            icon: <Search />,
            action: () =>
              window.open(
                "https://www.google.com/search?q=" + encodeURIComponent(q),
                "_blank",
                "noopener,noreferrer",
              ),
          },
        ]
      : []),
  ].slice(0, 25);
  return (
    <div
      className="overlay"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Universal search"
      >
        <div className="palette-input">
          <Search size={22} />
          <input
            ref={input}
            placeholder="Search your digital world…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => (i + 1) % Math.max(1, results.length));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex(
                  (i) => (i - 1 + results.length) % Math.max(1, results.length),
                );
              }
              if (e.key === "Enter") {
                record();
                results[index]?.action();
                close();
              }
            }}
          />
          <kbd>esc</kbd>
        </div>
        {result !== undefined && (
          <div className="math-result">
            <Calculator />
            <span>
              {q} = <strong>{result}</strong>
            </span>
            <button
              onClick={() => {
                s.open("calculator");
                close();
              }}
            >
              Open calculator
            </button>
          </div>
        )}
        {!q && experience.recent.length > 0 && (
          <div className="search-recents">
            {experience.recent.map((v) => (
              <button
                key={v}
                onClick={() => {
                  setQ(v);
                  setIndex(0);
                }}
              >
                {v}
              </button>
            ))}
          </div>
        )}
        <div className="palette-label">
          {q ? "RESULTS" : "YOUR APPLICATIONS"}
        </div>
        <div className="palette-results" role="listbox">
          {results.slice(0, 25).map((r, i) => (
            <button
              key={r.key}
              role="option"
              aria-selected={index === i}
              className={index === i ? "selected" : ""}
              onMouseEnter={() => setIndex(i)}
              onClick={() => {
                record();
                r.action();
                close();
              }}
            >
              {r.icon}
              <span>
                <strong>{r.title}</strong>
                <small>{r.sub}</small>
              </span>
              <span className="enter-key">↵</span>
            </button>
          ))}
          {!results.length && (
            <p className="empty">No results. Try a different name.</p>
          )}
        </div>
        <footer>
          <Command size={14} /> <span>PixelOS Search</span>
          <span className="spacer" />
          <kbd>↑</kbd>
          <kbd>↓</kbd> navigate <kbd>↵</kbd> open
        </footer>
      </section>
    </div>
  );
}

