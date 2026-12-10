import 'server-only'
import {
  ATTEMPT_OBJECT_PURPOSE,
  type AttemptObjectJob,
  AttemptObjectJobSchema,
  AttemptObjectReceiptSchema,
  attemptObjectTombstone,
} from '@sistemazero/core/activity-attempts'
import {
  type DemoPrivateTombstoneStorage,
  demoPrivateTombstoneStorage,
  fencePrivateKey,
} from './activity-demo-private-retirement'
import type { CanonicalRetirementGateway } from './canonical-creation-retirement'

const BASE = '/members/internal/activity-attempt-objects'

/**
 * Fila dos arquivos das tentativas (P1-11, F2): licenças abandonadas e, na remoção, os endereços
 * do dono. O mesmo bucket privado e a mesma lápide por CAS da demonstração privada.
 */
export async function drainAttemptObjectRetirements(deps: {
  gateway: CanonicalRetirementGateway
  storage?: DemoPrivateTombstoneStorage
  clock?: () => Date
}) {
  let completed = 0,
    failed = 0,
    unavailable = false
  for (let index = 0; index < 25; index++) {
    let job: AttemptObjectJob
    try {
      const claimed = await deps.gateway.gatewayFetchHmac(`${BASE}/claim`, {
        method: 'POST',
        body: { purpose: ATTEMPT_OBJECT_PURPOSE },
      })
      if (claimed.status === 204) break
      const parsed = AttemptObjectJobSchema.safeParse(
        claimed.body && typeof claimed.body === 'object' && 'job' in claimed.body
          ? claimed.body.job
          : null,
      )
      if (claimed.status !== 200 || !parsed.success) throw new Error('Intenção privada inválida.')
      job = parsed.data
    } catch {
      unavailable = true
      break
    }
    try {
      const proof = await fencePrivateKey(
        job.permit.storageKey,
        attemptObjectTombstone(job),
        job.lease,
        deps.storage ?? demoPrivateTombstoneStorage,
        deps.clock,
      )
      const reply = await deps.gateway.gatewayFetchHmac(`${BASE}/confirm`, {
        method: 'POST',
        body: { job, ...proof },
      })
      const receipt = AttemptObjectReceiptSchema.safeParse(reply.body)
      if (
        reply.status !== 200 ||
        !receipt.success ||
        receipt.data.permitId !== job.permit.permitId ||
        receipt.data.intentHash !== job.intentHash ||
        receipt.data.tombstoneSha256 !== proof.tombstoneSha256
      )
        throw new Error('ACK privado não confirmado.')
      completed++
    } catch {
      failed++
      try {
        const reply = await deps.gateway.gatewayFetchHmac(`${BASE}/fail`, {
          method: 'POST',
          body: { job },
        })
        if (reply.status !== 200) unavailable = true
      } catch {
        unavailable = true
      }
      if (unavailable) break
    }
  }
  return { completed, failed, unavailable }
}
