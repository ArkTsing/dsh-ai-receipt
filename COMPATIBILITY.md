# 兼容性

最近验证：**2026-12-28** · 插件版本 **1.3.0**

## 声明范围

```json
"engines": {
  "dsh": "^0.3.0-rc.2 || ^0.4.0-rc.1",
  "node": ">=22.19.0"
}
```

- **DSH 0.3 线**：`^0.3.0-rc.2` 接受 `0.3.0-rc.2` 到 `0.3.x`。
- **DSH 0.4 线**：`^0.4.0-rc.1` 接受 `0.4.0-rc.1` 起的 `0.4.0` 预发布与正式版，以及后续 `0.4.x`。更早的 `0.4.0-alpha.1` 不在该范围。
- **下界**：`0.3.0-rc.2` 是首个通过实机验证的 0.3 版本；`0.3.0-rc.1` 不在声明范围。
- **范围外**：`0.2.3-alpha.4`（旧 alpha）、`0.4.0-alpha.1`（早期 alpha）以及未来的 `0.5.x`。
- **Node**：插件自身声明 `>=22.19.0`。DSH 0.4.0-rc.1 自身要求 `^24.22.3 || >=26.13.1`，本次桌面端实机使用其自带 Electron 44.11.5 / Node `v24.22.3`。历史 0.3.0-rc.2 实机使用 Node `v24.16.0`。

## 版本矩阵

| DSH 版本 | 是否声明 | 实机验证 | 包契约审计 | 说明 |
|---|---:|---:|---:|---|
| `0.4.0-rc.1` | 是 | **通过** | **通过** | 当前实机版本；Host + Client 出票成功 |
| `0.3.0-rc.2` | 是 | **通过** | **通过** | 0.3 线原实机版本，保留历史结果 |
| `0.3.0-rc.3` | 是 | 未运行 | **通过** | 所用接口源码与 rc.2 一致 |
| `0.3.0-rc.4` | 是 | 未运行 | **通过** | 所用接口源码与 rc.2 一致 |
| `0.3.0-rc.5` | 是 | 未运行 | **通过** | 0.3 系列最后一个审计版本 |
| `0.3.0-rc.1` | 否 | 未运行 | 通过 | 低于声明下界 |
| `0.2.3-alpha.4` | 否 | 未运行 | 通过 | 旧 alpha，不在声明范围 |
| `0.4.0-alpha.1` | 否 | 未运行 | 通过 | 早期 alpha，不在声明范围 |

机器可读证据：[`compat/dsh-compat.json`](compat/dsh-compat.json)。包契约审计属于结构检查，不能替代实机运行；当前实机结论来自 **0.4.0-rc.1**，`0.3.0-rc.2` 的实机结果作为历史保留。

## 0.4.0-rc.1 升级指南核对

按运行中的 `@deepseek-ai/dsh@0.4.0-rc.1` 自带 `docs/upgrade-guide/README.md`，从 `0.3.0-rc.2` 到目标版本逐段核对了以下指南目录：

- `v0.3.0-rc.2`
- `v0.3.0-rc.3`
- `v0.3.0-rc.4`
- `v0.4.0-alpha.1`
- `v0.4.0-alpha.2`
- `v0.4.0-alpha.3`

结论：**没有指南条目命中本插件使用的接口面**。

- **保留不变的接口**：`webServer.register()` 前缀路由、`session/event` 两参数监听签名、`snapshotEvents()` / `inheritedEventCount`、会话事件中的真实 `usage`、`sidebar.panellist`、`main`、`shell.overlay`、`conversation.session.header.utilities`、`ctx.locale`、`window.__ModuleLoader__.load()`。
- **不相关的指南条目**：Cordis `prepend` 布尔简写（插件未使用）、关联服务键改冒号（插件只用 `webServer` / `sessions`）、Agent 创建与子代理、命令与输入触发器、workspace / 文件远程接口、Forge、PTC、compaction、工具注册表、聊天滚动标记、转写宽度变量、定时器 `std:timer` 等，均未被本插件使用。
- **兼容声明**：`engines.dsh` 从 `^0.3.0-rc.2` 扩为 `^0.3.0-rc.2 || ^0.4.0-rc.1`。未发现需要修改运行时逻辑的破坏性变更。

## 0.4.0-rc.1 实机验证

- 从本地 Git-ready 包安装为 `dsh-ai-receipt@1.3.0`，插件管理器返回 `application: applied`、无警告。
- 实时 Slot 检查确认四个贡献均为 active：
  - `sidebar.panellist` → `ai-receipt`
  - `main` → `ai-receipt`
  - `shell.overlay` → `ai-receipt-overlay`
  - `conversation.session.header.utilities` → `ai-receipt`
- 在真实会话头部点击「小票」，Host 从 DSH 0.4 已提交的会话事件读取第 13 轮真实用量并生成票据。
- 实机票据数据：输入 `646,119`、输出 `19,117`、缓存读取 `18,965,248`、缓存写入 `0`，总计 `19,630,484 Tokens`，缓存命中 `96.7%`；与统一口径公式一致。
- 生成结果实际落盘到：
  - `小票输出/json/20261228-170042_sessio_turn_T13.json`
  - `小票输出/svg/20261228-170042_sessio_turn_T13.svg`
  - `小票输出/png/20261228-170042_sessio_turn_T13.png`
- 界面预览、SVG 与 PNG 均完成回读；历史账本新增对应记录。

## 包契约审计

对八个实际使用的 npm 包获取了 `0.4.0-rc.1` 快照：

- `@deepseek-ai/dsh-client-ui-conversation`
- `@deepseek-ai/dsh-client-ui-sidebar`
- `@deepseek-ai/dsh-client-ui-layout`
- `@deepseek-ai/dsh-client-ui-slots`
- `@deepseek-ai/dsh-web-app`
- `@deepseek-ai/dsh-host-webserver`
- `@deepseek-ai/dsh-session`
- `@deepseek-ai/dsh-token-meter`

审计检查：

1. `conversation.session.header.utilities` 与 `sidebar.panellist` 的列表 Slot 声明。
2. `shell.overlay` 列表 Slot 声明。
3. Slot `register` API 支持具名列表项。
4. 客户端 `window.__ModuleLoader__.load({ id, factory })` 加载形态。
5. `WebRouteKind = 'exact' | 'prefix'` 与 `webServer.register(WebRoute)`。
6. `session/event` 监听签名、`snapshotEvents`、`inheritedEventCount`。
7. `turn/start`、`turn/end`、`assistant/message`、`usage.inputTokens` 与供应商来源字段。

`0.4.0-rc.1` 全部检查通过。复现命令：

```bash
node scripts/audit-dsh-contracts.mjs --snapshots /解压后的快照目录
```

快照目录结构与 npm 包规格见脚本头部说明。

## 已知边界

- **DSH 退出后的 PNG**：JSON / SVG 由 Host 同步落盘；PNG 使用浏览器 Canvas。若退出时页面已关闭，将在下次打开页面时补存到 `png/`。
- **公开价格目录**：受限网络下 `models.dev` 可能不可达，此时使用内置离线参考价或自定义单价；未匹配模型显示「未配置单价」而不会编造金额。
- **未实机覆盖的版本**：`0.3.0-rc.3` 至 `rc.5` 为公开包契约审计；`0.4.0-rc.1` 后续的 `0.4.x` 发布只要仍落在声明的 SemVer 范围内会被接受，但截至本文件日期尚未逐一实机验证。
- **Node 测试环境**：插件单测可在 Node `>=22.19` 运行；DSH 0.4.0-rc.1 实机验证使用其自带 Node `v24.22.3`。CI 配置 Node 22.x / 24.x，不等同于完整桌面端矩阵。
