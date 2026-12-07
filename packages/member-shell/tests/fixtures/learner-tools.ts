import {
  CREATOR_CAPABILITIES,
  type CreatorCapability,
  type LearnerToolsView,
} from '@sistemazero/core/creator-tools'
import {
  initialKidsJourneyPolicy,
  JOURNEY_LEVEL_SLUGS,
  type JourneyLevelSlug,
} from '@sistemazero/core/journey'

/**
 * Trilhas por faixa (T8): o `tools` que o Members manda no `/gamification/me` e em cada participante
 * do Pensa. Os fakes dão exatamente as capacidades pedidas, sem faixa e sem promessa (`upcoming`),
 * com a paleta conquistada (`catalog: 'earned'`).
 */
export function learnerToolsFixture(
  capabilities: readonly CreatorCapability[],
  extra: Partial<LearnerToolsView> = {},
): LearnerToolsView {
  return { band: null, capabilities: [...capabilities], upcoming: [], catalog: 'earned', ...extra }
}

/** A equipe (e a pré-visualização dela): todas as capacidades e o catálogo inteiro do Estúdio. */
export function staffToolsFixture(): LearnerToolsView {
  return {
    band: 'realizador',
    capabilities: [...CREATOR_CAPABILITIES],
    upcoming: [],
    catalog: 'all',
  }
}

/**
 * O que um posto dava na política inicial da Jornada do Criador (acumulado até ele). Serve para
 * traduzir os fakes antigos que projetavam a Jornada por posto sem mudar o que o teste pretendia.
 */
export function journeyRankCapabilities(level: JourneyLevelSlug): CreatorCapability[] {
  const rank = JOURNEY_LEVEL_SLUGS.indexOf(level)
  const granted = initialKidsJourneyPolicy()
    .steps.filter((step) => JOURNEY_LEVEL_SLUGS.indexOf(step.level) <= rank)
    .flatMap((step) => step.capabilities)
  const earned = new Set<string>(granted)
  return CREATOR_CAPABILITIES.filter((capability) => earned.has(capability))
}

export function journeyRankToolsFixture(level: JourneyLevelSlug): LearnerToolsView {
  return learnerToolsFixture(journeyRankCapabilities(level))
}
