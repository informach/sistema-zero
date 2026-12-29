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
  scope?: 'pensa' | 'gallery' | 'pinta' | 'studio-seal' | 'subject-erasure'
  id: string
  accountId: string | null
  userIds: string[]
  prefixes: string[]
  objectKeys?: string[]
  attempts: number
  /** Só no `subject-erasure`: a versão da lista de prefixos, devolvida no complete e no fail. */
  revision?: number
}

const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const generation = '\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{6}Z'
/**
 * Virada, peça 1: os prefixos das criações de UM sujeito (`creation_subject_erasures` no Members).
 * O grupo captura o id do sujeito; todos os prefixos do job têm de ser do mesmo sujeito e do mesmo
 * tipo. A cópia exata da galeria vale para os dois tipos (o adulto guarda em `creations/<conta>/`).
 */
const subjectErasurePrefixShapes: ReadonlyArray<readonly ['learner' | 'adult' | 'both', RegExp]> = [
  [
    'learner',
    new RegExp(
      `^creations/(${uuid})/(?:(?:studio|pinta|molda|sonora|lesson-studio|lesson-pinta|lesson-molda|lesson-pensa)/)?$`,
    ),
  ],
  ['both', new RegExp(`^creations/(${uuid})/lesson-submissions/${uuid}/${uuid}/${uuid}/$`)],
  ['learner', new RegExp(`^subject-creations/v1/learner_profile/creations/(${uuid})/$`)],
  [
    'learner',
    new RegExp(`^subject-lesson-creations/v1/learner_profile/${generation}/creations/(${uuid})/$`),
  ],
  ['adult', new RegExp(`^creations/adult/(${uuid})/$`)],
  ['adult', new RegExp(`^subject-creations/v1/adult_account/creations/adult/(${uuid})/$`)],
  [
    'adult',
    new RegExp(
      `^subject-lesson-creations/v1/adult_account/${generation}/creations/adult/(${uuid})/$`,
    ),
  ],
]

const exactUuid = new RegExp(`^${uuid}$`)

/**
 * Virada, lote V2: a limpeza da CONTA (job sem escopo) também apaga as pastas canônicas da conta e
 * dos perfis, nas formas que este worker já confere no apagamento de um sujeito:
 * `subject-creations/v1/learner_profile/creations/<perfil>/` de cada id (inclusive o perfil-padrão
 * legado com o id da conta) e `subject-creations/v1/adult_account/creations/adult/<conta>/`. O
 * Members já manda essas pastas no job novo; aqui elas entram também para o job enfileirado antes
 * (a união não repete). A pasta da aula depende da âncora e sai pela retirada de cada sujeito
 * (`subject-erasure`). Só ids no formato UUID minúsculo do Members; o resto fica como veio.
 */
export function accountCleanupPrefixes(
  job: Pick<CleanupJob, 'accountId' | 'userIds' | 'prefixes'>,
) {
  const ids = (value: unknown) =>
    typeof value === 'string' && exactUuid.test(value) ? [value] : []
  const canonical = [
    ...(Array.isArray(job.userIds) ? job.userIds : [])
      .flatMap(ids)
      .map((id) => `subject-creations/v1/learner_profile/creations/${id}/`),
    ...ids(job.accountId).map((id) => `subject-creations/v1/adult_account/creations/adult/${id}/`),
  ]
  return [...new Set([...job.prefixes, ...canonical])]
}

/** Nunca um prefixo largo (`creations/`) nem de outro sujeito: o job inteiro é recusado. */
function subjectErasurePrefixesValid(prefixes: unknown): prefixes is string[] {
  if (!Array.isArray(prefixes) || prefixes.length === 0 || prefixes.length > 4096) return false
  let subject: string | undefined
  let kind: 'learner' | 'adult' | undefined
  for (const prefix of prefixes) {
    if (typeof prefix !== 'string') return false
    const shape = subjectErasurePrefixShapes.find(([, pattern]) => pattern.test(prefix))
    const id = shape?.[1].exec(prefix)?.[1]
    if (!shape || !id) return false
    subject ??= id
    if (id !== subject) return false
    if (shape[0] !== 'both') {
      kind ??= shape[0]
      if (kind !== shape[0]) return false
    }
  }
  return true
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
        // entende as chaves exatas de `pinta` e de `studio-seal`. `subject-erasure` (virada, peça
        // 1): os prefixos das criações de um sujeito apagado, sem finalizar a conta.
        const scopes = ['pensa', 'gallery', 'pinta', 'studio-seal', 'subject-erasure']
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
          // A versão da lista do apagamento de um sujeito volta no complete e no fail: só ela
          // confirma. Sem versão válida o job é recusado, e o fail vai sem ela (o Members acha a
          // linha pelo id e grava o erro).
          const lease =
            job.scope === 'subject-erasure' &&
            typeof job.revision === 'number' &&
            Number.isSafeInteger(job.revision) &&
            job.revision >= 1
              ? { revision: job.revision }
              : null
          try {
            if (
              job.accountId === null &&
              job.scope !== 'gallery' &&
              job.scope !== 'subject-erasure'
            )
              throw new Error('Origem de limpeza inválida')
            if (job.scope === 'subject-erasure') {
              // Só os prefixos do sujeito: sem conta, sem perfis, sem chaves soltas, sem finalize.
              if (
                !lease ||
                job.accountId !== null ||
                job.userIds.length !== 0 ||
                job.objectKeys !== undefined ||
                !subjectErasurePrefixesValid(job.prefixes)
              )
                throw new Error('Job de apagamento do sujeito inválido')
              await (deps.deletePrefixes ?? r2DeleteUgcPrefixes)(job.prefixes)
            } else if (job.scope === 'pinta' || job.scope === 'studio-seal') {
              const keyShape = job.scope === 'pinta' ? pintaObjectKey : studioObjectKey
              if (
                job.prefixes.length !== 0 ||
                job.userIds.length !== 0 ||
                !Array.isArray(job.objectKeys) ||
                job.objectKeys.some((key) => typeof key !== 'string' || !keyShape.test(key))
              )
                throw new Error('Job de limpeza de objetos inválido')
              await (deps.deleteObjects ?? r2DeleteObjectsUgc)(job.objectKeys)
            } else if (job.scope === undefined) {
              // A limpeza da conta: as pastas do job mais as canônicas da conta e dos perfis.
              await (deps.deletePrefixes ?? r2DeleteUgcPrefixes)(accountCleanupPrefixes(job))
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
            const ack = await deps.gateway.gatewayFetchHmac<{ completed?: boolean }>(
              `/members/internal/creation-cleanups/${encodeURIComponent(job.id)}/complete`,
              lease ? { method: 'POST', body: lease } : { method: 'POST' },
            )
            if (ack.status >= 400) throw new Error(`ack ${ack.status}`)
            // Versão velha (o apagamento foi repetido com outra lista) ou já fechada por outro
            // trabalhador: o Members não confirma nada. Não é falha: nada mais a fazer aqui.
            if (lease && ack.body?.completed === false) continue
            completed += 1
          } catch (error) {
            failed += 1
            const message = error instanceof Error ? error.message : 'Falha desconhecida'
            await deps.gateway.gatewayFetchHmac(
              `/members/internal/creation-cleanups/${encodeURIComponent(job.id)}/fail`,
              {
                method: 'POST',
                body: { error: message, attempts: job.attempts, ...(lease ?? {}) },
              },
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
