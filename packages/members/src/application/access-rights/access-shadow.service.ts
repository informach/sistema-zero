import type { Logger } from '@sistemazero/core/logging'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { legacyToolOf } from '../../domain/access-rights/legacy-coverage'
import { shadowOutcome } from '../../domain/access-rights/shadow'
import type { AccessRightsOperations } from '../../domain/ports/access-rights-operations.port'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'

/** Observa sem mudar a resposta do guard antigo; falha da sombra só vira log. */
export class AccessShadowService {
  private inFlight = 0

  constructor(
    private readonly deps: {
      rights: Pick<AccessRightsRepository, 'evidence'>
      operations: Pick<AccessRightsOperations, 'recordShadow'>
      clock: () => Date
      id: () => string
      logger: Logger
      /** Fração das observações gravadas (0..1); a métrica de log conta todas. */
      sampleRate: number
      random?: () => number
      maxInFlight?: number
    },
  ) {}

  /**
   * Telas das ferramentas livres no Kids (`GET /members/access?refs=`): a resposta antiga de cada
   * ferramenta comparada com a licença nova do perfil para iniciar um trabalho na ferramenta.
   */
  observeTools(profileId: string, legacy: Readonly<Record<string, boolean>>): void {
    if (this.inFlight >= (this.deps.maxInFlight ?? 20)) return
    this.inFlight += 1
    void this.compareTools(profileId, legacy)
      .catch((error) =>
        this.deps.logger.warn('access.shadow.failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        this.inFlight -= 1
      })
  }

  private async compareTools(profileId: string, legacy: Readonly<Record<string, boolean>>) {
    for (const [ref, legacyAllowed] of Object.entries(legacy)) {
      const tool = legacyToolOf(ref)
      if (!tool) continue
      const selection = {
        profileId,
        resource: { kind: 'free_tool' as const, tool },
        action: 'start' as const,
      }
      const at = this.deps.clock()
      const coverage = licenseCoverage(selection, await this.deps.rights.evidence(selection), at)
      const outcome = shadowOutcome(legacyAllowed, coverage.state)
      this.deps.logger.info('access.shadow.observed', { surface: 'tools_access', tool, outcome })
      if ((this.deps.random ?? Math.random)() >= this.deps.sampleRate) continue
      await this.deps.operations.recordShadow({
        id: this.deps.id(),
        surface: 'tools_access',
        profileId,
        resource: selection.resource,
        action: selection.action,
        legacyAllowed,
        licenseState: coverage.state,
        outcome,
        observedAt: at,
      })
    }
  }
}
