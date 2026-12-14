# Key Promoter Web

[![CI](https://github.com/sumoward/key-promoter-web/actions/workflows/ci.yml/badge.svg)](https://github.com/sumoward/key-promoter-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4.svg)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/sumoward)

A Manifest V3 Chrome extension that detects mouse clicks on UI buttons in keyboard-rich web apps (**Gmail**, **GitHub**, **Linear**, **Notion**, and custom sites) and shows a sleek, tapering toast with the native keyboard shortcut. Inspired by [Omarkey](https://github.com/0d4vid/omarkey) and Omarchy Key Promoter.

![Key Promoter Web Popup](store/assets/01-popup.png)

## Features

- **Click-to-shortcut detection**: Built-in shortcut maps for Gmail, GitHub, Linear, and Notion, plus an extensible JSON rule format for custom sites and CSS selectors.
- **Tapering Shadow DOM toast**: Displays OS-aware keycaps (`⌘` / `⌥` / `⇧` on macOS, `Ctrl` / `Alt` / `Shift` on Windows/Linux), sequences (`G then I`), and automatically tapers off after *N* reminders per shortcut (default: 3). Includes one-click "Got it" muting and hover-to-pause.
- **Popup & Options UI**: Per-site enable/disable toggles, progress stats (**Shortcuts learned**, **Clicks saved**, **Reminders shown**), configurable taper threshold, toast position/duration, per-rule or global reset, and a validated custom JSON rule editor.
- **Manifest V3 & Privacy-first**: Minimal permissions (`storage` only at install; optional `scripting` + host permissions only when adding custom sites), strict CSP, and zero external network calls.

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Load in Chrome

1. Run `npm run build` to generate `dist/`.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the `dist/` directory.

## Custom Rules JSON Format

Open the extension's **Options & Rules** page to add custom sites:

```json
[
  {
    "id": "slack",
    "name": "Slack",
    "hosts": ["app.slack.com"],
    "rules": [
      {
        "id": "slack:quick-switcher",
        "label": "Quick switcher",
        "keys": ["Mod+K"],
        "selectors": ["button[data-qa=\"top_nav_search\"]"]
      }
    ]
  }
]
```

- `keys`: Array of sequential chords (`["G", "I"]` renders `G then I`). Use `Mod` for OS-aware `⌘` / `Ctrl`.
- `textMatch` *(optional)*: Case-insensitive substring or `/regex/i` matched against `aria-label`, `title`, `data-tooltip`, or text content.
- `urlPattern` *(optional)*: Regex matched against `location.pathname + location.search`.

## Chrome Web Store Packaging

```bash
npm run package:store
```

Outputs a validated Chrome Web Store ZIP under `release/`. Store listing copy, privacy answers, and 1280×800 screenshots live in [`store/`](store/). See [`PRIVACY.md`](PRIVACY.md) and [`LICENSE`](LICENSE).

## Documentation

- [Wiki](https://github.com/sumoward/key-promoter-web/wiki) — [Home](https://github.com/sumoward/key-promoter-web/wiki/Home), [Setup and Build](https://github.com/sumoward/key-promoter-web/wiki/Setup-and-Build), [Architecture](https://github.com/sumoward/key-promoter-web/wiki/Architecture), [Usage and FAQ](https://github.com/sumoward/key-promoter-web/wiki/Usage-and-FAQ)
- [AI & Agent Lessons Learned](https://github.com/sumoward/key-promoter-web/wiki/AI-Lessons-Learned)
- Part of Brian Ward's open learning lab at [sumoward.github.io](https://sumoward.github.io).

## Contributing & security

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Bug reports and feature requests: please use the issue templates.

## Licence

[MIT](LICENSE) © Brian Ward.
