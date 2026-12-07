import ICAL from "ical.js";
import type { CalEvent } from "../core/types";
export type ImportOptions = { from: string; to: string; color: string };
export type ImportResult = {
  events: CalEvent[];
  warnings: string[];
  skipped: number;
  series: number;
};
export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const timeKey = (d: Date) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
};
type ITime = InstanceType<typeof ICAL.Time>;
function wallInZone(t: ITime, zone: string) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const target = Date.UTC(
    t.year,
    t.month - 1,
    t.day,
    t.hour,
    t.minute,
    t.second,
  );
  let guess = target;
  for (let i = 0; i < 5; i++) {
    const p = Object.fromEntries(
      fmt.formatToParts(new Date(guess)).map((v) => [v.type, v.value]),
    );
    const delta =
      target -
      Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    if (!delta) return new Date(guess);
    guess += delta;
  }
  throw Error("Unsupported timezone transition.");
}
function toDate(
  t: ITime,
  tzid: string,
  root: InstanceType<typeof ICAL.Component>,
) {
  if (t.isDate) return new Date(t.year, t.month - 1, t.day);
  if (
    tzid &&
    tzid !== "UTC" &&
    t.zone.tzid === "floating" &&
    !root.getTimeZoneByID(tzid)
  )
    return wallInZone(t, tzid);
  return t.toJSDate();
}
export function importCalendar(
  text: string,
  options: ImportOptions,
): ImportResult {
  if (new TextEncoder().encode(text).length > 2097152)
    throw Error("Choose an ICS file smaller than 2 MB.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(options.from) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(options.to) ||
    options.to < options.from
  )
    throw Error("Choose a valid date range.");
  if ((Date.parse(options.to) - Date.parse(options.from)) / 86400000 > 732)
    throw Error("Import up to two years at a time.");
  if (!/^#[0-9a-f]{6}$/i.test(options.color)) throw Error("Invalid colour.");
  const root = new ICAL.Component(ICAL.parse(text.replace(/^\uFEFF/, "")));
  if (root.name !== "vcalendar") throw Error("Not an iCalendar calendar.");
  const components = root.getAllSubcomponents("vevent");
  if (!components.length) throw Error("No events were found.");
  if (components.length > 5000) throw Error("Maximum 5,000 event records.");
  const masters = components.filter((c) => !c.hasProperty("recurrence-id"));
  const events: CalEvent[] = [],
    warnings = new Set<string>(),
    seen = new Set<string>();
  let skipped = 0,
    series = 0,
    iterations = 0;
  for (const component of masters) {
    if (component.getFirstPropertyValue("status") === "CANCELLED") {
      skipped++;
      continue;
    }
    try {
      const sourceUid = String(
        component.getFirstPropertyValue("uid") ||
          "generated-" + hash(component.toString()),
      );
      if (sourceUid.length > 1000) throw Error("Event identifier too long.");
      const exceptions = components.filter(
        (c) =>
          c.hasProperty("recurrence-id") &&
          String(c.getFirstPropertyValue("uid")) === sourceUid,
      );
      const event = new ICAL.Event(component, { exceptions });
      if (!event.startDate) throw Error("Missing start date.");
      const recurring = event.isRecurring();
      if (recurring) series++;
      const rule = component.getFirstPropertyValue("rrule") as {
        freq?: string;
      } | null;
      if (
        rule &&
        ["SECONDLY", "MINUTELY", "HOURLY"].includes(rule.freq || "")
      ) {
        skipped++;
        warnings.add("Recurrences that repeat hourly or faster were skipped.");
        continue;
      }
      const iterator = recurring ? event.iterator() : null;
      let occurrence: ITime | null = recurring
        ? iterator!.next()
        : event.startDate;
      while (occurrence) {
        if (++iterations > 75000)
          throw Error(
            "Recurrence safety limit exceeded. Use a smaller calendar.",
          );
        const details = recurring
          ? event.getOccurrenceDetails(occurrence)
          : { startDate: event.startDate, endDate: event.endDate, item: event };
        const { startDate: start, endDate: end, item } = details;
        const tzid = String(
          item.component.getFirstProperty("dtstart")?.getParameter("tzid") ||
            component.getFirstProperty("dtstart")?.getParameter("tzid") ||
            "",
        );
        const endTz = String(
          item.component.getFirstProperty("dtend")?.getParameter("tzid") ||
            tzid,
        );
        let from: Date, until: Date;
        try {
          from = toDate(start, tzid, root);
          until = toDate(end, endTz, root);
        } catch {
          warnings.add(
            `Events with an unavailable or invalid timezone (${tzid || "unknown"}) were skipped.`,
          );
          skipped++;
          break;
        }
        const day = start.isDate
          ? start.toString().slice(0, 10)
          : dateKey(from);
        const endDay = end.isDate
          ? end.toString().slice(0, 10)
          : dateKey(until);
        if (occurrence.toString().slice(0, 10) > options.to && day > options.to)
          break;
        const overlaps =
          day <= options.to &&
          (endDay > options.from ||
            (endDay === options.from &&
              (!start.isDate || day === options.from)));
        if (
          overlaps &&
          item.component.getFirstPropertyValue("status") !== "CANCELLED"
        ) {
          const occurrenceKey = recurring
            ? occurrence.toString()
            : start.toString();
          const key = sourceUid + "|" + occurrenceKey;
          if (!seen.has(key)) {
            seen.add(key);
            if (events.length >= 2500) {
              warnings.add(
                "Preview limited to 2,500 occurrences. Import another range for more.",
              );
              break;
            }
            events.push({
              id: crypto.randomUUID(),
              title: String(
                item.summary || event.summary || "Untitled event",
              ).slice(0, 1000),
              date: day,
              time: start.isDate ? "" : timeKey(from),
              allDay: start.isDate,
              endDate: endDay,
              endTime: end.isDate ? "" : timeKey(until),
              startUtc: start.isDate ? undefined : from.toISOString(),
              endUtc: end.isDate ? undefined : until.toISOString(),
              color: options.color,
              location: String(item.location || "").slice(0, 500),
              description: String(item.description || "").slice(0, 12000),
              sourceUid,
              occurrenceKey,
              timeZone: tzid || undefined,
              reminded: false,
            });
          }
        }
        if (!recurring) break;
        occurrence = iterator!.next();
      }
    } catch (e) {
      if ((e as Error).message.includes("safety limit")) throw e;
      skipped++;
      warnings.add(
        "Some malformed events were skipped: " + (e as Error).message,
      );
    }
  }
  if (
    components.some(
      (c) =>
        c.hasProperty("recurrence-id") &&
        !masters.some(
          (m) =>
            m.getFirstPropertyValue("uid") === c.getFirstPropertyValue("uid"),
        ),
    )
  )
    warnings.add(
      "Detached recurrence exceptions without their series were skipped.",
    );
  if (series)
    warnings.add(
      "Repeating events become individual editable occurrences within this date range.",
    );
  return {
    events: events.sort((a, b) =>
      (a.date + a.time).localeCompare(b.date + b.time),
    ),
    warnings: [...warnings],
    skipped,
    series,
  };
}
export function importIdentity(e: CalEvent) {
  return e.sourceUid && e.occurrenceKey
    ? e.sourceUid + "|" + e.occurrenceKey
    : null;
}
export function mergeCalendar(existing: CalEvent[], incoming: CalEvent[]) {
  const keys = new Set(existing.map(importIdentity).filter(Boolean));
  const additions: CalEvent[] = [];
  let duplicates = 0;
  for (const e of incoming) {
    const key = importIdentity(e);
    if (key && keys.has(key)) {
      duplicates++;
      continue;
    }
    if (key) keys.add(key);
    additions.push(e);
  }
  if (existing.length + additions.length > 5000)
    throw Error("Workspace limit is 5,000 events.");
  return {
    events: [...existing, ...additions],
    added: additions.length,
    duplicates,
  };
}
export function eventsOn(events: CalEvent[], day: string) {
  return events
    .filter(
      (e) =>
        e.date === day ||
        (e.date < day &&
          !!e.endDate &&
          (e.allDay
            ? e.endDate > day
            : e.endDate > day ||
              (e.endDate === day && !!e.endTime && e.endTime > "00:00"))),
    )
    .sort(
      (a, b) =>
        Number(!!b.allDay) - Number(!!a.allDay) || a.time.localeCompare(b.time),
    );
}
export function exportCalendar(events: CalEvent[]) {
  const root = new ICAL.Component("vcalendar");
  root.addPropertyWithValue("version", "2.0");
  root.addPropertyWithValue("prodid", "-//PixelOS//PixelCalendar//EN");
  for (const e of events) {
    const c = new ICAL.Component("vevent");
    c.addPropertyWithValue("uid", e.id + "@pixelos.local");
    c.addPropertyWithValue("dtstamp", ICAL.Time.fromJSDate(new Date(), true));
    c.addPropertyWithValue("summary", e.title);
    if (e.description) c.addPropertyWithValue("description", e.description);
    if (e.location) c.addPropertyWithValue("location", e.location);
    if (e.allDay) {
      c.addPropertyWithValue("dtstart", ICAL.Time.fromDateString(e.date));
      const end =
        e.endDate && e.endDate > e.date
          ? e.endDate
          : dateKey(
              new Date(new Date(e.date + "T12:00:00").getTime() + 86400000),
            );
      c.addPropertyWithValue("dtend", ICAL.Time.fromDateString(end));
    } else {
      const start = e.startUtc
        ? new Date(e.startUtc)
        : new Date(e.date + "T" + (e.time || "00:00") + ":00");
      c.addPropertyWithValue("dtstart", ICAL.Time.fromJSDate(start, true));
      const end = e.endUtc
        ? new Date(e.endUtc)
        : e.endTime
          ? new Date((e.endDate || e.date) + "T" + e.endTime + ":00")
          : null;
      if (end && end > start)
        c.addPropertyWithValue("dtend", ICAL.Time.fromJSDate(end, true));
    }
    root.addSubcomponent(c);
  }
  return root.toString() + "\r\n";
}
