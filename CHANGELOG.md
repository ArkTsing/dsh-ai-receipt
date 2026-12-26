# Changelog

## 1.2.0 — 2026-12-26

### Added

- **Archives separated by format.** New receipts write to `<output>/json/<name>.json`, `<output>/svg/<name>.svg`, and `<output>/png/<name>.png` instead of mixing extensions in one folder.
- Automatic **legacy archive migration** on startup: flat receipt files referenced by the ledger move into the three format folders; file paths in `ledger.json`, each receipt JSON, and API/list results are updated; repeated startups are idempotent.
- Normalized preferences are now written back on startup when older settings files are missing new defaults or schema markers.
- Unit/integration coverage for format-folder writes, PNG upload path, legacy migration, metadata consistency, and migration idempotence.

### Changed

- GitHub repository metadata and documentation now point to `ArkTsing/dsh-ai-receipt`.
- README/README.zh reorganized for GitHub: installation routes, exact DSH range, unified accounting definitions, folder layout, migration notes, privacy, and third-party licensing.
- Package version is `1.2.0`; DSH compatibility range remains `^0.3.0-rc.2`.

## 1.1.1 — 2026-12-26

### Changed

- **Default total formula** is now `input + output + cache read + cache write`, matching the all-token usage scope. Existing settings that still carry the 1.1.0 default (`io`) migrate once to `all`; explicit choices made after the migration are preserved. The legacy `input + output` and provider `totalTokens` formulas remain selectable.
- Added preference schema marker `totalModeVersion: 2` for that one-time migration.

### Added

- **Cache hit row** (`缓存命中 / Cache hit`) in the token breakdown, enabled by default. It uses DSH's definition: `cache read ÷ (input + cache read + cache write)`, displayed as a percentage floored to one decimal. It can be hidden independently in Content → visibility, and the formula is shown beside the switches.
- History card totals follow the current total formula instead of a hard-coded input/output sum.
- Unit coverage for total migration, cache-hit rate boundaries, host settings round-trip, and SVG output; preview regenerated.

## 1.1.0 — 2026-12-26

### Added

- **Ticket number preset: workspace name.** Content → “Ticket number preset” can now choose `workspace`, producing numbers such as `AI_20261226_AI小票_T1_BDC0` from the session working directory. Names are NFKC-normalized, sanitized, uppercased, capped at 18 characters, and fall back to the session code when empty. Existing receipts keep their original ticket number.
- **Billing period.** Receipts record the actual start/end timestamps of included tasks and can render a top “开票时间范围 / Billing period” row.
- **Task / time timeline.** Included turns render as “任务 / 时间 / Task / time” rows with clock range and duration; session summaries show up to the latest 12 turns plus a folded count. Both rows are individually toggleable in Content.
- **Compatibility matrix and contract audit tool.** `COMPATIBILITY.md`, `compat/dsh-compat.json`, `scripts/audit-dsh-contracts.mjs`, and `tests/compat.test.mjs`.
- **GitHub repository packaging.** `.github/workflows/ci.yml` runs syntax checks, unit tests, and npm package verification on Node 22/24.

### Changed

- Project license is now **MIT + NO CLAUDE License (MITNC-1.0)**, `LicenseRef-MITNC-1.0`: MIT-style permissions with an exclusion for Anthropic/Claude-related parties. It is not a non-commercial restriction. Third-party portions keep their original MIT / Apache-2.0 licenses.
- Third-party redistribution notices now include the exact upstream `pricing.js` reference/hash, upstream modification details, and the MIT notice for the `models.dev`-derived offline price snapshot.
- `engines.dsh` remains `^0.3.0-rc.2`; audited declared releases are `0.3.0-rc.2`–`0.3.0-rc.5` (live smoke on rc.2 only).
- Package version is `1.1.0`.

### Fixed

- Auto-popup image generation no longer forces PNG auto-archiving when “auto-save PNG” is off.
- Changing receipt preferences clears stale PNG preview cache and closes an obsolete popup.
- `Escape` closes the automatic receipt popup.
- Manual print now flushes pending settings to the Host before generating, so a just-changed ticket preset or visibility option applies on the first click.
- Output-directory apply button no longer sits inside a wrapping `<label>` with the path input.
- PNG/SVG/DOM wrapping fixes for long ticket numbers, model names, billing range, and task rows.
- Overnight task rows use compact clock ranges (`23:05~00:01 · 56m 31s`) so long durations no longer truncate in PNG/DOM.

## 1.0.0 — 2026-12-26

- Initial local release of **AI 小票 / dsh-ai-receipt**.
- Automatic receipts on turn end, DSH exit, optional session close, and manual header button.
- Host API, real usage accounting, USD/RMB estimates, offline price snapshot, custom prices, history, ledger, deterministic archive filenames.
- Public-slot Client UI: sidebar studio, full customization tabs, modal accessibility, auto popup, Canvas PNG export and download.
