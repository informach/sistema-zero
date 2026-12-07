// As ferramentas do Molda por faixa etária (o que abre e a frase do que vem) são do member-shell
// (`moldaToolAccessFromTools`, `tests/learner-tools.test.ts` de lá). Aqui ficam a comemoração do
// Molda e a promessa de cada faixa do pacote.
import { describe, expect, test } from 'bun:test'
import {
  initialKidsJourneyPolicy,
  JOURNEY_COURSE_TIERS,
  type JourneyLevelSlug,
  journeySlotsForTier,
  type KidsJourneyView,
  projectKidsJourney,
} from '@sistemazero/core/journey'
import { MOLDA_TOOL_BAND_LEVELS } from '../../core/tests/fixtures/legacy-kids-tool-levels'
import { MOLDA_TOOL_BANDS, moldaToolFamilyIds } from '../../molda/src/core/toolFamilies'
import { LEVEL_ORDER } from '../src/lib/level-info'
import {
  MOLDA_BAND_PROMISES,
  moldaCapabilitiesGain,
  moldaFeatureList,
} from '../src/lib/molda-level-gain'
import { JOURNEY_REWARD_INFO } from './fixtures/legacy-journey-rewards'

const catalog = JOURNEY_COURSE_TIERS.flatMap((tier, index) =>
  Array.from({ length: journeySlotsForTier(tier) }, (_, slot) => ({
    id: `00000000-0000-4000-8000-${String(index * 10 + slot + 1).padStart(12, '0')}`,
    audience: 'kids' as const,
    modality: 'recorded' as const,
    status: 'published' as const,
    tier,
    slot: slot + 1,
    journeyRole: 'positioned' as const,
    graduationOnly: false,
    hasShowcaseBlock: true,
  })),
)
function seedView(level: JourneyLevelSlug): KidsJourneyView {
  return projectKidsJourney({
    policy: initialKidsJourneyPolicy(),
    policyVersion: 1,
    catalog,
    milestones: [],
    earned: { level, capabilities: [], courseAccess: { entry: [], expanded: [], reward: [] } },
  })
}

describe('moldaCapabilitiesGain', () => {
  test('o seed mantém as faixas nos mesmos postos, comparando capacidades reais anteriores e atuais', () => {
    for (const level of LEVEL_ORDER) {
      const index = LEVEL_ORDER.indexOf(level)
      const previous = LEVEL_ORDER[index - 1]
      const gain = moldaCapabilitiesGain(
        previous ? seedView(previous).earned.capabilities : [],
        seedView(level).earned.capabilities,
      )
      if (level === 'explorer') expect(gain).toContain('oficina 3D')
      else if (level === 'architect') expect(gain).toContain('a malha')
      else if (level === 'god') expect(gain).toContain('os ossos')
      else expect(gain, level).toBeNull()
    }
  })
})

describe('a promessa do Molda é uma só e é verdade', () => {
  test('cada família prometida abre de fato naquela faixa do pacote', () => {
    for (const band of MOLDA_TOOL_BANDS) {
      const promise = MOLDA_BAND_PROMISES[band]
      expect(promise.features.length, band).toBe(promise.families.length)
      for (const family of promise.families)
        expect(moldaToolFamilyIds([band]) as readonly string[], `${band}: ${family}`).toContain(
          family,
        )
    }
  })

  test('a comemoração e as recompensas da jornada dizem a mesma lista', () => {
    for (const band of MOLDA_TOOL_BANDS) {
      const level = MOLDA_TOOL_BAND_LEVELS[band]
      const previous = LEVEL_ORDER[LEVEL_ORDER.indexOf(level as JourneyLevelSlug) - 1]
      expect(
        moldaCapabilitiesGain(
          previous ? seedView(previous).earned.capabilities : [],
          seedView(level as JourneyLevelSlug).earned.capabilities,
        ),
        band,
      ).toContain(moldaFeatureList(band))
      if (band === 'basic') continue
      expect(
        JOURNEY_REWARD_INFO[level as keyof typeof JOURNEY_REWARD_INFO].description,
        band,
      ).toContain(moldaFeatureList(band))
    }
  })
})
