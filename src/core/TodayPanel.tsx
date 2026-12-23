import { CalendarDays, CheckSquare, Clock3, FolderOpen, X } from "lucide-react";
import { useOS } from "./store";
export default function TodayPanel({ close }: { close: () => void }) {
  const s = useOS();
  const now = new Date();
  const today = now.toLocaleDateString("en-CA");
  const events = s.events.filter((e) => e.date === today).slice(0, 4);
  const tasks = s.tasks.filter((t) => !t.done).slice(0, 5);
  const files = s.files.filter((f) => !f.trash && f.kind === "file").sort((a, b) => b.modified - a.modified).slice(0, 4);
  return (
    <section className="today-panel floating-panel" aria-label="Today">
      <header>
        <div>
          <span className="eyebrow">PIXELOS / TODAY</span>
          <h2>{now.toLocaleDateString([], { weekday: "long" })}</h2>
          <p>{now.toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" })}</p>
        </div>
        <button aria-label="Close Today" onClick={close}><X size={18} /></button>
      </header>
      <div className="today-hero">
        <Clock3 size={20} />
        <strong>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong>
        <span>{s.windows.length} open window{s.windows.length === 1 ? "" : "s"}</span>
      </div>
      <div className="today-columns">
        <article>
          <h3><CheckSquare size={15} /> Up next</h3>
          {tasks.length ? tasks.map((t) => <button key={t.id} onClick={() => s.open("tasks")}>{t.title}<small>{t.priority} priority</small></button>) : <p>Nothing waiting. You’re clear.</p>}
          <button className="today-link" onClick={() => s.open("tasks")}>Open PixelTasks →</button>
        </article>
        <article>
          <h3><CalendarDays size={15} /> Calendar</h3>
          {events.length ? events.map((e) => <button key={e.id} onClick={() => s.open("calendar")}>{e.title}<small>{e.time || "All day"}</small></button>) : <p>No events today.</p>}
          <button className="today-link" onClick={() => s.open("calendar")}>Open calendar →</button>
        </article>
      </div>
      <article className="today-files">
        <h3><FolderOpen size={15} /> Recently edited</h3>
        {files.length ? files.map((f) => <button key={f.id} onClick={() => s.open("files", f.id)}>{f.name}<small>{new Date(f.modified).toLocaleDateString()}</small></button>) : <p>Your recent files will appear here.</p>}
      </article>
    </section>
  );
}
