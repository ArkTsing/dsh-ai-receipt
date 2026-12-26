// AI 小票 — browser half.
// A self-contained DSH Client module: thermal receipt preview, live styling,
// automatic/manual printing, PNG/Canvas export, and history browser.
window.__ModuleLoader__.load({
  id: 'dsh-ai-receipt',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState } = React
    const API = '/api/ai-receipt'
    const NS = 'ai-receipt'

    const ZH = {
      nav: 'AI 小票',
      'header.btn': '小票',
      'header.aria': '生成当前会话的 AI 小票',
      'studio.kicker': 'RECEIPT STUDIO',
      'studio.title': 'AI 小票',
      'studio.subtitle': '对话结束自动结账，也能随时手动出票。样式、字段、触发与单价都可以改。',
      'studio.autoOn': '自动出票已开启',
      'studio.autoOff': '自动出票已关闭',
      'studio.autoHint': '关闭后停止自动出票与弹票，手动出票仍可使用。',
      'tabs.style': '样式',
      'tabs.content': '内容',
      'tabs.trigger': '触发与存储',
      'tabs.pricing': '单价',
      'tabs.history': '历史',
      'actions.print': '为本会话出票',
      'actions.printing': '出票中…',
      'actions.savePng': '保存 PNG',
      'actions.copy': '复制图片',
      'actions.copying': '复制中…',
      'actions.svg': '下载 SVG',
      'actions.customize': '查看 / 定制',
      'actions.close': '关闭',
      'actions.refresh': '刷新',
      'actions.retry': '重试',
      'actions.addPrice': '添加自定义单价',
      'actions.remove': '删除',
      'actions.clearHistory': '清空记录',
      'actions.reset': '恢复默认',
      'actions.saving': '保存中…',
      'actions.saved': '已保存',
      'actions.applyDir': '应用目录',
      'preview.title': '实时预览',
      'preview.sample': '样式示例',
      'preview.actual': '当前小票',
      'preview.noSession': '先打开一个会话；或先发一条消息再出票。',
      'preview.empty': '还没有真实小票。发送一条消息，或点击「为本会话出票」。',
      'preview.trigger': '触发',
      'preview.scope': '范围',
      'preview.files': '存档',
      'preview.savedSvg': 'SVG 已落盘',
      'preview.pngPending': 'PNG 打开页面后补存',
      'preview.sampleHint': '未生成真实小票前，用示例数据预览当前样式。',
      'trigger.turn': '对话结束',
      'trigger.manual': '手动触发',
      'trigger.exit': '退出 DSH',
      'trigger.session-end': '会话关闭',
      'scope.turn': '单轮对话',
      'scope.session': '整个会话',
      'preset.classic': '暖灰经典',
      'preset.white': '纯白热敏',
      'preset.kraft': '牛皮纸',
      'preset.midnight': '午夜墨黑',
      'preset.custom': '自定义',
      'font.mono': '等宽 · Cascadia / Consolas',
      'font.sans': '无衬线 · Segoe UI / 雅黑',
      'font.serif': '衬线 · Georgia / 宋体',
      'total.io': '输入 + 输出（旧版默认）',
      'total.all': '输入 + 输出 + 缓存读写（默认）',
      'total.provider': '供应商 totalTokens',
      'context.latest': '最近一次请求',
      'context.max': '峰值',
      'context.sum': '累计输入 + 缓存',
      'currency.both': 'USD + RMB',
      'currency.usd': '仅 USD',
      'currency.cny': '仅 RMB',
      'locale.zh': '中文',
      'locale.en': 'English',
      'pref.enabled': '自动出票总开关',
      'pref.autoTurn': '每轮对话结束后出票',
      'pref.autoExit': '关闭 DSH 时生成退出汇总',
      'pref.autoSessionEnd': '会话关闭时出票',
      'pref.autoShow': '自动弹出小票预览',
      'pref.autoSavePng': '自动把 PNG 补存到输出目录',
      'pref.autoDownload': '自动下载 PNG 到浏览器下载目录',
      'pref.skipSubagents': '跳过子代理会话的自动出票',
      'pref.showTitle': '显示标题',
      'pref.showBrand': '显示感谢语 / 品牌行',
      'pref.showSessionTitle': '显示会话标题（隐私项，默认关）',
      'pref.showTicketNo': '显示小票号',
      'pref.showDate': '显示日期时间',
      'pref.showBillingRange': '显示开票时间范围',
      'pref.showTaskTimeline': '显示「任务 / 时间」明细',
      'pref.ticketNoMode': '小票号预设',
      'pref.showMeta': '显示供应商 / 模型 / 上下文',
      'pref.showBreakdown': '显示 Token 明细',
      'pref.showCacheWrite': '明细中显示缓存写入',
      'pref.showCacheHit': '明细中显示缓存命中率',
      'pref.showReasoning': '明细中显示推理 Tokens',
      'pref.showTotal': '显示总计行',
      'pref.showPricing': '显示费用预估',
      'pref.showPriceMeta': '显示价格映射 / 日期 / 说明',
      'pref.showFooter': '显示底部文案',
      'pref.showBarcode': '显示条形码',
      'pref.serrated': '锯齿撕边',
      'pref.showShadow': '纸张投影',
      'pref.grain': '纸张颗粒',
      'pref.title': '标题',
      'pref.brandLine': '感谢语 / 品牌行',
      'pref.footer': '底部文案',
      'pref.priceNote': '价格说明',
      'pref.paperColor': '纸张颜色',
      'pref.inkColor': '油墨颜色',
      'pref.fontFamily': '字体',
      'pref.fontSize': '字号',
      'pref.paperWidth': '小票宽度',
      'pref.tilt': '倾斜角度',
      'pref.pngScale': 'PNG 倍率',
      'pref.receiptLocale': '小票语言',
      'pref.preset': '纸张预设',
      'pref.totalMode': '总计口径',
      'pref.contextMode': '已用上下文口径',
      'pref.currencyMode': '金额显示',
      'pref.usdToCny': 'USD → RMB 汇率',
      'pref.scope': '自动出票范围',
      'pref.exitScope': '退出汇总范围',
      'pref.outputDir': '输出目录',
      'pref.filenamePattern': '文件名模板',
      'ticketNoMode.session': '会话短码 · AI_日期_会话_T1_XXXX',
      'ticketNoMode.workspace': '工作区名称 · AI_日期_工作区_T1_XXXX',
      'hint.title': '自动给标题套上 [ ] 括号。',
      'hint.ticketNoMode': '对小票号显示开启后新生成的小票生效；已有小票保留原号。',
      'hint.billingRange': '默认取本张小票所含任务的起止时间；任务明细按轮展示时间与耗时。',
      'hint.cacheHit': '缓存命中 = 缓存读取 ÷（输入 + 缓存读取 + 缓存写入），向下保留 1 位小数。',
      'hint.footer': '支持换行；留空则隐藏底部文案。',
      'hint.outputDir': '绝对路径或 ~/ 开头；相对路径会落在数据目录下。',
      'hint.filenamePattern': '变量：{date} {session} {turn} {scope} {kind} {ticket} {id}',
      'hint.preset': '选预设会同时改纸张与油墨颜色，再微调会记为自定义。',
      'hint.showPricing': '未命中价目表时显示“未配置单价”，不会伪造金额。',
      'hint.trigger': '自动出票只在本机处理，不上传会话内容。',
      'hint.png': 'PNG 由浏览器 Canvas 按当前样式即时绘制；DSH 关闭时至少落盘 JSON 与 SVG。',
      'group.fields': '文案字段',
      'group.visibility': '显示哪些内容',
      'group.formula': '统计口径与金额',
      'group.auto': '触发开关',
      'group.archive': '存档与导出',
      'pricing.intro': '自定义单价优先；未匹配时读取 models.dev 公开目录，离线回退到内置参考价。单位：USD / 1M tokens。',
      'pricing.catalog': '公开价目录',
      'pricing.ready': '已加载',
      'pricing.unavailable': '离线 · 使用内置参考价',
      'pricing.fetched': '抓取时间',
      'pricing.custom': '自定义单价',
      'pricing.empty': '还没有自定义单价。未匹配到价格的模型会显示“未匹配单价”。',
      'pricing.matchHint': '第一条匹配的规则生效；供应商留空匹配全部，模型支持精确、后缀或包含。',
      'pricing.name': '名称',
      'pricing.provider': '供应商（留空=全部）',
      'pricing.model': '模型匹配',
      'pricing.input': '输入 $/M',
      'pricing.output': '输出 $/M',
      'pricing.cacheRead': '缓存读 $/M',
      'pricing.cacheWrite': '缓存写 $/M',
      'history.empty': '还没有历史小票。',
      'history.clear': '清空记录',
      'history.confirmClear': '清空历史列表？已生成的文件会保留在输出目录。',
      'history.count': '共 {n} 张',
      'history.keepFiles': '只清空列表，文件保留',
      'toast.generated': 'AI 小票已生成',
      'toast.saved': '已保存 PNG',
      'toast.copied': '已复制图片',
      'toast.copyFailed': '复制失败：{message}',
      'toast.error': '操作失败：{message}',
      'toast.settingsError': '设置保存失败：{message}',
      'toast.svgSaved': 'SVG 已下载',
      'toast.cleared': '历史记录已清空',
      'toast.pngSaved': 'PNG 已保存到输出目录',
      'toast.uploadFailed': 'PNG 已生成，但未能写入输出目录：{message}',
      'toast.noSession': '先打开一个会话再出票',
      'toast.noReceipt': '还没有可保存的小票',
      'toast.noUsage': '当前会话还没有可结账的用量',
      'toast.loading': '正在加载小票…',
      'toast.already': '已是最新',
      'common.loading': '加载中…',
      'common.unknown': '未知',
      'common.sample': '示例',
    }

    const EN = {
      nav: 'AI receipts',
      'header.btn': 'Receipt',
      'header.aria': 'Print an AI receipt for this conversation',
      'studio.kicker': 'RECEIPT STUDIO',
      'studio.title': 'AI receipts',
      'studio.subtitle': 'Settle token usage at the end of every turn, on exit, or on demand. Tune the paper, fields, triggers, and prices.',
      'studio.autoOn': 'Auto receipts on',
      'studio.autoOff': 'Auto receipts off',
      'studio.autoHint': 'Turning this off stops automatic receipts and popups. Manual printing still works.',
      'tabs.style': 'Style',
      'tabs.content': 'Content',
      'tabs.trigger': 'Triggers & storage',
      'tabs.pricing': 'Pricing',
      'tabs.history': 'History',
      'actions.print': 'Print this conversation',
      'actions.printing': 'Printing…',
      'actions.savePng': 'Save PNG',
      'actions.copy': 'Copy image',
      'actions.copying': 'Copying…',
      'actions.svg': 'Download SVG',
      'actions.customize': 'Open / customize',
      'actions.close': 'Close',
      'actions.refresh': 'Refresh',
      'actions.retry': 'Retry',
      'actions.addPrice': 'Add custom price',
      'actions.remove': 'Remove',
      'actions.clearHistory': 'Clear history',
      'actions.reset': 'Reset defaults',
      'actions.saving': 'Saving…',
      'actions.saved': 'Saved',
      'actions.applyDir': 'Apply folder',
      'preview.title': 'Live preview',
      'preview.sample': 'Style sample',
      'preview.actual': 'Current receipt',
      'preview.noSession': 'Open a conversation, or send a message first.',
      'preview.empty': 'No real receipt yet. Send a message or print this conversation.',
      'preview.trigger': 'Trigger',
      'preview.scope': 'Scope',
      'preview.files': 'Archive',
      'preview.savedSvg': 'SVG saved',
      'preview.pngPending': 'PNG will be filled when a page is open',
      'preview.sampleHint': 'Showing sample data with your current style until a real receipt exists.',
      'trigger.turn': 'Turn finished',
      'trigger.manual': 'Manual',
      'trigger.exit': 'DSH exit',
      'trigger.session-end': 'Session closed',
      'scope.turn': 'Single turn',
      'scope.session': 'Whole conversation',
      'preset.classic': 'Warm classic',
      'preset.white': 'Pure white',
      'preset.kraft': 'Kraft paper',
      'preset.midnight': 'Midnight ink',
      'preset.custom': 'Custom',
      'font.mono': 'Mono · Cascadia / Consolas',
      'font.sans': 'Sans · Segoe UI / YaHei',
      'font.serif': 'Serif · Georgia / Songti',
      'total.io': 'Input + output (legacy default)',
      'total.all': 'Input + output + cache read/write (default)',
      'total.provider': 'Provider totalTokens',
      'context.latest': 'Latest request',
      'context.max': 'Peak',
      'context.sum': 'Cumulative input + cache',
      'currency.both': 'USD + RMB',
      'currency.usd': 'USD only',
      'currency.cny': 'RMB only',
      'locale.zh': '中文',
      'locale.en': 'English',
      'pref.enabled': 'Master auto-receipt switch',
      'pref.autoTurn': 'Print after every finished turn',
      'pref.autoExit': 'Print an exit summary when DSH closes',
      'pref.autoSessionEnd': 'Print when a session closes',
      'pref.autoShow': 'Show the receipt popup automatically',
      'pref.autoSavePng': 'Also save PNG to the output folder',
      'pref.autoDownload': 'Auto-download PNG to the browser downloads folder',
      'pref.skipSubagents': 'Skip automatic receipts for subagent sessions',
      'pref.showTitle': 'Show title',
      'pref.showBrand': 'Show thank-you / brand line',
      'pref.showSessionTitle': 'Show conversation title (private, off by default)',
      'pref.showTicketNo': 'Show ticket number',
      'pref.showDate': 'Show date and time',
      'pref.showBillingRange': 'Show billing period',
      'pref.showTaskTimeline': 'Show task / time details',
      'pref.ticketNoMode': 'Ticket number preset',
      'pref.showMeta': 'Show provider / model / context',
      'pref.showBreakdown': 'Show token breakdown',
      'pref.showCacheWrite': 'Show cache write in breakdown',
      'pref.showCacheHit': 'Show cache hit rate in breakdown',
      'pref.showReasoning': 'Show reasoning tokens in breakdown',
      'pref.showTotal': 'Show total row',
      'pref.showPricing': 'Show estimated costs',
      'pref.showPriceMeta': 'Show price mapping / date / note',
      'pref.showFooter': 'Show footer text',
      'pref.showBarcode': 'Show barcode',
      'pref.serrated': 'Serrated paper edges',
      'pref.showShadow': 'Paper shadow',
      'pref.grain': 'Paper grain',
      'pref.title': 'Title',
      'pref.brandLine': 'Thank-you / brand line',
      'pref.footer': 'Footer text',
      'pref.priceNote': 'Price note',
      'pref.paperColor': 'Paper color',
      'pref.inkColor': 'Ink color',
      'pref.fontFamily': 'Typeface',
      'pref.fontSize': 'Font size',
      'pref.paperWidth': 'Paper width',
      'pref.tilt': 'Tilt',
      'pref.pngScale': 'PNG scale',
      'pref.receiptLocale': 'Receipt language',
      'pref.preset': 'Paper preset',
      'pref.totalMode': 'Total formula',
      'pref.contextMode': 'Context-used formula',
      'pref.currencyMode': 'Currency display',
      'pref.usdToCny': 'USD → RMB rate',
      'pref.scope': 'Auto receipt scope',
      'pref.exitScope': 'Exit summary scope',
      'pref.outputDir': 'Output folder',
      'pref.filenamePattern': 'Filename pattern',
      'ticketNoMode.session': 'Session code · AI_date_session_T1_XXXX',
      'ticketNoMode.workspace': 'Workspace name · AI_date_workspace_T1_XXXX',
      'hint.title': 'Brackets are added automatically.',
      'hint.ticketNoMode': 'Applies to receipts generated after this change; archived receipts keep their numbers.',
      'hint.billingRange': 'Uses the included tasks’ start/end times; task details list each turn’s clock range and duration.',
      'hint.cacheHit': 'Cache hit = cache read ÷ (input + cache read + cache write), rounded down to one decimal.',
      'hint.footer': 'Line breaks are supported; leave empty to hide the footer.',
      'hint.outputDir': 'Use an absolute path or ~/; relative paths land under the data folder.',
      'hint.filenamePattern': 'Variables: {date} {session} {turn} {scope} {kind} {ticket} {id}',
      'hint.preset': 'Choosing a preset sets paper and ink; tweaking afterward marks it custom.',
      'hint.showPricing': 'Unmatched models show “No price”; amounts are never invented.',
      'hint.trigger': 'Automatic receipts are processed locally; conversation content is never uploaded.',
      'hint.png': 'PNG is drawn by browser Canvas with the current style. On DSH exit at least JSON and SVG are archived.',
      'group.fields': 'Copy fields',
      'group.visibility': 'Visible content',
      'group.formula': 'Totals & amounts',
      'group.auto': 'Trigger switches',
      'group.archive': 'Archive & export',
      'pricing.intro': 'Custom prices win. Otherwise public models.dev rates are used, with a built-in offline fallback. Unit: USD / 1M tokens.',
      'pricing.catalog': 'Public catalog',
      'pricing.ready': 'Loaded',
      'pricing.unavailable': 'Offline · built-in fallback rates',
      'pricing.fetched': 'Fetched at',
      'pricing.custom': 'Custom prices',
      'pricing.empty': 'No custom prices yet. Unmatched models display “No price”.',
      'pricing.matchHint': 'First matching rule wins. Empty provider matches all; model supports exact, suffix, or contains.',
      'pricing.name': 'Name',
      'pricing.provider': 'Provider (empty = all)',
      'pricing.model': 'Model match',
      'pricing.input': 'Input $/M',
      'pricing.output': 'Output $/M',
      'pricing.cacheRead': 'Cache read $/M',
      'pricing.cacheWrite': 'Cache write $/M',
      'history.empty': 'No receipt history yet.',
      'history.clear': 'Clear history',
      'history.confirmClear': 'Clear the history list? Generated files stay in the output folder.',
      'history.count': '{n} receipts',
      'history.keepFiles': 'List only; files stay on disk',
      'toast.generated': 'AI receipt generated',
      'toast.saved': 'PNG saved',
      'toast.copied': 'Image copied',
      'toast.copyFailed': 'Copy failed: {message}',
      'toast.error': 'Action failed: {message}',
      'toast.settingsError': 'Could not save settings: {message}',
      'toast.svgSaved': 'SVG downloaded',
      'toast.cleared': 'History cleared',
      'toast.pngSaved': 'PNG saved to the output folder',
      'toast.uploadFailed': 'PNG generated but could not be written to the output folder: {message}',
      'toast.noSession': 'Open a conversation before printing',
      'toast.noReceipt': 'There is no receipt to save yet',
      'toast.noUsage': 'This conversation has no billable usage yet',
      'toast.loading': 'Loading receipt…',
      'toast.already': 'Already up to date',
      'common.loading': 'Loading…',
      'common.unknown': 'Unknown',
      'common.sample': 'Sample',
    }

    const DICT = { zh: ZH, en: EN }
    const FONT_STACKS = {
      mono: '"Cascadia Mono", "Consolas", "Microsoft YaHei", "Noto Sans SC", monospace',
      sans: '"Inter", "Segoe UI", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      serif: '"Georgia", "Songti SC", "SimSun", serif',
    }
    const PRESETS = [
      { id: 'classic', paperColor: '#f1efe9', inkColor: '#1c1a17' },
      { id: 'white', paperColor: '#ffffff', inkColor: '#171717' },
      { id: 'kraft', paperColor: '#d9bd91', inkColor: '#2b1d10' },
      { id: 'midnight', paperColor: '#1b1e24', inkColor: '#eee8dc' },
    ]
    const DEFAULT_UI_PREFS = {
      enabled: true, autoTurn: true, autoExit: true, autoSessionEnd: false, autoShow: true,
      autoSavePng: true, autoDownload: false, scope: 'turn', exitScope: 'session', skipSubagents: true,
      receiptLocale: 'zh', title: 'AI 结账', brandLine: '感谢使用 DeepSeek Harness',
      footer: '窗口没爆，余额先爆了。', priceNote: '按公开目录价估算，仅供参考',
      showTitle: true, showBrand: true, showSessionTitle: false, showTicketNo: true, showDate: true,
      showBillingRange: true, showTaskTimeline: true, ticketNoMode: 'session',
      showMeta: true, showBreakdown: true, showCacheWrite: false, showCacheHit: true, showReasoning: false, showTotal: true,
      showPricing: true, showPriceMeta: true, showFooter: true, showBarcode: false,
      totalMode: 'all', totalModeVersion: 2, contextMode: 'latest', currencyMode: 'both', usdToCny: 7.25,
      preset: 'classic', paperColor: '#f1efe9', inkColor: '#1c1a17', fontFamily: 'mono',
      fontSize: 13.5, paperWidth: 360, tilt: 0, serrated: true, showShadow: true, grain: true, pngScale: 3,
      outputDir: '', filenamePattern: '{date}_{session}_{scope}_T{turn}', customPrices: [],
    }

    const LABELS = {
      zh: {
        ticketNo: '小票号', date: '日期', billingRange: '开票时间范围', taskTime: '任务 / 时间', duration: '耗时',
        supplier: '供应商', model: '模型', context: '已用上下文',
        item: '项目', tokenHeader: 'TOKEN', input: '输入 Tokens', output: '输出 Tokens',
        cacheRead: '缓存读取', cacheHit: '缓存命中', cacheWrite: '缓存写入', reasoning: '推理 Tokens', total: '总计',
        usd: 'USD 预估', cny: 'RMB 预估', mapping: '价格映射', priceDate: '价格日期',
        priceNote: '价格说明', unpriced: '未配置单价', unpricedHint: '未匹配公开价', tokens: 'Tokens',
      },
      en: {
        ticketNo: 'Ticket no.', date: 'Date', billingRange: 'Billing period', taskTime: 'Task / time', duration: 'Duration',
        supplier: 'Provider', model: 'Model', context: 'Context used',
        item: 'Item', tokenHeader: 'TOKEN', input: 'Input Tokens', output: 'Output Tokens',
        cacheRead: 'Cache Read', cacheHit: 'Cache hit', cacheWrite: 'Cache Write', reasoning: 'Reasoning Tokens', total: 'TOTAL',
        usd: 'USD EST.', cny: 'RMB EST.', mapping: 'Price mapping', priceDate: 'Price date',
        priceNote: 'Price note', unpriced: 'No price', unpricedHint: 'No public price matched', tokens: 'Tokens',
      },
    }

    function normalizeUiPrefs(input) {
      return { ...DEFAULT_UI_PREFS, ...(input && typeof input === 'object' ? input : {}) }
    }

    function formatInt(value) {
      const n = Number(value)
      if (!Number.isFinite(n)) return '0'
      return Math.round(Math.max(0, n)).toLocaleString('en-US')
    }

    function pad2(n) { return String(n).padStart(2, '0') }
    function formatDateTime(timestamp) {
      const d = new Date(timestamp)
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
    }
    function formatShortDateTime(timestamp) {
      const d = new Date(timestamp)
      return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
    }

    function validTimestamp(value) {
      const n = Number(value)
      return Number.isFinite(n) && n > 0 ? n : 0
    }

    function formatDuration(milliseconds) {
      const ms = Math.max(0, Number(milliseconds) || 0)
      if (ms < 1000) return '<1s'
      if (ms < 60_000) {
        const seconds = ms / 1000
        return `${seconds < 10 ? seconds.toFixed(1).replace(/\.0$/, '') : Math.round(seconds)}s`
      }
      if (ms < 3_600_000) {
        return `${Math.floor(ms / 60_000)}m ${pad2(Math.round((ms % 60_000) / 1000))}s`
      }
      return `${Math.floor(ms / 3_600_000)}h ${pad2(Math.floor((ms % 3_600_000) / 60_000))}m`
    }

    function formatBillingRange(start, end) {
      let from = validTimestamp(start)
      let to = validTimestamp(end)
      if (from === 0 || to === 0) return ''
      if (to < from) [from, to] = [to, from]
      const a = new Date(from)
      const b = new Date(to)
      const startDay = `${a.getFullYear()}-${pad2(a.getMonth() + 1)}-${pad2(a.getDate())}`
      if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()) {
        return `${startDay} ${pad2(a.getHours())}:${pad2(a.getMinutes())}:${pad2(a.getSeconds())}~${pad2(b.getHours())}:${pad2(b.getMinutes())}:${pad2(b.getSeconds())}`
      }
      if (a.getFullYear() === b.getFullYear()) {
        return `${startDay} ${pad2(a.getHours())}:${pad2(a.getMinutes())}~${pad2(b.getMonth() + 1)}-${pad2(b.getDate())} ${pad2(b.getHours())}:${pad2(b.getMinutes())}`
      }
      return `${startDay} ${pad2(a.getHours())}:${pad2(a.getMinutes())}~${b.getFullYear()}-${pad2(b.getMonth() + 1)}-${pad2(b.getDate())} ${pad2(b.getHours())}:${pad2(b.getMinutes())}`
    }

    function formatTaskTime(task) {
      let from = validTimestamp(task?.start)
      let to = validTimestamp(task?.end) || from
      if (from === 0) return '—'
      if (to < from) [from, to] = [to, from]
      const a = new Date(from)
      const b = new Date(to)
      const sameDay = a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
      let prefix
      if (sameDay) {
        prefix = `${pad2(a.getHours())}:${pad2(a.getMinutes())}:${pad2(a.getSeconds())}~${pad2(b.getHours())}:${pad2(b.getMinutes())}:${pad2(b.getSeconds())}`
      } else if (to - from < 86_400_000) {
        prefix = `${pad2(a.getHours())}:${pad2(a.getMinutes())}~${pad2(b.getHours())}:${pad2(b.getMinutes())}`
      } else {
        prefix = `${pad2(a.getMonth() + 1)}-${pad2(a.getDate())}~${pad2(b.getMonth() + 1)}-${pad2(b.getDate())}`
      }
      return `${prefix} · ${formatDuration(to - from)}`
    }

    function turnLabel(turn, locale) {
      return locale === 'en' ? `Turn ${turn}` : `第 ${turn} 轮`
    }

    function calcTotal(totals, mode = 'all') {
      const t = totals || {}
      const input = Number(t.input) || 0
      const output = Number(t.output) || 0
      const cacheRead = Number(t.cacheRead) || 0
      const cacheWrite = Number(t.cacheWrite) || 0
      if (mode === 'all') return input + output + cacheRead + cacheWrite
      if (mode === 'provider') {
        const provider = Number(t.providerTotal)
        return Number.isFinite(provider) && provider > 0 ? provider : input + output + cacheRead + cacheWrite
      }
      return input + output
    }

    function formatCacheHit(totals, decimalPlaces = 1) {
      const t = totals || {}
      const positive = (value) => {
        const n = Number(value)
        return Number.isFinite(n) ? Math.max(0, n) : 0
      }
      const input = positive(t.input)
      const cacheRead = positive(t.cacheRead)
      const cacheWrite = positive(t.cacheWrite)
      const prompt = input + cacheRead + cacheWrite
      if (prompt <= 0) return ''
      const rate = Math.min(1, cacheRead / prompt)
      const places = Math.max(0, Math.min(2, Math.trunc(Number(decimalPlaces) || 0)))
      const factor = 10 ** places
      const units = Math.floor(rate * 100 * factor + 1e-9)
      if (units >= 100 * factor) return '100%'
      const whole = Math.floor(units / factor)
      const fraction = units % factor
      if (places === 0 || fraction === 0) return `${whole}%`
      return `${whole}.${String(fraction).padStart(places, '0')}%`
    }

    function calcContext(receipt, mode) {
      const t = receipt?.totals || {}
      const latest = Number(t.contextLatest) || 0
      const max = Number(t.contextMax) || 0
      const sum = Number(t.contextSum) || 0
      if (mode === 'max') return max || latest || sum
      if (mode === 'sum') return sum || max || latest
      return latest || max || sum
    }

    function fnvBits(text, count = 48) {
      const bits = []
      let hash = 0x811c9dc5
      for (let i = 0; i < text.length; i += 1) {
        hash ^= text.charCodeAt(i)
        hash = Math.imul(hash, 0x01000193)
      }
      for (let i = 0; i < count; i += 1) bits.push(((hash >>> (i % 24)) ^ (i * 17)) & 1)
      return bits
    }

    function buildView(receipt, rawPrefs) {
      const prefs = normalizeUiPrefs(rawPrefs)
      const locale = prefs.receiptLocale === 'en' ? 'en' : 'zh'
      const L = LABELS[locale]
      const totals = receipt?.totals || {}
      const rawTitle = String(prefs.title || '').trim()
      const title = /^[\[【].*[\]】]$/.test(rawTitle) ? rawTitle : `[ ${rawTitle} ]`
      const topRows = []
      if (prefs.showTicketNo) topRows.push({ label: L.ticketNo, value: receipt?.ticketNo || '—' })
      if (prefs.showDate) topRows.push({ label: L.date, value: formatDateTime(receipt?.generatedAt || Date.now()) })
      const billingRange = formatBillingRange(receipt?.rangeStart, receipt?.rangeEnd)
      if (prefs.showBillingRange && billingRange !== '') {
        topRows.push({ label: L.billingRange, value: billingRange })
      }

      const sections = []
      if (prefs.showMeta) {
        sections.push({
          type: 'meta', sep: 'double',
          rows: [
            { label: L.supplier, value: receipt?.provider || '—' },
            { label: L.model, value: receipt?.model || 'unknown' },
            { label: L.context, value: formatInt(calcContext(receipt, prefs.contextMode)) },
          ],
        })
      }
      if (prefs.showTaskTimeline && Array.isArray(receipt?.tasks) && receipt.tasks.length > 0) {
        const rows = receipt.tasks.map((task) => ({
          label: turnLabel(Number(task.turn) || 0, locale),
          value: formatTaskTime(task),
        }))
        const omitted = Math.max(0, Number(receipt.tasksOmitted) || 0)
        if (omitted > 0) {
          rows.push({
            label: locale === 'en' ? `… ${omitted} more turns` : `… 另有 ${omitted} 轮`,
            value: '',
          })
        }
        sections.push({
          type: 'timeline', sep: 'dashed',
          header: { label: L.taskTime, value: L.duration },
          rows,
        })
      }
      if (prefs.showBreakdown) {
        const rows = [
          { label: L.input, value: formatInt(totals.input) },
          { label: L.output, value: formatInt(totals.output) },
          { label: L.cacheRead, value: formatInt(totals.cacheRead) },
        ]
        if (prefs.showCacheWrite) rows.push({ label: L.cacheWrite, value: formatInt(totals.cacheWrite) })
        if (prefs.showCacheHit) {
          const cacheHit = formatCacheHit(totals)
          if (cacheHit !== '') rows.push({ label: L.cacheHit, value: cacheHit })
        }
        if (prefs.showReasoning) rows.push({ label: L.reasoning, value: formatInt(totals.reasoning) })
        sections.push({ type: 'items', sep: 'dashed', header: { label: L.item, value: L.tokenHeader }, rows })
      }
      if (prefs.showTotal) {
        sections.push({
          type: 'total', sep: 'double',
          row: { label: L.total, value: `${formatInt(calcTotal(totals, prefs.totalMode))} ${L.tokens}` },
        })
      }
      if (prefs.showPricing) {
        const rows = []
        const cost = receipt?.costUsd
        if (cost === null || cost === undefined || !Number.isFinite(Number(cost))) {
          rows.push({ label: prefs.currencyMode === 'cny' ? L.cny : L.usd, value: L.unpriced })
        } else {
          if (prefs.currencyMode !== 'cny') rows.push({ label: L.usd, value: `$${Number(cost).toFixed(6)}` })
          if (prefs.currencyMode !== 'usd') rows.push({ label: L.cny, value: `¥${(Number(cost) * Number(prefs.usdToCny || 0)).toFixed(4)}` })
        }
        const meta = []
        if (prefs.showPriceMeta) {
          let mapping = receipt?.pricing?.mapping || L.unpricedHint
          if (receipt?.pricing?.status === 'partial' && receipt?.pricing?.unpriced > 0) {
            mapping += ` · ${receipt.pricing.unpriced} ${locale === 'en' ? 'unpriced' : '项未定价'}`
          }
          meta.push({ label: L.mapping, value: mapping })
          meta.push({ label: L.priceDate, value: receipt?.pricing?.priceDate || '—' })
          meta.push({ label: L.priceNote, value: prefs.priceNote })
        }
        if (rows.length > 0 || meta.length > 0) sections.push({ type: 'pricing', sep: 'dashed', rows, meta })
      }
      if (prefs.showFooter && String(prefs.footer || '').trim() !== '') {
        sections.push({ type: 'footer', sep: 'double', text: String(prefs.footer).trim() })
      }
      return {
        width: Number(prefs.paperWidth) || 360,
        title, brandLine: prefs.brandLine,
        sessionTitle: prefs.showSessionTitle && receipt?.sessionTitle ? receipt.sessionTitle : '',
        topRows, sections,
        barcode: prefs.showBarcode ? fnvBits(receipt?.ticketNo || receipt?.id || 'AI') : [],
        fonts: { stack: FONT_STACKS[prefs.fontFamily] || FONT_STACKS.mono, fontSize: Number(prefs.fontSize) || 13.5 },
        colors: { paper: prefs.paperColor || '#f1efe9', ink: prefs.inkColor || '#1c1a17' },
        flags: { serrated: prefs.serrated !== false, shadow: prefs.showShadow !== false, grain: prefs.grain !== false, tilt: Number(prefs.tilt) || 0 },
      }
    }

    function sampleReceipt(rawPrefs) {
      const prefs = normalizeUiPrefs(rawPrefs)
      const now = Date.now()
      const start = now - 32000
      const end = now - 1000
      return {
        id: 'sample',
        ticketNo: prefs.ticketNoMode === 'workspace' ? 'AI_20261225_MY-WORKSPACE_T1_8F2A' : 'AI_20261225_DEMO_T1_8F2A',
        sessionId: 'sample-session',
        sessionTitle: '把这段对话打印成一张热敏纸小票', provider: 'opencode-go',
        model: 'deepseek-v4.1-flash', turn: 1, turnCount: 1, messageCount: 7,
        scope: 'turn', trigger: 'manual', generatedAt: now,
        rangeStart: start, rangeEnd: end,
        tasks: [{ turn: 1, start, end, input: 138745, output: 34535, messageCount: 7 }],
        tasksOmitted: 0,
        totals: {
          input: 138745, output: 34535, cacheRead: 12407040, cacheWrite: 0, reasoning: 0,
          providerTotal: 12580320, contextLatest: 12545785, contextMax: 12545785, contextSum: 12545785,
        },
        costUsd: 0.078754,
        pricing: { status: 'complete', mapping: 'opencode-go/deepseek-v4.1-flash', priceDate: '2026-12-25', priced: 7, unpriced: 0 },
        files: {},
      }
    }

    async function api(path, options = {}) {
      const init = { method: options.method || 'GET', cache: 'no-store', headers: { accept: 'application/json' } }
      if (options.body !== undefined) {
        init.headers['content-type'] = 'application/json'
        init.body = JSON.stringify(options.body)
      }
      const response = await fetch(API + path, init)
      let data = {}
      try { data = await response.json() } catch { /* keep empty */ }
      if (!response.ok || data.ok === false) {
        const error = new Error(data.error || `HTTP ${response.status}`)
        error.status = response.status
        throw error
      }
      return data
    }

    function withTimeout(promise, ms) {
      let timer
      return Promise.race([
        promise.finally(() => clearTimeout(timer)),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms) }),
      ])
    }

    function triggerDownload(blob, filename) {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'receipt.png'
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1200)
    }

    function filenameFor(receipt, ext) {
      const base = receipt?.files?.baseName || receipt?.id || 'ai-receipt'
      return `${base}.${ext}`
    }

    // ─────────────────────────────────────────────────────────────
    // Receipt → PNG (Canvas). Uses the same semantic view as DOM/SVG.
    // ─────────────────────────────────────────────────────────────
    function contextFont(view, size, weight) {
      return `${weight || 400} ${size}px ${view.fonts.stack}`
    }

    function fitCanvasText(ctx, text, maxWidth, font) {
      const value = String(text ?? '')
      ctx.font = font
      if (ctx.measureText(value).width <= maxWidth) return value
      const chars = Array.from(value)
      let lo = 0
      let hi = chars.length
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        if (ctx.measureText(`${chars.slice(0, mid).join('')}…`).width <= maxWidth) lo = mid
        else hi = mid - 1
      }
      return `${chars.slice(0, Math.max(0, lo)).join('')}…`
    }

    function wrapCanvasText(ctx, text, maxWidth, font) {
      const value = String(text ?? '')
      const lines = []
      ctx.font = font
      for (const paragraph of value.split('\n')) {
        if (paragraph.length === 0) { lines.push(''); continue }
        const tokens = []
        let word = ''
        for (const ch of Array.from(paragraph)) {
          const code = ch.codePointAt(0) || 0
          if (/\s/.test(ch)) {
            if (word !== '') { tokens.push(word); word = '' }
            tokens.push(' ')
          } else if (code > 0x2e7f) {
            if (word !== '') { tokens.push(word); word = '' }
            tokens.push(ch)
          } else {
            word += ch
            if (ch === '/' || ch === '-') { tokens.push(word); word = '' }
          }
        }
        if (word !== '') tokens.push(word)
        let line = ''
        const pushLongToken = (token) => {
          for (const ch of Array.from(token)) {
            if (line !== '' && ctx.measureText(line + ch).width > maxWidth) {
              lines.push(line.trimEnd())
              line = ''
            }
            line += ch
          }
        }
        for (const token of tokens) {
          if (ctx.measureText(token).width > maxWidth) {
            if (line !== '') { lines.push(line.trimEnd()); line = '' }
            pushLongToken(token)
            continue
          }
          if (line !== '' && ctx.measureText(line + token).width > maxWidth) {
            lines.push(line.trimEnd())
            line = token.trimStart()
          } else {
            line += token
          }
        }
        lines.push(line.trimEnd())
      }
      return lines.length > 0 ? lines : ['']
    }

    function buildCanvasLayout(view, prefs) {
      const W = view.width
      const fs = view.fonts.fontSize
      const pad = Math.max(24, Math.round(fs * 1.65))
      const measureCanvas = document.createElement('canvas')
      const mctx = measureCanvas.getContext('2d')
      const ops = []
      let y = Math.round(fs * 2.05)
      const fontFor = (size, weight) => contextFont(view, size, weight)

      const addText = (text, x, opts = {}) => {
        if (text === '' || text === undefined || text === null) return
        ops.push({
          kind: 'text', text: String(text), x, y: opts.y === undefined ? y : opts.y,
          size: opts.size || fs, weight: opts.weight || 400, anchor: opts.anchor || 'start',
          opacity: opts.opacity === undefined ? 1 : opts.opacity, spacing: opts.spacing || 0,
        })
      }
      const addLine = (dash, atY = y) => {
        ops.push({ kind: 'line', x1: pad, x2: W - pad, y: atY, dash, width: dash ? 1 : 1.5 })
      }
      const addRow = (row, opts = {}) => {
        const size = opts.size || fs
        const valueSize = opts.valueSize || size
        const available = W - pad * 2
        const valueMax = available * (opts.valueShare || 0.62)
        const labelMax = available - valueMax - 8
        const labelFont = fontFor(size, opts.weight)
        const valueFont = fontFor(valueSize, opts.valueWeight || opts.weight)
        addText(fitCanvasText(mctx, row.label, labelMax, labelFont), pad, {
          size, weight: opts.weight || 400, opacity: opts.opacity === undefined ? 0.94 : opts.opacity,
        })
        addText(fitCanvasText(mctx, row.value, valueMax, valueFont), W - pad, {
          size: valueSize, weight: opts.valueWeight || opts.weight || 400, anchor: 'end',
          opacity: opts.opacity === undefined ? 0.98 : opts.opacity,
        })
        y += Math.round(size * 1.72)
      }
      const addSeparator = (kind) => {
        // `y` is the baseline of the next row. Draw separators in the gap
        // above it so ascenders never collide with the rules.
        y += Math.round(fs * 0.62)
        const lineBase = y - Math.round(fs * 1.25)
        if (kind === 'double') {
          addLine(false, lineBase)
          addLine(false, lineBase + 4)
        } else {
          addLine(true, lineBase + 2)
        }
      }

      if (prefs.showTitle) {
        addText(view.title, W / 2, { size: fs * 1.55, weight: 600, anchor: 'middle', spacing: 2 })
        y += Math.round(fs * 2.12)
      }
      if (view.brandLine) {
        const lines = wrapCanvasText(mctx, view.brandLine, W - pad * 2, fontFor(fs * 1.02, 500))
        for (const line of lines) {
          addText(line, W / 2, { size: fs * 1.02, weight: 500, anchor: 'middle', opacity: 0.94 })
          y += Math.round(fs * 1.78)
        }
        y += Math.round(fs * 0.12)
      }
      if (view.sessionTitle) {
        const lines = wrapCanvasText(mctx, view.sessionTitle, W - pad * 2, fontFor(fs * 0.82, 400)).slice(0, 2)
        for (const line of lines) {
          addText(line, W / 2, { size: fs * 0.82, anchor: 'middle', opacity: 0.7 })
          y += Math.round(fs * 1.42)
        }
        y += Math.round(fs * 0.22)
      }
      for (const row of view.topRows) addRow(row, { opacity: 0.92, size: fs * 0.82, valueShare: 0.74 })

      for (const section of view.sections) {
        addSeparator(section.sep)
        if (section.type === 'meta') {
          for (const row of section.rows) addRow(row, { valueShare: 0.68 })
        } else if (section.type === 'timeline') {
          addRow(section.header, { opacity: 0.68, size: fs * 0.9, valueShare: 0.22 })
          y += Math.round(fs * 0.15)
          addLine(true, y - Math.round(fs * 0.9))
          y += Math.round(fs * 0.4)
          for (const row of section.rows) addRow(row, { size: fs * 0.92, valueShare: 0.76 })
        } else if (section.type === 'items') {
          addRow(section.header, { opacity: 0.68, size: fs * 0.95 })
          y += Math.round(fs * 0.15)
          addLine(true, y - Math.round(fs * 0.9))
          y += Math.round(fs * 0.4)
          for (const row of section.rows) addRow(row)
        } else if (section.type === 'total') {
          y += Math.round(fs * 0.12)
          addRow(section.row, { size: fs * 1.12, weight: 600, valueWeight: 600 })
        } else if (section.type === 'pricing') {
          for (const row of section.rows) addRow(row, { opacity: 0.94 })
          for (const row of section.meta) {
            const size = fs * 0.86
            const valueMax = (W - pad * 2) * 0.64
            const lines = wrapCanvasText(mctx, row.value, valueMax, fontFor(size, 400)).slice(0, 3)
            addText(fitCanvasText(mctx, row.label, W - pad * 2 - valueMax - 8, fontFor(size, 400)), pad, { size, opacity: 0.7 })
            lines.forEach((line, index) => {
              addText(fitCanvasText(mctx, line, valueMax, fontFor(size, 400)), W - pad, {
                size, anchor: 'end', opacity: 0.82, y: y + index * Math.round(size * 1.38),
              })
            })
            y += Math.round(size * 1.38) * Math.max(1, lines.length) + Math.round(fs * 0.12)
          }
        } else if (section.type === 'footer') {
          y += Math.round(fs * 0.18)
          const lines = wrapCanvasText(mctx, section.text, W - pad * 2, fontFor(fs * 1.06, 600))
          for (const line of lines) {
            addText(fitCanvasText(mctx, line, W - pad * 2, fontFor(fs * 1.06, 600)), W / 2, {
              size: fs * 1.06, weight: 600, anchor: 'middle',
            })
            y += Math.round(fs * 1.72)
          }
        }
      }

      if (view.barcode.length > 0) {
        y += Math.round(fs * 0.75)
        const unit = 1.35
        const bars = []
        let total = 0
        for (const bit of view.barcode) {
          const w = bit ? unit * 1.9 : unit
          bars.push({ x: total, w })
          total += w + unit * 1.15
        }
        const start = (W - total) / 2
        for (const bar of bars) {
          ops.push({ kind: 'bar', x: start + bar.x, y, w: bar.w, h: Math.round(fs * 1.55) })
        }
        y += Math.round(fs * 1.55) + Math.round(fs * 0.4)
      }
      const H = Math.max(Math.round(fs * 6), y + Math.round(fs * 2.1))
      return { W, H, ops, fs, pad }
    }

    function tracePaper(ctx, W, H, serrated) {
      ctx.beginPath()
      if (!serrated) {
        ctx.rect(0, 0, W, H)
        return
      }
      const teeth = 18
      const depth = 5
      const step = W / teeth
      ctx.moveTo(0, 0)
      for (let i = 0; i < teeth; i += 1) {
        ctx.lineTo((i + 0.5) * step, depth)
        ctx.lineTo((i + 1) * step, 0)
      }
      ctx.lineTo(W, H)
      for (let i = teeth - 1; i >= 0; i -= 1) {
        ctx.lineTo((i + 0.5) * step, H - depth)
        ctx.lineTo(i * step, H)
      }
      ctx.closePath()
    }

    function drawPaperLayer(ctx, layout, view) {
      const { W, H, ops, fs } = layout
      const ink = view.colors.ink
      const paper = view.colors.paper
      tracePaper(ctx, W, H, view.flags.serrated)
      ctx.fillStyle = paper
      ctx.fill()
      ctx.save()
      tracePaper(ctx, W, H, view.flags.serrated)
      ctx.clip()
      if (view.flags.grain) {
        let seed = (Math.round(W) * 997 + Math.round(fs * 10) * 131 + ops.length * 17) >>> 0
        const rand = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed / 4294967296
        }
        ctx.fillStyle = ink
        for (let i = 0; i < 1200; i += 1) {
          ctx.globalAlpha = 0.02 + rand() * 0.025
          ctx.fillRect(rand() * W, rand() * H, 0.45 + rand() * 0.9, 0.45 + rand() * 0.9)
        }
        ctx.globalAlpha = 1
      }
      ctx.textBaseline = 'alphabetic'
      for (const op of ops) {
        if (op.kind === 'text') {
          ctx.font = contextFont(view, op.size, op.weight)
          ctx.textAlign = op.anchor === 'middle' ? 'center' : op.anchor === 'end' ? 'right' : 'left'
          ctx.globalAlpha = op.opacity
          ctx.fillStyle = ink
          if ('letterSpacing' in ctx) ctx.letterSpacing = op.spacing ? `${op.spacing}px` : '0px'
          ctx.fillText(op.text, op.x, op.y)
        } else if (op.kind === 'line') {
          ctx.globalAlpha = 0.84
          ctx.strokeStyle = ink
          ctx.lineWidth = op.width
          ctx.setLineDash(op.dash ? [4, 4] : [])
          ctx.beginPath()
          ctx.moveTo(op.x1, op.y)
          ctx.lineTo(op.x2, op.y)
          ctx.stroke()
        } else if (op.kind === 'bar') {
          ctx.globalAlpha = 0.9
          ctx.fillStyle = ink
          ctx.fillRect(op.x, op.y, op.w, op.h)
        }
      }
      ctx.setLineDash([])
      ctx.globalAlpha = 1
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
      ctx.restore()
    }

    function buildReceiptCanvas(receipt, rawPrefs) {
      const prefs = normalizeUiPrefs(rawPrefs)
      const view = buildView(receipt, prefs)
      const layout = buildCanvasLayout(view, prefs)
      const { W, H } = layout
      const scale = Math.min(4, Math.max(1, Math.round(Number(prefs.pngScale) || 3)))
      const pad = view.flags.shadow ? 24 : 0
      const baseW = W + pad * 2
      const baseH = H + pad * 2
      const off = document.createElement('canvas')
      off.width = Math.ceil(baseW * scale)
      off.height = Math.ceil(baseH * scale)
      const octx = off.getContext('2d')
      octx.scale(scale, scale)
      octx.translate(pad, pad)
      if (view.flags.shadow) {
        octx.save()
        octx.shadowColor = 'rgba(0, 0, 0, 0.34)'
        octx.shadowBlur = 18
        octx.shadowOffsetY = 8
        octx.fillStyle = view.colors.paper
        tracePaper(octx, W, H, view.flags.serrated)
        octx.fill()
        octx.restore()
      }
      drawPaperLayer(octx, layout, view)
      const tilt = Number(view.flags.tilt) || 0
      if (Math.abs(tilt) < 0.01) return off
      const rad = (tilt * Math.PI) / 180
      const cos = Math.abs(Math.cos(rad))
      const sin = Math.abs(Math.sin(rad))
      const rotW = baseW * cos + baseH * sin
      const rotH = baseW * sin + baseH * cos
      const final = document.createElement('canvas')
      final.width = Math.ceil(rotW * scale)
      final.height = Math.ceil(rotH * scale)
      const fctx = final.getContext('2d')
      fctx.scale(scale, scale)
      fctx.translate(rotW / 2, rotH / 2)
      fctx.rotate(rad)
      fctx.drawImage(off, -baseW / 2, -baseH / 2, baseW, baseH)
      return final
    }

    async function renderReceiptPng(receipt, prefs) {
      const canvas = buildReceiptCanvas(receipt, prefs)
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((value) => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png')
      })
      return {
        blob,
        dataUrl: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height,
      }
    }

    // ─────────────────────────────────────────────────────────────
    // Tiny external store shared by the sidebar panel, header button,
    // auto-popup, and modal studio.
    // ─────────────────────────────────────────────────────────────
    function upsertLoaded(list, receipt) {
      const index = list.findIndex((item) => item.id === receipt.id)
      if (index >= 0) {
        const copy = list.slice()
        copy[index] = receipt
        return copy
      }
      return [...list, receipt].slice(-80)
    }

    function historyEntryOf(receipt) {
      return {
        id: receipt.id, rev: receipt.rev, sessionId: receipt.sessionId,
        sessionTitle: receipt.sessionTitle, provider: receipt.provider, model: receipt.model,
        scope: receipt.scope, trigger: receipt.trigger, turn: receipt.turn,
        turnCount: receipt.turnCount, messageCount: receipt.messageCount,
        generatedAt: receipt.generatedAt, ticketNo: receipt.ticketNo,
        totals: receipt.totals, costUsd: receipt.costUsd, pricing: receipt.pricing,
        files: receipt.files || {},
        hasPng: Boolean(receipt.files?.pngFile && !String(receipt.files.pngFile).startsWith('http')),
      }
    }

    function createStore(ctx) {
      const t = ctx.locale.bind(NS)
      const listeners = new Set()
      const seenIds = new Set()
      const pngCache = new Map()
      let saveTimer = null
      let toastTimer = null
      let pollTimer = null
      let started = false
      let starting = null
      let saveSeq = 0
      let saveChain = Promise.resolve(true)
      let state = {
        ready: false,
        prefs: normalizeUiPrefs({}),
        defaults: null,
        dataDir: '',
        fallbackDir: '',
        settingsRev: 0,
        pricingMeta: null,
        history: [],
        loaded: [],
        latestId: null,
        selectedId: null,
        cursor: null,
        modalOpen: false,
        modalTab: 'style',
        popup: null,
        toast: null,
        generating: false,
        saving: false,
        savedAt: 0,
        saveError: null,
        loadingReceipt: false,
        refreshingHistory: false,
        currentSessionId: null,
        polling: false,
        pollError: null,
        busyReceiptId: null,
        initError: null,
      }

      function get() { return state }
      function subscribe(fn) {
        listeners.add(fn)
        return () => listeners.delete(fn)
      }
      function set(patch) {
        state = { ...state, ...patch }
        for (const fn of [...listeners]) fn()
      }

      function showToast(message, kind = 'info') {
        if (!message) return
        if (toastTimer) clearTimeout(toastTimer)
        const toast = { id: Date.now() + Math.random(), message, kind }
        set({ toast })
        toastTimer = setTimeout(() => {
          if (state.toast?.id === toast.id) set({ toast: null })
        }, 4200)
      }

      function revokeAllPng() {
        for (const entry of pngCache.values()) {
          try { URL.revokeObjectURL(entry.url) } catch { /* ignore */ }
        }
        pngCache.clear()
      }

      function persistReceiptPatch(id, pngFile) {
        const loaded = state.loaded.map((receipt) => {
          if (receipt.id !== id) return receipt
          return { ...receipt, files: { ...(receipt.files || {}), pngFile } }
        })
        const history = state.history.map((entry) => {
          if (entry.id !== id) return entry
          return { ...entry, files: { ...(entry.files || {}), pngFile }, hasPng: true }
        })
        const patch = { loaded, history }
        if (state.popup?.receipt?.id === id) {
          patch.popup = { ...state.popup, pngFile, receipt: { ...state.popup.receipt, files: { ...(state.popup.receipt.files || {}), pngFile } } }
        }
        set(patch)
      }

      async function persistPng(receipt, entry) {
        if (entry.persisted) return entry
        if (entry.persisting) {
          await entry.persisting
          return entry
        }
        entry.persisting = (async () => {
          try {
            const uploaded = await api('/png', {
              method: 'POST',
              body: { id: receipt.id, data: entry.dataUrl.split(',')[1] },
            })
            entry.pngFile = uploaded.pngFile || entry.pngFile
            entry.persisted = true
            entry.uploadError = ''
            persistReceiptPatch(receipt.id, entry.pngFile)
          } catch (error) {
            entry.uploadError = error.message || String(error)
          } finally {
            entry.persisting = null
          }
          return entry
        })()
        await entry.persisting
        return entry
      }

      async function ensurePng(receipt, options = {}) {
        if (!receipt || receipt.id === 'sample') throw new Error(t('toast.noReceipt'))
        const persist = options.persist !== false
        let entry = pngCache.get(receipt.id)
        if (!entry) {
          const prefs = state.prefs
          const generated = await renderReceiptPng(receipt, prefs)
          entry = {
            blob: generated.blob,
            url: URL.createObjectURL(generated.blob),
            dataUrl: generated.dataUrl,
            filename: filenameFor(receipt, 'png'),
            pngFile: receipt.files?.pngFile || receipt.files?.pngExpected || '',
            uploadError: '',
            persisted: false,
            persisting: null,
          }
          pngCache.set(receipt.id, entry)
          if (pngCache.size > 24) {
            const oldestKey = pngCache.keys().next().value
            if (oldestKey !== undefined && oldestKey !== receipt.id) {
              const old = pngCache.get(oldestKey)
              pngCache.delete(oldestKey)
              try { if (old) URL.revokeObjectURL(old.url) } catch { /* ignore */ }
            }
          }
        }
        if (persist && !entry.persisted) await persistPng(receipt, entry)
        return entry
      }

      function addReceiptToState(receipt, options = {}) {
        const isManual = Boolean(options.manual)
        const previousLatest = state.latestId
        const historyEntry = historyEntryOf(receipt)
        const loaded = upsertLoaded(state.loaded, receipt)
        const history = [historyEntry, ...state.history.filter((entry) => entry.id !== receipt.id)]
        let selectedId = state.selectedId
        if (isManual || selectedId === null || selectedId === previousLatest) selectedId = receipt.id
        set({
          loaded,
          history,
          latestId: receipt.id,
          selectedId,
          cursor: Math.max(Number(state.cursor) || 0, Number(receipt.rev) || 0, Number(options.cursor) || 0),
        })
      }

      async function handleIncoming(receipt, source = 'poll') {
        if (!receipt || !receipt.id || seenIds.has(receipt.id)) return
        seenIds.add(receipt.id)
        addReceiptToState(receipt, { manual: source === 'manual', cursor: receipt.rev })
        if (source === 'manual') return
        const prefs = state.prefs
        if (!prefs.enabled) return
        const needsImage = prefs.autoShow || prefs.autoSavePng || prefs.autoDownload
        let image = null
        if (needsImage) {
          try {
            image = await ensurePng(receipt, { persist: prefs.autoSavePng })
          } catch (error) {
            showToast(t('toast.uploadFailed', { message: error.message || String(error) }), 'error')
          }
        }
        if (prefs.autoSavePng && image?.uploadError) {
          showToast(t('toast.uploadFailed', { message: image.uploadError }), 'warn')
        }
        if (state.prefs.enabled && state.prefs.autoDownload && image) {
          triggerDownload(image.blob, image.filename)
        }
        if (state.prefs.enabled && state.prefs.autoShow && image) {
          set({
            popup: {
              receipt: state.loaded.find((item) => item.id === receipt.id) || receipt,
              imageUrl: image.url,
              filename: image.filename,
              pngFile: image.pngFile,
            },
          })
        } else if (!PrefsSilent(state.prefs)) {
          showToast(t('toast.generated'))
        }
      }

      function PrefsSilent(prefs) {
        return !prefs.autoShow && !prefs.autoSavePng && !prefs.autoDownload
      }

      async function pollOnce() {
        if (!started || state.polling || state.cursor === null) return
        set({ polling: true })
        try {
          const data = await api(`/poll?after=${encodeURIComponent(state.cursor)}`)
          if (!started) return
          const patch = { polling: false, pollError: null, cursor: data.cursor }
          if (Number.isFinite(data.settingsRev) && data.settingsRev !== state.settingsRev && !state.saving && saveTimer === null) {
            patch.prefs = normalizeUiPrefs(data.settings)
            patch.settingsRev = data.settingsRev
            pngCache.clear()
            patch.popup = null
          }
          set(patch)
          for (const receipt of data.receipts || []) {
            await handleIncoming(receipt, 'poll')
          }
        } catch (error) {
          if (started) set({ polling: false, pollError: error.message || String(error) })
        }
      }

      async function refreshHistory(options = {}) {
        set({ refreshingHistory: true })
        try {
          const data = await api('/list?limit=100')
          const entries = Array.isArray(data.entries) ? data.entries : []
          set({ history: entries, refreshingHistory: false })
          if (entries.length > 0) {
            const latest = entries[0]
            const known = state.loaded.some((item) => item.id === latest.id)
            if (!known && !options.skipLoad) {
              const detail = await api(`/receipt?id=${encodeURIComponent(latest.id)}`)
              if (started) {
                if (Number(latest.rev) <= Number(state.cursor || 0)) seenIds.add(detail.receipt.id)
                set({
                  loaded: upsertLoaded(state.loaded, detail.receipt),
                  latestId: latest.id,
                  selectedId: state.selectedId || latest.id,
                })
              }
            }
          }
        } catch (error) {
          if (started) {
            set({ refreshingHistory: false })
            showToast(t('toast.error', { message: error.message || String(error) }), 'error')
          }
        }
      }

      async function start() {
        if (started) return starting
        started = true
        starting = (async () => {
          try {
            const settings = await api('/settings')
            if (!started) return
            set({
              prefs: normalizeUiPrefs(settings.settings),
              defaults: normalizeUiPrefs(settings.defaults),
              dataDir: settings.dataDir || '',
              fallbackDir: settings.fallbackDir || '',
              settingsRev: settings.settingsRev || 0,
              pricingMeta: settings.pricingMeta || null,
              ready: true,
              initError: null,
            })
            const initial = await api('/poll')
            if (started) {
              set({ cursor: initial.cursor })
              if (Number.isFinite(initial.settingsRev)) set({ settingsRev: initial.settingsRev })
            }
            await refreshHistory()
          } catch (error) {
            if (started) set({ ready: true, initError: error.message || String(error) })
          } finally {
            starting = null
          }
          if (started && pollTimer === null) {
            pollTimer = setInterval(pollOnce, 1500)
          }
        })()
        return starting
      }

      function stop() {
        started = false
        starting = null
        if (pollTimer !== null) { clearInterval(pollTimer); pollTimer = null }
        if (toastTimer !== null) { clearTimeout(toastTimer); toastTimer = null }
        if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null }
      }

      async function selectReceipt(id) {
        if (!id) return
        const existing = state.loaded.find((item) => item.id === id)
        if (existing) {
          set({ selectedId: id })
          return
        }
        set({ loadingReceipt: true })
        try {
          const data = await api(`/receipt?id=${encodeURIComponent(id)}`)
          seenIds.add(data.receipt.id)
          set({ loaded: upsertLoaded(state.loaded, data.receipt), selectedId: id, loadingReceipt: false })
        } catch (error) {
          set({ loadingReceipt: false })
          showToast(t('toast.error', { message: error.message || String(error) }), 'error')
        }
      }

      async function generateManual(sessionId) {
        const target = sessionId || state.currentSessionId
        if (!target) { showToast(t('toast.noSession'), 'warn'); return null }
        if (state.generating) return null
        set({ generating: true })
        try {
          // The Host renders manual receipts from its own saved preferences.
          // Flush any just-edited setting first so the click uses what is on screen.
          const persisted = await flushPrefs()
          if (!persisted) {
            set({ generating: false })
            return null
          }
          const scope = state.prefs.scope === 'session' ? 'session' : 'turn'
          const data = await api('/generate', { method: 'POST', body: { sessionId: target, scope } })
          const receipt = data.receipt
          seenIds.add(receipt.id)
          addReceiptToState(receipt, { manual: true, cursor: data.cursor })
          set({ modalOpen: true, popup: null, generating: false })
          try {
            const image = await ensurePng(state.loaded.find((item) => item.id === receipt.id) || receipt)
            if (image?.uploadError) {
              showToast(t('toast.uploadFailed', { message: image.uploadError }), 'warn')
            }
          } catch (error) {
            showToast(t('toast.uploadFailed', { message: error.message || String(error) }), 'warn')
          }
          return receipt
        } catch (error) {
          set({ generating: false })
          const message = String(error.message || error)
          showToast(message.includes('没有可结账') ? t('toast.noUsage') : t('toast.error', { message }), 'error')
          return null
        }
      }

      async function persistSettings(seq, snapshot) {
        try {
          const data = await api('/settings', { method: 'PUT', body: { preferences: snapshot } })
          if (seq !== saveSeq || !started) return true
          set({
            prefs: normalizeUiPrefs(data.settings),
            defaults: normalizeUiPrefs(data.defaults),
            dataDir: data.dataDir || state.dataDir,
            fallbackDir: data.fallbackDir || state.fallbackDir,
            settingsRev: data.settingsRev || state.settingsRev,
            pricingMeta: data.pricingMeta || state.pricingMeta,
            saving: false,
            savedAt: Date.now(),
            saveError: null,
          })
          return true
        } catch (error) {
          if (seq === saveSeq && started) {
            set({ saving: false, saveError: error.message || String(error) })
            showToast(t('toast.settingsError', { message: error.message || String(error) }), 'error')
          }
          return false
        }
      }

      function queuePrefsSave(seq, snapshot) {
        saveChain = saveChain.then(() => {
          if (!started || seq !== saveSeq) return true
          return persistSettings(seq, snapshot)
        })
        return saveChain
      }

      async function flushPrefs() {
        if (saveTimer !== null) {
          clearTimeout(saveTimer)
          saveTimer = null
          queuePrefsSave(saveSeq, state.prefs)
        }
        return saveChain
      }

      function updatePrefs(patchOrUpdater) {
        const current = state.prefs
        const next = typeof patchOrUpdater === 'function'
          ? patchOrUpdater(current)
          : { ...current, ...(patchOrUpdater || {}) }
        const seq = ++saveSeq
        pngCache.clear()
        set({ prefs: next, saving: true, saveError: null, popup: null })
        if (saveTimer !== null) clearTimeout(saveTimer)
        saveTimer = setTimeout(() => {
          saveTimer = null
          queuePrefsSave(seq, next)
        }, 420)
      }

      function resetPrefs() {
        updatePrefs(normalizeUiPrefs(state.defaults || DEFAULT_UI_PREFS))
      }

      async function downloadReceipt(receipt) {
        try {
          const image = await ensurePng(receipt)
          triggerDownload(image.blob, image.filename)
          showToast(t('toast.saved'))
        } catch (error) {
          showToast(t('toast.error', { message: error.message || String(error) }), 'error')
        }
      }

      async function copyReceipt(receipt) {
        try {
          if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('clipboard unavailable')
          const image = await ensurePng(receipt)
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': image.blob })])
          showToast(t('toast.copied'))
        } catch (error) {
          showToast(t('toast.copyFailed', { message: error.message || String(error) }), 'error')
        }
      }

      async function downloadSvg(receipt) {
        try {
          const response = await fetch(`${API}/file?id=${encodeURIComponent(receipt.id)}&format=svg`, { cache: 'no-store' })
          if (!response.ok) {
            let message = `HTTP ${response.status}`
            try { const data = await response.json(); message = data.error || message } catch { /* ignore */ }
            throw new Error(message)
          }
          const blob = await response.blob()
          triggerDownload(blob, filenameFor(receipt, 'svg'))
          showToast(t('toast.svgSaved'))
        } catch (error) {
          showToast(t('toast.error', { message: error.message || String(error) }), 'error')
        }
      }

      async function clearHistory() {
        try {
          const data = await api('/history/clear', { method: 'POST' })
          revokeAllPng()
          seenIds.clear()
          set({
            history: [], loaded: [], latestId: null, selectedId: null,
            popup: null, cursor: data.cursor,
          })
          showToast(t('toast.cleared'))
        } catch (error) {
          showToast(t('toast.error', { message: error.message || String(error) }), 'error')
        }
      }

      function openReceiptInModal(receipt) {
        const current = state.loaded.find((item) => item.id === receipt.id) || receipt
        set({
          loaded: upsertLoaded(state.loaded, current),
          selectedId: current.id,
          modalOpen: true,
          popup: null,
        })
      }

      function setCurrentSessionId(sessionId) {
        if (sessionId && sessionId !== state.currentSessionId) set({ currentSessionId: sessionId })
      }

      function closePopup() { set({ popup: null }) }
      function closeModal() { set({ modalOpen: false }) }
      function setModalTab(tab) { set({ modalTab: tab }) }
      function setCurrentPageTab(tab) { set({ modalTab: tab }) }

      return {
        get, subscribe, set, showToast, start, stop, refreshHistory, pollOnce,
        generateManual, selectReceipt, updatePrefs, resetPrefs, ensurePng,
        downloadReceipt, copyReceipt, downloadSvg, clearHistory,
        openReceiptInModal, setCurrentSessionId, closePopup, closeModal,
        setModalTab, setCurrentPageTab,
      }
    }

    function useStore(store) {
      const [snapshot, setSnapshot] = useState(() => store.get())
      useEffect(() => store.subscribe(() => setSnapshot(store.get())), [store])
      return snapshot
    }

    function useLocale(ctx) {
      const [snapshot, setSnapshot] = useState(() => ctx.locale.getSnapshot())
      useEffect(() => ctx.locale.subscribe(() => setSnapshot(ctx.locale.getSnapshot())), [ctx])
      return { t: ctx.locale.bind(NS), snapshot }
    }

    function SvgIcon({ children, size = 16, viewBox = '0 0 20 20', className = '' }) {
      return h('svg', {
        width: size, height: size, viewBox, fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
        className: `ar-icon ${className}`, 'aria-hidden': true, focusable: false,
      }, children)
    }

    function ReceiptGlyph({ size = 18 }) {
      return h(SvgIcon, { size, viewBox: '0 0 24 24' },
        h('path', { d: 'M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z' }),
        h('path', { d: 'M9 8h6M9 11.5h6M9 15h3.5' }),
      )
    }

    function CloseGlyph({ size = 16 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M5 5l10 10M15 5L5 15' }))
    }

    function PrintGlyph({ size = 16 }) {
      return h(SvgIcon, { size },
        h('path', { d: 'M6 7V3.5h8V7M6 14H4.5A1.5 1.5 0 0 1 3 12.5v-4A1.5 1.5 0 0 1 4.5 7h11A1.5 1.5 0 0 1 17 8.5v4a1.5 1.5 0 0 1-1.5 1.5H14' }),
        h('rect', { x: 6, y: 11, width: 8, height: 5.5, rx: 0.8 }),
        h('path', { d: 'M13.5 9.5h1' }),
      )
    }

    function DownloadGlyph({ size = 16 }) {
      return h(SvgIcon, { size },
        h('path', { d: 'M10 3v9M6.5 8.5L10 12l3.5-3.5M4 16h12' }),
      )
    }

    function CopyGlyph({ size = 16 }) {
      return h(SvgIcon, { size },
        h('rect', { x: 7, y: 7, width: 9, height: 9, rx: 1.5 }),
        h('path', { d: 'M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7' }),
      )
    }

    function SlidersGlyph({ size = 16 }) {
      return h(SvgIcon, { size },
        h('path', { d: 'M4 6h6M14 6h2M4 14h2M10 14h6M4 10h2M10 10h6' }),
        h('circle', { cx: 12, cy: 6, r: 1.7 }), h('circle', { cx: 8, cy: 14, r: 1.7 }), h('circle', { cx: 8, cy: 10, r: 1.7 }),
      )
    }

    function PlusGlyph({ size = 16 }) {
      return h(SvgIcon, { size }, h('path', { d: 'M10 4v12M4 10h12' }))
    }

    function TrashGlyph({ size = 16 }) {
      return h(SvgIcon, { size },
        h('path', { d: 'M4 6h12M8 6V4.5h4V6M6 6l.7 10h6.6L14 6M8.5 9v4M11.5 9v4' }),
      )
    }

    function RefreshGlyph({ size = 16 }) {
      return h(SvgIcon, { size },
        h('path', { d: 'M16 8a6 6 0 1 0 .2 3.5M16 4v4h-4' }),
      )
    }

    function Toggle({ checked, onChange, label, hint, disabled = false }) {
      return h('div', { className: `ar-toggle-row${disabled ? ' ar-disabled' : ''}` },
        h('div', { className: 'ar-toggle-copy' },
          h('span', { className: 'ar-toggle-label' }, label),
          hint ? h('span', { className: 'ar-toggle-hint' }, hint) : null,
        ),
        h('button', {
          type: 'button', role: 'switch', 'aria-checked': Boolean(checked), 'aria-label': label,
          className: `ar-switch${checked ? ' ar-on' : ''}`, disabled,
          onClick: () => onChange(!checked),
        }, h('span', { className: 'ar-switch-knob' })),
      )
    }

    function Field({ label, hint, children, className = '' }) {
      return h('label', { className: `ar-field ${className}` },
        h('span', { className: 'ar-field-label' }, label),
        children,
        hint ? h('span', { className: 'ar-field-hint' }, hint) : null,
      )
    }

    function TextInput({ value, onChange, placeholder, mono = false, ...rest }) {
      return h('input', {
        type: 'text', className: `ar-input${mono ? ' ar-mono' : ''}`, value: value ?? '',
        placeholder, spellCheck: false, autoComplete: 'off',
        onChange: (event) => onChange(event.target.value), ...rest,
      })
    }

    function NumberInput({ value, onChange, min, max, step = 1, ...rest }) {
      return h('input', {
        type: 'number', className: 'ar-input ar-number', value: value ?? '',
        min, max, step, inputMode: 'decimal',
        onChange: (event) => {
          const raw = event.target.value
          if (raw === '') { onChange(''); return }
          const parsed = Number(raw)
          onChange(Number.isFinite(parsed) ? parsed : raw)
        }, ...rest,
      })
    }

    function SelectInput({ value, onChange, options, ...rest }) {
      return h('select', {
        className: 'ar-select', value, onChange: (event) => onChange(event.target.value), ...rest,
      }, options.map((option) => h('option', { key: option.value, value: option.value }, option.label)))
    }

    function RangeField({ label, value, min, max, step, unit = '', onChange }) {
      return h('label', { className: 'ar-field ar-range-field' },
        h('span', { className: 'ar-field-head' },
          h('span', { className: 'ar-field-label' }, label),
          h('span', { className: 'ar-range-value' }, `${value}${unit}`),
        ),
        h('input', {
          type: 'range', className: 'ar-range', min, max, step, value,
          'aria-label': label,
          onChange: (event) => onChange(Number(event.target.value)),
        }),
      )
    }

    function ColorField({ label, value, onChange }) {
      return h('label', { className: 'ar-color-field' },
        h('span', { className: 'ar-field-label' }, label),
        h('span', { className: 'ar-color-control' },
          h('input', {
            type: 'color', className: 'ar-color', value: /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#000000',
            'aria-label': label, onChange: (event) => onChange(event.target.value),
          }),
          h('span', { className: 'ar-color-code' }, String(value || '').toUpperCase()),
        ),
      )
    }

    function Barcode({ bits }) {
      let cursor = 0
      const bars = []
      for (let i = 0; i < bits.length; i += 1) {
        const width = bits[i] ? 1.9 : 1
        bars.push(h('span', { key: i, style: { width: `${width * 1.35}px` } }))
        cursor += width * 1.35 + 1.4
      }
      return h('div', { className: 'ar-p-barcode', style: { width: `${Math.max(36, cursor)}px` }, 'aria-hidden': true }, bars)
    }

    function zigzagClip() {
      const segments = 36
      const points = []
      for (let i = 0; i <= segments; i += 1) {
        points.push(`${(i / segments * 100).toFixed(4)}% ${i % 2 === 0 ? '0px' : '5px'}`)
      }
      points.push('100% 100%')
      for (let i = segments; i >= 0; i -= 1) {
        points.push(`${(i / segments * 100).toFixed(4)}% ${i % 2 === 0 ? '100%' : 'calc(100% - 5px)'}`)
      }
      return `polygon(${points.join(',')})`
    }
    const ZIGZAG_CLIP = zigzagClip()

    function PaperRow({ row, className = '' }) {
      return h('div', { className: `ar-p-row ${className}` },
        h('span', { className: 'ar-p-label' }, row.label),
        h('span', { className: 'ar-p-value' }, row.value),
      )
    }

    function ReceiptPaper({ receipt, prefs, compact = false }) {
      const view = useMemo(() => buildView(receipt, prefs), [receipt, prefs])
      const paperStyle = {
        '--ar-paper': view.colors.paper,
        '--ar-ink': view.colors.ink,
        '--ar-font': view.fonts.stack,
        '--ar-fs': `${view.fonts.fontSize}px`,
        width: `min(${view.width}px, 100%)`,
        transform: `rotate(${view.flags.tilt}deg)`,
        clipPath: view.flags.serrated ? ZIGZAG_CLIP : undefined,
        WebkitClipPath: view.flags.serrated ? ZIGZAG_CLIP : undefined,
      }
      const sections = view.sections.map((section, index) => {
        const separator = h('div', {
          key: `sep-${index}`,
          className: `ar-p-sep ${section.sep === 'double' ? 'ar-p-sep-double' : 'ar-p-sep-dash'}`,
          'aria-hidden': true,
        })
        let body = null
        if (section.type === 'meta') {
          body = h('div', { className: 'ar-p-block ar-p-meta-block' }, section.rows.map((row, i) => h(PaperRow, { key: i, row })))
        } else if (section.type === 'timeline') {
          body = h('div', { className: 'ar-p-block ar-p-timeline' },
            h(PaperRow, { row: section.header, className: 'ar-p-muted ar-p-itemhead' }),
            h('div', { className: 'ar-p-sep ar-p-sep-dash', 'aria-hidden': true }),
            section.rows.map((row, i) => h(PaperRow, { key: i, row })),
          )
        } else if (section.type === 'items') {
          body = h('div', { className: 'ar-p-block' },
            h(PaperRow, { row: section.header, className: 'ar-p-muted ar-p-itemhead' }),
            h('div', { className: 'ar-p-sep ar-p-sep-dash', 'aria-hidden': true }),
            section.rows.map((row, i) => h(PaperRow, { key: i, row })),
          )
        } else if (section.type === 'total') {
          body = h(PaperRow, { row: section.row, className: 'ar-p-total' })
        } else if (section.type === 'pricing') {
          body = h('div', { className: 'ar-p-block' },
            section.rows.map((row, i) => h(PaperRow, { key: `price-${i}`, row })),
            section.meta.map((row, i) => h(PaperRow, { key: `meta-${i}`, row, className: 'ar-p-meta' })),
          )
        } else if (section.type === 'footer') {
          body = h('div', { className: 'ar-p-footer' }, section.text)
        }
        return h(React.Fragment, { key: `${section.type}-${index}` }, separator, body)
      })
      return h('div', { className: `ar-paper-stage${compact ? ' ar-compact' : ''}` },
        h('div', { className: `ar-paper-shadow${view.flags.shadow ? '' : ' ar-no-shadow'}` },
          h('article', {
            className: `ar-paper${view.flags.grain ? ' ar-grain' : ''}${prefs.receiptLocale === 'en' ? ' ar-p-en' : ''}`,
            style: paperStyle, 'aria-label': receipt.ticketNo || 'AI receipt',
          },
            prefs.showTitle ? h('div', { className: 'ar-p-title' }, view.title) : null,
            prefs.showBrand && view.brandLine ? h('div', { className: 'ar-p-brand' }, view.brandLine) : null,
            view.sessionTitle ? h('div', { className: 'ar-p-session' }, view.sessionTitle) : null,
            view.topRows.length > 0 ? h('div', { className: 'ar-p-block ar-p-toprows' }, view.topRows.map((row, i) => h(PaperRow, { key: i, row }))) : null,
            sections,
            view.barcode.length > 0 ? h(Barcode, { bits: view.barcode }) : null,
          ),
        ),
      )
    }

    function StyleTab({ prefs, t, update }) {
      return h('div', { className: 'ar-tab-stack' },
        h('div', { className: 'ar-field' },
          h('span', { className: 'ar-field-label' }, t('pref.preset')),
          h('div', { className: 'ar-preset-grid', role: 'group', 'aria-label': t('pref.preset') },
            PRESETS.map((preset) => h('button', {
              key: preset.id, type: 'button',
              className: `ar-preset-card${prefs.preset === preset.id ? ' ar-active' : ''}`,
              'aria-pressed': prefs.preset === preset.id,
              style: { '--ar-swatch-paper': preset.paperColor, '--ar-swatch-ink': preset.inkColor },
              onClick: () => update({ preset: preset.id, paperColor: preset.paperColor, inkColor: preset.inkColor }),
            },
              h('span', { className: 'ar-preset-swatch', 'aria-hidden': true },
                h('span', { className: 'ar-preset-line' }), h('span', { className: 'ar-preset-line ar-short' }),
              ),
              h('span', { className: 'ar-preset-name' }, t(`preset.${preset.id}`)),
            )),
          ),
          h('span', { className: 'ar-field-hint' }, t('hint.preset')),
        ),
        h('div', { className: 'ar-grid-2' },
          h(ColorField, { label: t('pref.paperColor'), value: prefs.paperColor, onChange: (value) => update({ paperColor: value.toLowerCase(), preset: 'custom' }) }),
          h(ColorField, { label: t('pref.inkColor'), value: prefs.inkColor, onChange: (value) => update({ inkColor: value.toLowerCase(), preset: 'custom' }) }),
        ),
        h(Field, { label: t('pref.fontFamily') },
          h(SelectInput, {
            value: prefs.fontFamily, onChange: (fontFamily) => update({ fontFamily }),
            options: [
              { value: 'mono', label: t('font.mono') },
              { value: 'sans', label: t('font.sans') },
              { value: 'serif', label: t('font.serif') },
            ],
          }),
        ),
        h('div', { className: 'ar-grid-2' },
          h(RangeField, { label: t('pref.fontSize'), value: prefs.fontSize, min: 12, max: 24, step: 0.5, unit: 'px', onChange: (fontSize) => update({ fontSize }) }),
          h(RangeField, { label: t('pref.paperWidth'), value: prefs.paperWidth, min: 300, max: 480, step: 1, unit: 'px', onChange: (paperWidth) => update({ paperWidth }) }),
        ),
        h('div', { className: 'ar-grid-2' },
          h(RangeField, { label: t('pref.tilt'), value: prefs.tilt, min: -6, max: 6, step: 0.5, unit: '°', onChange: (tilt) => update({ tilt }) }),
          h(Field, { label: t('pref.pngScale') },
            h(SelectInput, {
              value: String(prefs.pngScale), onChange: (value) => update({ pngScale: Number(value) }),
              options: [1, 2, 3, 4].map((scale) => ({ value: String(scale), label: `${scale}×` })),
            }),
          ),
        ),
        h(Field, { label: t('pref.receiptLocale') },
          h(SelectInput, {
            value: prefs.receiptLocale, onChange: (receiptLocale) => update({ receiptLocale }),
            options: [{ value: 'zh', label: t('locale.zh') }, { value: 'en', label: t('locale.en') }],
          }),
        ),
        h('div', { className: 'ar-toggle-list' },
          ['serrated', 'showShadow', 'grain', 'showBarcode'].map((key) => h(Toggle, {
            key, checked: Boolean(prefs[key]), label: t(`pref.${key}`), onChange: (value) => update({ [key]: value }),
          })),
        ),
      )
    }

    function ContentTab({ prefs, t, update }) {
      return h('div', { className: 'ar-tab-stack' },
        h('div', { className: 'ar-group-title' }, t('group.fields')),
        h(Field, { label: t('pref.ticketNoMode'), hint: t('hint.ticketNoMode') },
          h(SelectInput, {
            value: prefs.ticketNoMode, onChange: (ticketNoMode) => update({ ticketNoMode }),
            options: [
              { value: 'session', label: t('ticketNoMode.session') },
              { value: 'workspace', label: t('ticketNoMode.workspace') },
            ],
          }),
        ),
        h('div', { className: 'ar-grid-2' },
          h(Field, { label: t('pref.title'), hint: t('hint.title') },
            h(TextInput, { value: prefs.title, onChange: (title) => update({ title }), maxLength: 56 }),
          ),
          h(Field, { label: t('pref.brandLine') },
            h(TextInput, { value: prefs.brandLine, onChange: (brandLine) => update({ brandLine }), maxLength: 120 }),
          ),
        ),
        h(Field, { label: t('pref.footer'), hint: t('hint.footer') },
          h('textarea', {
            className: 'ar-input ar-textarea', value: prefs.footer, rows: 2, maxLength: 180,
            onChange: (event) => update({ footer: event.target.value }),
          }),
        ),
        h(Field, { label: t('pref.priceNote') },
          h(TextInput, { value: prefs.priceNote, onChange: (priceNote) => update({ priceNote }), maxLength: 180 }),
        ),
        h('div', { className: 'ar-group-title' }, t('group.visibility')),
        h('div', { className: 'ar-toggle-list' },
          ['showTitle', 'showBrand', 'showSessionTitle', 'showTicketNo', 'showDate', 'showBillingRange', 'showTaskTimeline', 'showMeta', 'showBreakdown', 'showCacheWrite', 'showCacheHit', 'showReasoning', 'showTotal', 'showPricing', 'showPriceMeta', 'showFooter'].map((key) => h(Toggle, {
            key, checked: Boolean(prefs[key]), label: t(`pref.${key}`), onChange: (value) => update({ [key]: value }),
          })),
        ),
        h('span', { className: 'ar-field-hint' }, t('hint.billingRange')),
        h('span', { className: 'ar-field-hint' }, t('hint.cacheHit')),
        h('div', { className: 'ar-group-title' }, t('group.formula')),
        h('div', { className: 'ar-grid-2' },
          h(Field, { label: t('pref.totalMode') },
            h(SelectInput, {
              value: prefs.totalMode, onChange: (totalMode) => update({ totalMode }),
              options: [
                { value: 'io', label: t('total.io') },
                { value: 'all', label: t('total.all') },
                { value: 'provider', label: t('total.provider') },
              ],
            }),
          ),
          h(Field, { label: t('pref.contextMode') },
            h(SelectInput, {
              value: prefs.contextMode, onChange: (contextMode) => update({ contextMode }),
              options: [
                { value: 'latest', label: t('context.latest') },
                { value: 'max', label: t('context.max') },
                { value: 'sum', label: t('context.sum') },
              ],
            }),
          ),
          h(Field, { label: t('pref.currencyMode') },
            h(SelectInput, {
              value: prefs.currencyMode, onChange: (currencyMode) => update({ currencyMode }),
              options: [
                { value: 'both', label: t('currency.both') },
                { value: 'usd', label: t('currency.usd') },
                { value: 'cny', label: t('currency.cny') },
              ],
            }),
          ),
          h(Field, { label: t('pref.usdToCny') },
            h(NumberInput, { value: prefs.usdToCny, min: 0.01, max: 100, step: 0.01, onChange: (usdToCny) => update({ usdToCny }) }),
          ),
        ),
      )
    }

    function OutputDirField({ value, t, onApply }) {
      const [draft, setDraft] = useState(value || '')
      useEffect(() => { setDraft(value || '') }, [value])
      const apply = () => { if (draft.trim() !== '') onApply(draft.trim()) }
      return h('div', { className: 'ar-inline-field' },
        h(TextInput, {
          value: draft, onChange: setDraft, placeholder: t('pref.outputDir'), mono: true,
          onKeyDown: (event) => { if (event.key === 'Enter') { event.preventDefault(); apply() } },
        }),
        h('button', { type: 'button', className: 'ar-btn ar-btn-small', onClick: apply }, t('actions.applyDir')),
      )
    }

    function TriggerTab({ prefs, t, update, store }) {
      return h('div', { className: 'ar-tab-stack' },
        h('div', { className: 'ar-group-title' }, t('group.auto')),
        h(Toggle, {
          checked: Boolean(prefs.enabled), label: t('pref.enabled'), hint: t('studio.autoHint'),
          onChange: (enabled) => update({ enabled }),
        }),
        h('div', { className: 'ar-toggle-list' },
          ['autoTurn', 'autoExit', 'autoSessionEnd', 'autoShow', 'autoSavePng', 'autoDownload', 'skipSubagents'].map((key) => h(Toggle, {
            key, checked: Boolean(prefs[key]), label: t(`pref.${key}`), onChange: (value) => update({ [key]: value }),
          })),
        ),
        h('div', { className: 'ar-grid-2' },
          h(Field, { label: t('pref.scope') },
            h(SelectInput, {
              value: prefs.scope, onChange: (scope) => update({ scope }),
              options: [{ value: 'turn', label: t('scope.turn') }, { value: 'session', label: t('scope.session') }],
            }),
          ),
          h(Field, { label: t('pref.exitScope') },
            h(SelectInput, {
              value: prefs.exitScope, onChange: (exitScope) => update({ exitScope }),
              options: [{ value: 'session', label: t('scope.session') }, { value: 'turn', label: t('scope.turn') }],
            }),
          ),
        ),
        h('span', { className: 'ar-field-hint' }, t('hint.trigger')),
        h('div', { className: 'ar-group-title' }, t('group.archive')),
        h('div', { className: 'ar-field' },
          h('span', { className: 'ar-field-label' }, t('pref.outputDir')),
          h(OutputDirField, { value: prefs.outputDir, t, onApply: (outputDir) => update({ outputDir }) }),
          h('span', { className: 'ar-field-hint' }, t('hint.outputDir')),
        ),
        h(Field, { label: t('pref.filenamePattern'), hint: t('hint.filenamePattern') },
          h(TextInput, { value: prefs.filenamePattern, onChange: (filenamePattern) => update({ filenamePattern }), mono: true }),
        ),
        h('span', { className: 'ar-field-hint' }, t('hint.png')),
        h('div', { className: 'ar-row-gap' },
          h('button', { type: 'button', className: 'ar-btn ar-btn-ghost', onClick: () => store.resetPrefs() }, t('actions.reset')),
        ),
      )
    }

    function PriceRow({ row, index, t, onChange, onRemove }) {
      const text = (key, label, placeholder) => h(Field, { label, className: `ar-price-field ar-price-${key}` },
        h(TextInput, { value: row[key] ?? '', onChange: (value) => onChange(key, value), placeholder, mono: key === 'model' || key === 'provider' }),
      )
      const rate = (key, label) => h(Field, { label, className: 'ar-price-field' },
        h(NumberInput, { value: row[key] ?? 0, min: 0, step: 0.001, onChange: (value) => onChange(key, value) }),
      )
      return h('div', { className: 'ar-price-card' },
        h('div', { className: 'ar-price-top' },
          text('name', t('pricing.name'), t('pricing.custom')),
          text('provider', t('pricing.provider'), ''),
          text('model', t('pricing.model'), 'deepseek-v4.1-flash'),
          h('button', {
            type: 'button', className: 'ar-icon-btn ar-danger', title: t('actions.remove'), 'aria-label': t('actions.remove'),
            onClick: onRemove,
          }, h(TrashGlyph, { size: 16 })),
        ),
        h('div', { className: 'ar-price-rates' },
          rate('input', t('pricing.input')), rate('output', t('pricing.output')),
          rate('cacheRead', t('pricing.cacheRead')), rate('cacheWrite', t('pricing.cacheWrite')),
        ),
      )
    }

    function PricingTab({ s, prefs, t, update, store }) {
      const prices = Array.isArray(prefs.customPrices) ? prefs.customPrices : []
      const setPrices = (next) => update((current) => ({ ...current, customPrices: next }))
      const change = (index, key, value) => setPrices(prices.map((row, i) => i === index ? { ...row, [key]: value } : row))
      const remove = (index) => setPrices(prices.filter((_, i) => i !== index))
      const add = () => setPrices([...prices, { name: '', provider: '', model: '', input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }])
      const meta = s.pricingMeta
      return h('div', { className: 'ar-tab-stack' },
        h('div', { className: 'ar-pricing-banner' },
          h('div', { className: 'ar-pricing-banner-title' }, t('pricing.catalog')),
          h('div', { className: 'ar-pricing-banner-row' },
            h('span', { className: `ar-status-dot${meta?.available ? ' ar-ok' : ''}` }),
            h('span', null, meta?.available ? t('pricing.ready') : t('pricing.unavailable')),
            meta?.fetchedAt ? h('span', { className: 'ar-muted-text' }, `${t('pricing.fetched')} ${formatDateTime(meta.fetchedAt)}`) : null,
          ),
        ),
        h('p', { className: 'ar-note' }, t('pricing.intro')),
        h('div', { className: 'ar-group-title-row' },
          h('span', { className: 'ar-group-title' }, t('pricing.custom')),
          h('button', { type: 'button', className: 'ar-btn ar-btn-small', onClick: add }, h(PlusGlyph, { size: 14 }), t('actions.addPrice')),
        ),
        prices.length === 0
          ? h('div', { className: 'ar-empty-note' }, t('pricing.empty'))
          : h('div', { className: 'ar-price-list' }, prices.map((row, index) => h(PriceRow, {
              key: index, row, index, t,
              onChange: (key, value) => change(index, key, value),
              onRemove: () => remove(index),
            }))),
        h('span', { className: 'ar-field-hint' }, t('pricing.matchHint')),
      )
    }

    function HistoryTab({ s, t, store }) {
      const entries = s.history || []
      return h('div', { className: 'ar-tab-stack' },
        h('div', { className: 'ar-group-title-row' },
          h('span', { className: 'ar-group-title' }, t('tabs.history')),
          h('div', { className: 'ar-inline-actions' },
            h('button', { type: 'button', className: 'ar-icon-btn', title: t('actions.refresh'), 'aria-label': t('actions.refresh'), disabled: s.refreshingHistory, onClick: () => store.refreshHistory() }, h(RefreshGlyph, { size: 15 })),
            h('button', {
              type: 'button', className: 'ar-btn ar-btn-small ar-danger-ghost', disabled: entries.length === 0,
              onClick: () => { if (window.confirm(t('history.confirmClear'))) store.clearHistory() },
            }, h(TrashGlyph, { size: 14 }), t('history.clear')),
          ),
        ),
        h('div', { className: 'ar-history-summary' }, t('history.count', { n: entries.length })),
        entries.length === 0
          ? h('div', { className: 'ar-empty-note' }, t('history.empty'))
          : h('div', { className: 'ar-history-list' },
              entries.map((entry) => h('button', {
                key: entry.id, type: 'button',
                className: `ar-history-row${s.selectedId === entry.id ? ' ar-active' : ''}`,
                onClick: () => store.selectReceipt(entry.id),
              },
                h('div', { className: 'ar-history-main' },
                  h('div', { className: 'ar-history-title' }, entry.sessionTitle || entry.ticketNo || entry.id),
                  h('div', { className: 'ar-history-meta' },
                    h('span', { className: 'ar-history-chip' }, t(`trigger.${entry.trigger}`) || entry.trigger),
                    h('span', null, `${formatShortDateTime(entry.generatedAt)} · ${entry.model || t('common.unknown')}`),
                  ),
                ),
                h('div', { className: 'ar-history-side' },
                  h('span', { className: 'ar-history-total' }, `${formatInt(calcTotal(entry.totals, s.prefs.totalMode))} Tokens`),
                  h('span', { className: 'ar-history-cost' }, entry.costUsd === null || entry.costUsd === undefined ? '—' : `$${Number(entry.costUsd).toFixed(6)}`),
                ),
              )),
            ),
        h('span', { className: 'ar-field-hint' }, t('history.keepFiles')),
      )
    }

    function PreviewActions({ store, receipt, isSample, s, t }) {
      const [busy, setBusy] = useState('')
      const run = async (kind, fn) => {
        if (busy) return
        setBusy(kind)
        try { await fn() } finally { setBusy('') }
      }
      return h('div', { className: 'ar-action-bar' },
        h('button', {
          type: 'button', className: 'ar-btn ar-primary',
          disabled: s.generating || !s.currentSessionId,
          title: !s.currentSessionId ? t('preview.noSession') : '',
          onClick: () => store.generateManual(),
        },
          s.generating ? h('span', { className: 'ar-spin' }) : h(PrintGlyph, { size: 15 }),
          s.generating ? t('actions.printing') : t('actions.print'),
        ),
        h('button', {
          type: 'button', className: 'ar-btn', disabled: isSample || busy !== '',
          onClick: () => run('save', () => store.downloadReceipt(receipt)),
        }, h(DownloadGlyph, { size: 15 }), busy === 'save' ? t('actions.saving') : t('actions.savePng')),
        h('button', {
          type: 'button', className: 'ar-btn', disabled: isSample || busy !== '',
          onClick: () => run('copy', () => store.copyReceipt(receipt)),
        }, h(CopyGlyph, { size: 15 }), busy === 'copy' ? t('actions.copying') : t('actions.copy')),
        h('button', {
          type: 'button', className: 'ar-btn', disabled: isSample || busy !== '',
          onClick: () => run('svg', () => store.downloadSvg(receipt)),
        }, h(DownloadGlyph, { size: 15 }), t('actions.svg')),
      )
    }

    function ReceiptMeta({ receipt, t }) {
      if (!receipt || receipt.id === 'sample') return null
      const files = receipt.files || {}
      return h('div', { className: 'ar-receipt-meta' },
        h('div', { className: 'ar-meta-row' },
          h('span', { className: 'ar-meta-k' }, t('preview.trigger')),
          h('span', { className: 'ar-meta-v' }, t(`trigger.${receipt.trigger}`) || receipt.trigger),
        ),
        h('div', { className: 'ar-meta-row' },
          h('span', { className: 'ar-meta-k' }, t('preview.scope')),
          h('span', { className: 'ar-meta-v' }, t(`scope.${receipt.scope}`) || receipt.scope),
        ),
        h('div', { className: 'ar-meta-row' },
          h('span', { className: 'ar-meta-k' }, t('preview.files')),
          h('span', { className: 'ar-meta-v ar-path', title: files.dir || '' },
            files.dir || '—',
            files.svgFile ? h('span', { className: 'ar-file-state' }, 'SVG') : null,
            files.jsonFile ? h('span', { className: 'ar-file-state' }, 'JSON') : null,
            files.pngFile ? h('span', { className: 'ar-file-state ar-ok' }, 'PNG') : h('span', { className: 'ar-file-state ar-pending' }, 'PNG…'),
          ),
        ),
      )
    }

    function StudioBody({ ctx, store, mode }) {
      const s = useStore(store)
      const { t } = useLocale(ctx)
      const prefs = s.prefs
      const selected = s.loaded.find((item) => item.id === s.selectedId) || s.loaded.find((item) => item.id === s.latestId) || null
      const isSample = !selected
      const receipt = selected || sampleReceipt(prefs)
      const tab = s.modalTab || 'style'
      const update = (patch) => store.updatePrefs(patch)
      const tabs = ['style', 'content', 'trigger', 'pricing', 'history']
      let tabBody = null
      if (tab === 'style') tabBody = h(StyleTab, { prefs, t, update })
      else if (tab === 'content') tabBody = h(ContentTab, { prefs, t, update })
      else if (tab === 'trigger') tabBody = h(TriggerTab, { prefs, t, update, store })
      else if (tab === 'pricing') tabBody = h(PricingTab, { s, prefs, t, update, store })
      else if (tab === 'history') tabBody = h(HistoryTab, { s, t, store })

      return h('div', { className: `ar-studio ar-mode-${mode}` },
        h('header', { className: 'ar-studio-head' },
          h('div', { className: 'ar-brand-block' },
            h('div', { className: 'ar-brand-icon' }, h(ReceiptGlyph, { size: 23 })),
            h('div', { className: 'ar-brand-copy' },
              h('div', { className: 'ar-kicker' }, t('studio.kicker')),
              h('h1', { className: 'ar-title' }, t('studio.title')),
              h('p', { className: 'ar-subtitle' }, t('studio.subtitle')),
            ),
          ),
          h('div', { className: 'ar-head-tools' },
            h('button', {
              type: 'button', role: 'switch', 'aria-checked': Boolean(prefs.enabled),
              className: `ar-master-pill${prefs.enabled ? ' ar-on' : ''}`,
              title: t('studio.autoHint'),
              onClick: () => update({ enabled: !prefs.enabled }),
            },
              h('span', { className: 'ar-master-dot', 'aria-hidden': true }),
              h('span', null, prefs.enabled ? t('studio.autoOn') : t('studio.autoOff')),
            ),
            h('span', {
              className: `ar-save-state${s.saveError ? ' ar-error' : s.savedAt ? ' ar-ok' : ''}`,
              title: s.saveError || '',
            }, s.saving ? t('actions.saving') : s.savedAt ? t('actions.saved') : ''),
          ),
        ),
        s.initError ? h('div', { className: 'ar-banner ar-error', role: 'alert' }, s.initError) : null,
        !s.ready
          ? h('div', { className: 'ar-loading' }, h('span', { className: 'ar-spin' }), t('common.loading'))
          : h('div', { className: 'ar-studio-grid' },
              h('aside', { className: 'ar-preview-col' },
                h('div', { className: 'ar-preview-head' },
                  h('span', { className: 'ar-eyebrow' }, t('preview.title')),
                  h('span', { className: `ar-badge${isSample ? ' ar-sample' : ''}` }, isSample ? t('preview.sample') : t('preview.actual')),
                ),
                h('div', { className: 'ar-preview-frame' },
                  h(ReceiptPaper, { receipt, prefs }),
                  s.loadingReceipt ? h('div', { className: 'ar-preview-loading' }, h('span', { className: 'ar-spin' }), t('toast.loading')) : null,
                ),
                isSample ? h('p', { className: 'ar-note ar-sample-note' }, t('preview.sampleHint')) : null,
                h(PreviewActions, { store, receipt, isSample, s, t }),
                h(ReceiptMeta, { receipt, t }),
              ),
              h('section', { className: 'ar-settings-col' },
                h('div', { className: 'ar-tabs', role: 'tablist', 'aria-label': t('studio.title') },
                  tabs.map((id) => h('button', {
                    key: id, type: 'button', role: 'tab', 'aria-selected': tab === id,
                    className: `ar-tab${tab === id ? ' ar-active' : ''}`,
                    onClick: () => store.setModalTab(id),
                  }, t(`tabs.${id}`))),
                ),
                h('div', { className: 'ar-tab-panel', role: 'tabpanel' }, tabBody),
              ),
            ),
      )
    }

    function Toast({ toast, t }) {
      if (!toast) return null
      const kind = toast.kind || 'info'
      return h('div', {
        key: toast.id, className: `ar-toast ar-toast-${kind}`, role: kind === 'error' ? 'alert' : 'status',
      }, h('span', { className: 'ar-toast-dot', 'aria-hidden': true }), h('span', null, toast.message))
    }

    function AutoPopup({ ctx, store, s }) {
      const { t } = useLocale(ctx)
      const popup = s.popup
      useEffect(() => {
        if (!popup) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          store.closePopup()
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [popup, store])
      if (!popup) return null
      const receipt = popup.receipt
      return h('section', {
        className: 'ar-popup', role: 'dialog', 'aria-label': t('toast.generated'), 'aria-live': 'polite',
      },
        h('div', { className: 'ar-popup-head' },
          h('div', { className: 'ar-popup-title' }, h(ReceiptGlyph, { size: 17 }), h('span', null, t('toast.generated'))),
          h('button', {
            type: 'button', className: 'ar-icon-btn', 'aria-label': t('actions.close'), title: t('actions.close'),
            onClick: () => store.closePopup(),
          }, h(CloseGlyph, { size: 17 })),
        ),
        h('div', { className: 'ar-popup-body' },
          h('img', { className: 'ar-popup-img', src: popup.imageUrl, alt: t('preview.actual'), draggable: false }),
        ),
        h('div', { className: 'ar-popup-foot' },
          h('button', { type: 'button', className: 'ar-btn ar-btn-small ar-primary', onClick: () => store.downloadReceipt(receipt) }, h(DownloadGlyph, { size: 14 }), t('actions.savePng')),
          h('button', { type: 'button', className: 'ar-btn ar-btn-small', onClick: () => store.copyReceipt(receipt) }, h(CopyGlyph, { size: 14 }), t('actions.copy')),
          h('button', { type: 'button', className: 'ar-btn ar-btn-small ar-btn-ghost', onClick: () => store.openReceiptInModal(receipt) }, t('actions.customize')),
        ),
      )
    }

    function StudioModal({ ctx, store, s }) {
      const { t } = useLocale(ctx)
      const modalRef = useRef(null)
      useEffect(() => {
        if (!s.modalOpen) return undefined
        const previous = document.activeElement
        const node = modalRef.current
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            store.closeModal()
            return
          }
          if (event.key !== 'Tab' || !node) return
          const items = [...node.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')]
            .filter((element) => element.getClientRects().length > 0)
          if (items.length === 0) { event.preventDefault(); node.focus(); return }
          const first = items[0]
          const last = items[items.length - 1]
          if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) {
            event.preventDefault(); last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault(); first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        const timer = setTimeout(() => {
          const target = node?.querySelector('[data-ar-modal-close]') || node
          try { target?.focus?.({ preventScroll: true }) } catch { /* focus is best-effort */ }
        }, 25)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          clearTimeout(timer)
          try { if (previous && typeof previous.focus === 'function') previous.focus({ preventScroll: true }) } catch { /* ignore */ }
        }
      }, [s.modalOpen, store])

      if (!s.modalOpen) return null
      return h('div', {
        className: 'ar-modal-backdrop',
        onMouseDown: (event) => { if (event.target === event.currentTarget) store.closeModal() },
      },
        h('section', {
          className: 'ar-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('studio.title'),
          tabIndex: -1, ref: modalRef,
        },
          h('button', {
            type: 'button', className: 'ar-modal-close', 'data-ar-modal-close': '', 'aria-label': t('actions.close'), title: t('actions.close'),
            onClick: () => store.closeModal(),
          }, h(CloseGlyph, { size: 19 })),
          h('div', { className: 'ar-modal-scroll' }, h(StudioBody, { ctx, store, mode: 'modal' })),
        ),
      )
    }

    function OverlayHost({ ctx, store }) {
      const s = useStore(store)
      useEffect(() => {
        store.start()
        return () => store.stop()
      }, [store])
      return h(React.Fragment, null,
        h(StudioModal, { ctx, store, s }),
        h(AutoPopup, { ctx, store, s }),
        s.toast ? h(Toast, { toast: s.toast }) : null,
      )
    }

    function ReceiptHeaderButton({ sessionId, ctx, store }) {
      const s = useStore(store)
      const { t } = useLocale(ctx)
      useEffect(() => {
        store.start()
        store.setCurrentSessionId(sessionId)
      }, [sessionId, store])
      return h('button', {
        type: 'button', className: 'ar-header-btn', title: t('header.aria'), 'aria-label': t('header.aria'),
        disabled: !s.ready || s.generating,
        onClick: () => store.generateManual(sessionId),
      },
        s.generating ? h('span', { className: 'ar-spin' }) : h(ReceiptGlyph, { size: 15 }),
        h('span', { className: 'ar-header-label' }, t('header.btn')),
      )
    }

    function ReceiptPanel({ ctx, store }) {
      const s = useStore(store)
      const { t } = useLocale(ctx)
      useEffect(() => { store.start() }, [store])
      return h('div', { className: 'ar-page' },
        h('div', { className: 'ar-page-inner' },
          !s.ready ? h('div', { className: 'ar-loading' }, h('span', { className: 'ar-spin' }), t('common.loading')) : null,
          s.ready ? h(StudioBody, { ctx, store, mode: 'page' }) : null,
        ),
      )
    }

    const STYLE = `
      .ar-page, .ar-modal, .ar-popup, .ar-toast {
        --ar-ui-bg: var(--dsw-alias-bg-base, #111111);
        --ar-surface: var(--dsw-alias-bg-layer-1, #1b1b1b);
        --ar-surface-2: var(--dsw-alias-bg-layer-2, #242424);
        --ar-text: var(--dsw-alias-label-primary, #eeeeee);
        --ar-muted: var(--dsw-alias-label-secondary, #9a9a9a);
        --ar-border: var(--dsw-alias-border-l1, rgba(128,128,128,.26));
        --ar-border-strong: var(--dsw-alias-border-l2, rgba(128,128,128,.46));
        --ar-accent: var(--dsw-alias-brand-primary, #4d8dff);
        --ar-hover: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.14));
        --ar-error: var(--dsw-alias-state-error-primary, #e5534b);
        --ar-success: var(--dsw-alias-state-success-primary, #3fb950);
        --ar-warn: var(--dsw-alias-state-warn-primary, #d29922);
        color: var(--ar-text);
        font-family: var(--dsh-font-family-sans, "Segoe UI", "Microsoft YaHei", sans-serif);
      }
      .ar-page *:focus-visible, .ar-modal *:focus-visible, .ar-popup *:focus-visible {
        outline: 2px solid var(--ar-accent);
        outline-offset: 2px;
      }
      .ar-icon { display: inline-block; flex: none; vertical-align: middle; }
      .ar-page {
        box-sizing: border-box;
        height: 100%;
        overflow: auto;
        background: var(--ar-ui-bg);
        padding: calc(var(--dsh-frame-top-clearance, 0px) + 26px) clamp(14px, 3vw, 36px) 54px;
      }
      .ar-page-inner { max-width: 1180px; margin: 0 auto; }
      .ar-studio-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin: 0 0 22px; padding: 0 2px; }
      .ar-brand-block { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
      .ar-brand-icon { width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: var(--ar-accent); background: color-mix(in srgb, var(--ar-accent) 12%, transparent); flex: none; margin-top: 2px; }
      .ar-brand-copy { min-width: 0; }
      .ar-kicker { color: var(--ar-accent); font-size: 10.5px; font-weight: 650; letter-spacing: .14em; margin-bottom: 2px; }
      .ar-title { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 650; letter-spacing: -.01em; }
      .ar-subtitle { margin: 5px 0 0; max-width: 660px; color: var(--ar-muted); font-size: 12.5px; line-height: 1.65; }
      .ar-head-tools { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 10px; flex: none; }
      .ar-master-pill { display: inline-flex; align-items: center; gap: 7px; height: 32px; padding: 0 12px; border: 1px solid var(--ar-border-strong); border-radius: 999px; background: var(--ar-surface); color: var(--ar-muted); font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap; }
      .ar-master-pill:hover { background: var(--ar-hover); }
      .ar-master-pill.ar-on { color: var(--ar-success); border-color: color-mix(in srgb, var(--ar-success) 38%, var(--ar-border)); background: color-mix(in srgb, var(--ar-success) 8%, var(--ar-surface)); }
      .ar-master-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ar-muted); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ar-muted) 16%, transparent); }
      .ar-master-pill.ar-on .ar-master-dot { background: var(--ar-success); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ar-success) 18%, transparent); }
      .ar-save-state { min-width: 48px; text-align: right; color: var(--ar-muted); font-size: 11.5px; }
      .ar-save-state.ar-ok { color: var(--ar-success); }
      .ar-save-state.ar-error { color: var(--ar-error); }
      .ar-studio-grid { display: grid; grid-template-columns: minmax(300px, 390px) minmax(0, 1fr); gap: 26px; align-items: start; }
      .ar-preview-col { position: sticky; top: 12px; min-width: 0; box-sizing: border-box; padding: 16px 16px 14px; background: var(--ar-surface); border: 1px solid var(--ar-border); border-radius: 16px; overflow: hidden; }
      .ar-preview-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
      .ar-eyebrow { color: var(--ar-muted); font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
      .ar-badge { display: inline-flex; align-items: center; height: 21px; padding: 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--ar-accent) 12%, transparent); color: var(--ar-accent); font-size: 11px; font-weight: 500; white-space: nowrap; }
      .ar-badge.ar-sample { background: var(--ar-hover); color: var(--ar-muted); }
      .ar-preview-frame { position: relative; display: flex; justify-content: center; min-height: 280px; max-height: min(64vh, 720px); overflow: auto; overscroll-behavior: contain; padding: 15px 8px 6px; border-radius: 12px; background: color-mix(in srgb, var(--ar-text) 5%, var(--ar-surface)); }
      .ar-preview-loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 12px; color: var(--ar-muted); font-size: 12px; background: color-mix(in srgb, var(--ar-surface) 72%, transparent); backdrop-filter: blur(2px); }
      .ar-preview-loading .ar-spin { position: absolute; inset: 0; margin: auto; }
      .ar-preview-loading .ar-spin ~ * { display: none; }
      .ar-sample-note { margin: 4px 2px 0 !important; font-size: 11.5px !important; }

      /* Receipt artwork: its colors intentionally come from the paper preset. */
      .ar-paper-stage { display: flex; justify-content: center; width: 100%; padding: 6px 3px 20px; box-sizing: border-box; overflow: visible; }
      .ar-paper-shadow { display: flex; justify-content: center; width: 100%; filter: drop-shadow(0 9px 10px rgba(0,0,0,.25)); }
      .ar-paper-shadow.ar-no-shadow { filter: none; }
      .ar-paper { position: relative; box-sizing: border-box; padding: 2.6em 1.75em 2.55em; background: var(--ar-paper); color: var(--ar-ink); font-family: var(--ar-font); font-size: var(--ar-fs); line-height: 1.52; font-variant-numeric: tabular-nums; transform-origin: center center; overflow-wrap: anywhere; -webkit-font-smoothing: auto; }
      .ar-paper > * { position: relative; z-index: 1; }
      .ar-paper.ar-grain::after { content: ''; position: absolute; inset: 0; z-index: 0; pointer-events: none; opacity: .075; background-image: radial-gradient(var(--ar-ink) .55px, transparent .65px), radial-gradient(var(--ar-ink) .45px, transparent .55px); background-size: 3px 3px, 5px 5px; background-position: 0 0, 2px 1px; }
      .ar-p-title { margin: 0 0 .42em; text-align: center; font-size: 1.55em; font-weight: 700; line-height: 1.3; letter-spacing: .085em; white-space: nowrap; }
      .ar-p-brand { margin: 0 0 .34em; text-align: center; font-size: 1.04em; font-weight: 600; line-height: 1.45; }
      .ar-p-session { margin: 0 0 .55em; text-align: center; font-size: .82em; opacity: .7; line-height: 1.45; overflow: hidden; max-height: 2.9em; }
      .ar-p-block { display: block; }
      .ar-p-toprows { margin-top: .35em; font-size: .82em; }
      .ar-p-toprows .ar-p-label { max-width: 28%; }
      .ar-p-toprows .ar-p-value { max-width: 74%; white-space: nowrap; }
      .ar-p-meta-block .ar-p-row { font-size: .95em; }
      .ar-p-meta-block .ar-p-value { max-width: 68%; }
      .ar-p-timeline .ar-p-row { font-size: .92em; }
      .ar-p-timeline .ar-p-label { max-width: 28%; white-space: nowrap; }
      .ar-p-timeline .ar-p-value { max-width: 72%; white-space: nowrap; }
      .ar-p-timeline .ar-p-value:empty { display: none; }
      .ar-p-row { display: flex; justify-content: space-between; align-items: baseline; gap: .9em; margin: 2px 0; line-height: 1.46; }
      .ar-p-label { flex: none; max-width: 68%; opacity: .94; }
      .ar-p-value { min-width: 0; max-width: 64%; text-align: right; white-space: pre-wrap; overflow-wrap: anywhere; opacity: .98; }
      .ar-p-muted { opacity: .66; }
      .ar-p-itemhead { font-size: .95em; }
      .ar-p-total { margin: 2px 0 3px; font-size: 1.12em; font-weight: 700; }
      .ar-p-total .ar-p-label, .ar-p-total .ar-p-value { opacity: 1; }
      .ar-p-meta { align-items: flex-start; margin: 1px 0; font-size: .86em; line-height: 1.38; opacity: .82; }
      .ar-p-meta .ar-p-label { opacity: .78; }
      .ar-p-meta .ar-p-value { white-space: pre-wrap; }
      .ar-p-sep { width: 100%; flex: none; }
      .ar-p-sep-double { height: 5px; margin: 10px 0; border-top: 2px solid currentColor; border-bottom: 2px solid currentColor; opacity: .9; }
      .ar-p-sep-dash { margin: 9px 0; border-top: 1px dashed currentColor; opacity: .65; }
      .ar-p-footer { margin-top: .18em; text-align: center; font-size: 1.06em; font-weight: 700; line-height: 1.68; white-space: pre-wrap; }
      .ar-p-barcode { display: flex; align-items: flex-end; gap: 1.4px; height: 22px; margin: 11px auto 0; overflow: hidden; opacity: .88; }
      .ar-p-barcode span { display: block; height: 100%; flex: none; background: var(--ar-ink); }

      .ar-settings-col { min-width: 0; background: var(--ar-surface); border: 1px solid var(--ar-border); border-radius: 16px; overflow: hidden; }
      .ar-tabs { display: flex; gap: 2px; padding: 8px 10px 0; border-bottom: 1px solid var(--ar-border); background: color-mix(in srgb, var(--ar-text) 2%, var(--ar-surface)); overflow-x: auto; scrollbar-width: thin; }
      .ar-tab { position: relative; border: none; background: transparent; color: var(--ar-muted); font: inherit; font-size: 13px; font-weight: 500; white-space: nowrap; cursor: pointer; padding: 9px 12px 10px; border-radius: 9px 9px 0 0; }
      .ar-tab:hover { color: var(--ar-text); background: var(--ar-hover); }
      .ar-tab.ar-active { color: var(--ar-text); background: var(--ar-surface); box-shadow: inset 0 -2px 0 var(--ar-accent); }
      .ar-tab-panel { padding: 18px 18px 23px; }
      .ar-tab-stack { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      .ar-group-title { margin: 0; color: var(--ar-muted); font-size: 11.5px; font-weight: 650; letter-spacing: .055em; text-transform: uppercase; }
      .ar-group-title-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
      .ar-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 16px; }
      .ar-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; color: var(--ar-text); font-size: 12px; }
      .ar-field-label { color: var(--ar-muted); font-size: 12px; font-weight: 500; line-height: 1.4; }
      .ar-field-hint { display: block; color: var(--ar-muted); font-size: 11.5px; line-height: 1.55; }
      .ar-field-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
      .ar-range-value { color: var(--ar-text); font-size: 11.5px; font-family: "Cascadia Mono", Consolas, monospace; }
      .ar-range { width: 100%; height: 24px; margin: 0; accent-color: var(--ar-accent); cursor: pointer; }
      .ar-input, .ar-select { box-sizing: border-box; width: 100%; min-width: 0; height: 34px; padding: 0 10px; border: 1px solid var(--ar-border-strong); border-radius: 9px; background: var(--ar-ui-bg); color: var(--ar-text); font: inherit; font-size: 13px; }
      .ar-input::placeholder { color: var(--ar-muted); opacity: .6; }
      .ar-input:hover, .ar-select:hover { border-color: color-mix(in srgb, var(--ar-text) 38%, var(--ar-border-strong)); }
      .ar-input:focus, .ar-select:focus { border-color: var(--ar-accent); outline: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--ar-accent) 18%, transparent); }
      .ar-input.ar-mono { font-family: "Cascadia Mono", Consolas, monospace; font-size: 12px; }
      .ar-input.ar-number { padding-right: 4px; }
      .ar-input.ar-textarea { height: auto; min-height: 58px; padding: 8px 10px; resize: vertical; line-height: 1.5; }
      .ar-select { padding: 0 8px; }
      .ar-color-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .ar-color-control { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 9px 0 4px; border: 1px solid var(--ar-border-strong); border-radius: 9px; background: var(--ar-ui-bg); }
      .ar-color { width: 28px; height: 26px; padding: 0; border: none; border-radius: 6px; background: transparent; cursor: pointer; }
      .ar-color-code { color: var(--ar-muted); font-family: "Cascadia Mono", Consolas, monospace; font-size: 11.5px; }
      .ar-toggle-list { display: flex; flex-direction: column; gap: 0; padding: 2px 12px; border: 1px solid var(--ar-border); border-radius: 11px; background: color-mix(in srgb, var(--ar-text) 1.5%, var(--ar-surface)); }
      .ar-toggle-row { display: flex; justify-content: space-between; align-items: center; gap: 18px; padding: 9px 0; border-bottom: 1px solid color-mix(in srgb, var(--ar-border) 65%, transparent); }
      .ar-toggle-row:last-child { border-bottom: none; }
      .ar-toggle-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .ar-toggle-label { color: var(--ar-text); font-size: 13px; font-weight: 450; line-height: 1.42; }
      .ar-toggle-hint { color: var(--ar-muted); font-size: 11.5px; line-height: 1.5; }
      .ar-toggle-row.ar-disabled { opacity: .5; }
      .ar-switch { position: relative; flex: none; width: 36px; height: 20px; padding: 0; border: 1px solid var(--ar-border-strong); border-radius: 999px; background: color-mix(in srgb, var(--ar-text) 8%, var(--ar-surface)); cursor: pointer; transition: background .15s, border-color .15s; }
      .ar-switch-knob { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--ar-muted); transition: left .15s, background .15s; }
      .ar-switch.ar-on { background: var(--ar-accent); border-color: var(--ar-accent); }
      .ar-switch.ar-on .ar-switch-knob { left: 18px; background: var(--dsw-alias-bg-base, #ffffff); }
      .ar-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 0; height: 34px; padding: 0 12px; border: 1px solid var(--ar-border-strong); border-radius: 9px; background: var(--ar-surface); color: var(--ar-text); font: inherit; font-size: 12.5px; font-weight: 500; white-space: nowrap; cursor: pointer; transition: background .15s, border-color .15s, transform .1s; }
      .ar-btn:hover:not(:disabled) { background: var(--ar-hover); }
      .ar-btn:active:not(:disabled) { transform: translateY(1px); }
      .ar-btn:disabled { opacity: .46; cursor: not-allowed; }
      .ar-btn.ar-primary { background: var(--ar-accent); border-color: var(--ar-accent); color: #ffffff; }
      .ar-btn.ar-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--ar-accent) 86%, #000000); }
      .ar-btn.ar-btn-small { height: 28px; padding: 0 9px; border-radius: 8px; font-size: 11.5px; }
      .ar-btn.ar-btn-ghost { border-color: transparent; background: transparent; color: var(--ar-muted); }
      .ar-btn.ar-btn-ghost:hover:not(:disabled) { color: var(--ar-text); background: var(--ar-hover); }
      .ar-btn.ar-danger-ghost { border-color: transparent; background: transparent; color: var(--ar-error); }
      .ar-btn.ar-danger-ghost:hover:not(:disabled) { background: color-mix(in srgb, var(--ar-error) 12%, transparent); }
      .ar-icon-btn { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 28px; height: 28px; padding: 0; border: none; border-radius: 8px; background: transparent; color: var(--ar-muted); cursor: pointer; }
      .ar-icon-btn:hover:not(:disabled) { color: var(--ar-text); background: var(--ar-hover); }
      .ar-icon-btn.ar-danger:hover:not(:disabled) { color: var(--ar-error); background: color-mix(in srgb, var(--ar-error) 12%, transparent); }
      .ar-icon-btn:disabled { opacity: .42; cursor: not-allowed; }
      .ar-row-gap, .ar-inline-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .ar-inline-field { display: flex; align-items: center; gap: 8px; }
      .ar-inline-field .ar-input { flex: 1 1 auto; }
      .ar-action-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
      .ar-action-bar .ar-primary { flex: 1 1 100%; height: 38px; }
      .ar-action-bar .ar-btn:not(.ar-primary) { flex: 1 1 auto; }
      .ar-receipt-meta { display: flex; flex-direction: column; gap: 6px; margin-top: 13px; padding-top: 12px; border-top: 1px solid var(--ar-border); font-size: 11.5px; }
      .ar-meta-row { display: flex; align-items: flex-start; gap: 10px; line-height: 1.5; }
      .ar-meta-k { flex: 0 0 72px; color: var(--ar-muted); }
      .ar-meta-v { min-width: 0; color: var(--ar-text); word-break: break-word; }
      .ar-meta-v.ar-path { color: var(--ar-muted); font-family: "Cascadia Mono", Consolas, monospace; font-size: 10.5px; line-height: 1.65; }
      .ar-file-state { display: inline-block; margin-left: 5px; padding: 0 4px; border-radius: 4px; background: var(--ar-hover); color: var(--ar-success); font-size: 9.5px; }
      .ar-file-state.ar-pending { color: var(--ar-warn); }
      .ar-note { margin: 0; color: var(--ar-muted); font-size: 12px; line-height: 1.65; }
      .ar-empty-note { padding: 18px 14px; border: 1px dashed var(--ar-border-strong); border-radius: 11px; text-align: center; color: var(--ar-muted); font-size: 12.5px; line-height: 1.6; }
      .ar-preset-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
      .ar-preset-card { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 4px 7px; border: 1px solid var(--ar-border); border-radius: 11px; background: transparent; color: var(--ar-muted); font: inherit; font-size: 11.5px; cursor: pointer; transition: border-color .15s, background .15s, color .15s; }
      .ar-preset-card:hover { background: var(--ar-hover); color: var(--ar-text); }
      .ar-preset-card.ar-active { border-color: var(--ar-accent); background: color-mix(in srgb, var(--ar-accent) 8%, transparent); color: var(--ar-text); }
      .ar-preset-swatch { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; width: 42px; height: 32px; border-radius: 6px; background: var(--ar-swatch-paper); box-shadow: inset 0 0 0 1px rgba(0,0,0,.09); }
      .ar-preset-line { display: block; width: 22px; height: 2px; border-radius: 2px; background: var(--ar-swatch-ink); opacity: .78; }
      .ar-preset-line.ar-short { width: 14px; }
      .ar-preset-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
      .ar-price-list { display: flex; flex-direction: column; gap: 10px; }
      .ar-price-card { display: flex; flex-direction: column; gap: 13px; min-width: 0; padding: 13px 14px 14px; border: 1px solid var(--ar-border); border-radius: 12px; background: color-mix(in srgb, var(--ar-text) 1.5%, var(--ar-surface)); }
      .ar-price-top { display: grid; grid-template-columns: .9fr 1fr 1.2fr 30px; gap: 10px; align-items: end; }
      .ar-price-rates { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
      .ar-price-field { min-width: 0; }
      .ar-pricing-banner { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border: 1px solid var(--ar-border); border-radius: 12px; background: color-mix(in srgb, var(--ar-text) 2%, var(--ar-surface)); }
      .ar-pricing-banner-title { color: var(--ar-text); font-size: 12.5px; font-weight: 550; }
      .ar-pricing-banner-row { display: flex; align-items: center; flex-wrap: wrap; color: var(--ar-text); font-size: 12px; line-height: 1.55; }
      .ar-status-dot { display: inline-block; width: 8px; height: 8px; margin-right: 7px; border-radius: 50%; background: var(--ar-muted); }
      .ar-status-dot.ar-ok { background: var(--ar-success); }
      .ar-muted-text { margin-left: 8px; color: var(--ar-muted); font-size: 11.5px; }
      .ar-history-summary { color: var(--ar-muted); font-size: 11.5px; margin-top: -7px; }
      .ar-history-list { display: flex; flex-direction: column; gap: 6px; max-height: 520px; padding-right: 2px; overflow: auto; }
      .ar-history-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%; padding: 10px 12px; border: 1px solid var(--ar-border); border-radius: 11px; background: transparent; color: var(--ar-text); text-align: left; font: inherit; cursor: pointer; }
      .ar-history-row:hover { background: var(--ar-hover); }
      .ar-history-row.ar-active { border-color: var(--ar-accent); background: color-mix(in srgb, var(--ar-accent) 8%, transparent); }
      .ar-history-main { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
      .ar-history-title { max-width: 430px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 500; }
      .ar-history-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; color: var(--ar-muted); font-size: 11.5px; }
      .ar-history-chip { padding: 1px 6px; border-radius: 999px; background: var(--ar-hover); color: var(--ar-muted); font-size: 10.5px; }
      .ar-history-side { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex: none; font-variant-numeric: tabular-nums; }
      .ar-history-total { font-size: 12px; font-weight: 500; }
      .ar-history-cost { color: var(--ar-muted); font-family: "Cascadia Mono", Consolas, monospace; font-size: 11px; }
      .ar-loading { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 58px 20px; color: var(--ar-muted); font-size: 13px; }
      .ar-banner.ar-error { margin-bottom: 14px; padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--ar-error) 30%, transparent); border-radius: 10px; background: color-mix(in srgb, var(--ar-error) 10%, var(--ar-surface)); color: var(--ar-error); font-size: 12px; }
      .ar-spin { display: inline-block; flex: none; width: 14px; height: 14px; border: 2px solid color-mix(in srgb, currentColor 28%, transparent); border-top-color: currentColor; border-radius: 50%; animation: ar-spin .8s linear infinite; }

      .ar-modal-backdrop { position: fixed; inset: 0; z-index: 1600; display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: max(20px, var(--dsh-frame-overlay-top, 20px)) 20px 20px; background: var(--dsw-alias-bg-overlay, rgba(20,20,20,.72)); background: color-mix(in srgb, var(--dsw-alias-bg-overlay, #222222) 82%, transparent); backdrop-filter: blur(8px); pointer-events: auto; animation: ar-fade .16s ease-out; }
      .ar-modal { position: relative; display: flex; flex-direction: column; width: min(1160px, 100%); max-height: calc(100dvh - 40px); overflow: hidden; border: 1px solid var(--ar-border-strong); border-radius: 18px; background: var(--ar-ui-bg); box-shadow: 0 30px 90px rgba(0,0,0,.42); outline: none; animation: ar-modal-in .2s cubic-bezier(.2,.8,.2,1); }
      .ar-modal-scroll { overflow: auto; overscroll-behavior: contain; padding: 24px 26px 30px; }
      .ar-modal-close { position: absolute; top: 14px; right: 14px; z-index: 6; display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0; border: 1px solid var(--ar-border); border-radius: 10px; background: var(--ar-surface); color: var(--ar-muted); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.12); }
      .ar-modal-close:hover { color: var(--ar-text); background: var(--ar-hover); }
      .ar-modal .ar-studio-head { padding-right: 42px; }
      .ar-modal .ar-preview-col { top: 0; }

      .ar-popup { position: fixed; right: 24px; bottom: 24px; z-index: 1550; display: flex; flex-direction: column; width: min(380px, calc(100vw - 32px)); max-height: calc(100dvh - 48px); overflow: hidden; border: 1px solid var(--ar-border-strong); border-radius: 16px; background: var(--ar-ui-bg); box-shadow: 0 22px 60px rgba(0,0,0,.4); pointer-events: auto; animation: ar-pop-in .24s cubic-bezier(.2,.8,.2,1); }
      .ar-popup-head { display: flex; align-items: center; justify-content: space-between; flex: none; padding: 10px 10px 9px 15px; border-bottom: 1px solid var(--ar-border); }
      .ar-popup-title { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; }
      .ar-popup-body { display: flex; justify-content: center; flex: 1; min-height: 0; padding: 10px 10px 6px; overflow: auto; background: color-mix(in srgb, var(--ar-text) 8%, var(--ar-surface)); }
      .ar-popup-img { display: block; width: 100%; max-width: 360px; height: auto; object-fit: contain; border-radius: 6px; user-select: none; }
      .ar-popup-foot { display: flex; align-items: center; flex: none; flex-wrap: wrap; gap: 6px; padding: 9px 10px 10px; border-top: 1px solid var(--ar-border); }

      .ar-toast { position: fixed; left: 50%; bottom: 26px; z-index: 1700; display: flex; align-items: center; gap: 8px; max-width: min(520px, calc(100vw - 32px)); padding: 10px 14px; border: 1px solid var(--ar-border-strong); border-radius: 11px; background: var(--ar-surface); color: var(--ar-text); box-shadow: 0 14px 40px rgba(0,0,0,.34); font-size: 12.5px; line-height: 1.45; pointer-events: none; transform: translateX(-50%); animation: ar-toast-in .2s ease-out; }
      .ar-toast-dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--ar-success); }
      .ar-toast-error .ar-toast-dot { background: var(--ar-error); }
      .ar-toast-warn .ar-toast-dot { background: var(--ar-warn); }

      .ar-header-btn { display: inline-flex; align-items: center; gap: 5px; flex: none; height: 28px; padding: 0 8px; border: none; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary, #888888); font: inherit; font-size: 12px; line-height: 1; cursor: pointer; white-space: nowrap; }
      .ar-header-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.14)); color: var(--dsw-alias-label-primary, #eeeeee); }
      .ar-header-btn:disabled { opacity: .5; cursor: default; }
      .ar-header-btn .ar-spin { width: 13px; height: 13px; }
      .ar-header-label { max-width: 72px; overflow: hidden; text-overflow: ellipsis; }

      @keyframes ar-spin { to { transform: rotate(360deg); } }
      @keyframes ar-fade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes ar-modal-in { from { opacity: 0; transform: translateY(8px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes ar-pop-in { from { opacity: 0; transform: translateY(12px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes ar-toast-in { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }

      @media (max-width: 980px) {
        .ar-studio-grid { grid-template-columns: minmax(0, 1fr); }
        .ar-preview-col { position: static; }
        .ar-preview-frame { max-height: 540px; }
      }
      @media (max-width: 860px) {
        .ar-header-label { display: none; }
      }
      @media (max-width: 720px) {
        .ar-page { padding-left: 14px; padding-right: 14px; }
        .ar-studio-head { flex-direction: column; gap: 12px; }
        .ar-head-tools { justify-content: flex-start; }
        .ar-grid-2 { grid-template-columns: 1fr; }
        .ar-price-top { grid-template-columns: 1fr 1fr; }
        .ar-price-top .ar-icon-btn { justify-self: end; }
        .ar-price-rates { grid-template-columns: 1fr 1fr; }
        .ar-preset-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .ar-modal-backdrop { padding: 10px; }
        .ar-modal { max-height: calc(100dvh - 20px); border-radius: 14px; }
        .ar-modal-scroll { padding: 18px 14px 24px; }
        .ar-modal .ar-studio-head { padding-right: 38px; }
        .ar-popup { right: 12px; bottom: 12px; max-height: calc(100dvh - 24px); }
        .ar-history-title { max-width: 170px; }
        .ar-action-bar .ar-btn:not(.ar-primary) { flex: 1 1 calc(50% - 8px); }
        .ar-subtitle { font-size: 12px; }
      }
      @media (max-width: 480px) {
        .ar-price-top, .ar-price-rates { grid-template-columns: 1fr; }
        .ar-head-tools { width: 100%; justify-content: space-between; }
        .ar-title { font-size: 21px; }
        .ar-toast { font-size: 12px; }
      }
      @media (prefers-reduced-motion: reduce) {
        .ar-spin { animation-duration: 2s; }
        .ar-modal-backdrop, .ar-modal, .ar-popup, .ar-toast { animation: none; }
      }
    `

    function apply(ctx) {
      const store = createStore(ctx)
      ctx.effect(() => ctx.locale.register(NS, DICT), 'ai-receipt: dictionaries')
      ctx.effect(() => {
        if (typeof document === 'undefined' || !document.head) return undefined
        const style = document.createElement('style')
        style.id = 'dsh-ai-receipt-style'
        style.textContent = STYLE
        document.head.appendChild(style)
        return () => { try { style.remove() } catch { /* ignore */ } }
      }, 'ai-receipt: styles')

      const label = () => ctx.locale.bind(NS)('nav')
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register({ name: 'sidebar.panellist', id: 'ai-receipt', order: 8, label },
          (props) => h(ReceiptGlyph, { size: (props && props.size) || 18 }),
        ),
      )
      ctx.slots.inject('main', () =>
        ctx.slots.register({ name: 'main', key: 'ai-receipt' },
          (props) => h(ReceiptPanel, { ...props, ctx, store }),
        ),
      )
      ctx.slots.inject('shell.overlay', () =>
        ctx.slots.register({ name: 'shell.overlay', id: 'ai-receipt-overlay', order: 45 },
          () => h(OverlayHost, { ctx, store }),
        ),
      )
      ctx.slots.inject('conversation.session.header.utilities', () =>
        ctx.slots.register({ name: 'conversation.session.header.utilities', id: 'ai-receipt', order: 20, label },
          (props) => h(ReceiptHeaderButton, { ...props, ctx, store }),
        ),
      )
    }

    return { inject: ['slots', 'locale'], apply }
  },
})
