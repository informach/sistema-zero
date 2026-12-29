import type { Database } from '../../db/client'
import { createPaidFamilyBasePresence } from './paid-base-presence'
import { createPauseFundingSource } from './pause-funding.gateway'

export function createPaidBasePresenceReader(
  db: Database,
  options: { gatewayUrl: string; hmacSecret: string },
) {
  return createPaidFamilyBasePresence(db, createPauseFundingSource(options))
}
