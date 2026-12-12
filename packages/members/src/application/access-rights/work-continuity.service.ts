import { AccessGrantSchema } from '@sistemazero/core/access-rights'
import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import type { Logger } from '@sistemazero/core/logging'
import { stableAccessId } from '../../domain/access-rights/stable-id'
import {
  buildWorkContinuity,
  WORK_CONTINUITY_POLICY,
} from '../../domain/access-rights/work-continuity'
import {
  assertWorkStartResource,
  CONTINUITY_ACTIONS,
  OriginalWorkStart,
  type RecordWorkStart,
  RecordWorkStartSchema,
} from '../../domain/access-rights/work-start'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type {
  AccessRightsOperations,
  ContinuityCandidate,
} from '../../domain/ports/access-rights-operations.port'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { WorkOwnership } from '../../domain/ports/work-ownership.port'

export { type RecordWorkStart, RecordWorkStartSchema } from '../../domain/access-rights/work-start'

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
  async prepareStart(
    input: RecordWorkStart,
    at?: Date,
    admittedGrantIds?: readonly string[],
    facts: Pick<AccessRightsRepository, 'evidence'> = this.deps.rights,
    originalWindow?: AuthorityWindowClock,
  ) {
    const window =
      originalWindow ??
      createAuthorityWindow({
        clock: this.deps.clock,
        unavailable: () =>
          new AccessDeniedError('O prazo de início terminou. Confira o acesso novamente.'),
      })
    const readEvidence = facts.evidence.bind(facts)
    const originalAt = at === undefined ? undefined : new Date(at.getTime())
    const grantIds = admittedGrantIds === undefined ? undefined : [...admittedGrantIds]
    const command = RecordWorkStartSchema.parse(input)
    assertWorkStartResource(command)
    if (
      command.work.kind === 'created_work' &&
      !(await this.deps.ownership.owns(command.profileId, command.work))
    )
      throw new AccessDeniedError('Este trabalho não pertence ao perfil.')
    const now = originalAt ?? this.deps.clock()
    const selection = {
      profileId: command.profileId,
      resource: command.licensedResource,
      action: 'start' as const,
    }
    const evidence = await readEvidence(selection, { window })
    window.current()
    return OriginalWorkStart.prepare(command, evidence, now, grantIds, window)
  }
  async recordStart(input: RecordWorkStart) {
    // This generic/internal entry has no adult demo ownership authority. Only its native writer
    // may prepare evidence and persist it atomically with the real owned demo.
    if (input.work.kind === 'activity_demo' || input.owner !== undefined)
      throw new AccessDeniedError('Demonstrações exigem o início nativo do dono adulto.')
    const prepared = await this.prepareStart(input)
    const result = await this.deps.operations.insertWorkStarts(prepared.rows, prepared.startedAt)
    prepared.assertCurrent()
    return result
  }
  /**
   * Um ciclo do worker: repete lotes enquanto vierem cheios (com teto), para um fim em massa não
   * deixar crianças horas sem a própria obra. Devolve quantos recibos foram resolvidos.
   */
  async runCycle(limit = 100, maxBatches = 20): Promise<number> {
    let resolved = 0
    for (let batch = 0; batch < maxBatches; batch += 1) {
      const now = this.deps.clock()
      const candidates = await this.deps.operations.continuityCandidates(now, limit)
      let progressed = 0
      for (const candidate of candidates) {
        try {
          await this.resolve(candidate, now)
          progressed += 1
        } catch (error) {
          this.deps.logger.error('access.continuity.failed', {
            error: error instanceof Error ? error.name : 'unknown',
          })
        }
      }
      resolved += progressed
      if (candidates.length < limit || progressed === 0) break
    }
    return resolved
  }
  private async resolve(candidate: ContinuityCandidate, now: Date): Promise<void> {
    await this.deps.operations.issueContinuity(
      projectWorkContinuity(candidate, now, this.deps.logger),
      now,
    )
  }
}
export { WORK_CONTINUITY_POLICY }

/** One native policy projection, reused for synchronous work access without waiting for the worker. */
export function projectWorkContinuity(
  candidate: ContinuityCandidate,
  now: Date,
  logger?: Pick<Logger, 'warn'>,
) {
  const { grant, allocation, ending } = candidate
  const until = candidate.segmentEndMs
  const from = candidate.segmentStartMs
  // A causa do fim: a revogação da fonte (comercial ou de segurança), a substituição da concessão
  // por uma revisão sem o recurso (comercial) ou o fim natural do período/alocação.
  const revoked = grant.revokedAtMs !== null && grant.revokedAtMs === until
  const cause: 'period_ended' | 'commercial_end' | 'security_revoked' =
    candidate.sourceState === 'revoked' && ending?.cause === 'security_revoked'
      ? 'security_revoked'
      : revoked
        ? 'commercial_end'
        : 'period_ended'
  const receiptId = stableAccessId(
    'work-continuity',
    candidate.workStartId,
    grant.id,
    allocation?.id ?? 'profile',
  )
  // As ações provadas no início, limitadas ao que a concessão encerrada ainda permitia.
  const allowed = candidate.allowedActions.filter(
    (action) =>
      CONTINUITY_ACTIONS.includes(action) &&
      (grant.actions.includes(action) ||
        (action === 'continue' && grant.actions.includes('start'))),
  ) as ('continue' | 'edit' | 'execute' | 'read' | 'export')[]
  let grants: ReturnType<typeof AccessGrantSchema.parse>[] = []
  if (
    allowed.length > 0 &&
    Number.isFinite(until) &&
    until <= now.getTime() &&
    from < until &&
    candidate.startedAtMs < until
  ) {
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
      resource: grant.resource,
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
              allowedActions: allowed,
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
      logger?.warn('access.continuity.not_eligible', {
        error: error instanceof Error ? error.name : 'unknown',
      })
      grants = []
    }
  }
  return {
    ...(candidate.authorization ? { authorization: candidate.authorization } : {}),
    receiptId,
    workStartId: candidate.workStartId,
    grantId: grant.id,
    allocationId: allocation?.id ?? null,
    cause,
    coveredFrom: new Date(Math.min(from, until)),
    coveredUntil: new Date(until),
    profileId: candidate.profileId,
    grants,
  }
}
