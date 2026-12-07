import { describe, expect, test } from 'bun:test'
import {
  CreatorCapabilitySetSchema,
  effectiveCapabilities,
  missingCapabilityDependencies,
  normalizeCapabilities,
} from './index'

describe('capacidades das ferramentas', () => {
  test('a soma nunca retira o que foi guardado e põe em ordem canônica', () => {
    expect(
      effectiveCapabilities({
        band: ['studio', 'molda'],
        retained: ['pro', 'studio'],
        legacyJourney: [],
      }),
    ).toEqual(['studio', 'molda', 'pro'])
  })

  test('o Pinta ganho na Jornada continua completo; o Pinta da faixa é o essencial', () => {
    expect(
      effectiveCapabilities({ band: ['studio'], retained: [], legacyJourney: ['pinta'] }),
    ).toEqual(['studio', 'pinta', 'pinta-complete'])
    expect(
      effectiveCapabilities({ band: ['studio', 'pinta'], retained: ['pinta'], legacyJourney: [] }),
    ).toEqual(['studio', 'pinta'])
  })

  test('as dependências são conferidas', () => {
    expect(missingCapabilityDependencies(['pensa'])).toEqual([
      { capability: 'pensa', requires: 'ai' },
    ])
    expect(missingCapabilityDependencies(['pinta', 'pinta-complete'])).toEqual([])
    expect(CreatorCapabilitySetSchema.safeParse(['studio', 'bridge']).success).toBe(true)
    expect(CreatorCapabilitySetSchema.safeParse(['bridge']).success).toBe(false)
    expect(CreatorCapabilitySetSchema.safeParse(['studio', 'studio']).success).toBe(false)
  })

  test('normalizar tira repetidas', () => {
    expect(normalizeCapabilities(['pro', 'studio', 'pro'])).toEqual(['studio', 'pro'])
  })
})

describe('as ferramentas de quem aprende (T8)', () => {
  test('a faixa, o guardado e a Jornada; o que chega na próxima faixa', async () => {
    const { learnerToolsView } = await import('./index')
    const view = learnerToolsView({
      band: 'explorador',
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect(view.capabilities).toEqual(['studio', 'pinta', 'molda'])
    expect(view.next?.band).toBe('construtor')
    expect(view.next?.adds).toContain('ai')
    // Numa turma de faixa menor, o que a faixa da idade já liberou continua (guardado).
    const turmaMenor = learnerToolsView({
      band: 'faisca',
      policy: new Map(),
      retained: ['studio', 'pinta', 'molda', 'ai', 'pensa'],
      legacyJourney: [],
    })
    expect(turmaMenor.capabilities).toEqual(expect.arrayContaining(['ai', 'pensa']))
    // O Pinta ganho pela Jornada continua completo.
    expect(
      learnerToolsView({
        band: 'faisca',
        policy: new Map(),
        retained: [],
        legacyJourney: ['pinta'],
      }).capabilities,
    ).toContain('pinta-complete')
    // A política gravada vale no lugar do padrão.
    expect(
      learnerToolsView({
        band: 'faisca',
        policy: new Map([['faisca', ['studio']]]),
        retained: [],
        legacyJourney: [],
      }).capabilities,
    ).toEqual(['studio'])
  })

  test('sem faixa: as da primeira faixa, sem "próxima"; o Realizador não tem próxima', async () => {
    const { learnerToolsView } = await import('./index')
    const semFaixa = learnerToolsView({
      band: null,
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect([semFaixa.capabilities, semFaixa.next]).toEqual([['studio', 'pinta', 'molda'], null])
    expect(
      learnerToolsView({ band: 'realizador', policy: new Map(), retained: [], legacyJourney: [] })
        .next,
    ).toBeNull()
  })
})
