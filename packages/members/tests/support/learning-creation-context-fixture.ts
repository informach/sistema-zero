import { randomUUID } from 'node:crypto'
import type { UserRole } from '@sistemazero/core/identity'
import {
  canonicalLearningEventDeliveryLifecycle,
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { beginCurrentLearningActor } from '@sistemazero/core/learning-identity/current-actor'
import { sha256Hex } from '@sistemazero/core/security'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'

type Common = {
  clock: () => Date
  authCreatedAtUTC6: string
  deliveryActor?: LearningDeliveryActor
}
type Input = Common &
  (
    | { kind: 'adult_account'; accountId: string; role: UserRole }
    | {
        kind: 'learner_profile'
        profileId: string
        creatorAccountSnapshotId: string
        authorizerAccountId: string
        familyId: string
        financialOriginAccountId: string | null
        /** Suporte na área da criança: o Auth atesta o caso de suporte igual à própria sessão. */
        supportCase?: true
      }
  )
/** Frames sintéticos de contrato, validados pelo capturador real. Não é emissão ou autorização Auth real. */
export function currentLearningActorFixture(input: Input) {
  if (input.deliveryActor?.kind === 'owned_learner_profile')
    throw new Error('Esta fixture legada não declara titularidade adulta de perfil.')
  const now = input.clock().getTime(),
    checkedAt = new Date(now).toISOString(),
    validUntil = new Date(now + 2000).toISOString(),
    sessionId = input.deliveryActor
      ? input.deliveryActor.kind === 'adult_account'
        ? input.deliveryActor.sessionId
        : input.deliveryActor.actor.sessionId
      : randomUUID(),
    actor = LearningDeliveryActorSchema.parse(
      input.deliveryActor ??
        (input.kind === 'adult_account'
          ? {
              kind: 'adult_account',
              accountId: input.accountId,
              sessionId,
              sessionExpiresAt: new Date(now + 60000).toISOString(),
            }
          : {
              kind: 'learner_profile',
              actor: { userId: input.authorizerAccountId, profileId: input.profileId, sessionId },
              sessionExpiresAt: new Date(now + 60000).toISOString(),
            }),
    ),
    capture = beginCurrentLearningActor(actor, input.clock, randomUUID()),
    records =
      input.kind === 'adult_account'
        ? [
            {
              kind: 'adult_account',
              accountId: input.accountId,
              account: { active: true, createdAt: input.authCreatedAtUTC6 },
            },
          ]
        : [
            {
              kind: 'learner_profile',
              profileId: input.profileId,
              profile: {
                profileId: input.profileId,
                creatorAccountSnapshotId: input.creatorAccountSnapshotId,
                status: 'active',
                admissionState: 'ready',
                detailsVersion: 1,
                createdAt: input.authCreatedAtUTC6,
                custody: { kind: 'family_account', familyId: input.familyId },
                registrationKind: 'custody',
              },
            },
          ],
    facts = {
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: capture.lifecycleRequest,
      records,
      checkedAt,
      validUntil,
    },
    lifecycle = {
      ...facts,
      snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(facts)),
    },
    recapture = async () => {
      throw new Error('Esta fixture SQL não simula uma RPC Auth.')
    }
  if (input.kind === 'adult_account') {
    const source = capture.accept(
      {
        kind: 'adult_account',
        lifecycle,
        session: {
          state: 'resolved',
          request: {
            purpose: 'own_regular_session',
            actor: { userId: input.accountId, sessionId },
          },
          accountId: input.accountId,
          role: input.role,
          userVersion: 1,
          checkedAt,
          validUntil,
        },
      },
      recapture,
    )
    return source
  }
  const subject = {
      kind: 'learner_profile',
      profileId: input.profileId,
      creatorAccountSnapshotId: input.creatorAccountSnapshotId,
    },
    studyActor = { userId: input.authorizerAccountId, profileId: input.profileId, sessionId },
    source = capture.accept(
      {
        kind: 'learner_profile',
        lifecycle,
        study: {
          state: 'resolved',
          actor: studyActor,
          identity: subject,
          authorizationVersion: 1,
          checkedAt,
          validUntil,
          verifiedActor: {
            kind: 'learner',
            actorId: input.authorizerAccountId,
            sessionId,
            effectiveProfileId: input.profileId,
            familyId: input.familyId,
            supportCaseId: input.supportCase ? sessionId : null,
            authorizationVersion: 1,
          },
        },
        origin: {
          state: 'resolved',
          request: { purpose: 'learner_legacy_access_origin_v2', actor: studyActor },
          identity: subject,
          authorizationVersion: 1,
          family: { familyId: input.familyId, legacyAccountId: input.financialOriginAccountId },
          financialOrigin: {
            kind: 'family_legacy',
            familyId: input.familyId,
            accountId: input.financialOriginAccountId,
          },
          checkedAt,
          validUntil,
        },
      },
      recapture,
    )
  return source
}

/** Mesmo capturador nominal usado nas fachadas de criação. */
export function learningCreationContextFixture(input: Input) {
  return LearningCreationContext.capture(currentLearningActorFixture(input), input.clock)
}

/**
 * C3b: a sessão do perfil de origem institucional (o perfil que a família assumiu da escola), em
 * casa. Os mesmos frames sintéticos de contrato, validados pelo capturador real: a identidade sem
 * conta criadora, com a matrícula original, a geração do Auth e a origem comercial por alocação.
 * `authorizerAccountId` é a conta que entrou no aparelho; ela nunca é o dono dos fatos.
 */
export function institutionalLearningActorFixture(input: {
  clock: () => Date
  authCreatedAtUTC6: string
  profileId: string
  institutionId: string
  registrationId: string
  authorizerAccountId: string
  familyId: string
  deliveryActor: LearningDeliveryActor
}) {
  const now = input.clock().getTime(),
    checkedAt = new Date(now).toISOString(),
    validUntil = new Date(now + 2000).toISOString(),
    actor = LearningDeliveryActorSchema.parse(input.deliveryActor)
  if (actor.kind !== 'learner_profile') throw new Error('Somente a sessão do perfil.')
  const sessionId = actor.actor.sessionId,
    capture = beginCurrentLearningActor(actor, input.clock, randomUUID()),
    provenance = {
      kind: 'institution' as const,
      institutionId: input.institutionId,
      registrationId: input.registrationId,
    },
    subject = {
      kind: 'learner_profile' as const,
      profileId: input.profileId,
      creatorAccountSnapshotId: null,
      provenance,
    },
    facts = {
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: capture.lifecycleRequest,
      records: [
        {
          kind: 'learner_profile',
          profileId: input.profileId,
          profile: {
            profileId: input.profileId,
            creatorAccountSnapshotId: null,
            provenance,
            status: 'active',
            admissionState: 'ready',
            detailsVersion: 1,
            createdAt: input.authCreatedAtUTC6,
            custody: { kind: 'family_account', familyId: input.familyId },
            registrationKind: 'custody',
          },
        },
      ],
      checkedAt,
      validUntil,
    },
    lifecycle = {
      ...facts,
      snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(facts)),
    },
    studyActor = {
      userId: input.authorizerAccountId,
      profileId: input.profileId,
      sessionId,
    }
  return capture.accept(
    {
      kind: 'learner_profile',
      lifecycle,
      study: {
        state: 'resolved',
        actor: studyActor,
        identity: subject,
        authCreatedAtUTC6: input.authCreatedAtUTC6,
        authorizationVersion: 1,
        checkedAt,
        validUntil,
        verifiedActor: {
          kind: 'learner',
          actorId: input.authorizerAccountId,
          sessionId,
          effectiveProfileId: input.profileId,
          familyId: input.familyId,
          supportCaseId: null,
          authorizationVersion: 1,
        },
      },
      origin: {
        state: 'resolved',
        request: { purpose: 'learner_legacy_access_origin_v2', actor: studyActor },
        identity: subject,
        authorizationVersion: 1,
        family: { familyId: input.familyId, legacyAccountId: null },
        financialOrigin: { kind: 'profile_allocation', accountId: null, familyId: input.familyId },
        checkedAt,
        validUntil,
      },
    },
    async () => {
      throw new Error('Esta fixture SQL não simula uma RPC Auth.')
    },
  )
}
