import type { AccessDecision } from '@sistemazero/core/access-rights'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import { decideCurrentAccess } from '../../domain/access-rights/access-decision'
import {
  type AccessSelection,
  AccessSelectionSchema,
  type CurrentAccessFacts,
  familyCourseSupplements,
} from '../../domain/access-rights/access-facts'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type {
  AccessIdentityAuthority,
  AccessPolicyAuthority,
} from '../../domain/ports/access-scope.port'

function runtimeUnavailable(): AccessDecision {
  return {
    status: 'temporarily_unavailable',
    reason: 'runtime_unavailable',
    retryAfterSeconds: 2,
  }
}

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
    restriction?: 'family_supplement',
    dispatch?: 'map_read',
  ): Promise<AccessDecision> {
    const actor = VerifiedActorSchema.parse(actorInput)
    const selection = AccessSelectionSchema.parse(selectionInput)
    const started = performance.now()
    const window = createAuthorityWindow({
      clock: this.deps.clock,
      unavailable: () => new Error('Janela original da decisão encerrada.'),
    })
    const facts: { -readonly [K in keyof CurrentAccessFacts]: CurrentAccessFacts[K] } = {
      identity: null,
      policy: null,
      grants: null,
    }
    try {
      window.current()
      facts.identity = await this.deps.identity.scope(actor, selection)
      window.narrow(facts.identity?.validUntil ?? null)
    } catch (error) {
      facts.identity = null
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
        window.current()
        facts.policy = await this.deps.policy.policy(actor, selection)
        window.narrow(facts.policy?.validUntil ?? null)
      } catch (error) {
        facts.policy = null
        this.deps.logger.error('access.policy.unavailable', {
          error: error instanceof Error ? error.name : 'unknown',
        })
      }
      if (
        facts.policy?.actions.includes(selection.action) &&
        selection.resource.kind !== 'profile_native'
      ) {
        try {
          window.current()
          const evidence = await this.deps.rights.evidence(selection)
          facts.grants =
            restriction === 'family_supplement'
              ? familyCourseSupplements(evidence, selection.profileId, actor.familyId)
              : evidence
          window.current()
        } catch (error) {
          facts.grants = null
          this.deps.logger.error('access.license.unavailable', {
            error: error instanceof Error ? error.name : 'unknown',
          })
        }
      }
    }
    const checked = performance.now()
    const now = this.deps.clock()
    let decision = decideCurrentAccess(selection, facts, now)
    if (decision.status === 'allowed') {
      try {
        window.narrow(decision.validUntil)
      } catch {
        this.deps.logger.error('access.decision.expired_before_delivery')
        decision = runtimeUnavailable()
      }
    }
    try {
      await this.deps.rights.recordDecision({
        id: this.deps.id(),
        actorUserId: actor.actorId,
        selection,
        decision,
        at: now,
        ...(dispatch &&
        selection.action === 'read' &&
        selection.resource.kind === 'activity_library'
          ? { dispatch }
          : {}),
      })
    } catch (error) {
      this.deps.logger.error('access.audit.unavailable', {
        error: error instanceof Error ? error.name : 'unknown',
      })
      return runtimeUnavailable()
    } finally {
      // Medir a espera da gravação separada da conferência sem registrar dados do perfil.
      const finished = performance.now()
      if (finished - started >= 500)
        this.deps.logger.warn('access.decision.slow', {
          checksMs: Math.round(checked - started),
          auditMs: Math.round(finished - checked),
        })
    }
    if (decision.status === 'allowed') {
      // A auditoria pode esperar no SQL; a espera nunca renova a autoridade original.
      try {
        window.current()
      } catch {
        this.deps.logger.error('access.decision.expired_before_delivery')
        return runtimeUnavailable()
      }
    }
    return decision
  }
}
