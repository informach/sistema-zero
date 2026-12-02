import type { AccessDecision } from '@sistemazero/core/access-rights'
import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import { decideCurrentAccess } from '../../domain/access-rights/access-decision'
import {
  type AccessSelection,
  AccessSelectionSchema,
  type CurrentAccessFacts,
} from '../../domain/access-rights/access-facts'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type {
  AccessIdentityAuthority,
  AccessPolicyAuthority,
} from '../../domain/ports/access-scope.port'

export class AccessDecisionService {
  constructor(
    private readonly deps: {
      identity: AccessIdentityAuthority
      policy: AccessPolicyAuthority
      rights: Pick<AccessRightsRepository, 'evidence' | 'recordDecision'>
      clock: () => Date
      id: () => string
      logger: Logger
    },
  ) {}

  /** Somente ator confiável da borda; a decisão não é um token reutilizável de autorização. */
  async decide(
    actorInput: VerifiedActor,
    selectionInput: AccessSelection,
  ): Promise<AccessDecision> {
    const actor = VerifiedActorSchema.parse(actorInput)
    const selection = AccessSelectionSchema.parse(selectionInput)
    const facts: { -readonly [K in keyof CurrentAccessFacts]: CurrentAccessFacts[K] } = {
      identity: null,
      policy: null,
      grants: null,
    }
    try {
      facts.identity = await this.deps.identity.scope(actor, selection)
    } catch (error) {
      this.deps.logger.error('access.identity.unavailable', {
        error: error instanceof Error ? error.name : 'unknown',
      })
    }
    if (
      facts.identity?.actorAllowed &&
      facts.identity.profileId === selection.profileId &&
      facts.identity.admission === 'ready'
    ) {
      try {
        facts.policy = await this.deps.policy.policy(actor, selection)
      } catch (error) {
        this.deps.logger.error('access.policy.unavailable', {
          error: error instanceof Error ? error.name : 'unknown',
        })
      }
      if (
        facts.policy?.actions.includes(selection.action) &&
        selection.resource.kind !== 'profile_native'
      ) {
        try {
          facts.grants = await this.deps.rights.evidence(selection)
        } catch (error) {
          this.deps.logger.error('access.license.unavailable', {
            error: error instanceof Error ? error.name : 'unknown',
          })
        }
      }
    }
    const now = this.deps.clock()
    const decision = decideCurrentAccess(selection, facts, now)
    try {
      await this.deps.rights.recordDecision({
        id: this.deps.id(),
        actorUserId: actor.actorId,
        selection,
        decision,
        at: now,
      })
    } catch (error) {
      this.deps.logger.error('access.audit.unavailable', {
        error: error instanceof Error ? error.name : 'unknown',
      })
      return {
        status: 'temporarily_unavailable',
        reason: 'runtime_unavailable',
        retryAfterSeconds: 2,
      }
    }
    if (decision.status === 'allowed') {
      const deliveredAt = this.deps.clock().getTime()
      // A auditoria pode esperar no SQL; a espera nunca renova a autoridade original.
      if (
        !Number.isFinite(deliveredAt) ||
        deliveredAt < now.getTime() ||
        deliveredAt >= Date.parse(decision.validUntil)
      ) {
        this.deps.logger.error('access.decision.expired_before_delivery')
        return {
          status: 'temporarily_unavailable',
          reason: 'runtime_unavailable',
          retryAfterSeconds: 2,
        }
      }
    }
    return decision
  }
}
