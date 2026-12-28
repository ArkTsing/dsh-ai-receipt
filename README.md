# AI 小票 · dsh-ai-receipt

[![仓库](https://img.shields.io/badge/GitHub-ArkTsing%2Fdsh--ai--receipt-181717?logo=github)](https://github.com/ArkTsing/dsh-ai-receipt)
[![DSH](https://img.shields.io/badge/DSH-0.3%20%7C%200.4-4d6bfe)](COMPATIBILITY.md)
[![许可证](https://img.shields.io/badge/license-MITNC--1.0-orange)](LICENSE)

[English](README.en.md) · [兼容性](COMPATIBILITY.md) · [更新日志](CHANGELOG.md) · [Issues](https://github.com/ArkTsing/dsh-ai-receipt/issues)

![AI 小票预览](docs/preview.svg)

把 DeepSeek Harness 对话里的真实 Token 用量打在一张有热敏纸质感的小票上。每轮结束、会话关闭、退出 DSH 或手动触发都可以出票；样式、文案、显示字段、触发方式、输出目录与单价均可定制，并带自动出票总开关。

## 特性

- **只用真实用量** — Host 从已提交的 `session/event` 读取模型报告的 `usage` 与模型来源；提示词、回复、思考、工具参数、密钥都不会进入小票。
- **自动与手动** — 每轮结束自动出票，可选会话关闭出票、DSH 退出汇总，也可在会话头部立即手动出票。
- **小票号可选预设** — 会话短码 `AI_日期_会话_T1_XXXX`，或工作区名称 `AI_日期_工作区_T1_XXXX`。
- **口径清晰** — 输入、输出、缓存读取、缓存写入分别列出，另有派生「缓存命中」百分比；默认总计包含缓存。
- **时间信息** — 可选开票时间范围和逐轮「任务 / 时间」明细。
- **热敏纸外观** — 四套纸张预设、自定义纸张/油墨色、字体、宽度、倾斜、锯齿边、颗粒、投影、条形码、PNG 倍率。
- **三种格式分开存放** — 输出目录下分为 `json/`、`svg/`、`png/` 三个子目录。
- **本地优先** — 设置、历史、小票文件全部留在本机；唯一可选网络请求是读取 `models.dev` 公开价目表。

## 兼容性

| DSH 版本 | 是否声明 | 验证程度 |
|---|---:|---|
| `0.4.0-rc.1` | 是 | **当前实机 Host + Client 全流程** |
| `0.3.0-rc.2` | 是 | **Host + Client 实机全流程** |
| `0.3.0-rc.3` | 是 | 公开包契约审计 |
| `0.3.0-rc.4` | 是 | 公开包契约审计 |
| `0.3.0-rc.5` | 是 | 公开包契约审计 |
| `0.3.0-rc.1` | 否 | 低于声明下界 |
| `0.2.3-alpha.4` | 否 | 旧 alpha |
| `0.4.0-alpha.1` | 否 | 早期 alpha，未列入声明范围 |

声明范围：**`engines.dsh: "^0.3.0-rc.2 || ^0.4.0-rc.1"`**，**`engines.node: ">=22.19.0"`**。DSH 0.4.0-rc.1 自带的 Electron 44.11.5 / Node v24.22.3 已实机运行；DSH 0.4 本身要求 Node `^24.22.3 || >=26.13.1`。完整证据与边界见 [COMPATIBILITY.md](COMPATIBILITY.md) 与 [`compat/dsh-compat.json`](compat/dsh-compat.json)。

## 安装

### 在 DSH 里一键安装

打开 DSH 的 **插件 → 添加插件（Add plugin）**，填入以下任意一种：

- **Git 仓库地址**（仓库推送到 GitHub 后）：`https://github.com/ArkTsing/dsh-ai-receipt.git`
- **Release 压缩包地址**（作为 GitHub Release 附件上传后）：`dsh-ai-receipt-1.3.0.tgz`
- **本地目录**：含 `package.json` 的仓库根目录
- **本地压缩包**：`dsh-ai-receipt-1.3.0.tgz`

运行时不依赖第三方 npm 包，没有安装脚本，也不需要执行 `npm install`。DSH CLI 等价写法：

```bash
dsh plugin --profile desktop add <git地址、tgz地址或目录>
```

安装后在插件列表启用 **AI 小票**，刷新一次 DSH 页面；左侧栏「AI 小票」和会话头部「小票」入口即会出现。

> 直接填裸包名 `dsh-ai-receipt` 需要先发布到 npm。本仓库目前保留 `"private": true`，避免误发布。

### 1.3.0 升级说明

DSH `0.4.0-rc.1` 的升级指南已逐项核对：插件使用的 Host Web 路由、Session 事件、公开 Slot、Locale 服务与客户端模块加载器接口均保持兼容，因此 `1.3.0` 主要更新兼容声明与文档，无需改动小票功能或存储格式。

升级方式：重新加载插件并刷新 DSH 页面。若从更早版本直接升级到 1.3.0，首次启动仍会执行已有迁移：

- 把旧版平铺的小票文件迁移到 `json/`、`svg/`、`png/`，并同步改写账本和每张小票 JSON 内的路径；
- 历史条目保持可预览，不需要重新出票；
- 将新偏好默认值规范化并写回设置文件，包括把旧的默认总计口径 `input + output` 一次性迁移到「输入 + 输出 + 缓存读写」。

## 使用入口

- **手动出票**：会话右上角点 **「小票」**，立即生成当前会话小票并打开实时预览与定制弹窗。
- **完整工作室**：左侧栏点 **「AI 小票」**，查看预览、历史与所有设置。
- **自动出票**
  - 每轮 `turn/end` 后（默认开）；
  - DSH 退出时生成退出汇总（默认开，可切换整个会话 / 最后一轮）；
  - 会话关闭时（默认关）；
  - 关闭自动总开关后，手动出票仍可用。
- **自动弹票**：自动出票后右下角弹出 PNG 预览，可 **保存 PNG / 复制图片 / 查看与定制**；`Esc` 可关闭。

## 小票字段与统计口径

| 字段 | 含义 |
|---|---|
| **输入 Tokens** | 供应商报告的未缓存输入 Token |
| **输出 Tokens** | 供应商报告的输出 Token |
| **缓存读取** | 从缓存读取的提示词 Token |
| **缓存写入** | 写入缓存的提示词 Token；默认隐藏该行，但计入总计与命中率 |
| **缓存命中** | `缓存读取 ÷（输入 + 缓存读取 + 缓存写入）`，向下保留 1 位小数；它是比例行，不重复计入 Token |
| **总计（默认）** | `输入 + 输出 + 缓存读取 + 缓存写入`，与 DSH 用量统计的 all-token 口径一致 |
| **已用上下文** | 最近一次请求的 `输入 + 缓存读取 + 缓存写入`；可切换峰值或累计 |
| **总计（其他口径）** | 旧版 `输入 + 输出`，或供应商 `totalTokens` |

「缓存命中」默认开启，可在内容页单独关闭。总计口径在 **内容 → 统计口径与金额** 中选择。旧版设置中的默认 `io` 会自动迁移为 `all`；迁移后手动选择的旧口径会保留。

### 可选时间与小票号

- **小票号预设**：默认会话短码；可切换为工作区名称（会话 `cwd` 最后一级目录，经 Unicode NFKC、非法字符清理、最多 18 个字符；目录名为空时回退会话短码）。仅影响之后新生成的小票。
- **开票时间范围**：取本张小票所含任务的真实起止时间，跨日自动压缩显示。
- **任务 / 时间**：逐轮列出时钟范围与耗时；整会话/退出汇总最多展开最近 12 轮，并标出更早轮次的折叠数量。

## 可定制项

- **样式**：暖灰经典 / 纯白热敏 / 牛皮纸 / 午夜墨黑，纸张色、油墨色、字体（等宽 / 无衬线 / 衬线）、字号、宽度、倾斜、锯齿边、投影、颗粒、条形码、PNG 倍率（1×–4×）、小票语言（中文 / English）。
- **内容**：标题、感谢语/品牌行、底部文案、价格说明，逐项显示开关，总计口径、上下文口径、币种显示、USD→RMB 汇率。
- **触发与存储**：总开关、每轮、会话关闭、DSH 退出、自动弹窗、自动补存 PNG、自动下载 PNG、跳过子代理、输出目录、文件名模板（`{date}` `{session}` `{turn}` `{scope}` `{kind}` `{ticket}` `{id}`）。
- **单价**：自定义 USD / 1M tokens 单价。供应商留空匹配全部；模型支持精确、`org/model` 后缀或包含匹配；第一条匹配生效并覆盖公开目录。
- **历史**：最多索引 600 条，点击预览。「清空记录」只清索引，已落盘文件保留。

## 输出目录与文件

每张小票在输出根目录的三个格式子文件夹中使用同一文件名：

```text
<输出根目录>/
├─ json/
│  └─ <文件名>.json      完整小票数据、原始用量汇总、定价映射与规范化后的文件路径
├─ svg/
│  └─ <文件名>.svg       矢量热敏纸小票（锯齿、颗粒、倾斜、条形码）
└─ png/
   └─ <文件名>.png      浏览器 Canvas 高清导出（默认自动保存）
```

插件数据目录为 `~/.dsh/ai-receipt/`（或 `$DSH_HOME/ai-receipt/`），内含 `settings.json`、`ledger.json`，默认输出根为 `receipts/`。自定义输出根目录同样使用 `json/`、`svg/`、`png/` 结构。

DSH 退出时 Host 同步写入 JSON 与 SVG；若页面已关闭，PNG 会在下次打开页面时补存到 `png/`。

## 工作原理

- **Host** 订阅 `session/event`、`session/disposed`，从 `assistant/message` 读取真实 `usage` 与模型来源，在内存中按轮/会话聚合。
- **API** 挂载在 `/api/ai-receipt`：设置、轮询、历史、单票详情、文件读取、手动生成与 PNG 回传。
- **Client** 只注册公开 Slot：`sidebar.panellist`、`main`、`shell.overlay`、`conversation.session.header.utilities`，不导入任何 `@deepseek-ai/dsh-client-*` 模块。
- **存储** 使用插件自己的 JSON 设置与账本；Host 硬依赖只有 `webServer`，会话通过可选公开服务访问。

## 开发与测试

测试命令需要 Node.js 22.19 或更新版本。DSH 0.4.0-rc.1 桌面端自带 Node v24.22.3；本次实机验证与兼容性审计均在该版本完成。

```bash
npm run check     # 语法检查
npm test          # 13 个核心/运行时/迁移/兼容性测试
npm run verify    # 以上全部
npm pack --dry-run
```

目录结构：

```text
index.js                 Host 运行时与 HTTP API
client.js                浏览器界面、DOM 预览、Canvas PNG 绘制
lib/receipt-core.js      偏好、口径、缓存命中、语义化小票模型
lib/svg-render.js        SVG 小票渲染
lib/pricing.js           第三方计价解析（许可见声明）
lib/fallback-prices.*    离线参考价快照
locale/ icon.svg docs/   显示资源与预览
tests/                   核心、运行时、旧目录迁移、兼容性测试
compat/ scripts/         兼容性证据与审计工具
```

跨版本契约审计（针对解压后的 npm 包快照）：

```bash
node scripts/audit-dsh-contracts.mjs --snapshots /解压快照目录
```

## 隐私

除可选的 `https://models.dev/api.json` 请求外，所有数据都在本机处理。小票不包含提示词正文、回复正文、工具参数或密钥；会话标题默认隐藏，只有显式开启「显示会话标题」才会写入。见 [SECURITY.md](SECURITY.md)。

## 许可证

原创部分采用 **MIT + NO CLAUDE License（MITNC-1.0）**，`SPDX-License-Identifier: LicenseRef-MITNC-1.0`：MIT 式宽松授权，附加针对 Anthropic / Claude 相关方的排除条款，**不是** Non-Commercial 许可。见 [LICENSE](LICENSE)。

第三方部分保留原许可：`lib/pricing.js` 与 MIT 许可的 `dsh-token-receipt` 1.2.0 字节级一致，其中部分解析逻辑源自 Apache-2.0 的 `dsh-context`；离线价格快照取自 MIT 许可的 `models.dev`。完整版权声明、上游提交与许可全文见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 和 [`licenses/`](licenses/)。
