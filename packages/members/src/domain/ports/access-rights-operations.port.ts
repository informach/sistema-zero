import type { AccessAction, AccessGrant, ResourceRef } from '@sistemazero/core/access-rights'
import type { ResolvedStaffAccessRightsAuthorization } from '@sistemazero/core/staff'
import type { WorkContinuityAuthorization } from '../access-rights/work-continuity-authorization'
import type { AccessWriteReceipt } from './access-rights-repository.port'

export type ManualGrantCommand = Readonly<{
  authorization: ResolvedStaffAccessRightsAuthorization
  operationId: string
  profileId: string
  resource: ResourceRef
  actions: readonly AccessAction[]
  startsAt: Date
  endsAt: Date | null
  reason: string
  actorUserId: string
}>

export type ManualRevokeCommand = Readonly<{
  authorization: ResolvedStaffAccessRightsAuthorization
  operationId: string
  sourceId: string
  reason: string
  cause: 'commercial_end' | 'security_revoked'
  actorUserId: string
}>

export type WorkStartRow = Readonly<{
  id: string
  profileId: string
  owner?: Readonly<{ kind: 'adult_account'; accountId: string }> | null
  work: ResourceRef
  licensedResource: ResourceRef
  sourceKind: string
  sourceId: string
  firstGrantId: string
  startedAt: Date
  allowedActions: AccessAction[]
}>

/** Linha candidata à continuidade: o início coberto e a última concessão da sua fonte. */
export type ContinuityCandidate = Readonly<{
  authorization?: WorkContinuityAuthorization
  workStartId: string
  profileId: string
  work: ResourceRef
  licensedResource: ResourceRef
  startedAtMs: number
  allowedActions: AccessAction[]
  sourceKind: string
  sourceId: string
  sourceState: string
  grant: Readonly<{
    resource: ResourceRef
    id: string
    sourceVersion: number
    beneficiaryKind: string
    beneficiaryId: string
    actions: AccessAction[]
    startsAtMs: number
    endsAtMs: number | null
    /** Quando a concessão deixou de valer (revisão ou revogação); `null` = vigente. */
    revokedAtMs: number | null
    policyVersion: string
    status: string
  }>
  allocation: Readonly<{
    id: string
    version: number
    state: string
    ownerKind: string
    ownerId: string
    startsAtMs: number
    endsAtMs: number | null
  }> | null
  ending: Readonly<{ cause: string; endedAtMs: number }> | null
  /** Início e fim reais do trecho (concessão × alocação); o fim já passou e não houve sucessor. */
  segmentStartMs: number
  segmentEndMs: number
}>

export type ContinuityIssue = Readonly<{
  authorization?: WorkContinuityAuthorization
  receiptId: string
  workStartId: string
  grantId: string
  allocationId: string | null
  cause: 'period_ended' | 'commercial_end' | 'security_revoked'
  coveredFrom: Date
  coveredUntil: Date
  profileId: string
  grants: readonly AccessGrant[]
}>

export type ShadowObservation = Readonly<{
  id: string
  surface: string
  profileId: string
  resource: ResourceRef
  action: AccessAction
  legacyAllowed: boolean
  licenseState: string
  outcome: string
  observedAt: Date
}>

export type LegacyRightGroup = Readonly<{
  accessType: string
  courseRef: string | null
  institution: boolean
  rights: number
  accounts: number
}>

/** Estado de direitos de um perfil, para a equipe (completo) e o responsável (projeção). */
export type ProfileAccessState = Readonly<{
  profileId: string
  sources: readonly Readonly<{
    kind: string
    id: string
    version: number
    state: string
    beneficiary: Readonly<{ kind: string; id: string }>
    profileCapacity: number | null
    updatedAt: string
    ending: Readonly<{ cause: string; endedAt: string }> | null
    manual: Readonly<{
      reason: string
      createdBy: string
      createdAt: string
      revokedBy: string | null
      revokeReason: string | null
      revokedAt: string | null
    }> | null
  }>[]
  grants: readonly Readonly<{
    id: string
    source: Readonly<{ kind: string; id: string; version: number }>
    resource: ResourceRef
    actions: readonly AccessAction[]
    startsAt: string
    endsAt: string | null
    status: string
    policyVersion: string
  }>[]
  allocations: readonly Readonly<{
    id: string
    source: Readonly<{ kind: string; id: string }>
    state: string
    version: number
    startsAt: string
    endsAt: string | null
  }>[]
  works: readonly Readonly<{
    id: string
    work: ResourceRef
    licensedResource: ResourceRef
    source: Readonly<{ kind: string; id: string }>
    startedAt: string
    continuity: readonly Readonly<{
      receiptId: string
      cause: string
      coveredUntil: string
      issuedGrantIds: readonly string[]
    }>[]
  }>[]
  decisions: readonly Readonly<{
    id: string
    resource: ResourceRef
    action: string
    decision: unknown
    decidedAt: string
  }>[]
}>

/**
 * De onde vem o acesso de uma família (melhoria do admin, ficha da família): as fontes com a
 * família como beneficiária (assinatura, compra familiar, bolsa), os direitos que elas dão e a
 * vaga de cada criança. Só leitura.
 */
export type FamilyAccessSources = Readonly<{
  familyId: string
  /** A família tem mais fontes ou direitos do que a leitura traz: a ficha avisa. */
  truncated: boolean
  sources: readonly Readonly<{
    kind: string
    id: string
    version: number
    state: string
    profileCapacity: number | null
    updatedAt: string
    ending: Readonly<{ cause: string; endedAt: string }> | null
  }>[]
  grants: readonly Readonly<{
    id: string
    source: Readonly<{ kind: string; id: string; version: number }>
    resource: ResourceRef
    actions: readonly AccessAction[]
    startsAt: string
    endsAt: string | null
    status: string
  }>[]
  allocations: readonly Readonly<{
    profileId: string
    source: Readonly<{ kind: string; id: string }>
    state: string
    startsAt: string
    endsAt: string | null
  }>[]
}>

export interface FamilyAccessSourcesReader {
  familySources(familyId: string): Promise<FamilyAccessSources>
}

/** Operação da equipe, continuidade, sombra e inventário, só sobre o schema do Members. */
export interface AccessRightsOperations {
  grantManual(
    command: ManualGrantCommand,
    now: Date,
  ): Promise<AccessWriteReceipt & { sourceId: string; grantId: string }>
  revokeManual(command: ManualRevokeCommand, now: Date): Promise<AccessWriteReceipt>
  profileState(profileId: string): Promise<ProfileAccessState>
  insertWorkStarts(
    rows: readonly WorkStartRow[],
    now: Date,
  ): Promise<readonly { id: string; sourceKind: string; sourceId: string }[]>
  continuityCandidates(now: Date, limit: number): Promise<ContinuityCandidate[]>
  issueContinuity(input: ContinuityIssue, now: Date): Promise<void>
  recordShadow(input: ShadowObservation): Promise<void>
  shadowSummary(since: Date): Promise<unknown>
  prune(
    cutoffs: Readonly<{ shadow: Date; decisions: Date }>,
    limit: number,
  ): Promise<{ shadow: number; decisions: number }>
  legacyRightGroups(now: Date): Promise<LegacyRightGroup[]>
}
