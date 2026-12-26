# Third-party notices

This project's original work is under the MIT + NO CLAUDE License (MITNC-1.0) in [`LICENSE`](LICENSE). The third-party code and data identified below remain under their own licenses. Nothing in the project's MITNC terms narrows the rights those third-party licenses grant.

## dsh-token-receipt

[`lib/pricing.js`](lib/pricing.js) is redistributed byte-for-byte from [`pricing.js`](https://github.com/maxlee/dsh-token-receipt/blob/main/pricing.js) in **dsh-token-receipt 1.2.0**, originally published as an npm package by maxlee under the MIT License. The local copy has SHA-256:

```text
ab5f01f96e2c8366495ea281f19d27e1a2818bd8c3e784f14b99188feb3e5a79
```

Copyright (c) 2026 maxlee. The full MIT license text is in [`licenses/dsh-token-receipt-LICENSE.txt`](licenses/dsh-token-receipt-LICENSE.txt). The upstream `THIRD_PARTY_NOTICES.md` and `licenses/` directory were also consulted when preparing this notice.

## dsh-context

`lib/pricing.js` contains portions adapted from [dsh-context](https://github.com/bowenliang123/dsh-context) at commit `d81325ec6bab9dae9bf83e7a866ac74119504e18`:

- `src/shared/pricing.ts`
- `src/shared/priceIdentity.ts`
- `src/shared/providers.ts`

Copyright 2025 bowenliang123. Those portions are licensed under the Apache License, Version 2.0. See [`licenses/dsh-context-LICENSE.txt`](licenses/dsh-context-LICENSE.txt) for the full license text. The upstream repository root at that commit contained no separate `NOTICE` file.

As stated in the header of `lib/pricing.js`, maxlee's upstream Token Receipt converted the TypeScript resolver into a standalone JavaScript module and modified it by adding an activation-scoped price catalog, compatible built-in route mappings, time-of-day peak/off-peak pricing, and USD cost breakdowns. The local `lib/pricing.js` is the unmodified 1.2.0 JavaScript file from `dsh-token-receipt`; its attribution and modification notice are retained in the file header and in this notice.

The rest of AI 小票 / dsh-ai-receipt is original work under MITNC-1.0.

## Model price data

The plugin reads the public catalog at [models.dev](https://models.dev/api.json) at runtime. `lib/fallback-prices.json` is an offline snapshot produced from that public catalog on 2026-12-25 and is used only when the live catalog is unavailable. [models.dev](https://github.com/anomalyco/models.dev) is MIT-licensed; Copyright (c) 2025 models.dev. The full license text is in [`licenses/models.dev-LICENSE.txt`](licenses/models.dev-LICENSE.txt).

Estimated amounts are informational and may differ from provider invoices, subscriptions, negotiated rates, or taxes. Custom price overrides are user-supplied values stored locally in the plugin's settings file.
