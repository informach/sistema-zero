import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  CREATOR_CAPABILITIES,
  type CreatorCapability,
  type LearnerToolsView,
  learnerToolsView,
} from '@sistemazero/core/creator-tools'

/**
 * Trilhas por faixa (T8): as ferramentas que o Members manda no `tools` do `/gamification/me`.
 * `kidsTools(capabilities)` = uma criança com exatamente estas capacidades (a faixa só importa para
 * o que chega depois); `kidsToolsInBand(band)` = a política padrão da faixa; `staffTools` = a
 * equipe (todas as capacidades e o catálogo inteiro).
 */
export function kidsTools(
  capabilities: readonly CreatorCapability[],
  band: AgeBand = 'construtor',
): LearnerToolsView {
  return { band, capabilities: [...capabilities], upcoming: [], catalog: 'earned' }
}

export function kidsToolsInBand(band: AgeBand | null): LearnerToolsView {
  return learnerToolsView({
    band,
    ageBand: band,
    policy: new Map(),
    retained: [],
    legacyJourney: [],
  })
}

export const staffTools: LearnerToolsView = {
  band: 'realizador',
  capabilities: [...CREATOR_CAPABILITIES],
  upcoming: [],
  catalog: 'all',
}
