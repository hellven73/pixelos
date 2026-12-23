import { openAssistant, useAssistant, micLabel } from "./assistantState";
import { Sparkles } from "lucide-react";
import { WeatherWidget } from "./WeatherWidget";
import { memo, useEffect, useMemo, useState, type PointerEvent } from "react";
import {
  Plus,
  X,
  GripHorizontal,
  ArrowUpRight,
  Check,
  Image,
  Cpu,
} from "lucide-react";
import {
  useExperience,
  sandboxDocument,
  type DesktopWidget,
  type WidgetKind,
} from "./experience";
import { useOS, uid } from "./store";
function WidgetBody({ w, now }: { w: DesktopWidget; now: Date }) {
  const s = useOS();
  const mic = useAssistant(a => a.mic);
  const doc = useMemo(
    () => sandboxDocument(w.html || "", w.css, w.js),
    [w.html, w.css, w.js],
  );
  if (w.kind === "assistant") return <button className="pixel-assistant-widget" onClick={openAssistant}><Sparkles size={26}/><strong>PixelAI</strong><small>{micLabel(mic)}</small><small>Open assistant</small></button>;
  if (w.kind === "custom")
    return (
      <iframe
        title={w.title + " widget"}
        sandbox="allow-scripts"
        srcDoc={doc}
      />
    );
  if (w.kind === "weather") return <WeatherWidget onOpen={() => s.open("weather")} />;
  if (w.kind === "clock")
    return (
      <button className="widget-clock" onClick={() => s.open("clock")}>
        <span>
          {now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })}
        </span>
        <small>
          {now.toLocaleDateString([], {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </small>
      </button>
    );
  if (w.kind === "calendar") {
    const year = now.getFullYear(), month = now.getMonth(), day = now.getDate();
    const first = (new Date(year, month, 1).getDay() + 6) % 7;
    const count = new Date(year, month + 1, 0).getDate();
    const dateKey = (n: number) => year + "-" + String(month + 1).padStart(2, "0") + "-" + String(n).padStart(2, "0");
    const scheduled = new Set(s.events.map(e => e.date));
    return (
      <button className="widget-month" onClick={() => s.open("calendar")} aria-label="Open calendar">
        <strong>{now.toLocaleDateString([], { month: "long", year: "numeric" })}</strong>
        <div className="widget-month-grid">
          {["M", "T", "W", "T", "F", "S", "S"].map((label, i) => <small key={"label" + i}>{label}</small>)}
          {Array.from({length: first}, (_, i) => <span key={"empty" + i} />)}
          {Array.from({length: count}, (_, i) => <span key={i + 1} className={(i + 1 === day ? "is-today " : "") + (scheduled.has(dateKey(i + 1)) ? "has-event" : "")}>{i + 1}</span>)}
        </div>
      </button>
    );
  }
  if (w.kind === "tasks")
    return (
      <div className="widget-list">
        {s.tasks
          .filter((t) => !t.done)
          .slice(0, 4)
          .map((t) => (
            <button
              key={t.id}
              onClick={() =>
                s.setTasks(
                  s.tasks.map((a) =>
                    a.id === t.id ? { ...a, done: true } : a,
                  ),
                )
              }
            >
              <span className="task-check">
                <Check size={10} />
              </span>
              {t.title}
            </button>
          ))}
        <button onClick={() => s.open("tasks")}>
          <Plus size={15} />
          Open tasks
        </button>
      </div>
    );
  if (w.kind === "notes")
    return (
      <div className="widget-note">
        {s.notes.slice(0, 3).map((n) => (
          <button key={n.id} onClick={() => s.open("notes", n.id)}>
            <strong>{n.title}</strong>
            <small>{n.body.replace(/[#*\[\]]/g, "").slice(0, 90)}</small>
          </button>
        ))}
        <button onClick={() => s.open("notes")}>
          <Plus size={15} />
          Open notes
        </button>
      </div>
    );
  if (w.kind === "photo") {
    const photos = s.files.filter(f => !f.trash && f.mime.startsWith("image/"));
    return (
      <button className="widget-photo-stack" onClick={() => s.open("photos")}>
        <div className="widget-photo-cards">
          {photos.length ? photos.slice(0, 3).map((file, i) => <img key={file.id} className={"photo-card card-" + i} src={file.content} alt={file.name} />) : <><div className="photo-card card-0" /><div className="photo-card card-1" /><div className="photo-card card-2"><Image size={28} /></div></>}
        </div>
        <div className="widget-photo-copy"><strong>PixelPhotos</strong><span>{photos.length ? photos.length + (photos.length === 1 ? " photo" : " photos") + " in your library" : "Import your first photo"}</span><small>Open photo library <ArrowUpRight size={12} /></small></div>
      </button>
    );
  }
  return (
    <div className="widget-system">
      <Cpu size={22} />
      <strong>{navigator.onLine ? "Connected" : "Offline"}</strong>
      <small>
        {s.windows.length} open windows ·{" "}
        {s.files.filter((f) => !f.trash).length} local files
      </small>
      <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
    </div>
  );
}
export const DesktopWidgets = memo(function DesktopWidgets() {
  const x = useExperience();
  const s = useOS();
  const [now, setNow] = useState(new Date());
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  function move(e: PointerEvent, w: DesktopWidget, resize = false) {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    const node = e.currentTarget as HTMLElement;
    node.setPointerCapture(e.pointerId);
    const el = node.closest(".desktop-widget") as HTMLElement;
    const origin = { x: el.offsetLeft, y: el.offsetTop };
    const start = { x: e.clientX, y: e.clientY };
    let patch: Partial<DesktopWidget> = {};
    const onMove = (p: globalThis.PointerEvent) => {
      const dx = p.clientX - start.x,
        dy = p.clientY - start.y;
      patch = resize
        ? {
            w: Math.max(200, Math.min(900, w.w + dx)),
            h: Math.max(140, Math.min(800, w.h + dy)),
          }
        : {
            x: Math.max(0, Math.min(innerWidth - w.w - 16, origin.x + dx)),
            y: Math.max(44, Math.min(innerHeight - 130, origin.y + dy)),
          };
      if (resize) {
        el.style.width = patch.w + "px";
        el.style.height = patch.h + "px";
      } else
        el.style.transform = `translate3d(${(patch.x ?? origin.x) - origin.x}px,${(patch.y ?? origin.y) - origin.y}px,0)`;
    };
    const end = () => {
      x.widget(w.id, patch);
      el.style.transform = "";
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerup", end);
      node.removeEventListener("pointercancel", end);
    };
    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerup", end);
    node.addEventListener("pointercancel", end);
  }
  return (
    <>
      <div className="widget-board">
        {x.widgets
          .filter((w) => w.desk === s.desktop)
          .map((w) => (
            <section
              className={`desktop-widget widget-${w.kind}`}
              key={w.id}
              style={{
                left: Math.min(w.x, Math.max(0, innerWidth - w.w - 16)),
                top: w.y,
                width: w.w,
                height: w.h,
              }}
            >
              <header
                tabIndex={0}
                aria-label={"Move " + w.title + " widget with arrow keys"}
                onKeyDown={(e) => {
                  if (
                    ![
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowUp",
                      "ArrowDown",
                    ].includes(e.key) ||
                    (e.target as HTMLElement).closest("button")
                  )
                    return;
                  e.preventDefault();
                  x.widget(w.id, {
                    x: Math.max(
                      0,
                      Math.min(
                        innerWidth - w.w - 16,
                        w.x +
                          (e.key === "ArrowRight"
                            ? 10
                            : e.key === "ArrowLeft"
                              ? -10
                              : 0),
                      ),
                    ),
                    y: Math.max(
                      44,
                      w.y +
                        (e.key === "ArrowDown"
                          ? 10
                          : e.key === "ArrowUp"
                            ? -10
                            : 0),
                    ),
                  });
                }}
                onPointerDown={(e) => move(e, w)}
              >
                <GripHorizontal size={12} />
                <span>{w.title}</span>
                <button
                  aria-label={`Remove ${w.title} widget`}
                  onClick={() =>
                    x.patch({ widgets: x.widgets.filter((v) => v.id !== w.id) })
                  }
                >
                  <X size={12} />
                </button>
              </header>
              <div className="widget-body">
                <WidgetBody w={w} now={now} />
              </div>
              <div
                className="widget-resize"
                role="separator"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (
                    ![
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowUp",
                      "ArrowDown",
                    ].includes(e.key)
                  )
                    return;
                  e.preventDefault();
                  x.widget(w.id, {
                    w: Math.max(
                      200,
                      Math.min(
                        900,
                        w.w +
                          (e.key === "ArrowRight"
                            ? 10
                            : e.key === "ArrowLeft"
                              ? -10
                              : 0),
                      ),
                    ),
                    h: Math.max(
                      140,
                      Math.min(
                        800,
                        w.h +
                          (e.key === "ArrowDown"
                            ? 10
                            : e.key === "ArrowUp"
                              ? -10
                              : 0),
                      ),
                    ),
                  });
                }}
                aria-label={`Resize ${w.title} widget`}
                onPointerDown={(e) => move(e, w, true)}
              />
            </section>
          ))}
      </div>
      <button
        className="widget-add"
        onClick={() => setAdding(!adding)}
        aria-label="Add desktop widget"
      >
        <Plus size={15} />
        Widgets
      </button>
      {adding && (
        <div className="widget-picker floating-panel">
          <header>
            <strong>Add a widget</strong>
            <button
              aria-label="Close widget picker"
              onClick={() => setAdding(false)}
            >
              <X size={15} />
            </button>
          </header>
          {(
            [
              "clock",
              "calendar",
              "weather",
              "tasks",
              "notes",
              "photo",
              "system",
              "assistant",
            ] as WidgetKind[]
          ).map((kind) => (
            <button
              key={kind}
              onClick={() => {
                x.patch({
                  widgets: [
                    ...x.widgets,
                    {
                      id: uid(),
                      kind,
                      title: kind === "assistant" ? "PixelAI" : kind[0].toUpperCase() + kind.slice(1),
                      x: Math.max(24, Math.min(480, innerWidth - 300)),
                      y: 86,
                      w: kind === "photo" ? 420 : kind === "calendar" || kind === "weather" ? 204 : 280,
                      h: kind === "calendar" || kind === "weather" ? 204 : kind === "photo" ? 170 : 190,
                      desk: s.desktop,
                    },
                  ],
                });
                setAdding(false);
              }}
            >
              <Plus size={15} />
              {kind === "assistant" ? "PixelAI" : kind[0].toUpperCase() + kind.slice(1)}
            </button>
          ))}
          <hr />
          <button
            onClick={() => {
              s.open("studio");
              setAdding(false);
            }}
          >
            Create in PixelStudio
            <ArrowUpRight size={15} />
          </button>
        </div>
      )}
    </>
  );
});
