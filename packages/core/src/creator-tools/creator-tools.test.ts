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
    // Cada faixa à frente que soma algo, com o que soma (sem repetir o que uma faixa antes já trouxe).
    expect(view.upcoming.map((step) => step.band)).toEqual(['construtor', 'inventor', 'arquiteto'])
    expect(view.upcoming[0]?.adds).toEqual(
      expect.arrayContaining(['ai', 'pensa', 'pinta-complete', 'molda-intermediate']),
    )
    expect(view.upcoming[1]?.adds).toEqual(['bridge'])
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

  test('sem faixa: as da primeira faixa, sem promessa; o Realizador não tem faixa à frente', async () => {
    const { learnerToolsView } = await import('./index')
    const semFaixa = learnerToolsView({
      band: null,
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect([semFaixa.capabilities, semFaixa.upcoming]).toEqual([['studio', 'pinta', 'molda'], []])
    expect(
      learnerToolsView({ band: 'realizador', policy: new Map(), retained: [], legacyJourney: [] })
        .upcoming,
    ).toEqual([])
  })

  test('o estado de cada ferramenta e a faixa em que ela chega', async () => {
    const { capabilityOpensAt, creativeToolState, learnerToolsView, LearnerToolsViewSchema } =
      await import('./index')
    const faisca = learnerToolsView({
      band: 'faisca',
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect(creativeToolState({ tool: 'pinta', owned: true, tools: faisca })).toEqual({
      state: 'available',
      opensAt: null,
    })
    // O Pensa pede o Pensa e o Zappy: os dois chegam no Construtor.
    expect(creativeToolState({ tool: 'pensa', owned: true, tools: faisca })).toEqual({
      state: 'band-locked',
      opensAt: 'construtor',
    })
    expect(capabilityOpensAt(faisca, 'pro')).toBe('arquiteto')
    expect(capabilityOpensAt(faisca, 'studio')).toBeNull()
    expect(creativeToolState({ tool: 'pensa', owned: false, tools: faisca }).state).toBe(
      'not-included',
    )
    expect(creativeToolState({ tool: 'pensa', owned: null, tools: faisca }).state).toBe(
      'unavailable',
    )
    expect(creativeToolState({ tool: 'molda', owned: true, tools: null }).state).toBe('unavailable')
    // Uma política que nenhuma faixa à frente cumpre: travada, sem prometer faixa.
    const semPensa = learnerToolsView({
      band: 'faisca',
      policy: new Map(
        (
          ['explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'] as const
        ).map((band) => [band, ['studio'] as const]),
      ),
      retained: [],
      legacyJourney: [],
    })
    expect(creativeToolState({ tool: 'pensa', owned: true, tools: semPensa })).toEqual({
      state: 'band-locked',
      opensAt: null,
    })
    // O contrato confere a vista que o servidor manda.
    expect(LearnerToolsViewSchema.safeParse(faisca).success).toBe(true)
    expect(LearnerToolsViewSchema.safeParse({ ...faisca, band: 'bebe' }).success).toBe(false)
  })

  test('o Pinta: essencial pela faixa, completo no Construtor ou pela Jornada', async () => {
    const { pintaEdition } = await import('./index')
    expect(pintaEdition(['studio'])).toBeNull()
    expect(pintaEdition(['pinta'])).toBe('essential')
    expect(pintaEdition(['pinta', 'pinta-complete'])).toBe('complete')
  })
})
