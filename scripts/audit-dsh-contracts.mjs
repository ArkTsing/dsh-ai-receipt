#!/usr/bin/env node
/**
 * Read-only contract audit against extracted @deepseek-ai/dsh-* snapshots.
 *
 * Usage:
 *   node scripts/audit-dsh-contracts.mjs --snapshots <dir>
 *
 * Expected layout (one directory per version, one extracted npm tarball per
 * package):
 *   <dir>/<version>/<package-name-without-scope>/package/...
 *
 * Download snapshots with `npm pack @deepseek-ai/dsh-client-ui-conversation@<v>`
 * and the other packages listed in PACKAGES below, then extract each tarball
 * into its own directory. This is a source/type contract audit, not a live
 * runtime smoke test. See COMPATIBILITY.md for the full evidence policy.
 */
import fs from 'node:fs'
import path from 'node:path'

const PACKAGES = [
  'dsh-client-ui-conversation',
  'dsh-client-ui-sidebar',
  'dsh-client-ui-layout',
  'dsh-client-ui-slots',
  'dsh-web-app',
  'dsh-host-webserver',
  'dsh-session',
  'dsh-token-meter',
]

function arg(name) {
  const index = process.argv.indexOf(`--${name}`)
  return index >= 0 ? process.argv[index + 1] : undefined
}

const snapshots = path.resolve(arg('snapshots') || '_compat/src')
if (!fs.existsSync(snapshots)) {
  console.error(`Snapshot directory not found: ${snapshots}`)
  process.exit(1)
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx|d\.ts|js|md)$/.test(entry.name) && !entry.name.endsWith('.js.map')) out.push(full)
  }
  return out
}

function loadVersion(version) {
  const base = path.join(snapshots, version)
  const packages = {}
  for (const name of PACKAGES) {
    const dir = path.join(base, name, 'package')
    if (!fs.existsSync(dir)) throw new Error(`Missing package snapshot: ${name}@${version} (${dir})`)
    packages[name] = {
      dir,
      files: walk(dir).map((file) => ({ file: path.relative(dir, file).replaceAll('\\', '/'), text: fs.readFileSync(file, 'utf8') })),
    }
  }
  return packages
}

function someText(pkg, pattern) {
  return pkg.files.some((entry) => pattern.test(entry.text))
}

function hasFile(pkg, relative) {
  return pkg.files.some((entry) => entry.file === relative)
}

function auditVersion(packages) {
  const conversation = packages['dsh-client-ui-conversation']
  const sidebar = packages['dsh-client-ui-sidebar']
  const layout = packages['dsh-client-ui-layout']
  const slots = packages['dsh-client-ui-slots']
  const web = packages['dsh-web-app']
  const webserver = packages['dsh-host-webserver']
  const session = packages['dsh-session']
  const meter = packages['dsh-token-meter']

  const checks = {
    // Public Client Slot declarations used by client.js.
    headerUtilitiesSlot: someText(conversation, /'conversation\.session\.header\.utilities'\s*:\s*\{\s*kind:\s*'list'/),
    sidebarPanelSlot: someText(sidebar, /'sidebar\.panellist'\s*:\s*\{\s*kind:\s*'list'/),
    overlaySlot: someText(layout, /'shell\.overlay'\s*:\s*\{\s*kind:\s*'list'/),
    // Slot contributions support named list cells, order, labels, and keys.
    slotRegisterList: someText(slots, /register<K extends keyof SlotMap/) && someText(slots, /kind.*list/),
    // Client module loader shape used by client.js.
    clientModuleLoader: someText(slots, /window\.__ModuleLoader__\.load\(\{\s*id:/) && someText(slots, /factory:\s*require\s*=>/) || someText(web, /__ModuleLoader__/),
    // Host web route contract used by registerApi().
    webPrefixRoute: someText(webserver, /type WebRouteKind\s*=\s*'exact'\s*\|\s*'prefix'/) && someText(webserver, /register\(route:\s*WebRoute\s*\|\s*WebResourceRoute\):\s*\(\)\s*=>\s*void/),
    // Session event/service contracts used for real usage accounting.
    sessionEvent: someText(session, /'session\/event'\(this:\s*Scoped<Session>,\s*session:\s*Session,\s*event:\s*SessionEvent\)/),
    snapshotEvents: someText(session, /snapshotEvents\(fromSeq\?:/),
    inheritedEventCount: someText(session, /readonly inheritedEventCount:\s*SessionLogOffset/),
    turnStartEvent: someText(conversation, /'turn\/start'/) || someText(session, /'turn\/start'/),
    turnEndEvent: someText(conversation, /'turn\/end'/) || someText(session, /'turn\/end'/),
    assistantMessageEvent: someText(conversation, /'assistant\/message'/) || someText(session, /'assistant\/message'/),
    usageInputTokens: someText(meter, /inputTokens/),
    providerProvenance: someText(conversation, /provider\??:\s*string/) || someText(session, /provider/),
    // Manifest/conversation package exists with the expected DSH client exports.
    conversationClientEntry: hasFile(conversation, 'src/client/contract/slots.ts') || hasFile(conversation, 'lib/client.js'),
  }
  return checks
}

const versions = fs.readdirSync(snapshots, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

const results = []
for (const version of versions) {
  const checks = auditVersion(loadVersion(version))
  const failed = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name)
  results.push({ version, contractAudit: failed.length === 0 ? 'pass' : 'fail', failed, checks })
}

const report = {
  schemaVersion: 1,
  auditedAt: new Date().toISOString(),
  snapshots,
  results,
}
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
if (results.some((entry) => entry.contractAudit !== 'pass')) process.exitCode = 2
