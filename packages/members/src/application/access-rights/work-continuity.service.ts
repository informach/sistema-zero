import {
  type AccessAction,
  AccessGrantSchema,
  type ResourceRef,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { z } from 'zod'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { stableAccessId } from '../../domain/access-rights/stable-id'
import {
  buildWorkContinuity,
  WORK_CONTINUITY_POLICY,
} from '../../domain/access-rights/work-continuity'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type {
  AccessRightsOperations,
  ContinuityCandidate,
} from '../../domain/ports/access-rights-operations.port'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { WorkOwnership } from '../../domain/ports/work-ownership.port'

const CONTINUABLE = [
  'created_work',
  'activity_attempt',
  'journey_execution',
  'assignment_variation_response',
] as const
const CONTINUITY_ACTIONS: readonly AccessAction[] = [
  'continue',
  'edit',
  'execute',
  'read',
  'export',
]

/** Comando do dono do conteúdo logo depois de uma decisão positiva de início. */
export const RecordWorkStartSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  work: ResourceRefSchema.refine((ref) => (CONTINUABLE as readonly string[]).includes(ref.kind), {
    message: 'Recurso não é trabalho próprio iniciado.',
  }),
  licensedResource: ResourceRefSchema,
})
export type RecordWorkStart = z.infer<typeof RecordWorkStartSchema>

/** Ferramenta livre só cobre a própria criação; o resto exige o mesmo recurso iniciado. */
function licenseMatchesWork(licensed: ResourceRef, work: ResourceRef) {
  if (licensed.kind === 'free_tool')
    return work.kind === 'created_work' && work.tool === licensed.tool
  if (
    [
      'activity_attempt',
      'journey_execution',
      'assignment_variation_response',
      'created_work',
    ].includes(licensed.kind)
  )
    return JSON.stringify(licensed) === JSON.stringify(work)
  return ['course', 'journey', 'activity_library', 'legacy_collection'].includes(licensed.kind)
}

type Operations = Pick<
  AccessRightsOperations,
  'insertWorkStarts' | 'continuityCandidates' | 'issueContinuity'
>

/**
 * Continuidade 30/90 (proposta técnica, cap. 02 §5): o recibo nasce do início coberto e conferido
 * no servidor; no fim da fonte o worker emite concessões só para o trabalho iniciado, contadas do
 * término real. Atraso ou repetição do worker não prolonga o prazo; segurança não gera.
 */
export class WorkContinuityService {
  constructor(
    private readonly deps: {
      rights: Pick<AccessRightsRepository, 'evidence'>
      operations: Operations
      ownership: WorkOwnership
      clock: () => Date
      logger: Logger
    },
  ) {}

  async recordStart(input: RecordWorkStart) {
    const command = RecordWorkStartSchema.parse(input)
    if (!licenseMatchesWork(command.licensedResource, command.work))
      throw new AccessDeniedError('Esta licença não cobre este trabalho.')
    if (
      command.work.kind === 'created_work' &&
      !(await this.deps.ownership.owns(command.profileId, command.work))
    )
      throw new AccessDeniedError('Este trabalho não pertence ao perfil.')
    const now = this.deps.clock()
    const selection = {
      profileId: command.profileId,
      resource: command.licensedResource,
      action: 'start' as const,
    }
    const coverage = licenseCoverage(selection, await this.deps.rights.evidence(selection), now)
    if (coverage.state !== 'covered')
      throw new AccessDeniedError('Não há licença atual para iniciar este trabalho.')
    const rows = coverage.grants
      .filter((evidence) => evidence.grant.source.kind !== 'work_continuity')
      .map((evidence) => {
        const allowed = CONTINUITY_ACTIONS.filter(
          (action) =>
            evidence.grant.actions.includes(action) ||
            (action === 'continue' && evidence.grant.actions.includes('start')),
        )
        return {
          id: stableAccessId(
            'work-start',
            command.profileId,
            JSON.stringify(command.work),
            evidence.grant.source.kind,
            evidence.grant.source.id,
          ),
          profileId: command.profileId,
          work: command.work,
          licensedResource: command.licensedResource,
          sourceKind: evidence.grant.source.kind,
          sourceId: evidence.grant.source.id,
          firstGrantId: evidence.grant.id,
          startedAt: now,
          allowedActions: allowed,
        }
      })
      .filter((row) => row.allowedActions.length > 0)
    if (!rows.length)
      throw new AccessDeniedError('A licença atual não permite continuar o trabalho.')
    return this.deps.operations.insertWorkStarts(rows, now)
  }

  /** Um ciclo do worker; devolve quantos recibos foram resolvidos. */
  async runCycle(limit = 100): Promise<number> {
    const now = this.deps.clock()
    const candidates = await this.deps.operations.continuityCandidates(now, limit)
    let resolved = 0
    for (const candidate of candidates) {
      try {
        if (await this.resolve(candidate, now)) resolved += 1
      } catch (error) {
        this.deps.logger.error('access.continuity.failed', {
          error: error instanceof Error ? error.name : 'unknown',
        })
      }
    }
    return resolved
  }

  private async resolve(candidate: ContinuityCandidate, now: Date): Promise<boolean> {
    const { grant, allocation, ending } = candidate
    const grantEnd = grant.endsAtMs ?? Number.POSITIVE_INFINITY
    const allocationEnd =
      allocation?.state === 'ended' && allocation.endsAtMs !== null
        ? allocation.endsAtMs
        : Number.POSITIVE_INFINITY
    const revokedAt =
      candidate.sourceState === 'revoked'
        ? (ending?.endedAtMs ?? candidate.sourceUpdatedAtMs)
        : Number.POSITIVE_INFINITY
    const natural = Math.min(grantEnd, allocationEnd)
    const byRevocation = revokedAt <= natural
    const until = byRevocation ? revokedAt : natural
    if (!Number.isFinite(until) || until > now.getTime()) return false
    const cause = byRevocation
      ? ending?.cause === 'security_revoked'
        ? 'security_revoked'
        : 'commercial_end'
      : 'period_ended'
    const from = Math.max(grant.startsAtMs, allocation?.startsAtMs ?? grant.startsAtMs)
    const receiptId = stableAccessId('work-continuity', candidate.workStartId, grant.id)
    let grants: ReturnType<typeof AccessGrantSchema.parse>[] = []
    if (from < until && candidate.startedAtMs < until) {
      const grantAtCoverage = AccessGrantSchema.parse({
        id: grant.id,
        beneficiary:
          grant.beneficiaryKind === 'profile'
            ? { kind: 'profile', profileId: grant.beneficiaryId }
            : grant.beneficiaryKind === 'family'
              ? { kind: 'family', familyId: grant.beneficiaryId }
              : { kind: 'institution', institutionId: grant.beneficiaryId },
        source: {
          kind: candidate.sourceKind,
          id: candidate.sourceId,
          version: grant.sourceVersion,
        },
        resource: candidate.licensedResource,
        actions: grant.actions,
        startsAt: new Date(grant.startsAtMs).toISOString(),
        endsAt: grant.endsAtMs === null ? null : new Date(grant.endsAtMs).toISOString(),
        policyVersion: grant.policyVersion,
        status: grant.status,
      })
      try {
        grants = [
          ...buildWorkContinuity(
            {
              receipt: {
                id: receiptId,
                profileId: candidate.profileId,
                resource: candidate.work,
                sourceGrantId: grant.id,
                source: grantAtCoverage.source,
                licensedResource: candidate.licensedResource,
                workStartedAt: new Date(candidate.startedAtMs).toISOString(),
                coveredFrom: new Date(from).toISOString(),
                coveredUntil: new Date(until).toISOString(),
                allowedActions: candidate.allowedActions.filter((action) =>
                  CONTINUITY_ACTIONS.includes(action),
                ) as ('continue' | 'edit' | 'execute' | 'read' | 'export')[],
              },
              grantAtCoverage,
              allocationAtCoverage: allocation
                ? {
                    grantId: grant.id,
                    profileId: candidate.profileId,
                    owner:
                      allocation.ownerKind === 'family'
                        ? { kind: 'family', familyId: allocation.ownerId }
                        : { kind: 'institution', institutionId: allocation.ownerId },
                    state: allocation.state === 'ended' ? 'ended' : 'active',
                    startsAt: new Date(allocation.startsAtMs).toISOString(),
                    endsAt:
                      allocation.endsAtMs === null
                        ? null
                        : new Date(allocation.endsAtMs).toISOString(),
                    version: allocation.version,
                  }
                : null,
              cause,
              grantIds: {
                edit: stableAccessId('continuity-edit', receiptId),
                consult: stableAccessId('continuity-consult', receiptId),
              },
            },
            now,
          ),
        ]
      } catch (error) {
        this.deps.logger.warn('access.continuity.not_eligible', {
          error: error instanceof Error ? error.name : 'unknown',
        })
        grants = []
      }
    }
    await this.deps.operations.issueContinuity(
      {
        receiptId,
        workStartId: candidate.workStartId,
        grantId: grant.id,
        cause,
        coveredFrom: new Date(Math.min(from, until)),
        coveredUntil: new Date(until),
        profileId: candidate.profileId,
        grants,
      },
      now,
    )
    return true
  }
}

export { WORK_CONTINUITY_POLICY }
