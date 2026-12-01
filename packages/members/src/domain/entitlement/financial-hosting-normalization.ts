import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'

/** Shared producer/read identity. A previous normalizer did not interpret per-capture provider review. */
export const FINANCIAL_HOSTING_NORMALIZER = Object.freeze({
  kind: 'normalizer' as const,
  id: 'hosting',
  version: 2,
  hash: createHash('sha256').update(canonicalJson('financial-hosting-normalizer-v2')).digest('hex'),
})
