import type { AccessAction, ResourceRef } from '@sistemazero/core/access-rights'
import type { Logger } from '@sistemazero/core/logging'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
import { legacyToolOf } from '../../domain/access-rights/legacy-coverage'
import { shadowOutcome } from '../../domain/access-rights/shadow'
import type {
  AccessRightsOperations,
  ShadowObservation,
} from '../../domain/ports/access-rights-operations.port'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'

/** Observa sem mudar a resposta do guard antigo; falha da sombra só vira log. */
export class AccessShadowService {
  private inFlight = 0

  constructor(
    private readonly deps: {
      rights: Pick<AccessRightsRepository, 'evidence'> & {
        toolEvidence(
          profileId: string,
          resources: readonly Extract<ResourceRef, { kind: 'free_tool' }>[],
        ): Promise<readonly GrantEvidence[] | null>
      }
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

  /** Curso gravado continua no guard V1; a licença preparada nunca muda a resposta desta observação. */
  observeRecordedCourse(
    profileId: string,
    courseId: string,
    legacyAllowed: boolean,
    action: AccessAction = 'read',
  ): void {
    if (this.inFlight >= (this.deps.maxInFlight ?? 20)) return
    this.inFlight++
    void this.compareRecordedCourse(profileId, courseId, legacyAllowed, action)
      .catch((error) =>
        this.deps.logger.warn('access.shadow.failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        this.inFlight--
      })
  }

  private async compareRecordedCourse(
    profileId: string,
    courseId: string,
    legacyAllowed: boolean,
    action: AccessAction,
  ) {
    const resources: ResourceRef[] = [
        { kind: 'course', courseId },
        { kind: 'journey', audience: 'kids' },
      ],
      at = this.deps.clock(),
      results = await Promise.all(
        resources.map(async (resource) => ({
          resource,
          coverage: licenseCoverage(
            { profileId, resource, action },
            await this.deps.rights.evidence({ profileId, resource, action }),
            at,
          ),
        })),
      ),
      selected =
        results.find((item) => item.coverage.state === 'covered') ??
        results.find((item) => item.coverage.state === 'unavailable') ??
        results[0]
    if (!selected) return
    const outcome = shadowOutcome(legacyAllowed, selected.coverage.state)
    this.deps.logger.info('access.shadow.observed', { surface: 'recorded_course_guard', outcome })
    if ((this.deps.random ?? Math.random)() >= this.deps.sampleRate) return
    await this.deps.operations.recordShadow([
      {
        id: this.deps.id(),
        surface: 'recorded_course_guard',
        profileId,
        resource: selected.resource,
        action,
        legacyAllowed,
        licenseState: selected.coverage.state,
        outcome,
        observedAt: at,
      },
    ])
  }

  private async compareTools(profileId: string, legacy: Readonly<Record<string, boolean>>) {
    const tools = Object.entries(legacy).flatMap(([ref, legacyAllowed]) => {
      const tool = legacyToolOf(ref)
      return tool ? [{ resource: { kind: 'free_tool' as const, tool }, legacyAllowed }] : []
    })
    if (!tools.length) return
    const at = this.deps.clock()
    const batch =
      tools.length > 1
        ? await this.deps.rights.toolEvidence(
            profileId,
            tools.map(({ resource }) => resource),
          )
        : null
    const sampled: ShadowObservation[] = []
    for (const { resource, legacyAllowed } of tools) {
      const { tool } = resource
      const selection = { profileId, resource, action: 'start' as const }
      const coverage = licenseCoverage(
        selection,
        batch ?? (await this.deps.rights.evidence(selection)),
        at,
      )
      const outcome = shadowOutcome(legacyAllowed, coverage.state)
      this.deps.logger.info('access.shadow.observed', { surface: 'tools_access', tool, outcome })
      if ((this.deps.random ?? Math.random)() >= this.deps.sampleRate) continue
      sampled.push({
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
    // Uma abertura pode comparar várias ferramentas. Mantém a amostragem individual
    // e grava as observações da própria consulta em um único INSERT, sem fila nem espera.
    if (sampled.length) await this.deps.operations.recordShadow(sampled)
  }
}
