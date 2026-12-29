import { describe, expect, test } from 'bun:test'
import { learnerToolsView } from '@sistemazero/core/creator-tools'
import { moldaToolFamilyIds } from '@sistemazero/molda/tools'
import { familiasDasFaixas } from '@sistemazero/molda-cenarios-core/v2'
import { PINTA_TOOL_PRESETS } from '@sistemazero/pinta/assets'
import {
  cenariosToolAccessFromTools,
  hasTool,
  learnerTools,
  learnerToolsForSession,
  moldaOpenBands,
  moldaToolAccessFromTools,
  opensAtPhrase,
  pintaAllowToolsFromTools,
} from '../src/lib/learner-tools'
import { learnerToolsFixture, staffToolsFixture } from './fixtures/learner-tools'

/** As ferramentas que o core calcula para uma faixa com a política padrão. */
function band(name: Parameters<typeof learnerToolsView>[0]['band']) {
  return learnerToolsView({
    band: name,
    ageBand: name,
    policy: new Map(),
    retained: [],
    legacyJourney: [],
  })
}

describe('a leitura do `tools` do Members', () => {
  test('ausente ou malformado é indisponível (null), diferente de quem não tem ferramentas', () => {
    const none = learnerToolsFixture([])
    expect(learnerTools({ tools: none })).toEqual(none)
    for (const body of [
      null,
      undefined,
      {},
      { tools: null },
      { tools: { ...none, capabilities: ['magia'] } },
      { tools: { ...none, band: 'bebe' } },
      { tools: { ...none, catalog: 'tudo' } },
      { tools: { band: null, capabilities: [], upcoming: [] } },
      // A Jornada antiga não é mais lida como fonte das ferramentas.
      { kidsJourney: { earned: { capabilities: ['studio'] } } },
      { journey: { capabilities: ['studio'] } },
    ])
      expect(learnerTools(body as never)).toBeNull()
  })

  test('hasTool confere só a lista em vigor, sem deduzir pelo catálogo ou pela faixa', () => {
    const tools = learnerToolsFixture(['studio', 'pinta'], { band: 'realizador' })
    expect(hasTool(tools, 'studio')).toBe(true)
    expect(hasTool(tools, 'pro')).toBe(false)
    expect(hasTool(learnerToolsFixture([], { catalog: 'all' }), 'studio')).toBe(false)
  })
})

describe('as faixas do Molda e dos Cenários pelas ferramentas', () => {
  test('as faixas abertas seguem as capacidades, da mais simples à mais completa', () => {
    expect(moldaOpenBands(learnerToolsFixture([]))).toEqual([])
    expect(moldaOpenBands(learnerToolsFixture(['molda']))).toEqual(['basic'])
    expect(
      moldaOpenBands(learnerToolsFixture(['molda-professional', 'molda', 'molda-intermediate'])),
    ).toEqual(['basic', 'intermediate', 'professional'])
    expect(moldaOpenBands(band('explorador'))).toEqual(['basic'])
  })

  test('com as três faixas abertas nada é restringido (`undefined`)', () => {
    const all = learnerToolsFixture(['molda', 'molda-intermediate', 'molda-professional'])
    expect(moldaToolAccessFromTools(all)).toBeUndefined()
    expect(cenariosToolAccessFromTools(all)).toBeUndefined()
    expect(moldaToolAccessFromTools(staffToolsFixture())).toBeUndefined()
    expect(moldaToolAccessFromTools(band('arquiteto'))).toBeUndefined()
  })

  test('o que está fechado diz a faixa em que abre (pela promessa do `upcoming`)', () => {
    const explorador = band('explorador')
    expect(moldaToolAccessFromTools(explorador)).toEqual({
      allow: moldaToolFamilyIds(['basic']),
      upcoming: [
        { when: 'Abrem na faixa Construtor', families: moldaToolFamilyIds(['intermediate']) },
        { when: 'Abrem na faixa Arquiteto', families: moldaToolFamilyIds(['professional']) },
      ],
    })
    expect(cenariosToolAccessFromTools(explorador)).toEqual({
      allow: familiasDasFaixas(['basic']),
      upcoming: [
        { when: 'Abrem na faixa Construtor', families: familiasDasFaixas(['intermediate']) },
        { when: 'Abrem na faixa Arquiteto', families: familiasDasFaixas(['professional']) },
      ],
    })
    // O nome editado da faixa entra na frase.
    expect(moldaToolAccessFromTools(explorador, (name) => `«${name}»`)?.upcoming?.[0]?.when).toBe(
      'Abrem na faixa «construtor»',
    )
  })

  test('sem faixa à frente que traga a ferramenta, nenhuma promessa', () => {
    const semFaixa = learnerToolsFixture(['molda'])
    expect(moldaToolAccessFromTools(semFaixa)).toEqual({
      allow: moldaToolFamilyIds(['basic']),
      upcoming: [
        {
          when: 'Ainda não fazem parte da sua faixa',
          families: moldaToolFamilyIds(['intermediate', 'professional']),
        },
      ],
    })
    expect(cenariosToolAccessFromTools(semFaixa)).toEqual({
      allow: familiasDasFaixas(['basic']),
      upcoming: [
        {
          when: 'Ainda não fazem parte da sua faixa',
          families: familiasDasFaixas(['intermediate', 'professional']),
        },
      ],
    })
    // Só uma faixa à frente traz algo: o resto fica sem promessa.
    const parcial = learnerToolsFixture(['molda'], {
      band: 'explorador',
      upcoming: [{ band: 'construtor', adds: ['molda-intermediate'] }],
    })
    expect(moldaToolAccessFromTools(parcial)?.upcoming).toEqual([
      { when: 'Abrem na faixa Construtor', families: moldaToolFamilyIds(['intermediate']) },
      {
        when: 'Ainda não fazem parte da sua faixa',
        families: moldaToolFamilyIds(['professional']),
      },
    ])
  })

  test('sem o Molda básico nada é liberado, mas o que vem depois continua dito', () => {
    const faisca = learnerToolsFixture(['studio'], {
      band: 'faisca',
      upcoming: [{ band: 'explorador', adds: ['molda'] }],
    })
    const access = moldaToolAccessFromTools(faisca)
    expect(access?.allow).toEqual([])
    expect(access?.upcoming?.[0]).toEqual({
      when: 'Abrem na faixa Explorador',
      families: moldaToolFamilyIds(['basic']),
    })
  })

  test('a frase de quando abre', () => {
    expect(opensAtPhrase('construtor')).toBe('Abrem na faixa Construtor')
    expect(opensAtPhrase(null)).toBe('Ainda não fazem parte da sua faixa')
  })
})

describe('o Pinta essencial pela faixa', () => {
  test('Faísca e Explorador: a caixa essencial; Construtor em diante: todas', () => {
    expect(pintaAllowToolsFromTools(band('faisca'))).toEqual(PINTA_TOOL_PRESETS.essencialDaFaixa)
    expect(pintaAllowToolsFromTools(band('explorador'))).toEqual(
      PINTA_TOOL_PRESETS.essencialDaFaixa,
    )
    expect(pintaAllowToolsFromTools(band('construtor'))).toBeUndefined()
    expect(pintaAllowToolsFromTools(band('realizador'))).toBeUndefined()
  })

  test('o Pinta que veio da Jornada continua completo; a equipe tem todas', () => {
    expect(
      pintaAllowToolsFromTools(
        learnerToolsView({
          band: 'faisca',
          ageBand: 'faisca',
          policy: new Map(),
          retained: [],
          legacyJourney: ['pinta'],
        }),
      ),
    ).toBeUndefined()
    expect(pintaAllowToolsFromTools(staffToolsFixture())).toBeUndefined()
  })
})

describe('o catálogo da equipe só para a sessão da equipe (defesa em profundidade)', () => {
  const equipe = { role: 'admin', status: 'active' }
  test('a equipe ativa, fora do suporte, recebe o catálogo inteiro', () => {
    expect(learnerToolsForSession({ tools: staffToolsFixture() }, equipe)?.catalog).toBe('all')
  })
  test('outro papel, conta inativa ou sessão de suporte: indisponível', () => {
    for (const session of [
      { role: 'customer', status: 'active' },
      { role: 'admin', status: 'suspended' },
      { ...equipe, act: { sub: 'x' } },
      null,
    ])
      expect(learnerToolsForSession({ tools: staffToolsFixture() }, session)).toBeNull()
  })
  test('quem aprende segue igual em qualquer sessão', () => {
    const tools = learnerToolsFixture(['studio'])
    expect(learnerToolsForSession({ tools }, { role: 'customer', status: 'active' })).toEqual(tools)
  })
})
