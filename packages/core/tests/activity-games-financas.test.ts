import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { deriveCompletionPolicy } from '../src/activity-attempts'
import { FAISCA_GAME_MECHANIC_GUIDE } from '../src/activity-games/basico'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { FAISCA_FINANCAS_BASICO_ACTIVITIES } from '../src/activity-games/catalog-financas'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { FAISCA_FINANCAS_BASICO_STOPS } from '../src/activity-games/financas'
import {
  faiscaFinBestCost,
  faiscaFinCofrinhoRun,
  faiscaFinDaysToSave,
  faiscaFinFittingPicks,
} from '../src/activity-games/financas-schemas'
import { createFaiscaFinancasBasicoManifest } from '../src/activity-games/manifests-financas'
import { faiscaPagina } from '../src/activity-games/paginas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import { FAISCA_TRAILS } from '../src/activity-games/trilhas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import { diagnoseActivityDraft } from '../src/activity-library'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { parseActivityManifestJson } from '../src/activity-manifests/schemas'
import { rodadaAntigaDaFaisca } from './fixtures/faisca-rodadas-antigas'

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = FAISCA_FINANCAS_BASICO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[
    index
  ]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const stateOf = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  ({
    ...createFaiscaGameState(item.config),
    play: { ...createFaiscaGameState(item.config).play, ...patch } as FaiscaGamePlay,
  }) as ActivityFaiscaGameState
const check = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const passes = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  expect(check(item, patch)?.result).toBe('passed')
const notYet = (item: FaiscaCatalogRound, patch: Record<string, unknown>) => {
  const result = check(item, patch)
  expect(result?.result).toBe('not_yet')
  return result?.feedback ?? ''
}

describe('trilha e catálogo da Educação financeira', () => {
  test('nove paradas em quatro ilhas e o baú, com página e jogo de três rodadas', () => {
    const trail = FAISCA_TRAILS.find((item) => item.level === 'financas-basico')
    expect(trail?.stops).toBe(FAISCA_FINANCAS_BASICO_STOPS)
    expect(trail?.islands.map((item) => item.number)).toEqual([1, 2, 3, 4, 5])
    expect(FAISCA_FINANCAS_BASICO_STOPS.map((item) => item.island)).toEqual([
      1, 1, 2, 2, 3, 3, 4, 4, 5,
    ])
    expect(
      FAISCA_FINANCAS_BASICO_STOPS.filter((item) => item.desafio).map((i) => i.number),
    ).toEqual([9])
    expect(FAISCA_FINANCAS_BASICO_ACTIVITIES.map((item) => item.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ])
    expect(new Set(FAISCA_FINANCAS_BASICO_ACTIVITIES.map((item) => item.slug)).size).toBe(9)
    for (const activity of FAISCA_FINANCAS_BASICO_ACTIVITIES) {
      const stop = FAISCA_FINANCAS_BASICO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      // O Kids reconhece o jogo pelo título e pela mecânica da primeira rodada.
      expect(activity.rounds[0].config.mechanic).toBe(stop?.mechanic ?? 'ninhos')
      expect(faiscaPagina('financas-basico', activity.number)?.rodadas).toHaveLength(3)
      for (const item of activity.rounds) expect(item.config.card).toBeUndefined()
    }
    for (const mechanic of ['mercado', 'mochila', 'cofrinho', 'potes'] as const)
      expect(FAISCA_GAME_MECHANIC_GUIDE[mechanic].skill.length).toBeGreaterThan(0)
  })

  test('cada rodada é válida, sem erro editorial, sem a solução na tela da criança', () => {
    for (const activity of FAISCA_FINANCAS_BASICO_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(check(item, {})?.result).not.toBe('passed')
        const definition = ActivityInteractionDefinitionSchema.parse({
          version: ACTIVITY_INTERACTION_VERSION,
          kind: 'faisca_game',
          prompt: item.prompt,
          hints: item.hints,
          config: item.config,
          solution: item.solution,
        })
        const learner = JSON.stringify(toLearnerActivityInteraction(definition))
        expect(learner).not.toContain('"solution"')
        expect(learner).not.toContain('explanation')
        // Sem travessão e sem "errado" para a criança.
        for (const text of [item.prompt, ...item.hints, JSON.stringify(item.solution)]) {
          expect(text).not.toContain('—')
          expect(text.toLowerCase()).not.toContain('errad')
        }
      }
  })

  test('as contas públicas batem com o catálogo', () => {
    const barracas = at(4, 2).config
    if (barracas.mechanic !== 'mercado') throw new Error('mercado')
    expect(faiscaFinBestCost(barracas)).toBe(4)
    const piquenique = at(2, 2).config
    if (piquenique.mechanic !== 'mercado') throw new Error('mercado')
    expect(faiscaFinFittingPicks(piquenique)).toEqual([['bolo', 'pirulito']])
    const cofrinho = at(5, 0).config
    if (cofrinho.mechanic !== 'cofrinho') throw new Error('cofrinho')
    expect(faiscaFinDaysToSave(cofrinho)).toBe(3)
    expect(faiscaFinCofrinhoRun(cofrinho, [null, null, 'bola']).bought).toBe(2)
    expect(faiscaFinCofrinhoRun(cofrinho, ['pirulito', null, 'bola']).short).toBe(2)
  })
})

describe('mercado', () => {
  test('troca-troca: troca todas as moedinhas e conta', () => {
    const item = at(1, 0)
    passes(item, { cart: ['maca', 'banana', 'maca', 'banana'], answer: 4 })
    notYet(item, { cart: ['maca', 'banana', 'maca'], answer: 3 })
    notYet(item, { cart: ['maca', 'banana', 'maca', 'banana'], answer: 5 })
    notYet(item, { cart: ['maca', 'maca', 'maca', 'maca', 'maca'], answer: null })
  })

  test('o pedido da vovó e a sobra', () => {
    const item = rodadaAntigaDaFaisca('f1.2')
    passes(item, { cart: ['maca', 'maca', 'banana'], answer: 2 })
    expect(notYet(item, { cart: ['maca', 'banana'], answer: null })).toContain('Falta')
    notYet(item, { cart: ['maca', 'maca', 'banana', 'banana'], answer: null })
    notYet(item, { cart: ['maca', 'maca', 'banana'], answer: 3 })
  })

  test('caber: duas coisas diferentes nas moedinhas', () => {
    const item = at(2, 2)
    passes(item, { cart: ['bolo', 'pirulito'] })
    expect(notYet(item, { cart: ['bola', 'pirulito'] })).toContain('Faltou moedinha')
    notYet(item, { cart: ['pirulito'] })
    notYet(item, { cart: ['pirulito', 'pirulito'] })
  })

  test('lista: o que não está nela não passa', () => {
    const item = at(8, 1)
    passes(item, { cart: ['pao', 'suco', 'maca'], answer: 1 })
    expect(notYet(item, { cart: ['pao', 'sorvete', 'maca'], answer: null }).length).toBeGreaterThan(
      0,
    )
    notYet(item, { cart: ['pao', 'suco', 'maca'], answer: 0 })
    passes(at(8, 0), { cart: ['banana', 'suco'] })
    notYet(at(8, 0), { cart: ['banana', 'pirulito'] })
  })

  test('troca-troca: a terceira rodada tem lista maior e pirulito de fora', () => {
    const item = at(1, 2)
    passes(item, { cart: ['pao', 'suco', 'maca', 'maca'], answer: 2 })
    notYet(item, { cart: ['pao', 'suco', 'maca', 'pirulito'], answer: null })
    notYet(item, { cart: ['pao', 'suco', 'maca', 'maca'], answer: 3 })
  })

  test('duas barracas: só a mais barata deixa sobrar mais', () => {
    passes(at(4, 0), { cart: ['suco-lua'] })
    expect(notYet(at(4, 0), { cart: ['suco-sol'] })).toContain('sobrar')
    const cadaUma = rodadaAntigaDaFaisca('f4.2')
    passes(cadaUma, { cart: ['suco-lua', 'pao-sol'] })
    notYet(cadaUma, { cart: ['suco-lua', 'pao-lua'] })
    passes(at(4, 2), { cart: ['maca-lua', 'suco-sol', 'pao-sol'], answer: 1 })
    notYet(at(4, 2), { cart: ['maca-lua', 'suco-sol', 'pao-sol'], answer: 0 })
    passes(at(9, 1), { cart: ['banana-lua', 'banana-lua'], answer: 2 })
    notYet(at(9, 1), { cart: ['banana-lua', 'banana-sol'], answer: null })
  })
})

describe('mochila', () => {
  test('na chuva, só o que precisa', () => {
    const item = at(3, 0)
    passes(item, { bag: ['capa', 'guardachuva', 'bota'] })
    expect(notYet(item, { bag: ['capa', 'sorvete', 'bota'] })).toContain('Sorvete')
    notYet(item, { bag: ['capa', 'bota'] })
  })

  test('lanche com moedinhas', () => {
    const item = at(3, 2)
    passes(item, { bag: ['pao', 'maca'] })
    notYet(item, { bag: ['pao', 'pirulito'] })
  })
})

describe('cofrinho', () => {
  test('guardar até comprar', () => {
    const item = at(5, 0)
    passes(item, { days: [null, null, 'bola'] })
    notYet(item, { days: ['pirulito', null, null] })
    notYet(item, { days: [null] })
    passes(at(6, 1), { days: [null, 'guardachuva'] })
    notYet(at(6, 1), { days: ['sorvete', null] })
  })

  test('prever os dias com as cartas', () => {
    passes(at(5, 2), { answer: 4 })
    notYet(at(5, 2), { answer: 3 })
    passes(at(9, 2), { answer: 3 })
    notYet(at(9, 2), { answer: 2 })
  })

  test('três dias até a festa: qualquer gasto no caminho atrapalha', () => {
    const item = at(6, 2)
    passes(item, { days: [null, null, 'bolo'] })
    notYet(item, { days: ['pirulito', null, null] })
    notYet(item, { days: [null, 'sorvete', null] })
  })
})

describe('potes', () => {
  test('cada moedinha num lugar', () => {
    passes(at(7, 0), { jars: [2, 2, 1] })
    notYet(at(7, 0), { jars: [1, 2, 2] })
    notYet(at(7, 0), { jars: [2, 2, 0] })
    for (const jars of [
      [2, 0, 2],
      [2, 1, 1],
      [2, 2, 0],
    ])
      passes(at(7, 2), { jars })
    notYet(at(7, 2), { jars: [1, 3, 0] })
  })
})

describe('quando confere', () => {
  test('os potes têm botão; mercado decide na carta; mochila ao encher', () => {
    expect(faiscaGameHasCheckButton(at(7, 0).config)).toBe(true)
    expect(faiscaGameHasCheckButton(at(1, 0).config)).toBe(false)
    const mercado = rodadaAntigaDaFaisca('f1.2')
    expect(
      faiscaGameDecides(
        mercado.config,
        stateOf(mercado, { cart: ['maca'] }),
        stateOf(mercado, { cart: ['maca'], answer: 2 }),
      ),
    ).toBe(true)
    const mochila = at(3, 1)
    expect(
      faiscaGameDecides(
        mochila.config,
        stateOf(mochila, { bag: ['suco'] }),
        stateOf(mochila, { bag: ['suco', 'maca'] }),
      ),
    ).toBe(true)
    const cofrinho = at(5, 0)
    expect(
      faiscaGameDecides(
        cofrinho.config,
        stateOf(cofrinho, { days: [null, null] }),
        stateOf(cofrinho, { days: [null, null, 'bola'] }),
      ),
    ).toBe(true)
    expect(
      faiscaGameDecides(
        cofrinho.config,
        stateOf(cofrinho, { days: [] }),
        stateOf(cofrinho, { days: [null] }),
      ),
    ).toBe(false)
  })

  test('o avaliador do servidor confere a rodada pela definição', () => {
    const item = at(1, 0)
    const definition = ActivityInteractionDefinitionSchema.parse({
      version: ACTIVITY_INTERACTION_VERSION,
      kind: 'faisca_game',
      prompt: item.prompt,
      hints: item.hints,
      config: item.config,
      solution: item.solution,
    })
    const result = evaluateActivityInteraction(
      definition,
      stateOf(item, { cart: ['maca', 'maca', 'maca', 'maca'], answer: 4 }),
    )
    expect(result.result).toBe('passed')
  })
})

describe('manifesto da biblioteca', () => {
  test('a versão 3 está em dia e cada jogo vira um rascunho publicável', async () => {
    const file = resolve(
      import.meta.dirname,
      '../../../docs/aulas-interativas/faisca/bibliotecas/educacao-financeira/importacao/educacao-financeira-faisca-basico-jogos-03.biblioteca.json',
    )
    const stored = parseActivityManifestJson(await readFile(file, 'utf8'))
    expect(stored).toEqual(createFaiscaFinancasBasicoManifest())
    if (stored.kind !== 'library') throw new Error('Esperava uma biblioteca.')
    expect(stored.key).toBe('educacao-financeira-faisca-basico')
    expect(stored.contentVersion).toBe(3)
    expect(stored.activities).toHaveLength(9)
    let next = 0
    for (const entry of stored.activities) {
      expect(entry.key).toMatch(/^ef\.faisca\.jogo\.basic\.\d{2}$/)
      const draft = materializeActivityManifestContent(
        entry.content,
        () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
      )
      const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
      expect(diagnosis.issues).toEqual([])
      if (!diagnosis.content) throw new Error('Sem conteúdo publicável.')
      expect(diagnosis.content.record?.ageBand).toBe('faisca')
      const variant = diagnosis.content.variants[0]
      if (!variant) throw new Error('Sem variante.')
      expect(variant.steps).toHaveLength(3)
      expect(JSON.stringify(deriveCompletionPolicy(diagnosis.content, variant.id))).toContain(
        '"acceptance":"correct"',
      )
    }
  })
})
