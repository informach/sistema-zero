import { describe, expect, test } from 'bun:test'
import { carregarEdicao } from '@sistemazero/core/activity-games/edicoes-financas'
import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
} from '@sistemazero/core/activity-games/vila'
import type { FinanceEdition } from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'
import { adultoDaVila } from '../../src/components/kids/bibliotecas/adulto-da-vila'
import {
  adultoDasFinancas,
  paraQueServe,
} from '../../src/components/kids/bibliotecas/adulto-das-financas'
import {
  ferramentasDoMapa,
  mesmaMissao,
  progressoDasEstrelas,
} from '../../src/components/kids/bibliotecas/financas-do-mapa'
import { MAPAS } from '../../src/components/kids/bibliotecas/mapas'
import {
  financeEdition,
  financeNumber,
  financeSize,
} from '../../src/components/kids/construtor/financeira-progress'

const EDICOES = [
  'basico',
  'intermediario',
  'avancado',
  'inventor',
  'inventor-intermediario',
  'inventor-avancado',
  'arquiteto',
  'arquiteto-intermediario',
  'arquiteto-avancado',
  'visionario',
  'visionario-intermediario',
  'visionario-avancado',
  'realizador',
  'realizador-intermediario',
  'realizador-avancado',
] as const satisfies readonly FinanceEdition[]

describe('o desenho de Educação financeira', () => {
  test('tem um lugar para cada jogo do catálogo, em dez lugares com nome', async () => {
    for (const tier of EDICOES) {
      const { faixa, nivel } = financeEdition(tier)
      const { lugares } = (await MAPAS[faixa].financas()).default[nivel]
      const nomes = new Set(lugares.map((l) => l.nome))
      expect({ tier, jogos: lugares.flatMap((l) => l.paradas).length, nomes: nomes.size }).toEqual({
        tier,
        jogos: financeSize(tier),
        nomes: 10,
      })
    }
  })

  test('tem as 44 missões de cada Vila', async () => {
    const { default: mapas } = await MAPAS.explorador.financas()
    for (const [nivel, missoes] of [
      ['basico', VILA_MISSOES],
      ['intermediario', VILA_INTERMEDIARIO],
      ['avancado', VILA_AVANCADO],
    ] as const) {
      const jogos = mapas[nivel].lugares.flatMap((l) => l.paradas.map((p) => p.jogo))
      expect(jogos.sort((a, b) => a - b)).toEqual(missoes.map((m) => m.id))
    }
  })
})

describe('as estrelas', () => {
  const missao = (title: string) => ({ activityId: 'a', title })
  test('só valem na edição delas', async () => {
    const basico = 'Compras no mercado · Finanças do Realizador · Básico'
    const [titulo] = (await carregarEdicao('realizador')).map((j) => j.title)
    const [outro] = (await carregarEdicao('realizador-intermediario')).map((j) => j.title)
    const daqui = `${titulo} · Finanças do Realizador · Básico`
    const deLa = `${outro} · Finanças do Realizador · Intermediário`
    expect(financeNumber(daqui)).toBe(1)
    expect(financeNumber(deLa)).toBe(1)
    expect(mesmaMissao({ activityTitle: daqui }, missao(daqui))).toBe(true)
    expect(mesmaMissao({ activityTitle: deLa }, missao(daqui))).toBe(false)
    expect(mesmaMissao({ activityTitle: basico }, missao(daqui))).toBe(false)
  })

  test('chegam às janelas dos jogos sem inventar a que não veio', () => {
    const progresso = progressoDasEstrelas({
      ultimo: 2,
      jogos: [
        { nome: 'A', estrelas: 3 },
        { nome: 'B', estrelas: 1, rodada: 2 },
        { nome: 'C', estrelas: null },
      ],
    })
    expect(Object.keys(progresso.done)).toEqual(['1-0', '1-1', '1-2', '2-0'])
    expect(progresso.rounds).toEqual({ 2: 1 })
    expect(progresso.draft).toEqual({ '2-1': {} })
    expect(progresso.last).toBe(2)
  })
})

test('cada edição tem no mapa as ferramentas dela', () => {
  const resumo = Object.fromEntries(
    EDICOES.map((tier) => {
      const { caderno, registro, extras } = ferramentasDoMapa(tier)
      return [tier, [caderno?.nome ?? registro ?? null, ...extras.map((e) => e.nome)]]
    }),
  )
  expect(resumo).toEqual({
    basico: [null],
    intermediario: ['Caderno'],
    avancado: ['Caderno'],
    inventor: ['Diário'],
    'inventor-intermediario': ['Diário'],
    'inventor-avancado': ['Diário'],
    arquiteto: ['Diário'],
    'arquiteto-intermediario': ['Diário'],
    'arquiteto-avancado': ['Diário'],
    visionario: ['Diário', 'Meu projeto'],
    'visionario-intermediario': ['Diário', 'Meu projeto'],
    'visionario-avancado': ['Diário', 'Revisão', 'Meu projeto'],
    realizador: ['notesR', 'Por objetivo', 'Revisão', 'Meu projeto'],
    'realizador-intermediario': ['notesVI', 'Por objetivo', 'Revisão', 'Meu projeto'],
    'realizador-avancado': ['notesVI', 'Por objetivo', 'Revisão', 'Meu projeto'],
  })
})

describe('"Para o adulto"', () => {
  const lerVila = () =>
    Promise.all((['basico', 'intermediario', 'avancado'] as const).map(adultoDaVila))
  const abrirTextos = async () =>
    Promise.all(
      EDICOES.filter((t) => !t.startsWith('realizador')).map(async (tier) => {
        const { faixa } = financeEdition(tier)
        const jogos = await carregarEdicao(tier)
        return adultoDasFinancas(faixa, jogos)
      }),
    )
  test('diz o que cada parada treina e a conversa, sem travessão nem "pais"', async () => {
    const [daVila, doResto] = await Promise.all([lerVila(), abrirTextos()])
    for (const texto of [...daVila, ...doResto]) {
      expect(texto.paradas.every((p) => p.nome && p.treina)).toBe(true)
      const tudo = JSON.stringify(texto)
      expect(tudo).not.toMatch(/—|undefined|\bpais\b/)
    }
    expect(
      doResto.every((t) => t.paradas.every((p) => p.emCasa?.startsWith('Para conversar:'))),
    ).toBe(true)
  })
  test('e o assunto perde o verbo do plano de ensino', () => {
    expect(paraQueServe('Distinguir funções e condições: conta, Pix e cartão.')).toBe(
      'Conta, Pix e cartão.',
    )
  })
})
