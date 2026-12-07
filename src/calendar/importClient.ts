import type { ImportOptions, ImportResult } from "./ical";
export function previewCalendar(text: string, options: ImportOptions) {
  return new Promise<ImportResult>((resolve, reject) => {
    const worker = new Worker(new URL("./import.worker.ts", import.meta.url), {
      type: "module",
    });
    const timer = setTimeout(() => {
      worker.terminate();
      reject(
        Error(
          "This calendar took too long. Use a smaller export or simpler recurrence rules.",
        ),
      );
    }, 8000);
    const finish = () => {
      clearTimeout(timer);
      worker.terminate();
    };
    worker.onmessage = (e) => {
      finish();
      if (e.data.ok) resolve(e.data.result);
      else reject(Error(e.data.error));
    };
    worker.onerror = () => {
      finish();
      reject(Error("The calendar could not be processed."));
    };
    worker.postMessage({ text, options });
  });
}
