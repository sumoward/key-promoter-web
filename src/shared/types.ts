export type Platform = "mac" | "win";

export type PlatformStyle = "auto" | Platform;

export type ToastPosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left";

export interface ShortcutRule {
  id: string;
  label: string;
  /**
   * Sequence of key chords. Each entry is pressed in order.
   * Modifiers within a chord are joined with "+": e.g. ["Mod+K"], ["G", "I"], ["Shift+#"].
   */
  keys: string[];
  /** CSS selectors checked via element.closest(selector). */
  selectors: string[];
  /**
   * Optional match against aria-label, title, data-tooltip, or textContent.
   * Prefix and suffix with "/" for regex (e.g. "/^archive$/i"), otherwise case-insensitive substring.
   */
  textMatch?: string;
  /** Optional regex string matched against location.pathname + location.search. */
  urlPattern?: string;
}

export interface SiteConfig {
  id: string;
  name: string;
  hosts: string[];
  builtIn?: boolean;
  rules: ShortcutRule[];
}

export interface RuleProgress {
  shownCount: number;
  taperedCount: number;
  clicksSaved: number;
  learned: boolean;
  lastTriggeredAt: number;
}

export interface ExtensionSettings {
  enabled: boolean;
  taperThreshold: number;
  toastDurationMs: number;
  toastPosition: ToastPosition;
  platformStyle: PlatformStyle;
  siteEnabled: Record<string, boolean>;
  customSites: SiteConfig[];
}

export interface StorageState {
  settings: ExtensionSettings;
  progress: Record<string, RuleProgress>;
}

export interface ProgressStats {
  shortcutsLearned: number;
  clicksSaved: number;
  totalReminders: number;
  totalTapered: number;
  activeRulesCount: number;
}
