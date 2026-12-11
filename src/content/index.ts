import { formatShortcut, resolvePlatform } from "../shared/formatter.js";
import {
  findMatchingRule,
  findMatchingSite,
  isEditableTarget,
  ShortcutSequenceMatcher
} from "../shared/matcher.js";
import {
  getAllSites,
  loadState,
  subscribeToStateChanges,
  updateState
} from "../shared/storage.js";
import {
  DEFAULT_STATE,
  markRuleLearned,
  recordRuleClick,
  recordShortcutUsed
} from "../shared/taper.js";
import type { SiteConfig, StorageState } from "../shared/types.js";
import { TOAST_HOST_ID, ToastManager } from "./toast.js";

const CLICK_DEBOUNCE_MS = 400;

let state: StorageState = structuredClone(DEFAULT_STATE);
let activeSite: SiteConfig | null = null;
let lastRuleTrigger: { ruleId: string; at: number } | null = null;

const toastManager = new ToastManager();
const sequenceMatcher = new ShortcutSequenceMatcher(1000);

function refreshActiveSite(): void {
  if (!state.settings.enabled) {
    activeSite = null;
    return;
  }
  const sites = getAllSites(state.settings);
  activeSite = findMatchingSite(
    window.location.hostname,
    sites,
    state.settings.siteEnabled
  );
}

function isInsideToast(event: Event): boolean {
  const path = event.composedPath();
  return path.some(
    (node) => node instanceof HTMLElement && node.id === TOAST_HOST_ID
  );
}

async function handleMarkLearned(ruleId: string): Promise<void> {
  state = await updateState((current) => ({
    ...current,
    progress: markRuleLearned(current.progress, ruleId)
  }));
}

async function handleClick(event: MouseEvent): Promise<void> {
  if (!activeSite || !state.settings.enabled) return;
  if (event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if (isInsideToast(event)) return;

  const pathAndSearch = window.location.pathname + window.location.search;
  const match = findMatchingRule(event.target, activeSite, pathAndSearch);
  if (!match) return;

  const now = Date.now();
  if (
    lastRuleTrigger &&
    lastRuleTrigger.ruleId === match.rule.id &&
    now - lastRuleTrigger.at < CLICK_DEBOUNCE_MS
  ) {
    return;
  }
  lastRuleTrigger = { ruleId: match.rule.id, at: now };

  const threshold = state.settings.taperThreshold;
  let shouldShow = false;
  let shownCount = 0;
  let learned = false;

  state = await updateState((current) => {
    const result = recordRuleClick(
      current.progress,
      match.rule.id,
      current.settings.taperThreshold,
      now
    );
    shouldShow = result.shouldShowToast;
    shownCount = result.ruleProgress.shownCount;
    learned = result.ruleProgress.learned;
    return {
      ...current,
      progress: result.nextProgress
    };
  });

  if (!shouldShow) return;

  const platform = resolvePlatform(state.settings.platformStyle);
  const formatted = formatShortcut(match.rule.keys, platform);

  toastManager.show({
    ruleId: match.rule.id,
    label: match.rule.label,
    formatted,
    shownCount,
    taperThreshold: threshold,
    learned,
    durationMs: state.settings.toastDurationMs,
    position: state.settings.toastPosition,
    onMarkLearned: (id) => {
      void handleMarkLearned(id);
    }
  });
}

async function handleKeydown(event: KeyboardEvent): Promise<void> {
  if (!activeSite || !state.settings.enabled) return;
  if (event.repeat) return;

  // Never inspect typing inside inputs, textareas, or rich-text editors
  // unless a modifier shortcut (Mod/Alt/Ctrl) is pressed.
  const hasModifier = event.metaKey || event.ctrlKey || event.altKey;
  if (!hasModifier && isEditableTarget(event.target)) {
    sequenceMatcher.reset();
    return;
  }

  const platform = resolvePlatform(state.settings.platformStyle);
  const matchedRule = sequenceMatcher.match(event, activeSite.rules, platform);
  if (!matchedRule) return;

  state = await updateState((current) => ({
    ...current,
    progress: recordShortcutUsed(current.progress, matchedRule.id)
  }));
}

async function init(): Promise<void> {
  state = await loadState();
  refreshActiveSite();

  subscribeToStateChanges((next) => {
    state = next;
    refreshActiveSite();
  });

  document.addEventListener("click", (e) => void handleClick(e), true);
  document.addEventListener("keydown", (e) => void handleKeydown(e), true);
}

void init();
