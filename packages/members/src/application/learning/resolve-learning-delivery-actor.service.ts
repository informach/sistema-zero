import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ROLES } from '@sistemazero/core/identity'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
  type AccountSessionLearningStorageContext as LearningStorageContext,
  AccountSessionLearningStorageContextSchema as LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import {
  type CurrentLearningActorContext,
  currentLearningStorageContext,
} from '@sistemazero/core/learning-identity/current-actor'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { CapturedLearningStorage } from '../../domain/ports/learning-storage-provider.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import type { LearningExecutionRequest } from './learning-execution.service'
import type { ResolveLearnerExecutionService } from './resolve-learner-execution.service'

/** Origem HMAC privada. Cada efeito exige fatos atuais; nunca transforma snapshots em VerifiedActor. */
export class ResolveLearningDeliveryActorService {
  constructor(
    private readonly deps: {
      learner: Pick<ResolveLearnerExecutionService, 'resolve'>
      regular: OwnRegularSessionAuthority
      /** The regular ownership protocol fails closed when its producer is not configured. */
      currentActors?: CurrentLearningActorAuthority
      clock: () => Date
    },
  ) {}
  async resolve(input: LearningDeliveryActor): Promise<LearningExecutionRequest> {
    const actor = LearningDeliveryActorSchema.parse(input),
      expiry = Date.parse(actor.sessionExpiresAt)
    let cached: LearningStorageContext | null = null,
      ownedCurrent: CurrentLearningActorContext | null = null,
      sourceWindow: AuthorityWindowClock | null = null,
      key: string | null = null,
      lastTime = -Infinity,
      privileged = false
    const time = () => {
      const at = this.deps.clock().getTime()
      if (!Number.isFinite(at) || at < lastTime || at >= expiry)
        throw new LearningIdentityUnavailableError()
      lastTime = at
      return at
    }
    const storage = {
      resolve: async (): Promise<LearningStorageContext> => {
        const started = time()
        if (cached?.executionWindow && Date.parse(cached.executionWindow.validUntil) > started) {
          try {
            if (!sourceWindow) throw new LearningIdentityUnavailableError()
            sourceWindow.current()
            ownedCurrent?.assertCurrent()
            return cached
          } catch {
            cached = null
            ownedCurrent = null
            sourceWindow = null
          }
        }
        const nextWindow = createAuthorityWindow({
          clock: this.deps.clock,
          unavailable: () => new LearningIdentityUnavailableError(),
        })
        let next: LearningStorageContext, fingerprint: string
        if (actor.kind === 'owned_learner_profile') {
          if (!this.deps.currentActors) throw new LearningIdentityUnavailableError()
          const current = await this.deps.currentActors.resolve(actor)
          if (
            current.kind !== 'owned_learner_profile' ||
            current.frames.kind !== 'owned_learner_profile'
          )
            throw new LearningIdentityUnavailableError()
          current.assertCurrent()
          const scope = current.frames.ownership
          if (
            scope.request.actor.userId !== actor.accountId ||
            scope.request.actor.sessionId !== actor.sessionId ||
            scope.identity.profileId !== actor.profileId
          )
            throw new LearningIdentityUnavailableError()
          fingerprint = JSON.stringify({
            identity: current.identity,
            owner: current.authorizerAccountId,
            ownerVersion: current.authorizationVersion,
            userVersion: current.currentUserVersion,
            profileAgeVersion: current.profileAgeVersion,
            generation: current.generationCreatedAt,
          })
          next = currentLearningStorageContext(current)
          ownedCurrent = current
        } else if (actor.kind === 'learner_profile') {
          const scope = await this.deps.learner.resolve(actor.actor)
          if (
            scope.actor.userId !== actor.actor.userId ||
            scope.actor.profileId !== actor.actor.profileId ||
            scope.actor.sessionId !== actor.actor.sessionId
          )
            throw new LearningIdentityUnavailableError()
          fingerprint = JSON.stringify({
            identity: scope.identity,
            actor: scope.actor,
            version: scope.authorizationVersion,
            familyId: scope.verifiedActor.familyId,
          })
          next = LearningStorageContextSchema.parse({
            kind: 'learner_profile',
            scope,
            executionWindow: {
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(
                Math.min(expiry, started + 2000, Date.parse(scope.validUntil)),
              ).toISOString(),
            },
          })
          if (Date.parse(scope.checkedAt) > time()) throw new LearningIdentityUnavailableError()
        } else {
          const proof = await this.deps.regular.read({
            purpose: 'own_regular_session',
            actor: { userId: actor.accountId, sessionId: actor.sessionId },
          })
          if (proof.state !== 'resolved')
            throw new ForbiddenError('Entre novamente na sua sessão regular.')
          if (
            proof.request.actor.userId !== actor.accountId ||
            proof.request.actor.sessionId !== actor.sessionId ||
            proof.accountId !== actor.accountId ||
            Date.parse(proof.checkedAt) > time()
          )
            throw new LearningIdentityUnavailableError()
          privileged = TEAM_ROLES.some((role) => role === proof.role)
          fingerprint = JSON.stringify({
            accountId: proof.accountId,
            role: proof.role,
            version: proof.userVersion,
          })
          next = LearningStorageContextSchema.parse({
            kind: 'adult_account',
            accountId: proof.accountId,
            executionWindow: {
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(
                Math.min(expiry, started + 2000, Date.parse(proof.validUntil)),
              ).toISOString(),
            },
          })
        }
        if (key !== null && key !== fingerprint) throw new LearningIdentityUnavailableError()
        if (!next.executionWindow || Date.parse(next.executionWindow.validUntil) <= time())
          throw new LearningIdentityUnavailableError()
        nextWindow.narrowFrame(next.executionWindow)
        nextWindow.current()
        key = fingerprint
        cached = next
        sourceWindow = nextWindow
        return next
      },
      capture: async (): Promise<CapturedLearningStorage> => {
        const context = await storage.resolve(),
          current = ownedCurrent,
          window = sourceWindow
        if (!window) throw new LearningIdentityUnavailableError()
        const assertCurrent = () => {
          current?.assertCurrent()
          return window.current().getTime()
        }
        assertCurrent()
        return {
          context,
          ...(current ? { currentActor: current } : {}),
          assertCurrent,
          remainingMs: () => {
            assertCurrent()
            return Math.min(window.remainingMs(), current?.remainingMs ?? Infinity)
          },
        }
      },
    }
    await storage.resolve()
    return {
      actor:
        actor.kind === 'learner_profile'
          ? {
              userId: actor.actor.profileId,
              accountId: actor.actor.userId,
              privileged: false,
              sessionExpiresAt: actor.sessionExpiresAt,
            }
          : {
              userId: actor.kind === 'owned_learner_profile' ? actor.profileId : actor.accountId,
              accountId: actor.accountId,
              privileged,
              regularSessionId: actor.sessionId,
              sessionExpiresAt: actor.sessionExpiresAt,
            },
      storage,
    }
  }
}
