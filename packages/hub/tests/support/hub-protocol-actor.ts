/** Autoridade SINTÉTICA de protocolos HTTP; não substitui os probes Auth/SQL reais. */
import { randomUUID } from 'node:crypto'
import {
  HubAccessCheckRequestSchema,
  ResolvedHubAccessCheckSchema,
} from '@sistemazero/core/hub-access'
import { USER_ROLES } from '@sistemazero/core/identity'
import {
  canonicalLearningEventDeliveryLifecycle,
  type LearningDeliveryActor,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import type { Actor } from '../../src/application/access/access-resolution.service'
import { ResolveHubGeneralActorService } from '../../src/application/access/resolve-general-actor.service'
import { beginHubOperationAccess } from '../../src/domain/access/hub-operation-access'
import {
  beginHubActorIdentity,
  type HubActorIdentityContext,
  type HubActorIdentityFrames,
  HubActorIdentityUnavailableError,
} from '../../src/domain/identity/hub-actor-identity'
import type { HubAccessSource } from '../../src/domain/ports/hub-access-source.port'
import type { FakeMembersGateway } from '../fakes/in-memory'

export function protocolActorContext(
  input: LearningDeliveryActor,
  role: string | undefined,
  members: FakeMembersGateway,
  clock: () => Date,
) {
  // These legacy fixtures declare no current ownership records; they cannot mint that authority.
  if (input.kind === 'owned_learner_profile') throw new HubActorIdentityUnavailableError()
  const capture = beginHubActorIdentity(input, clock, randomUUID()),
    at = clock().getTime(),
    checkedAt = new Date(at).toISOString(),
    validUntil = new Date(at + 2000).toISOString(),
    generation = '2020-01-01T00:00:00.123456Z',
    familyId = '90000000-0000-4000-8000-000000000005',
    creator =
      input.kind === 'learner_profile'
        ? (members.learnerCreatorsByProfile.get(input.actor.profileId) ??
          members.fixtureCreatorAccountId)
        : input.accountId
  const request = capture.lifecycleRequest,
    record =
      input.kind === 'adult_account'
        ? {
            kind: 'adult_account' as const,
            accountId: input.accountId,
            account: { active: true, createdAt: generation },
          }
        : {
            kind: 'learner_profile' as const,
            profileId: input.actor.profileId,
            profile: {
              profileId: input.actor.profileId,
              creatorAccountSnapshotId: creator,
              status: 'active',
              admissionState: 'ready',
              detailsVersion: 1,
              createdAt: generation,
              custody: { kind: 'family_account', familyId },
              registrationKind: 'custody',
            },
          }
  const raw = LearningEventDeliveryLifecycleSchema.parse({
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request,
      records: [record],
      checkedAt,
      validUntil,
      snapshotHash: '0'.repeat(64),
    }),
    lifecycle = { ...raw, snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(raw)) }
  const frames: HubActorIdentityFrames =
    input.kind === 'adult_account'
      ? {
          kind: 'adult_account',
          lifecycle,
          session: {
            state: 'resolved',
            request: {
              purpose: 'own_regular_session',
              actor: { userId: input.accountId, sessionId: input.sessionId },
            },
            accountId: input.accountId,
            role: z.enum(USER_ROLES).parse(role ?? 'customer'),
            userVersion: 1,
            checkedAt,
            validUntil,
          },
        }
      : {
          kind: 'learner_profile',
          lifecycle,
          study: {
            state: 'resolved',
            actor: input.actor,
            verifiedActor: {
              actorId: input.actor.userId,
              sessionId: input.actor.sessionId,
              familyId,
              kind: 'learner',
              effectiveProfileId: input.actor.profileId,
              supportCaseId: null,
              authorizationVersion: 1,
            },
            identity: {
              kind: 'learner_profile',
              profileId: input.actor.profileId,
              creatorAccountSnapshotId: creator,
            },
            authorizationVersion: 1,
            checkedAt,
            validUntil,
          },
          origin: {
            state: 'resolved',
            request: { purpose: 'learner_legacy_access_origin_v2', actor: input.actor },
            identity: {
              kind: 'learner_profile',
              profileId: input.actor.profileId,
              creatorAccountSnapshotId: creator,
            },
            authorizationVersion: 1,
            family: { familyId, legacyAccountId: input.actor.userId },
            financialOrigin: { kind: 'family_legacy', familyId, accountId: input.actor.userId },
            checkedAt,
            validUntil,
          },
        }
  const accepted = (): HubActorIdentityContext => capture.accept(frames, async () => accepted())
  return accepted()
}
export class ProtocolHubActors extends ResolveHubGeneralActorService {
  constructor(
    private readonly members: FakeMembersGateway,
    private readonly clock: () => Date,
  ) {
    super({
      resolve: async () => {
        throw Error('Use a autoridade sintética de protocolo explícita')
      },
    })
  }
  override async resolve(input: Actor): Promise<Actor> {
    if (!input.learningActor) return super.resolve(input)
    const operation = beginHubOperationAccess(
        protocolActorContext(input.learningActor, input.role, this.members, this.clock),
      ),
      context = operation.context
    return {
      ...input,
      currentIdentity: context,
      currentAccess: operation.access,
      role: context.currentRole,
      privileged:
        context.kind === 'adult_account' &&
        ['staff', 'admin', 'superadmin'].includes(context.currentRole),
    }
  }
}
/** O fake Members declara os fatos de licença; nenhum teste aqui afirma ser prova de autorização real. */
export function protocolHubAccess(members: FakeMembersGateway, clock: () => Date): HubAccessSource {
  return {
    async checkAccessForActor(actor, courseRefs, communityRefs, window) {
      const current = protocolActorContext(actor, 'customer', members, clock),
        c = current.financialOrigin.accountId,
        result =
          c === null
            ? { granted: [], hasMaster: false, hasMasterKids: false, communities: [] }
            : await members
                .checkAccess(
                  c,
                  [...courseRefs],
                  [...communityRefs],
                  actor.kind === 'learner_profile' ? actor.actor.profileId : undefined,
                )
                .catch(() => {
                  // Espelha o gateway HTTP real: falha do Members não é concessão nem erro500.
                  throw new HubActorIdentityUnavailableError()
                }),
        at = clock().getTime(),
        request = HubAccessCheckRequestSchema.parse({
          purpose: 'hub_access_check_v1',
          actor,
          courseRefs: [...courseRefs].sort(),
          communityRefs: [...communityRefs].sort(),
        })
      const scope = ResolvedHubAccessCheckSchema.parse({
        state: 'resolved',
        request,
        identity: current.identity,
        generationCreatedAt: current.generationCreatedAt,
        authorizerAccountId: current.authorizerAccountId,
        currentRole: current.currentRole,
        authorizationVersion: current.authorizationVersion,
        currentUserVersion: current.currentUserVersion,
        financialOrigin: current.financialOrigin,
        access: {
          ...result,
          granted: [...result.granted].sort(),
          communities: result.communities.filter((ref) => communityRefs.includes(ref)).sort(),
          clube: result.clube ?? true,
          fullPlan: result.fullPlan ?? null,
          familyTier: result.familyTier ?? null,
          liveMural: 'unavailable',
          personalBand:
            actor.kind === 'learner_profile'
              ? members.personalBands.has(actor.actor.profileId)
                ? (members.personalBands.get(actor.actor.profileId) ?? null)
                : members.fixturePersonalBand
              : null,
        },
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(
          Math.min(at + 2000, window ? Date.parse(window.validUntil) : Infinity),
        ).toISOString(),
      })
      return {
        scope,
        assertCurrent() {
          current.assertCurrent()
          if (clock().getTime() >= Date.parse(scope.validUntil))
            throw Error('Prazo do fake expirou')
          return clock().getTime()
        },
      }
    },
  }
}
