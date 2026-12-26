/** Self-contained SVG renderer for automatically archived receipts. */
import { buildReceiptView, normalizePreferences, xmlEscape } from './receipt-core.js'

function charWidth(ch, size) {
  const code = ch.codePointAt(0) || 0
  return code > 0x2e7f ? size : size * 0.58
}

function fitText(text, maxWidth, size) {
  const value = String(text ?? '')
  let width = 0
  let out = ''
  for (const ch of value) {
    const w = charWidth(ch, size)
    if (width + w > maxWidth) return `${out.slice(0, Math.max(0, out.length - 1))}…`
    out += ch
    width += w
  }
  return out
}

function wrapText(text, maxWidth, size) {
  const value = String(text ?? '')
  const lines = []
  const widthOf = (string) => Array.from(string).reduce((sum, ch) => sum + charWidth(ch, size), 0)
  for (const paragraph of value.split('\n')) {
    if (paragraph === '') { lines.push(''); continue }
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
    const breakLong = (token) => {
      for (const ch of Array.from(token)) {
        if (line !== '' && widthOf(line + ch) > maxWidth) { lines.push(line.trimEnd()); line = '' }
        line += ch
      }
    }
    for (const token of tokens) {
      if (widthOf(token) > maxWidth) {
        if (line !== '') { lines.push(line.trimEnd()); line = '' }
        breakLong(token)
      } else if (line !== '' && widthOf(line + token) > maxWidth) {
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

function buildPaperPoints(width, height, serrated) {
  if (!serrated) return { tag: 'rect', attrs: `x="0" y="0" width="${width}" height="${height}"` }
  const teeth = 18
  const depth = 5
  const step = width / teeth
  const points = []
  for (let i = 0; i <= teeth; i += 1) {
    points.push(`${(i * step).toFixed(2)},0`)
    if (i < teeth) points.push(`${((i + 0.5) * step).toFixed(2)},${depth}`)
  }
  for (let i = teeth; i >= 0; i -= 1) {
    points.push(`${(i * step).toFixed(2)},${height}`)
    if (i > 0) points.push(`${((i - 0.5) * step).toFixed(2)},${height - depth}`)
  }
  return { tag: 'polygon', attrs: `points="${points.join(' ')}"` }
}

export function renderReceiptSvg(receipt, preferences = {}) {
  const prefs = normalizePreferences(preferences, {
    defaultOutputDir: preferences.outputDir,
  })
  const view = buildReceiptView(receipt, prefs)
  const W = view.width
  const fs = view.fonts.fontSize
  const pad = Math.max(24, Math.round(fs * 1.65))
  const ink = view.colors.ink
  const paper = view.colors.paper
  const font = view.fonts.stack
  const ops = []
  let y = Math.round(fs * 2.05)

  const pushText = (text, x, opts = {}) => {
    if (text === '' || text === undefined || text === null) return
    ops.push({
      kind: 'text',
      text: String(text),
      x,
      y: opts.y ?? y,
      size: opts.size ?? fs,
      weight: opts.weight ?? 400,
      anchor: opts.anchor ?? 'start',
      opacity: opts.opacity ?? 1,
      spacing: opts.spacing ?? 0,
    })
  }
  const pushLine = (dash, atY = y) => {
    ops.push({ kind: 'line', x1: pad, x2: W - pad, y: atY, dash })
  }
  const addRow = (row, opts = {}) => {
    const size = opts.size ?? fs
    const valueSize = opts.valueSize ?? size
    const available = W - pad * 2
    const valueMax = available * (opts.valueShare ?? 0.62)
    const labelMax = available - valueMax - 8
    pushText(fitText(row.label, labelMax, size), pad, { size, weight: opts.weight ?? 400, opacity: opts.opacity ?? 0.94 })
    pushText(fitText(row.value, valueMax, valueSize), W - pad, {
      size: valueSize,
      weight: opts.valueWeight ?? opts.weight ?? 400,
      anchor: 'end',
      opacity: opts.opacity ?? 0.98,
    })
    y += Math.round(size * 1.72)
  }
  const addSeparator = (kind) => {
    y += Math.round(fs * 0.62)
    const lineBase = y - Math.round(fs * 1.25)
    if (kind === 'double') {
      pushLine(null, lineBase)
      pushLine(null, lineBase + 4)
    } else {
      pushLine('4 4', lineBase + 2)
    }
  }

  if (prefs.showTitle) {
    pushText(view.title, W / 2, { size: fs * 1.55, weight: 600, anchor: 'middle', spacing: 2 })
    y += Math.round(fs * 2.12)
  }
  if (prefs.showBrand) {
    pushText(view.brandLine, W / 2, { size: fs * 1.02, weight: 500, anchor: 'middle', opacity: 0.94 })
    y += Math.round(fs * 1.9)
  }
  if (view.sessionTitle) {
    const lines = wrapText(`${view.sessionTitle}`, W - pad * 2, fs * 0.82).slice(0, 2)
    for (const line of lines) {
      pushText(line, W / 2, { size: fs * 0.82, anchor: 'middle', opacity: 0.7 })
      y += Math.round(fs * 1.42)
    }
    y += Math.round(fs * 0.22)
  }
  for (const row of view.topRows) addRow(row, { opacity: 0.92, size: fs * 0.82, valueShare: 0.74 })

  for (const section of view.sections) {
    addSeparator(section.sep)
    if (section.type === 'meta') {
      for (const row of section.rows) addRow(row, { size: fs * 0.95, valueShare: 0.68 })
    } else if (section.type === 'timeline') {
      addRow(section.header, { opacity: 0.68, size: fs * 0.9, valueShare: 0.22 })
      y += Math.round(fs * 0.15)
      pushLine('4 4', y - Math.round(fs * 0.9))
      y += Math.round(fs * 0.4)
      for (const row of section.rows) addRow(row, { size: fs * 0.92, valueShare: 0.76 })
    } else if (section.type === 'items') {
      addRow(section.header, { opacity: 0.68, size: fs * 0.95 })
      y += Math.round(fs * 0.15)
      pushLine('4 4', y - Math.round(fs * 0.9))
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
        const lines = wrapText(row.value, valueMax, size).slice(0, 3)
        pushText(fitText(row.label, W - pad * 2 - valueMax - 8, size), pad, { size, opacity: 0.7 })
        lines.forEach((line, index) => {
          pushText(fitText(line, valueMax, size), W - pad, {
            size,
            anchor: 'end',
            opacity: 0.82,
            y: y + index * Math.round(size * 1.38),
          })
        })
        y += Math.round(size * 1.38) * Math.max(1, lines.length)
        y += Math.round(fs * 0.12)
      }
    } else if (section.type === 'footer') {
      y += Math.round(fs * 0.18)
      const lines = wrapText(section.text, W - pad * 2, fs * 1.06)
      for (const line of lines) {
        pushText(fitText(line, W - pad * 2, fs * 1.06), W / 2, {
          size: fs * 1.06,
          weight: 600,
          anchor: 'middle',
        })
        y += Math.round(fs * 1.72)
      }
    }
  }

  let barcodeSvg = ''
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
    const barHeight = Math.round(fs * 1.55)
    barcodeSvg = `<g fill="${ink}" opacity="0.9">${bars
      .map((bar) => `<rect x="${(start + bar.x).toFixed(2)}" y="${y}" width="${bar.w.toFixed(2)}" height="${barHeight}"/>`)
      .join('')}</g>`
    y += barHeight + Math.round(fs * 0.4)
  }

  const H = Math.max(Math.round(fs * 6), y + Math.round(fs * 2.1))
  const paperShape = buildPaperPoints(W, H, view.flags.serrated)
  const svgId = String(receipt.id || 'receipt').replace(/[^a-zA-Z0-9_-]/g, '')
  const clipId = `paper-clip-${svgId}`
  const tilt = view.flags.tilt
  const rad = (tilt * Math.PI) / 180
  const absCos = Math.abs(Math.cos(rad))
  const absSin = Math.abs(Math.sin(rad))
  const rotatedW = W * absCos + H * absSin
  const rotatedH = W * absSin + H * absCos
  const margin = view.flags.shadow ? 18 : 4
  const frameW = Math.ceil(rotatedW + margin * 2)
  const frameH = Math.ceil(rotatedH + margin * 2)

  const shapeXml = `<${paperShape.tag} ${paperShape.attrs} fill="${paper}" xmlns="http://www.w3.org/2000/svg"/>`
  const defs = []
  defs.push(`<clipPath id="${clipId}"><${paperShape.tag} ${paperShape.attrs}/></clipPath>`)
  if (view.flags.shadow) {
    defs.push(
      `<filter id="paper-shadow" x="-30%" y="-30%" width="160%" height="170%">` +
      `<feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000000" flood-opacity="0.28"/>` +
      `</filter>`,
    )
  }
  if (view.flags.grain) {
    defs.push(
      `<filter id="paper-grain" x="0" y="0" width="100%" height="100%">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.92" numOctaves="2" seed="11" stitchTiles="stitch"/>` +
      `<feColorMatrix type="saturate" values="0"/>` +
      `</filter>`,
    )
  }

  const textXml = ops
    .map((op) => {
      if (op.kind === 'line') {
        return (
          `<line x1="${op.x1}" x2="${op.x2}" y1="${op.y}" y2="${op.y}" stroke="${ink}" ` +
          `stroke-width="${op.dash ? 1 : 1.5}" opacity="0.84"${op.dash ? ` stroke-dasharray="${op.dash}"` : ''}/>`
        )
      }
      return (
        `<text x="${op.x}" y="${op.y}" font-size="${op.size}" font-weight="${op.weight}" ` +
        `text-anchor="${op.anchor}" fill="${ink}" opacity="${op.opacity}"` +
        `${op.spacing ? ` letter-spacing="${op.spacing}"` : ''}>${xmlEscape(op.text)}</text>`
      )
    })
    .join('')

  const grainRect = view.flags.grain
    ? `<rect x="0" y="0" width="${W}" height="${H}" filter="url(#paper-grain)" opacity="0.09" clip-path="url(#${clipId})"/>`
    : ''
  const shapeLayer = view.flags.shadow
    ? `<g filter="url(#paper-shadow)">${shapeXml}</g>`
    : shapeXml
  const content =
    shapeLayer +
    `<g clip-path="url(#${clipId})">${grainRect}` +
    `<g font-family="${xmlEscape(font)}" font-variant-numeric="tabular-nums">${textXml}${barcodeSvg}</g>` +
    `</g>`

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${frameW}" height="${frameH}" viewBox="0 0 ${frameW} ${frameH}" role="img" aria-label="${xmlEscape(receipt.ticketNo || 'AI receipt')}">\n` +
    `<defs>${defs.join('')}</defs>\n` +
    `<g transform="translate(${(frameW / 2).toFixed(2)} ${(frameH / 2).toFixed(2)}) rotate(${tilt}) translate(${(-W / 2).toFixed(2)} ${(-H / 2).toFixed(2)})">${content}</g>\n` +
    `</svg>\n`
  )
}
