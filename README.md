# Key Promoter Web

[![CI](https://github.com/sumoward/key-promoter-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/sumoward/key-promoter-web/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4.svg)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)

Manifest V3 Chrome extension that detects clicks in Gmail, GitHub, Linear, Notion, and custom sites and shows tapering keyboard shortcut reminders.

> **Branch / status note:** This `master` branch is the initial placeholder (originally just a one-line README). The full extension implementation — source, tests, CI, store assets, `PRIVACY.md`, and `LICENSE` — lives on the [`main`](https://github.com/sumoward/key-promoter-web/tree/main) branch. Documentation below summarises that implementation from the project wiki; check out `main` to build or run it.

![Key Promoter Web popup](https://raw.githubusercontent.com/sumoward/key-promoter-web/main/store/assets/01-popup.png)

_Screenshot from `store/assets/` on the `main` branch._

## About

A Manifest V3 Chrome extension (TypeScript and esbuild) that detects mouse clicks on UI buttons in keyboard-rich web apps (**Gmail**, **GitHub**, **Linear**, **Notion**, and custom sites) and shows a tapering Shadow DOM toast with the native keyboard shortcut. Inspired by Omarkey and Omarchy Key Promoter, with minimal permissions and zero external network calls.

Part of Brian Ward's open learning lab at [sumoward.github.io](https://sumoward.github.io).

## Features

- Built-in shortcut maps for Gmail, GitHub, Linear, and Notion, plus user-defined custom JSON rules (CSS selectors, optional `textMatch`, optional `urlPattern`).
- OS-aware keycaps (`⌘`/`⌥`/`⇧` on macOS, `Ctrl`/`Alt`/`Shift` on Windows/Linux), including sequential chords such as `G then I`, rendered in an isolated Shadow DOM toast.
- Reminders taper off automatically after *N* nudges per shortcut (default 3), or immediately via **Got it**; the popup tracks shortcuts learned, clicks saved, and reminders shown.

## Install / build (from `main`)

Prerequisites: Node.js, npm, and Google Chrome (Manifest V3).

```bash
git checkout main
npm install
npm run typecheck
npm test
npm run build
```

Then load unpacked in Chrome:

1. Run `npm run build` to generate `dist/`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` directory.

## Usage

Visit Gmail, GitHub, Linear, or Notion and click a UI button (for example Compose, New Issue, or Search) to see the shortcut toast. Use the toolbar popup to toggle sites and view stats, or **Options & Rules** to add custom sites and reset stats.

## Privacy

Only the `storage` permission is requested at install; `scripting` and per-site host permissions are requested only if you add custom sites. Strict CSP, zero external network calls, and all matching and stats stay local in Chrome (see `PRIVACY.md` on the `main` branch).

## Documentation

- [Wiki](https://github.com/sumoward/key-promoter-web/wiki) — [Home](https://github.com/sumoward/key-promoter-web/wiki/Home), [Setup and Build](https://github.com/sumoward/key-promoter-web/wiki/Setup-and-Build), [Architecture](https://github.com/sumoward/key-promoter-web/wiki/Architecture), [Usage and FAQ](https://github.com/sumoward/key-promoter-web/wiki/Usage-and-FAQ)
- [AI & Agent Lessons Learned](https://github.com/sumoward/key-promoter-web/wiki/AI-Lessons-Learned)
- [Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [Code of Conduct](CODE_OF_CONDUCT.md)

## Licence

[MIT](LICENSE) © Brian Ward.
