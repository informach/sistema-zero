import 'server-only'
import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getEnv } from '../lib/env'
import { drainAttemptObjectRetirements } from '../server/activity-attempt-object-retirement'
import { drainDemoPrivateRetirements } from '../server/activity-demo-private-retirement'
import { drainCanonicalCreationRetirements } from '../server/canonical-creation-retirement'
import type { GatewayModule } from '../server/gateway'
import {
  drainAttachmentObjectCleanups,
  drainLearnerAttachmentCleanups,
} from '../server/learner-attachment-cleanup'
import { r2DeleteObjectsUgc, r2DeleteUgcPrefixes } from '../server/r2'

interface CleanupJob {
  scope?: 'pensa' | 'gallery' | 'pinta' | 'studio-seal'
  id: string
  accountId: string | null
  userIds: string[]
  prefixes: string[]
  objectKeys?: string[]
  attempts: number
}

const pintaObjectKey =
  /^creations\/(?:adult\/)?[0-9a-f-]{36}\/pinta\/[A-Za-z0-9_-]{1,64}\/(?:[1-9]\d*\.json\.gz|units\/[0-9a-f-]{36}\/[1-9]\d*\.(?:upload|sealed)\.gz)$/

const studioObjectKey =
  /^creations\/(?:adult\/)?[0-9a-f-]{36}\/studio\/[A-Za-z0-9_-]{1,64}\/(?:[1-9]\d*\.json\.gz|parts\/[a-f0-9]{64}\.[1-9]\d*\.gz|seals\/[0-9a-f-]{36}\/(?:upload|sealed)\/(?:project|parts\/[a-f0-9]{64})\.gz)$/

function authorized(request: Request, expected: string): boolean {
  const value = request.headers.get('authorization')
  if (!value?.startsWith('Bearer ')) return false
  const provided = Buffer.from(value.slice('Bearer '.length))
  const wanted = Buffer.from(expected)
  return provided.length === wanted.length && timingSafeEqual(provided, wanted)
}

/** Worker HTTP para um scheduler: claim distribuído no Members, limpeza no R2, ack durável. */
export function createCreationCleanupWorkerRoutes(deps: {
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'>
  deletePrefixes?: typeof r2DeleteUgcPrefixes
  deleteObjects?: typeof r2DeleteObjectsUgc
}) {
  return {
    creationCleanupWorker: {
      POST: async (request: Request) => {
        const env = getEnv()
        const secret = env.CREATION_CLEANUP_CRON_SECRET
        if (!secret) {
          return NextResponse.json(
            { error: { code: 'SERVICE_UNAVAILABLE', message: 'Worker não configurado.' } },
            { status: 503 },
          )
        }
        if (!authorized(request, secret)) {
          return NextResponse.json(
            { error: { code: 'UNAUTHORIZED', message: 'Credencial inválida.' } },
            { status: 401 },
          )
        }

        // A nuvem causal do Pinta vale para todo perfil (23/11/2026): o worker declara sempre que
        // entende as chaves exatas de `pinta` e de `studio-seal`.
        const scopes = ['pensa', 'gallery', 'pinta', 'studio-seal']
        const canonical = await drainCanonicalCreationRetirements({
          gateway: deps.gateway,
          deleteObjects: deps.deleteObjects,
        })
        const privateDemos = await drainDemoPrivateRetirements({ gateway: deps.gateway })
        // P1-11 F2: arquivos das tentativas (licenças abandonadas e remoções).
        const attemptObjects = await drainAttemptObjectRetirements({ gateway: deps.gateway })
        // Exclusão do perfil da criança: os anexos dela no Hub (`hub/<perfil>/`).
        const learnerAttachments = await drainLearnerAttachmentCleanups({
          gateway: deps.gateway,
          deletePrefixes: deps.deletePrefixes,
        })
        const otherAttachments = await drainAttachmentObjectCleanups({
          gateway: deps.gateway,
          deleteObjects: deps.deleteObjects,
        })
        let rewardsFailed = false
        try {
          const drained = await deps.gateway.gatewayFetchHmac(
            '/members/internal/pensa/rewards/work',
            { method: 'POST', body: {} },
          )
          rewardsFailed = drained.status < 200 || drained.status >= 300
        } catch {
          rewardsFailed = true
        }
        let completed = 0
        let failed = 0
        for (let index = 0; index < 25; index += 1) {
          // Declara que entende a limpeza de PLANO (`scope: 'pensa'`, que nunca finaliza a
          // conta). Sem a declaração o members só entrega exclusão de conta: um worker antigo
          // finalizaria a conta da família inteira a partir do job de um plano.
          const claimed = await deps.gateway.gatewayFetchHmac<{ job?: CleanupJob }>(
            '/members/internal/creation-cleanups/claim',
            { method: 'POST', body: { scopes } },
          )
          if (claimed.status === 204) break
          const job = claimed.body?.job
          if (claimed.status >= 400 || !job) {
            return NextResponse.json(
              { completed, failed, rewardsFailed, canonical, upstreamStatus: claimed.status },
              { status: 502 },
            )
          }
          try {
            if (job.accountId === null && job.scope !== 'gallery')
              throw new Error('Origem de limpeza inválida')
            if (job.scope === 'pinta' || job.scope === 'studio-seal') {
              const keyShape = job.scope === 'pinta' ? pintaObjectKey : studioObjectKey
              if (
                job.prefixes.length !== 0 ||
                job.userIds.length !== 0 ||
                !Array.isArray(job.objectKeys) ||
                job.objectKeys.some((key) => typeof key !== 'string' || !keyShape.test(key))
              )
                throw new Error('Job de limpeza de objetos inválido')
              await (deps.deleteObjects ?? r2DeleteObjectsUgc)(job.objectKeys)
            } else {
              await (deps.deletePrefixes ?? r2DeleteUgcPrefixes)(job.prefixes)
            }
            const finalizeBody = { accountId: job.accountId, userIds: job.userIds }
            for (const path of job.scope
              ? []
              : [
                  '/hub/internal/account-deletion/finalize',
                  '/members/internal/account-deletion/finalize',
                ]) {
              const finalized = await deps.gateway.gatewayFetchHmac(path, {
                method: 'POST',
                body: finalizeBody,
              })
              if (finalized.status >= 400) throw new Error(`finalize ${path} ${finalized.status}`)
            }
            const ack = await deps.gateway.gatewayFetchHmac(
              `/members/internal/creation-cleanups/${encodeURIComponent(job.id)}/complete`,
              { method: 'POST' },
            )
            if (ack.status >= 400) throw new Error(`ack ${ack.status}`)
            completed += 1
          } catch (error) {
            failed += 1
            const message = error instanceof Error ? error.message : 'Falha desconhecida'
            await deps.gateway.gatewayFetchHmac(
              `/members/internal/creation-cleanups/${encodeURIComponent(job.id)}/fail`,
              { method: 'POST', body: { error: message, attempts: job.attempts } },
            )
          }
        }
        let compacted = 0
        let tombstoneCompactionFailed = false
        try {
          const response = await deps.gateway.gatewayFetchHmac<{ compacted?: number }>(
            '/members/creations/tombstones/compact',
            { method: 'POST' },
          )
          if (response.status >= 400) tombstoneCompactionFailed = true
          else compacted = response.body?.compacted ?? 0
        } catch {
          // A limpeza de contas já concluída não volta para a fila por uma falha independente.
          tombstoneCompactionFailed = true
        }
        return NextResponse.json(
          {
            completed,
            failed,
            canonical,
            privateDemos,
            attemptObjects,
            learnerAttachments,
            otherAttachments,
            compacted,
            tombstoneCompactionFailed,
            rewardsFailed,
          },
          {
            status:
              canonical.unavailable ||
              privateDemos.unavailable ||
              attemptObjects.unavailable ||
              learnerAttachments.unavailable ||
              otherAttachments.unavailable
                ? 502
                : 200,
          },
        )
      },
    },
  }
}
