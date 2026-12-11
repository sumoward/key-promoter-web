import { loadState, saveState } from "../shared/storage.js";
import type { SiteConfig } from "../shared/types.js";

const CUSTOM_SCRIPT_ID = "key-promoter-custom-sites";

function hostToMatchPattern(host: string): string {
  const clean = host.trim().toLowerCase();
  if (clean.startsWith("*.")) {
    return `*://${clean}/*`;
  }
  return `*://${clean}/*`;
}

async function syncCustomContentScripts(customSites: SiteConfig[]): Promise<void> {
  if (!chrome.scripting?.registerContentScripts) return;

  const hasPermission = await chrome.permissions.contains({
    permissions: ["scripting"]
  });
  if (!hasPermission) return;

  try {
    await chrome.scripting.unregisterContentScripts({ ids: [CUSTOM_SCRIPT_ID] });
  } catch {
    // Not previously registered.
  }

  const matches = Array.from(
    new Set(customSites.flatMap((site) => site.hosts.map(hostToMatchPattern)))
  );

  if (matches.length === 0) return;

  try {
    await chrome.scripting.registerContentScripts([
      {
        id: CUSTOM_SCRIPT_ID,
        matches,
        js: ["content.js"],
        runAt: "document_idle",
        persistAcrossSessions: true
      }
    ]);
  } catch {
    // Host permissions may not yet be granted for all custom patterns.
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const state = await loadState();
  await saveState(state);
  await syncCustomContentScripts(state.settings.customSites);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "SYNC_CUSTOM_SCRIPTS") {
    void loadState()
      .then((state) => syncCustomContentScripts(state.settings.customSites))
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  return false;
});
