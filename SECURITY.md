# 安全

## 支持版本

安全修复面向最新的 `1.3.x` 版本线，以及 `package.json` 中声明的 DSH 兼容范围。

## 报告问题

非公开报告请使用 [Security → Report a vulnerability](https://github.com/ArkTsing/dsh-ai-receipt/security/advisories/new)。请附上插件版本、DSH 版本、复现步骤与受影响文件。请勿附带真实 API 密钥、会话正文或包含隐私的小票。

## 数据流

插件在本地 DSH 数据目录保存设置、小票索引与生成的小票文件。它只从已提交的会话事件读取 Token 用量，不上传会话内容。唯一的可选外部请求是读取 `models.dev` 公开价格目录。

## 生成的文件

小票 JSON 不包含提示词、回复、工具参数或凭据。只有显式开启「显示会话标题」时，会话标题才会写入小票 JSON 并显示在小票上；该选项默认关闭。
