import { describe, expect, test } from 'bun:test'
import {
  JOURNEY_LEVEL_SLUGS,
  type JourneyLevelSlug,
  THREE_D_CREATION_MIN_LEVEL,
} from '../src/journey'
import { MOLDA_TOOL_BAND_LEVELS } from './fixtures/legacy-kids-tool-levels'

describe('faixas de ferramentas do Molda', () => {
  test('a faixa de entrada é o próprio portão do Molda, e os postos crescem estritamente', () => {
    expect(MOLDA_TOOL_BAND_LEVELS.basic).toBe(THREE_D_CREATION_MIN_LEVEL)
    const levels: readonly JourneyLevelSlug[] = [
      MOLDA_TOOL_BAND_LEVELS.basic,
      MOLDA_TOOL_BAND_LEVELS.intermediate,
      MOLDA_TOOL_BAND_LEVELS.professional,
    ]
    const order = levels.map((slug) => JOURNEY_LEVEL_SLUGS.indexOf(slug))
    expect(order.every((index) => index >= 0)).toBe(true)
    for (let i = 1; i < order.length; i++) expect(order[i]!).toBeGreaterThan(order[i - 1]!)
  })

  test('as faixas são as três de sempre, na ordem: o molda confere o outro lado pelo nome', () => {
    expect(Object.keys(MOLDA_TOOL_BAND_LEVELS)).toEqual(['basic', 'intermediate', 'professional'])
  })
})
