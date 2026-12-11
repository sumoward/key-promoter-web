import type { Platform, PlatformStyle } from "./types.js";

export interface NavigatorLike {
  platform?: string;
  userAgent?: string;
  userAgentData?: { platform?: string };
}

export function detectPlatform(nav?: NavigatorLike): Platform {
  const target = nav ?? (typeof navigator !== "undefined" ? (navigator as NavigatorLike) : undefined);
  if (!target) return "win";
  const raw =
    target.userAgentData?.platform || target.platform || target.userAgent || "";
  return /mac|iphone|ipad|ipod/i.test(raw) ? "mac" : "win";
}

export function resolvePlatform(style: PlatformStyle, nav?: NavigatorLike): Platform {
  if (style === "mac" || style === "win") return style;
  return detectPlatform(nav);
}

const MAC_TOKENS: Record<string, string> = {
  mod: "⌘",
  cmd: "⌘",
  meta: "⌘",
  ctrl: "⌃",
  control: "⌃",
  alt: "⌥",
  option: "⌥",
  shift: "⇧",
  enter: "↵",
  return: "↵",
  backspace: "⌫",
  delete: "⌦",
  escape: "Esc",
  esc: "Esc",
  tab: "⇥",
  space: "Space",
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  plus: "+"
};

const WIN_TOKENS: Record<string, string> = {
  mod: "Ctrl",
  cmd: "Win",
  meta: "Win",
  ctrl: "Ctrl",
  control: "Ctrl",
  alt: "Alt",
  option: "Alt",
  shift: "Shift",
  enter: "Enter",
  return: "Enter",
  backspace: "Backspace",
  delete: "Del",
  escape: "Esc",
  esc: "Esc",
  tab: "Tab",
  space: "Space",
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  plus: "+"
};

export function formatKeyToken(token: string, platform: Platform): string {
  const trimmed = token.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  const table = platform === "mac" ? MAC_TOKENS : WIN_TOKENS;
  if (lower in table) {
    return table[lower];
  }
  if (trimmed.length === 1) {
    return trimmed.toUpperCase();
  }
  return trimmed;
}

export function parseChordTokens(chord: string): string[] {
  const trimmed = chord.trim();
  if (!trimmed) return [];
  if (trimmed === "+") return ["+"];

  const tokens: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "+" && current.length > 0) {
      tokens.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

export interface FormattedShortcut {
  steps: string[][];
  text: string;
}

export function formatShortcut(keys: string[], platform: Platform): FormattedShortcut {
  const steps: string[][] = [];
  const stepTexts: string[] = [];

  for (const chord of keys) {
    const tokens = parseChordTokens(chord)
      .map((t) => formatKeyToken(t, platform))
      .filter(Boolean);
    if (tokens.length === 0) continue;
    steps.push(tokens);
    if (platform === "mac") {
      // Join single-symbol modifiers compactly on macOS (e.g. ⌘K, ⌘⇧M), otherwise "+"
      const allCompact = tokens.slice(0, -1).every((t) => t.length === 1);
      stepTexts.push(allCompact ? tokens.join("") : tokens.join("+"));
    } else {
      stepTexts.push(tokens.join("+"));
    }
  }

  return {
    steps,
    text: stepTexts.join(" then ")
  };
}
