import { formatShortcut, resolvePlatform } from "../shared/formatter.js";
import {
  getAllSites,
  loadState,
  subscribeToStateChanges,
  updateState
} from "../shared/storage.js";
import {
  clampTaperThreshold,
  computeStats,
  getRuleProgress,
  isRuleLearned,
  markRuleLearned,
  resetAllProgress,
  resetRuleProgress,
  resetSiteProgress
} from "../shared/taper.js";
import type {
  PlatformStyle,
  SiteConfig,
  StorageState,
  ToastPosition
} from "../shared/types.js";
import {
  SAMPLE_CUSTOM_SITES_JSON,
  validateCustomSitesJson
} from "../shared/validation.js";

const statLearnedEl = document.getElementById("stat-learned") as HTMLElement;
const statSavedEl = document.getElementById("stat-saved") as HTMLElement;
const statRemindersEl = document.getElementById("stat-reminders") as HTMLElement;
const statTaperedEl = document.getElementById("stat-tapered") as HTMLElement;

const taperInputEl = document.getElementById("setting-taper") as HTMLInputElement;
const durationInputEl = document.getElementById("setting-duration") as HTMLInputElement;
const positionSelectEl = document.getElementById("setting-position") as HTMLSelectElement;
const platformSelectEl = document.getElementById("setting-platform") as HTMLSelectElement;

const sitesContainerEl = document.getElementById("sites-container") as HTMLElement;
const resetAllBtnEl = document.getElementById("reset-all-btn") as HTMLButtonElement;

const editorEl = document.getElementById("custom-rules-editor") as HTMLTextAreaElement;
const editorStatusEl = document.getElementById("editor-status") as HTMLElement;
const loadSampleBtnEl = document.getElementById("load-sample-btn") as HTMLButtonElement;
const exportJsonBtnEl = document.getElementById("export-json-btn") as HTMLButtonElement;
const saveRulesBtnEl = document.getElementById("save-rules-btn") as HTMLButtonElement;

let editorDirty = false;
let confirmResetAll = false;
let confirmTimer: ReturnType<typeof setTimeout> | null = null;

function setStatus(message: string, kind: "ok" | "err" | ""): void {
  editorStatusEl.textContent = message;
  editorStatusEl.className = kind ? `editor-status ${kind}` : "editor-status";
}

function renderKeycaps(container: HTMLElement, keys: string[], platformStyle: PlatformStyle): void {
  const platform = resolvePlatform(platformStyle);
  const formatted = formatShortcut(keys, platform);
  formatted.steps.forEach((step, idx) => {
    if (idx > 0) {
      const sep = document.createElement("span");
      sep.className = "hint";
      sep.textContent = "then ";
      container.appendChild(sep);
    }
    for (const tok of step) {
      const kbd = document.createElement("kbd");
      kbd.className = "kbd";
      kbd.textContent = tok;
      container.appendChild(kbd);
    }
  });
}

function render(state: StorageState): void {
  const sites = getAllSites(state.settings);
  const stats = computeStats(state.progress, sites, state.settings);

  statLearnedEl.textContent = String(stats.shortcutsLearned);
  statSavedEl.textContent = String(stats.clicksSaved);
  statRemindersEl.textContent = String(stats.totalReminders);
  statTaperedEl.textContent = String(stats.totalTapered);

  taperInputEl.value = String(state.settings.taperThreshold);
  durationInputEl.value = String(state.settings.toastDurationMs);
  positionSelectEl.value = state.settings.toastPosition;
  platformSelectEl.value = state.settings.platformStyle;

  if (!editorDirty) {
    editorEl.value =
      state.settings.customSites.length > 0
        ? JSON.stringify(state.settings.customSites, null, 2)
        : "[]";
  }

  sitesContainerEl.innerHTML = "";
  for (const site of sites) {
    sitesContainerEl.appendChild(renderSiteBlock(site, state));
  }
}

function renderSiteBlock(site: SiteConfig, state: StorageState): HTMLElement {
  const block = document.createElement("div");
  block.className = "site-block";

  const header = document.createElement("div");
  header.className = "site-block-header";

  const titleWrap = document.createElement("div");
  titleWrap.className = "site-block-title";

  const name = document.createElement("strong");
  name.textContent = site.builtIn ? site.name : `${site.name} (Custom)`;

  const hosts = document.createElement("span");
  hosts.className = "site-hosts";
  hosts.textContent = site.hosts.join(", ");

  titleWrap.appendChild(name);
  titleWrap.appendChild(hosts);

  const actions = document.createElement("div");
  actions.className = "site-block-actions";

  const resetSiteBtn = document.createElement("button");
  resetSiteBtn.type = "button";
  resetSiteBtn.className = "btn btn-ghost btn-sm";
  resetSiteBtn.textContent = "Reset site";
  resetSiteBtn.addEventListener("click", () => {
    void updateState((current) => ({
      ...current,
      progress: resetSiteProgress(current.progress, site)
    }));
  });

  const toggle = document.createElement("label");
  toggle.className = "switch";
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
  toggle.appendChild(checkbox);
  toggle.appendChild(slider);

  actions.appendChild(resetSiteBtn);
  actions.appendChild(toggle);

  header.appendChild(titleWrap);
  header.appendChild(actions);
  block.appendChild(header);

  const table = document.createElement("table");
  table.className = "rules-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const heading of ["Action", "Shortcut", "Reminders", "Clicks saved", "Status", ""]) {
    const th = document.createElement("th");
    th.textContent = heading;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (const rule of site.rules) {
    const tr = document.createElement("tr");
    const prog = getRuleProgress(state.progress, rule.id);
    const learned = isRuleLearned(prog, state.settings.taperThreshold);

    const tdLabel = document.createElement("td");
    tdLabel.textContent = rule.label;

    const tdKeys = document.createElement("td");
    renderKeycaps(tdKeys, rule.keys, state.settings.platformStyle);

    const tdShown = document.createElement("td");
    tdShown.textContent = `${prog.shownCount} / ${state.settings.taperThreshold}`;

    const tdSaved = document.createElement("td");
    tdSaved.textContent = String(prog.clicksSaved);

    const tdStatus = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = learned ? "pill pill-learned" : "pill pill-learning";
    pill.textContent = learned ? "Learned" : "Training";
    tdStatus.appendChild(pill);

    const tdAction = document.createElement("td");
    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    actionBtn.className = "btn btn-ghost btn-sm";
    if (learned || prog.shownCount > 0) {
      actionBtn.textContent = "Reset";
      actionBtn.addEventListener("click", () => {
        void updateState((current) => ({
          ...current,
          progress: resetRuleProgress(current.progress, rule.id)
        }));
      });
    } else {
      actionBtn.textContent = "Mark learned";
      actionBtn.addEventListener("click", () => {
        void updateState((current) => ({
          ...current,
          progress: markRuleLearned(current.progress, rule.id)
        }));
      });
    }
    tdAction.appendChild(actionBtn);

    tr.appendChild(tdLabel);
    tr.appendChild(tdKeys);
    tr.appendChild(tdShown);
    tr.appendChild(tdSaved);
    tr.appendChild(tdStatus);
    tr.appendChild(tdAction);
    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  block.appendChild(table);
  return block;
}

taperInputEl.addEventListener("change", () => {
  const val = clampTaperThreshold(Number(taperInputEl.value));
  taperInputEl.value = String(val);
  void updateState((current) => ({
    ...current,
    settings: { ...current.settings, taperThreshold: val }
  }));
});

durationInputEl.addEventListener("change", () => {
  const val = Math.max(1000, Math.min(15000, Math.round(Number(durationInputEl.value) || 3600)));
  durationInputEl.value = String(val);
  void updateState((current) => ({
    ...current,
    settings: { ...current.settings, toastDurationMs: val }
  }));
});

positionSelectEl.addEventListener("change", () => {
  const pos = positionSelectEl.value as ToastPosition;
  void updateState((current) => ({
    ...current,
    settings: { ...current.settings, toastPosition: pos }
  }));
});

platformSelectEl.addEventListener("change", () => {
  const style = platformSelectEl.value as PlatformStyle;
  void updateState((current) => ({
    ...current,
    settings: { ...current.settings, platformStyle: style }
  }));
});

resetAllBtnEl.addEventListener("click", () => {
  if (!confirmResetAll) {
    confirmResetAll = true;
    resetAllBtnEl.textContent = "Click again to confirm reset";
    resetAllBtnEl.classList.remove("btn-ghost");
    resetAllBtnEl.classList.add("btn-danger");
    confirmTimer = setTimeout(() => {
      confirmResetAll = false;
      resetAllBtnEl.textContent = "Reset all progress";
      resetAllBtnEl.classList.remove("btn-danger");
      resetAllBtnEl.classList.add("btn-ghost");
    }, 3500);
    return;
  }

  if (confirmTimer) clearTimeout(confirmTimer);
  confirmResetAll = false;
  resetAllBtnEl.textContent = "Reset all progress";
  resetAllBtnEl.classList.remove("btn-danger");
  resetAllBtnEl.classList.add("btn-ghost");

  void updateState((current) => ({
    ...current,
    progress: resetAllProgress()
  }));
});

editorEl.addEventListener("input", () => {
  editorDirty = true;
  const result = validateCustomSitesJson(editorEl.value);
  if (result.ok) {
    const ruleTotal = result.sites.reduce((sum, s) => sum + s.rules.length, 0);
    setStatus(`Valid JSON (${result.sites.length} custom site(s), ${ruleTotal} rule(s)).`, "ok");
  } else {
    setStatus(result.errors[0], "err");
  }
});

loadSampleBtnEl.addEventListener("click", () => {
  editorDirty = true;
  editorEl.value = SAMPLE_CUSTOM_SITES_JSON;
  setStatus("Loaded Slack example. Click Save custom rules to activate.", "ok");
});

exportJsonBtnEl.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(editorEl.value);
    setStatus("Copied custom rules JSON to clipboard.", "ok");
  } catch {
    setStatus("Could not access clipboard; copy directly from the editor.", "err");
  }
});

saveRulesBtnEl.addEventListener("click", async () => {
  const result = validateCustomSitesJson(editorEl.value);
  if (!result.ok) {
    setStatus(result.errors.join(" "), "err");
    return;
  }

  // Request optional permissions only for the custom hosts the user configured
  const customOrigins = Array.from(
    new Set(
      result.sites.flatMap((site) =>
        site.hosts.map((host) => `*://${host.trim().toLowerCase()}/*`)
      )
    )
  );

  if (customOrigins.length > 0 && chrome.permissions?.request) {
    try {
      await chrome.permissions.request({
        permissions: ["scripting"],
        origins: customOrigins
      });
    } catch {
      // Rules still save even if user declines optional host permissions.
    }
  }

  await updateState((current) => ({
    ...current,
    settings: {
      ...current.settings,
      customSites: result.sites
    }
  }));

  editorDirty = false;
  try {
    await chrome.runtime.sendMessage({ type: "SYNC_CUSTOM_SCRIPTS" });
  } catch {
    // Service worker may be asleep or running outside Chrome extension context.
  }

  const ruleTotal = result.sites.reduce((sum, s) => sum + s.rules.length, 0);
  setStatus(`Saved ${result.sites.length} custom site(s) with ${ruleTotal} rule(s).`, "ok");
});

async function init(): Promise<void> {
  const initial = await loadState();
  render(initial);
  subscribeToStateChanges(render);
}

void init();
