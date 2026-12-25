import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_M5_ACTIVITIES } from '../src/activity-games/catalog-explorador-m5'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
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
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import {
  mecanicasDaParada,
  passosDasRodadas,
  rodadaAntiga,
} from './fixtures/explorador-rodadas-antigas'

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_M5_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
const check = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
  extra: Partial<ActivityFaiscaGameState> = {},
) => evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch, extra))

describe('catálogo do Explorador, acampamento 5', () => {
  test('E17 e E18, três rodadas, com a parada da trilha e o cartão na terceira', () => {
    expect(EXPLORADOR_M5_ACTIVITIES.map((item) => item.number)).toEqual([17, 18])
    for (const activity of EXPLORADOR_M5_ACTIVITIES) {
      const stop = EXPLORADOR_BASICO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.island).toBe(5)
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(mecanicasDaParada(activity.rounds, stop?.mechanic)).toBe(true)
      expect(passosDasRodadas(activity.rounds)).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
      for (const item of activity.rounds) expect([1, 2, 3]).toContain(item.hints.length)
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_M5_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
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
        expect(learner).not.toContain('whys')
        expect(learner).not.toContain('"answer"')
      }
  })

  test('erros editoriais: a resposta que não bate e a configuração trocada', () => {
    const r1 = rodadaAntiga('b17.1')
    if (r1.solution.mechanic !== 'calendario') throw new Error('calendario')
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(r1.config),
        FaiscaGameSolutionSchema.parse({ ...r1.solution, answer: 8, whys: undefined }),
      ),
    ).toBe('A resposta não bate com o calendário.')
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...r1.config, clock: { hour: 9, minute: 30, max: 90 } }),
    ).toThrow('Use o calendário ou o relógio')
    const r3 = at(18, 2)
    if (r3.solution.mechanic !== 'algarismos') throw new Error('algarismos')
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(r3.config),
        FaiscaGameSolutionSchema.parse({
          ...r3.solution,
          answer: 70,
          whys: undefined,
          card: { ...r3.solution.card, answer: 0 },
        }),
      ),
    ).not.toBeNull()
    // A alternativa certa do cartão é a que o brinquedo garante.
    const r17 = at(17, 2)
    if (r17.solution.mechanic !== 'calendario' || !r17.solution.card) throw new Error('cartao')
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(r17.config),
        FaiscaGameSolutionSchema.parse({
          ...r17.solution,
          card: { ...r17.solution.card, answer: 0 },
        }),
      ),
    ).toBe('A alternativa certa do cartão não corresponde ao brinquedo.')
  })
})

describe('E17 Semanas e relógios', () => {
  test('R1: a fita de anteontem a depois de amanhã; depois, os 7 dias até a festa', () => {
    const item = at(17, 0)
    const valores = [2, 4, 0, 3, 1]
    expect(check(item, { valores, resposta: 0 })).toMatchObject({ result: 'passed' })
    expect(check(item, { valores: [3, 4, 0, 2, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ontem foi terça. Que dia vem logo depois da terça?',
    })
    expect(check(item, { valores, resposta: 1 }).feedback).toContain('o dia de hoje')
  })

  test('o sapo pula do 3 ao 10; a carta 7 decide e passa', () => {
    const item = rodadaAntiga('b17.1')
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    const before = stateOf(item, { day: 10 })
    const after = stateOf(item, { day: 10, pick: 7 })
    expect(faiscaGameDecides(item.config, before, after)).toBe(true)
    expect(check(item, { day: 10, pick: 7 })).toMatchObject({
      result: 'passed',
      feedback: 'Sete pulos: caiu na terça de novo!',
    })
  })

  test('8 contou a casa de partida (acende o dia 3); 10 é o dia da festa', () => {
    const item = rodadaAntiga('b17.1')
    const eight = check(item, { day: 10, pick: 8 })
    expect(eight).toMatchObject({
      result: 'not_yet',
      feedback: 'Contou a casa de partida. Conte só os pulos.',
    })
    expect(eight.marks).toEqual(['carta-8', 'dia-3'])
    const ten = check(item, { day: 4, pick: 10 })
    expect(ten.feedback).toBe('Dez é o dia da festa. Conte os pulos do 3 até o 10.')
    expect(ten.marks).toEqual(['carta-10', 'dia-10'])
  })

  test('o sapo não sai do mês nem volta antes de hoje', () => {
    const item = rodadaAntiga('b17.1')
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { day: 2 }))).toThrow()
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { day: 31 }))).toThrow()
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { pick: 9 }))).toThrow()
  })

  test('R2: o ponteiro anda 30 minutos (10h) e o Conferir passa', () => {
    const item = at(17, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(isFaiscaGameAnswered(item.config, stateOf(item, { minutes: 5 }))).toBe(true)
    expect(check(item, { minutes: 30 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Meia hora depois das 9h30 são 10h.',
    })
  })

  test('R2: 10h30 é uma hora inteira; outro tempo diz quantos minutos passaram', () => {
    const item = at(17, 1)
    expect(check(item, { minutes: 60 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso é uma hora inteira. Meia hora é metade da volta.',
      marks: ['arco'],
    })
    expect(check(item, { minutes: 20 }).feedback).toBe(
      'Passaram 20 minutos. Meia hora são 30 minutos: metade da volta.',
    )
    expect(check(item, { minutes: 0 }).feedback).toBe(
      'Toque em mais 5 minutos para girar o ponteiro grande.',
    )
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { minutes: 7 }))).toThrow()
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { minutes: 95 }))).toThrow()
  })

  test('R3: o cartão (sexta) passa; quinta devolve o porquê', () => {
    const item = at(17, 2)
    const start = createFaiscaGameState(item.config)
    expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: 1 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Sete dias voltam à quarta, mais dois: sexta-feira.',
    })
    expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Contou o dia de hoje como pulo. Quer testar no brinquedo?',
      marks: ['opcao-0'],
    })
    // O brinquedo do cartão: o sapo dá 9 pulos (do dia 4 ao 13) e a carta é um dia da semana.
    expect(
      parseFaiscaGameState(item.config, stateOf(item, { day: 13, pick: 5 })).play,
    ).toMatchObject({ day: 13, pick: 5 })
    const play = stateOf(item, { day: 13, pick: 6 })
    const { card: _card, ...semCartao } = item.config as Extract<
      typeof item.config,
      { mechanic: 'calendario' }
    >
    expect(
      evaluateFaiscaGame({ ...semCartao, stage: 'desenho' }, item.solution, play),
    ).toMatchObject({ result: 'not_yet', feedback: 'Olhe em que coluna o sapo parou.' })
  })
})

describe('E18 O maior número possível', () => {
  // As cartas na bandeja: R1 [3, 8, 5], R2 [0, 6, 2], R3 [4, 0, 7]; `places` = [dezena, unidade].
  test('R1: 8 na dezena e 5 na unidade formam 85', () => {
    const item = at(18, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(isFaiscaGameAnswered(item.config, stateOf(item, { places: [1, null] }))).toBe(false)
    expect(check(item, { places: [1, 2] })).toMatchObject({
      result: 'passed',
      feedback: 'Oitenta e cinco é o maior: nenhum número passa dele.',
    })
  })

  test('R1: 58 pede a maior carta nas dezenas; 83 pede a maior que sobrou', () => {
    const item = at(18, 0)
    expect(check(item, { places: [2, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Você formou 58. Dá para ser maior? Ponha a maior carta nas dezenas.',
      marks: ['casa-0'],
    })
    expect(check(item, { places: [1, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Você formou 83. Quase! Nas unidades, ponha a maior que sobrou.',
      marks: ['casa-1'],
    })
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { places: [1, 1] }))).toThrow()
  })

  test('R2: 20 passa; 02 é zero na frente; 26 dá para ser menor', () => {
    const item = at(18, 1)
    expect(check(item, { places: [2, 0] })).toMatchObject({
      result: 'passed',
      feedback: 'Vinte! O zero fica nas unidades.',
    })
    expect(check(item, { places: [0, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Zero na frente não faz número de dois algarismos.',
      marks: ['casa-0'],
    })
    expect(check(item, { places: [2, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Você formou 26. Dá para ser menor: ponha o zero nas unidades.',
      marks: ['casa-1'],
    })
    expect(check(item, { places: [1, 0] }).feedback).toBe(
      'Você formou 60. Dá para ser menor: nas dezenas, a menor carta que não é zero.',
    )
  })

  test('R3: o cartão (74) passa; 70 devolve o porquê; no brinquedo, 70 explica o 4', () => {
    const item = at(18, 2)
    const start = createFaiscaGameState(item.config)
    expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: 2 })).toMatchObject({
      result: 'passed',
    })
    expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse tem três algarismos. Quer testar no brinquedo?',
    })
    const { card: _card, ...semCartao } = item.config as Extract<
      typeof item.config,
      { mechanic: 'algarismos' }
    >
    const solo = { ...semCartao, stage: 'desenho' as const }
    const { card: _solution, ...semResposta } = item.solution as Extract<
      typeof item.solution,
      { mechanic: 'algarismos' }
    >
    expect(evaluateFaiscaGame(solo, semResposta, stateOf(item, { places: [2, 1] }))).toMatchObject({
      result: 'not_yet',
      feedback: 'Sobrou o 4, que é maior que o 0.',
      marks: ['casa-1'],
    })
    expect(evaluateFaiscaGame(solo, semResposta, stateOf(item, { places: [2, 0] }))).toMatchObject({
      result: 'passed',
    })
  })
})
