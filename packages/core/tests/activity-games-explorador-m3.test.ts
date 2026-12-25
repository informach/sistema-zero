import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_M3_ACTIVITIES } from '../src/activity-games/catalog-explorador-m3'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  exploradorCobrirTurn,
  exploradorRuasCount,
  exploradorRuasShortest,
} from '../src/activity-games/explorador/m3'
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

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_M3_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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

/** O cartão: a certa passa; uma errada devolve o porquê (e convida a testar). */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, reason: string) {
  const start = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: right })).toMatchObject(
    { result: 'passed', feedback: item.solution.explanation },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong })).toMatchObject(
    {
      result: 'not_yet',
      feedback: `${reason} Quer testar no brinquedo?`,
      marks: [`opcao-${wrong}`],
    },
  )
  expect(
    evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong, tested: true }),
  ).toMatchObject({ result: 'not_yet', feedback: reason })
  expect(faiscaGameHasCheckButton(item.config)).toBe(false)
}

describe('catálogo do Explorador, acampamento 3', () => {
  test('E09–E12, três rodadas, com a parada da trilha e o cartão na terceira', () => {
    expect(EXPLORADOR_M3_ACTIVITIES.map((item) => item.number)).toEqual([9, 10, 11, 12])
    expect(new Set(EXPLORADOR_M3_ACTIVITIES.map((item) => item.slug)).size).toBe(4)
    for (const activity of EXPLORADOR_M3_ACTIVITIES) {
      const stop = EXPLORADOR_BASICO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.island).toBe(3)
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
      for (const item of activity.rounds) {
        expect(item.prompt.length).toBeGreaterThan(0)
        expect([1, 2, 3]).toContain(item.hints.length)
      }
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_M3_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        const learner = JSON.stringify(
          toLearnerActivityInteraction(
            ActivityInteractionDefinitionSchema.parse({
              version: ACTIVITY_INTERACTION_VERSION,
              kind: 'faisca_game',
              prompt: item.prompt,
              hints: item.hints,
              config: item.config,
              solution: item.solution,
            }),
          ),
        )
        expect(learner).not.toContain('"solution"')
        expect(learner).not.toContain('explanation')
      }
  })

  test('erros editoriais: o cartão fora do brinquedo, a resposta que não bate', () => {
    const r1 = at(9, 0)
    expect(() => FaiscaGameConfigSchema.parse({ ...r1.config, leftCubes: 4 })).toThrow()
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...r1.config, card: at(9, 2).config.card }),
    ).toThrow()
    const config = FaiscaGameConfigSchema.parse(r1.config)
    expect(faiscaGameSolutionIssue(config, { ...r1.solution, answer: 5 } as never)).toBe(
      'A resposta não bate com a balança.',
    )
    const card = at(10, 2)
    const wrong = { ...card.solution, card: { answer: 0, reasons: ['', 'a', 'b', 'c', 'd'] } }
    expect(faiscaGameSolutionIssue(card.config, wrong as never)).toBe(
      'A alternativa certa do cartão não corresponde ao brinquedo.',
    )
  })
})

describe('E09 A balança dos pesos escondidos', () => {
  test('R1: tira 3 de cada lado e reparte 8 em 4 e 4', () => {
    const item = at(9, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(check(item, { taken: [3, 3], fill: [4, 4] })).toMatchObject({
      result: 'passed',
      feedback: 'Quatro e quatro! Cada saco pesa 4 cubos.',
    })
    // Tirou de um lado só: a balança pende.
    expect(check(item, { taken: [1, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'A balança não está igual. Devolva o cubo.',
      marks: ['balanca'],
    })
    expect(check(item, { taken: [2, 2] })).toMatchObject({
      feedback: 'Tire cubos dos dois lados até ficar só os sacos.',
    })
    expect(check(item, { taken: [3, 3], fill: [3, 3] })).toMatchObject({
      feedback: 'Ainda há cubos na balança. Reparta todos.',
    })
    // Sacos diferentes: o porquê do SPEC, com os sacos tremendo.
    expect(check(item, { taken: [3, 3], fill: [5, 3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Os sacos são iguais: o mesmo em cada um. Reparta de novo.',
      marks: ['escondido-0', 'escondido-1'],
    })
    // Os sacos só se abrem com a balança reta e sem cubos soltos à esquerda.
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { fill: [1, 0] }))).toThrow()
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { taken: [2, 0] }))).toThrow()
  })

  test('R2: seis laranjas equilibram duas melancias; três é uma melancia só', () => {
    const item = at(9, 1)
    expect(check(item, { pan: 6 })).toMatchObject({
      result: 'passed',
      feedback: 'Seis laranjas! Três para cada melancia.',
    })
    expect(check(item, { pan: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Três laranjas equilibram uma melancia só. Quantas melancias há no prato?',
      marks: ['escondido-1'],
    })
    expect(check(item, { pan: 5 })).toMatchObject({
      feedback: 'O lado das melancias ainda está mais pesado. Ponha mais laranjas.',
    })
    expect(check(item, { pan: 8 })).toMatchObject({
      feedback: 'Passou! Agora o lado das laranjas desceu.',
    })
  })

  test('R3: o cartão das três bolas e o brinquedo de repartir', () => {
    const item = at(9, 2)
    expectCard(item, 0, 2, 'Doze são as três bolas juntas.')
    expect(
      evaluateFaiscaGame(
        item.config,
        { ...item.solution, card: undefined } as never,
        stateOf(item, { fill: [4, 4, 4] }),
      ),
    ).toMatchObject({ result: 'passed' })
  })
})

describe('E10 Caminhos na cidade', () => {
  const rrruu = [
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
    [3, 2],
    [3, 1],
  ]
  const uurrr = [
    [0, 3],
    [0, 2],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
  ]
  const rurur = [
    [0, 3],
    [1, 3],
    [1, 2],
    [2, 2],
    [2, 1],
    [3, 1],
  ]

  test('R1: dois caminhos diferentes de cinco quarteirões (dois pares diferentes passam)', () => {
    const item = at(10, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, { found: [rrruu, uurrr] })).toMatchObject({
      result: 'passed',
      feedback: 'Dois caminhos diferentes. Os dois com cinco quarteirões!',
    })
    expect(check(item, { found: [rurur, rrruu] })).toMatchObject({ result: 'passed' })
    expect(check(item, { found: [rrruu, rrruu] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse caminho já tem! Faça outro diferente.',
      marks: ['achado-0'],
    })
    expect(check(item, { found: [rrruu] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Guardei! Agora ache outro caminho diferente.',
    })
    // Guardar o segundo decide; o primeiro não.
    expect(decides(item, { found: [] }, { found: [rrruu] })).toBe(false)
    expect(decides(item, { found: [rrruu] }, { found: [rrruu, uurrr] })).toBe(true)
    // Para trás não vale.
    expect(() =>
      parseFaiscaGameState(
        item.config,
        stateOf(item, {
          path: [
            [0, 3],
            [1, 3],
            [0, 3],
          ],
        }),
      ),
    ).toThrow()
    expect(() =>
      parseFaiscaGameState(
        item.config,
        stateOf(item, {
          path: [
            [0, 3],
            [1, 3],
            [1, 4],
          ],
        }),
      ),
    ).toThrow()
  })

  test('R2: o mais curto desvia das obras com 7; com 9 chegou, mas dá com menos', () => {
    const item = at(10, 1)
    if (item.config.mechanic !== 'ruas') throw new Error('ruas')
    expect(exploradorRuasShortest(item.config)).toBe(7)
    const curto = [
      [0, 3],
      [1, 3],
      [2, 3],
      [2, 2],
      [3, 2],
      [4, 2],
      [4, 1],
      [4, 0],
    ]
    const outro = [
      [0, 3],
      [0, 2],
      [1, 2],
      [2, 2],
      [3, 2],
      [3, 1],
      [3, 0],
      [4, 0],
    ]
    expect(check(item, { path: curto })).toMatchObject({
      result: 'passed',
      feedback: 'Sete quarteirões: o caminho mais curto, sem passar nas obras!',
    })
    expect(check(item, { path: outro })).toMatchObject({ result: 'passed' })
    const longo = [
      [0, 3],
      [0, 2],
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [4, 0],
    ]
    expect(check(item, { path: longo })).toMatchObject({
      result: 'not_yet',
      feedback: 'Chegou com 9! Mas dá com menos quarteirões. Toque no caminho para voltar.',
    })
    expect(decides(item, { path: longo.slice(0, -1) }, { path: longo })).toBe(true)
    expect(decides(item, { path: [[0, 3]] }, { path: curto.slice(0, 3) })).toBe(false)
    // Pela obra não passa.
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { path: [...curto.slice(0, 3), [3, 3]] })),
    ).toThrow()
  })

  test('R3: três caminhos na malha 2 × 1, e o cartão', () => {
    const item = at(10, 2)
    if (item.config.mechanic !== 'ruas') throw new Error('ruas')
    expect(exploradorRuasCount(item.config)).toBe(3)
    expectCard(item, 1, 0, 'Faltou um: o que sobe primeiro.')
  })
})

describe('E11 Cobrir sem buraco', () => {
  test('R1: três peças cobrem o 4 × 2 (dois jeitos); para fora, em cima e o buraco', () => {
    const item = at(11, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(
      exploradorCobrirTurn(
        [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
        3,
      ),
    ).toEqual([
      [0, 1],
      [1, 1],
      [1, 0],
    ])
    expect(
      check(item, {
        turns: [1, 3, 0],
        at: [
          [1, 1],
          [3, 1],
          [1, 2],
        ],
      }),
    ).toMatchObject({
      result: 'passed',
      feedback: 'Cobriu tudo: sem buraco, sem sobrar e sem pôr em cima!',
    })
    expect(
      check(item, {
        turns: [1, 2, 0],
        at: [
          [1, 2],
          [3, 1],
          [1, 1],
        ],
      }),
    ).toMatchObject({ result: 'passed' })
    expect(check(item, {})).toMatchObject({ feedback: 'Leve uma peça para o retângulo tracejado.' })
    // A barra em pé passa do retângulo.
    expect(check(item, { at: [[1, 1], null, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Um pedaço ficou para fora do retângulo.',
      marks: ['casa-1-3'],
    })
    expect(
      check(item, {
        turns: [1, 0, 0],
        at: [[1, 1], [1, 1], null],
      }),
    ).toMatchObject({ feedback: 'Ficou peça em cima de outra.' })
    const hole = check(item, { turns: [1, 0, 0], at: [[1, 1], null, null] })
    expect(hole).toMatchObject({ feedback: 'Olhe o buraco piscando! Falta peça.' })
    expect(hole.marks).toContain('buraco-4-1')
    // A peça não sai da malha.
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { at: [[5, 3], null, null] })),
    ).toThrow()
  })

  test('R2: a larga (7) ocupa mais lugar que a alta (6)', () => {
    const item = at(11, 1)
    expect(check(item, { pick: 1, counted: [[0, 0]] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! A laranja tem 7 quadradinhos. A azul tem só 6.',
    })
    expect(check(item, { pick: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'A azul parece maior, mas conte os quadradinhos: ela tem 6, a laranja tem 7.',
      marks: ['contar', 'figura-0'],
    })
    expect(decides(item, { pick: null }, { pick: 0 })).toBe(true)
    expect(decides(item, { counted: [] }, { counted: [[0, 1]] })).toBe(false)
  })

  test('R3: 12 menos 2 sobram 10, e o cartão', () => {
    const item = at(11, 2)
    expectCard(item, 1, 0, 'Esqueceu o pedaço que saiu.')
    // O pedaço que saiu não se conta.
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { counted: [[0, 2]] }))).toThrow()
  })
})

describe('E12 Padrões que crescem', () => {
  test('R1: a figura 4 tem 8 cubos; com 7 chegam DOIS', () => {
    const item = at(12, 0)
    expect(check(item, { count: 8 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Oito cubos. Cada figura ganha dois: 2, 4, 6, 8.',
    })
    expect(check(item, { count: 7 })).toMatchObject({
      result: 'not_yet',
      feedback: 'De uma figura para a outra chegam DOIS cubos. Olhe os amarelos!',
      marks: ['novos'],
    })
    expect(check(item, { count: 10 })).toMatchObject({
      feedback: 'Passou! Cada figura ganha só dois cubos. Toque na torre para tirar.',
    })
  })

  test('R2: 13 palitos; 16 seria com quadrados soltos; o palito que falta pisca', () => {
    const item = at(12, 1)
    const all = Array.from({ length: 13 }, (_, i) => i)
    expect(check(item, { sticks: all, answer: 13 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Treze palitos: 4, 7, 10, 13. Cada quadrado novo usa só três.',
    })
    expect(check(item, { sticks: all, answer: 16 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Quatro vezes quatro seria 16. Mas os quadrados vizinhos dividem um palito!',
      marks: ['palito-9', 'palito-10', 'palito-11'],
    })
    expect(check(item, { sticks: all.slice(0, 12) })).toMatchObject({
      feedback: 'Falta um palito: olhe o lugar piscando.',
      marks: ['palito-12'],
    })
    expect(check(item, { sticks: all })).toMatchObject({
      feedback: 'Quatro quadrados! Quantos palitos você usou? Escolha a carta.',
    })
    expect(decides(item, { sticks: all }, { sticks: all, answer: 13 })).toBe(true)
    expect(decides(item, { sticks: [] }, { sticks: [0] })).toBe(false)
  })

  test('R3: a figura 5 tem 11 bolinhas, e o cartão', () => {
    const item = at(12, 2)
    expectCard(item, 1, 0, 'Dobrou o 5. Cada figura ganha duas!')
  })
})
