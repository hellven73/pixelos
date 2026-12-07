import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Trash2,
  Upload,
  Download,
  Search,
  MapPin,
  X,
  Undo2,
} from "lucide-react";
import { useOS, uid, download } from "../core/store";
import type { CalEvent } from "../core/types";
import { dateKey, eventsOn, exportCalendar } from "../calendar/ical";
import ImportDialog from "../calendar/ImportDialog";
import "./calendar.css";
const plusDays = (key: string, n: number) => {
  const d = new Date(key + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dateKey(d);
};
export default function Calendar() {
  const s = useOS();
  const [date, setDate] = useState(new Date());
  const [mode, setMode] = useState("month");
  const [edit, setEdit] = useState<CalEvent | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [undoIds, setUndoIds] = useState<string[]>([]);
  const today = dateKey(new Date());
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(monthStart);
  start.setDate(1 - ((monthStart.getDay() + 6) % 7));
  const week = new Date(date);
  week.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const days = Array.from(
    { length: mode === "month" ? 42 : mode === "week" ? 7 : 1 },
    (_, i) => {
      const d = new Date(
        mode === "month" ? start : mode === "week" ? week : date,
      );
      d.setDate(d.getDate() + i);
      return d;
    },
  );
  const filtered = s.events.filter((e) =>
    (e.title + " " + (e.location || "") + " " + (e.description || ""))
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const agenda = filtered
    .filter((e) => (e.endDate || e.date) >= dateKey(date))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  function move(n: number) {
    const d = new Date(date);
    if (mode === "month") {
      d.setDate(1);
      d.setMonth(d.getMonth() + n);
    } else
      d.setDate(
        d.getDate() + n * (mode === "week" || mode === "agenda" ? 7 : 1),
      );
    setDate(d);
  }
  function add(d: Date) {
    const key = dateKey(d);
    setError("");
    setEdit({
      id: uid(),
      title: "",
      date: key,
      time: "09:00",
      endDate: key,
      endTime: "10:00",
      color: s.settings.accent,
      allDay: false,
      location: "",
      description: "",
    });
  }
  function change(patch: Partial<CalEvent>) {
    if (edit)
      setEdit({
        ...edit,
        ...patch,
        ...("date" in patch ||
        "time" in patch ||
        "endDate" in patch ||
        "endTime" in patch ||
        "allDay" in patch
          ? { startUtc: undefined, endUtc: undefined }
          : {}),
        reminded: false,
      });
    setError("");
  }
  return (
    <div className="calendar-app">
      <header className="page-header">
        <div>
          <div className="eyebrow">MAKE SPACE FOR WHAT MATTERS</div>
          <h1>
            {date.toLocaleDateString(undefined, { month: "long" })}{" "}
            <span className="muted">{date.getFullYear()}</span>
          </h1>
        </div>
        <div className="calendar-controls">
          <button onClick={() => setDate(new Date())}>Today</button>
          <button aria-label="Previous period" onClick={() => move(-1)}>
            <ChevronLeft size={17} />
          </button>
          <button aria-label="Next period" onClick={() => move(1)}>
            <ChevronRight size={17} />
          </button>
          <button className="primary" onClick={() => add(date)}>
            <Plus size={16} />
            Event
          </button>
        </div>
      </header>
      <div className="calendar-tools">
        <label className="search-field">
          <Search size={16} />
          <input
            aria-label="Search calendar events"
            placeholder="Find an event, place or detail"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              aria-label="Clear calendar search"
              onClick={() => setQuery("")}
            >
              <X size={14} />
            </button>
          )}
        </label>
        <button onClick={() => setImporting(true)}>
          <Upload size={16} />
          Import .ics
        </button>
        <button
          disabled={!s.events.length}
          onClick={() => {
            download(
              "PixelCalendar.ics",
              exportCalendar(s.events),
              "text/calendar;charset=utf-8",
            );
            setStatus("Calendar exported as an ICS file.");
          }}
        >
          <Download size={16} />
          Export
        </button>
      </div>
      <div className="calendar-sub">
        <div className="segmented">
          {["month", "week", "day", "agenda"].map((m) => (
            <button
              className={mode === m ? "selected" : ""}
              key={m}
              onClick={() => setMode(m)}
            >
              {m === "agenda" ? "Upcoming" : m}
            </button>
          ))}
        </div>
        <small className="muted">
          {s.events.length} events · saved locally
        </small>
      </div>
      {status && (
        <div className="calendar-feedback" role="status">
          <span>{status}</span>
          {undoIds.length > 0 && (
            <button
              onClick={() => {
                s.setEvents(
                  useOS
                    .getState()
                    .events.filter((e) => !undoIds.includes(e.id)),
                );
                setUndoIds([]);
                setStatus("Import undone. Your other plans were kept.");
              }}
            >
              <Undo2 size={14} />
              Undo import
            </button>
          )}
          <button
            aria-label="Dismiss calendar status"
            onClick={() => setStatus("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {mode === "agenda" ? (
        <div className="calendar-agenda">
          <header>
            <h2>Coming up</h2>
            <span>
              {agenda.length} events from {dateKey(date)}
            </span>
          </header>
          {agenda.slice(0, 200).map((e) => (
            <button
              key={e.id}
              className="agenda-event"
              onClick={() => {
                setEdit(e);
                setError("");
              }}
              style={{ "--event-color": e.color } as React.CSSProperties}
            >
              <div className="agenda-date">
                <strong>{new Date(e.date + "T12:00:00").getDate()}</strong>
                <small>
                  {new Date(e.date + "T12:00:00").toLocaleDateString(
                    undefined,
                    { month: "short", weekday: "short" },
                  )}
                </small>
              </div>
              <div className="agenda-event-info">
                <strong>{e.title}</strong>
                <span>
                  {e.allDay ? "All day" : e.time || "Time not set"}
                  {!e.allDay && e.endTime ? " – " + e.endTime : ""}
                  {e.endDate && e.endDate > e.date
                    ? " · until " +
                      (e.allDay ? plusDays(e.endDate, -1) : e.endDate)
                    : ""}
                </span>
                {e.location && (
                  <small>
                    <MapPin size={12} />
                    {e.location}
                  </small>
                )}
              </div>
              <ChevronRight size={16} />
            </button>
          ))}
          {!agenda.length && (
            <div className="empty">
              <CalendarDays size={37} />
              <h3>
                {query
                  ? "No matching plans."
                  : "A little space in your schedule."}
              </h3>
              <p>Import a calendar or add your next event.</p>
            </div>
          )}
          {agenda.length > 200 && (
            <p className="calendar-limit">
              Showing 200 events. Search to narrow the list.
            </p>
          )}
        </div>
      ) : (
        <>
          {mode !== "day" && (
            <div className="calendar-weekdays">
              {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          )}
          <div className={"calendar-grid " + mode}>
            {days.map((d) => {
              const key = dateKey(d);
              return (
                <div
                  key={key}
                  className={
                    (d.getMonth() !== date.getMonth() ? "outside " : "") +
                    (key === today ? "today" : "")
                  }
                  onDoubleClick={() => add(d)}
                >
                  <button
                    className="day-number"
                    aria-label={"Add event on " + key}
                    onClick={() => add(d)}
                  >
                    {mode === "day"
                      ? d.toLocaleDateString(undefined, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })
                      : d.getDate()}
                  </button>
                  {eventsOn(filtered, key).map((e) => (
                    <button
                      className="calendar-event"
                      key={e.id}
                      onClick={() => {
                        setEdit(e);
                        setError("");
                      }}
                      style={
                        { "--event-color": e.color } as React.CSSProperties
                      }
                    >
                      <span>{e.allDay ? "All day" : e.time}</span>
                      {e.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </>
      )}
      {importing && (
        <ImportDialog
          close={() => setImporting(false)}
          done={(ids, message) => {
            setUndoIds(ids);
            setStatus(message);
            setMode("agenda");
            s.notify("Calendar imported", message, "calendar", "PixelCalendar");
          }}
        />
      )}
      {edit && (
        <div className="app-modal calendar-edit-modal">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!edit.title.trim()) return;
              if (edit.endDate && edit.endDate < edit.date) {
                setError("End date must be on or after the start date.");
                return;
              }
              if (
                !edit.allDay &&
                edit.endDate === edit.date &&
                edit.endTime &&
                edit.time &&
                edit.endTime < edit.time
              ) {
                setError("End time must follow the start time.");
                return;
              }
              s.setEvents([
                ...s.events.filter((v) => v.id !== edit.id),
                { ...edit, title: edit.title.trim(), reminded: false },
              ]);
              setEdit(null);
            }}
          >
            <h3>
              {s.events.some((e) => e.id === edit.id)
                ? "Edit event"
                : "A new moment"}
            </h3>
            <label>
              Event title
              <input
                required
                maxLength={1000}
                autoFocus
                value={edit.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </label>
            <label className="calendar-all-day">
              <input
                type="checkbox"
                checked={!!edit.allDay}
                onChange={(e) =>
                  change({
                    allDay: e.target.checked,
                    time: e.target.checked ? "" : "09:00",
                    endTime: e.target.checked ? "" : "10:00",
                    endDate: e.target.checked
                      ? plusDays(edit.date, 1)
                      : edit.date,
                  })
                }
              />
              All-day event
            </label>
            <div className="calendar-edit-dates">
              <label>
                Start date
                <input
                  type="date"
                  required
                  value={edit.date}
                  onChange={(e) => change({ date: e.target.value })}
                />
              </label>
              <label>
                {edit.allDay ? "Last day" : "End date"}
                <input
                  type="date"
                  value={
                    edit.allDay
                      ? plusDays(edit.endDate || plusDays(edit.date, 1), -1)
                      : edit.endDate || edit.date
                  }
                  onChange={(e) =>
                    change({
                      endDate: edit.allDay
                        ? plusDays(e.target.value, 1)
                        : e.target.value,
                    })
                  }
                />
              </label>
              {!edit.allDay && (
                <>
                  <label>
                    Starts
                    <input
                      type="time"
                      required
                      value={edit.time}
                      onChange={(e) => change({ time: e.target.value })}
                    />
                  </label>
                  <label>
                    Ends
                    <input
                      type="time"
                      value={edit.endTime || ""}
                      onChange={(e) => change({ endTime: e.target.value })}
                    />
                  </label>
                </>
              )}
            </div>
            <label>
              Location
              <input
                maxLength={500}
                placeholder="A place or meeting link"
                value={edit.location || ""}
                onChange={(e) => change({ location: e.target.value })}
              />
            </label>
            <label>
              Notes
              <textarea
                maxLength={12000}
                rows={3}
                value={edit.description || ""}
                onChange={(e) => change({ description: e.target.value })}
              />
            </label>
            <label>
              Colour
              <input
                type="color"
                value={edit.color}
                onChange={(e) => change({ color: e.target.value })}
              />
            </label>
            {edit.sourceUid && (
              <small className="muted">
                Imported event · edits apply to this occurrence.
              </small>
            )}
            {error && (
              <p className="calendar-error" role="alert">
                {error}
              </p>
            )}
            <div>
              <button type="button" onClick={() => setEdit(null)}>
                Cancel
              </button>
              {s.events.some((v) => v.id === edit.id) && (
                <button
                  type="button"
                  aria-label="Delete event"
                  onClick={() => {
                    s.setEvents(s.events.filter((e) => e.id !== edit.id));
                    setEdit(null);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button className="primary">Save event</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
