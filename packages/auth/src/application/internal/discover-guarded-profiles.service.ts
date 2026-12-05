import { DomainError } from '@sistemazero/core/errors'
import { GuardedProfilePageSchema, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import {
  type GuardedProfileDiscoveryRequest,
  GuardedProfileDiscoveryRequestSchema,
  GuardedProfileDiscoveryResponseSchema,
} from '@sistemazero/core/family-identity/guarded-profile-discovery'
import { UnauthorizedError } from '@sistemazero/core/http'
import type { GuardianService } from '../guardians/guardian.service'
import type { ReadOwnParentSessionService } from './read-own-parent-session.service'

export class GuardedProfileDiscoveryUnavailableError extends DomainError {
  readonly code = 'GUARDED_PROFILE_DISCOVERY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir os perfis acompanhados agora.')
  }
}

/** No gateway headers are synthesized. Every request resolves the same native own session. */
export class DiscoverGuardedProfilesService {
  constructor(
    private readonly deps: {
      own: Pick<ReadOwnParentSessionService, 'execute'>
      guardians: Pick<GuardianService, 'resolveParentSession' | 'listGuardedProfiles'>
      clock?: () => number
      monotonic?: () => number
    },
  ) {}
  async execute(raw: unknown, signal?: AbortSignal) {
    const request = GuardedProfileDiscoveryRequestSchema.parse(raw)
    try {
      return await this.read(request, signal)
    } catch (cause) {
      signal?.throwIfAborted()
      if (cause instanceof UnauthorizedError)
        return GuardedProfileDiscoveryResponseSchema.parse({ state: 'denied', request })
      // The directory can carry private names internally. Never log its raw SQL/errors.
      throw new GuardedProfileDiscoveryUnavailableError()
    }
  }
  private async read(request: GuardedProfileDiscoveryRequest, signal?: AbortSignal) {
    const clock = this.deps.clock ?? Date.now,
      monotonic = this.deps.monotonic ?? (() => performance.now())
    const start = clock(),
      monoStart = monotonic()
    let previous = start,
      previousMono = monoStart
    let deadline = Math.min(start + 2000, Date.parse(request.jwtExpiresAt))
    const guard = () => {
      signal?.throwIfAborted()
      const at = clock(),
        mono = monotonic()
      if (
        !Number.isFinite(deadline) ||
        !Number.isFinite(start) ||
        !Number.isFinite(monoStart) ||
        !Number.isFinite(at) ||
        !Number.isFinite(mono) ||
        at < previous ||
        mono < previousMono ||
        at >= deadline ||
        mono - monoStart >= deadline - start
      )
        throw new GuardedProfileDiscoveryUnavailableError()
      previous = at
      previousMono = mono
    }
    guard()
    const scope = await this.deps.own.execute(request.identity)
    guard()
    if (scope.state === 'denied')
      return GuardedProfileDiscoveryResponseSchema.parse({ state: 'denied', request })
    if (
      scope.request.actor.userId !== request.identity.actor.userId ||
      scope.request.actor.sessionId !== request.identity.actor.sessionId
    )
      throw new GuardedProfileDiscoveryUnavailableError()
    if (Date.parse(scope.checkedAt) > clock()) throw new GuardedProfileDiscoveryUnavailableError()
    deadline = Math.min(deadline, Date.parse(scope.validUntil))
    guard()
    const current = await this.deps.guardians.resolveParentSession(
      request.identity.actor.userId,
      request.identity.actor.sessionId,
    )
    guard()
    const actor = VerifiedActorSchema.parse(current.actor)
    if (
      actor.kind !== 'adult' ||
      actor.actorId !== scope.accountId ||
      actor.sessionId !== request.identity.actor.sessionId ||
      actor.effectiveProfileId !== null ||
      actor.supportCaseId !== null
    )
      throw new GuardedProfileDiscoveryUnavailableError()
    const page = GuardedProfilePageSchema.parse(
      await this.deps.guardians.listGuardedProfiles(actor, request.page),
    )
    guard()
    const result = GuardedProfileDiscoveryResponseSchema.parse({
      state: 'resolved',
      request,
      scope,
      profileIds: page.profiles.map((profile) => profile.profileId),
      nextCursor: page.nextCursor,
      checkedAt: scope.checkedAt,
      validUntil: new Date(deadline).toISOString(),
    })
    guard()
    return result
  }
}
