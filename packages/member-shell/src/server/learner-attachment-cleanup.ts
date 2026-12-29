import 'server-only'
import {
  type AttachmentObjectCleanupJob,
  AttachmentObjectCleanupJobSchema,
  type LearnerAttachmentCleanupJob,
  LearnerAttachmentCleanupJobSchema,
} from '@sistemazero/core/account-removal/learner'
import type { CanonicalRetirementGateway } from './canonical-creation-retirement'
import { r2DeleteObjectsUgc, r2DeleteUgcPrefixes } from './r2'

const BASE = '/hub/internal/learner-attachment-cleanups'

/**
 * Os anexos da criança excluída no R2 UGC (`hub/<perfil>/`). O hub arrenda a linha da fila; aqui
 * se apaga o prefixo inteiro e se confirma a MESMA tentativa. Prefixo que não é o do perfil não
 * é apagado.
 */
export async function drainLearnerAttachmentCleanups(deps: {
  gateway: CanonicalRetirementGateway
  deletePrefixes?: typeof r2DeleteUgcPrefixes
}) {
  let completed = 0,
    failed = 0,
    unavailable = false
  for (let index = 0; index < 25; index++) {
    let job: LearnerAttachmentCleanupJob
    try {
      const claimed = await deps.gateway.gatewayFetchHmac(`${BASE}/claim`, {
        method: 'POST',
        body: {},
      })
      if (claimed.status === 204) break
      const parsed = LearnerAttachmentCleanupJobSchema.safeParse(
        claimed.body && typeof claimed.body === 'object' && 'job' in claimed.body
          ? claimed.body.job
          : null,
      )
      if (claimed.status !== 200 || !parsed.success) throw new Error('Trabalho inválido.')
      job = parsed.data
    } catch {
      unavailable = true
      break
    }
    try {
      await (deps.deletePrefixes ?? r2DeleteUgcPrefixes)([job.prefix])
      const reply = await deps.gateway.gatewayFetchHmac(`${BASE}/complete`, {
        method: 'POST',
        body: job,
      })
      if (reply.status !== 200) throw new Error('Confirmação recusada.')
      completed++
    } catch {
      failed++
      try {
        const reply = await deps.gateway.gatewayFetchHmac(`${BASE}/fail`, {
          method: 'POST',
          body: job,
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

const OBJECTS = '/hub/internal/attachment-object-cleanups'

/**
 * Os anexos de OUTRAS pessoas nos jogos e comentários da criança excluída, pela chave exata no R2
 * UGC. O hub arrenda; aqui se apaga e se confirma a mesma tentativa.
 */
export async function drainAttachmentObjectCleanups(deps: {
  gateway: CanonicalRetirementGateway
  deleteObjects?: typeof r2DeleteObjectsUgc
}) {
  let completed = 0,
    failed = 0,
    unavailable = false
  for (let index = 0; index < 25; index++) {
    let job: AttachmentObjectCleanupJob
    try {
      const claimed = await deps.gateway.gatewayFetchHmac(`${OBJECTS}/claim`, {
        method: 'POST',
        body: {},
      })
      if (claimed.status === 204) break
      const parsed = AttachmentObjectCleanupJobSchema.safeParse(
        claimed.body && typeof claimed.body === 'object' && 'job' in claimed.body
          ? claimed.body.job
          : null,
      )
      if (claimed.status !== 200 || !parsed.success) throw new Error('Trabalho inválido.')
      job = parsed.data
    } catch {
      unavailable = true
      break
    }
    try {
      await (deps.deleteObjects ?? r2DeleteObjectsUgc)([job.storageKey])
      const reply = await deps.gateway.gatewayFetchHmac(`${OBJECTS}/complete`, {
        method: 'POST',
        body: job,
      })
      if (reply.status !== 200) throw new Error('Confirmação recusada.')
      completed++
    } catch {
      failed++
      try {
        const reply = await deps.gateway.gatewayFetchHmac(`${OBJECTS}/fail`, {
          method: 'POST',
          body: job,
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
