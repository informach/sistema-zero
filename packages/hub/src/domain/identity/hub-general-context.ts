import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { z } from 'zod'
import { DomainError } from '../shared/errors'
import type { HubActorIdentityContext } from './hub-actor-identity'
import { HubActorIdentityDeniedError, HubActorIdentityUnavailableError } from './hub-actor-identity'

export class HubSubjectClassificationRequiredError extends DomainError {
  readonly code = 'HUB_SUBJECT_CLASSIFICATION_REQUIRED'
  constructor() {
    super('Este registro precisa de conferência de identidade antes desta operação.')
  }
}
export class HubGeneralStorageUnavailableError extends DomainError {
  readonly code = 'HUB_GENERAL_STORAGE_UNAVAILABLE'
  constructor() {
    super('Não foi possível concluir a operação privada da comunidade.')
  }
}
export const HubSubjectSnapshotSchema = z
  .strictObject({
    subjectKind: z.enum(['adult_account', 'learner_profile']),
    subjectId: IdentityUuidSchema,
    creatorAccountSnapshotId: IdentityUuidSchema,
    subjectCreatedAt: z.iso.datetime({ precision: 6 }).nullable(),
  })
  .superRefine((value, ctx) => {
    if (
      (value.subjectKind === 'adult_account' &&
        (value.subjectId !== value.creatorAccountSnapshotId || value.subjectCreatedAt !== null)) ||
      (value.subjectKind === 'learner_profile' && value.subjectCreatedAt === null)
    )
      ctx.addIssue({ code: 'custom', message: 'Origem adulta divergente.' })
  })
  .readonly()
export type HubSubjectSnapshot = z.infer<typeof HubSubjectSnapshotSchema>
export type HubGeneralTarget = Readonly<{
  kind: 'thread' | 'comment' | 'attachment' | 'report' | 'appeal'
  id: string
}>

export function hubSubjectSnapshot(context: HubActorIdentityContext): HubSubjectSnapshot {
  context.assertCurrent()
  const identity = context.identity
  return HubSubjectSnapshotSchema.parse({
    subjectKind: identity.kind,
    subjectId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    creatorAccountSnapshotId:
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId,
    subjectCreatedAt: identity.kind === 'learner_profile' ? context.generationCreatedAt : null,
  })
}
export function assertHubSubjectUser(
  context: HubActorIdentityContext | undefined,
  userId?: string,
) {
  if (!context) throw new HubActorIdentityUnavailableError()
  const subject = hubSubjectSnapshot(context)
  if (userId !== undefined && subject.subjectId !== userId)
    throw new HubSubjectClassificationRequiredError()
  return { context, subject }
}
export function sameHubSubject(a: HubSubjectSnapshot, b: HubSubjectSnapshot) {
  return (
    a.subjectKind === b.subjectKind &&
    a.subjectId === b.subjectId &&
    a.creatorAccountSnapshotId === b.creatorAccountSnapshotId &&
    a.subjectCreatedAt === b.subjectCreatedAt
  )
}

export function requireHubGeneralStaff(context: HubActorIdentityContext | undefined) {
  const current = assertHubSubjectUser(context).context
  if (
    current.kind !== 'adult_account' ||
    !['admin', 'superadmin', 'staff'].includes(current.currentRole)
  )
    throw new HubActorIdentityDeniedError()
  return current
}

export class HubInstitutionAuthorityUnavailableError extends DomainError {
  readonly code = 'HUB_INSTITUTION_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Esta ação exige a autorização institucional atual, ainda indisponível neste fluxo.')
  }
}

export class HubLegacyOperationRetiredError extends DomainError {
  readonly code = 'HUB_LEGACY_OPERATION_RETIRED'
  constructor() {
    super('Use o fluxo canônico de operações da comunidade.')
  }
}

/** As escritas do painel preservam o RBAC TEAM_ADMIN do gateway, agora com papel atual. */
export function requireHubGeneralModerator(context: HubActorIdentityContext | undefined) {
  const current = requireHubGeneralStaff(context)
  if (!TEAM_ADMIN_ROLES.some((role) => role === current.currentRole))
    throw new HubActorIdentityDeniedError()
  return current
}
