import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'

/** Shared producer/read identity. Previous writers did not interpret unavailable source sets. */
export const FINANCIAL_HOSTING_NORMALIZER = Object.freeze({
  kind: 'normalizer' as const,
  id: 'hosting',
  version: 3,
  hash: createHash('sha256').update(canonicalJson('financial-hosting-normalizer-v3')).digest('hex'),
})
