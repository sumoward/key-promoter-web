# Privacy Policy — Key Promoter Web

Key Promoter Web is **100% local and offline**: it makes zero external network requests, collects no analytics or telemetry, and never leaves your browser.

## How Your Data Is Handled

- **Settings & progress stats:** Per-site toggles, taper threshold, custom JSON rules, and shortcut-learning counters are stored locally in `chrome.storage.local` on your browser profile.
- **Page interaction:** On enabled sites (Gmail, GitHub, Linear, Notion, or custom sites you explicitly add), the content script listens for mouse clicks on matching UI buttons solely to display the corresponding keyboard shortcut toast inside an isolated Shadow DOM container.
- **Permissions:** Install-time permissions are minimal (`storage` only). Optional `scripting` and host permissions are requested only if you add custom sites in Options.
- **Zero tracking:** No third-party servers, accounts, ads, or trackers exist.
