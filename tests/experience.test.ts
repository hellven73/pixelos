import { describe, it, expect } from "vitest";
import {
  timeLeft,
  timeLabel,
  validateExperience,
  websiteUrl,
  sandboxDocument,
  useExperience,
} from "../src/core/experience";
import { parseBackup } from "../src/core/backup";
import { useOS } from "../src/core/store";
describe("PixelOS experience data", () => {
  it("preserves old backups and includes new experience data when present", () => {
    const old = useOS.getInitialState();
    expect(parseBackup(old).experience).toBeUndefined();
    const experience = validateExperience({
      widgets: [
        {
          id: "code",
          kind: "custom",
          title: "My widget",
          x: 200,
          y: 80,
          w: 300,
          h: 200,
          desk: 2,
          html: "<h1>Hello</h1>",
          js: "window.name='widget'",
        },
      ],
      websites: [
        {
          id: "one",
          name: "Example",
          url: "https://example.com",
          color: "#123abc",
        },
      ],
      brightness: 85,
    });
    expect(parseBackup({ ...old, experience }).experience).toEqual(experience);
  });
  it("rejects executable website URLs and embedded credentials", () => {
    for (const url of [
      "javascript:alert(1)",
      "data:text/html,hi",
      "http://example.com",
      "https://name:secret@example.com",
      "https://app.chatgpt.site",
    ])
      expect(websiteUrl(url)).toBeNull();
    expect(websiteUrl("https://example.com/app?q=1")).toBe(
      "https://example.com/app?q=1",
    );
  });
  it("sanitizes imported dimensions and drops unknown widgets", () => {
    const parsed = validateExperience({
      brightness: 0,
      widgets: [
        {
          id: "a",
          kind: "custom",
          title: "Test",
          x: -50,
          y: Infinity,
          w: 9999,
          h: 0,
          desk: 8,
        },
        { id: "b", kind: "unknown", title: "No" },
      ],
    });
    expect(parsed.brightness).toBe(35);
    expect(parsed.widgets).toHaveLength(1);
    expect(parsed.widgets[0]).toMatchObject({
      x: 0,
      y: 86,
      w: 900,
      h: 140,
      desk: 3,
    });
  });
  it("restores timer deadlines rather than restarting the duration", () => {
    const timer = { label: "Work", active: true, end: 120000, remaining: 60 };
    expect(timeLeft(timer, 90000)).toBe(30);
    expect(timeLeft(timer, 130000)).toBe(0);
    expect(timeLeft({ ...timer, active: false }, 130000)).toBe(60);
    expect(timeLabel(125)).toBe("02:05");
  });
  it("adds a restrictive CSP before all user code and escapes closing scripts", () => {
    const doc = sandboxDocument(
      "<h1>Safe</h1>",
      "body{color:red}",
      "console.log('</script>')",
    );
    expect(doc.indexOf("Content-Security-Policy")).toBeLessThan(
      doc.indexOf("<h1>"),
    );
    expect(doc).toContain("connect-src 'none'");
    expect(doc).toContain("form-action 'none'");
    expect(doc).toContain("base-uri 'none'");
    expect(doc).toContain("<\\/script>");
  });
});

it("keeps uninstalled optional apps removed after the version-three migration", () => {
  const current = useOS.getInitialState();
  const installed = current.installed.filter((a) => a !== "clock");
  const merge = useOS.persist.getOptions().merge!;
  const upgraded = merge(
    { ...current, experienceVersion: 0, installed },
    current,
  ) as typeof current;
  expect(upgraded.installed).toContain("clock");
  const returning = merge(
    { ...current, experienceVersion: 3, installed },
    current,
  ) as typeof current;
  expect(returning.installed).not.toContain("clock");
});

it("keeps weather widgets in imported and persisted layouts", () => {
  const weather = { id: "weather-test", kind: "weather", title: "Weather", x: 240, y: 72, w: 204, h: 204, desk: 0 };
  expect(validateExperience({ widgets: [weather] }).widgets[0]).toMatchObject(weather);
  expect(validateExperience({}).widgets.map(w => w.kind)).toEqual(["calendar", "weather", "photo"]);
});

it("upgrades only the untouched legacy widget layout", async () => {
  const old = [
    { id: "time", kind: "clock", title: "Local time", x: 24, y: 86, w: 280, h: 172, desk: 0 },
    { id: "agenda", kind: "calendar", title: "Your day", x: 24, y: 274, w: 280, h: 212, desk: 0 },
  ];
  const migrate = useExperience.persist.getOptions().migrate!;
  expect((await migrate({widgets: old}, 0)).widgets.map(w => w.kind)).toEqual(["calendar", "weather", "photo"]);
  const arranged = [{ ...old[0], x: 80 }, old[1]];
  expect((await migrate({widgets: arranged}, 0)).widgets[0].x).toBe(80);
});
