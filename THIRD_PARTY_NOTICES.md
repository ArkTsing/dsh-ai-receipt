# 第三方声明

本项目的原创部分采用 [`LICENSE`](LICENSE) 中的 MIT + NO CLAUDE License（MITNC-1.0）。以下列出的第三方代码与数据仍适用各自原有许可证；本项目的 MITNC 条款不会缩小这些第三方许可证授予的权利。

## dsh-token-receipt

[`lib/pricing.js`](lib/pricing.js) 从 **dsh-token-receipt 1.2.0** 的 [`pricing.js`](https://github.com/maxlee/dsh-token-receipt/blob/main/pricing.js) 按字节原样再分发。上游由 maxlee 以 MIT License 发布。本地副本 SHA-256：

```text
ab5f01f96e2c8366495ea281f19d27e1a2818bd8c3e784f14b99188feb3e5a79
```

Copyright (c) 2026 maxlee。MIT 许可证全文见 [`licenses/dsh-token-receipt-LICENSE.txt`](licenses/dsh-token-receipt-LICENSE.txt)。整理本声明时也参考了上游的 `THIRD_PARTY_NOTICES.md` 与 `licenses/` 目录。

## dsh-context

`lib/pricing.js` 包含改编自 [dsh-context](https://github.com/bowenliang123/dsh-context) 以下文件的部分，对应 commit `d81325ec6bab9dae9bf83e7a866ac74119504e18`：

- `src/shared/pricing.ts`
- `src/shared/priceIdentity.ts`
- `src/shared/providers.ts`

Copyright 2025 bowenliang123。这些部分采用 Apache License, Version 2.0；许可证全文见 [`licenses/dsh-context-LICENSE.txt`](licenses/dsh-context-LICENSE.txt)。该 commit 的上游仓库根目录没有单独的 `NOTICE` 文件。

如 `lib/pricing.js` 文件头所述，maxlee 的上游 Token Receipt 将原 TypeScript 解析器转换为独立 JavaScript 模块，并加入了按激活范围管理的价格目录、兼容网关的内置路由映射、分时段峰谷价格及 USD 费用拆分，因此形成了修改版本。本地的 `lib/pricing.js` 是 `dsh-token-receipt` 1.2.0 中未再改动的 JavaScript 文件；其归属及修改声明保留在文件头和本说明中。

AI 小票 / dsh-ai-receipt 的其余部分为原创作品，采用 MITNC-1.0。

## 模型价格数据

插件运行时读取 [models.dev](https://models.dev/api.json) 的公开目录。`lib/fallback-prices.json` 是 2026-12-25 从该公开目录生成的离线快照，只在实时目录不可用时使用。[models.dev](https://github.com/anomalyco/models.dev) 采用 MIT License，Copyright (c) 2025 models.dev；完整许可证见 [`licenses/models.dev-LICENSE.txt`](licenses/models.dev-LICENSE.txt)。

预估金额仅供参考，可能与供应商账单、订阅套餐、协议价格或税费不同。自定义单价由用户自行填写，并保存在本地插件设置文件。
