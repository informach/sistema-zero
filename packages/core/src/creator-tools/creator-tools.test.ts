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
      ageBand: 'explorador',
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
      ageBand: 'faisca',
      policy: new Map(),
      retained: ['studio', 'pinta', 'molda', 'ai', 'pensa'],
      legacyJourney: [],
    })
    expect(turmaMenor.capabilities).toEqual(expect.arrayContaining(['ai', 'pensa']))
    // O Pinta ganho pela Jornada continua completo.
    expect(
      learnerToolsView({
        band: 'faisca',
        ageBand: 'faisca',
        policy: new Map(),
        retained: [],
        legacyJourney: ['pinta'],
      }).capabilities,
    ).toContain('pinta-complete')
    // A política gravada vale no lugar do padrão.
    expect(
      learnerToolsView({
        band: 'faisca',
        ageBand: 'faisca',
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
      ageBand: null,
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect([semFaixa.capabilities, semFaixa.upcoming]).toEqual([['studio', 'pinta', 'molda'], []])
    expect(
      learnerToolsView({
        band: 'realizador',
        ageBand: 'realizador',
        policy: new Map(),
        retained: [],
        legacyJourney: [],
      }).upcoming,
    ).toEqual([])
  })

  test('o estado de cada ferramenta e a faixa em que ela chega', async () => {
    const { capabilityOpensAt, creativeToolState, learnerToolsView, LearnerToolsViewSchema } =
      await import('./index')
    const faisca = learnerToolsView({
      band: 'faisca',
      ageBand: 'faisca',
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
      ageBand: 'faisca',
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

  test('a turma decide a faixa, a idade decide o Zappy (proteção do menor, 07/12)', async () => {
    const { ageBlockedCapabilities, creativeToolState, learnerToolsView } = await import('./index')
    // Faísca de 5 anos numa turma Construtor: o resto do Construtor vale; o Zappy e o Pensa, não.
    const faiscaNoConstrutor = learnerToolsView({
      band: 'construtor',
      ageBand: 'faisca',
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect(faiscaNoConstrutor.capabilities).toEqual([
      'studio',
      'pinta',
      'pinta-complete',
      'molda',
      'molda-intermediate',
    ])
    // E não promete o Zappy para a faixa seguinte: ele chega com a idade.
    expect(faiscaNoConstrutor.upcoming.flatMap((step) => step.adds)).not.toContain('ai')
    expect(creativeToolState({ tool: 'pensa', owned: true, tools: faiscaNoConstrutor })).toEqual({
      state: 'band-locked',
      opensAt: null,
    })
    // Faísca de 5 anos numa turma Explorador: a turma seguinte (Construtor) não traz o Zappy, que
    // chega com a idade; nada de promessa. Na faixa da própria idade, a promessa continua.
    const faiscaNoExplorador = learnerToolsView({
      band: 'explorador',
      ageBand: 'faisca',
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect(faiscaNoExplorador.upcoming.flatMap((step) => step.adds)).not.toContain('ai')
    expect(faiscaNoExplorador.upcoming.flatMap((step) => step.adds)).not.toContain('pensa')
    expect(faiscaNoExplorador.upcoming[0]?.adds).toEqual(
      expect.arrayContaining(['pinta-complete', 'molda-intermediate']),
    )
    const exploradorPelaIdade = learnerToolsView({
      band: 'explorador',
      ageBand: 'explorador',
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect(exploradorPelaIdade.upcoming[0]).toMatchObject({ band: 'construtor' })
    expect(exploradorPelaIdade.upcoming[0]?.adds).toEqual(expect.arrayContaining(['ai', 'pensa']))
    // Sem data de nascimento: sem Zappy pela faixa.
    expect(
      learnerToolsView({
        band: 'construtor',
        ageBand: null,
        policy: new Map(),
        retained: [],
        legacyJourney: [],
      }).capabilities,
    ).not.toContain('ai')
    // 9 anos numa turma Construtor: o que a idade dá.
    const noveAnos = learnerToolsView({
      band: 'construtor',
      ageBand: 'construtor',
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect(noveAnos.capabilities).toEqual(expect.arrayContaining(['ai', 'pensa']))
    // 9 anos numa turma Explorador: o que a idade dá (o Zappy e o Pensa), que a turma não daria.
    const noveNoExplorador = learnerToolsView({
      band: 'explorador',
      ageBand: 'construtor',
      policy: new Map(),
      retained: [],
      legacyJourney: [],
    })
    expect(noveNoExplorador.capabilities).toEqual(
      expect.arrayContaining(['ai', 'pensa', 'molda-intermediate']),
    )
    // A política da faixa da idade manda: liberada na autoria para a Explorador, o Zappy vale.
    expect([
      ...ageBlockedCapabilities(new Map([['explorador', ['studio', 'ai']]]), 'explorador'),
    ]).toEqual([])
    expect([...ageBlockedCapabilities(new Map(), 'explorador')].sort()).toEqual(['ai', 'pensa'])
    // A Jornada antiga também passa pela idade no Zappy e no Pensa (decisão de 07/12: em casa, a IA
    // segue a faixa da idade); o resto do que ela deu continua.
    // Seis anos (Faísca pela idade) numa turma Construtor, com o Zappy e o Pensa da Jornada.
    const seisAnosComJornada = learnerToolsView({
      band: 'construtor',
      ageBand: 'faisca',
      policy: new Map(),
      retained: [],
      legacyJourney: ['studio', 'ai', 'pensa', 'pinta', 'bridge'],
    })
    expect(seisAnosComJornada.capabilities).not.toContain('ai')
    expect(seisAnosComJornada.capabilities).not.toContain('pensa')
    expect(seisAnosComJornada.capabilities).toEqual(
      expect.arrayContaining(['studio', 'pinta', 'pinta-complete', 'bridge']),
    )
    // Sem data de nascimento: o Zappy da Jornada também não vale.
    expect(
      learnerToolsView({
        band: 'construtor',
        ageBand: null,
        policy: new Map(),
        retained: [],
        legacyJourney: ['ai', 'pensa'],
      }).capabilities,
    ).not.toContain('ai')
    // 9 anos (Construtor pela idade) numa turma Explorador: o Zappy e o Pensa da Jornada continuam.
    expect(
      learnerToolsView({
        band: 'explorador',
        ageBand: 'construtor',
        policy: new Map(),
        retained: [],
        legacyJourney: ['ai', 'pensa'],
      }).capabilities,
    ).toEqual(expect.arrayContaining(['ai', 'pensa']))
    // Se a autoria tirar o Zappy da Construtor, a Jornada não passa por cima da faixa da idade.
    expect(
      learnerToolsView({
        band: 'explorador',
        ageBand: 'construtor',
        policy: new Map([['construtor', ['studio', 'pinta']]]),
        retained: [],
        legacyJourney: ['ai', 'pensa'],
      }).capabilities,
    ).not.toContain('ai')
    // O Realizador (o adulto) fica fora da régua: o que a Jornada adulta deu nunca sai, mesmo com o
    // Zappy tirado do Realizador na autoria.
    expect(
      learnerToolsView({
        band: 'realizador',
        ageBand: 'realizador',
        policy: new Map([['realizador', ['studio']]]),
        retained: [],
        legacyJourney: ['ai', 'pensa'],
      }).capabilities,
    ).toEqual(expect.arrayContaining(['ai', 'pensa']))
  })

  test('o Pinta: essencial pela faixa, completo no Construtor ou pela Jornada', async () => {
    const { pintaEdition } = await import('./index')
    expect(pintaEdition(['studio'])).toBeNull()
    expect(pintaEdition(['pinta'])).toBe('essential')
    expect(pintaEdition(['pinta', 'pinta-complete'])).toBe('complete')
  })
})
