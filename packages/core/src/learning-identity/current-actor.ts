import { OwnRegularSessionScopeSchema, type ResolvedOwnRegularSession } from '../account-session'
import { canonicalJson } from '../creations/content-fingerprint'
import { DomainError } from '../errors'
import type { LearnerCustody } from '../family-identity'
import { sha256Hex } from '../security/hash'
import {
  type AccountSessionLearningStorageContext,
  AccountSessionLearningStorageContextSchema,
  canonicalLearningEventDeliveryLifecycle,
  type LearnerStorageScope,
  LearnerStorageScopeSchema,
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
  type LearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
  type LearningStorageIdentity,
  learningDeliverySubject,
} from './index'
import {
  type LearnerLegacyAccessOriginV2Scope,
  LearnerLegacyAccessOriginV2ScopeSchema,
} from './legacy-access-origin-v2'
import { OwnedLearningProfileScopeSchema, type ResolvedOwnedLearningProfile } from './owned-profile'

export class CurrentLearningActorDeniedError extends DomainError {
  readonly code = 'CURRENT_LEARNING_ACTOR_DENIED'
  constructor() {
    super('A sessão não autoriza esta identidade.')
  }
}
export class CurrentLearningActorUnavailableError extends DomainError {
  readonly code = 'CURRENT_LEARNING_ACTOR_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a identidade atual.')
  }
}
/** Requested facts belong to this operation, never to mutable ambient state. */
export type CurrentLearningActorRequirements = { includeFamilyMembership?: true }

export type CurrentLearningActorFrames =
  | { kind: 'adult_account'; session: unknown; lifecycle: unknown }
  | { kind: 'owned_learner_profile'; ownership: unknown; lifecycle: unknown }
  | { kind: 'learner_profile'; study: unknown; origin: unknown; lifecycle: unknown }
export type CurrentLearningActorAcceptedFrames =
  | Readonly<{
      kind: 'owned_learner_profile'
      ownership: ResolvedOwnedLearningProfile
      lifecycle: LearningEventDeliveryLifecycle
    }>
  | Readonly<{
      kind: 'adult_account'
      session: ResolvedOwnRegularSession
      lifecycle: LearningEventDeliveryLifecycle
    }>
  | Readonly<{
      kind: 'learner_profile'
      study: Extract<LearnerStorageScope, { state: 'resolved' }>
      origin: Extract<LearnerLegacyAccessOriginV2Scope, { state: 'resolved' }>
      lifecycle: LearningEventDeliveryLifecycle
    }>
type CommonProjection = Readonly<{
  generationCreatedAt: string
  authorizerAccountId: string
  familyMembership?: NonNullable<ResolvedOwnRegularSession['familyMembership']>
}>
type Projection = CommonProjection &
  (
    | Readonly<{
        kind: 'owned_learner_profile'
        identity: Extract<LearningStorageIdentity, { kind: 'learner_profile' }>
        currentRole: ResolvedOwnRegularSession['role']
        financialOrigin: Readonly<{ state: 'known'; accountId: string; familyId: null }>
        authorizationVersion: number
        currentUserVersion: number
        profileAgeVersion: number
        custody: null
        registrationKind: 'owned_profile'
      }>
    | Readonly<{
        kind: 'adult_account'
        identity: Extract<LearningStorageIdentity, { kind: 'adult_account' }>
        currentRole: ResolvedOwnRegularSession['role']
        financialOrigin: Readonly<{ state: 'known'; accountId: string; familyId: null }>
        authorizationVersion: null
        currentUserVersion: number
        custody: null
        registrationKind: 'adult_account'
      }>
    | Readonly<{
        kind: 'learner_profile'
        identity: Extract<LearningStorageIdentity, { kind: 'learner_profile' }>
        currentRole: 'aluno'
        adultSelf?: NonNullable<Extract<LearnerStorageScope, { state: 'resolved' }>['adultSelf']>
        /** Current commercial waiver; never a pedagogical role or an adult namespace. */
        teamAccess?: NonNullable<
          Extract<LearnerLegacyAccessOriginV2Scope, { state: 'resolved' }>['teamAccess']
        >
        financialOrigin: Readonly<{
          state: 'known'
          accountId: string | null
          familyId: string | null
          allocationRequired?: true
        }>
        authorizationVersion: number
        currentUserVersion: null
        custody: LearnerCustody | null
        registrationKind: 'custody' | 'legacy_private'
      }>
  )
export type CurrentLearningActorContext = Projection &
  Readonly<{
    actor: LearningDeliveryActor
    frames: CurrentLearningActorAcceptedFrames
    frameHash: string
    checkedAt: string
    validUntil: string
    observedAt: string
    closed: boolean
    remainingMs: number
    assertCurrent(): number
    recapture(): Promise<CurrentLearningActorContext>
  }>

/** Authentication form and physical storage identity remain separate. No license is projected. */
export function currentLearningStorageContext(
  source: CurrentLearningActorContext,
): AccountSessionLearningStorageContext {
  source.assertCurrent()
  const frame = source.frames
  if (source.kind !== frame.kind) throw new CurrentLearningActorUnavailableError()
  const executionWindow = { checkedAt: source.checkedAt, validUntil: source.validUntil }
  return AccountSessionLearningStorageContextSchema.parse(
    frame.kind === 'adult_account'
      ? { kind: 'adult_account', accountId: frame.session.accountId, executionWindow }
      : frame.kind === 'owned_learner_profile'
        ? { kind: 'owned_learner_profile', scope: frame.ownership, executionWindow }
        : { kind: 'learner_profile', scope: frame.study, executionWindow },
  )
}
function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}

/** Private operation only: all captures share one original JWT/2s window and a terminal monotonic latch. */
export function beginCurrentLearningActor(
  input: LearningDeliveryActor,
  clock: () => Date,
  operationId: string,
  errors: { denied: new () => DomainError; unavailable: new () => DomainError } = {
    denied: CurrentLearningActorDeniedError,
    unavailable: CurrentLearningActorUnavailableError,
  },
  monotonic: () => number = () => performance.now(),
  permissions: { includeTeamAccess?: true; includeFamilyMembership?: true } = {},
) {
  const actor = freeze(LearningDeliveryActorSchema.parse(input)),
    started = clock().getTime(),
    monotonicStarted = monotonic(),
    jwtExpiresAt = Date.parse(actor.sessionExpiresAt)
  let deadline = Math.min(started + 2000, jwtExpiresAt),
    budget = deadline - started,
    last = started,
    lastMonotonic = monotonicStarted,
    terminal: DomainError | null = null,
    anchor: string | null = null
  const fail = (denied = false): never => {
    terminal ??= denied ? new errors.denied() : new errors.unavailable()
    throw terminal
  }
  const assertCurrent = () => {
    const at = clock().getTime(),
      elapsed = monotonic()
    if (terminal) throw terminal
    if (
      !Number.isFinite(at) ||
      !Number.isFinite(started) ||
      !Number.isFinite(monotonicStarted) ||
      !Number.isFinite(elapsed) ||
      !Number.isFinite(budget) ||
      at < last ||
      elapsed < lastMonotonic ||
      at >= deadline ||
      elapsed - monotonicStarted >= budget
    )
      fail()
    last = at
    lastMonotonic = elapsed
    return at
  }
  const narrow = (window: { checkedAt: string; validUntil: string }) => {
    const at = assertCurrent(),
      checked = Date.parse(window.checkedAt),
      until = Date.parse(window.validUntil)
    if (
      !Number.isFinite(checked) ||
      !Number.isFinite(until) ||
      checked > at ||
      until <= checked ||
      until > checked + 2000
    )
      fail()
    // Absolute epochs alone can lengthen a short lease when hosts disagree on UTC.
    // Every factual lease also caps elapsed time from BEFORE the original RPC.
    budget = Math.min(budget, until - checked, jwtExpiresAt - checked)
    deadline = Math.min(deadline, until, started + budget)
    assertCurrent()
  }
  const remainingMs = () => {
    const at = assertCurrent()
    return Math.max(
      1,
      Math.floor(Math.min(deadline - at, budget - (lastMonotonic - monotonicStarted))),
    )
  }
  const lifecycleRequest = freeze(
    LearningEventDeliveryLifecycleRequestSchema.parse({
      purpose: 'learning_event_delivery_lifecycle' as const,
      operationId,
      subjects: [learningDeliverySubject(actor)],
    }),
  )
  assertCurrent()
  const sessionFrame = (input: unknown) => {
    if (actor.kind !== 'adult_account') return fail()
    const session = OwnRegularSessionScopeSchema.parse(input),
      expected = {
        purpose: 'own_regular_session',
        actor: { userId: actor.accountId, sessionId: actor.sessionId },
        ...(permissions.includeFamilyMembership ? { includeFamilyMembership: true } : {}),
      }
    if (canonicalJson(session.request) !== canonicalJson(expected)) return fail()
    if (session.state !== 'resolved') return fail(true)
    narrow(session)
    return session
  }
  const studyFrame = (input: unknown) => {
    if (actor.kind !== 'learner_profile') return fail()
    const study = LearnerStorageScopeSchema.parse(input)
    if (canonicalJson(study.actor) !== canonicalJson(actor.actor)) return fail()
    if (study.state !== 'resolved') return fail(true)
    narrow(study)
    return study
  }
  const ownershipFrame = (input: unknown) => {
    if (actor.kind !== 'owned_learner_profile') return fail()
    const ownership = OwnedLearningProfileScopeSchema.parse(input)
    const expected = {
      purpose: 'own_learning_profile',
      ...(permissions.includeFamilyMembership ? { includeFamilyMembership: true } : {}),
      actor: { userId: actor.accountId, profileId: actor.profileId, sessionId: actor.sessionId },
    }
    if (canonicalJson(ownership.request) !== canonicalJson(expected)) return fail()
    if (ownership.state !== 'resolved') return fail(true)
    narrow(ownership)
    return ownership
  }
  const originFrame = (input: unknown) => {
    if (actor.kind !== 'learner_profile') return fail()
    const origin = LearnerLegacyAccessOriginV2ScopeSchema.parse(input),
      expected = {
        purpose: 'learner_legacy_access_origin_v2',
        actor: actor.actor,
        ...(permissions.includeTeamAccess ? { includeTeamAccess: true } : {}),
      }
    if (canonicalJson(origin.request) !== canonicalJson(expected)) return fail()
    if (origin.state !== 'resolved') return fail(true)
    narrow(origin)
    return origin
  }
  const lifecycleFrame = (input: unknown) => {
    const lifecycle = LearningEventDeliveryLifecycleSchema.parse(input)
    if (
      canonicalJson(lifecycle.request) !== canonicalJson(lifecycleRequest) ||
      lifecycle.snapshotHash !== sha256Hex(canonicalLearningEventDeliveryLifecycle(lifecycle))
    )
      return fail()
    narrow(lifecycle)
    const record = lifecycle.records[0]
    if (record?.kind === 'adult_account') {
      if (!record.account?.active) return fail(true)
    } else if (record?.kind === 'learner_profile') {
      if (
        record.profile?.status !== 'active' ||
        record.profile.admissionState !== 'ready' ||
        (record.profile.registrationKind === 'unproven' && actor.kind !== 'owned_learner_profile')
      )
        return fail(true)
    } else return fail()
    return lifecycle
  }
  /** A schema-valid, echoed denial is terminal when observed; later/irrelevant sources cannot replace it. */
  const observe = (
    kind: 'session' | 'study' | 'origin' | 'ownership' | 'lifecycle',
    input: unknown,
  ): unknown => {
    try {
      assertCurrent()
      const frame =
        kind === 'session'
          ? sessionFrame(input)
          : kind === 'study'
            ? studyFrame(input)
            : kind === 'origin'
              ? originFrame(input)
              : kind === 'ownership'
                ? ownershipFrame(input)
                : lifecycleFrame(input)
      assertCurrent()
      return freeze(frame)
    } catch (error) {
      if (error instanceof errors.denied || error instanceof errors.unavailable) throw error
      return fail()
    }
  }
  function accept(
    inputFrames: CurrentLearningActorFrames,
    recapture: () => Promise<CurrentLearningActorContext>,
  ): CurrentLearningActorContext {
    try {
      assertCurrent()
      const lifecycle = lifecycleFrame(inputFrames.lifecycle)
      const record = lifecycle.records[0]
      let projection: Projection, frames: CurrentLearningActorAcceptedFrames
      if (actor.kind === 'adult_account' && inputFrames.kind === 'adult_account') {
        const session = sessionFrame(inputFrames.session)
        if (record?.kind !== 'adult_account' || record.accountId !== actor.accountId) return fail()
        if (!record.account?.active) return fail(true)
        projection = {
          kind: 'adult_account',
          identity: { kind: 'adult_account', accountId: actor.accountId },
          generationCreatedAt: record.account.createdAt,
          authorizerAccountId: actor.accountId,
          currentRole: session.role,
          ...(session.familyMembership ? { familyMembership: session.familyMembership } : {}),
          financialOrigin: { state: 'known', accountId: actor.accountId, familyId: null },
          authorizationVersion: null,
          currentUserVersion: session.userVersion,
          custody: null,
          registrationKind: 'adult_account',
        }
        frames = { kind: 'adult_account', session, lifecycle }
      } else if (
        actor.kind === 'owned_learner_profile' &&
        inputFrames.kind === 'owned_learner_profile'
      ) {
        const ownership = ownershipFrame(inputFrames.ownership)
        if (record?.kind !== 'learner_profile' || record.profileId !== actor.profileId)
          return fail()
        const profile = record.profile
        if (profile?.status !== 'active' || profile.admissionState !== 'ready') return fail(true)
        if (
          profile.createdAt !== ownership.authCreatedAtUTC6 ||
          profile.creatorAccountSnapshotId !== ownership.identity.creatorAccountSnapshotId ||
          (ownership.identity.creatorAccountSnapshotId === null &&
            canonicalJson(profile.provenance) !== canonicalJson(ownership.identity.provenance))
        )
          return fail()
        projection = {
          kind: 'owned_learner_profile',
          identity: ownership.identity,
          generationCreatedAt: profile.createdAt,
          authorizerAccountId: actor.accountId,
          currentRole: ownership.session.role,
          ...(ownership.session.familyMembership
            ? { familyMembership: ownership.session.familyMembership }
            : {}),
          financialOrigin: { state: 'known', accountId: actor.accountId, familyId: null },
          authorizationVersion: ownership.ownershipVersion,
          currentUserVersion: ownership.session.userVersion,
          profileAgeVersion: ownership.profileAgeVersion,
          custody: null,
          registrationKind: 'owned_profile',
        }
        frames = { kind: 'owned_learner_profile', ownership, lifecycle }
      } else if (actor.kind === 'learner_profile' && inputFrames.kind === 'learner_profile') {
        const study = studyFrame(inputFrames.study),
          origin = originFrame(inputFrames.origin)
        const familyId = study.verifiedActor.familyId
        if (
          canonicalJson(study.identity) !== canonicalJson(origin.identity) ||
          study.authorizationVersion !== origin.authorizationVersion ||
          familyId !== (origin.family?.familyId ?? null)
        )
          return fail()
        if (record?.kind !== 'learner_profile' || record.profileId !== actor.actor.profileId)
          return fail()
        const profile = record.profile
        if (
          profile?.status !== 'active' ||
          profile.admissionState !== 'ready' ||
          profile.registrationKind === 'unproven'
        )
          return fail(true)
        if (
          profile.creatorAccountSnapshotId !== study.identity.creatorAccountSnapshotId ||
          (study.identity.creatorAccountSnapshotId === null &&
            (canonicalJson(profile.provenance) !== canonicalJson(study.identity.provenance) ||
              study.authCreatedAtUTC6 !== profile.createdAt)) ||
          (profile.custody?.kind === 'family_account' ? profile.custody.familyId : null) !==
            familyId
        )
          return fail()
        if (profile.custody === null && profile.registrationKind !== 'legacy_private')
          return fail(true)
        // As fontes paralelas precisam atestar o mesmo registro e sua modalidade de custódia.
        if (origin.financialOrigin.kind === 'legacy_private') {
          if (profile.registrationKind !== 'legacy_private' || profile.custody !== null)
            return fail()
        } else if (origin.financialOrigin.kind === 'profile_allocation') {
          if (
            origin.financialOrigin.familyId !== familyId ||
            (profile.registrationKind === 'custody' && profile.custody?.kind !== 'family_account')
          )
            return fail()
        } else if (
          profile.registrationKind !== 'custody' ||
          profile.custody?.kind !== 'family_account' ||
          profile.custody.familyId !== origin.financialOrigin.familyId
        )
          return fail()
        projection = {
          kind: 'learner_profile',
          identity: study.identity,
          generationCreatedAt: profile.createdAt,
          authorizerAccountId: actor.actor.userId,
          currentRole: 'aluno',
          ...(origin.teamAccess ? { teamAccess: origin.teamAccess } : {}),
          financialOrigin: {
            state: 'known',
            accountId: origin.financialOrigin.accountId,
            familyId: origin.family?.familyId ?? null,
            ...(origin.financialOrigin.kind === 'profile_allocation'
              ? { allocationRequired: true as const }
              : {}),
          },
          authorizationVersion: study.authorizationVersion,
          ...(study.adultSelf ? { adultSelf: study.adultSelf } : {}),
          currentUserVersion: null,
          custody: profile.custody,
          registrationKind: profile.registrationKind,
        }
        frames = { kind: 'learner_profile', study, origin, lifecycle }
      } else return fail()
      const seal = canonicalJson(projection)
      if (anchor !== null && anchor !== seal) return fail()
      anchor = seal
      freeze(projection)
      freeze(frames)
      assertCurrent()
      return Object.freeze({
        ...projection,
        actor,
        frames,
        frameHash: sha256Hex(canonicalJson(frames)),
        checkedAt: new Date(started).toISOString(),
        get validUntil() {
          return new Date(deadline).toISOString()
        },
        get observedAt() {
          return new Date(last).toISOString()
        },
        get closed() {
          return terminal !== null
        },
        get remainingMs() {
          return remainingMs()
        },
        assertCurrent,
        recapture,
      })
    } catch (error) {
      if (error instanceof errors.denied || error instanceof errors.unavailable) throw error
      return fail()
    }
  }
  return {
    actor,
    lifecycleRequest,
    accept,
    observe,
    assertCurrent,
    failUnavailable: () => fail(),
    get remainingMs() {
      return remainingMs()
    },
  }
}
