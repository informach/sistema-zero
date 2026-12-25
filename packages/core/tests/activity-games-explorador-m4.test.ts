import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_M4_ACTIVITIES } from '../src/activity-games/catalog-explorador-m4'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { codigoPistas, semolharAzar } from '../src/activity-games/explorador/m4'
import { EXPLORADOR_BASICO_STOPS } from '../src/activity-games/explorador-basico'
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
import {
  mecanicasDaParada,
  passosDasRodadas,
  rodadaAntiga,
} from './fixtures/explorador-rodadas-antigas'

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_M4_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const stateOf = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
  extra: Partial<ActivityFaiscaGameState> = {},
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay, ...extra }
}
const check = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))

describe('catálogo do acampamento 4', () => {
  test('E13–E16, três rodadas cada, batendo com a trilha; a terceira é o cartão', () => {
    expect(EXPLORADOR_M4_ACTIVITIES.map((item) => item.number)).toEqual([13, 14, 15, 16])
    for (const activity of EXPLORADOR_M4_ACTIVITIES) {
      const stop = EXPLORADOR_BASICO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.island as number).toBe(stop?.island ?? 0)
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(mecanicasDaParada(activity.rounds, stop?.mechanic)).toBe(true)
      expect(passosDasRodadas(activity.rounds)).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
      for (const item of activity.rounds) {
        expect(item.prompt.length).toBeGreaterThan(0)
        expect([1, 2, 3]).toContain(item.hints.length)
      }
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_M4_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const state = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, state)).toEqual(state)
        expect(isFaiscaGameAnswered(config, state)).toBe(false)
      }
  })

  test('as soluções erradas são apontadas como erro editorial', () => {
    const wrong = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
      faiscaGameSolutionIssue(
        item.config,
        FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
      )
    expect(wrong(at(13, 0), { count: 5 })).not.toBeNull()
    expect(wrong(at(14, 1), { values: [3, 4, 3] })).not.toBeNull()
    expect(wrong(at(15, 1), { answer: 5 })).not.toBeNull()
    expect(wrong(at(16, 0), { answer: 0 })).not.toBeNull()
    // O cartão precisa apontar a alternativa que o brinquedo garante.
    const card = at(13, 2)
    expect(wrong(card, { card: { answer: 1, reasons: ['a', '', 'b', 'c', 'd'] } })).not.toBeNull()
    // Pistas com mais de uma solução não servem.
    expect(
      FaiscaGameConfigSchema.safeParse({
        ...at(14, 1).config,
        clues: [{ terms: [0, 1], total: 7 }],
      }).success,
    ).toBe(false)
  })

  test('cartões: a certa passa, a errada devolve o porquê e convida a testar', () => {
    for (const activity of EXPLORADOR_M4_ACTIVITIES) {
      const item = activity.rounds[2]
      const answer = item.solution.card?.answer ?? 0
      const start = createFaiscaGameState(item.config)
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: answer }),
      ).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
      const wrong = (answer + 1) % 5
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong }),
      ).toMatchObject({
        result: 'not_yet',
        feedback: `${item.solution.card?.reasons[wrong]} Quer testar no brinquedo?`,
        marks: [`opcao-${wrong}`],
      })
    }
  })
})

describe('E13 Tirar sem olhar', () => {
  test('o azar tira o pior primeiro', () => {
    const azar = (item: FaiscaCatalogRound) =>
      item.config.mechanic === 'semolhar' ? semolharAzar(item.config) : []
    expect(azar(at(13, 0))).toEqual([
      'vermelha',
      'vermelha',
      'vermelha',
      'azul',
      'azul',
      'azul',
      'azul',
    ])
    expect(azar(at(13, 1))).toEqual(['azul', 'vermelha', 'azul', 'vermelha', 'azul', 'vermelha'])
    expect(azar(at(13, 2)).slice(0, 6)).toEqual([...Array(5).fill('verde'), 'amarela'])
  })

  test('R1: quatro é certeza; três ainda não; cinco dá com menos', () => {
    const item = at(13, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, { count: 4, drawn: true })).toMatchObject({ result: 'passed' })
    expect(check(item, { count: 3, drawn: true })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com azar, ainda não veio azul. Tire mais!',
      marks: ['nao'],
    })
    expect(check(item, { count: 5, drawn: true })).toMatchObject({
      result: 'not_yet',
      feedback: 'Deu certo, mas dá com menos. Olhe quando ficou certo!',
      marks: ['demais'],
    })
    expect(check(item, { count: 4, drawn: false })).toMatchObject({ result: 'not_yet' })
    // “Tirar com azar” decide e já confere.
    const before = stateOf(item, { count: 4 })
    expect(faiscaGameDecides(item.config, before, stateOf(item, { count: 4, drawn: true }))).toBe(
      true,
    )
    expect(faiscaGameDecides(item.config, before, stateOf(item, { count: 5 }))).toBe(false)
  })

  test('R2: três meias fazem par; duas saem diferentes', () => {
    const item = at(13, 1)
    expect(check(item, { count: 3, drawn: true })).toMatchObject({ result: 'passed' })
    expect(check(item, { count: 2, drawn: true })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com azar, as duas saem diferentes! Tire mais.',
    })
    expect(check(item, { count: 1, drawn: true }).feedback).toBe('Uma meia só não faz par.')
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { count: 7 }))).toThrow()
  })

  test('R3 (brinquedo): seis com azar é certeza', () => {
    const item = at(13, 2)
    const toy = { ...item.config, card: undefined } as FaiscaCatalogRound['config']
    const solution = { ...item.solution, card: undefined } as FaiscaCatalogRound['solution']
    const state = (count: number) => stateOf({ ...item, config: toy }, { count, drawn: true })
    expect(evaluateFaiscaGame(toy, solution, state(6))).toMatchObject({ result: 'passed' })
    expect(evaluateFaiscaGame(toy, solution, state(5))).toMatchObject({
      feedback: 'Com azar, ainda não veio amarela. Tire mais!',
    })
  })
})

describe('E14 O código dos símbolos', () => {
  test('R1: a roleta troca 2, 4, 3, 1 por BOLA; depois, o código de LOBO', () => {
    const item = at(14, 0)
    expect(check(item, { valores: [1, 3, 2, 0], resposta: 1 })).toMatchObject({ result: 'passed' })
    expect(check(item, { valores: [1, 3, 0, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Olhe a roleta: a terceira letra é a do número 3.',
    })
    expect(check(item, { valores: [1, 3, 2, 0], resposta: 0 }).feedback).toContain('LOBA')
  })

  test('os cubos nos saquinhos: 7 em cada estrela e 4 na lua', () => {
    const item = rodadaAntiga('b14.1')
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(check(item, { split: [7, 7], values: [0, 4] })).toMatchObject({ result: 'passed' })
    expect(check(item, { split: [8, 6], values: [0, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ficou 8 e 6. As estrelas são iguais: o mesmo em cada saquinho.',
      marks: ['pista-0', 'saco-0', 'saco-1'],
    })
    expect(check(item, { split: [5, 5], values: [0, 0] }).feedback).toBe(
      'Ainda há cubos na mesa. A pista diz 14: use todos.',
    )
    expect(check(item, { split: [7, 7], values: [0, 11] })).toMatchObject({
      feedback: 'A estrela já tem 7! Na lua vai só o que falta para 11.',
      marks: ['pista-1', 'saco-2'],
    })
    expect(check(item, { split: [7, 7], values: [0, 2] }).feedback).toBe(
      '7 e 2 dão 9. Ainda falta para 11.',
    )
    expect(check(item, { split: [7, 7], values: [0, 0] }).feedback).toBe(
      'A lua está vazia. Ponha cubos na lua.',
    )
    // A pista acende e a rodada confere quando a lua chega a 4.
    expect(
      faiscaGameDecides(
        item.config,
        stateOf(item, { split: [7, 7], values: [0, 3] }),
        stateOf(item, { split: [7, 7], values: [0, 4] }),
      ),
    ).toBe(true)
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { split: [9, 9], values: [0, 0] })),
    ).toThrow()
  })

  test('R2: o cofre abre com 3, 4 e 2; a pista falsa fica vermelha', () => {
    const item = at(14, 1)
    expect(check(item, { values: [3, 4, 2] })).toMatchObject({ result: 'passed' })
    expect(check(item, { values: [2, 4, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Três quadrados dão 6, não 9. Cada símbolo vale o mesmo.',
      marks: ['pista-0'],
    })
    expect(check(item, { values: [3, 4, 3] })).toMatchObject({
      feedback: 'Triângulo mais bolinha dá 7, não 6. Mude um valor.',
      marks: ['pista-2'],
    })
    if (item.config.mechanic !== 'codigo') throw new Error('mecânica')
    expect(
      codigoPistas(item.config, { mechanic: 'codigo', values: [3, 1, 0], split: [0, 0] }),
    ).toEqual([true, false, false])
  })

  test('R3 (brinquedo): coração 5 e estrela 3', () => {
    const item = at(14, 2)
    const toy = { ...item.config, card: undefined } as FaiscaCatalogRound['config']
    const solution = { ...item.solution, card: undefined } as FaiscaCatalogRound['solution']
    const run = (values: number[]) =>
      evaluateFaiscaGame(toy, solution, stateOf({ ...item, config: toy }, { values }))
    expect(run([5, 3])).toMatchObject({ result: 'passed' })
    expect(run([4, 4]).feedback).toBe('Dois corações dão 8, não 10. Cada símbolo vale o mesmo.')
  })
})

describe('E15 As caixas da fábrica', () => {
  test('R1: 6 em cada bandeja e a carta 24', () => {
    const item = at(15, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(check(item, { fill: [6, 6, 6, 6], answer: 24 })).toMatchObject({ result: 'passed' })
    expect(check(item, { fill: [6, 6, 6, 6], answer: 18 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Dezoito são só 3 bandejas. Falta a última!',
      marks: ['carta-18'],
    })
    expect(check(item, { fill: [7, 5, 6, 6], answer: null })).toMatchObject({
      feedback: 'Esta bandeja tem 7. São 6 em cada.',
      marks: ['bandeja-0', 'bandeja-1'],
    })
    expect(check(item, { fill: [6, 6, 6, 2], answer: null }).feedback).toBe(
      'Ainda há 4 biscoitos na mesa.',
    )
    expect(check(item, { fill: [6, 6, 6, 6], answer: null }).feedback).toBe(
      'Escolha o número nas cartas.',
    )
    expect(
      faiscaGameDecides(
        item.config,
        stateOf(item, { fill: [6, 6, 6, 6] }),
        stateOf(item, { fill: [6, 6, 6, 6], answer: 24 }),
      ),
    ).toBe(true)
  })

  test('R2: 23 em caixas de 4 pedem 6 caixas; 5 esquece os que sobram', () => {
    const item = at(15, 1)
    const full = [4, 4, 4, 4, 4, 3]
    expect(check(item, { fill: full, answer: 6 })).toMatchObject({ result: 'passed' })
    expect(check(item, { fill: [4, 4, 4, 4, 4], answer: 5 })).toMatchObject({
      result: 'not_yet',
      feedback: 'E os 3 que sobraram? Eles também precisam de caixa.',
      marks: ['pilha', 'carta-5'],
    })
    expect(check(item, { fill: [4, 4, 4, 4, 4], answer: null })).toMatchObject({
      feedback: 'As caixas estão cheias e ainda sobram 3. Pegue mais uma caixa.',
      marks: ['mais'],
    })
    expect(check(item, { fill: [4, 4, 0, 0, 0], answer: null }).feedback).toBe(
      'Ainda sobram 15 biscoitos. Guarde todos.',
    )
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { fill: [5, 0, 0, 0, 0] })),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { fill: [4, 4, 4, 4, 4, 3, 0] })),
    ).toThrow()
  })
})

describe('E16 A unidade importa', () => {
  test('R1: a jarra baixa guarda mais; a alta engana', () => {
    const item = at(16, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, { cups: [5, 7], jar: 1 })).toMatchObject({ result: 'passed' })
    expect(check(item, { cups: [5, 7], jar: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'A alta parece maior, mas conte os copos: 5 contra 7.',
      marks: ['jarra-0'],
    })
    expect(check(item, { cups: [0, 0], jar: 0 }).feedback).toBe(
      'A alta parece maior, mas conte os copos. Encha as duas.',
    )
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { cups: [6, 0] }))).toThrow()
    expect(
      faiscaGameDecides(item.config, stateOf(item, { cups: [5, 7] }), stateOf(item, { jar: 1 })),
    ).toBe(true)
  })

  test('R2: 12 borrachas; 3 repartiu', () => {
    const item = at(16, 1)
    expect(check(item, { placed: 12, answer: 12 })).toMatchObject({ result: 'passed' })
    expect(check(item, { placed: 12, answer: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Borracha é menor: precisa de MAIS borrachas.',
      marks: ['carta-3'],
    })
    expect(check(item, { placed: 12, answer: 6 }).feedback).toBe(
      'Seis são os palitos. A borracha é metade do palito: precisa de mais.',
    )
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { placed: 13 }))).toThrow()
  })

  test('R3 (brinquedo): trocar os 4 palitos', () => {
    const item = at(16, 2)
    expect(
      parseFaiscaGameState(item.config, stateOf(item, { swapped: [0, 1, 2, 3] })).play,
    ).toMatchObject({ swapped: [0, 1, 2, 3] })
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { swapped: [4] }))).toThrow()
  })
})
