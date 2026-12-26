# Contributing

1. Use Node.js 22.19 or newer.
2. Keep the plugin dependency-free at runtime; use only public DSH Host services and public Client slots.
3. Run `npm run verify` before opening a change.
4. Update the unit tests in `tests/core.test.mjs` for pure behavior, archive layout/migration, and `tests/compat.test.mjs` when the declared DSH range changes.
5. When adding a DSH API surface, re-run the package contract audit described in `COMPATIBILITY.md` and update `COMPATIBILITY.md` plus `compat/dsh-compat.json`.
6. Keep third-party attribution in `THIRD_PARTY_NOTICES.md` and `licenses/`.

Original contributions are accepted under the MIT + NO CLAUDE License (MITNC-1.0) in `LICENSE`.
