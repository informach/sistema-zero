import {
  OwnParentSessionScopeSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema, type UserRole } from '@sistemazero/core/identity'
import {
  AccountSessionLearningStorageContextSchema,
  LearningOwnReadAuthoritySchema,
} from '@sistemazero/core/learning-identity'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { OwnParentSessionAuthority } from '../../domain/ports/own-parent-session-authority.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'
import type { LearningCourseRequest } from './learning-course-authorization'

/** Identidade própria para fatos permanentes. Não concede curso, plano ou identidade infantil por papel. */
export class LearningOwnIdentityService {
  constructor(
    private readonly deps: {
      parent: OwnParentSessionAuthority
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
    let deadline = Math.min(
        started + 2000,
        actor.sessionExpiresAt ? Date.parse(InstantSchema.parse(actor.sessionExpiresAt)) : Infinity,
      ),
      last = started,
      closed = false
    const assertCurrent = () => {
      const at = this.deps.clock().getTime()
      if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      last = at
      return at
    }
    assertCurrent()
    const original = captureLearningStorageWindow(await request.storage.resolve(), this.deps.clock),
      context = AccountSessionLearningStorageContextSchema.parse(original.context)
    deadline = Math.min(deadline, original.deadline)
    assertCurrent()
    let sessionKind: 'regular' | 'parent' | 'study',
      role: UserRole | null = null
    if (context.kind === 'learner_profile') {
      if (
        actor.parentSessionId ||
        actor.userId !== context.scope.identity.profileId ||
        actor.accountId !== context.scope.actor.userId
      )
        throw new AccessDeniedError()
      sessionKind = 'study'
    } else {
      if (actor.userId !== context.accountId || actor.accountId !== context.accountId)
        throw new AccessDeniedError()
      const sessionId = IdentityUuidSchema.parse(actor.parentSessionId ?? actor.regularSessionId),
        parsed = actor.parentSessionId
          ? OwnParentSessionScopeSchema.safeParse(
              await this.deps.parent.read({
                purpose: 'own_parent_session',
                actor: { userId: actor.userId, sessionId },
              }),
            )
          : OwnRegularSessionScopeSchema.safeParse(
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
      sessionKind = actor.parentSessionId ? 'parent' : 'regular'
      role = 'role' in proof ? proof.role : null
    }
    assertCurrent()
    return {
      sessionKind,
      role,
      assertCurrent,
      authority: actor.sessionExpiresAt
        ? LearningOwnReadAuthoritySchema.parse({
            actor:
              context.kind === 'learner_profile'
                ? { userId: context.scope.actor.userId, sessionId: context.scope.actor.sessionId }
                : {
                    userId: context.accountId,
                    sessionId: IdentityUuidSchema.parse(
                      actor.parentSessionId ?? actor.regularSessionId,
                    ),
                  },
            subject:
              context.kind === 'learner_profile'
                ? { kind: 'learner_profile', profileId: context.scope.identity.profileId }
                : { kind: 'adult_account', accountId: context.accountId },
            sessionKind,
            jwtExpiresAt: actor.sessionExpiresAt,
          })
        : null,
      context: AccountSessionLearningStorageContextSchema.parse({
        ...context,
        executionWindow: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(deadline).toISOString(),
        },
      }),
    }
  }
}
