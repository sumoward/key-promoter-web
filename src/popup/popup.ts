import {
  getAllSites,
  loadState,
  subscribeToStateChanges,
  updateState
} from "../shared/storage.js";
import {
  clampTaperThreshold,
  computeStats,
  isRuleLearned,
  resetAllProgress
} from "../shared/taper.js";
import type { StorageState } from "../shared/types.js";

const globalEnabledEl = document.getElementById("global-enabled") as HTMLInputElement;
const statLearnedEl = document.getElementById("stat-learned") as HTMLElement;
const statSavedEl = document.getElementById("stat-saved") as HTMLElement;
const statRemindersEl = document.getElementById("stat-reminders") as HTMLElement;
const activeRulesCountEl = document.getElementById("active-rules-count") as HTMLElement;
const siteListEl = document.getElementById("site-list") as HTMLUListElement;
const taperInputEl = document.getElementById("taper-threshold") as HTMLInputElement;
const resetBtnEl = document.getElementById("reset-btn") as HTMLButtonElement;
const optionsBtnEl = document.getElementById("options-btn") as HTMLButtonElement;

let confirmResetPending = false;
let confirmResetTimer: ReturnType<typeof setTimeout> | null = null;

function render(state: StorageState): void {
  const sites = getAllSites(state.settings);
  const stats = computeStats(state.progress, sites, state.settings);

  globalEnabledEl.checked = state.settings.enabled;
  statLearnedEl.textContent = String(stats.shortcutsLearned);
  statSavedEl.textContent = String(stats.clicksSaved);
  statRemindersEl.textContent = String(stats.totalReminders);
  activeRulesCountEl.textContent = `${stats.activeRulesCount} rules`;
  taperInputEl.value = String(state.settings.taperThreshold);

  siteListEl.innerHTML = "";
  for (const site of sites) {
    const li = document.createElement("li");
    li.className = "site-item";

    const meta = document.createElement("div");
    meta.className = "site-meta";

    const name = document.createElement("span");
    name.className = "site-name";
    name.textContent = site.builtIn ? site.name : `${site.name} (Custom)`;

    const learnedInSite = site.rules.filter((r) =>
      isRuleLearned(state.progress[r.id], state.settings.taperThreshold)
    ).length;

    const progress = document.createElement("span");
    progress.className = "site-progress";
    progress.textContent = `${learnedInSite}/${site.rules.length} learned`;

    meta.appendChild(name);
    meta.appendChild(progress);

    const toggleLabel = document.createElement("label");
    toggleLabel.className = "switch";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = state.settings.siteEnabled[site.id] !== false;
    checkbox.setAttribute("aria-label", `Enable ${site.name}`);
    checkbox.addEventListener("change", () => {
      void updateState((current) => ({
        ...current,
        settings: {
          ...current.settings,
          siteEnabled: {
            ...current.settings.siteEnabled,
            [site.id]: checkbox.checked
          }
        }
      }));
    });

    const slider = document.createElement("span");
    slider.className = "slider";

    toggleLabel.appendChild(checkbox);
    toggleLabel.appendChild(slider);

    li.appendChild(meta);
    li.appendChild(toggleLabel);
    siteListEl.appendChild(li);
  }
}

globalEnabledEl.addEventListener("change", () => {
  void updateState((current) => ({
    ...current,
    settings: {
      ...current.settings,
      enabled: globalEnabledEl.checked
    }
  }));
});

taperInputEl.addEventListener("change", () => {
  const nextThreshold = clampTaperThreshold(Number(taperInputEl.value));
  taperInputEl.value = String(nextThreshold);
  void updateState((current) => ({
    ...current,
    settings: {
      ...current.settings,
      taperThreshold: nextThreshold
    }
  }));
});

resetBtnEl.addEventListener("click", () => {
  if (!confirmResetPending) {
    confirmResetPending = true;
    resetBtnEl.textContent = "Confirm reset?";
    resetBtnEl.classList.remove("btn-ghost");
    resetBtnEl.classList.add("btn-danger");
    confirmResetTimer = setTimeout(() => {
      confirmResetPending = false;
      resetBtnEl.textContent = "Reset progress";
      resetBtnEl.classList.remove("btn-danger");
      resetBtnEl.classList.add("btn-ghost");
    }, 3500);
    return;
  }

  if (confirmResetTimer) clearTimeout(confirmResetTimer);
  confirmResetPending = false;
  resetBtnEl.textContent = "Reset progress";
  resetBtnEl.classList.remove("btn-danger");
  resetBtnEl.classList.add("btn-ghost");

  void updateState((current) => ({
    ...current,
    progress: resetAllProgress()
  }));
});

optionsBtnEl.addEventListener("click", () => {
  void chrome.runtime.openOptionsPage();
});

async function init(): Promise<void> {
  const initial = await loadState();
  render(initial);
  subscribeToStateChanges(render);
}

void init();
