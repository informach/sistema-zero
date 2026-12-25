import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_I5_ACTIVITIES } from '../src/activity-games/catalog-explorador-i5'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { EXPLORADOR_INTERMEDIARIO_STOPS } from '../src/activity-games/explorador-intermediario'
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

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_I5_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
const decides = (
  item: FaiscaCatalogRound,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
/** O cartão: a letra certa passa; a errada devolve o porquê (e convida a testar). */
const card = (item: FaiscaCatalogRound, choice: number) =>
  evaluateFaiscaGame(item.config, item.solution, { ...createFaiscaGameState(item.config), choice })

describe('catálogo do Explorador Intermediário, acampamento 5', () => {
  test('I17 e I18, três rodadas, com a parada da trilha e o cartão na terceira', () => {
    expect(EXPLORADOR_I5_ACTIVITIES.map((item) => item.number)).toEqual([17, 18])
    for (const activity of EXPLORADOR_I5_ACTIVITIES) {
      const stop = EXPLORADOR_INTERMEDIARIO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.island).toBe(5)
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.rounds.map((item) => item.config.mechanic)).toEqual(
        Array(3).fill(stop?.mechanic),
      )
      expect(
        activity.rounds.map((item) => ('stage' in item.config ? item.config.stage : '')),
      ).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
      for (const item of activity.rounds) expect([1, 2, 3]).toContain(item.hints.length)
    }
  })

  test('cada rodada é válida, sem erro editorial, sem a resposta na tela e o começo não conta', () => {
    for (const activity of EXPLORADOR_I5_ACTIVITIES)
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
        expect(learner).not.toContain('"answer"')
        expect(learner).not.toContain('"date"')
        expect(learner).not.toContain('"explanation"')
      }
  })

  test('erros editoriais: a resposta que não bate e a configuração trocada', () => {
    const r1 = at(17, 0)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(r1.config),
        FaiscaGameSolutionSchema.parse({ ...r1.solution, date: { sheet: 1, day: 5 } }),
      ),
    ).toBe('O dia da resposta não bate com o calendário.')
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...r1.config, clock: { hour: 9, minute: 45, max: 180 } }),
    ).toThrow('Use o calendário ou o relógio')
    const r17 = at(17, 2)
    if (r17.solution.mechanic !== 'virada' || !r17.solution.card) throw new Error('cartao')
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(r17.config),
        FaiscaGameSolutionSchema.parse({
          ...r17.solution,
          card: { ...r17.solution.card, answer: 2 },
        }),
      ),
    ).toBe('A alternativa certa do cartão não corresponde ao brinquedo.')
    const r18 = at(18, 0)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(r18.config),
        FaiscaGameSolutionSchema.parse({ ...r18.solution, answer: 853 }),
      ),
    ).toBe('A resposta não bate com as cartas.')
    expect(() => FaiscaGameConfigSchema.parse({ ...r18.config, cards: [3, 5, 7] })).toThrow(
      'Precisa de uma carta par',
    )
  })
})

describe('I17 Virar o mês, passar da hora', () => {
  test('R1: 4 pulos até 30 de abril e 6 em maio; responder no 6 de maio decide e passa', () => {
    const item = at(17, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    const pick = { sheet: 1, day: 6 }
    expect(decides(item, { jumps: 10 }, { jumps: 10, pick })).toBe(true)
    expect(decides(item, { jumps: 10, pick }, { jumps: 10, pick })).toBe(false)
    expect(check(item, { jumps: 10, pick })).toMatchObject({
      result: 'passed',
      feedback: 'Quatro pulos até o 30 de abril, mais seis em maio: dia 6!',
    })
  })

  test('R1: os porquês do protótipo (abril, o dia de hoje, um a mais, faltam, passou)', () => {
    const item = at(17, 0)
    const abril = check(item, { jumps: 4, pick: { sheet: 0, day: 30 } })
    expect(abril).toMatchObject({
      result: 'not_yet',
      feedback: 'Abril tem 30 dias: a viagem cai em maio.',
    })
    expect(abril.marks).toEqual(['mes', 'dia-0-30'])
    expect(check(item, { jumps: 9, pick: { sheet: 1, day: 5 } })).toMatchObject({
      result: 'not_yet',
      feedback: 'Contou o dia de hoje como pulo.',
      marks: ['pulos', 'dia-1-5'],
    })
    expect(check(item, { jumps: 11, pick: { sheet: 1, day: 7 } })).toMatchObject({
      feedback: 'Pulou um a mais.',
    })
    expect(check(item, { jumps: 7, pick: { sheet: 1, day: 3 } })).toMatchObject({
      feedback: 'Ainda faltam pulos: a viagem é daqui a 10 dias.',
    })
    expect(check(item, { jumps: 14, pick: { sheet: 1, day: 10 } })).toMatchObject({
      feedback: 'Passou: são só 10 pulos.',
    })
  })

  test('R1: jogadas impossíveis são recusadas', () => {
    const item = at(17, 0)
    const config = FaiscaGameConfigSchema.parse(item.config)
    expect(() => parseFaiscaGameState(config, stateOf(item, { jumps: 40 }))).toThrow()
    expect(() =>
      parseFaiscaGameState(config, stateOf(item, { pick: { sheet: 0, day: 31 } })),
    ).toThrow()
  })

  test('R2: 85 minutos (11h10) passa; antes e depois dizem quanto falta ou passou', () => {
    const item = at(17, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(check(item, { minutes: 85 })).toMatchObject({
      result: 'passed',
      feedback: 'Quinze minutos até as 10h, mais setenta: 11h10.',
      summary: '85 minutos: 11h10.',
    })
    expect(check(item, { minutes: 60 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passaram só 60 minutos. Faltam 25.',
      marks: ['arco'],
    })
    expect(check(item, { minutes: 90 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou: já são 90 minutos.',
    })
  })

  test('R3: o cartão (95) e os porquês das erradas', () => {
    const item = at(17, 2)
    expect(card(item, 1)).toMatchObject({ result: 'passed' })
    expect(card(item, 0)).toMatchObject({
      result: 'not_yet',
      feedback:
        'Fez conta de número comum. Uma hora tem 60 minutos, não 100! Quer testar no brinquedo?',
    })
    expect(card(item, 2).feedback).toStartWith('Das 8h35 às 9h são 25 minutos, não 15.')
    expect(card(item, 4).feedback).toStartWith('Olhou só os minutos.')
  })
})

describe('I18 Nenhum é melhor', () => {
  // As cartas 3, 8, 5: índices 0, 1, 2.
  test('R1: 538 passa e o 853 é o maior, mas não é par', () => {
    const item = at(18, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(check(item, { rows: [[2, 0, 1]] })).toMatchObject({
      result: 'passed',
      feedback: 'Par termina em 8. O maior que sobra é 538.',
    })
    expect(check(item, { rows: [[1, 2, 0]] })).toMatchObject({
      result: 'not_yet',
      feedback: 'É o maior, mas não é par: termina em 3.',
      marks: ['casa-0-2'],
    })
    expect(check(item, { rows: [[0, 2, 1]] })).toMatchObject({
      feedback: 'É par, mas dá para ser maior.',
      marks: ['casa-0-0'],
    })
    expect(check(item, { rows: [[0, 1, 2]] })).toMatchObject({
      feedback: 'Não é par: termina em 5.',
    })
    expect(check(item, { rows: [[0, null, 2]] })).toMatchObject({
      feedback: 'Ponha as três cartas nas casas.',
      marks: ['casa-0-1'],
    })
  })

  test('R2: os três retângulos em qualquer ordem; o 3 por 4 tem o menor contorno', () => {
    const item = at(18, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    const album = ['1x12', '2x6', '3x4']
    expect(check(item, { album, pick: '3x4' })).toMatchObject({
      result: 'passed',
      feedback: 'Contornos 26, 16 e 14. O 3 por 4 é o menor, e não falta nenhum!',
    })
    expect(check(item, { album: ['3x4', '1x12', '2x6'], pick: '3x4' })).toMatchObject({
      result: 'passed',
    })
    expect(check(item, { album, pick: '1x12' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse tem o maior contorno: 26.',
      marks: ['album-1x12'],
    })
    expect(check(item, { album, pick: '2x6' })).toMatchObject({
      feedback: 'Contorno 16: tem um menor.',
    })
    // Faltando retângulo, não vale escolher; repetido nem entra no álbum.
    expect(check(item, { album: ['1x12', '3x4'], pick: '3x4' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ainda falta retângulo no álbum. Tente larguras 1, 2, 3…',
    })
    const config = FaiscaGameConfigSchema.parse(item.config)
    expect(() =>
      parseFaiscaGameState(config, stateOf(item, { album: ['3x4', '3x4', '1x12'] })),
    ).toThrow()
    expect(() => parseFaiscaGameState(config, stateOf(item, { album: ['4x3'] }))).toThrow()
    expect(decides(item, { album }, { album, pick: '3x4' })).toBe(true)
    expect(decides(item, {}, { album: ['1x12'] })).toBe(false)
  })

  test('R3: o cartão (547) e os porquês das erradas; o brinquedo confere as duas fileiras', () => {
    const item = at(18, 2)
    expect(card(item, 2)).toMatchObject({ result: 'passed' })
    expect(card(item, 0).feedback).toStartWith('O menor não começa com zero: é 205, não 25.')
    expect(card(item, 1).feedback).toStartWith('Esse é só o maior.')
    expect(card(item, 4).feedback).toStartWith('O menor é 205, não 270.')
    // Fora do cartão (a mesma lógica do brinquedo): cartas 5, 0, 2, 7 → índices 0..3.
    const { card: _card, ...semCartao } = item.config as Record<string, unknown>
    const solo = { ...item, config: { ...semCartao, stage: 'desenho' } } as FaiscaCatalogRound
    const { card: _sol, ...solucao } = item.solution as Record<string, unknown>
    const toy = { ...solo, solution: solucao } as FaiscaCatalogRound
    expect(
      check(toy, {
        rows: [
          [3, 0, 2],
          [2, 1, 0],
        ],
      }),
    ).toMatchObject({ result: 'passed' })
    expect(
      check(toy, {
        rows: [
          [3, 0, 2],
          [1, 2, 0],
        ],
      }),
    ).toMatchObject({ feedback: 'O menor não começa com zero: zero na frente não vale.' })
    expect(
      check(toy, {
        rows: [
          [3, 2, 0],
          [2, 1, 0],
        ],
      }),
    ).toMatchObject({ feedback: 'Dá para fazer um maior: as cartas maiores na frente.' })
  })
})
