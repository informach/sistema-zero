import 'server-only'
import {
  CANONICAL_OBJECT_RETIREMENT_PURPOSE,
  CanonicalObjectRetirementJobSchema,
  CanonicalObjectRetirementReceiptSchema,
  canonicalObjectRetirementIntent,
} from '@sistemazero/core/creations/canonical-object-retirement'
import { sha256Hex } from '@sistemazero/core/security'
import { r2DeleteObjectsUgc } from './r2'

export interface CanonicalRetirementGateway {
  gatewayFetchHmac(
    path: string,
    options: { method: 'POST'; body: unknown },
  ): Promise<{ status: number; body: unknown }>
}

/** Exclusão de uma chave exata por intenção. Nunca finaliza conta nem chama limpeza por prefixo. */
export async function drainCanonicalCreationRetirements(deps: {
  gateway: CanonicalRetirementGateway
  deleteObjects?: typeof r2DeleteObjectsUgc
  clock?: () => Date
}) {
  let completed = 0,
    failed = 0,
    unavailable = false
  const clock = deps.clock ?? (() => new Date())
  for (let index = 0; index < 25; index++) {
    let claim: { status: number; body: unknown }
    try {
      claim = await deps.gateway.gatewayFetchHmac('/members/internal/creation-retirements/claim', {
        method: 'POST',
        body: { purpose: CANONICAL_OBJECT_RETIREMENT_PURPOSE },
      })
    } catch {
      unavailable = true
      break
    }
    if (claim.status === 204) break
    const frame =
        claim.body && typeof claim.body === 'object' && 'job' in claim.body ? claim.body.job : null,
      parsed = CanonicalObjectRetirementJobSchema.safeParse(frame)
    if (claim.status !== 200 || !parsed.success) {
      unavailable = true
      break
    }
    const job = parsed.data
    let reason: 'storage_unavailable' | 'lease_expired' | 'invalid_receipt' = 'invalid_receipt'
    try {
      if (
        sha256Hex(job.objectKey) !== job.objectKeySha256 ||
        sha256Hex(canonicalObjectRetirementIntent(job)) !== job.intentSha256
      )
        throw new Error('Intenção inválida.')
      const at = clock().getTime()
      if (
        !Number.isFinite(at) ||
        at < Date.parse(job.lease.claimedAt) ||
        at >= Date.parse(job.lease.expiresAt)
      ) {
        reason = 'lease_expired'
        throw new Error('Tentativa vencida.')
      }
      reason = 'storage_unavailable'
      await (deps.deleteObjects ?? r2DeleteObjectsUgc)([job.objectKey])
      reason = 'invalid_receipt'
      const ack = await deps.gateway.gatewayFetchHmac(
        '/members/internal/creation-retirements/confirm',
        { method: 'POST', body: { job } },
      )
      const receipt = CanonicalObjectRetirementReceiptSchema.safeParse(ack.body)
      if (
        ack.status !== 200 ||
        !receipt.success ||
        receipt.data.intentSha256 !== job.intentSha256 ||
        receipt.data.objectKeySha256 !== job.objectKeySha256 ||
        receipt.data.jobId !== job.jobId ||
        receipt.data.tool !== job.tool ||
        JSON.stringify(receipt.data.subject) !== JSON.stringify(job.subject)
      )
        throw new Error('Confirmação inválida.')
      completed++
    } catch {
      failed++
      try {
        const released = await deps.gateway.gatewayFetchHmac(
          '/members/internal/creation-retirements/fail',
          {
            method: 'POST',
            body: { job, reason },
          },
        )
        if (released.status !== 200) {
          unavailable = true
          break
        }
      } catch {
        unavailable = true
        break
      }
    }
  }
  return { completed, failed, unavailable }
}
