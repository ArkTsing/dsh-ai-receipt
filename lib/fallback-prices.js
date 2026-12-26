import { readFileSync } from 'node:fs'

/** Tiny offline snapshot used only when models.dev is unreachable. */
export const FALLBACK_PRICES = JSON.parse(
  readFileSync(new URL('./fallback-prices.json', import.meta.url), 'utf8'),
)
