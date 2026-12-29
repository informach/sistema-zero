import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_M1_ACTIVITIES } from '../src/activity-games/catalog-explorador-m1'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  formasKind,
  formasMirror,
  formasTurned,
  formasTurnsTo,
  tremBlock,
} from '../src/activity-games/explorador/m1'
import { EXPLORADOR_BASICO_STOPS } from '../src/activity-games/explorador-basico'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  type FaiscaGameSolution,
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
import { rodadaAntiga } from './fixtures/explorador-rodadas-antigas'

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_M1_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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

describe('catálogo do Explorador, acampamento 1', () => {
  test('quatro jogos de três rodadas, iguais à trilha, com a terceira em cartão', () => {
    expect(EXPLORADOR_M1_ACTIVITIES.map((item) => item.number)).toEqual([1, 2, 3, 4])
    for (const activity of EXPLORADOR_M1_ACTIVITIES) {
      const stop = EXPLORADOR_BASICO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.island as number).toBe(stop?.island ?? 0)
      expect(activity.rounds.map((item) => item.config.mechanic)).toEqual(
        Array(3).fill(stop?.mechanic),
      )
      const stages = activity.rounds.map((item) =>
        'stage' in item.config ? item.config.stage : null,
      )
      expect(stages).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_M1_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(item.prompt.split(/\s+/).length).toBeLessThanOrEqual(22)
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
        expect(learner).not.toContain('pattern')
        expect(learner).not.toContain('squares')
      }
  })

  test('o cartão: a certa passa e a errada devolve o porquê (e convida a testar)', () => {
    const cases = [
      [1, 2, 0, 'Escreveu um do lado do outro. Treze soltas fecham mais um envelope!'],
      [2, 2, 1, 'A bola é o 11.'],
      [3, 0, 1, 'Essa foi virada no espelho. Girar não faz isso.'],
      [4, 1, 0, 'Oito são as duas caixas juntas.'],
    ] as const
    for (const [number, right, wrong, why] of cases) {
      const item = at(number, 2)
      const start = createFaiscaGameState(item.config)
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: right }),
      ).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong }),
      ).toMatchObject({ result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` })
      expect(
        evaluateFaiscaGame(item.config, item.solution, { ...start, choice: wrong, tested: true }),
      ).toMatchObject({ feedback: why })
    }
  })

  test('a alternativa certa do cartão é a que o brinquedo garante', () => {
    for (const number of [1, 2, 3, 4]) {
      const item = at(number, 2)
      const card = item.solution.card
      if (!card) throw new Error('sem cartão')
      const broken = { ...item.solution, card: { ...card, answer: (card.answer + 1) % 5 } }
      expect(faiscaGameSolutionIssue(item.config, broken)).toBe(
        'A alternativa certa do cartão não corresponde ao brinquedo.',
      )
    }
  })

  test('erros editoriais: cartão fora da R3, peça errada no cartão, solução que não fecha', () => {
    const r1 = at(1, 0).config
    const r3 = at(1, 2).config
    expect(FaiscaGameConfigSchema.safeParse({ ...r1, card: r3.card }).success).toBe(false)
    expect(FaiscaGameConfigSchema.safeParse({ ...r3, card: undefined }).success).toBe(false)
    const trem = at(2, 2).config
    expect(
      FaiscaGameConfigSchema.safeParse({
        ...trem,
        card: {
          ...trem.card,
          options: [{ kind: 'numero', value: 1 }, ...(trem.card?.options ?? []).slice(1)],
        },
      }).success,
    ).toBe(false)
    expect(
      faiscaGameSolutionIssue(at(4, 0).config, {
        ...at(4, 0).solution,
        answer: 5,
      } as FaiscaGameSolution),
    ).not.toBeNull()
    expect(
      faiscaGameSolutionIssue(at(3, 0).config, {
        ...at(3, 0).solution,
        squares: ['q1', 'q2'],
      } as FaiscaGameSolution),
    ).not.toBeNull()
    expect(
      faiscaGameSolutionIssue(at(2, 0).config, {
        ...at(2, 0).solution,
        pattern: ['estrela', 'bola'],
      } as FaiscaGameSolution),
    ).not.toBeNull()
  })
})

describe('E01 A loja de figurinhas', () => {
  test('R1: guardar de dez em dez e escolher 34; 43, 7 e 30 dizem o porquê', () => {
    const item = at(1, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(decides(item, {}, { packed: [10, 0, 0, 0] })).toBe(false)
    expect(decides(item, {}, { answer: 34 })).toBe(true)
    expect(check(item, { packed: [10, 10, 10, 4], answer: 34 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Três dezenas e quatro soltas: trinta e quatro.',
    })
    expect(check(item, { answer: 43 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Guarde primeiro de 10 em 10. Depois conte os envelopes cheios.',
      marks: ['carta-43', 'envelopes'],
    })
    // Com os envelopes prontos, o recado é o engano daquela carta.
    expect(check(item, { packed: [10, 10, 10, 4], answer: 43 })).toMatchObject({
      feedback: 'Olhe de novo: os envelopes cheios vêm antes das soltas.',
    })
    expect(check(item, { packed: [10, 10, 10, 4], answer: 7 })).toMatchObject({
      feedback: 'Sete é contar os grupos. Cada envelope vale dez!',
    })
    expect(check(item, { answer: 7 })).toMatchObject({
      feedback: 'Guarde primeiro de 10 em 10. Depois conte os envelopes cheios.',
    })
    expect(check(item, { answer: 30 })).toMatchObject({ marks: ['carta-30', 'soltas'] })
    // Mais figurinhas do que a mesa tinha, ou um envelope com 11: jogada impossível.
    expect(() => check(item, { packed: [10, 10, 10, 10] })).toThrow()
    expect(() => check(item, { answer: 35 })).toThrow()
  })

  test('R2: dar pacotes e soltas à Debinha até 42; passou devolve', () => {
    const item = at(1, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(decides(item, { tens: 1, ones: 5 }, { tens: 1, ones: 6 })).toBe(true)
    expect(decides(item, { tens: 1, ones: 6 }, { tens: 1, ones: 7 })).toBe(false)
    expect(check(item, { tens: 1, ones: 6 })).toMatchObject({
      result: 'passed',
      feedback: 'Agora os dois têm 42! Debinha ganhou 16: uma dezena e seis.',
    })
    expect(check(item, { tens: 1, ones: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Debinha tem 38. Dedé tem 42. Ainda falta.',
    })
    expect(check(item, { tens: 2, ones: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou! Agora Debinha tem 46. Toque numa peça dela para devolver.',
    })
    expect(() => check(item, { tens: 4 })).toThrow()
  })

  test('R3: o brinquedo fecha o quinto envelope e não confere sozinho', () => {
    const item = at(1, 2)
    const start = createFaiscaGameState(item.config)
    expect(start.play).toMatchObject({ packed: [10, 10, 10, 10, 0] })
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(() => check(item, { packed: [10, 10, 10, 9, 0] })).toThrow()
    expect(() => check(item, { packed: [10, 10, 10, 10, 10] })).not.toThrow()
  })
})

describe('E02 O trem que se repete', () => {
  test('o bloco que recomeça', () => {
    expect(tremBlock(['estrela', 'bola', 'bola', 'estrela', 'bola', 'bola'])).toEqual([
      'estrela',
      'bola',
      'bola',
    ])
    expect(tremBlock(['estrela', 'bola', 'quadrado', 'estrela'])).toBeNull()
  })

  test('R1: completar até o 12; vagão vazio e vagão errado acendem', () => {
    const item = at(2, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    const block = ['estrela', 'bola', 'bola']
    const right = Array.from({ length: 12 }, (_, i) => block[i % 3])
    expect(check(item, { wagons: right })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Estrela, bola, bola até o fim do trem.',
    })
    const wrong = [...right]
    wrong[7] = 'estrela'
    expect(check(item, { wagons: wrong })).toMatchObject({
      result: 'not_yet',
      feedback: 'Olhe o pedaço que recomeça: estrela, bola, bola.',
      marks: ['vagao-7'],
    })
    const short = [...right.slice(0, 10), null, null]
    expect(check(item, { wagons: short })).toMatchObject({
      feedback: 'Ainda falta vagão. O trem vai até o 12.',
      marks: ['vagao-10', 'vagao-11'],
    })
    // Os vagões prontos não mudam.
    expect(() => check(item, { wagons: ['bola', ...right.slice(1)] })).toThrow()
  })

  test('R2: o sapo volta do 40 ao 0; 30 e 15 nos buracos, e a conta é para trás', () => {
    const item = at(2, 1)
    expect(decides(item, {}, { holes: [30, null] })).toBe(false)
    expect(decides(item, {}, { holes: [31, null] })).toBe(true)
    expect(check(item, { holes: [30, 15] })).toMatchObject({
      result: 'passed',
      feedback: item.solution.explanation,
    })
    expect(check(item, { holes: [31, null] })).toMatchObject({
      result: 'not_yet',
      marks: ['buraco-0', 'carta-31'],
    })
    expect(check(item, { holes: [31, null] }).feedback).toContain('Volte cinco a partir do 35.')
    expect(check(item, { holes: [15, 30] }).feedback).toContain('Volte cinco a partir do 35.')
  })

  test('R1 do jogo 1: o palpite vem antes das cartas, e qualquer palpite serve', () => {
    const item = at(1, 0)
    const packed = [10, 10, 10, 4]
    for (const palpite of [10, 30, 100])
      expect(check(item, { packed, palpite, answer: 34 }).result).toBe('passed')
    expect(check(item, { packed, palpite: 30, answer: 34 }).feedback).toContain('palpite')
  })

  test('a reta para a frente: 20 e 30 nos buracos; o 16 treme na hora e diz o porquê', () => {
    const item = rodadaAntiga('b2.2')
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(decides(item, {}, { holes: [20, null] })).toBe(false)
    expect(decides(item, {}, { holes: [16, null] })).toBe(true)
    expect(decides(item, { holes: [20, null] }, { holes: [20, 30] })).toBe(true)
    expect(check(item, { holes: [20, 30] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 5, 10, 15, 20, 25, 30. De cinco em cinco!',
    })
    expect(check(item, { holes: [16, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'O sapo pula de cinco em cinco, não de um em um. Conte cinco a partir do 15.',
      marks: ['buraco-0', 'carta-16'],
    })
    expect(check(item, { holes: [20, 26] })).toMatchObject({
      feedback: 'O sapo pula de cinco em cinco, não de um em um. Conte cinco a partir do 25.',
    })
    expect(check(item, { holes: [30, 20] })).toMatchObject({
      feedback: 'Esse vem depois. Conte cinco a partir do 15.',
      marks: ['buraco-0', 'carta-30'],
    })
    expect(() => check(item, { holes: [20, 20] })).toThrow()
  })
})

describe('E03 Gira, olha e reconhece', () => {
  test('as formas do varal pela medida', () => {
    const config = at(3, 0).config
    if (config.mechanic !== 'formas') throw new Error('formas')
    expect(config.shapes?.map((shape) => formasKind(shape.points))).toEqual([
      'retangulo',
      'quadrado',
      'triangulo',
      'quadrado',
      'losango',
      'quadrado',
      'retangulo',
    ])
  })

  test('R1: os três quadrados e nada mais; dois jeitos de guardar passam', () => {
    const item = at(3, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    for (const inBox of [
      ['q1', 'q2', 'q3'],
      ['q3', 'q2', 'q1'],
    ])
      expect(check(item, { inBox })).toMatchObject({
        result: 'passed',
        feedback: 'Isso! Três quadrados, mesmo girados ou pequenos.',
      })
    expect(check(item, { inBox: ['q1', 'r2', 'q2', 'q3'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Os lados não são todos iguais. Veja os risquinhos.',
      marks: ['r2'],
    })
    expect(check(item, { inBox: ['l1'] })).toMatchObject({
      feedback: 'Os lados são iguais, mas os cantos são tortos. Quadrado tem cantos retos.',
    })
    expect(check(item, { inBox: ['t1'] })).toMatchObject({
      feedback: 'Essa forma tem só 3 lados.',
    })
    // Faltou o girado: ele acende.
    expect(check(item, { inBox: ['q1'] })).toMatchObject({
      feedback: 'Girar não muda a forma. Falta um quadrado.',
      marks: ['q2'],
    })
  })

  test('R2: cada sólido na sua marca; o cone no círculo grande carimba o porquê', () => {
    const item = at(3, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    // sólidos: cone, cubo, cilindro.
    expect(decides(item, {}, { stamped: ['esquerda', null, null] })).toBe(false)
    expect(decides(item, {}, { stamped: ['direita', null, null] })).toBe(true)
    expect(check(item, { stamped: ['esquerda', 'meio', 'direita'] })).toMatchObject({
      result: 'passed',
    })
    expect(check(item, { stamped: ['direita', null, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'O cone deixa um círculo pequeno. Essa marca é um círculo grande.',
      marks: ['marca-direita', 'solido-cone'],
    })
    expect(check(item, { stamped: [null, 'esquerda', null] })).toMatchObject({
      feedback: 'O cubo deixa um quadrado. Essa marca é um círculo pequeno.',
    })
    expect(() => check(item, { stamped: ['meio', 'meio', null] })).toThrow()
  })

  test('R3: girar o L chega na peça certa; espelhar, não', () => {
    const item = at(3, 2)
    const config = item.config
    if (config.mechanic !== 'formas' || !config.model || !config.card) throw new Error('formas')
    const model = config.model
    const turns = config.card.options.map((option) =>
      option.kind === 'figura' ? formasTurnsTo(model, option.cells) : null,
    )
    expect(turns).toEqual([1, null, null, null, null])
    expect(formasTurnsTo(model, formasTurned(formasMirror(model), 2))).toBeNull()
  })
})

describe('E04 Desenhe a história', () => {
  test('R1: o Dedé com 11; 3 é só a parte a mais; 5, 8 e 13 dizem onde olhar', () => {
    const item = at(4, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(check(item, { count: 11 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! As 8 de Debinha e mais 3: Dedé tem 11.',
    })
    expect(check(item, { count: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Três é só a parte a mais. Dedé também tem as oito!',
      marks: ['oito'],
    })
    expect(check(item, { count: 5 })).toMatchObject({
      feedback: 'Dedé tem MAIS que Debinha: a faixa dele passa da dela.',
      marks: ['linha'],
    })
    expect(check(item, { count: 8 })).toMatchObject({
      feedback: 'Agora Dedé tem o mesmo que Debinha. Ele tem 3 a mais!',
    })
    expect(check(item, { count: 10 })).toMatchObject({
      feedback: 'Depois da linha de Debinha, Dedé tem só 2. Faltam.',
      marks: ['mais'],
    })
    expect(check(item, { count: 13 })).toMatchObject({
      feedback: 'Passou! Depois da linha de Debinha, Dedé tem 5. Toque numa bala para devolver.',
    })
    expect(() => check(item, { count: 15 })).toThrow()
  })

  test('R2: a Debinha com 5 bate no 12 e já confere; passar avisa', () => {
    const item = at(4, 1)
    expect(decides(item, { count: 4 }, { count: 5 })).toBe(true)
    expect(decides(item, { count: 5 }, { count: 6 })).toBe(false)
    expect(check(item, { count: 5 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Debinha tem 5, Dedé tem 7. Juntos, 12.',
    })
    expect(check(item, { count: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Juntos têm 8. Ainda não chegou no 12. Ponha mais balas para Debinha.',
    })
    expect(check(item, { count: 6 })).toMatchObject({
      feedback: 'Passou de 12. Toque no menos.',
      marks: ['passou'],
    })
    expect(() => check(item, { count: 0 })).toThrow()
  })
})
