# Chrome Web Store Privacy Practices — Key Promoter Web

## Single Purpose Statement
Detect mouse clicks on supported web-app buttons (Gmail, GitHub, Linear, Notion, and user-configured sites) and show a tapering toast displaying the native keyboard shortcut to help users learn shortcuts.

## Permission Justifications
- **`storage`**: Stores per-site enable/disable toggles, taper threshold, toast preferences, shortcut-learning counters, and user-defined custom site rules locally in `chrome.storage.local`.
- **Optional `scripting` and optional host permissions**: Requested only when a user adds a custom site rule in the Options page so the content script can run on that user-chosen domain.

## Remote Code
No. All extension code is bundled locally in the submitted package.

## Data Usage Disclosures
- **User data collected by the developer**: None. The extension makes zero network requests and stores all state locally in `chrome.storage.local`.
- **Privacy Policy URL**: https://github.com/sumoward/key-promoter-web/blob/main/PRIVACY.md
