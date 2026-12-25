import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_I2_ACTIVITIES } from '../src/activity-games/catalog-explorador-i2'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { exploradorCombinarArvore } from '../src/activity-games/explorador/i2'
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
import {
  mecanicasDaParada,
  passosDasRodadas,
  rodadaAntiga,
} from './fixtures/explorador-rodadas-antigas'

const at = (number: number, index: number): FaiscaCatalogRound => {
  const item = EXPLORADOR_I2_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (
  item: FaiscaCatalogRound,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const valid = (item: FaiscaCatalogRound, patch: Record<string, unknown>) => {
  try {
    parseFaiscaGameState(item.config, stateOf(item, patch))
    return true
  } catch {
    return false
  }
}

describe('catálogo do Explorador Intermediário, acampamento 2', () => {
  test('quatro jogos de três rodadas, iguais à trilha, com a terceira em cartão', () => {
    expect(EXPLORADOR_I2_ACTIVITIES.map((item) => item.number)).toEqual([5, 6, 7, 8])
    for (const activity of EXPLORADOR_I2_ACTIVITIES) {
      const stop = EXPLORADOR_INTERMEDIARIO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.island as number).toBe(2)
      expect(mecanicasDaParada(activity.rounds, stop?.mechanic)).toBe(true)
      expect(passosDasRodadas(activity.rounds)).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
    }
  })

  test('cada rodada é válida, sem erro editorial, e o começo não conta como resposta', () => {
    for (const activity of EXPLORADOR_I2_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect([1, 2, 3]).toContain(item.hints.length)
        // A pergunta do cartão do I06 é a do protótipo (25 palavras); as outras, até 22.
        expect(item.prompt.split(/\s+/).length).toBeLessThanOrEqual(25)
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
        expect(learner).not.toContain('porque')
        expect(learner).not.toContain(item.solution.explanation)
      }
  })

  test('o cartão: a certa passa e a errada devolve o porquê (e convida a testar)', () => {
    const cases = [
      [5, 1, 0, 'Fez 335 menos 3. Mas 3 metros são 300 centímetros!'],
      [6, 3, 0, 'Com 16 passos ela volta para cima. São 15.'],
      [7, 1, 3, 'Tirou a estrela inteira: ela ainda vai nas outras molduras.'],
      [8, 2, 1, 'Vinte e cinco são as casas que aparecem. Falta tirar do 30.'],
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
    for (const number of [5, 6, 7, 8]) {
      const item = at(number, 2)
      const card = item.solution.card
      if (!card) throw new Error('sem cartão')
      const broken = { ...item.solution, card: { ...card, answer: (card.answer + 1) % 5 } }
      expect(faiscaGameSolutionIssue(item.config, broken)).toBe(
        'A alternativa certa do cartão não corresponde ao brinquedo.',
      )
    }
  })

  test('só o quadro do dinheiro tem o botão Conferir: o resto confere no toque que decide', () => {
    for (const activity of EXPLORADOR_I2_ACTIVITIES)
      for (const item of activity.rounds)
        expect(faiscaGameHasCheckButton(item.config)).toBe(item.config.mechanic === 'aula_exp_ano')
  })
})

describe('I05 A fita do metro e o troco', () => {
  test('R1 (2 etapas): paga 7 reais e 50 centavos de qualquer jeito; 2 moedas de 50 formam 1 real', () => {
    const item = at(5, 0)
    for (const valores of [
      [1, 1, 0, 1, 0],
      [0, 3, 1, 0, 2],
      [1, 0, 2, 0, 2],
    ])
      expect(check(item, { valores, resposta: 0 })).toMatchObject({ result: 'passed' })
    expect(check(item, { valores: [1, 1, 1, 0, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou de 7 reais e 50 centavos. Tire uma peça e tente outra.',
    })
    expect(check(item, { valores: [1, 1, 0, 1, 0], resposta: 1 }).feedback).toContain('25 centavos')
  })

  test('as duas fitas no metro e o que falta até o 100', () => {
    const item = rodadaAntiga('i5.1')
    expect(valid(item, { postas: [0], answer: 17 })).toBe(false)
    expect(check(item, { postas: [0, 1], answer: 17 })).toMatchObject({
      result: 'passed',
      feedback: 'Juntas medem 83. Do 83 até o 100 faltam 17 centímetros.',
    })
    expect(check(item, { postas: [1, 0], answer: 83 })).toEqual({
      result: 'not_yet',
      feedback: 'Oitenta e três é o que as fitas medem. Falta do 83 até o 100.',
      summary: 'Carta 83.',
      marks: ['falta', 'carta-83'],
    })
    expect(check(item, { postas: [0, 1], answer: 27 })).toMatchObject({
      feedback: 'Do 83 até o 90 são 7; do 90 até o 100, mais 10.',
      marks: ['pulos', 'carta-27'],
    })
    expect(check(item, { postas: [0, 1], answer: 7 })).toMatchObject({
      feedback: 'Faltou o pedaço do 90 até o 100.',
      marks: ['pulos', 'fim', 'carta-7'],
    })
    expect(decides(item, { postas: [0, 1] }, { postas: [0, 1], answer: 17 })).toBe(true)
    expect(decides(item, { postas: [0] }, { postas: [0, 1] })).toBe(false)
  })

  test('R2 (conferir): “Está certo” pede para mostrar; o troco certo é contado na reta', () => {
    const item = at(5, 1)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(check(item, { veredito: 'certo' })).toEqual({
      result: 'not_yet',
      feedback: 'Isso! Agora mostre: conte do 37 até o 50 com as moedas.',
      summary: 'Disse que está certo.',
      marks: ['placa-certa'],
    })
    // “Não está” só libera as moedas.
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(
      decides(
        item,
        { veredito: 'errado', moedas: [2, 1] },
        { veredito: 'errado', moedas: [2, 1, 10] },
      ),
    ).toBe(true)
    expect(check(item, { veredito: 'errado', moedas: [2, 1, 10] })).toMatchObject({
      result: 'passed',
      feedback: 'Três até o 40, dez até o 50: o troco é 13 reais. O Dedé acertou!',
    })
    // Dois jeitos de montar o troco valem.
    expect(check(item, { veredito: 'certo', moedas: [1, 2, 5, 5] })).toMatchObject({
      result: 'passed',
    })
    expect(check(item, { veredito: 'errado', moedas: [2, 1, 5, 10] })).toEqual({
      result: 'not_yet',
      feedback: 'Passou do 50: tire a última.',
      summary: 'Chegou ao 55.',
      marks: ['passou', 'moeda-3'],
    })
    expect(
      decides(item, { veredito: 'errado', moedas: [2] }, { veredito: 'errado', moedas: [2, 1] }),
    ).toBe(false)
    expect(valid(item, { moedas: [3] })).toBe(false)
  })
})

describe('I06 O robô e as voltas', () => {
  test('R1 (conferir): consertar o cartão da Debinha', () => {
    const item = at(6, 0)
    const debinha = ['frente', 'frente', 'frente', 'esquerda', 'frente', 'frente', 'frente']
    expect(check(item, { program: debinha })).toEqual({
      result: 'not_yet',
      feedback: 'Bateu na parede: ele virou para a esquerda dele.',
      summary: 'Programa de 7 cartões.',
      marks: ['parede', 'comando-4'],
    })
    const certo = debinha.map((command, index) => (index === 3 ? 'direita' : command))
    expect(check(item, { program: certo })).toMatchObject({
      result: 'passed',
      feedback: 'Era a direita DO ROBÔ. Agora ele chega!',
    })
    const longe = debinha.map((command, index) => (index === 6 ? 'direita' : command))
    expect(check(item, { program: longe.map((c, i) => (i === 3 ? 'direita' : c)) })).toMatchObject({
      feedback: 'Parou longe. Mude só o cartão que está trocado.',
      marks: ['alvo'],
    })
    const bateDireita = ['direita', 'frente', 'frente', 'frente', 'frente', 'frente', 'frente']
    expect(check(item, { program: bateDireita })).toMatchObject({
      feedback: 'Bateu na parede. Siga o robô com o dedo.',
    })
    expect(valid(item, { program: ['frente'] })).toBe(false)
  })

  test('R2 (2 etapas): quantas repetições sobem a escada', () => {
    const item = at(6, 1)
    expect(check(item, { answer: 4 })).toMatchObject({
      result: 'passed',
      feedback: 'Cada repetição sobe um degrau. Quatro degraus!',
    })
    expect(check(item, { answer: 3 })).toMatchObject({
      feedback: 'Parou um degrau antes.',
      marks: ['alvo', 'carta-3'],
    })
    expect(check(item, { answer: 5 })).toMatchObject({
      feedback: 'Subiu demais: passou da bandeira.',
      marks: ['passou', 'carta-5'],
    })
    expect(check(item, { answer: 6 })).toMatchObject({
      feedback: 'Bateu no teto.',
      marks: ['parede', 'carta-6'],
    })
    expect(decides(item, {}, { answer: 4 })).toBe(true)
  })
})

describe('I07 Todas as combinações', () => {
  test('R1 (todos): números diferentes contam; o repetido é recusado; faltar mostra as fileiras', () => {
    const item = at(7, 0)
    expect(valid(item, { achados: ['14', '14'] })).toBe(false)
    expect(valid(item, { achados: ['11'] })).toBe(false)
    expect(valid(item, { achados: ['15'] })).toBe(false)
    expect(check(item, { achados: ['14', '41', '17', '71', '47', '74'] })).toMatchObject({
      result: 'passed',
      feedback: 'Seis números: cada carta vai duas vezes na frente.',
    })
    // Outra ordem de achar também vale.
    expect(check(item, { achados: ['74', '47', '71', '17', '41', '14'] })).toMatchObject({
      result: 'passed',
    })
    expect(check(item, { achados: ['14', '41'] })).toEqual({
      result: 'not_yet',
      feedback: 'Ainda falta. Para cada carta na frente, há dois números.',
      summary: '2 números.',
      marks: ['falta-1', 'falta-4', 'falta-7'],
    })
    expect(decides(item, { achados: ['14'] }, { achados: ['14', '41'] })).toBe(false)
    expect(
      decides(
        item,
        { achados: ['14', '41', '17', '71', '47'] },
        { achados: ['14', '41', '17', '71', '47', '74'] },
      ),
    ).toBe(true)
  })

  test('R2 (todos na árvore): 2 × 3 × 2 lanches', () => {
    const item = at(7, 1)
    expect(check(item, { answer: 12 })).toMatchObject({
      result: 'passed',
      feedback: 'Dois pães, cada um com 3 recheios, cada um com 2 sucos: 12 lanches.',
    })
    expect(check(item, { answer: 6, abertos: ['p0', 'p0-1'] })).toMatchObject({
      feedback: 'Esqueceu os sucos: cada lanche tem 2 jeitos.',
      marks: ['sucos', 'fechados', 'carta-6'],
    })
    expect(check(item, { answer: 10 })).toMatchObject({
      feedback: 'Faltam galhos: complete a árvore.',
      marks: ['fechados', 'carta-10'],
    })
    expect(valid(item, { abertos: exploradorCombinarArvore(2, 3) })).toBe(true)
    expect(valid(item, { abertos: ['p2'] })).toBe(false)
  })
})

describe('I08 A pesquisa da escola', () => {
  const casas = [0, 4, 2, 3, 1, 5, 4, 0, 4, 2, 5, 0, 4, 1]
  test('R1 (2 etapas): as fichas na tabela; depois, os totais', () => {
    const item = at(8, 0)
    expect(valid(item, { lugares: [1] })).toBe(false)
    expect(check(item, { lugares: casas.slice(0, 5), answer: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro ponha todas as fichas na tabela.',
    })
    expect(check(item, { lugares: casas, answer: 2 })).toMatchObject({
      result: 'passed',
      feedback: 'Banana 6, maçã 4: a banana ganhou por 2.',
    })
    expect(check(item, { lugares: casas, answer: 1 })).toEqual({
      result: 'not_yet',
      feedback: 'Na turma A a maçã ganha por 1. Some as duas turmas!',
      summary: 'Carta 1.',
      marks: ['totais', 'carta-1'],
    })
    expect(decides(item, { lugares: casas }, { lugares: casas, answer: 6 })).toBe(true)
  })

  test('R2 (2 etapas): em ordem, a do meio', () => {
    const item = at(8, 1)
    expect(check(item, { lugar: [0, 1, 2], ordem: false, answer: 5 })).toMatchObject({
      feedback: 'Ainda não está em ordem: a menor vem primeiro.',
      marks: ['ordem'],
    })
    expect(check(item, { lugar: [1, 2, 0], ordem: true, answer: 7 })).toMatchObject({
      result: 'passed',
      feedback: 'Em ordem: 5, 7, 12. A do meio mede 7.',
    })
    expect(check(item, { lugar: [1, 2, 0], ordem: true, answer: 5 })).toMatchObject({
      feedback: 'Cinco estava no meio antes de arrumar. Ponha em ordem primeiro!',
      marks: ['meio', 'carta-5'],
    })
    expect(valid(item, { lugar: [1, 1, null] })).toBe(false)
  })
})
