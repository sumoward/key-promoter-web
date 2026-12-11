import { parseChordTokens } from "./formatter.js";
import type { Platform, ShortcutRule, SiteConfig } from "./types.js";

export function hostMatches(hostname: string, pattern: string): boolean {
  const host = hostname.trim().toLowerCase();
  const pat = pattern.trim().toLowerCase();
  if (!host || !pat) return false;
  if (pat === host) return true;
  if (pat.startsWith("*.")) {
    const base = pat.slice(2);
    return host === base || host.endsWith(`.${base}`);
  }
  return false;
}

export function isSiteEnabled(
  siteId: string,
  siteEnabled: Record<string, boolean>
): boolean {
  return siteEnabled[siteId] !== false;
}

export function findMatchingSite(
  hostname: string,
  sites: SiteConfig[],
  siteEnabled: Record<string, boolean>
): SiteConfig | null {
  for (const site of sites) {
    if (!isSiteEnabled(site.id, siteEnabled)) continue;
    if (site.hosts.some((h) => hostMatches(hostname, h))) {
      return site;
    }
  }
  return null;
}

export function matchText(element: Element, textMatch: string): boolean {
  const candidates = [
    element.getAttribute("aria-label") ?? "",
    element.getAttribute("title") ?? "",
    element.getAttribute("data-tooltip") ?? "",
    element.textContent?.trim() ?? ""
  ].filter(Boolean);

  if (candidates.length === 0) return false;

  const regexMatch = textMatch.match(/^\/(.+)\/([gimsuy]*)$/);
  if (regexMatch) {
    try {
      const re = new RegExp(regexMatch[1], regexMatch[2]);
      return candidates.some((text) => re.test(text));
    } catch {
      return false;
    }
  }

  const needle = textMatch.toLowerCase();
  return candidates.some((text) => text.toLowerCase().includes(needle));
}

export function matchUrl(pathAndSearch: string, urlPattern?: string): boolean {
  if (!urlPattern) return true;
  try {
    return new RegExp(urlPattern).test(pathAndSearch);
  } catch {
    return false;
  }
}

export function toElement(target: EventTarget | null): Element | null {
  if (!target) return null;
  if (target instanceof Element) return target;
  if (target instanceof Node && target.parentElement) {
    return target.parentElement;
  }
  return null;
}

export interface RuleMatchResult {
  rule: ShortcutRule;
  element: Element;
}

export function findMatchingRule(
  target: EventTarget | null,
  site: SiteConfig,
  pathAndSearch = ""
): RuleMatchResult | null {
  const startEl = toElement(target);
  if (!startEl) return null;

  for (const rule of site.rules) {
    if (!matchUrl(pathAndSearch, rule.urlPattern)) continue;
    for (const selector of rule.selectors) {
      let matchedEl: Element | null = null;
      try {
        matchedEl = startEl.closest(selector);
      } catch {
        // Ignore invalid custom CSS selectors gracefully.
        continue;
      }
      if (!matchedEl) continue;
      if (rule.textMatch && !matchText(matchedEl, rule.textMatch)) {
        continue;
      }
      return { rule, element: matchedEl };
    }
  }

  return null;
}

export function isEditableTarget(target: EventTarget | null): boolean {
  const el = toElement(target);
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") {
    return true;
  }
  if ((el as HTMLElement).isContentEditable) return true;
  if (el.getAttribute("contenteditable") === "true") return true;
  if (el.closest('[contenteditable="true"], [role="textbox"]')) return true;
  return false;
}

export interface KeyboardEventLike {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

export function matchesChord(
  event: KeyboardEventLike,
  chord: string,
  platform: Platform
): boolean {
  const tokens = parseChordTokens(chord);
  if (tokens.length === 0) return false;

  let expectMeta = false;
  let expectCtrl = false;
  let expectAlt = false;
  let expectShift = false;
  let mainKey = "";

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === "mod") {
      if (platform === "mac") expectMeta = true;
      else expectCtrl = true;
    } else if (lower === "meta" || lower === "cmd") {
      expectMeta = true;
    } else if (lower === "ctrl" || lower === "control") {
      expectCtrl = true;
    } else if (lower === "alt" || lower === "option") {
      expectAlt = true;
    } else if (lower === "shift") {
      expectShift = true;
    } else {
      mainKey = token;
    }
  }

  if (!mainKey) return false;
  if (event.metaKey !== expectMeta) return false;
  if (event.ctrlKey !== expectCtrl) return false;
  if (event.altKey !== expectAlt) return false;

  // For shifted symbols like "#" or "/", browsers report shiftKey=true even if Shift wasn't listed.
  const isPunctuationSymbol = mainKey.length === 1 && !/[a-z0-9]/i.test(mainKey);
  if (!isPunctuationSymbol && event.shiftKey !== expectShift) {
    return false;
  }

  const normalizedExpected = mainKey.toLowerCase();
  const normalizedActual = event.key.toLowerCase();
  if (normalizedExpected === "esc") {
    return normalizedActual === "escape";
  }
  if (normalizedExpected === "return") {
    return normalizedActual === "enter";
  }
  if (normalizedExpected === "space") {
    return normalizedActual === " ";
  }
  return normalizedActual === normalizedExpected;
}

/**
 * Tracks multi-key sequences (e.g. ["G", "I"]) within a short timeout window
 * without logging or storing arbitrary text input.
 */
export class ShortcutSequenceMatcher {
  private lastKeyEvent: { event: KeyboardEventLike; at: number } | null = null;
  private readonly sequenceWindowMs: number;

  constructor(sequenceWindowMs = 1000) {
    this.sequenceWindowMs = sequenceWindowMs;
  }

  match(
    event: KeyboardEventLike,
    rules: ShortcutRule[],
    platform: Platform,
    now = Date.now()
  ): ShortcutRule | null {
    // Ignore bare modifier presses
    if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) {
      return null;
    }

    const prev =
      this.lastKeyEvent && now - this.lastKeyEvent.at <= this.sequenceWindowMs
        ? this.lastKeyEvent.event
        : null;

    // Prefer 2-step sequence match first if a previous key is in window
    if (prev) {
      for (const rule of rules) {
        if (
          rule.keys.length === 2 &&
          matchesChord(prev, rule.keys[0], platform) &&
          matchesChord(event, rule.keys[1], platform)
        ) {
          this.lastKeyEvent = null;
          return rule;
        }
      }
    }

    // Check single-step shortcuts
    for (const rule of rules) {
      if (rule.keys.length === 1 && matchesChord(event, rule.keys[0], platform)) {
        this.lastKeyEvent = null;
        return rule;
      }
    }

    // Remember only if this key starts a 2-step sequence in the active site's rules
    const startsSequence = rules.some(
      (r) => r.keys.length === 2 && matchesChord(event, r.keys[0], platform)
    );
    this.lastKeyEvent = startsSequence ? { event, at: now } : null;
    return null;
  }

  reset(): void {
    this.lastKeyEvent = null;
  }
}
