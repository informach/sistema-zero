import {
  type AccessAction,
  AccessGrantSchema,
  GrantSourceSchema,
  grantResourceCovers,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { z } from 'zod'
import type { ContinuityCandidate } from '../ports/access-rights-operations.port'
import { InvalidStateTransitionError } from '../shared/errors'
import { GrantAllocationSchema } from './access-facts'
import { stableAccessId } from './stable-id'

export const CONTINUITY_ACTIONS = ['continue', 'edit', 'execute', 'read', 'export'] as const
export const CONTINUABLE_WORK_KINDS = [
  'created_work',
  'activity_attempt',
  'activity_demo',
  'journey_execution',
  'assignment_variation_response',
] as const
export function isContinuityAction(
  action: AccessAction,
): action is (typeof CONTINUITY_ACTIONS)[number] {
  return CONTINUITY_ACTIONS.some((value) => value === action)
}
const continuable = ResourceRefSchema.refine(
  (resource) => CONTINUABLE_WORK_KINDS.some((kind) => kind === resource.kind),
  'Recurso não é trabalho próprio iniciado.',
)

/**
 * Recibo produzido pelo dono do conteúdo no encerramento: propriedade e intervalo
 * de cobertura são fatos persistidos. Não aceitar datas locais ou este recibo do body.
 * Um trabalho anterior à última renovação pode ter cobertura no período renovado.
 */
export const WorkCoverageReceiptSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    resource: continuable.readonly(),
    sourceGrantId: IdentityUuidSchema,
    source: GrantSourceSchema.readonly(),
    licensedResource: ResourceRefSchema.readonly(),
    workStartedAt: InstantSchema,
    coveredFrom: InstantSchema,
    coveredUntil: InstantSchema,
    allowedActions: z
      .array(z.enum(CONTINUITY_ACTIONS))
      .min(1)
      .max(CONTINUITY_ACTIONS.length)
      .refine((actions) => new Set(actions).size === actions.length)
      .readonly(),
  })
  .readonly()
export type WorkCoverageReceipt = z.infer<typeof WorkCoverageReceiptSchema>

export const WorkContinuityCommandSchema = z.strictObject({
  receipt: WorkCoverageReceiptSchema,
  grantAtCoverage: AccessGrantSchema,
  allocationAtCoverage: GrantAllocationSchema.nullable(),
  cause: z.enum(['period_ended', 'commercial_end', 'security_revoked']),
  grantIds: z.strictObject({ edit: IdentityUuidSchema, consult: IdentityUuidSchema }),
})
export type WorkContinuityCommand = z.infer<typeof WorkContinuityCommandSchema>
export const WORK_CONTINUITY_POLICY = 'work-continuity-30-90-v1'
const DAY = 86_400_000

/** Gera grants restritos ao trabalho; nunca renova editor livre, biblioteca ou Jornada inteira. */
export function buildWorkContinuity(input: WorkContinuityCommand, at: Date) {
  const command = WorkContinuityCommandSchema.parse(input)
  const { receipt, grantAtCoverage: grant, allocationAtCoverage: allocation } = command
  if (command.cause === 'security_revoked') return Object.freeze([])
  const fail = (): never => {
    throw new InvalidStateTransitionError(
      'Não há cobertura comprovada para a continuidade deste trabalho.',
    )
  }
  const begins = Date.parse(receipt.coveredFrom),
    ended = Date.parse(receipt.coveredUntil)
  if (
    !Number.isFinite(at.getTime()) ||
    ended > at.getTime() ||
    ended <= begins ||
    Date.parse(receipt.workStartedAt) >= ended ||
    begins < Date.parse(grant.startsAt) ||
    (grant.endsAt !== null && ended > Date.parse(grant.endsAt))
  )
    fail()
  const naturalEnds = [grant.endsAt, allocation?.endsAt]
    .filter((value) => value !== null && value !== undefined)
    .map((value) => Date.parse(value))
  if (
    command.cause === 'period_ended' &&
    (naturalEnds.length === 0 || ended !== Math.min(...naturalEnds))
  )
    fail()
  if (
    grant.source.kind === 'work_continuity' ||
    receipt.sourceGrantId !== grant.id ||
    receipt.source.kind !== grant.source.kind ||
    receipt.source.id !== grant.source.id ||
    receipt.source.version !== grant.source.version ||
    !grantResourceCovers(grant.resource, receipt.licensedResource)
  )
    fail()
  if (!grant.actions.some((action) => ['start', 'continue', 'edit', 'execute'].includes(action)))
    fail()
  if (
    ![
      'free_tool',
      'course',
      'journey',
      'activity_library',
      'digital_catalog',
      'legacy_collection',
      'activity_attempt',
      'activity_demo',
      'journey_execution',
      'assignment_variation_response',
      'created_work',
    ].includes(grant.resource.kind)
  )
    fail()
  if (
    grant.resource.kind === 'free_tool' &&
    (receipt.resource.kind !== 'created_work' || receipt.resource.tool !== grant.resource.tool)
  )
    fail()
  // A criação livre só tem continuidade pela ferramenta livre (ou pela própria obra).
  if (
    receipt.resource.kind === 'created_work' &&
    grant.resource.kind !== 'free_tool' &&
    grant.resource.kind !== 'created_work'
  )
    fail()
  if (
    [
      'created_work',
      'activity_attempt',
      'activity_demo',
      'journey_execution',
      'assignment_variation_response',
    ].includes(grant.resource.kind) &&
    JSON.stringify(grant.resource) !== JSON.stringify(receipt.resource)
  )
    fail()
  if (grant.beneficiary.kind === 'profile' && grant.beneficiary.profileId !== receipt.profileId)
    fail()
  if (allocation) {
    if (
      allocation.profileId !== receipt.profileId ||
      allocation.grantId !== grant.id ||
      Date.parse(allocation.startsAt) > begins ||
      (allocation.endsAt !== null && ended > Date.parse(allocation.endsAt)) ||
      (allocation.state === 'ended' && allocation.endsAt === null)
    )
      fail()
  }
  if (
    grant.beneficiary.kind === 'family' &&
    (allocation?.owner.kind !== 'family' ||
      allocation.owner.familyId !== grant.beneficiary.familyId)
  )
    fail()
  if (
    grant.beneficiary.kind === 'institution' &&
    (allocation?.owner.kind !== 'institution' ||
      allocation.owner.institutionId !== grant.beneficiary.institutionId)
  )
    fail()
  if (
    command.grantIds.edit === command.grantIds.consult ||
    command.grantIds.edit === grant.id ||
    command.grantIds.consult === grant.id
  )
    fail()

  const build = (id: string, actions: AccessAction[], days: number) =>
    AccessGrantSchema.parse({
      id,
      beneficiary: { kind: 'profile', profileId: receipt.profileId },
      source: { kind: 'work_continuity', id: receipt.id, version: 1 },
      resource: receipt.resource,
      actions,
      startsAt: receipt.coveredUntil,
      endsAt: new Date(ended + days * DAY).toISOString(),
      policyVersion: WORK_CONTINUITY_POLICY,
      status: 'active',
    })
  const editing = receipt.allowedActions.filter((action) =>
    ['continue', 'edit', 'execute'].includes(action),
  )
  const consultation = receipt.allowedActions.filter((action) =>
    ['read', 'export'].includes(action),
  )
  return Object.freeze([
    ...(editing.length ? [build(command.grantIds.edit, editing, 30)] : []),
    ...(consultation.length ? [build(command.grantIds.consult, consultation, 90)] : []),
  ])
}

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
    String(from),
    String(until),
  )
  // As ações provadas no início, limitadas ao que a concessão encerrada ainda permitia.
  const allowed = candidate.allowedActions
    .filter(isContinuityAction)
    .filter(
      (action) =>
        grant.actions.includes(action) ||
        (action === 'continue' && grant.actions.includes('start')),
    )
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
