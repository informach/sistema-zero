import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'

/** Shared producer/read identity. Audit validity and hosting benefits are independent evidence. */
export const FINANCIAL_HOSTING_NORMALIZER = Object.freeze({
  kind: 'normalizer' as const,
  id: 'hosting',
  version: 4,
  hash: createHash('sha256')
    .update(canonicalJson('financial-hosting-normalizer-v4-shared-admin-context'))
    .digest('hex'),
})
