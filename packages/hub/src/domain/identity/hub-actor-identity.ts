import {
  OwnRegularSessionScopeSchema,
  type ResolvedOwnRegularSession,
} from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import type { LearnerCustody } from '@sistemazero/core/family-identity'
import {
  canonicalLearningEventDeliveryLifecycle,
  type LearnerStorageScope,
  LearnerStorageScopeSchema,
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
  type LearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import {
  type LearnerLegacyAccessOriginScope,
  LearnerLegacyAccessOriginScopeSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin'
import { sha256Hex } from '@sistemazero/core/security'
import { DomainError } from '../shared/errors'

export class HubActorIdentityDeniedError extends DomainError {
  readonly code = 'HUB_ACTOR_IDENTITY_DENIED'
  constructor() {
    super('A sessão não autoriza esta identidade no Hub.')
  }
}
export class HubActorIdentityUnavailableError extends DomainError {
  readonly code = 'HUB_ACTOR_IDENTITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a identidade atual no Hub.')
  }
}
export type HubActorIdentityFrames =
  | { kind: 'adult_account'; session: unknown; lifecycle: unknown }
  | { kind: 'learner_profile'; study: unknown; origin: unknown; lifecycle: unknown }
export type HubActorIdentityAcceptedFrames =
  | Readonly<{
      kind: 'adult_account'
      session: ResolvedOwnRegularSession
      lifecycle: LearningEventDeliveryLifecycle
    }>
  | Readonly<{
      kind: 'learner_profile'
      study: Extract<LearnerStorageScope, { state: 'resolved' }>
      origin: Extract<LearnerLegacyAccessOriginScope, { state: 'resolved' }>
      lifecycle: LearningEventDeliveryLifecycle
    }>
type CommonProjection = Readonly<{ generationCreatedAt: string; authorizerAccountId: string }>
type Projection = CommonProjection &
  (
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
        financialOrigin: Readonly<{
          state: 'known'
          accountId: string | null
          familyId: string | null
        }>
        authorizationVersion: number
        currentUserVersion: null
        custody: LearnerCustody | null
        registrationKind: 'custody' | 'legacy_private'
      }>
  )
export type HubActorIdentityContext = Projection &
  Readonly<{
    actor: LearningDeliveryActor
    frames: HubActorIdentityAcceptedFrames
    frameHash: string
    checkedAt: string
    validUntil: string
    observedAt: string
    closed: boolean
    assertCurrent(): number
    recapture(): Promise<HubActorIdentityContext>
  }>
function freeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}

/** Private operation only: all captures share one original JWT/2s window and a terminal monotonic latch. */
export function beginHubActorIdentity(
  input: LearningDeliveryActor,
  clock: () => Date,
  operationId: string,
) {
  const actor = freeze(LearningDeliveryActorSchema.parse(input)),
    started = clock().getTime()
  let deadline = Math.min(started + 2000, Date.parse(actor.sessionExpiresAt)),
    last = started,
    terminal: HubActorIdentityDeniedError | HubActorIdentityUnavailableError | null = null,
    anchor: string | null = null
  const fail = (denied = false): never => {
    terminal ??= denied ? new HubActorIdentityDeniedError() : new HubActorIdentityUnavailableError()
    throw terminal
  }
  const assertCurrent = () => {
    const at = clock().getTime()
    if (terminal) throw terminal
    if (!Number.isFinite(at) || !Number.isFinite(started) || at < last || at >= deadline) fail()
    last = at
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
    deadline = Math.min(deadline, until)
    assertCurrent()
  }
  const lifecycleRequest = freeze(
    LearningEventDeliveryLifecycleRequestSchema.parse({
      purpose: 'learning_event_delivery_lifecycle' as const,
      operationId,
      subjects: [
        actor.kind === 'adult_account'
          ? { kind: 'adult_account' as const, accountId: actor.accountId }
          : { kind: 'learner_profile' as const, profileId: actor.actor.profileId },
      ],
    }),
  )
  assertCurrent()
  const sessionFrame = (input: unknown) => {
    if (actor.kind !== 'adult_account') return fail()
    const session = OwnRegularSessionScopeSchema.parse(input),
      expected = {
        purpose: 'own_regular_session',
        actor: { userId: actor.accountId, sessionId: actor.sessionId },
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
  const originFrame = (input: unknown) => {
    if (actor.kind !== 'learner_profile') return fail()
    const origin = LearnerLegacyAccessOriginScopeSchema.parse(input),
      expected = { purpose: 'learner_legacy_access_origin', actor: actor.actor }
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
        record.profile.registrationKind === 'unproven'
      )
        return fail(true)
    } else return fail()
    return lifecycle
  }
  /** A schema-valid, echoed denial is terminal when observed; later/irrelevant sources cannot replace it. */
  const observe = (kind: 'session' | 'study' | 'origin' | 'lifecycle', input: unknown): unknown => {
    try {
      assertCurrent()
      const frame =
        kind === 'session'
          ? sessionFrame(input)
          : kind === 'study'
            ? studyFrame(input)
            : kind === 'origin'
              ? originFrame(input)
              : lifecycleFrame(input)
      assertCurrent()
      return freeze(frame)
    } catch (error) {
      if (
        error instanceof HubActorIdentityDeniedError ||
        error instanceof HubActorIdentityUnavailableError
      )
        throw error
      return fail()
    }
  }
  function accept(
    inputFrames: HubActorIdentityFrames,
    recapture: () => Promise<HubActorIdentityContext>,
  ): HubActorIdentityContext {
    try {
      assertCurrent()
      const lifecycle = lifecycleFrame(inputFrames.lifecycle)
      const record = lifecycle.records[0]
      let projection: Projection, frames: HubActorIdentityAcceptedFrames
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
          financialOrigin: { state: 'known', accountId: actor.accountId, familyId: null },
          authorizationVersion: null,
          currentUserVersion: session.userVersion,
          custody: null,
          registrationKind: 'adult_account',
        }
        frames = { kind: 'adult_account', session, lifecycle }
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
          (profile.custody?.kind === 'family_account' ? profile.custody.familyId : null) !==
            familyId
        )
          return fail()
        if (profile.custody === null && profile.registrationKind !== 'legacy_private')
          return fail(true)
        projection = {
          kind: 'learner_profile',
          identity: study.identity,
          generationCreatedAt: profile.createdAt,
          authorizerAccountId: actor.actor.userId,
          currentRole: 'aluno',
          financialOrigin: {
            state: 'known',
            accountId: origin.family?.legacyAccountId ?? null,
            familyId: origin.family?.familyId ?? null,
          },
          authorizationVersion: study.authorizationVersion,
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
        assertCurrent,
        recapture,
      })
    } catch (error) {
      if (
        error instanceof HubActorIdentityDeniedError ||
        error instanceof HubActorIdentityUnavailableError
      )
        throw error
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
      return Math.max(1, Math.floor(deadline - assertCurrent()))
    },
  }
}
