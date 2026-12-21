import { describe, expect, it } from "vitest";
import { parsePixelCommand, wakeCommand } from "../src/core/assistantCommands";
describe("PixelAI system commands", () => {
  it("requires the actual wake phrase at the beginning, not background conversation", () => {
    expect(wakeCommand("Hey Pixel, open notes")).toBe("open notes");
    expect(wakeCommand("hey pixel")).toBe("");
    expect(wakeCommand("I said hey pixel")).toBeNull();
    expect(wakeCommand("hey pixels")).toBeNull();
  });
  it("maps explicit supported commands", () => {
    expect(parsePixelCommand("Hey Pixel, open Pixel Chess")).toEqual({kind:"open", app:"pixelchess"});
    expect(parsePixelCommand("Hey Pixel, open PixelCalc")).toEqual({kind:"open", app:"pixelcalc"});
    expect(parsePixelCommand("Set a timer for 5 minutes")).toEqual({kind:"timer", seconds:300});
    expect(parsePixelCommand("Switch to dark mode")).toEqual({kind:"theme",theme:"dark"});
    expect(parsePixelCommand("Turn off focus")).toEqual({kind:"focus",enabled:false});
    expect(parsePixelCommand("Calculate 12 * 8")).toEqual({kind:"math",expression:"12 * 8"});
  });
  it("rejects arbitrary code, URLs, destructive operations and invalid timers", () => {
    for (const command of ["open https://example.com", "open constructor", "delete all files", "set a timer for 0 seconds", "set a timer for 25 hours", "calculate alert(1)"])
      expect(parsePixelCommand(command)).toEqual({kind:"unknown"});
  });
});
