import { BUILT_IN_SITES } from "./builtInRules.js";
import { clampTaperThreshold, DEFAULT_SETTINGS, DEFAULT_STATE } from "./taper.js";
import type { ExtensionSettings, RuleProgress, SiteConfig, StorageState } from "./types.js";

export const STORAGE_KEY = "keyPromoterState";

export interface StorageAdapter {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

export const chromeStorageAdapter: StorageAdapter = {
  async get(key: string): Promise<unknown> {
    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return undefined;
    }
    const result = await chrome.storage.local.get(key);
    return result[key];
  },
  async set(key: string, value: unknown): Promise<void> {
    if (typeof chrome === "undefined" || !chrome.storage?.local) {
      return;
    }
    await chrome.storage.local.set({ [key]: value });
  }
};

export function createMemoryStorageAdapter(initial?: unknown): StorageAdapter {
  const store = new Map<string, unknown>();
  if (initial !== undefined) {
    store.set(STORAGE_KEY, initial);
  }
  return {
    async get(key: string): Promise<unknown> {
      const val = store.get(key);
      return val === undefined ? undefined : structuredClone(val);
    },
    async set(key: string, value: unknown): Promise<void> {
      store.set(key, structuredClone(value));
    }
  };
}

export function normalizeState(raw: unknown): StorageState {
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_STATE);
  }
  const obj = raw as Partial<StorageState>;
  const rawSettings = obj.settings ?? ({} as Partial<ExtensionSettings>);

  const settings: ExtensionSettings = {
    enabled: rawSettings.enabled !== false,
    taperThreshold: clampTaperThreshold(
      rawSettings.taperThreshold ?? DEFAULT_SETTINGS.taperThreshold
    ),
    toastDurationMs:
      typeof rawSettings.toastDurationMs === "number" && rawSettings.toastDurationMs >= 1000
        ? Math.min(15000, Math.round(rawSettings.toastDurationMs))
        : DEFAULT_SETTINGS.toastDurationMs,
    toastPosition:
      rawSettings.toastPosition === "bottom-left" ||
      rawSettings.toastPosition === "top-right" ||
      rawSettings.toastPosition === "top-left"
        ? rawSettings.toastPosition
        : "bottom-right",
    platformStyle:
      rawSettings.platformStyle === "mac" || rawSettings.platformStyle === "win"
        ? rawSettings.platformStyle
        : "auto",
    siteEnabled: {
      ...DEFAULT_SETTINGS.siteEnabled,
      ...(rawSettings.siteEnabled ?? {})
    },
    customSites: Array.isArray(rawSettings.customSites) ? rawSettings.customSites : []
  };

  const progress: Record<string, RuleProgress> =
    obj.progress && typeof obj.progress === "object" ? { ...obj.progress } : {};

  return { settings, progress };
}

export function getAllSites(settings: ExtensionSettings): SiteConfig[] {
  return [...BUILT_IN_SITES, ...settings.customSites];
}

export async function loadState(
  adapter: StorageAdapter = chromeStorageAdapter
): Promise<StorageState> {
  const raw = await adapter.get(STORAGE_KEY);
  return normalizeState(raw);
}

export async function saveState(
  state: StorageState,
  adapter: StorageAdapter = chromeStorageAdapter
): Promise<StorageState> {
  const normalized = normalizeState(state);
  await adapter.set(STORAGE_KEY, normalized);
  return normalized;
}

export async function updateState(
  updater: (current: StorageState) => StorageState,
  adapter: StorageAdapter = chromeStorageAdapter
): Promise<StorageState> {
  const current = await loadState(adapter);
  const next = normalizeState(updater(current));
  await adapter.set(STORAGE_KEY, next);
  return next;
}

export function subscribeToStateChanges(
  listener: (state: StorageState) => void
): () => void {
  if (typeof chrome === "undefined" || !chrome.storage?.onChanged) {
    return () => {};
  }
  const handler = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string
  ) => {
    if (areaName !== "local" || !changes[STORAGE_KEY]) return;
    listener(normalizeState(changes[STORAGE_KEY].newValue));
  };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}
