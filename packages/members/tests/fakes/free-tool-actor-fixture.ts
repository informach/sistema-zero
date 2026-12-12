/** Fontes sintéticas de protocolo; capturador Core real. Não simula emissão Auth nem licença. */
import { randomUUID } from 'node:crypto'
import type { AccountFamilyMembership } from '@sistemazero/core/account-session'
import type { UserRole } from '@sistemazero/core/identity'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { beginCurrentLearningActor } from '@sistemazero/core/learning-identity/current-actor'
import { sha256Hex } from '@sistemazero/core/security'

export function freeToolActorFixture(input: {
  clock: () => Date
  kind?: 'learner_profile' | 'adult_account' | 'owned_learner_profile'
  subjectId?: string
  creator?: string
  authorizer?: string
  payer?: string | null
  role?: UserRole
  teamRole?: 'admin' | 'superadmin' | 'staff'
  leaseMs?: number
  allocationRequired?: boolean
  /** Prova própria civil declarada; nunca inferida de papel, licença ou faixa. */
  adultSelf?: true
  /** Virada, lote V5: a mesma sessão em fontes novas (cada fonte vale 2 s). */
  sessionId?: string
  familyId?: string
  /** Explicit synthetic financial inventory, independent of child custody or test licenses. */
  familyMemberships?: AccountFamilyMembership['memberships']
  dependency?: { profileAgeVersion: number; dependentUntil: string }
  monotonic?: () => number
}) {
  const now = input.clock().getTime(),
    id = input.subjectId ?? randomUUID(),
    creator = input.creator ?? randomUUID(),
    authorizer = input.authorizer ?? randomUUID(),
    sessionId = input.sessionId ?? randomUUID(),
    familyId = input.familyId ?? randomUUID(),
    checkedAt = new Date(now).toISOString(),
    validUntil = new Date(now + (input.leaseMs ?? 2000)).toISOString(),
    createdAt = '2020-01-01T00:00:00.123456Z',
    adult = input.kind === 'adult_account',
    actor = LearningDeliveryActorSchema.parse(
      adult
        ? {
            kind: 'adult_account',
            accountId: id,
            sessionId,
            sessionExpiresAt: new Date(now + 60000).toISOString(),
          }
        : input.kind === 'owned_learner_profile'
          ? {
              kind: 'owned_learner_profile',
              accountId: authorizer,
              profileId: id,
              sessionId,
              sessionExpiresAt: new Date(now + 60000).toISOString(),
            }
          : {
              kind: 'learner_profile',
              actor: { userId: authorizer, profileId: id, sessionId },
              sessionExpiresAt: new Date(now + 60000).toISOString(),
            },
    ),
    capture = beginCurrentLearningActor(
      actor,
      input.clock,
      randomUUID(),
      undefined,
      input.monotonic,
      {
        includeTeamAccess: input.teamRole ? true : undefined,
        ...(actor.kind !== 'learner_profile' ? { includeFamilyMembership: true } : {}),
      },
    ),
    records = adult
      ? [{ kind: 'adult_account', accountId: id, account: { active: true, createdAt } }]
      : [
          {
            kind: 'learner_profile',
            profileId: id,
            profile: {
              profileId: id,
              creatorAccountSnapshotId: creator,
              status: 'active',
              admissionState: 'ready',
              detailsVersion: 1,
              createdAt,
              custody: { kind: 'family_account', familyId },
              registrationKind: 'custody',
            },
          },
        ],
    lifecycle = {
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: capture.lifecycleRequest,
      records,
      checkedAt,
      validUntil,
      snapshotHash: sha256Hex(
        canonicalLearningEventDeliveryLifecycle({ request: capture.lifecycleRequest, records }),
      ),
    },
    recapture = async () => {
      throw new Error('Fixture não emite nova autoridade.')
    }
  if (actor.kind === 'adult_account')
    return capture.accept(
      {
        kind: 'adult_account',
        lifecycle,
        session: {
          state: 'resolved',
          request: {
            purpose: 'own_regular_session',
            includeFamilyMembership: true,
            actor: { userId: id, sessionId },
          },
          accountId: id,
          familyMembership: {
            source: 'auth-family-adult-membership-v1',
            accountId: id,
            memberships: input.familyMemberships ?? [],
          },
          role: input.role ?? 'customer',
          userVersion: 1,
          checkedAt,
          validUntil,
        },
      },
      recapture,
    )
  if (actor.kind === 'owned_learner_profile')
    return capture.accept(
      {
        kind: 'owned_learner_profile',
        lifecycle,
        ownership: {
          source: 'auth-owned-learning-profile-v1',
          state: 'resolved',
          request: {
            purpose: 'own_learning_profile',
            includeFamilyMembership: true,
            actor: { userId: authorizer, profileId: id, sessionId },
          },
          session: {
            state: 'resolved',
            request: {
              purpose: 'own_regular_session',
              includeFamilyMembership: true,
              actor: { userId: authorizer, sessionId },
            },
            accountId: authorizer,
            familyMembership: {
              source: 'auth-family-adult-membership-v1',
              accountId: authorizer,
              memberships: input.familyMemberships ?? [],
            },
            role: input.role ?? 'customer',
            userVersion: 1,
            checkedAt,
            validUntil,
          },
          identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: creator },
          ownershipVersion: 1,
          profileAgeVersion: input.dependency?.profileAgeVersion ?? 1,
          familyDependency: input.dependency
            ? { state: 'known', profileId: id, familyId, ...input.dependency }
            : { state: 'unknown', profileId: id },
          adultSince: '2018-01-01T03:00:00.000Z',
          authCreatedAtUTC6: createdAt,
          checkedAt,
          validUntil,
        },
      },
      recapture,
    )
  const identity = { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: creator },
    payer = input.payer === undefined ? randomUUID() : input.payer
  return capture.accept(
    {
      kind: 'learner_profile',
      lifecycle,
      study: {
        state: 'resolved',
        actor: actor.actor,
        identity,
        authorizationVersion: 1,
        checkedAt,
        validUntil,
        ...(input.adultSelf
          ? {
              adultSelf: {
                accountId: authorizer,
                ownershipVersion: 1,
                profileAgeVersion: input.dependency?.profileAgeVersion ?? 1,
              },
            }
          : {}),
        ...(input.dependency
          ? { familyDependency: { state: 'known', profileId: id, familyId, ...input.dependency } }
          : {}),
        verifiedActor: {
          kind: 'learner',
          actorId: authorizer,
          sessionId,
          effectiveProfileId: id,
          familyId,
          supportCaseId: null,
          authorizationVersion: 1,
        },
      },
      origin: {
        state: 'resolved',
        request: {
          purpose: 'learner_legacy_access_origin_v2',
          actor: actor.actor,
          ...(input.teamRole ? { includeTeamAccess: true } : {}),
        },
        identity,
        authorizationVersion: 1,
        family: { familyId, legacyAccountId: payer },
        ...(input.teamRole
          ? { teamAccess: { accountId: authorizer, role: input.teamRole, userVersion: 1 } }
          : {}),
        financialOrigin: input.allocationRequired
          ? { kind: 'profile_allocation', familyId, accountId: null }
          : { kind: 'family_legacy', familyId, accountId: payer },
        checkedAt,
        validUntil,
      },
    },
    recapture,
  )
}
