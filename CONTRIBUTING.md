# 参与贡献

1. 使用 Node.js 22.19 或更新版本。
2. 运行时保持零第三方依赖，只使用公开的 DSH Host 服务与 Client Slot。
3. 提交改动前运行 `npm run verify`。
4. 纯逻辑、归档目录与迁移行为的变化需更新 `tests/core.test.mjs`；声明的 DSH 版本范围变化需更新 `tests/compat.test.mjs`。
5. 使用新的 DSH API 时，按 `COMPATIBILITY.md` 重新运行包契约审计，并同步更新 `COMPATIBILITY.md` 与 `compat/dsh-compat.json`。
6. 保留 `THIRD_PARTY_NOTICES.md` 与 `licenses/` 中的第三方归属和许可证文本。

原创贡献采用 `LICENSE` 中的 MIT + NO CLAUDE License（MITNC-1.0）。
