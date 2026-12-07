import { importCalendar, type ImportOptions } from "./ical";
self.onmessage = (
  e: MessageEvent<{ text: string; options: ImportOptions }>,
) => {
  try {
    self.postMessage({
      ok: true,
      result: importCalendar(e.data.text, e.data.options),
    });
  } catch (error) {
    self.postMessage({ ok: false, error: (error as Error).message });
  }
};
