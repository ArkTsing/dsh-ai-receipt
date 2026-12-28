# AI receipts · dsh-ai-receipt

[![Repository](https://img.shields.io/badge/GitHub-ArkTsing%2Fdsh--ai--receipt-181717?logo=github)](https://github.com/ArkTsing/dsh-ai-receipt)
[![DSH](https://img.shields.io/badge/DSH-0.3%20%7C%200.4-4d6bfe)](COMPATIBILITY.md)
[![License](https://img.shields.io/badge/license-MITNC--1.0-orange)](LICENSE)

[简体中文](README.md) · [Compatibility](COMPATIBILITY.md) · [Changelog](CHANGELOG.md) · [Issues](https://github.com/ArkTsing/dsh-ai-receipt/issues)

![AI receipt preview](docs/preview.svg)

Turn real token usage from DeepSeek Harness conversations into a tactile thermal-paper receipt. Print automatically when a turn finishes, a session closes, DSH exits, or manually at any time. Paper, copy, visible fields, triggers, output folders, and model prices are editable in the UI, with a master switch.

## Highlights

- **Real usage only** — reads provider-reported usage and model provenance from committed `session/event` data. Prompts, replies, thinking, tool arguments, and credentials never enter the receipt.
- **Automatic and manual** — print after every turn, optionally on session close, as an exit summary when DSH closes, or instantly from the conversation header.
- **Configurable ticket number** — session-code preset (`AI_date_session_T1_XXXX`) or workspace-name preset (`AI_date_workspace_T1_XXXX`).
- **Clear accounting** — separate input, output, cache read, cache write, and a derived cache-hit percentage; the default total includes cached tokens.
- **Timing** — optional billing period and per-turn task/time timeline.
- **Thermal-paper design** — four paper presets, editable colors/font/width/tilt, serrated edge, grain, shadow, barcode, and PNG scale.
- **Three separated archive formats** — JSON data, SVG vector receipt, and Canvas-rendered PNG live in `json/`, `svg/`, and `png/` under the output folder.
- **Local-first** — settings, history, and archives stay on this machine. The only optional network request is the public `models.dev` price catalog.

## Compatibility

| DSH version | Declared | Verification |
|---|---:|---|
| `0.4.0-rc.1` | Yes | **Current live Host + Client smoke test** |
| `0.3.0-rc.2` | Yes | **Live Host + Client smoke test** |
| `0.3.0-rc.3` | Yes | Package contract audit |
| `0.3.0-rc.4` | Yes | Package contract audit |
| `0.3.0-rc.5` | Yes | Package contract audit |
| `0.3.0-rc.1` | No | Below declared lower bound |
| `0.2.3-alpha.4` | No | Legacy alpha |
| `0.4.0-alpha.1` | No | Early alpha, outside declared range |

Declared range: **`engines.dsh: "^0.3.0-rc.2 || ^0.4.0-rc.1"`**, **`engines.node: ">=22.19.0"`**. DSH 0.4.0-rc.1 was live-tested with its bundled Electron 44.11.5 / Node v24.22.3; DSH 0.4 itself requires Node `^24.22.3 || >=26.13.1`. See [COMPATIBILITY.md](COMPATIBILITY.md) and [`compat/dsh-compat.json`](compat/dsh-compat.json).

## Install

### One-click from DSH

Open **Plugins → Add plugin** in DSH and enter one of:

- **Git repository** after this repository is pushed: `https://github.com/ArkTsing/dsh-ai-receipt.git`
- **Release tarball URL** after attaching the release asset: `dsh-ai-receipt-1.3.0.tgz`
- **Local checkout or package path**: the folder containing `package.json`
- **Local tarball path**: `dsh-ai-receipt-1.3.0.tgz`

No `npm install` is needed at runtime and there are no install scripts. The DSH CLI path is equivalent:

```bash
dsh plugin --profile desktop add <git-url-or-tarball-or-folder>
```

After installation, enable **AI receipts**, refresh the DSH page once, and look for **AI receipts** in the sidebar and **Receipt** in a conversation header.

> Installing by the bare npm name `dsh-ai-receipt` requires publishing to npm first. The package currently keeps `"private": true` to prevent accidental publication.

### Upgrade notes for 1.3.0

The DSH `0.4.0-rc.1` upgrade guides were reviewed item by item: the Host web route, Session events, public slots, locale service, and client module-loader contracts used by this plugin remain compatible. Version `1.3.0` therefore updates the compatibility declaration and documentation without changing receipt features or storage formats.

Reload the plugin and refresh the DSH page. When upgrading directly from an older release, the first startup still runs the existing migrations:

- moves legacy flat receipt files into `json/`, `svg/`, and `png/` and updates paths in both the ledger and each receipt JSON;
- keeps history entries working without reprinting;
- normalizes and persists new preference defaults, including the one-time total-formula migration from the old `input + output` default to the all-token default.

## Where to use it

- **Manual print** — click **Receipt** in a conversation header to print the current conversation and open the live preview/customize dialog.
- **Receipt studio** — click **AI receipts** in the left sidebar to browse history, inspect the preview, and edit every setting.
- **Automatic triggers**
  - after every `turn/end` (on by default);
  - exit summary when DSH exits (on by default; whole session, or last turn only);
  - when a session closes (off by default);
  - manual print still works when the automatic master switch is off.
- **Auto popup** — after an automatic receipt, a bottom-right PNG preview appears with **Save PNG / Copy image / Open & customize**. `Esc` closes it.

## Receipt fields and accounting

| Field | Meaning |
|---|---|
| **Input Tokens** | Uncached input tokens reported by the provider |
| **Output Tokens** | Output tokens reported by the provider |
| **Cache Read / 缓存读取** | Prompt tokens read from the provider cache |
| **Cache Write / 缓存写入** | Prompt tokens written to cache; optional row, still counted in totals |
| **Cache hit / 缓存命中** | `cache read ÷ (input + cache read + cache write)`, floored to one decimal. A ratio, not another token count. |
| **Total (default)** | `input + output + cache read + cache write` — the same all-token scope as DSH usage |
| **Context used** | Latest request's `input + cache read + cache write`; peak or cumulative selectable |
| **Total (alternatives)** | Legacy `input + output`, or provider `totalTokens` |

The cache-hit row is on by default and can be hidden separately. The total formula has its own selector in **Content → Totals & amounts**. Legacy `io` settings migrate to `all` once; an explicit choice saved afterward is preserved.

### Optional receipt metadata

- **Ticket-number preset** — session code, or workspace name from the final segment of the session `cwd` (NFKC-normalized, sanitized, up to 18 characters; empty names fall back to the session code). Existing receipts keep their original number.
- **Billing period** — actual start/end of included tasks, e.g. `2026-12-26 09:20:30~10:00:00`; cross-day ranges use a compact format.
- **Task / time** — per-turn clock range and elapsed wall time. Session summaries expand up to the latest 12 turns and report how many older turns were folded.

## Customization

- **Style** — Warm classic / Pure white / Kraft / Midnight ink presets, paper/ink colors, mono/sans/serif typeface, font size, paper width, tilt, serrated edges, shadow, grain, barcode, PNG scale (1×–4×), receipt language (中文 / English).
- **Content** — title, brand line, footer, price note, per-row visibility switches, totals formula, context formula, currency display, USD→RMB rate.
- **Triggers & storage** — master switch, per-turn, session close, DSH exit, auto popup, auto-save PNG, auto-download PNG, skip subagents, output folder, filename pattern (`{date}` `{session}` `{turn}` `{scope}` `{kind}` `{ticket}` `{id}`).
- **Pricing** — custom USD-per-1M-token rows. Empty provider matches all; model matches exact, `org/model` suffix, or contains; first match wins and overrides the catalog.
- **History** — up to 600 indexed receipts; click to preview. Clearing history only clears the index; archived files stay on disk.

## Output folders and files

Each receipt uses one base name across three format folders under the configured output root:

```text
<output-root>/
├─ json/
│  └─ <name>.json      full receipt data, usage totals, pricing, normalized file paths
├─ svg/
│  └─ <name>.svg       vector thermal receipt (serration, grain, tilt, barcode)
└─ png/
   └─ <name>.png       high-resolution browser Canvas export (auto-saved by default)
```

Plugin data lives under `~/.dsh/ai-receipt/` (or `$DSH_HOME/ai-receipt/`): `settings.json`, `ledger.json`, and the default `receipts/` archive root. Custom output roots have the same `json/`, `svg/`, and `png/` structure.

On DSH exit, JSON and SVG are written synchronously by the Host. If the page is already closed, PNG is filled in and stored under `png/` the next time the page opens.

## How it works

- **Host** subscribes to `session/event` and `session/disposed`, reads `usage` and model provenance from `assistant/message`, and keeps turn/session aggregates in memory.
- **API** is served under `/api/ai-receipt`: settings, polling, history, receipt detail, file retrieval, manual generation, and PNG upload.
- **Client** registers only public slots: `sidebar.panellist`, `main`, `shell.overlay`, `conversation.session.header.utilities`. It imports no `@deepseek-ai/dsh-client-*` modules.
- **Persistence** uses the plugin's own JSON settings and ledger. Host hard dependency is only `webServer`; sessions are accessed through optional public services.

## Development

The test commands require Node.js 22.19 or newer. DSH 0.4.0-rc.1 Desktop bundles Node v24.22.3, which was used for the live verification and compatibility audit.

```bash
npm run check     # syntax checks
npm test          # 13 unit/integration tests
npm run verify    # both
npm pack --dry-run
```

Repository layout:

```text
index.js                 Host runtime + HTTP API
client.js                browser UI, DOM preview, Canvas PNG export
lib/receipt-core.js      preferences, totals, cache hit, semantic receipt view
lib/svg-render.js        vector receipt renderer
lib/pricing.js           third-party pricing resolver (see notices)
lib/fallback-prices.*    offline reference price snapshot
locale/ icon.svg docs/   display resources
tests/                   core, runtime, migration, compatibility tests
compat/ scripts/         contract audit evidence/tool
```

Compatibility contract audit against extracted npm snapshots:

```bash
node scripts/audit-dsh-contracts.mjs --snapshots /path/to/extracted-snapshots
```

## Privacy

All receipt data remains local except the optional `https://models.dev/api.json` request. No conversation bodies, tool arguments, or credentials are written into receipts. Conversation titles are excluded unless “Show conversation title” is explicitly enabled. See [SECURITY.md](SECURITY.md).

## License

Original work is licensed under the **MIT + NO CLAUDE License (MITNC-1.0)**, `SPDX-License-Identifier: LicenseRef-MITNC-1.0` — an MIT-style permissive license with an exclusion for Anthropic/Claude-related parties; it is **not** a non-commercial license. See [LICENSE](LICENSE).

Third-party portions keep their original licenses: `lib/pricing.js` is copied byte-for-byte from MIT-licensed `dsh-token-receipt` 1.2.0 and contains portions adapted from Apache-2.0 `dsh-context`; the offline price snapshot is derived from MIT-licensed `models.dev`. Full notices and license texts: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [`licenses/`](licenses/).
