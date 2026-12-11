import { describe, expect, it } from "vitest";
import { BUILT_IN_SITES } from "../src/shared/builtInRules.js";
import {
  createMemoryStorageAdapter,
  loadState,
  normalizeState,
  saveState,
  updateState
} from "../src/shared/storage.js";
import {
  clampTaperThreshold,
  computeStats,
  DEFAULT_SETTINGS,
  isRuleLearned,
  markRuleLearned,
  recordRuleClick,
  recordShortcutUsed,
  resetAllProgress,
  resetRuleProgress,
  resetSiteProgress
} from "../src/shared/taper.js";
import type { RuleProgress } from "../src/shared/types.js";

describe("taper logic", () => {
  it("clamps taper threshold to [1, 10]", () => {
    expect(clampTaperThreshold(0)).toBe(1);
    expect(clampTaperThreshold(25)).toBe(10);
    expect(clampTaperThreshold(3.6)).toBe(4);
    expect(clampTaperThreshold(Number.NaN)).toBe(3);
  });

  it("shows toast up to N times and tapers off afterwards", () => {
    let progress: Record<string, RuleProgress> = {};

    const r1 = recordRuleClick(progress, "gmail:compose", 3, 100);
    expect(r1.shouldShowToast).toBe(true);
    expect(r1.ruleProgress.shownCount).toBe(1);
    expect(r1.ruleProgress.learned).toBe(false);
    expect(r1.remainingReminders).toBe(2);
    progress = r1.nextProgress;

    const r2 = recordRuleClick(progress, "gmail:compose", 3, 200);
    expect(r2.shouldShowToast).toBe(true);
    expect(r2.ruleProgress.shownCount).toBe(2);
    expect(r2.ruleProgress.learned).toBe(false);
    expect(r2.remainingReminders).toBe(1);
    progress = r2.nextProgress;

    const r3 = recordRuleClick(progress, "gmail:compose", 3, 300);
    expect(r3.shouldShowToast).toBe(true);
    expect(r3.ruleProgress.shownCount).toBe(3);
    expect(r3.ruleProgress.learned).toBe(true);
    expect(r3.remainingReminders).toBe(0);
    progress = r3.nextProgress;

    // 4th click is tapered off silently
    const r4 = recordRuleClick(progress, "gmail:compose", 3, 400);
    expect(r4.shouldShowToast).toBe(false);
    expect(r4.ruleProgress.shownCount).toBe(3);
    expect(r4.ruleProgress.taperedCount).toBe(1);
    expect(isRuleLearned(r4.ruleProgress, 3)).toBe(true);
  });

  it("supports immediate markRuleLearned and shortcut usage stats", () => {
    let progress = markRuleLearned({}, "github:command-palette", 500);
    const click = recordRuleClick(progress, "github:command-palette", 3, 600);
    expect(click.shouldShowToast).toBe(false);
    expect(click.ruleProgress.taperedCount).toBe(1);

    progress = recordShortcutUsed(click.nextProgress, "github:command-palette", 700);
    progress = recordShortcutUsed(progress, "github:command-palette", 800);

    const stats = computeStats(progress, BUILT_IN_SITES, DEFAULT_SETTINGS);
    expect(stats.shortcutsLearned).toBe(1);
    expect(stats.clicksSaved).toBe(2);
    expect(stats.totalTapered).toBe(1);
    expect(stats.totalReminders).toBe(0);
  });

  it("resets individual rule, site, or all progress", () => {
    let progress = recordRuleClick({}, "gmail:compose", 3).nextProgress;
    progress = recordRuleClick(progress, "gmail:archive", 3).nextProgress;
    progress = recordRuleClick(progress, "github:search", 3).nextProgress;

    progress = resetRuleProgress(progress, "gmail:compose");
    expect(progress["gmail:compose"]).toBeUndefined();
    expect(progress["gmail:archive"]).toBeDefined();

    const gmail = BUILT_IN_SITES.find((s) => s.id === "gmail")!;
    progress = resetSiteProgress(progress, gmail);
    expect(progress["gmail:archive"]).toBeUndefined();
    expect(progress["github:search"]).toBeDefined();

    expect(resetAllProgress()).toEqual({});
  });
});

describe("storage persistence and normalization", () => {
  it("loads defaults and persists updates via StorageAdapter", async () => {
    const adapter = createMemoryStorageAdapter();
    const initial = await loadState(adapter);
    expect(initial.settings.taperThreshold).toBe(3);
    expect(initial.settings.enabled).toBe(true);

    const updated = await updateState(
      (state) => ({
        ...state,
        settings: { ...state.settings, taperThreshold: 5 },
        progress: recordRuleClick(state.progress, "linear:new-issue", 5, 123).nextProgress
      }),
      adapter
    );

    expect(updated.settings.taperThreshold).toBe(5);
    const reloaded = await loadState(adapter);
    expect(reloaded.settings.taperThreshold).toBe(5);
    expect(reloaded.progress["linear:new-issue"].shownCount).toBe(1);
  });

  it("normalizes corrupted or partial storage values safely", async () => {
    const adapter = createMemoryStorageAdapter();
    const normalized = normalizeState({
      settings: { taperThreshold: 999, toastDurationMs: 50, toastPosition: "invalid" }
    });
    expect(normalized.settings.taperThreshold).toBe(10);
    expect(normalized.settings.toastDurationMs).toBe(DEFAULT_SETTINGS.toastDurationMs);
    expect(normalized.settings.toastPosition).toBe("bottom-right");

    await saveState(normalized, adapter);
    const loaded = await loadState(adapter);
    expect(loaded.settings.taperThreshold).toBe(10);
  });
});
