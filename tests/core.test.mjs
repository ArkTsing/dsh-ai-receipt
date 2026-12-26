import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'

import {
  DEFAULT_PREFERENCES,
  buildReceiptView,
  calcCacheHitRate,
  calcContext,
  calcTotal,
  createTicketNo,
  formatBillingRange,
  formatCacheHit,
  formatDuration,
  formatTaskTime,
  normalizePreferences,
  workspaceNameFromCwd,
  workspaceTicketLabel,
} from '../lib/receipt-core.js'
import { renderReceiptSvg } from '../lib/svg-render.js'
import { createReceiptRuntime } from '../index.js'

const TOTALS = {
  input: 138745,
  output: 34535,
  cacheRead: 12407040,
  cacheWrite: 1200,
  reasoning: 800,
  providerTotal: 12580320,
  contextLatest: 12545785,
  contextMax: 12600000,
  contextSum: 24000000,
}

function sample(overrides = {}) {
  return {
    id: 'r_demo', ticketNo: 'AI_20261225_5CA2_T1_BDC0', sessionId: '5ca2-demo',
    sessionTitle: '把这段对话打印成小票', provider: 'opencode-go', model: 'deepseek-v4.1-flash',
    turn: 1, turnCount: 1, messageCount: 3, scope: 'turn', trigger: 'manual', generatedAt: 1798212600000,
    totals: TOTALS, costUsd: 0.078754,
    pricing: { status: 'complete', mapping: 'opencode-go/deepseek-v4.1-flash', priceDate: '2026-12-25', priced: 3, unpriced: 0 },
    files: { dir: 'D:/receipts', baseName: 'demo', jsonFile: 'D:/receipts/demo.json', svgFile: 'D:/receipts/demo.svg', pngFile: '' },
    ...overrides,
  }
}

test('preferences normalize hostile and legacy input', () => {
  const dir = path.join(os.tmpdir(), 'ar-default')
  const prefs = normalizePreferences({
    paperColor: 'red', inkColor: '#ABCDEF', paperWidth: 9999, fontSize: 1, pngScale: 9,
    outputDir: 'sub/dir', title: '  Hello   receipt  ', usdToCny: -10, totalMode: 'bogus',
    customPrices: [{ model: 'm', input: -4, output: '2', cacheRead: 0.5, cacheWrite: Infinity }, null, 'x'],
  }, { defaultOutputDir: dir })
  assert.equal(prefs.paperColor, DEFAULT_PREFERENCES.paperColor)
  assert.equal(prefs.inkColor, '#abcdef')
  assert.equal(prefs.paperWidth, 480)
  assert.equal(prefs.fontSize, 12)
  assert.equal(prefs.pngScale, 4)
  assert.equal(prefs.usdToCny, 0.01)
  assert.equal(prefs.totalMode, 'all')
  assert.equal(prefs.totalModeVersion, 2)
  assert.equal(prefs.showCacheHit, true)
  assert.equal(normalizePreferences({ totalMode: 'io' }).totalMode, 'all')
  assert.equal(normalizePreferences({ totalMode: 'io', totalModeVersion: 2 }).totalMode, 'io')
  assert.equal(normalizePreferences({ totalMode: 'provider' }).totalMode, 'provider')
  assert.equal(prefs.title, 'Hello receipt')
  assert.equal(prefs.outputDir, path.resolve(path.dirname(dir), 'sub/dir'))
  assert.equal(prefs.customPrices.length, 1)
  assert.equal(prefs.customPrices[0].input, 0)
  assert.equal(prefs.customPrices[0].output, 2)
  assert.equal(prefs.customPrices[0].cacheWrite, 0)
  assert.equal(prefs.ticketNoMode, 'session')
  assert.equal(prefs.showBillingRange, true)
  assert.equal(prefs.showTaskTimeline, true)
  assert.equal(normalizePreferences({ ticketNoMode: 'workspace' }).ticketNoMode, 'workspace')
  assert.equal(normalizePreferences({ ticketNoMode: 'other' }).ticketNoMode, 'session')
})

test('workspace ticket preset sanitizes folder names and falls back safely', () => {
  const now = new Date(2026, 11, 26, 9, 30, 0).getTime()
  assert.equal(workspaceNameFromCwd('D:\\Users\\demo\\Desktop\\AI小票\\'), 'AI小票')
  assert.equal(workspaceTicketLabel('/home/demo/My Project!'), 'MY-PROJECT')
  assert.equal(workspaceTicketLabel('C:\\work\\项目（新版）'), '项目-新版')
  const china = createTicketNo({ sessionId: 'abcd-session', scope: 'turn', turn: 2, now, seed: 'x', ticketNoMode: 'workspace', cwd: 'D:\\Users\\demo\\AI小票' })
  assert.match(china, /^AI_20261226_AI小票_T2_[0-9A-F]{4}$/)
  const ascii = createTicketNo({ sessionId: 'abcd-session', scope: 'session', turn: 0, now, seed: 'x', ticketNoMode: 'workspace', cwd: '/home/demo/My Project' })
  assert.match(ascii, /^AI_20261226_MY-PROJECT_S_[0-9A-F]{4}$/)
  const fallback = createTicketNo({ sessionId: 'abcd-session', scope: 'turn', turn: 1, now, seed: 'x', ticketNoMode: 'workspace', cwd: '/' })
  assert.match(fallback, /^AI_20261226_ABCD_T1_[0-9A-F]{4}$/)
  const classic = createTicketNo({ sessionId: 'abcd-session', scope: 'turn', turn: 1, now, seed: 'x' })
  assert.match(classic, /^AI_20261226_ABCD_T1_[0-9A-F]{4}$/)
  assert.equal(workspaceTicketLabel('C:\\' + 'very-long-workspace-name-that-is-long'), 'VERY-LONG-WORKSPAC')
})

test('billing range and task timeline formatting', () => {
  const sameStart = new Date(2026, 11, 26, 9, 20, 30).getTime()
  const sameEnd = sameStart + 10_000
  assert.equal(formatBillingRange(sameStart, sameEnd), '2026-12-26 09:20:30~09:20:40')
  assert.equal(formatDuration(450), '<1s')
  assert.equal(formatDuration(10_000), '10s')
  assert.equal(formatDuration(65_000), '1m 05s')
  assert.equal(formatDuration(3_900_000), '1h 05m')
  const nextDay = new Date(2026, 11, 27, 0, 1, 5).getTime()
  assert.equal(formatBillingRange(sameStart, nextDay), '2026-12-26 09:20~12-27 00:01')
  assert.equal(formatTaskTime({ start: sameStart, end: sameStart + 15_000 }), '09:20:30~09:20:45 · 15s')
  assert.equal(formatTaskTime({ start: sameStart, end: nextDay }), '09:20~00:01 · 14h 40m')
  assert.equal(formatTaskTime({ start: sameStart, end: sameStart + 30 * 3_600_000 }), '12-26~12-27 · 30h 00m')

  const receipt = sample({
    generatedAt: sameEnd,
    rangeStart: sameStart,
    rangeEnd: sameEnd,
    tasks: [
      { turn: 1, start: sameStart, end: sameEnd, messageCount: 2 },
      { turn: 2, start: sameEnd + 1000, end: nextDay, messageCount: 1 },
    ],
    tasksOmitted: 3,
  })
  const view = buildReceiptView(receipt, normalizePreferences({}, { defaultOutputDir: 'D:/receipts' }))
  assert.deepEqual(view.topRows[2], { label: '开票时间范围', value: '2026-12-26 09:20:30~09:20:40' })
  const timeline = view.sections.find((section) => section.type === 'timeline')
  assert.ok(timeline)
  assert.deepEqual(timeline.header, { label: '任务 / 时间', value: '耗时' })
  assert.equal(timeline.rows[0].label, '第 1 轮')
  assert.equal(timeline.rows[0].value, '09:20:30~09:20:40 · 10s')
  assert.match(timeline.rows[1].value, /09:20~00:01 · 14h 40m/)
  assert.equal(timeline.rows[2].label, '… 另有 3 轮')
  const hidden = buildReceiptView(receipt, { showBillingRange: false, showTaskTimeline: false })
  assert.equal(hidden.topRows.length, 2)
  assert.ok(!hidden.sections.some((section) => section.type === 'timeline'))
})

test('totals and context modes stay consistent', () => {
  assert.equal(calcTotal(TOTALS, 'io'), 173280)
  assert.equal(calcTotal(TOTALS, 'all'), 12581520)
  assert.equal(calcTotal(TOTALS, 'provider'), 12580320)
  assert.equal(calcTotal(TOTALS), 12581520)
  assert.ok(Math.abs(calcCacheHitRate(TOTALS) - 0.9888463244) < 1e-9)
  assert.equal(formatCacheHit(TOTALS), '98.8%')
  assert.equal(formatCacheHit(TOTALS, 0), '98%')
  assert.equal(formatCacheHit({ input: 224306, cacheRead: 17261568, cacheWrite: 0 }), '98.7%')
  assert.equal(formatCacheHit({ input: 0, cacheRead: 0, cacheWrite: 0 }), '')
  assert.equal(formatCacheHit({ input: 1000, cacheRead: 0, cacheWrite: 0 }), '0%')
  assert.equal(formatCacheHit({ input: 0, cacheRead: 0, cacheWrite: 1000 }), '0%')
  assert.equal(formatCacheHit({ input: 0, cacheRead: 500, cacheWrite: 500 }), '50%')
  assert.equal(calcCacheHitRate({ input: 0, cacheRead: 0, cacheWrite: 0 }), null)
  assert.equal(calcContext({ totals: TOTALS }, 'latest'), 12545785)
  assert.equal(calcContext({ totals: TOTALS }, 'max'), 12600000)
  assert.equal(calcContext({ totals: TOTALS }, 'sum'), 24000000)
})

test('receipt view mirrors reference rows and hides optional content', () => {
  const prefs = normalizePreferences({}, { defaultOutputDir: 'D:/receipts' })
  const view = buildReceiptView(sample(), prefs)
  const total = view.sections.find((section) => section.type === 'total')
  assert.equal(prefs.totalMode, 'all')
  assert.equal(total.row.value, '12,581,520 Tokens')
  const items = view.sections.find((section) => section.type === 'items')
  assert.deepEqual(items.rows.find((row) => row.label === '缓存命中'), { label: '缓存命中', value: '98.8%' })
  const legacy = buildReceiptView(sample(), { ...prefs, totalMode: 'io', showCacheHit: false })
  assert.equal(legacy.sections.find((section) => section.type === 'total').row.value, '173,280 Tokens')
  assert.ok(!legacy.sections.find((section) => section.type === 'items').rows.some((row) => row.label === '缓存命中'))
  const meta = view.sections.find((section) => section.type === 'meta')
  assert.equal(meta.rows[0].value, 'opencode-go')
  assert.equal(meta.rows[2].value, '12,545,785')
  assert.equal(view.sessionTitle, '')
  assert.equal(view.barcode.length, 0)
  const noTitle = buildReceiptView(sample(), { ...prefs, showTitle: false, showMeta: false, showFooter: false, currencyMode: 'usd' })
  assert.ok(!noTitle.sections.some((section) => section.type === 'meta'))
  assert.ok(!noTitle.sections.some((section) => section.type === 'footer'))
  const price = noTitle.sections.find((section) => section.type === 'pricing')
  assert.equal(price.rows.length, 1)
  assert.equal(price.rows[0].label, 'USD 预估')
  assert.equal(price.rows[0].value, '$0.078754')
})

test('unpriced receipt never fabricates a dollar amount', () => {
  const view = buildReceiptView(sample({ costUsd: null, pricing: { status: 'unavailable', mapping: '', priceDate: '', priced: 0, unpriced: 1 } }), normalizePreferences({}, { defaultOutputDir: 'D:/receipts' }))
  const price = view.sections.find((section) => section.type === 'pricing')
  assert.equal(price.rows[0].value, '未配置单价')
  assert.equal(price.meta[0].value, '未匹配公开价')
})

test('SVG renderer escapes text and emits a complete receipt', () => {
  const prefs = normalizePreferences({ title: '<script>alert(1)</script>', showBarcode: true, showSessionTitle: true, tilt: 2.5 }, { defaultOutputDir: 'D:/receipts' })
  const svg = renderReceiptSvg(sample(), prefs)
  assert.match(svg, /^<\?xml/)
  assert.match(svg, /<\/svg>\s*$/)
  assert.ok(!svg.includes('<script>'))
  assert.ok(svg.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.ok(svg.includes('12,581,520 Tokens'))
  assert.ok(svg.includes('缓存命中'))
  assert.ok(svg.includes('98.8%'))
  assert.ok(svg.includes('把这段对话打印成小票'))
  assert.ok(!svg.includes('NaN'))
  assert.ok(svg.length > 2000)
})

function makeHttp() {
  return {
    async invoke(runtime, method, url, body) {
      const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
      req.method = method
      req.url = url
      req.headers = {}
      let status = 0
      let headers = {}
      const chunks = []
      const res = {
        headersSent: false,
        writeHead(code, hdrs) { status = code; headers = hdrs || {}; this.headersSent = true },
        end(data) { if (data) chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(data)) },
      }
      await runtime.handler(req, res)
      const buffer = Buffer.concat(chunks)
      const type = String(headers['content-type'] || '')
      return { status, headers, buffer, text: buffer.toString('utf8'), json: type.includes('json') ? JSON.parse(buffer.toString('utf8') || '{}') : null }
    },
  }
}

test('runtime turns committed usage into files, API history, manual print and exit summary', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-ai-receipt-test-'))
  const handlers = new Map()
  const ctx = {
    logger: { info() {}, warn() {} },
    get(name) { return name === 'sessions' ? { list: () => [], get: () => undefined } : undefined },
    on(name, fn) { handlers.set(name, fn); return () => handlers.delete(name) },
  }
  const runtime = createReceiptRuntime(ctx, { dataDir: dir, fetchImpl: async () => { throw new Error('offline') }, catalogWaitMs: 10, catalogTimeoutMs: 20 })
  const session = {
    id: 'session-receipt-test-1234', header: { cwd: 'D:/work/My Project', origin: 'main', createdAt: Date.now() },
    snapshotEvents: () => events.slice(),
  }
  const events = []
  const emit = (event) => { events.push(event); handlers.get('session/event')(session, event) }
  emit({ seq: 1, type: 'request/header', time: 1798212500000, data: { header: { config: { provider: 'opencode-go', model: 'deepseek-v4.1-flash' } } } })
  emit({ seq: 2, type: 'user/message', time: 1798212500500, data: { message: { role: 'user', content: [{ type: 'text', text: '帮我做一张小票' }] } } })
  emit({ seq: 3, type: 'turn/start', time: 1798212500800, data: { turn: 1 } })
  emit({ seq: 4, type: 'assistant/message', time: 1798212501000, data: { turn: 1, step: 1, usage: { inputTokens: 1000, outputTokens: 200, cacheReadTokens: 4000, totalTokens: 5200 }, message: { role: 'assistant', source: { kind: 'model', provider: 'opencode-go', model: 'deepseek-v4.1-flash' }, content: [{ type: 'text', text: 'private response body' }] } } })
  emit({ seq: 5, type: 'turn/end', time: 1798212502000, data: { turn: 1, reason: { kind: 'completed' } } })
  const waitFor = async (predicate, timeout = 3000) => {
    const start = Date.now()
    while (Date.now() - start < timeout) {
      if (predicate()) return
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    throw new Error('condition timed out')
  }
  await waitFor(() => runtime.listEntries().length === 1)
  let entries = runtime.listEntries()
  assert.equal(entries.length, 1)
  assert.equal(entries[0].trigger, 'turn')
  assert.equal(entries[0].scope, 'turn')
  assert.equal(entries[0].totals.input, 1000)
  assert.equal(entries[0].totals.output, 200)
  assert.equal(entries[0].totals.cacheRead, 4000)
  assert.equal(entries[0].sessionTitle, '帮我做一张小票')
  assert.ok(entries[0].costUsd > 0)
  assert.ok(fs.existsSync(entries[0].files.jsonFile))
  assert.ok(fs.existsSync(entries[0].files.svgFile))
  assert.equal(entries[0].files.dir, runtime.fallbackDir)
  assert.equal(path.dirname(entries[0].files.jsonFile), path.join(runtime.fallbackDir, 'json'))
  assert.equal(path.dirname(entries[0].files.svgFile), path.join(runtime.fallbackDir, 'svg'))
  assert.equal(path.dirname(entries[0].files.pngExpected), path.join(runtime.fallbackDir, 'png'))
  const receipt = runtime.loadReceipt(entries[0].id)
  assert.ok(receipt)
  assert.ok(!JSON.stringify(receipt).includes('private response body'))
  assert.equal(receipt.rangeStart, 1798212500800)
  assert.equal(receipt.rangeEnd, 1798212502000)
  assert.equal(receipt.tasks.length, 1)
  assert.equal(receipt.tasks[0].turn, 1)
  assert.equal(receipt.tasks[0].start, 1798212500800)
  assert.equal(receipt.tasks[0].end, 1798212502000)

  const http = makeHttp()
  let response = await http.invoke(runtime, 'GET', '/api/ai-receipt/settings')
  assert.equal(response.status, 200)
  assert.equal(response.json.settings.enabled, true)
  assert.equal(response.json.settings.totalMode, 'all')
  assert.equal(response.json.settings.showCacheHit, true)
  const previousDir = response.json.settings.outputDir
  response = await http.invoke(runtime, 'PUT', '/api/ai-receipt/settings', { preferences: { ...response.json.settings, title: '测试小票', paperColor: '#ABCDEF', paperWidth: 10000, ticketNoMode: 'workspace' } })
  assert.equal(response.status, 200)
  assert.equal(response.json.settings.title, '测试小票')
  assert.equal(response.json.settings.paperColor, '#abcdef')
  assert.equal(response.json.settings.paperWidth, 480)
  assert.equal(runtime.getPrefs().title, '测试小票')
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'))
  assert.equal(saved.title, '测试小票')
  assert.equal(saved.outputDir, previousDir)

  response = await http.invoke(runtime, 'GET', '/api/ai-receipt/list')
  assert.equal(response.json.entries.length, 1)
  assert.equal(response.json.entries[0].hasPng, false)
  response = await http.invoke(runtime, 'GET', `/api/ai-receipt/receipt?id=${encodeURIComponent(entries[0].id)}`)
  assert.equal(response.json.receipt.id, entries[0].id)
  response = await http.invoke(runtime, 'GET', `/api/ai-receipt/file?id=${encodeURIComponent(entries[0].id)}&format=svg`)
  assert.equal(response.status, 200)
  assert.match(response.text, /<svg/)
  response = await http.invoke(runtime, 'GET', '/api/ai-receipt/poll?after=0')
  assert.equal(response.json.receipts.length, 1)

  response = await http.invoke(runtime, 'POST', '/api/ai-receipt/generate', { sessionId: session.id, scope: 'session' })
  assert.equal(response.status, 200)
  assert.equal(response.json.receipt.trigger, 'manual')
  assert.equal(response.json.receipt.scope, 'session')
  assert.equal(response.json.receipt.totals.input, 1000)
  assert.match(response.json.receipt.ticketNo, /^AI_\d{8}_MY-PROJECT_S_[0-9A-F]{4}$/)
  assert.equal(response.json.receipt.ticketNoMode, 'workspace')
  assert.equal(response.json.receipt.workspaceName, 'My Project')
  const sourceView = buildReceiptView(response.json.receipt, runtime.getPrefs())
  assert.ok(sourceView.topRows.some((row) => row.label === '开票时间范围'))
  assert.ok(sourceView.sections.some((section) => section.type === 'timeline'))
  assert.ok(sourceView.sections.find((section) => section.type === 'items').rows.some((row) => row.label === '缓存命中'))
  entries = runtime.listEntries()
  assert.equal(entries.length, 2)
  assert.equal(entries[0].trigger, 'manual')

  runtime.finalizeExitSync('test')
  entries = runtime.listEntries()
  const exitEntries = entries.filter((entry) => entry.trigger === 'exit')
  assert.equal(exitEntries.length, 1)
  assert.equal(exitEntries[0].scope, 'session')
  runtime.finalizeExitSync('test-again')
  assert.equal(runtime.listEntries().filter((entry) => entry.trigger === 'exit').length, 1)

  response = await http.invoke(runtime, 'POST', '/api/ai-receipt/png', { id: entries[0].id, data: 'not-a-png' })
  assert.equal(response.status, 400)
  const pngBytes = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(16, 7)])
  response = await http.invoke(runtime, 'POST', '/api/ai-receipt/png', { id: entries[0].id, data: pngBytes.toString('base64') })
  assert.equal(response.status, 200)
  const uploadedPng = response.json.pngFile
  assert.equal(path.dirname(uploadedPng), path.join(runtime.fallbackDir, 'png'))
  assert.ok(fs.existsSync(uploadedPng))
  assert.equal(runtime.loadReceipt(entries[0].id).files.pngFile, uploadedPng)
  assert.equal(JSON.parse(fs.readFileSync(entries[0].jsonFile, 'utf8')).files.pngFile, uploadedPng)
  assert.equal(runtime.listEntries().find((entry) => entry.id === entries[0].id).pngFile, uploadedPng)
  runtime.dispose()
  fs.rmSync(dir, { recursive: true, force: true })
})

test('legacy flat archives migrate into json, svg, and png folders with updated metadata', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-ai-receipt-migrate-'))
  const dataDir = path.join(root, 'data')
  const outDir = path.join(root, 'receipts-out')
  fs.mkdirSync(dataDir, { recursive: true })
  fs.mkdirSync(outDir, { recursive: true })
  const baseName = '20261224-120000_legacy_turn_T1'
  const oldJson = path.join(outDir, `${baseName}.json`)
  const oldSvg = path.join(outDir, `${baseName}.svg`)
  const oldPng = path.join(outDir, `${baseName}.png`)
  const oldFiles = {
    dir: outDir,
    baseName,
    jsonFile: oldJson,
    svgFile: oldSvg,
    pngFile: oldPng,
    pngExpected: oldPng,
  }
  const legacy = {
    id: 'legacy_1',
    rev: 1,
    ticketNo: 'AI_20261224_LEGACY_T1_1234',
    sessionId: 'legacy-session',
    provider: 'opencode-go',
    model: 'deepseek-v4.1-flash',
    scope: 'turn',
    trigger: 'manual',
    turn: 1,
    generatedAt: 1798212600000,
    totals: { input: 100, output: 20, cacheRead: 300, cacheWrite: 0 },
    files: oldFiles,
  }
  fs.writeFileSync(oldJson, JSON.stringify(legacy, null, 2))
  fs.writeFileSync(oldSvg, '<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  fs.writeFileSync(oldPng, Buffer.from('89504e470d0a1a0a00000000', 'hex'))
  fs.writeFileSync(path.join(dataDir, 'settings.json'), JSON.stringify({ enabled: true, outputDir: outDir, totalMode: 'io' }))
  fs.writeFileSync(path.join(dataDir, 'ledger.json'), JSON.stringify({
    version: 1,
    rev: 1,
    entries: [{
      id: legacy.id,
      rev: 1,
      ticketNo: legacy.ticketNo,
      sessionId: legacy.sessionId,
      provider: legacy.provider,
      model: legacy.model,
      scope: legacy.scope,
      trigger: legacy.trigger,
      turn: 1,
      generatedAt: legacy.generatedAt,
      totals: legacy.totals,
      dir: outDir,
      baseName,
      jsonFile: oldJson,
      svgFile: oldSvg,
      pngFile: oldPng,
      files: oldFiles,
    }],
  }))
  const ctx = {
    logger: { info() {}, warn() {} },
    get() { return undefined },
    on() { return () => {} },
  }
  const options = { dataDir, fetchImpl: async () => { throw new Error('offline') }, catalogWaitMs: 10, catalogTimeoutMs: 20 }
  const runtime = createReceiptRuntime(ctx, options)
  try {
    assert.ok(!fs.existsSync(oldJson))
    assert.ok(!fs.existsSync(oldSvg))
    assert.ok(!fs.existsSync(oldPng))
    const entry = runtime.listEntries().find((item) => item.id === 'legacy_1')
    assert.equal(entry.dir, outDir)
    assert.equal(entry.jsonFile, path.join(outDir, 'json', `${baseName}.json`))
    assert.equal(entry.svgFile, path.join(outDir, 'svg', `${baseName}.svg`))
    assert.equal(entry.pngFile, path.join(outDir, 'png', `${baseName}.png`))
    assert.equal(entry.files.pngExpected, path.join(outDir, 'png', `${baseName}.png`))
    assert.ok(fs.existsSync(entry.jsonFile))
    assert.ok(fs.existsSync(entry.svgFile))
    assert.ok(fs.existsSync(entry.pngFile))
    const raw = JSON.parse(fs.readFileSync(entry.jsonFile, 'utf8'))
    assert.equal(raw.id, 'legacy_1')
    assert.equal(raw.files.jsonFile, path.join(outDir, 'json', `${baseName}.json`))
    assert.equal(raw.files.svgFile, path.join(outDir, 'svg', `${baseName}.svg`))
    assert.equal(raw.files.pngFile, path.join(outDir, 'png', `${baseName}.png`))
    assert.equal(raw.files.pngExpected, raw.files.pngFile)
    const storedLedger = JSON.parse(fs.readFileSync(path.join(dataDir, 'ledger.json'), 'utf8'))
    assert.equal(storedLedger.entries[0].jsonFile, entry.jsonFile)
    assert.equal(storedLedger.entries[0].files.svgFile, entry.svgFile)
    const savedSettings = JSON.parse(fs.readFileSync(path.join(dataDir, 'settings.json'), 'utf8'))
    assert.equal(savedSettings.totalMode, 'all')
    assert.equal(savedSettings.totalModeVersion, 2)
    assert.equal(savedSettings.showCacheHit, true)
    assert.equal(savedSettings.outputDir, outDir)
    // A second startup sees the new layout and stays stable.
    runtime.dispose()
    const again = createReceiptRuntime(ctx, options)
    assert.equal(again.listEntries()[0].jsonFile, path.join(outDir, 'json', `${baseName}.json`))
    assert.equal(again.listEntries().length, 1)
    again.dispose()
  } finally {
    try { runtime.dispose() } catch { /* already disposed */ }
    fs.rmSync(root, { recursive: true, force: true })
  }
})
