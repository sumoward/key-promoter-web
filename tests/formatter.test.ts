import { describe, expect, it } from "vitest";
import {
  detectPlatform,
  formatKeyToken,
  formatShortcut,
  parseChordTokens,
  resolvePlatform
} from "../src/shared/formatter.js";

describe("shortcut formatter", () => {
  it("detects macOS vs Windows/Linux platforms", () => {
    expect(detectPlatform({ platform: "MacIntel" })).toBe("mac");
    expect(detectPlatform({ userAgentData: { platform: "macOS" } })).toBe("mac");
    expect(detectPlatform({ platform: "Win32" })).toBe("win");
    expect(detectPlatform({ platform: "Linux x86_64" })).toBe("win");
  });

  it("respects explicit platform overrides", () => {
    expect(resolvePlatform("mac", { platform: "Win32" })).toBe("mac");
    expect(resolvePlatform("win", { platform: "MacIntel" })).toBe("win");
    expect(resolvePlatform("auto", { platform: "MacIntel" })).toBe("mac");
  });

  it("parses chord tokens including literal plus", () => {
    expect(parseChordTokens("Mod+Shift+P")).toEqual(["Mod", "Shift", "P"]);
    expect(parseChordTokens("+")).toEqual(["+"]);
    expect(parseChordTokens("Mod++")).toEqual(["Mod", "+"]);
  });

  it("formats OS-aware modifier combos", () => {
    expect(formatKeyToken("Mod", "mac")).toBe("⌘");
    expect(formatKeyToken("Mod", "win")).toBe("Ctrl");
    expect(formatKeyToken("Enter", "mac")).toBe("↵");
    expect(formatKeyToken("Enter", "win")).toBe("Enter");

    expect(formatShortcut(["Mod+K"], "mac")).toEqual({
      steps: [["⌘", "K"]],
      text: "⌘K"
    });
    expect(formatShortcut(["Mod+K"], "win")).toEqual({
      steps: [["Ctrl", "K"]],
      text: "Ctrl+K"
    });
    expect(formatShortcut(["Mod+Shift+M"], "mac")).toEqual({
      steps: [["⌘", "⇧", "M"]],
      text: "⌘⇧M"
    });
    expect(formatShortcut(["Mod+Shift+M"], "win")).toEqual({
      steps: [["Ctrl", "Shift", "M"]],
      text: "Ctrl+Shift+M"
    });
  });

  it("formats multi-key sequences", () => {
    expect(formatShortcut(["G", "I"], "mac")).toEqual({
      steps: [["G"], ["I"]],
      text: "G then I"
    });
    expect(formatShortcut(["G", "I"], "win")).toEqual({
      steps: [["G"], ["I"]],
      text: "G then I"
    });
  });
});
