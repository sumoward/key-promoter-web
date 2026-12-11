import type {
  ExtensionSettings,
  ProgressStats,
  RuleProgress,
  SiteConfig,
  StorageState
} from "./types.js";

export const DEFAULT_TAPER_THRESHOLD = 3;
export const MIN_TAPER_THRESHOLD = 1;
export const MAX_TAPER_THRESHOLD = 10;

export const DEFAULT_SETTINGS: ExtensionSettings = {
  enabled: true,
  taperThreshold: DEFAULT_TAPER_THRESHOLD,
  toastDurationMs: 3600,
  toastPosition: "bottom-right",
  platformStyle: "auto",
  siteEnabled: {
    gmail: true,
    github: true,
    linear: true,
    notion: true
  },
  customSites: []
};

export const DEFAULT_STATE: StorageState = {
  settings: DEFAULT_SETTINGS,
  progress: {}
};

export function clampTaperThreshold(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_TAPER_THRESHOLD;
  return Math.max(
    MIN_TAPER_THRESHOLD,
    Math.min(MAX_TAPER_THRESHOLD, Math.round(value))
  );
}

export function createEmptyRuleProgress(): RuleProgress {
  return {
    shownCount: 0,
    taperedCount: 0,
    clicksSaved: 0,
    learned: false,
    lastTriggeredAt: 0
  };
}

export function getRuleProgress(
  progressMap: Record<string, RuleProgress>,
  ruleId: string
): RuleProgress {
  return progressMap[ruleId] ?? createEmptyRuleProgress();
}

export function isRuleLearned(
  progress: RuleProgress | undefined,
  taperThreshold: number
): boolean {
  if (!progress) return false;
  return progress.learned || progress.shownCount >= taperThreshold;
}

export interface ClickTransitionResult {
  shouldShowToast: boolean;
  nextProgress: Record<string, RuleProgress>;
  ruleProgress: RuleProgress;
  remainingReminders: number;
}

export function recordRuleClick(
  progressMap: Record<string, RuleProgress>,
  ruleId: string,
  taperThreshold: number,
  now = Date.now()
): ClickTransitionResult {
  const threshold = clampTaperThreshold(taperThreshold);
  const current = getRuleProgress(progressMap, ruleId);

  if (isRuleLearned(current, threshold)) {
    const updated: RuleProgress = {
      ...current,
      learned: true,
      taperedCount: current.taperedCount + 1,
      lastTriggeredAt: now
    };
    return {
      shouldShowToast: false,
      nextProgress: { ...progressMap, [ruleId]: updated },
      ruleProgress: updated,
      remainingReminders: 0
    };
  }

  const nextShown = current.shownCount + 1;
  const nowLearned = nextShown >= threshold;
  const updated: RuleProgress = {
    ...current,
    shownCount: nextShown,
    learned: nowLearned,
    lastTriggeredAt: now
  };

  return {
    shouldShowToast: true,
    nextProgress: { ...progressMap, [ruleId]: updated },
    ruleProgress: updated,
    remainingReminders: Math.max(0, threshold - nextShown)
  };
}

export function markRuleLearned(
  progressMap: Record<string, RuleProgress>,
  ruleId: string,
  now = Date.now()
): Record<string, RuleProgress> {
  const current = getRuleProgress(progressMap, ruleId);
  return {
    ...progressMap,
    [ruleId]: {
      ...current,
      learned: true,
      lastTriggeredAt: now
    }
  };
}

export function recordShortcutUsed(
  progressMap: Record<string, RuleProgress>,
  ruleId: string,
  now = Date.now()
): Record<string, RuleProgress> {
  const current = getRuleProgress(progressMap, ruleId);
  return {
    ...progressMap,
    [ruleId]: {
      ...current,
      clicksSaved: current.clicksSaved + 1,
      lastTriggeredAt: now
    }
  };
}

export function resetRuleProgress(
  progressMap: Record<string, RuleProgress>,
  ruleId: string
): Record<string, RuleProgress> {
  const next = { ...progressMap };
  delete next[ruleId];
  return next;
}

export function resetSiteProgress(
  progressMap: Record<string, RuleProgress>,
  site: SiteConfig
): Record<string, RuleProgress> {
  const ruleIds = new Set(site.rules.map((r) => r.id));
  const next: Record<string, RuleProgress> = {};
  for (const [id, entry] of Object.entries(progressMap)) {
    if (!ruleIds.has(id)) {
      next[id] = entry;
    }
  }
  return next;
}

export function resetAllProgress(): Record<string, RuleProgress> {
  return {};
}

export function computeStats(
  progressMap: Record<string, RuleProgress>,
  sites: SiteConfig[],
  settings: ExtensionSettings
): ProgressStats {
  const threshold = clampTaperThreshold(settings.taperThreshold);
  let shortcutsLearned = 0;
  let clicksSaved = 0;
  let totalReminders = 0;
  let totalTapered = 0;
  let activeRulesCount = 0;

  const countedRuleIds = new Set<string>();

  for (const site of sites) {
    const enabled = settings.siteEnabled[site.id] !== false;
    if (enabled) {
      activeRulesCount += site.rules.length;
    }
    for (const rule of site.rules) {
      countedRuleIds.add(rule.id);
      const entry = progressMap[rule.id];
      if (!entry) continue;
      if (isRuleLearned(entry, threshold)) shortcutsLearned += 1;
      clicksSaved += entry.clicksSaved;
      totalReminders += entry.shownCount;
      totalTapered += entry.taperedCount;
    }
  }

  // Also count any historical progress entries from removed custom rules
  for (const [id, entry] of Object.entries(progressMap)) {
    if (countedRuleIds.has(id)) continue;
    if (isRuleLearned(entry, threshold)) shortcutsLearned += 1;
    clicksSaved += entry.clicksSaved;
    totalReminders += entry.shownCount;
    totalTapered += entry.taperedCount;
  }

  return {
    shortcutsLearned,
    clicksSaved,
    totalReminders,
    totalTapered,
    activeRulesCount
  };
}
