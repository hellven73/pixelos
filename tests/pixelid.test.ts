import { describe, it, expect, vi } from "vitest";
import { useOS, defaults, seedFiles } from "../src/core/store";
vi.stubGlobal("innerWidth", 1366);
vi.stubGlobal("innerHeight", 900);
describe("PixelID workspace upgrade", () => {
  it("adds the account launcher without discarding existing local data", () => {
    const current = useOS.getInitialState();
    const persisted = {
      ...current,
      files: structuredClone(seedFiles),
      settings: { ...defaults, name: "Existing user", wallpaper: "midnight" },
      notes: [
        {
          id: "private-note",
          title: "Keep me",
          body: "Private local data",
          folder: "Personal",
          pinned: false,
          modified: 1,
        },
      ],
      installed: current.installed.filter((id) => id !== "pixelid"),
      flowAdded: true,
    };
    const merged = useOS.persist.getOptions().merge!(
      persisted,
      current,
    ) as typeof current;
    expect(merged.installed).toContain("pixelid");
    expect(merged.installed).toContain("study");
    expect(merged.settings.name).toBe("Existing user");
    expect(merged.settings.wallpaper).toBe("midnight");
    expect(merged.notes[0].body).toBe("Private local data");
    expect(merged.files).toEqual(persisted.files);
  });
});
