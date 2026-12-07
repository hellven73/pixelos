import { describe, it, expect, beforeEach, vi } from "vitest";
import { calculate } from "../src/core/math";
import { useOS, seedFiles, defaults } from "../src/core/store";
import { runCommand, resolve } from "../src/core/terminal";
import { parseBackup } from "../src/core/backup";
vi.stubGlobal("innerWidth", 1366);
vi.stubGlobal("innerHeight", 900);
vi.stubGlobal("dispatchEvent", () => true);
useOS.persist.setOptions({
  storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
});
beforeEach(() =>
  useOS.setState({
    ...useOS.getInitialState(),
    files: structuredClone(seedFiles),
    windows: [],
    settings: { ...defaults },
  }),
);
describe("Arithmetic without JavaScript evaluation", () => {
  it.each([
    ["2+3*4", 14],
    ["(2+3)*4", 20],
    ["sqrt(81)", 9],
    ["2^3^2", 512],
    ["50%", 0.5],
    ["sin(pi/2)", 1],
    ["1e3+2", 1002],
    ["-3+5", 2],
  ])("%s = %s", (expression, answer) =>
    expect(calculate(expression)).toBe(answer),
  );
  it.each(["alert(1)", "1/0", "2+", "globalThis", "2;3", "sqrt(-1)"])(
    "rejects unsafe or invalid input %s",
    (expression) => expect(() => calculate(expression)).toThrow(),
  );
});
describe("Shared virtual file system", () => {
  it("rejects folder cycles and duplicate names", () => {
    const s = useOS.getState();
    const a = s.addFile({ name: "A", parent: null, kind: "folder" });
    const b = s.addFile({ name: "B", parent: a, kind: "folder" });
    expect(() => s.moveFile(a, b)).toThrow();
    expect(() =>
      s.addFile({ name: "A", parent: null, kind: "file" }),
    ).toThrow();
    expect(() => s.updateFile(a, { name: "../bad" })).toThrow();
  });
  it("uses terminal-created files in the shared file system", () => {
    runCommand("mkdir work", null);
    const cwd = runCommand("cd work", null).cwd;
    expect(cwd).not.toBeNull();
    runCommand('echo "hello world" > test.txt', cwd);
    expect(runCommand("cat test.txt", cwd).output).toBe("hello world");
    runCommand("cp test.txt copy.txt", cwd);
    runCommand("mv copy.txt renamed.txt", cwd);
    expect(runCommand("cat renamed.txt", cwd).output).toBe("hello world");
    expect(runCommand("pwd", cwd).output).toBe("/work");
    runCommand("rm test.txt", cwd);
    expect(
      useOS.getState().files.find((f) => f.name === "test.txt")?.trash,
    ).toBe(true);
    expect(resolve("test.txt", cwd)).toBeUndefined();
  });
  it("rejects files as parent folders", () => {
    const s = useOS.getState();
    expect(() =>
      s.addFile({ name: "bad", parent: "readme", kind: "file" }),
    ).toThrow();
    expect(() => s.moveFile("pictures", "readme")).toThrow();
    expect(() =>
      s.addFile({ name: "bad", parent: "missing", kind: "file" }),
    ).toThrow();
  });
  it("deletes folder descendants to trash", () => {
    const s = useOS.getState();
    const child = s.addFile({
      name: "nested.txt",
      parent: "documents",
      kind: "file",
    });
    s.deleteFile("documents");
    expect(useOS.getState().files.find((f) => f.id === child)?.trash).toBe(
      true,
    );
  });
  it("refuses writes to a folder through echo", () =>
    expect(runCommand("echo hello > Documents", null).output).toContain(
      "folder",
    ));
});
describe("Window isolation", () => {
  it("keeps multiple app instances and restores focus correctly", () => {
    const s = useOS.getState();
    s.open("notes");
    s.open("files");
    s.open("notes", undefined, true);
    expect(useOS.getState().windows).toHaveLength(3);
    const first = useOS.getState().windows[0];
    s.patchWindow(first.id, { min: true });
    s.open("notes");
    expect(useOS.getState().windows[0].min).toBe(false);
    s.close(first.id);
    expect(useOS.getState().windows).toHaveLength(2);
  });
  it("does not launch uninstalled apps", () => {
    useOS.getState().install("music", false);
    useOS.getState().open("music");
    expect(useOS.getState().windows).toHaveLength(0);
  });
});
describe("Backup validation", () => {
  it("round-trips user data, without accepting injected service functions", () => {
    const backup = parseBackup({ ...useOS.getState(), notify: null });
    expect(backup.files).toHaveLength(seedFiles.length);
    expect("notify" in backup).toBe(false);
  });
  it("rejects unknown app manifests", () =>
    expect(() =>
      parseBackup({ ...useOS.getState(), installed: ["evil"] }),
    ).toThrow());
  it("rejects cycles and script bookmarks", () => {
    const raw = {
      ...useOS.getState(),
      files: [{ ...seedFiles[0], parent: "documents" }],
    };
    expect(() => parseBackup(raw)).toThrow();
    expect(
      parseBackup({
        ...useOS.getState(),
        bookmarks: ["javascript:alert(1)", "https://example.com"],
      }).bookmarks,
    ).toEqual(["https://example.com"]);
  });
  it("clamps preferences", () => {
    const backup = parseBackup({
      ...useOS.getState(),
      settings: { ...defaults, blur: 999, volume: 7 },
    });
    expect(backup.settings.blur).toBe(40);
    expect(backup.settings.volume).toBe(1);
  });
});
it('restores imported calendar metadata from persisted JSON', async()=>{
 const { importCalendar }=await import('../src/calendar/ical');
 const events=importCalendar('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:persist\r\nDTSTART:20261130T050000Z\r\nDTEND:20261130T060000Z\r\nSUMMARY:Training\r\nEND:VEVENT\r\nEND:VCALENDAR',{from:'2026-01-01',to:'2027-01-01',color:'#b69aff'}).events;
 useOS.getState().setEvents(events);
 expect(parseBackup(JSON.parse(JSON.stringify(useOS.getState()))).events).toEqual(JSON.parse(JSON.stringify(events)));
});
