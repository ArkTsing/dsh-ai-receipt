import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const matrix = JSON.parse(await readFile(new URL('../compat/dsh-compat.json', import.meta.url), 'utf8'))

test('declared DSH range matches the compatibility matrix', () => {
  assert.equal(manifest.version, '1.3.0')
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.2 || ^0.4.0-rc.1')
  assert.equal(matrix.declaredEngines.dsh, manifest.engines.dsh)
  assert.equal(manifest.license, 'SEE LICENSE IN LICENSE')
})

test('every declared DSH release passes the contract audit', () => {
  const declared = matrix.contractAudit.filter((entry) => entry.declared)
  assert.deepEqual(declared.map((entry) => entry.dsh), [
    '0.3.0-rc.2',
    '0.3.0-rc.3',
    '0.3.0-rc.4',
    '0.3.0-rc.5',
    '0.4.0-rc.1',
  ])
  for (const entry of declared) {
    assert.equal(entry.result, 'pass', `${entry.dsh} contract checks`)
    assert.ok(Object.values(entry.checks).every(Boolean), `${entry.dsh} has only passing checks`)
  }
})

test('the current running DSH version has a live smoke result', () => {
  const running = matrix.contractAudit.find((entry) => entry.dsh === matrix.liveSmoke.dsh)
  assert.ok(running)
  assert.equal(running.declared, true)
  assert.equal(running.liveSmoke, 'pass')
  assert.equal(matrix.liveSmoke.result, 'pass')
  assert.equal(matrix.liveSmoke.dsh, '0.4.0-rc.1')
  assert.equal(matrix.liveSmoke.pluginVersion, manifest.version)
  assert.ok(matrix.liveSmoke.coverage.some((item) => item.includes('19,630,484 Tokens')))
  assert.ok(matrix.historicalLiveSmokes.some((item) => item.dsh === '0.3.0-rc.2' && item.result === 'pass'))
})

test('versions outside the declared range are explicitly marked', () => {
  for (const entry of matrix.contractAudit.filter((item) => !item.declared)) {
    assert.equal(entry.liveSmoke, 'not-run')
  }
})
