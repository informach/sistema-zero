import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_I3_ACTIVITIES } from '../src/activity-games/catalog-explorador-i3'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  exploradorDobrarAbertos,
  exploradorEsquinasCaminhos,
  exploradorEsquinasConta,
  exploradorTrocasPeso,
} from '../src/activity-games/explorador/i3'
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
  const item = EXPLORADOR_I3_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
const decides = (
  item: FaiscaCatalogRound,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalid = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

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

describe('catálogo do Explorador Intermediário, acampamento 3', () => {
  test('I09–I12, três rodadas, com a parada da trilha e o cartão na terceira', () => {
    expect(EXPLORADOR_I3_ACTIVITIES.map((item) => item.number)).toEqual([9, 10, 11, 12])
    expect(new Set(EXPLORADOR_I3_ACTIVITIES.map((item) => item.slug)).size).toBe(4)
    for (const activity of EXPLORADOR_I3_ACTIVITIES) {
      const stop = EXPLORADOR_INTERMEDIARIO_STOPS.find((item) => item.number === activity.number)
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
    for (const activity of EXPLORADOR_I3_ACTIVITIES)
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
        expect(learner).not.toContain('whys')
      }
  })

  test('erros editoriais: o cartão fora do brinquedo, a resposta e a alternativa que não batem', () => {
    const r1 = at(9, 0)
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...r1.config, card: at(9, 2).config.card }),
    ).toThrow()
    expect(() => FaiscaGameConfigSchema.parse({ ...r1.config, cesta: undefined })).toThrow()
    const config = FaiscaGameConfigSchema.parse(r1.config)
    expect(faiscaGameSolutionIssue(config, { ...r1.solution, answer: 8 } as never)).toBe(
      'A resposta não bate com a balança.',
    )
    for (const [number, wrongAnswer] of [
      [9, 0],
      [10, 0],
      [11, 1],
      [12, 0],
    ] as const) {
      const card = at(number, 2)
      const solution = card.solution as unknown as { card: { reasons: string[] } }
      const wrong = {
        ...card.solution,
        card: { answer: wrongAnswer, reasons: ['a', 'b', 'c', 'd', 'e'] },
      }
      expect(solution.card.reasons).toHaveLength(5)
      expect(faiscaGameSolutionIssue(card.config, wrong as never)).toBe(
        'A alternativa certa do cartão não corresponde ao brinquedo.',
      )
    }
    // A placa da Debinha fica na configuração pública; a resposta certa, só na solução.
    expect(JSON.stringify(at(11, 1).config)).toContain('sobraram 34.')
    expect(JSON.stringify(at(11, 1).config)).not.toContain('answer')
  })
})

describe('I09 A balança das trocas', () => {
  test('R1: trocar pelas dicas não muda o peso; 9 morangos equilibram', () => {
    const item = at(9, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    if (item.config.mechanic !== 'trocas') throw new Error('mecânica')
    expect(exploradorTrocasPeso(item.config, 'abacaxi')).toBe(6)
    expect(exploradorTrocasPeso(item.config, 'maca')).toBe(3)
    // Trocou o abacaxi por 2 maçãs e uma maçã por 3 morangos (as origens guardam o peso).
    const trocado = [
      ['maca', 0],
      ['morango', 0],
      ['morango', 0],
      ['morango', 0],
      ['maca', 1],
    ]
    expect(check(item, { esquerda: trocado, direita: 9 })).toMatchObject({
      result: 'passed',
      feedback: 'Abacaxi vale 6 morangos, maçã vale 3: são 9!',
    })
    // O erro típico: contou só a maçã (o abacaxi pisca) ou só o abacaxi (a maçã pisca).
    expect(check(item, { direita: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Três é só a maçã. E o abacaxi?',
      marks: ['origem-0'],
    })
    expect(check(item, { esquerda: trocado, direita: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Seis é só o abacaxi.',
      marks: ['origem-1'],
    })
    expect(check(item, { direita: 8 })).toMatchObject({
      result: 'not_yet',
      feedback: 'A balança pende. Troque as frutas por morangos para saber.',
    })
    // Uma troca que muda o peso não existe.
    invalid(item, {
      esquerda: [
        ['maca', 0],
        ['maca', 1],
      ],
    })
  })

  test('R2: tirar um saco e cinco cubos dos dois lados; o saco vale 7 (2 etapas)', () => {
    const item = at(9, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    // As cartas só existem com o saco sozinho (a 1ª etapa é tirar dos dois lados).
    invalid(item, { answer: 7 })
    invalid(item, { tirados: [2, 0] })
    const pronto = { tirados: [1, 5] }
    expect(decides(item, pronto, { ...pronto, answer: 7 })).toBe(true)
    expect(check(item, { ...pronto, answer: 7 })).toMatchObject({
      result: 'passed',
      feedback: 'Tirei um saco e cinco cubos de cada lado: um saco vale 7.',
    })
    expect(check(item, { ...pronto, answer: 12 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Doze era antes de tirar os 5.',
      marks: ['carta-12'],
    })
    expect(check(item, { ...pronto, answer: 17 })).toMatchObject({
      feedback: 'Somou em vez de tirar.',
    })
    expect(check(item, { ...pronto, answer: 5 })).toMatchObject({
      feedback: 'Cinco são os cubos soltos da esquerda.',
    })
  })

  test('R3: o cartão das estrelas e o brinquedo das trocas', () => {
    const item = at(9, 2)
    expectCard(item, 1, 0, 'Três é uma estrela só. São duas!')
    expectCard(item, 1, 4, 'Faltou um cubo: troque tudo por cubos.')
    // O brinquedo aceita as trocas (estrela → bola e cubo → 2 cubos).
    expect(
      parseFaiscaGameState(
        item.config,
        stateOf(item, {
          esquerda: [
            ['cubo', 0],
            ['cubo', 0],
            ['cubo', 0],
            ['estrela', 1],
          ],
          direita: 6,
        }),
      ),
    ).toBeTruthy()
  })
})

describe('I10 Contar pelas esquinas', () => {
  test('R1: todos os seis caminhos (em qualquer ordem); repetido é recusado', () => {
    const item = at(10, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    const todos = exploradorEsquinasCaminhos({ cols: 2, rows: 2 })
    expect(todos).toEqual(['CCDD', 'CDCD', 'CDDC', 'DCCD', 'DCDC', 'DDCC'])
    expect(check(item, { achados: todos, acheiTodos: 1 })).toMatchObject({
      result: 'passed',
      feedback: 'Seis caminhos! Três sobem primeiro, três vão para a direita primeiro.',
    })
    expect(check(item, { achados: [...todos].reverse(), acheiTodos: 1 })).toMatchObject({
      result: 'passed',
    })
    expect(check(item, { achados: ['CCDD', 'DDCC'], acheiTodos: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ainda falta. Comece pelos que sobem primeiro.',
      marks: ['album'],
    })
    invalid(item, { achados: ['CCDD', 'CCDD'] })
    invalid(item, { achados: ['CCD'] })
    // “Achei todos” decide; guardar um caminho não.
    expect(decides(item, { achados: [] }, { achados: ['CCDD'] })).toBe(false)
    expect(decides(item, { acheiTodos: 0 }, { acheiTodos: 1 })).toBe(true)
  })

  test('R2: cada esquina soma as duas que chegam; o 10 em B decide (2 etapas)', () => {
    const item = at(10, 1)
    expect(exploradorEsquinasConta(3, 2)).toBe(10)
    const valores = [
      [1, 1, 2],
      [2, 1, 3],
      [3, 1, 4],
      [1, 2, 3],
      [2, 2, 6],
    ]
    // A esquina antes da hora e a soma errada não entram na jogada.
    invalid(item, { valores: [[2, 2, 6]] })
    invalid(item, { valores: [[1, 1, 3]] })
    invalid(item, { escolha: 10 })
    expect(decides(item, { valores }, { valores, escolha: 10 })).toBe(true)
    expect(check(item, { valores, escolha: 10 })).toMatchObject({
      result: 'passed',
      feedback: 'Dez caminhos, sem desenhar nenhum!',
    })
    expect(check(item, { valores, escolha: 9 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Chegam 6 pela esquerda e 4 por baixo: 6 mais 4.',
      marks: ['setas', 'carta-9'],
    })
  })

  test('R3: o cartão da malha 4 por 2 e o brinquedo que soma', () => {
    const item = at(10, 2)
    expectCard(item, 1, 0, 'Seis é o tamanho de cada caminho, não quantos são.')
    expectCard(item, 1, 3, 'Dez é para 3 quarteirões para a direita. Aqui são 4.')
    const valores = [
      [1, 1, 2],
      [2, 1, 3],
      [3, 1, 4],
      [4, 1, 5],
      [1, 2, 3],
      [2, 2, 6],
      [3, 2, 10],
      [4, 2, 15],
    ]
    expect(parseFaiscaGameState(item.config, stateOf(item, { valores }))).toBeTruthy()
  })
})

describe('I11 Dobrar, cortar e abrir', () => {
  test('R1: furar o canto das dobras e o canto oposto e abrir (2 etapas)', () => {
    const item = at(11, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(exploradorDobrarAbertos([[0, 0]])).toEqual([[0, 0]])
    expect(exploradorDobrarAbertos([[2, 2]])).toHaveLength(4)
    const certo = {
      furos: [
        [0, 0],
        [2, 2],
      ],
      abriu: 1,
    }
    expect(decides(item, { furos: certo.furos }, certo)).toBe(true)
    expect(decides(item, {}, { furos: [[1, 1]] })).toBe(false)
    expect(check(item, certo)).toMatchObject({
      result: 'passed',
      feedback: 'Um furo na dobra dupla vira um só, no meio. O outro vira quatro!',
    })
    // O erro típico: furar os cinco do modelo no papel dobrado.
    const demais = check(item, {
      furos: [
        [0, 0],
        [2, 2],
        [1, 1],
      ],
      abriu: 1,
    })
    expect(demais).toMatchObject({
      result: 'not_yet',
      feedback: 'Furou demais: cada furo vira quatro.',
    })
    expect(demais.marks?.filter((mark) => mark.startsWith('extra-'))).toHaveLength(4)
    expect(check(item, { furos: [[2, 2]], abriu: 1 })).toMatchObject({
      feedback: 'O furo do meio nasce no canto das dobras.',
      marks: ['falta-0,0'],
    })
    expect(check(item, { furos: [[0, 0]], abriu: 1 })).toMatchObject({
      feedback: 'Faltam os quatro dos cantos. Um furo vira quatro!',
    })
    expect(
      check(item, {
        furos: [
          [0, 0],
          [1, 2],
        ],
        abriu: 1,
      }),
    ).toMatchObject({
      feedback: 'Os quatro furos ficaram fora do lugar. Fure no canto longe das dobras.',
    })
    invalid(item, {
      furos: [
        [0, 0],
        [0, 0],
      ],
    })
  })

  test('R2: conferir a Debinha; “Está certo” pede para mostrar e 34 passa', () => {
    const item = at(11, 1)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Agora mostre: conte o retângulo e tire o pedaço.',
      marks: ['placa-certa'],
    })
    const tirado = { veredito: 'errado', contou: true, tirou: true }
    expect(decides(item, tirado, { ...tirado, answer: 34 })).toBe(true)
    expect(check(item, { ...tirado, answer: 34 })).toMatchObject({
      result: 'passed',
      feedback: 'Cinco fileiras de 8 são 40. Menos o pedaço de 6: 34. A Debinha acertou!',
    })
    // Concordou primeiro e depois mostrou no material: passa do mesmo jeito.
    expect(check(item, { ...tirado, veredito: 'certo', answer: 34 })).toMatchObject({
      result: 'passed',
    })
    expect(check(item, { ...tirado, answer: 40 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Quarenta é o retângulo inteiro. Falta tirar o pedaço.',
      marks: ['pedaco', 'carta-40'],
    })
    expect(check(item, { ...tirado, answer: 6 })).toMatchObject({
      feedback: 'Seis é o pedaço que saiu.',
    })
    expect(check(item, { ...tirado, answer: 46 })).toMatchObject({
      feedback: 'Somou o pedaço em vez de tirar.',
    })
    // As cartas só vêm depois de contar e tirar o pedaço.
    invalid(item, { veredito: 'errado', answer: 34 })
    invalid(item, { tirou: true })
  })

  test('R3: o cartão das folhas espelhadas e o brinquedo de abrir as dobras', () => {
    const item = at(11, 2)
    expectCard(item, 0, 2, 'Copiou para o lado: na dobra, o furo fica espelhado.')
    expectCard(item, 0, 1, 'Essa é com uma dobra só.')
    expect(parseFaiscaGameState(item.config, stateOf(item, { abertas: 2 }))).toBeTruthy()
  })
})

describe('I12 A figura lá na frente', () => {
  test('R1: 10 casinhas têm 31 palitos (vale pela tabela ou pela regra)', () => {
    const item = at(12, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(decides(item, {}, { answer: 31 })).toBe(true)
    expect(check(item, { answer: 31 })).toMatchObject({
      result: 'passed',
      feedback: 'A primeira tem 4, as outras 9 ganham 3 cada: 31.',
    })
    expect(check(item, { n: 10, answer: 31 })).toMatchObject({ result: 'passed' })
    expect(check(item, { answer: 40 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Assim cada casinha teria 4 sozinha. Vizinhas dividem uma parede!',
      marks: ['paredes', 'carta-40'],
    })
    expect(check(item, { answer: 30 })).toMatchObject({
      feedback: 'Faltou um palito: a 1ª casinha tem 4.',
      marks: ['primeira', 'carta-30'],
    })
    expect(check(item, { answer: 34 })).toMatchObject({
      feedback: 'Contou uma casinha a mais.',
      marks: ['tabela', 'carta-34'],
    })
    invalid(item, { n: 11 })
  })

  test('R2: os dois trens empatam no dia 2 (2 etapas: andar os dias e tocar a linha)', () => {
    const item = at(12, 1)
    expect(check(item, { n: 3, answer: 2 })).toMatchObject({
      result: 'passed',
      feedback: 'No dia 2 os dois têm 14!',
    })
    expect(check(item, { n: 3, answer: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'No dia 1: 12 e 9. Ainda diferentes.',
      marks: ['linha-1'],
    })
    expect(check(item, { n: 3, answer: 3 })).toMatchObject({
      feedback: 'No dia 3 o verde já passou: 16 e 19.',
    })
    expect(check(item, { n: 3, answer: 0 })).toMatchObject({
      feedback: 'Olhe as duas colunas: são iguais?',
    })
    // Só se toca num dia que já está na tabela.
    invalid(item, { n: 1, answer: 2 })
  })

  test('R3: o cartão da figura em L e o brinquedo que cresce até 19', () => {
    const item = at(12, 2)
    expectCard(item, 1, 2, 'Dezenove é a quantidade, não o número da figura.')
    expectCard(item, 1, 0, 'A figura 9 tem 17.')
    expect(parseFaiscaGameState(item.config, stateOf(item, { n: 10 }))).toBeTruthy()
    invalid(item, { n: 11 })
  })
})
