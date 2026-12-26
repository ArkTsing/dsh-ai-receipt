/**
 * AI 小票 — Host half.
 *
 * Watches committed DSH session events, turns actual provider usage into
 * thermal-paper receipts, archives JSON + SVG (PNG is added by the browser
 * half because Canvas owns CJK system fonts), and exposes a small same-origin
 * API for settings, history, manual printing and PNG upload.
 */
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import {
  DEFAULT_PREFERENCES,
  PLUGIN_VERSION,
  buildReceiptView,
  calcTotal,
  deepClone,
  formatCompactDate,
  makeRawReceipt,
  normalizePreferences,
  resolveDshHome,
} from './lib/receipt-core.js'
import { renderReceiptSvg } from './lib/svg-render.js'
import { createPricingCatalog, priceMessage } from './lib/pricing.js'
import { FALLBACK_PRICES } from './lib/fallback-prices.js'

export const name = 'ai-receipt'
export const inject = ['webServer']

const ROUTE = '/api/ai-receipt'
const MAX_BODY_BYTES = 16 * 1024 * 1024
const MAX_LEDGER_ENTRIES = 600
const MAX_CUSTOM_PRICE_ROWS = 60
const MAX_TIMELINE_TASKS = 12
const EXIT_HOOK = Symbol.for('dsh-ai-receipt.exit-hook')
const FALLBACK_DATE = FALLBACK_PRICES.date || '2026-12-25'

const FALLBACK_EXACT = new Map()
const FALLBACK_BY_MODEL = new Map()
for (const [key, rate] of Object.entries(FALLBACK_PRICES.models || {})) {
  FALLBACK_EXACT.set(key.toLowerCase(), { key, rate })
  const slash = key.indexOf('/')
  const model = slash >= 0 ? key.slice(slash + 1).toLowerCase() : key.toLowerCase()
  if (!FALLBACK_BY_MODEL.has(model)) FALLBACK_BY_MODEL.set(model, { key, rate })
}

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0
}

function textOr(value, fallback = '') {
  return typeof value === 'string' && value !== '' ? value : fallback
}

function safeError(error) {
  return error instanceof Error ? error.message : String(error)
}

function httpError(statusCode, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function compactSession(value) {
  return String(value || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 6) || 'session'
}

function dateOnly(timestamp) {
  const d = new Date(timestamp)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function timestampCompact(timestamp) {
  const d = new Date(timestamp)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

function atomicWriteFileSync(target, content) {
  const dir = path.dirname(target)
  fs.mkdirSync(dir, { recursive: true })
  const temp = `${target}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
  fs.writeFileSync(temp, content)
  try {
    fs.renameSync(temp, target)
  } catch {
    fs.copyFileSync(temp, target)
    try { fs.unlinkSync(temp) } catch { /* best-effort temp cleanup */ }
  }
}

const ARCHIVE_FORMATS = Object.freeze({ json: 'json', svg: 'svg', png: 'png' })

/** Archive paths: one subfolder per format under the configured output root. */
function organizedFiles(dir, baseName) {
  const root = path.resolve(dir)
  return {
    dir: root,
    baseName,
    jsonFile: path.join(root, ARCHIVE_FORMATS.json, `${baseName}.json`),
    svgFile: path.join(root, ARCHIVE_FORMATS.svg, `${baseName}.svg`),
    pngFile: path.join(root, ARCHIVE_FORMATS.png, `${baseName}.png`),
  }
}

/**
 * Move one legacy flat archive file into its format folder. Existing
 * destinations win; an identical duplicate at the old path is removed.
 */
function moveArchiveFile(source, target) {
  if (typeof source !== 'string' || source === '') return false
  const from = path.resolve(source)
  const to = path.resolve(target)
  if (from === to) return fs.existsSync(to)
  if (!fs.existsSync(from)) return false
  fs.mkdirSync(path.dirname(to), { recursive: true })
  if (fs.existsSync(to)) {
    let identical = false
    try {
      identical = fs.statSync(from).size === fs.statSync(to).size && fs.readFileSync(from).equals(fs.readFileSync(to))
    } catch { /* conflict is handled below */ }
    if (identical) {
      try { fs.unlinkSync(from) } catch { /* keep source if removal is not permitted */ }
      return true
    }
    return false
  }
  try {
    fs.renameSync(from, to)
  } catch {
    fs.copyFileSync(from, to)
    try { fs.unlinkSync(from) } catch { /* source copy is harmless */ }
  }
  return true
}

function readSessionEvents(session) {
  for (const method of ['snapshotEvents', 'ownEvents']) {
    if (typeof session?.[method] === 'function') {
      try {
        const events = session[method]()
        if (Array.isArray(events)) return events
      } catch {
        /* try the next compatible accessor */
      }
    }
  }
  return Array.isArray(session?.events) ? session.events : []
}

function extractUserText(payload) {
  const message = payload?.message || payload
  const content = message?.content
  if (Array.isArray(content)) {
    for (const block of content) {
      if (block && block.type === 'text' && typeof block.text === 'string') {
        const text = block.text.replace(/\s+/g, ' ').trim()
        if (text !== '' && !text.startsWith('<')) return text
      }
    }
  }
  if (typeof content === 'string') {
    const text = content.replace(/\s+/g, ' ').trim()
    if (text !== '' && !text.startsWith('<')) return text
  }
  return ''
}

function clipTitle(text) {
  const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim())
  if (chars.length === 0) return ''
  return chars.length > 52 ? `${chars.slice(0, 51).join('')}…` : chars.join('')
}

function emptyTurn(turn, time) {
  return {
    turn,
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    reasoning: 0,
    providerTotal: 0,
    contextLatest: 0,
    contextMax: 0,
    contextSum: 0,
    messageCount: 0,
    messages: [],
    provider: '',
    model: 'unknown',
    firstAt: time || 0,
    lastAt: time || 0,
    endedAt: 0,
    endReason: '',
  }
}

function createState(session) {
  const header = session.header && typeof session.header === 'object' ? session.header : {}
  const inherited = finite(Number(session.inheritedEventCount ?? header.inheritedEventCount) || 0)
  return {
    id: String(session.id),
    header: { ...header },
    title: typeof session.title === 'string' ? clipTitle(session.title) : '',
    provider: '',
    model: 'unknown',
    contextWindow: 0,
    turns: new Map(),
    lastTurn: 0,
    lastSeq: inherited - 1,
    lastEventAt: finite(Number(header.createdAt) || 0),
    lastAssistantAt: 0,
  }
}

function ensureTurn(state, turn, time) {
  let current = state.turns.get(turn)
  if (!current) {
    current = emptyTurn(turn, time)
    state.turns.set(turn, current)
  }
  return current
}

function ingestEvent(state, event) {
  if (!event || typeof event !== 'object') return
  const data = event.data && typeof event.data === 'object' ? event.data : {}
  const time = finite(Number(event.time) || 0)
  if (time > state.lastEventAt) state.lastEventAt = time

  if (event.type === 'session/title') {
    const title = textOr(data.title, textOr(data.text, ''))
    if (title.trim() !== '') state.title = clipTitle(title)
    return
  }

  if (event.type === 'model/selection') {
    if (typeof data.provider === 'string') state.provider = data.provider
    if (typeof data.model === 'string') state.model = data.model
    return
  }

  if (event.type === 'request/header') {
    const config = data.header?.config || data.config
    if (config && typeof config === 'object') {
      if (typeof config.provider === 'string') state.provider = config.provider
      if (typeof config.model === 'string') state.model = config.model
    }
    return
  }

  if (event.type === 'request/context') {
    if (typeof data.provider === 'string') state.provider = data.provider
    if (typeof data.model === 'string') state.model = data.model
    if (finite(Number(data.contextWindow))) state.contextWindow = Number(data.contextWindow)
    return
  }

  if (event.type === 'user/message') {
    if (state.title === '') {
      const title = extractUserText(data)
      if (title !== '') state.title = clipTitle(title)
    }
    return
  }

  if (event.type === 'turn/start') {
    const turn = Number(data.turn)
    if (Number.isFinite(turn) && turn > 0) {
      const current = ensureTurn(state, turn, time)
      if (time > 0 && (current.firstAt === 0 || time < current.firstAt)) current.firstAt = time
      state.lastTurn = Math.max(state.lastTurn, turn)
    }
    return
  }

  if (event.type === 'turn/end') {
    const turn = Number(data.turn)
    if (Number.isFinite(turn)) {
      state.lastTurn = Math.max(state.lastTurn, turn)
      const current = state.turns.get(turn)
      if (current) {
        current.endedAt = Math.max(current.endedAt || 0, time || current.lastAt || 0)
        if (current.firstAt === 0) current.firstAt = current.endedAt
        current.endReason = textOr(data.reason?.kind, textOr(data.reason, ''))
      }
    }
    return
  }

  if (event.type !== 'assistant/message') return
  const usage = data.usage
  if (!usage || typeof usage !== 'object') return

  const input = finite(Number(usage.inputTokens))
  const output = finite(Number(usage.outputTokens))
  const cacheRead = finite(Number(usage.cacheReadTokens))
  const cacheWrite = finite(Number(usage.cacheWriteTokens))
  const reasoning = finite(Number(usage.reasoningTokens))
  const reportedTotal = finite(Number(usage.totalTokens))
  const providerTotal = reportedTotal > 0 ? reportedTotal : input + output + cacheRead + cacheWrite
  if (input + output + cacheRead + cacheWrite + providerTotal <= 0) return

  const source = data.message?.source || {}
  const provider = textOr(source.provider, state.provider)
  const model = textOr(source.model, state.model) || 'unknown'
  const rawTurn = Number(data.turn)
  const turn = Number.isFinite(rawTurn) && rawTurn > 0 ? rawTurn : Math.max(1, state.lastTurn + 1)
  const turnState = ensureTurn(state, turn, time)
  const context = input + cacheRead + cacheWrite

  turnState.input += input
  turnState.output += output
  turnState.cacheRead += cacheRead
  turnState.cacheWrite += cacheWrite
  turnState.reasoning += reasoning
  turnState.providerTotal += providerTotal
  turnState.contextLatest = context
  turnState.contextMax = Math.max(turnState.contextMax, context)
  turnState.contextSum += context
  turnState.messageCount += 1
  turnState.provider = provider || turnState.provider
  turnState.model = model
  if (turnState.firstAt === 0 && time > 0) turnState.firstAt = time
  turnState.lastAt = time || turnState.lastAt
  turnState.messages.push({
    time: time || Date.now(),
    provider,
    model,
    input,
    output,
    cacheRead,
    cacheWrite,
    total: providerTotal,
  })
  state.provider = provider || state.provider
  state.model = model
  state.lastTurn = Math.max(state.lastTurn, turn)
  state.lastAssistantAt = Math.max(state.lastAssistantAt, time || 0)
}

function seedState(session) {
  const state = createState(session)
  const events = readSessionEvents(session)
  const inherited = Math.max(0, Number(session.inheritedEventCount ?? session.header?.inheritedEventCount) || 0)
  for (const event of events) {
    if (!event || typeof event !== 'object') continue
    const seq = Number(event.seq)
    if (Number.isFinite(seq) && seq < inherited) continue
    ingestEvent(state, event)
    if (Number.isFinite(seq)) state.lastSeq = Math.max(state.lastSeq, seq)
  }
  return state
}

function aggregateTurns(state, scope, requestedTurn) {
  let turns = []
  if (scope === 'session') {
    turns = [...state.turns.values()].filter((turn) => turn.messageCount > 0).sort((a, b) => a.turn - b.turn)
  } else {
    let turn = Number(requestedTurn)
    if (!Number.isFinite(turn) || turn <= 0) {
      const candidates = [...state.turns.values()].filter((item) => item.messageCount > 0)
      candidates.sort((a, b) => (b.turn - a.turn) || (b.lastAt - a.lastAt))
      turn = candidates[0]?.turn
    }
    const found = state.turns.get(turn)
    if (found && found.messageCount > 0) turns = [found]
  }
  if (turns.length === 0) return null

  const totals = {
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    reasoning: 0,
    providerTotal: 0,
    contextLatest: 0,
    contextMax: 0,
    contextSum: 0,
  }
  const messages = []
  let messageCount = 0
  let contextWindow = 0
  let provider = ''
  let model = 'unknown'
  let latestAt = -1
  for (const turn of turns) {
    totals.input += turn.input
    totals.output += turn.output
    totals.cacheRead += turn.cacheRead
    totals.cacheWrite += turn.cacheWrite
    totals.reasoning += turn.reasoning
    totals.providerTotal += turn.providerTotal
    totals.contextMax = Math.max(totals.contextMax, turn.contextMax)
    totals.contextSum += turn.contextSum
    messageCount += turn.messageCount
    messages.push(...turn.messages)
    if (turn.lastAt >= latestAt) {
      latestAt = turn.lastAt
      totals.contextLatest = turn.contextLatest
      provider = turn.provider || provider
      model = turn.model || model
    }
  }
  contextWindow = state.contextWindow || 0
  const tasks = turns
    .map((turn) => {
      const start = turn.firstAt || turn.lastAt || turn.endedAt || 0
      const end = Math.max(start, turn.endedAt || turn.lastAt || start)
      return {
        turn: turn.turn,
        start,
        end,
        input: turn.input,
        output: turn.output,
        messageCount: turn.messageCount,
      }
    })
    .filter((task) => task.start > 0)
  const rangeStart = tasks.length > 0 ? Math.min(...tasks.map((task) => task.start)) : 0
  const rangeEnd = tasks.length > 0 ? Math.max(...tasks.map((task) => task.end)) : 0
  return {
    turns,
    totals,
    messages,
    messageCount,
    turnCount: turns.length,
    turn: scope === 'session' ? 0 : turns[0].turn,
    provider: provider || state.provider || '',
    model: model || state.model || 'unknown',
    contextWindow,
    tasks,
    rangeStart,
    rangeEnd,
  }
}

function matchCustomPrice(entries, provider, model) {
  const p = String(provider || '').toLowerCase()
  const m = String(model || '').toLowerCase()
  for (const entry of entries || []) {
    if (!entry || typeof entry.model !== 'string' || entry.model === '') continue
    if (entry.provider && entry.provider.toLowerCase() !== p) continue
    const needle = entry.model.toLowerCase()
    if (m === needle || m.endsWith(`/${needle}`) || m.includes(needle)) return entry
  }
  return null
}

function lookupFallbackPrice(provider, model) {
  const p = String(provider || '').toLowerCase()
  const m = String(model || '').toLowerCase()
  const candidates = [
    `${p}/${m}`,
    `${p}/${m.replace(/^[^/]+\//, '')}`,
  ]
  for (const key of candidates) {
    const hit = FALLBACK_EXACT.get(key)
    if (hit) return { ...hit, label: `内置参考价 · ${hit.key}` }
  }
  const generic = FALLBACK_BY_MODEL.get(m.replace(/^[^/]+\//, ''))
  if (generic) return { ...generic, label: `内置参考价 · ${generic.key}` }
  return null
}

function costWithRates(rate, message) {
  return (
    finite(message.input) * finite(rate.input) +
    finite(message.output) * finite(rate.output) +
    finite(message.cacheRead) * finite(rate.cacheRead) +
    finite(message.cacheWrite) * finite(rate.cacheWrite)
  ) / 1e6
}

function computePricingWithSnapshot(messages, preferences, snapshot) {
  let totalUsd = 0
  let priced = 0
  let unpriced = 0
  let customCount = 0
  let onlineCount = 0
  let fallbackCount = 0
  const mappings = []
  const mappingSet = new Set()
  const addMapping = (name) => {
    if (!name || mappingSet.has(name)) return
    mappingSet.add(name)
    mappings.push(name)
  }
  const catalog = snapshot?.book ? snapshot : null

  for (const message of messages) {
    const custom = matchCustomPrice(preferences.customPrices, message.provider, message.model)
    if (custom) {
      totalUsd += costWithRates(custom, message)
      priced += 1
      customCount += 1
      addMapping(custom.name ? `自定义 · ${custom.name}` : `自定义 · ${custom.model}`)
      continue
    }

    if (catalog) {
      const result = priceMessage(message, catalog)
      if (result.priced) {
        const breakdown = result.breakdown || {}
        totalUsd += finite(breakdown.input) + finite(breakdown.cacheRead) + finite(breakdown.cacheWrite) + finite(breakdown.output)
        priced += 1
        onlineCount += 1
        const face = result.face || {}
        const providerTag = textOr(face.pid, textOr(message.provider, 'provider'))
        const modelTag = textOr(face.mid, textOr(message.model, 'unknown'))
        addMapping(`${providerTag}/${modelTag}`)
        continue
      }
    }

    const fallback = lookupFallbackPrice(message.provider, message.model)
    if (fallback) {
      totalUsd += costWithRates(fallback.rate, message)
      priced += 1
      fallbackCount += 1
      addMapping(fallback.label)
      continue
    }
    unpriced += 1
  }

  let mapping = mappings.slice(0, 2).join(' · ')
  if (mappings.length > 2) mapping += ` +${mappings.length - 2}`
  const status = unpriced === 0 ? (priced > 0 ? 'complete' : 'unavailable') : (priced > 0 ? 'partial' : 'unavailable')
  const sources = []
  if (onlineCount > 0) sources.push('models.dev')
  if (fallbackCount > 0) sources.push('builtin')
  if (customCount > 0) sources.push('custom')
  let priceDate = ''
  if (onlineCount > 0) priceDate = dateOnly(snapshot?.fetchedAt || Date.now())
  else if (fallbackCount > 0) priceDate = FALLBACK_DATE
  else if (customCount > 0) priceDate = '自定义'
  if (onlineCount > 0 && (fallbackCount > 0 || customCount > 0)) priceDate += '（混合）'

  return {
    costUsd: priced > 0 ? totalUsd : null,
    pricing: {
      status,
      mapping,
      priceDate,
      source: sources.join('+'),
      priced,
      unpriced,
    },
  }
}

function makeSignature(state, raw) {
  const t = raw.totals
  return [
    state.id,
    raw.scope,
    raw.trigger,
    raw.turn,
    Math.round(t.input),
    Math.round(t.output),
    Math.round(t.cacheRead),
    Math.round(t.cacheWrite),
    Math.round(t.providerTotal),
    raw.messageCount,
    raw.turnCount,
  ].join(':')
}

/**
 * Construct a self-contained runtime. Tests can pass `ctx` stubs and temp
 * directories; `apply` uses it against the live Host context.
 */
export function createReceiptRuntime(ctx, options = {}) {
  const dataDir = path.resolve(options.dataDir || path.join(resolveDshHome(), 'ai-receipt'))
  const fallbackDir = path.join(dataDir, 'receipts')
  const settingsFile = path.join(dataDir, 'settings.json')
  const ledgerFile = path.join(dataDir, 'ledger.json')
  fs.mkdirSync(dataDir, { recursive: true })
  fs.mkdirSync(fallbackDir, { recursive: true })

  let prefs = normalizePreferences({}, { defaultOutputDir: fallbackDir })
  try {
    if (fs.existsSync(settingsFile)) {
      const stored = JSON.parse(fs.readFileSync(settingsFile, 'utf8'))
      prefs = normalizePreferences(stored, { defaultOutputDir: fallbackDir })
      if (JSON.stringify(stored) !== JSON.stringify(prefs)) {
        atomicWriteFileSync(settingsFile, JSON.stringify(prefs, null, 2))
      }
    } else {
      atomicWriteFileSync(settingsFile, JSON.stringify(prefs, null, 2))
    }
  } catch (error) {
    warn(`settings read failed: ${safeError(error)}`)
  }

  let ledger = []
  let rev = 0
  let settingsRev = 1
  try {
    if (fs.existsSync(ledgerFile)) {
      const stored = JSON.parse(fs.readFileSync(ledgerFile, 'utf8'))
      ledger = Array.isArray(stored) ? stored : Array.isArray(stored?.entries) ? stored.entries : []
      if (!Array.isArray(stored)) rev = ledger.reduce((max, entry) => Math.max(max, Number(entry?.rev) || 0), 0)
      else rev = ledger.reduce((max, entry) => Math.max(max, Number(entry?.rev) || 0), 0)
      if (!Array.isArray(stored)) { /* legacy array is normalized on next write */ }
      else if (Number.isFinite(Number(stored.rev))) rev = Math.max(rev, Number(stored.rev))
    }
  } catch (error) {
    ledger = []
    warn(`ledger read failed: ${safeError(error)}`)
  }
  ledger = ledger.filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string')

  const receiptCache = new Map()
  const sessions = new Map()
  const queues = new Map()
  const autoKeys = new Set()
  const pending = new Set()
  const disposers = []
  let disposed = false
  let exitFinalized = false
  let settingsSaveCount = 0

  const catalog = createPricingCatalog({
    fetchImpl: options.fetchImpl,
    timeoutMs: options.catalogTimeoutMs ?? 4500,
    failureBackoffMs: options.failureBackoffMs ?? 30000,
  })
  void catalog.read().catch(() => {})

  function warn(message) {
    try {
      if (ctx?.logger?.warn) ctx.logger.warn(`ai-receipt: ${message}`)
      else console.warn(`ai-receipt: ${message}`)
    } catch { /* logging must never break receipt generation */ }
  }

  function info(message) {
    try {
      if (ctx?.logger?.info) ctx.logger.info(`ai-receipt: ${message}`)
    } catch { /* optional logging */ }
  }

  function persistLedger(entries = ledger) {
    try {
      atomicWriteFileSync(ledgerFile, JSON.stringify({ version: 1, rev, entries }, null, 2))
    } catch (error) {
      warn(`ledger write failed: ${safeError(error)}`)
    }
  }

  function persistPrefs() {
    try {
      atomicWriteFileSync(settingsFile, JSON.stringify(prefs, null, 2))
    } catch (error) {
      warn(`settings write failed: ${safeError(error)}`)
    }
  }

  /**
   * 1.2.0 archive layout: `<output>/{json,svg,png}/<name>.<ext>`.
   * Move legacy flat files referenced by the ledger, then rewrite file paths
   * in both the ledger and each receipt JSON. Safe to run repeatedly.
   */
  function normalizeArchiveLayout() {
    let changed = false
    for (const entry of ledger) {
      const oldFiles = entry.files && typeof entry.files === 'object' ? entry.files : {}
      const dirCandidate = entry.dir || oldFiles.dir
        || (typeof entry.jsonFile === 'string' && entry.jsonFile !== '' ? path.dirname(entry.jsonFile) : '')
      let baseName = entry.baseName || oldFiles.baseName || ''
      if (baseName === '' && typeof entry.jsonFile === 'string' && entry.jsonFile !== '') {
        baseName = path.basename(entry.jsonFile, '.json')
      }
      if (dirCandidate === '' || baseName === '') continue
      const target = organizedFiles(dirCandidate, baseName)

      const move = (candidates, destination) => {
        let found = false
        for (const source of new Set(candidates.filter((value) => typeof value === 'string' && value !== ''))) {
          try {
            if (path.resolve(source) === path.resolve(destination)) {
              if (fs.existsSync(destination)) found = true
              continue
            }
            if (moveArchiveFile(source, destination)) found = true
          } catch (error) {
            warn(`archive migration failed (${source} -> ${destination}): ${safeError(error)}`)
          }
        }
        return found
      }
      move([entry.jsonFile, oldFiles.jsonFile, path.join(target.dir, `${baseName}.json`)], target.jsonFile)
      move([entry.svgFile, oldFiles.svgFile, path.join(target.dir, `${baseName}.svg`)], target.svgFile)
      move([entry.pngFile, oldFiles.pngFile, path.join(target.dir, `${baseName}.png`)], target.pngFile)

      const files = {
        ...oldFiles,
        dir: target.dir,
        baseName,
        jsonFile: target.jsonFile,
        svgFile: target.svgFile,
        pngFile: fs.existsSync(target.pngFile) ? target.pngFile : '',
        pngExpected: target.pngFile,
      }
      const entryDiffers = entry.dir !== files.dir || entry.baseName !== baseName
        || entry.jsonFile !== files.jsonFile || entry.svgFile !== files.svgFile
        || entry.pngFile !== files.pngFile
        || ['dir', 'baseName', 'jsonFile', 'svgFile', 'pngFile', 'pngExpected'].some((key) => oldFiles[key] !== files[key])
      if (entryDiffers) changed = true
      entry.dir = files.dir
      entry.baseName = baseName
      entry.jsonFile = files.jsonFile
      entry.svgFile = files.svgFile
      entry.pngFile = files.pngFile
      entry.files = files

      if (fs.existsSync(target.jsonFile)) {
        try {
          const raw = JSON.parse(fs.readFileSync(target.jsonFile, 'utf8'))
          if (raw && typeof raw === 'object' && raw.id === entry.id) {
            const previous = raw.files && typeof raw.files === 'object' ? raw.files : {}
            const stale = ['dir', 'baseName', 'jsonFile', 'svgFile', 'pngFile', 'pngExpected'].some((key) => previous[key] !== files[key])
            if (stale) {
              raw.files = { ...previous, ...files }
              atomicWriteFileSync(target.jsonFile, JSON.stringify(raw, null, 2))
            }
          }
        } catch (error) {
          warn(`receipt metadata migration failed (${entry.id}): ${safeError(error)}`)
        }
      }
    }
    if (changed) persistLedger()
  }

  function chooseOutputDir(current) {
    const wanted = current.outputDir || fallbackDir
    try {
      fs.mkdirSync(wanted, { recursive: true })
      fs.accessSync(wanted, fs.constants.W_OK)
      return wanted
    } catch (error) {
      warn(`output directory unavailable, using fallback: ${safeError(error)}`)
      fs.mkdirSync(fallbackDir, { recursive: true })
      return fallbackDir
    }
  }

  function loadReceipt(id) {
    if (receiptCache.has(id)) return receiptCache.get(id)
    const entry = ledger.find((item) => item.id === id)
    if (!entry) return undefined
    const file = entry.jsonFile || entry.files?.jsonFile
    try {
      if (!file || !fs.existsSync(file)) return undefined
      const receipt = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (!receipt || receipt.id !== id) return undefined
      receiptCache.set(id, receipt)
      return receipt
    } catch (error) {
      warn(`receipt read failed (${id}): ${safeError(error)}`)
      return undefined
    }
  }

  function makeBaseName(raw, current) {
    const payload = {
      date: timestampCompact(raw.generatedAt),
      session: compactSession(raw.sessionId),
      scope: raw.scope,
      turn: String(raw.turn || 0),
      kind: raw.trigger === 'exit' ? 'exit' : raw.trigger === 'session-end' ? 'end' : raw.trigger,
      ticket: raw.ticketNo,
      id: raw.id,
    }
    let name = String(current.filenamePattern || DEFAULT_PREFERENCES.filenamePattern)
    for (const [key, value] of Object.entries(payload)) name = name.replaceAll(`{${key}}`, value)
    name = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/\s+/g, '_').replace(/^\.+|[. ]+$/g, '').slice(0, 140)
    if (name === '') name = `${payload.date}_${payload.session}_${payload.scope}`
    const dir = chooseOutputDir(current)
    let candidate = name
    let counter = 2
    while (fs.existsSync(organizedFiles(dir, candidate).jsonFile) || ledger.some((entry) => entry.baseName === candidate && entry.dir === dir)) {
      candidate = `${name}_${counter}`
      counter += 1
    }
    return { dir, baseName: candidate }
  }

  function writeReceiptFiles(raw, current) {
    const { dir, baseName } = makeBaseName(raw, current)
    const target = organizedFiles(dir, baseName)
    raw.files = {
      dir: target.dir,
      baseName: target.baseName,
      jsonFile: target.jsonFile,
      svgFile: target.svgFile,
      pngFile: '',
      pngExpected: target.pngFile,
    }
    const svg = renderReceiptSvg(raw, current)
    fs.mkdirSync(path.dirname(target.jsonFile), { recursive: true })
    fs.mkdirSync(path.dirname(target.svgFile), { recursive: true })
    fs.writeFileSync(target.jsonFile, JSON.stringify(raw, null, 2), 'utf8')
    fs.writeFileSync(target.svgFile, svg, 'utf8')
    return raw.files
  }

  function addArchivedReceipt(raw, state, current) {
    rev += 1
    raw.rev = rev
    raw.signature = makeSignature(state, raw)
    raw.files.pngExpected = raw.files.pngExpected || organizedFiles(raw.files.dir, raw.files.baseName).pngFile
    const entry = {
      id: raw.id,
      rev: raw.rev,
      sessionId: raw.sessionId,
      sessionTitle: raw.sessionTitle,
      provider: raw.provider,
      model: raw.model,
      scope: raw.scope,
      trigger: raw.trigger,
      turn: raw.turn,
      turnCount: raw.turnCount,
      messageCount: raw.messageCount,
      generatedAt: raw.generatedAt,
      ticketNo: raw.ticketNo,
      totals: raw.totals,
      costUsd: raw.costUsd,
      pricing: raw.pricing,
      signature: raw.signature,
      dir: raw.files.dir,
      baseName: raw.files.baseName,
      jsonFile: raw.files.jsonFile,
      svgFile: raw.files.svgFile,
      pngFile: raw.files.pngFile || '',
      files: raw.files,
    }
    ledger.push(entry)
    ledger.sort((a, b) => (Number(a.rev) || 0) - (Number(b.rev) || 0))
    while (ledger.length > MAX_LEDGER_ENTRIES) ledger.shift()
    receiptCache.set(raw.id, raw)
    if (receiptCache.size > 160) {
      const oldest = receiptCache.keys().next().value
      if (oldest !== undefined) receiptCache.delete(oldest)
    }
    try {
      atomicWriteFileSync(raw.files.jsonFile, JSON.stringify(raw, null, 2))
    } catch (error) {
      warn(`receipt JSON update failed: ${safeError(error)}`)
    }
    persistLedger()
    persistPrefs()
    void current
    return raw
  }

  function buildRawFor(state, { scope, turn, trigger, now, ticketNoMode = 'session' }) {
    const aggregate = aggregateTurns(state, scope, turn)
    if (!aggregate) return null
    const tasks = aggregate.tasks.slice(-MAX_TIMELINE_TASKS)
    const raw = makeRawReceipt({
      sessionId: state.id,
      sessionTitle: state.title,
      header: state.header,
      provider: aggregate.provider,
      model: aggregate.model,
      contextWindow: aggregate.contextWindow,
      turn: aggregate.turn,
      turnCount: aggregate.turnCount,
      scope: scope === 'session' ? 'session' : 'turn',
      trigger,
      now,
      totals: aggregate.totals,
      messageCount: aggregate.messageCount,
      seed: `${aggregate.totals.providerTotal}:${aggregate.messageCount}`,
      ticketNoMode,
      rangeStart: aggregate.rangeStart || state.lastEventAt || now,
      rangeEnd: aggregate.rangeEnd || now,
      tasks,
      tasksOmitted: Math.max(0, aggregate.tasks.length - tasks.length),
    })
    return { raw, aggregate }
  }

  function getCatalogSnapshotSync() {
    return catalog.snapshot()
  }

  async function getCatalogSnapshotQuick() {
    const immediate = catalog.snapshot()
    if (immediate.book) return immediate
    let timer
    try {
      await Promise.race([
        catalog.read({ force: false }).then(() => undefined),
        new Promise((resolve) => {
          timer = setTimeout(resolve, options.catalogWaitMs ?? 2600)
        }),
      ])
    } catch {
      /* unavailable catalog falls back to builtin/custom rates */
    } finally {
      if (timer) clearTimeout(timer)
    }
    return catalog.snapshot()
  }

  async function generateForState(state, request) {
    const current = deepClone(prefs)
    const trigger = request.trigger || 'manual'
    const scope = request.scope === 'session' ? 'session' : 'turn'
    const now = Number(request.now) || Date.now()
    const built = buildRawFor(state, { scope, turn: request.turn, trigger, now, ticketNoMode: current.ticketNoMode })
    if (!built) return null
    const autoKey = trigger === 'manual' ? null : `${state.id}:${trigger}:${scope}:${request.turn || 0}:${built.raw.totals.providerTotal}:${built.raw.messageCount}`
    if (autoKey) {
      if (autoKeys.has(autoKey)) return null
      autoKeys.add(autoKey)
      if (autoKeys.size > 800) autoKeys.delete(autoKeys.values().next().value)
    }
    if (trigger === 'exit') {
      const signature = makeSignature(state, built.raw)
      const existing = ledger.find((entry) => entry.trigger === 'exit' && entry.signature === signature)
      if (existing) return loadReceipt(existing.id) || null
    }
    const snapshot = await getCatalogSnapshotQuick()
    if (disposed) return null
    const priced = computePricingWithSnapshot(built.aggregate.messages, current, snapshot)
    built.raw.costUsd = priced.costUsd
    built.raw.pricing = priced.pricing
    writeReceiptFiles(built.raw, current)
    return addArchivedReceipt(built.raw, state, current)
  }

  function generateForStateSync(state, request) {
    const current = deepClone(prefs)
    const trigger = request.trigger || 'exit'
    const scope = request.scope === 'session' ? 'session' : 'turn'
    const now = Number(request.now) || Date.now()
    const built = buildRawFor(state, { scope, turn: request.turn, trigger, now, ticketNoMode: current.ticketNoMode })
    if (!built) return null
    if (trigger === 'exit') {
      const signature = makeSignature(state, built.raw)
      const existing = ledger.find((entry) => entry.trigger === 'exit' && entry.signature === signature)
      if (existing) return loadReceipt(existing.id) || null
    }
    const snapshot = getCatalogSnapshotSync()
    const priced = computePricingWithSnapshot(built.aggregate.messages, current, snapshot)
    built.raw.costUsd = priced.costUsd
    built.raw.pricing = priced.pricing
    try {
      writeReceiptFiles(built.raw, current)
      return addArchivedReceipt(built.raw, state, current)
    } catch (error) {
      warn(`synchronous receipt write failed: ${safeError(error)}`)
      return null
    }
  }

  function enqueue(state, request) {
    const run = async () => {
      try {
        return await generateForState(state, request)
      } catch (error) {
        warn(`receipt generation failed (${state.id}): ${safeError(error)}`)
        return null
      }
    }
    const tail = queues.get(state.id) || Promise.resolve()
    const chained = tail.catch(() => undefined).then(run)
    queues.set(state.id, chained)
    const tracked = chained.finally(() => {
      pending.delete(tracked)
      if (queues.get(state.id) === chained) queues.delete(state.id)
    })
    pending.add(tracked)
    return tracked
  }

  function ensureState(session) {
    const id = String(session?.id || '')
    if (id === '') return null
    let state = sessions.get(id)
    if (!state) {
      try {
        state = seedState(session)
      } catch (error) {
        warn(`session seed failed (${id}): ${safeError(error)}`)
        state = createState(session)
      }
      sessions.set(id, state)
    }
    return state
  }

  function onSessionEvent(session, event) {
    if (disposed) return
    try {
      const state = ensureState(session)
      if (!state || !event) return
      const seq = Number(event.seq)
      if (Number.isFinite(seq) && seq > state.lastSeq) {
        ingestEvent(state, event)
        state.lastSeq = seq
      }
      if (event.type !== 'turn/end') return
      if (!prefs.enabled || !prefs.autoTurn) return
      if (prefs.skipSubagents && state.header.origin === 'subagent') return
      const turn = Number(event.data?.turn)
      const turnState = state.turns.get(turn)
      if (!turnState || turnState.messageCount === 0) return
      const scope = prefs.scope === 'session' ? 'session' : 'turn'
      void enqueue(state, { scope, turn, trigger: 'turn', now: Number(event.time) || Date.now() })
    } catch (error) {
      warn(`session event handling failed: ${safeError(error)}`)
    }
  }

  function onSessionDisposed(session) {
    if (disposed) return
    try {
      const id = String(session?.id || '')
      const state = sessions.get(id)
      if (!state) return
      if (prefs.enabled && prefs.autoSessionEnd && !(prefs.skipSubagents && state.header.origin === 'subagent')) {
        void enqueue(state, { scope: 'session', trigger: 'session-end', now: Date.now() })
      }
      sessions.delete(id)
    } catch (error) {
      warn(`session disposal handling failed: ${safeError(error)}`)
    }
  }

  if (typeof ctx?.on === 'function') {
    try {
      const offEvent = ctx.on('session/event', onSessionEvent)
      if (typeof offEvent === 'function') disposers.push(offEvent)
      const offDisposed = ctx.on('session/disposed', onSessionDisposed)
      if (typeof offDisposed === 'function') disposers.push(offDisposed)
    } catch (error) {
      warn(`event hook registration failed: ${safeError(error)}`)
    }
  }

  try {
    const live = ctx?.get?.('sessions')
    if (live && typeof live.list === 'function') {
      for (const session of live.list()) ensureState(session)
    }
  } catch (error) {
    warn(`initial session seed failed: ${safeError(error)}`)
  }

  function finalizeExitSync(reason = 'exit') {
    if (exitFinalized) return
    exitFinalized = true
    if (!prefs.enabled || !prefs.autoExit) return
    const now = Date.now()
    const targets = new Map(sessions)
    try {
      const live = ctx?.get?.('sessions')
      if (live && typeof live.list === 'function') {
        for (const session of live.list()) {
          const state = ensureState(session)
          if (state) targets.set(state.id, state)
        }
      }
    } catch { /* use the states we already have */ }
    for (const state of targets.values()) {
      if (state.turns.size === 0) continue
      if (prefs.skipSubagents && state.header.origin === 'subagent') continue
      const scope = prefs.exitScope === 'turn' ? 'turn' : 'session'
      const turn = scope === 'turn' ? (state.lastTurn || undefined) : undefined
      generateForStateSync(state, { scope, turn, trigger: 'exit', now })
    }
    info(`exit receipts settled (${reason})`)
  }

  // A single process-level exit hook survives plugin reloads while only the
  // currently active runtime owns receipt writing.
  const hook = globalThis[EXIT_HOOK] || (globalThis[EXIT_HOOK] = { current: null, installed: false })
  if (!hook.installed) {
    hook.installed = true
    process.on('exit', () => {
      try { hook.current?.finalizeExitSync('process-exit') } catch { /* never block process exit */ }
    })
  }

  function getSessionState(sessionId) {
    const id = String(sessionId || '')
    if (id === '') return undefined
    let state = sessions.get(id)
    if (state) return state
    try {
      const live = ctx?.get?.('sessions')
      const session = live && typeof live.get === 'function' ? live.get(id) : undefined
      if (session) state = ensureState(session)
    } catch { /* ignore optional live lookup */ }
    return state
  }

  function listEntries() {
    return [...ledger]
      .sort((a, b) => (Number(b.rev) || 0) - (Number(a.rev) || 0))
      .map((entry) => ({
        id: entry.id,
        rev: entry.rev,
        sessionId: entry.sessionId,
        sessionTitle: entry.sessionTitle,
        provider: entry.provider,
        model: entry.model,
        scope: entry.scope,
        trigger: entry.trigger,
        turn: entry.turn,
        turnCount: entry.turnCount,
        messageCount: entry.messageCount,
        generatedAt: entry.generatedAt,
        ticketNo: entry.ticketNo,
        totals: entry.totals,
        costUsd: entry.costUsd,
        pricing: entry.pricing,
        dir: entry.dir,
        baseName: entry.baseName,
        jsonFile: entry.jsonFile,
        svgFile: entry.svgFile,
        pngFile: entry.pngFile || '',
        files: entry.files || {
          dir: entry.dir,
          baseName: entry.baseName,
          jsonFile: entry.jsonFile,
          svgFile: entry.svgFile,
          pngFile: entry.pngFile || '',
        },
        hasPng: Boolean(entry.pngFile && fs.existsSync(entry.pngFile)),
      }))
  }

  function settingsPayload() {
    const snap = catalog.snapshot()
    return {
      settings: deepClone(prefs),
      defaults: normalizePreferences({}, { defaultOutputDir: fallbackDir }),
      dataDir,
      fallbackDir,
      settingsRev,
      pricingMeta: {
        source: snap.source,
        fetchedAt: snap.fetchedAt,
        stale: Boolean(snap.stale),
        available: Boolean(snap.book),
        fallbackDate: FALLBACK_DATE,
      },
    }
  }

  async function readJsonBody(req) {
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += buffer.length
      if (size > MAX_BODY_BYTES) throw httpError(413, '请求体过大')
      chunks.push(buffer)
    }
    if (size === 0) return {}
    try {
      const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      throw httpError(400, '请求体不是有效 JSON')
    }
  }

  function sendJson(res, statusCode, body) {
    const payload = Buffer.from(JSON.stringify(body), 'utf8')
    res.writeHead(statusCode, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'content-length': payload.length,
    })
    res.end(payload)
  }

  async function handleRequest(req, res) {
    try {
      const url = new URL(req.url || '/', 'http://ai-receipt.local')
      const rawPath = url.pathname.startsWith(ROUTE) ? url.pathname.slice(ROUTE.length) : ''
      const sub = rawPath.replace(/\/+$/g, '') || '/'
      const method = String(req.method || 'GET').toUpperCase()

      if (sub === '/' || sub === '') {
        return sendJson(res, 200, { ok: true, name, version: PLUGIN_VERSION, dataDir })
      }

      if (sub === '/settings' && method === 'GET') {
        return sendJson(res, 200, { ok: true, ...settingsPayload() })
      }

      if (sub === '/settings' && method === 'PUT') {
        const body = await readJsonBody(req)
        const input = body.preferences ?? body.settings ?? body
        const next = normalizePreferences(input, { defaultOutputDir: fallbackDir })
        prefs = next
        settingsRev += 1
        settingsSaveCount += 1
        persistPrefs()
        return sendJson(res, 200, { ok: true, ...settingsPayload() })
      }

      if (sub === '/settings/reset' && method === 'POST') {
        prefs = normalizePreferences({}, { defaultOutputDir: fallbackDir })
        settingsRev += 1
        persistPrefs()
        return sendJson(res, 200, { ok: true, ...settingsPayload() })
      }

      if (sub === '/poll' && method === 'GET') {
        const afterRaw = url.searchParams.get('after')
        const receipts = []
        if (afterRaw !== null && afterRaw !== '') {
          const after = Number(afterRaw)
          if (Number.isFinite(after) && after >= 0 && after <= rev) {
            const newEntries = ledger
              .filter((entry) => (Number(entry.rev) || 0) > after)
              .sort((a, b) => (Number(a.rev) || 0) - (Number(b.rev) || 0))
              .slice(-8)
            for (const entry of newEntries) {
              const receipt = loadReceipt(entry.id)
              if (receipt) receipts.push(receipt)
            }
          }
        }
        return sendJson(res, 200, {
          ok: true,
          cursor: rev,
          receipts,
          settings: deepClone(prefs),
          settingsRev,
        })
      }

      if (sub === '/list' && method === 'GET') {
        const limitRaw = Number(url.searchParams.get('limit'))
        const limit = Number.isFinite(limitRaw) ? Math.min(200, Math.max(1, Math.trunc(limitRaw))) : 60
        const entries = listEntries()
        return sendJson(res, 200, { ok: true, entries: entries.slice(0, limit), total: ledger.length })
      }

      if (sub === '/receipt' && method === 'GET') {
        const id = url.searchParams.get('id') || ''
        const receipt = loadReceipt(id)
        if (!receipt) throw httpError(404, '小票不存在或文件已被移除')
        return sendJson(res, 200, { ok: true, receipt })
      }

      if (sub === '/generate' && method === 'POST') {
        const body = await readJsonBody(req)
        const sessionId = String(body.sessionId || '')
        if (sessionId === '') throw httpError(400, '缺少 sessionId')
        const state = getSessionState(sessionId)
        if (!state) throw httpError(404, '当前会话不在运行中，无法生成小票')
        const scope = body.scope === 'session' || body.scope === 'turn' ? body.scope : (prefs.scope === 'session' ? 'session' : 'turn')
        let turn = Number(body.turn)
        if (!Number.isFinite(turn) || turn <= 0) turn = state.lastTurn || undefined
        const receipt = await generateForState(state, { scope, turn, trigger: 'manual', now: Date.now() })
        if (!receipt) throw httpError(400, '当前会话还没有可结账的 Token 用量')
        return sendJson(res, 200, { ok: true, receipt, cursor: rev })
      }

      if (sub === '/png' && method === 'POST') {
        const body = await readJsonBody(req)
        const id = String(body.id || '')
        if (!/^[a-zA-Z0-9_-]{4,120}$/.test(id)) throw httpError(400, '小票编号无效')
        const receipt = loadReceipt(id)
        if (!receipt) throw httpError(404, '小票不存在')
        const raw = String(body.data || '')
        const base64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw
        if (!/^[A-Za-z0-9+/=\r\n]+$/.test(base64)) throw httpError(400, 'PNG 数据格式无效')
        const bytes = Buffer.from(base64, 'base64')
        if (bytes.length < 16 || bytes.length > 14 * 1024 * 1024) throw httpError(413, 'PNG 文件大小超出范围')
        if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw httpError(400, '上传内容不是 PNG 图片')
        const baseName = receipt.files?.baseName || receipt.id
        const dir = receipt.files?.dir || fallbackDir
        const pngFile = organizedFiles(dir, baseName).pngFile
        fs.mkdirSync(path.dirname(pngFile), { recursive: true })
        atomicWriteFileSync(pngFile, bytes)
        receipt.files = { ...(receipt.files || {}), pngFile, pngExpected: pngFile }
        receipt.costUsd = receipt.costUsd ?? null
        const entry = ledger.find((item) => item.id === id)
        if (entry) {
          entry.pngFile = pngFile
          entry.files = { ...(entry.files || {}), pngFile, pngExpected: pngFile }
        }
        receiptCache.set(id, receipt)
        try { atomicWriteFileSync(receipt.files.jsonFile, JSON.stringify(receipt, null, 2)) } catch (error) { warn(`PNG metadata write failed: ${safeError(error)}`) }
        persistLedger()
        return sendJson(res, 200, { ok: true, id, pngFile, bytes: bytes.length })
      }

      if (sub === '/file' && method === 'GET') {
        const id = url.searchParams.get('id') || ''
        const format = (url.searchParams.get('format') || 'png').toLowerCase()
        const receipt = loadReceipt(id)
        if (!receipt) throw httpError(404, '小票不存在')
        const entry = ledger.find((item) => item.id === id)
        const file = format === 'svg'
          ? (receipt.files?.svgFile || entry?.svgFile)
          : format === 'json'
            ? (receipt.files?.jsonFile || entry?.jsonFile)
            : (receipt.files?.pngFile || entry?.pngFile)
        if (!file || !fs.existsSync(file)) throw httpError(404, `尚未生成 ${format.toUpperCase()} 文件`)
        const data = fs.readFileSync(file)
        const type = format === 'svg' ? 'image/svg+xml; charset=utf-8' : format === 'json' ? 'application/json; charset=utf-8' : 'image/png'
        res.writeHead(200, {
          'content-type': type,
          'cache-control': 'no-store',
          'content-length': data.length,
          'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(path.basename(file))}`,
        })
        res.end(method === 'HEAD' ? undefined : data)
        return
      }

      if (sub === '/history/clear' && method === 'POST') {
        ledger = []
        receiptCache.clear()
        rev += 1
        persistLedger()
        return sendJson(res, 200, { ok: true, cursor: rev })
      }

      throw httpError(404, '接口不存在')
    } catch (error) {
      const statusCode = Number.isInteger(error?.statusCode) ? error.statusCode : 500
      if (statusCode >= 500) warn(`request failed: ${safeError(error)}`)
      if (!res.headersSent) sendJson(res, statusCode, { ok: false, error: safeError(error) })
      else res.end()
    }
  }

  normalizeArchiveLayout()

  const runtime = {
    handler: handleRequest,
    apiHandler: handleRequest,
    dataDir,
    fallbackDir,
    getPrefs: () => deepClone(prefs),
    getRev: () => rev,
    listEntries,
    loadReceipt,
    generateForState,
    generateForStateSync,
    finalizeExitSync,
    computePricingWithSnapshot: (messages, preferences, snapshot) => computePricingWithSnapshot(messages, preferences, snapshot),
    settingsPayload,
    dispose() {
      if (disposed) return
      try { finalizeExitSync('plugin-dispose') } catch (error) { warn(`dispose receipt failed: ${safeError(error)}`) }
      disposed = true
      for (const off of disposers.splice(0)) { try { off() } catch { /* ignore */ } }
      if (hook.current === runtime) hook.current = null
      try { catalog.dispose?.() } catch { /* ignore */ }
      sessions.clear()
    },
  }
  hook.current = runtime
  info(`ready · ${ledger.length} archived · ${dataDir}`)
  return runtime
}

export function apply(ctx) {
  ctx.effect(() => {
    let runtime
    try {
      runtime = createReceiptRuntime(ctx)
    } catch (error) {
      try { ctx.logger?.error?.(`ai-receipt activation failed: ${safeError(error)}`) } catch { /* ignore */ }
      throw error
    }
    const unregister = ctx.webServer.register({
      kind: 'prefix',
      path: ROUTE,
      handler: runtime.handler,
    })
    return () => {
      try { unregister() } catch { /* ignore */ }
      runtime.dispose()
    }
  }, 'ai-receipt: runtime and API')
}
