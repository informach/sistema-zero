import { OwnRegularSessionScopeSchema } from '@sistemazero/core/account-session'
import { createAuthorityWindow, InstantSchema } from '@sistemazero/core/contracts'
import { canonicalJson } from '@sistemazero/core/creations'
import { IdentityUuidSchema, type UserRole } from '@sistemazero/core/identity'
import {
  AccountSessionLearningStorageContextSchema,
  LearningOwnReadAuthoritySchema,
} from '@sistemazero/core/learning-identity'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CapturedLearningStorage } from '../../domain/ports/learning-storage-provider.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import type { LearningCourseRequest } from './learning-course-authorization'

/** Identidade própria para fatos permanentes. Não concede curso, plano ou identidade infantil por papel. */
export class LearningOwnIdentityService {
  constructor(
    private readonly deps: {
      regular: OwnRegularSessionAuthority
      clock: () => Date
    },
  ) {}
  async resolve(request: LearningCourseRequest) {
    const actor = {
        ...request.actor,
        userId: IdentityUuidSchema.parse(request.actor.userId),
        accountId: IdentityUuidSchema.parse(request.actor.accountId),
      },
      started = this.deps.clock().getTime()
    if (!Number.isFinite(started)) throw new LearningIdentityUnavailableError()
    const boundary = createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new LearningIdentityUnavailableError(),
    })
    let captured: CapturedLearningStorage | undefined
    let deadline = Math.min(
        started + 2000,
        actor.sessionExpiresAt ? Date.parse(InstantSchema.parse(actor.sessionExpiresAt)) : Infinity,
      ),
      last = started,
      closed = false
    const assertCurrent = () => {
      const at = boundary.current().getTime()
      captured?.assertCurrent()
      if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      last = at
      return at
    }
    assertCurrent()
    captured = await request.storage.capture?.()
    const original = captureLearningStorageWindow(
        captured?.context ?? (await request.storage.resolve()),
        this.deps.clock,
        boundary,
      ),
      context = AccountSessionLearningStorageContextSchema.parse(original.context)
    const nominal = captured?.currentActor
    if (
      context.kind === 'owned_learner_profile' &&
      nominal &&
      (nominal.kind !== 'owned_learner_profile' ||
        nominal.frames.kind !== 'owned_learner_profile' ||
        canonicalJson(nominal.frames.ownership) !== canonicalJson(context.scope))
    )
      throw new LearningIdentityUnavailableError()
    deadline = Math.min(deadline, original.deadline)
    assertCurrent()
    let sessionKind: 'regular' | 'study' | 'regular_profile',
      role: UserRole | null = null
    if (context.kind === 'learner_profile') {
      if (
        actor.userId !== context.scope.identity.profileId ||
        actor.accountId !== context.scope.actor.userId
      )
        throw new AccessDeniedError()
      sessionKind = 'study'
    } else if (context.kind === 'owned_learner_profile') {
      const scope = context.scope
      if (
        actor.userId !== scope.identity.profileId ||
        actor.accountId !== scope.session.accountId ||
        actor.regularSessionId !== scope.request.actor.sessionId ||
        Date.parse(scope.checkedAt) > assertCurrent()
      )
        throw new AccessDeniedError()
      deadline = Math.min(deadline, Date.parse(scope.validUntil))
      sessionKind = 'regular_profile'
      role = scope.session.role
    } else {
      if (actor.userId !== context.accountId || actor.accountId !== context.accountId)
        throw new AccessDeniedError()
      const sessionId = IdentityUuidSchema.parse(actor.regularSessionId),
        parsed = OwnRegularSessionScopeSchema.safeParse(
          await this.deps.regular.read({
            purpose: 'own_regular_session',
            actor: { userId: actor.userId, sessionId },
          }),
        )
      if (!parsed.success) throw new LearningIdentityUnavailableError()
      const proof = parsed.data
      if (proof.state !== 'resolved') throw new AccessDeniedError()
      if (
        proof.accountId !== actor.userId ||
        proof.request.actor.userId !== actor.userId ||
        proof.request.actor.sessionId !== sessionId ||
        Date.parse(proof.checkedAt) > assertCurrent()
      )
        throw new LearningIdentityUnavailableError()
      deadline = Math.min(deadline, Date.parse(proof.validUntil))
      boundary.narrowFrame({ checkedAt: proof.checkedAt, validUntil: proof.validUntil })
      sessionKind = 'regular'
      role = proof.role
    }
    assertCurrent()
    const qualified = AccountSessionLearningStorageContextSchema.parse({
        ...context,
        executionWindow: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(deadline).toISOString(),
        },
      }),
      capture: CapturedLearningStorage = {
        context: qualified,
        ...(captured?.currentActor ? { currentActor: captured.currentActor } : {}),
        assertCurrent,
        remainingMs: () => {
          assertCurrent()
          return Math.min(boundary.remainingMs(), captured?.remainingMs() ?? Infinity)
        },
      }
    return {
      captured: capture,
      sessionKind,
      role,
      assertCurrent,
      authority: actor.sessionExpiresAt
        ? LearningOwnReadAuthoritySchema.parse({
            actor:
              context.kind === 'learner_profile'
                ? { userId: context.scope.actor.userId, sessionId: context.scope.actor.sessionId }
                : context.kind === 'owned_learner_profile'
                  ? {
                      userId: context.scope.session.accountId,
                      sessionId: context.scope.request.actor.sessionId,
                    }
                  : {
                      userId: context.accountId,
                      sessionId: IdentityUuidSchema.parse(actor.regularSessionId),
                    },
            subject:
              context.kind !== 'adult_account'
                ? { kind: 'learner_profile', profileId: context.scope.identity.profileId }
                : { kind: 'adult_account', accountId: context.accountId },
            sessionKind,
            jwtExpiresAt: actor.sessionExpiresAt,
          })
        : null,
      context: qualified,
    }
  }
}
