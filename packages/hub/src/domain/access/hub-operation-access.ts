import { canonicalJson } from '@sistemazero/core/creations'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../identity/hub-actor-identity'
import type { HubAccessAuthority, HubAccessLease } from '../ports/hub-access-source.port'

/** Uma requisição, uma janela original; concessões só estreitam esse contexto estável. */
export function beginHubOperationAccess(
  source: HubActorIdentityContext,
): Readonly<{ context: HubActorIdentityContext; access: HubAccessAuthority }> {
  const leases: HubAccessLease[] = []
  let terminal: HubActorIdentityDeniedError | HubActorIdentityUnavailableError | null = null
  const assertCurrent = () => {
    if (terminal) throw terminal
    try {
      const at = source.assertCurrent()
      for (const lease of leases) lease.assertCurrent()
      return at
    } catch (error) {
      terminal =
        error instanceof HubActorIdentityDeniedError
          ? error
          : new HubActorIdentityUnavailableError()
      throw terminal
    }
  }
  const validUntil = () =>
    new Date(
      Math.min(
        Date.parse(source.validUntil),
        ...leases.map((lease) => Date.parse(lease.scope.validUntil)),
      ),
    ).toISOString()
  const accept = (lease: HubAccessLease) => {
    assertCurrent()
    lease.assertCurrent()
    const frame = lease.scope
    if (
      canonicalJson(frame.request.actor) !== canonicalJson(source.actor) ||
      canonicalJson(frame.identity) !== canonicalJson(source.identity) ||
      frame.generationCreatedAt !== source.generationCreatedAt ||
      frame.authorizerAccountId !== source.authorizerAccountId ||
      frame.currentRole !== source.currentRole ||
      frame.authorizationVersion !== source.authorizationVersion ||
      frame.currentUserVersion !== source.currentUserVersion ||
      frame.profileAgeVersion !==
        (source.kind === 'owned_learner_profile' ? source.profileAgeVersion : undefined) ||
      canonicalJson(frame.financialOrigin) !== canonicalJson(source.financialOrigin)
    ) {
      terminal = new HubActorIdentityUnavailableError()
      throw terminal
    }
    leases.push(lease)
    assertCurrent()
    return frame.access
  }
  const access = Object.freeze({
    accept,
    deny(): never {
      terminal ??= new HubActorIdentityDeniedError()
      throw terminal
    },
    get validUntil() {
      return validUntil()
    },
    assertCurrent,
  })
  const wrap = (current: HubActorIdentityContext): HubActorIdentityContext =>
    Object.freeze({
      ...current,
      get closed() {
        return terminal !== null || current.closed
      },
      get observedAt() {
        return current.observedAt
      },
      get validUntil() {
        return validUntil()
      },
      assertCurrent,
      async recapture() {
        assertCurrent()
        const next = await current.recapture()
        assertCurrent()
        return wrap(next)
      },
    })
  return Object.freeze({ context: wrap(source), access })
}
