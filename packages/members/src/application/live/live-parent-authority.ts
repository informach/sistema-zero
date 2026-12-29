import {
  OwnParentSessionScopeSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { GuardianAuthorizationDecisionSchema } from '@sistemazero/core/family-identity'
import { awaitWithSignal } from '@sistemazero/core/http'
import { LiveAccessError, LiveUnavailableError } from '../../domain/live/live.errors'
import { LiveOperationWindow } from '../../domain/live/live-operation-window'
import type { GuardedProfileDiscovery } from '../../domain/ports/guarded-profile-discovery.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { LiveActor } from '../../domain/ports/live-repository.port'
import type { OwnParentSessionAuthority } from '../../domain/ports/own-parent-session-authority.port'
import type { OwnRegularSessionAuthority } from '../../domain/ports/own-regular-session-authority.port'

/** Current session and current guardianship, never the financial owner of a seat. */
export class LiveParentAuthority {
  constructor(
    private readonly deps: {
      parent: OwnParentSessionAuthority
      regular: OwnRegularSessionAuthority
      guardian: GuardianAuthorizationAuthority
      discovery: GuardedProfileDiscovery
      clock: () => Date
    },
  ) {}
  begin(actor: LiveActor) {
    if (
      !actor.sessionId ||
      !actor.sessionExpiresAt ||
      actor.subjectKind !== 'adult_account' ||
      actor.id !== actor.accountId ||
      actor.support
    )
      throw new LiveAccessError()
    return new LiveOperationWindow(this.deps.clock, actor.sessionExpiresAt)
  }
  private request(actor: LiveActor) {
    if (!actor.sessionId) throw new LiveAccessError()
    return { userId: actor.id, sessionId: actor.sessionId }
  }
  async session(actor: LiveActor, window: LiveOperationWindow, regular = false) {
    const identity = this.request(actor)
    try {
      window.assertCurrent()
      const signal = AbortSignal.timeout(window.remainingMs)
      const proof = regular
        ? OwnRegularSessionScopeSchema.parse(
            await awaitWithSignal(
              () => this.deps.regular.read({ purpose: 'own_regular_session', actor: identity }),
              signal,
            ),
          )
        : OwnParentSessionScopeSchema.parse(
            await awaitWithSignal(
              () =>
                this.deps.parent.read(
                  { purpose: 'own_parent_session', actor: identity },
                  { deadline: Date.parse(window.validUntil), clock: this.deps.clock },
                ),
              signal,
            ),
          )
      window.assertCurrent()
      if (
        proof.request.actor.userId !== actor.id ||
        proof.request.actor.sessionId !== actor.sessionId
      )
        throw new LiveUnavailableError()
      if (proof.state !== 'resolved') throw new LiveAccessError()
      window.narrow(proof)
      return proof
    } catch (error) {
      if (error instanceof LiveAccessError) throw error
      throw new LiveUnavailableError()
    }
  }
  async profile(
    actor: LiveActor,
    profileId: string,
    window: LiveOperationWindow,
  ): Promise<boolean> {
    const identity = this.request(actor)
    try {
      window.assertCurrent()
      const proof = GuardianAuthorizationDecisionSchema.parse(
        await awaitWithSignal(
          () =>
            this.deps.guardian.authorize({
              actor: identity,
              profileId,
              permission: 'manage_consents',
            }),
          AbortSignal.timeout(window.remainingMs),
        ),
      )
      window.assertCurrent()
      if (
        proof.actor.userId !== actor.id ||
        proof.actor.sessionId !== actor.sessionId ||
        proof.profileId !== profileId ||
        proof.permission !== 'manage_consents'
      )
        throw new LiveUnavailableError()
      window.narrow(proof)
      return proof.allowed
    } catch {
      throw new LiveUnavailableError()
    }
  }
  async profiles(actor: LiveActor, window: LiveOperationWindow) {
    const identity = { purpose: 'own_parent_session' as const, actor: this.request(actor) },
      ids = new Set<string>(),
      cursors = new Set<string>()
    let after: string | undefined
    do {
      window.assertCurrent()
      let proof: Awaited<ReturnType<GuardedProfileDiscovery['read']>>
      try {
        proof = await this.deps.discovery.read(
          {
            identity,
            page: { limit: 100, after: after ?? null },
            jwtExpiresAt: actor.sessionExpiresAt!,
          },
          { deadline: Date.parse(window.validUntil), clock: this.deps.clock },
        )
      } catch {
        throw new LiveUnavailableError()
      }
      if (proof.state !== 'resolved') throw new LiveAccessError()
      window.narrow(proof)
      for (const id of proof.profileIds) {
        if (ids.has(id)) throw new LiveUnavailableError()
        if (await this.profile(actor, id, window)) ids.add(id)
      }
      after = proof.nextCursor ?? undefined
      if (after) {
        if (cursors.has(after)) throw new LiveUnavailableError()
        cursors.add(after)
      }
    } while (after)
    window.assertCurrent()
    return [...ids]
  }
}
