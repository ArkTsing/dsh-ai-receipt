# Compatibility / 兼容性

Last audited: **2026-12-26** · package version **1.2.0**

## Declared range

```json
"engines": {
  "dsh": "^0.3.0-rc.2",
  "node": ">=22.19.0"
}
```

- **DSH:** `^0.3.0-rc.2` — accepts `0.3.0-rc.2` through `0.3.x`. The published 0.3 releases at audit time were `0.3.0-rc.2`, `0.3.0-rc.3`, `0.3.0-rc.4`, and `0.3.0-rc.5`. Later `0.3.x` releases in this SemVer range have not yet been published or exercised when this file was written.
- **Lower bound** is the running version (`0.3.0-rc.2`), copied exactly including the prerelease suffix. `0.3.0-rc.1` is outside the declared range.
- **Outside the range:** `0.2.3-alpha.4` (legacy alpha), `0.4.0-alpha.1` (new prerelease line; broad upstream changes), and any future breaking release such as `0.4.0`.
- **Node:** declared `>=22.19.0` following the DSH Host requirement. The live run used Node `v24.16.0`; CI is configured for Node 22 and 24.

## Matrix

| DSH version | Declared | Live DSH smoke | Package contract audit | Note |
|---|---:|---:|---:|---|
| `0.3.0-rc.2` | Yes | **Pass** | **Pass** | Running version; full Host/Client flow exercised |
| `0.3.0-rc.3` | Yes | Not run | **Pass** | Audited package source is unchanged for the used surfaces |
| `0.3.0-rc.4` | Yes | Not run | **Pass** | Audited package source is unchanged for the used surfaces |
| `0.3.0-rc.5` | Yes | Not run | **Pass** | Latest published 0.3 at audit time |
| `0.3.0-rc.1` | No | Not run | Pass | Below declared lower bound; same audited surfaces |
| `0.2.3-alpha.4` | No | Not run | Pass | Legacy alpha; not declared |
| `0.4.0-alpha.1` | No | Not run | Pass | New alpha line with broad changes; not declared |

Raw evidence: [`compat/dsh-compat.json`](compat/dsh-compat.json). The contract audit is structural and does not substitute for a live runtime test; only **0.3.0-rc.2** has a live result here.

## What was actually tested

### 1. Live Host + Client smoke on DSH 0.3.0-rc.2

- Plugin bundle installed and loaded (`application: applied`); Host API served under `/api/ai-receipt`.
- Public client slots registered and rendered: `sidebar.panellist`, `main`, `shell.overlay`, `conversation.session.header.utilities`.
- Manual receipt from the conversation header, automatic receipt after a real turn, and exit-hook summaries.
- Receipt files written to the configured folder: JSON + SVG synchronously on Host, PNG drawn by browser Canvas and uploaded.
- Saving PNG download, history, style/content/trigger/price tabs, and persisted settings.
- New in 1.1.0: workspace-name ticket preset saved through settings and observed on newly generated receipts; billing-range row and per-turn task/time rows visible in DOM/PNG/SVG; unit tests cover range formatting, multi-day formatting, truncation, and fallback.
- New in 1.1.1: default total includes cached tokens (`input + output + cache read + cache write`), the legacy default migrates once, and the `缓存命中` percentage row follows DSH's cache-read ÷ prompt-token formula. DOM, SVG, and PNG are exercised again.
- New in 1.2.0: JSON, SVG, and PNG archives live in separate `json/`, `svg/`, and `png/` folders; legacy flat files migrate on startup with ledger/JSON metadata updated. Public API paths (`/api/ai-receipt`) and the declared DSH `engines` range are unchanged.

### 2. Package contract audit on published DSH packages

For each version, the following npm packages were fetched with `npm pack` and extracted as immutable snapshots:

- `@deepseek-ai/dsh-client-ui-conversation`
- `@deepseek-ai/dsh-client-ui-sidebar`
- `@deepseek-ai/dsh-client-ui-layout`
- `@deepseek-ai/dsh-client-ui-slots`
- `@deepseek-ai/dsh-web-app`
- `@deepseek-ai/dsh-host-webserver`
- `@deepseek-ai/dsh-session`
- `@deepseek-ai/dsh-token-meter`

The audit checks the contracts this plugin actually uses:

1. `conversation.session.header.utilities` and `sidebar.panellist` list-slot declarations.
2. `shell.overlay` list-slot declaration.
3. Slot `register` API capable of named list entries.
4. `window.__ModuleLoader__.load({ id, factory: require => ... })` client bundle shape.
5. `WebRouteKind = 'exact' | 'prefix'` and `webServer.register(WebRoute)`.
6. `session/event` listener signature, `snapshotEvents`, and `inheritedEventCount`.
7. `turn/start`, `turn/end`, `assistant/message`, `usage.inputTokens`, and provider provenance.

All checks passed for all seven audited versions. Across `0.3.0-rc.2` → `0.3.0-rc.5`, the relevant source files were unchanged; differences were package metadata and rebuilt client bundle hashes. This supports the declared range through rc.5 but is not a promise about untested future releases.

To reproduce the structural audit against extracted snapshots:

```bash
node scripts/audit-dsh-contracts.mjs --snapshots /path/to/extracted-snapshots
```

Snapshot layout expected by the script is documented in the script header; the audited versions are listed in the matrix above.

## Practical boundaries

- **PNG after DSH exit:** JSON/SVG are written synchronously by Host. PNG uses the browser Canvas; if the page is already closed during exit, it is produced when the plugin page is next open. This is a design boundary, not a DSH version incompatibility.
- **Pricing catalog:** the live public `models.dev` fetch can be unavailable in a restricted network. The bundled offline reference snapshot and custom prices are used; unmatched models render “No price” instead of a made-up amount.
- **DSH 0.4 alpha:** contract markers still exist, but `0.4.0-alpha.1` changes many upstream packages and is outside `engines.dsh`; treat it as unsupported until a separate live test and explicit range update land.
- **Node:** runtime tests use Node 24.16.0. CI runs the pure unit suite on Node 22.x and 24.x; no live Electron/Desktop matrix is implied.
