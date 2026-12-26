/**
 * Pure receipt helpers shared by the Host side: preferences, totals, and the
 * semantic receipt model used by both the SVG writer and the browser preview.
 */
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import path from 'node:path'

export const PLUGIN_VERSION = '1.2.0'
const PREFERENCE_SCHEMA_VERSION = 2

export const PRESET_COLORS = {
  classic: { paperColor: '#f1efe9', inkColor: '#1c1a17' },
  white: { paperColor: '#ffffff', inkColor: '#171717' },
  kraft: { paperColor: '#d9bd91', inkColor: '#2b1d10' },
  midnight: { paperColor: '#1b1e24', inkColor: '#eee8dc' },
}

export const DEFAULT_PREFERENCES = {
  enabled: true,
  autoTurn: true,
  autoExit: true,
  autoSessionEnd: false,
  autoShow: true,
  autoSavePng: true,
  autoDownload: false,
  scope: 'turn',
  exitScope: 'session',
  skipSubagents: true,

  receiptLocale: 'zh',
  title: 'AI 结账',
  brandLine: '感谢使用 DeepSeek Harness',
  footer: '窗口没爆，余额先爆了。',
  priceNote: '按公开目录价估算，仅供参考',
  showTitle: true,
  showBrand: true,
  showSessionTitle: false,
  showTicketNo: true,
  showDate: true,
  showBillingRange: true,
  showTaskTimeline: true,
  ticketNoMode: 'session',
  showMeta: true,
  showBreakdown: true,
  showCacheWrite: false,
  showCacheHit: true,
  showReasoning: false,
  showTotal: true,
  showPricing: true,
  showPriceMeta: true,
  showFooter: true,
  showBarcode: false,
  totalMode: 'all',
  totalModeVersion: PREFERENCE_SCHEMA_VERSION,
  contextMode: 'latest',
  currencyMode: 'both',
  usdToCny: 7.25,

  preset: 'classic',
  paperColor: PRESET_COLORS.classic.paperColor,
  inkColor: PRESET_COLORS.classic.inkColor,
  fontFamily: 'mono',
  fontSize: 13.5,
  paperWidth: 360,
  tilt: 0,
  serrated: true,
  showShadow: true,
  grain: true,
  pngScale: 3,

  outputDir: '',
  filenamePattern: '{date}_{session}_{scope}_T{turn}',
  customPrices: [],
}

export const LABELS = {
  zh: {
    ticketNo: '小票号',
    date: '日期',
    billingRange: '开票时间范围',
    taskTime: '任务 / 时间',
    duration: '耗时',
    supplier: '供应商',
    model: '模型',
    context: '已用上下文',
    item: '项目',
    tokenHeader: 'TOKEN',
    input: '输入 Tokens',
    output: '输出 Tokens',
    cacheRead: '缓存读取',
    cacheHit: '缓存命中',
    cacheWrite: '缓存写入',
    reasoning: '推理 Tokens',
    total: '总计',
    usd: 'USD 预估',
    cny: 'RMB 预估',
    mapping: '价格映射',
    priceDate: '价格日期',
    priceNote: '价格说明',
    sessionTitle: '会话',
    unpriced: '未配置单价',
    unpricedHint: '未匹配公开价',
    tokens: 'Tokens',
  },
  en: {
    ticketNo: 'Ticket no.',
    date: 'Date',
    billingRange: 'Billing period',
    taskTime: 'Task / time',
    duration: 'Duration',
    supplier: 'Provider',
    model: 'Model',
    context: 'Context used',
    item: 'Item',
    tokenHeader: 'TOKEN',
    input: 'Input Tokens',
    output: 'Output Tokens',
    cacheRead: 'Cache Read',
    cacheHit: 'Cache hit',
    cacheWrite: 'Cache Write',
    reasoning: 'Reasoning Tokens',
    total: 'TOTAL',
    usd: 'USD EST.',
    cny: 'RMB EST.',
    mapping: 'Price mapping',
    priceDate: 'Price date',
    priceNote: 'Price note',
    sessionTitle: 'Conversation',
    unpriced: 'No price',
    unpricedHint: 'No public price matched',
    tokens: 'Tokens',
  },
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const BOOLEAN_KEYS = [
  'enabled', 'autoTurn', 'autoExit', 'autoSessionEnd', 'autoShow', 'autoSavePng',
  'autoDownload', 'skipSubagents', 'showTitle', 'showBrand', 'showSessionTitle',
  'showTicketNo', 'showDate', 'showBillingRange', 'showTaskTimeline',
  'showMeta', 'showBreakdown', 'showCacheWrite',
  'showCacheHit', 'showReasoning', 'showTotal', 'showPricing', 'showPriceMeta', 'showFooter',
  'showBarcode', 'serrated', 'showShadow', 'grain',
]

export function deepClone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function resolveDshHome() {
  const configured = process.env.DSH_HOME
  if (typeof configured === 'string' && configured.trim() !== '') return path.resolve(expandHome(configured.trim()))
  return path.join(homedir(), '.dsh')
}

export function expandHome(value) {
  if (value === '~') return homedir()
  if (value.startsWith('~/') || value.startsWith('~\\')) return path.join(homedir(), value.slice(2))
  return value
}

export function defaultOutputDir() {
  return path.join(resolveDshHome(), 'ai-receipt', 'receipts')
}

function clampNumber(value, fallback, min, max, step = 0) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  let next = Math.min(max, Math.max(min, value))
  if (step > 0) next = Math.round(next / step) * step
  return next
}

function cleanText(value, fallback, maxLength) {
  if (typeof value !== 'string') return fallback
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, maxLength)
}

function cleanSingleLine(value, fallback, maxLength) {
  const text = cleanText(value, fallback, maxLength).replace(/\s+/g, ' ').trim()
  return text
}

function cleanFilenamePattern(value, fallback) {
  if (typeof value !== 'string') return fallback
  const cleaned = value
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^\.+|[. ]+$/g, '')
    .slice(0, 90)
  return cleaned === '' ? fallback : cleaned
}

export function normalizeCustomPrices(value) {
  if (!Array.isArray(value)) return []
  const result = []
  for (const raw of value.slice(0, 60)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue
    const model = cleanSingleLine(raw.model, '', 160)
    const rate = (key) => {
      const n = Number(raw[key])
      return Number.isFinite(n) && n >= 0 ? Math.min(100000, n) : 0
    }
    result.push({
      name: cleanSingleLine(raw.name, '', 48),
      provider: cleanSingleLine(raw.provider, '', 100),
      model,
      input: rate('input'),
      output: rate('output'),
      cacheRead: rate('cacheRead'),
      cacheWrite: rate('cacheWrite'),
    })
  }
  return result
}

/**
 * Fill missing or malformed preference fields from defaults. The Host keeps
 * this tolerant so old settings files keep working after plugin upgrades.
 */
export function normalizePreferences(input = {}, options = {}) {
  const base = deepClone(DEFAULT_PREFERENCES)
  const fallbackOutput = options.defaultOutputDir || defaultOutputDir()
  base.outputDir = fallbackOutput
  const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const out = { ...base }

  for (const key of BOOLEAN_KEYS) {
    if (typeof src[key] === 'boolean') out[key] = src[key]
  }

  out.scope = src.scope === 'session' ? 'session' : 'turn'
  out.exitScope = src.exitScope === 'turn' ? 'turn' : 'session'
  out.ticketNoMode = src.ticketNoMode === 'workspace' ? 'workspace' : 'session'
  out.receiptLocale = src.receiptLocale === 'en' ? 'en' : 'zh'
  out.totalMode = ['io', 'all', 'provider'].includes(src.totalMode) ? src.totalMode : 'all'
  // 1.1.0 persisted the old default ('io'); migrate it once to the new
  // input + output + cache default while preserving later explicit choices.
  if (src.totalModeVersion !== PREFERENCE_SCHEMA_VERSION && out.totalMode === 'io') out.totalMode = 'all'
  out.totalModeVersion = PREFERENCE_SCHEMA_VERSION
  out.contextMode = ['latest', 'max', 'sum'].includes(src.contextMode) ? src.contextMode : 'latest'
  out.currencyMode = ['both', 'usd', 'cny'].includes(src.currencyMode) ? src.currencyMode : 'both'
  out.fontFamily = ['mono', 'sans', 'serif'].includes(src.fontFamily) ? src.fontFamily : 'mono'
  out.preset = Object.hasOwn(PRESET_COLORS, src.preset) ? src.preset : (HEX_COLOR.test(src.paperColor || '') ? 'custom' : 'classic')

  out.title = cleanSingleLine(src.title, base.title, 56)
  out.brandLine = cleanSingleLine(src.brandLine, base.brandLine, 120)
  out.footer = cleanText(src.footer, base.footer, 180).trim()
  out.priceNote = cleanSingleLine(src.priceNote, base.priceNote, 180)

  const dashed = src.paperColor
  out.paperColor = HEX_COLOR.test(dashed) ? dashed.toLowerCase() : (PRESET_COLORS[out.preset] || PRESET_COLORS.classic).paperColor
  out.inkColor = HEX_COLOR.test(src.inkColor) ? src.inkColor.toLowerCase() : (PRESET_COLORS[out.preset] || PRESET_COLORS.classic).inkColor
  out.fontSize = clampNumber(src.fontSize, base.fontSize, 12, 24, 0.5)
  out.paperWidth = clampNumber(src.paperWidth, base.paperWidth, 300, 480, 1)
  out.tilt = clampNumber(src.tilt, base.tilt, -6, 6, 0.5)
  out.pngScale = clampNumber(src.pngScale, base.pngScale, 1, 4, 1)
  out.usdToCny = clampNumber(src.usdToCny, base.usdToCny, 0.01, 100, 0.01)

  const rawDir = typeof src.outputDir === 'string' ? src.outputDir.trim() : ''
  if (rawDir === '') {
    out.outputDir = fallbackOutput
  } else {
    const expanded = expandHome(rawDir)
    out.outputDir = path.isAbsolute(expanded) ? path.resolve(expanded) : path.resolve(path.dirname(fallbackOutput), expanded)
  }

  out.filenamePattern = cleanFilenamePattern(src.filenamePattern, base.filenamePattern)
  out.customPrices = normalizeCustomPrices(src.customPrices)
  return out
}

export function formatInt(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  return Math.round(Math.max(0, n)).toLocaleString('en-US')
}

export function formatDateTime(timestamp, locale = 'zh') {
  const d = new Date(timestamp)
  const p = (n) => String(n).padStart(2, '0')
  if (locale === 'en') return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

export function formatCompactDate(timestamp) {
  const d = new Date(timestamp)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
}

export function calcTotal(totals = {}, mode = 'all') {
  const input = Number(totals.input) || 0
  const output = Number(totals.output) || 0
  const cacheRead = Number(totals.cacheRead) || 0
  const cacheWrite = Number(totals.cacheWrite) || 0
  if (mode === 'all') return input + output + cacheRead + cacheWrite
  if (mode === 'provider') {
    const provider = Number(totals.providerTotal)
    return Number.isFinite(provider) && provider > 0 ? provider : input + output + cacheRead + cacheWrite
  }
  return input + output
}

/**
 * Prompt cache hit rate matching DSH's own definition:
 * cache read / (uncached input + cache read + cache write).
 * Returns null when the receipt has no prompt tokens to divide by.
 */
export function calcCacheHitRate(totals = {}) {
  const positive = (value) => {
    const n = Number(value)
    return Number.isFinite(n) ? Math.max(0, n) : 0
  }
  const input = positive(totals.input)
  const cacheRead = positive(totals.cacheRead)
  const cacheWrite = positive(totals.cacheWrite)
  const prompt = input + cacheRead + cacheWrite
  if (prompt <= 0) return null
  return Math.min(1, cacheRead / prompt)
}

/** Floor to one decimal by default so the receipt never overstates hits. */
export function formatCacheHit(totals = {}, decimalPlaces = 1) {
  const rate = calcCacheHitRate(totals)
  if (rate === null) return ''
  const places = Math.max(0, Math.min(2, Math.trunc(Number(decimalPlaces) || 0)))
  const factor = 10 ** places
  const units = Math.floor(rate * 100 * factor + 1e-9)
  if (units >= 100 * factor) return '100%'
  const whole = Math.floor(units / factor)
  const fraction = units % factor
  if (places === 0 || fraction === 0) return `${whole}%`
  return `${whole}.${String(fraction).padStart(places, '0')}%`
}

export function calcContext(receipt = {}, mode = 'latest') {
  const t = receipt.totals || {}
  const latest = Number(t.contextLatest) || 0
  const max = Number(t.contextMax) || 0
  const sum = Number(t.contextSum) || 0
  if (mode === 'max') return max || latest || sum
  if (mode === 'sum') return sum || max || latest
  return latest || max || sum
}

function hashHex(input, length) {
  return createHash('sha1').update(String(input)).digest('hex').slice(0, length)
}

function safeSessionShort(sessionId) {
  const compact = String(sessionId || '').replace(/[^a-zA-Z0-9]/g, '')
  return (compact.slice(0, 4) || hashHex(sessionId, 4)).toUpperCase()
}

/** Last path segment of the session cwd, independent of host path rules. */
export function workspaceNameFromCwd(cwd) {
  const raw = String(cwd || '').trim()
  if (raw === '') return ''
  const parts = raw.split(/[\\/]+/).filter((part) => part !== '' && part !== '.')
  return parts.length > 0 ? parts[parts.length - 1] : ''
}

/**
 * Human-readable workspace label for ticket numbers. Preserves Unicode
 * letters/digits, collapses separators and keeps the result filename-safe.
 */
export function workspaceTicketLabel(cwd, maxLength = 18) {
  const raw = workspaceNameFromCwd(cwd)
  if (raw === '') return ''
  let label = raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .toUpperCase()
  const chars = Array.from(label)
  if (chars.length > maxLength) label = chars.slice(0, maxLength).join('').replace(/[-_]+$/g, '')
  return label
}

function fnvBits(text, count = 48) {
  const bits = []
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  for (let i = 0; i < count; i += 1) {
    bits.push(((hash >>> (i % 24)) ^ (i * 17)) & 1)
  }
  return bits
}

export function createTicketNo({ sessionId, scope, turn, now, seed = '', ticketNoMode = 'session', cwd = '' }) {
  const date = formatCompactDate(now)
  const workspaceLabel = ticketNoMode === 'workspace' ? workspaceTicketLabel(cwd) : ''
  const short = workspaceLabel || safeSessionShort(sessionId)
  const code = scope === 'session' ? 'S' : scope === 'exit' ? 'E' : `T${Math.max(1, Number(turn) || 1)}`
  const suffix = hashHex(`${sessionId}:${scope}:${turn}:${now}:${seed}`, 6).toUpperCase().slice(0, 4)
  return `AI_${date}_${short}_${code}_${suffix}`
}

export function createReceiptId({ sessionId, scope, turn, now, seed = '' }) {
  return `r_${now}_${hashHex(`${sessionId}:${scope}:${turn}:${now}:${seed}`, 8)}`
}

export function makeRawReceipt({
  sessionId,
  sessionTitle = '',
  header = {},
  provider = '',
  model = 'unknown',
  contextWindow = 0,
  turn = 0,
  turnCount = 1,
  scope = 'turn',
  trigger = 'manual',
  now = Date.now(),
  totals = {},
  messageCount = 0,
  seed = '',
  ticketNoMode = 'session',
  rangeStart = 0,
  rangeEnd = 0,
  tasks = [],
  tasksOmitted = 0,
}) {
  const cwd = typeof header.cwd === 'string' ? header.cwd : ''
  const ticketNo = createTicketNo({ sessionId, scope, turn, now, seed, ticketNoMode, cwd })
  return {
    version: 1,
    id: createReceiptId({ sessionId, scope, turn, now, seed }),
    ticketNo,
    sessionId: String(sessionId || ''),
    sessionTitle: String(sessionTitle || '').slice(0, 80),
    cwd,
    workspaceName: workspaceNameFromCwd(cwd),
    ticketNoMode: ticketNoMode === 'workspace' ? 'workspace' : 'session',
    origin: header.origin || '',
    agentPreset: header.agentPreset || '',
    provider: provider || '',
    model: model || 'unknown',
    contextWindow: Number(contextWindow) || 0,
    turn: Number(turn) || 0,
    turnCount: Math.max(1, Number(turnCount) || 1),
    messageCount: Math.max(0, Number(messageCount) || 0),
    scope,
    trigger,
    generatedAt: now,
    rangeStart: Number(rangeStart) || 0,
    rangeEnd: Number(rangeEnd) || 0,
    tasks: Array.isArray(tasks) ? tasks : [],
    tasksOmitted: Math.max(0, Number(tasksOmitted) || 0),
    totals: {
      input: Number(totals.input) || 0,
      output: Number(totals.output) || 0,
      cacheRead: Number(totals.cacheRead) || 0,
      cacheWrite: Number(totals.cacheWrite) || 0,
      reasoning: Number(totals.reasoning) || 0,
      providerTotal: Number(totals.providerTotal) || 0,
      contextLatest: Number(totals.contextLatest) || 0,
      contextMax: Number(totals.contextMax) || 0,
      contextSum: Number(totals.contextSum) || 0,
    },
    costUsd: null,
    pricing: {
      status: 'unavailable',
      mapping: '',
      priceDate: '',
      source: '',
      priced: 0,
      unpriced: 0,
    },
    files: {},
  }
}

const FONT_STACKS = {
  mono: '"Cascadia Mono", "Consolas", "Microsoft YaHei", "Noto Sans SC", monospace',
  sans: '"Inter", "Segoe UI", "Microsoft YaHei", "Noto Sans SC", sans-serif',
  serif: '"Georgia", "Songti SC", "SimSun", serif',
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function validTimestamp(value) {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function formatDuration(milliseconds) {
  const ms = Math.max(0, Number(milliseconds) || 0)
  if (ms < 1000) return '<1s'
  if (ms < 60_000) {
    const seconds = ms / 1000
    return `${seconds < 10 ? seconds.toFixed(1).replace(/\.0$/, '') : Math.round(seconds)}s`
  }
  if (ms < 3_600_000) {
    const minutes = Math.floor(ms / 60_000)
    const seconds = Math.round((ms % 60_000) / 1000)
    return `${minutes}m ${pad2(seconds)}s`
  }
  const hours = Math.floor(ms / 3_600_000)
  const minutes = Math.floor((ms % 3_600_000) / 60_000)
  return `${hours}h ${pad2(minutes)}m`
}

/** Overall billing window, compact enough for the receipt's top rows. */
export function formatBillingRange(start, end, locale = 'zh') {
  let from = validTimestamp(start)
  let to = validTimestamp(end)
  if (from === 0 || to === 0) return ''
  if (to < from) [from, to] = [to, from]
  const a = new Date(from)
  const b = new Date(to)
  const sameDay = a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  const startDay = `${a.getFullYear()}-${pad2(a.getMonth() + 1)}-${pad2(a.getDate())}`
  if (sameDay) {
    return `${startDay} ${pad2(a.getHours())}:${pad2(a.getMinutes())}:${pad2(a.getSeconds())}~${pad2(b.getHours())}:${pad2(b.getMinutes())}:${pad2(b.getSeconds())}`
  }
  if (a.getFullYear() === b.getFullYear()) {
    return `${startDay} ${pad2(a.getHours())}:${pad2(a.getMinutes())}~${pad2(b.getMonth() + 1)}-${pad2(b.getDate())} ${pad2(b.getHours())}:${pad2(b.getMinutes())}`
  }
  return `${startDay} ${pad2(a.getHours())}:${pad2(a.getMinutes())}~${b.getFullYear()}-${pad2(b.getMonth() + 1)}-${pad2(b.getDate())} ${pad2(b.getHours())}:${pad2(b.getMinutes())}`
}

/** One task row: local clock range plus elapsed wall time. */
export function formatTaskTime(task, locale = 'zh') {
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
    // Overnight task: dates are already clear from the billing range above.
    prefix = `${pad2(a.getHours())}:${pad2(a.getMinutes())}~${pad2(b.getHours())}:${pad2(b.getMinutes())}`
  } else {
    prefix = `${pad2(a.getMonth() + 1)}-${pad2(a.getDate())}~${pad2(b.getMonth() + 1)}-${pad2(b.getDate())}`
  }
  return `${prefix} · ${formatDuration(to - from)}`
}

function turnLabel(turn, locale) {
  return locale === 'en' ? `Turn ${turn}` : `第 ${turn} 轮`
}

/**
 * Build the semantic receipt model. It intentionally contains no measurement
 * or renderer details: DOM, Canvas, and SVG each draw this same model.
 */
export function buildReceiptView(receipt, preferences = {}) {
  const prefs = normalizePreferences(preferences, {
    defaultOutputDir: preferences.outputDir || defaultOutputDir(),
  })
  const locale = prefs.receiptLocale === 'en' ? 'en' : 'zh'
  const L = LABELS[locale]
  const totals = receipt.totals || {}
  const rawTitle = prefs.title.trim()
  const bracketed = /^[\[【].*[\]】]$/.test(rawTitle)
  const title = bracketed ? rawTitle : `[ ${rawTitle} ]`
  const brandLine = prefs.brandLine
  const sessionTitle = prefs.showSessionTitle && receipt.sessionTitle ? receipt.sessionTitle : ''
  const dateText = formatDateTime(receipt.generatedAt, locale)

  const topRows = []
  if (prefs.showTicketNo) topRows.push({ label: L.ticketNo, value: receipt.ticketNo || '—' })
  if (prefs.showDate) topRows.push({ label: L.date, value: dateText })
  const billingRange = formatBillingRange(receipt.rangeStart, receipt.rangeEnd, locale)
  if (prefs.showBillingRange && billingRange !== '') {
    topRows.push({ label: L.billingRange, value: billingRange })
  }

  const sections = []

  if (prefs.showMeta) {
    sections.push({
      type: 'meta',
      sep: 'double',
      rows: [
        { label: L.supplier, value: receipt.provider || '—' },
        { label: L.model, value: receipt.model || 'unknown' },
        { label: L.context, value: formatInt(calcContext(receipt, prefs.contextMode)) },
      ],
    })
  }

  if (prefs.showTaskTimeline && Array.isArray(receipt.tasks) && receipt.tasks.length > 0) {
    const rows = receipt.tasks.map((task) => ({
      label: turnLabel(Number(task.turn) || 0, locale),
      value: formatTaskTime(task, locale),
    }))
    const omitted = Math.max(0, Number(receipt.tasksOmitted) || 0)
    if (omitted > 0) {
      rows.push({
        label: locale === 'en' ? `… ${omitted} more turns` : `… 另有 ${omitted} 轮`,
        value: '',
      })
    }
    sections.push({
      type: 'timeline',
      sep: 'dashed',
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
      const hit = formatCacheHit(totals)
      if (hit !== '') rows.push({ label: L.cacheHit, value: hit })
    }
    if (prefs.showReasoning) rows.push({ label: L.reasoning, value: formatInt(totals.reasoning) })
    sections.push({
      type: 'items',
      sep: 'dashed',
      header: { label: L.item, value: L.tokenHeader },
      rows,
    })
  }

  if (prefs.showTotal) {
    sections.push({
      type: 'total',
      sep: 'double',
      row: { label: L.total, value: `${formatInt(calcTotal(totals, prefs.totalMode))} ${L.tokens}` },
    })
  }

  if (prefs.showPricing) {
    const priceRows = []
    if (receipt.costUsd === null || receipt.costUsd === undefined || !Number.isFinite(Number(receipt.costUsd))) {
      priceRows.push({ label: prefs.currencyMode === 'cny' ? L.cny : L.usd, value: L.unpriced })
    } else {
      const usd = Number(receipt.costUsd)
      if (prefs.currencyMode !== 'cny') priceRows.push({ label: L.usd, value: `$${usd.toFixed(6)}` })
      if (prefs.currencyMode !== 'usd') priceRows.push({ label: L.cny, value: `¥${(usd * prefs.usdToCny).toFixed(4)}` })
    }
    const meta = []
    if (prefs.showPriceMeta) {
      let mapping = receipt.pricing?.mapping || L.unpricedHint
      if (receipt.pricing?.status === 'partial' && receipt.pricing?.unpriced > 0) {
        mapping += ` · ${receipt.pricing.unpriced} ${locale === 'en' ? 'unpriced' : '项未定价'}`
      }
      meta.push({ label: L.mapping, value: mapping })
      meta.push({ label: L.priceDate, value: receipt.pricing?.priceDate || '—' })
      meta.push({ label: L.priceNote, value: prefs.priceNote })
    }
    if (priceRows.length > 0 || meta.length > 0) {
      sections.push({ type: 'pricing', sep: 'dashed', rows: priceRows, meta })
    }
  }

  if (prefs.showFooter && prefs.footer.trim() !== '') {
    sections.push({ type: 'footer', sep: 'double', text: prefs.footer.trim() })
  }

  return {
    width: prefs.paperWidth,
    title,
    brandLine,
    sessionTitle,
    topRows,
    sections,
    barcode: prefs.showBarcode ? fnvBits(receipt.ticketNo || receipt.id || 'AI') : [],
    fonts: {
      stack: FONT_STACKS[prefs.fontFamily] || FONT_STACKS.mono,
      fontSize: prefs.fontSize,
    },
    colors: {
      paper: prefs.paperColor,
      ink: prefs.inkColor,
      preset: prefs.preset,
    },
    flags: {
      serrated: prefs.serrated,
      shadow: prefs.showShadow,
      grain: prefs.grain,
      tilt: prefs.tilt,
    },
  }
}

export function xmlEscape(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}
