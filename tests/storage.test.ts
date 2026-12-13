import { it, expect, vi } from "vitest";
const pending = vi.hoisted(() => ({
  resolve: () => {},
  writes: [] as string[],
}));
vi.mock("idb-keyval", () => ({
  get: vi.fn(async () => null),
  del: vi.fn(async () => {}),
  set: vi.fn((key: string, value: string) => {
    pending.writes.push(value);
    return new Promise<void>((resolve) => {
      pending.resolve = resolve;
    });
  }),
}));
import { useOS } from "../src/core/store";
it("journals the latest small workspace synchronously until its IndexedDB write completes", async () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) || null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  const storage = useOS.persist.getOptions().storage!;
  const state = {
    ...useOS.getInitialState(),
    notes: [
      {
        id: "new",
        title: "Saved before reload",
        body: "Hello",
        folder: "Personal",
        pinned: false,
        modified: 1,
      },
    ],
  };
  const writing = storage.setItem("pixelos-v1", { state, version: 1 });
  expect(JSON.parse(data.get("pixelos-v1-pending")!).state.notes[0].title).toBe(
    "Saved before reload",
  );
  const reloaded = await storage.getItem("pixelos-v1");
  expect(reloaded?.state.notes[0].title).toBe("Saved before reload");
  await Promise.resolve();
  pending.resolve();
  await writing;
  expect(data.has("pixelos-v1-pending")).toBe(false);
  vi.unstubAllGlobals();
});
