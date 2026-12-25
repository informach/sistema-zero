import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_V4_ACTIVITIES } from '../src/activity-games/catalog-explorador-v4'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  piorcasoGarante,
  piorcasoPrimeiraCerta,
  piorcasoPrimeiraErro,
  provarCachorros,
  provarDerruba,
  provarPatas,
  restoConta,
  unidadeEquilibra,
  unidadeLonge,
  unidadePrimeiraErro,
  V4_LOGICA,
} from '../src/activity-games/explorador/v4'
import { EXPLORADOR_AVANCADO_STOPS } from '../src/activity-games/explorador-avancado'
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
  const item = EXPLORADOR_V4_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const stateOf = (
  item: FaiscaCatalogRound,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: FaiscaCatalogRound, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
/** O brinquedo do cartão não é conferido pelo motor (só a carta): a lógica da mecânica, direto. */
const toy = (item: FaiscaCatalogRound, patch: Record<string, unknown>) => {
  const state = stateOf(item, patch)
  const logica = V4_LOGICA[item.config.mechanic as keyof typeof V4_LOGICA] as unknown as {
    evaluate: (c: unknown, s: unknown, p: unknown, st: unknown) => { result: string }
  }
  return logica.evaluate(item.config, item.solution, state.play, state)
}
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
/** O porquê da rodada: sem escolha pede, a errada devolve a fala dela e a certa passa. */
function expectPorque(
  item: FaiscaCatalogRound,
  feito: Record<string, unknown>,
  certo: number,
  pergunta: string,
  falas: readonly string[],
) {
  expect(check(item, { ...feito, porque: null })).toMatchObject({
    result: 'not_yet',
    feedback: pergunta,
    marks: ['porque'],
  })
  for (const [i, fala] of falas.entries()) {
    const result = check(item, { ...feito, porque: i })
    if (i === certo) expect(result).toMatchObject({ result: 'passed', feedback: fala })
    else
      expect(result).toMatchObject({
        result: 'not_yet',
        feedback: fala,
        marks: ['porque', `porque-${i}`],
      })
  }
  expect(decides(item, { ...feito, porque: null }, { ...feito, porque: certo })).toBe(true)
}

describe('catálogo do Explorador Avançado, acampamento 4', () => {
  test('os jogos de três rodadas, iguais à trilha, com a terceira em cartão', () => {
    expect(EXPLORADOR_V4_ACTIVITIES.map((item) => item.number)).toEqual([13, 14, 15, 16])
    for (const activity of EXPLORADOR_V4_ACTIVITIES) {
      const stop = EXPLORADOR_AVANCADO_STOPS.find((item) => item.number === activity.number)
      expect(activity.title).toBe(stop?.title ?? '')
      expect(activity.skill).toBe(stop?.skill ?? '')
      expect(activity.home).toBe(stop?.home ?? '')
      expect(activity.island as number).toBe(stop?.island ?? 0)
      expect(mecanicasDaParada(activity.rounds, stop?.mechanic)).toBe(true)
      expect(passosDasRodadas(activity.rounds)).toEqual(['objeto', 'desenho', 'brinquedo'])
      expect(activity.rounds[2].config.card).toBeDefined()
      expect(activity.rounds[0].config.card).toBeUndefined()
      expect(activity.rounds[1].config.card).toBeUndefined()
    }
  })

  test('cada rodada é válida, sem erro editorial, e a solução não vaza para a criança', () => {
    for (const activity of EXPLORADOR_V4_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(item.prompt.length).toBeLessThanOrEqual(110)
        expect([1, 2, 3]).toContain(item.hints.length)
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
        for (const secret of ['"whys"', '"agree"', '"falas"', '"certo"', '"resposta"'])
          expect(learner).not.toContain(secret)
      }
  })

  test('o cartão: a certa passa e a errada devolve o porquê (e convida a testar)', () => {
    const cases = [
      [13, 1, 2, 'Com 8 dá 4 e 4: nenhuma tem 5.'],
      [15, 2, 4, '12 são dois grupos inteiros.'],
      [16, 2, 3, '2 de 200 g são 400 g: faltam 200.'],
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
      const card = item.solution.card
      if (!card) throw new Error('sem cartão')
      const broken = { ...item.solution, card: { ...card, answer: (card.answer + 1) % 5 } }
      expect(faiscaGameSolutionIssue(item.config, broken)).toBe(
        'A alternativa certa do cartão não corresponde ao brinquedo.',
      )
    }
  })
})

describe('V13 O pior caso das caixas', () => {
  test('R1: a placa primeiro; “Vale sempre” devolve o engano e “Não vale” só libera', () => {
    const item = at(13, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, {})).toMatchObject({
      result: 'not_yet',
      feedback: 'Primeiro diga: vale sempre ou não vale?',
    })
    expect(valid(item, { caixas: [1, 0, 0, 0, 0] })).toBe(false)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Espalhe 10 sem deixar 3 numa caixa.',
    })
    expect(
      faiscaGameSolutionIssue(item.config, { ...item.solution, agree: undefined } as never),
    ).toBe('Falta o porquê de “Vale sempre”.')
  })

  test('R1: o Azar espalha 10 (2 em cada) e a 11ª garante; o porquê fecha', () => {
    const item = at(13, 0)
    expect(valid(item, { veredito: 'errado', caixas: [3, 0, 0, 0, 0] })).toBe(false)
    expect(valid(item, { veredito: 'errado', caixas: [2, 2, 2, 2, 2] })).toBe(true)
    expect(check(item, { veredito: 'errado', caixas: [2, 2, 2, 2, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ponha a 11ª em qualquer caixa.',
      marks: ['monte'],
    })
    const onze = { veredito: 'certo', caixas: [2, 2, 2, 3, 2] }
    expect(valid(item, onze)).toBe(true)
    expect(valid(item, { veredito: 'certo', caixas: [3, 3, 2, 2, 1] })).toBe(false)
    expect(decides(item, { veredito: 'certo', caixas: [2, 2, 2, 2, 2] }, onze)).toBe(true)
    expect(
      decides(
        item,
        { veredito: 'certo', caixas: [2, 2, 1, 0, 0] },
        { veredito: 'certo', caixas: [2, 2, 2, 0, 0] },
      ),
    ).toBe(false)
    expectPorque(item, onze, 1, 'Por que 11 garante?', [
      'Com 13 caixas, 11 não garantiria. Conte o pior caso.',
      'Cinco caixas com 2 são 10. A 11ª faz 3 em alguma!',
      'Ponha onde quiser: qualquer caixa fica com 3.',
    ])
  })

  test('R2: encher o pior caso, a carta da 1ª etapa (pública) e a final (16)', () => {
    const item = at(13, 1)
    if (item.config.mechanic !== 'piorcaso') throw new Error('mecânica')
    expect(piorcasoPrimeiraCerta(item.config)).toBe(19)
    expect(piorcasoGarante(3, 6)).toBe(16)
    expect(piorcasoPrimeiraErro(item.config, 19)).toBeNull()
    expect(piorcasoPrimeiraErro(item.config, 24)).toMatchObject({ marca: 'fantasma' })
    expect(check(item, { cheias: 3 })).toMatchObject({ feedback: 'Toque em Encher o pior caso.' })
    expect(check(item, { cheias: 6, primeira: 18 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com 18 ainda dá para ter 3 em cada. Falta uma.',
      marks: ['pisca', 'carta-18'],
    })
    expect(check(item, { cheias: 6, primeira: 10 })).toMatchObject({ feedback: 'Somou 6 e 4.' })
    const etapa = { cheias: 6, primeira: 19 }
    expect(check(item, { ...etapa, resposta: 16 })).toMatchObject({
      result: 'passed',
      feedback: 'Três caixas com 5 são 15. Mais uma: 16. É sempre o pior caso mais um!',
    })
    expect(check(item, { ...etapa, resposta: 15 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com 15 ainda dá 5 em cada.',
      marks: ['pisca', 'carta-15'],
    })
    expect(check(item, { ...etapa, resposta: 18 })).toMatchObject({
      feedback: '18 seria 6 em cada.',
      marks: ['fantasma', 'carta-18'],
    })
    expect(check(item, { ...etapa, resposta: 9 })).toMatchObject({ feedback: 'Somou 3 e 6.' })
    expect(decides(item, etapa, { ...etapa, resposta: 15 })).toBe(true)
    expect(decides(item, { cheias: 6 }, etapa)).toBe(false)
    expect(valid(item, { cheias: 7 })).toBe(false)
    expect(valid(item, { cheias: 6, primeira: 20 })).toBe(false)
    expect(faiscaGameSolutionIssue(item.config, { ...item.solution, resposta: 15 } as never)).toBe(
      'A resposta não é a do pior caso mais um.',
    )
  })

  test('o brinquedo: o Azar faz 4 e 4; a 9ª faz 5', () => {
    const item = at(13, 2)
    expect(valid(item, { caixas: [5, 0] })).toBe(false)
    expect(valid(item, { caixas: [5, 4] })).toBe(true)
    expect(toy(item, { caixas: [4, 4] })).toMatchObject({ result: 'not_yet' })
    expect(toy(item, { caixas: [5, 4] })).toMatchObject({ result: 'passed' })
  })
})

describe('V14 Pistas que se provam', () => {
  test('R3: ímpar mais ímpar é sempre par', () => {
    const item = at(14, 2)
    const start = createFaiscaGameState(item.config)
    for (let a = 1; a < 20; a += 2) for (let b = 1; b < 20; b += 2) expect((a + b) % 2).toBe(0)
    expect(evaluateFaiscaGame(item.config, item.solution, { ...start, choice: 3 })).toMatchObject({
      result: 'passed',
    })
    expect(
      evaluateFaiscaGame(item.config, item.solution, { ...start, choice: 0 }).feedback,
    ).toContain('O 8 é par.')
  })

  test('R1: as patas do quintal; com 14, a tabela; cheia, o porquê', () => {
    const item = at(14, 0)
    if (item.config.mechanic !== 'provar') throw new Error('mecânica')
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(provarCachorros(item.config)).toBe(2)
    expect(provarPatas([true, false, false, false, false])).toBe(12)
    const vazio = [false, false, false, false, false, false]
    expect(check(item, { caes: [true, false, false, false, false] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Assim são 12 patas. Troque uma galinha por cachorro: +2 patas.',
      marks: ['patas'],
    })
    expect(check(item, { caes: [true, true, true, false, false] })).toMatchObject({
      feedback: 'Assim são 16 patas. Troque um cachorro por galinha: −2 patas.',
      marks: ['patas'],
    })
    const dois = [false, true, false, true, false]
    expect(check(item, { caes: dois, visto: vazio })).toMatchObject({
      result: 'not_yet',
      feedback:
        'Isso: 2 cachorros e 3 galinhas dão 14. Só esse dá 14? Toque em cada número de patas.',
      marks: ['tabela'],
    })
    expect(
      check(item, { caes: dois, visto: [true, false, false, false, false, false] }),
    ).toMatchObject({
      feedback: 'Toque em cada número de patas da tabela.',
      marks: ['tabela'],
    })
    expect(
      valid(item, {
        caes: [true, false, false, false, false],
        visto: [true, false, false, false, false, false],
      }),
    ).toBe(false)
    const quase = [true, true, true, true, true, false]
    const cheia = [true, true, true, true, true, true]
    expect(decides(item, { caes: dois, visto: quase }, { caes: dois, visto: cheia })).toBe(true)
    expect(decides(item, { caes: dois, visto: vazio }, { caes: dois, visto: quase })).toBe(false)
    expectPorque(item, { caes: dois, visto: cheia }, 2, 'Por que só 2 cachorros dá 14?', [
      'Achar primeiro não prova. A tabela prova.',
      'Todas as linhas dão número par. Só uma dá 14.',
      '10, 12, 14, 16…: de 2 em 2. Só 2 cachorros dá 14.',
    ])
  })

  test('R2: a placa; círculo e triângulo listrado não derrubam; o triângulo liso derruba', () => {
    const item = at(14, 1)
    if (item.config.mechanic !== 'provar') throw new Error('mecânica')
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect([0, 1, 6].map((i) => provarDerruba(item.config as never, i))).toEqual([
      false,
      false,
      true,
    ])
    expect(check(item, {})).toMatchObject({ feedback: 'Primeiro diga: vale sempre ou não vale?' })
    expect(valid(item, { virados: [0] })).toBe(false)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Vire os cartões e procure.',
    })
    expect(check(item, { veredito: 'errado', virados: [0, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Vire os cartões. Procure um triângulo que não é listrado.',
    })
    expect(
      decides(
        item,
        { veredito: 'errado', virados: [0, 1] },
        { veredito: 'errado', virados: [0, 1, 3] },
      ),
    ).toBe(false)
    expect(
      decides(
        item,
        { veredito: 'errado', virados: [0, 1] },
        { veredito: 'errado', virados: [0, 1, 6] },
      ),
    ).toBe(true)
    expect(valid(item, { veredito: 'errado', virados: [1, 1] })).toBe(false)
    expectPorque(
      item,
      { veredito: 'certo', virados: [2, 6] },
      1,
      'O que mostra que a Debinha errou?',
      [
        'Não precisa: um só já derruba o “todo”.',
        'Um caso derruba o “todo”. Não precisa que todos sejam lisos!',
        'A frase fala de triângulos. Círculo não importa.',
      ],
    )
    expect(
      faiscaGameSolutionIssue(item.config, { ...item.solution, porque: undefined } as never),
    ).toBe('O porquê precisa estar na config e na solução.')
  })

  test('o brinquedo das idades: 4 e 8 somam 12', () => {
    const item = rodadaAntiga('a14.3')
    expect(toy(item, { novo: 3 })).toMatchObject({ result: 'not_yet' })
    expect(toy(item, { novo: 4 })).toMatchObject({ result: 'passed' })
    expect(valid(item, { novo: 7 })).toBe(false)
  })
})

describe('V15 O resto que não pode', () => {
  test('R1: a placa; as soltas viram o 5º prato; a carta e o porquê', () => {
    const item = at(15, 0)
    if (item.config.mechanic !== 'resto') throw new Error('mecânica')
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(restoConta(item.config)).toEqual({ pratos: 5, sobram: 0 })
    expect(check(item, {})).toMatchObject({ feedback: 'Primeiro diga: está certo ou não está?' })
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Será? Olhe as 3 que sobraram.',
      marks: ['soltas'],
    })
    expect(valid(item, { quinto: true })).toBe(false)
    expect(valid(item, { veredito: 'errado', escolha: 0 })).toBe(false)
    const prato = { veredito: 'errado', quinto: true }
    expect(check(item, prato)).toMatchObject({ feedback: 'Quantos pratos e quantas sobram?' })
    expect(check(item, { ...prato, escolha: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Essa é a conta do Dedé. As 3 soltas já viraram um prato.',
      marks: ['prato', 'carta-1'],
    })
    expect(check(item, { ...prato, escolha: 2 })).toMatchObject({
      feedback: 'Olhe: depois do 5º prato, não sobrou nenhuma bala.',
    })
    expect(check(item, { ...prato, escolha: 3 })).toMatchObject({
      feedback: '6 soltas fazem mais 2 pratos.',
    })
    expect(decides(item, prato, { ...prato, escolha: 3 })).toBe(true)
    expectPorque(item, { ...prato, escolha: 0 }, 0, 'Por que não podiam sobrar 3?', [
      'Sobrou um prato inteiro! 5 pratos e nada sobra.',
      'Com grupos de 10, sobrar 3 pode.',
      'Ele contou certo. Faltou fazer mais um prato.',
    ])
    expect(faiscaGameSolutionIssue(item.config, { ...item.solution, resposta: 1 } as never)).toBe(
      'A carta certa não é a conta das balas.',
    )
  })

  test('R2: o álbum dos restos de 5; “Achei todos” antes da hora; repetido recusado', () => {
    const item = at(15, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(check(item, { album: [2, 0], acheiTodos: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ainda falta resto: mude o total de um em um.',
      marks: ['faltam'],
    })
    expect(decides(item, { acheiTodos: 0 }, { acheiTodos: 1 })).toBe(true)
    expect(decides(item, { album: [2, 0, 1] }, { album: [2, 0, 1, 3] })).toBe(false)
    expect(decides(item, { album: [2, 0, 1, 3] }, { album: [2, 0, 1, 3, 4] })).toBe(true)
    expect(valid(item, { album: [2, 2] })).toBe(false)
    expect(valid(item, { album: [5] })).toBe(false)
    expect(valid(item, { total: 25 })).toBe(false)
    expect(valid(item, { total: 9 })).toBe(false)
    expectPorque(item, { total: 14, album: [2, 3, 4, 0, 1] }, 2, 'Por que nunca sobra 5?', [
      'Com grupos de 4 também nunca sobra 4, e 4 é par.',
      'Teste o quanto quiser: com 5 soltas sempre sai mais um grupo.',
      'Restos 0, 1, 2, 3 e 4. O 5 vira grupo: nunca sobra!',
    ])
  })

  test('o brinquedo: só o 5 não forma grupo de 6', () => {
    const item = at(15, 2)
    expect(toy(item, { toque: 7 })).toMatchObject({ result: 'not_yet' })
    expect(toy(item, { toque: 5 })).toMatchObject({ result: 'passed' })
    expect(valid(item, { toque: 4 })).toBe(false)
  })
})

describe('V16 Unidade grande, número pequeno', () => {
  test('R1: medir com os dois blocos; a 1ª etapa (pública) e a outra fita (20)', () => {
    const item = at(16, 0)
    if (item.config.mechanic !== 'unidade') throw new Error('mecânica')
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    expect(unidadeLonge(item.config)).toBe(20)
    expect(unidadePrimeiraErro(item.config, 2)).toBeNull()
    expect(unidadePrimeiraErro(item.config, 18)).toMatchObject({ marca: 'ambos' })
    expect(check(item, { medP: true })).toMatchObject({
      feedback: 'Toque em Medir com pequenos e em Medir com grandes.',
    })
    expect(valid(item, { medP: true, primeira: 2 })).toBe(false)
    const medido = { medP: true, medG: true }
    expect(check(item, { ...medido, primeira: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: '6 são os grandes da fita.',
      marks: ['grandes', 'carta-6'],
    })
    expect(check(item, { ...medido, primeira: 12 })).toMatchObject({
      marks: ['pequenos', 'carta-12'],
    })
    const etapa = { ...medido, primeira: 2 }
    expect(check(item, etapa)).toMatchObject({ feedback: 'Quantos pequenos?' })
    expect(check(item, { ...etapa, resposta: 20 })).toMatchObject({
      result: 'passed',
      feedback: '1 grande = 2 pequenos. 10 grandes = 20 pequenos, para qualquer fita!',
    })
    expect(check(item, { ...etapa, resposta: 10 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com bloco pequeno o número fica maior.',
      marks: ['carta-10'],
    })
    expect(check(item, { ...etapa, resposta: 5 })).toMatchObject({
      feedback: '5 seria com um bloco maior ainda.',
    })
    expect(check(item, { ...etapa, resposta: 12 })).toMatchObject({
      feedback: 'Essa é a outra fita.',
    })
    expect(decides(item, etapa, { ...etapa, resposta: 12 })).toBe(true)
    expect(decides(item, medido, etapa)).toBe(false)
    expect(faiscaGameSolutionIssue(item.config, { ...item.solution, resposta: 12 } as never)).toBe(
      'A resposta não é a outra fita em pequenos.',
    )
  })

  test('R2: a placa; despejar as 5 canecas derruba a frase; o porquê', () => {
    const item = at(16, 1)
    expect(check(item, {})).toMatchObject({ feedback: 'Primeiro diga: está certo ou não está?' })
    expect(valid(item, { despejadas: [0] })).toBe(false)
    expect(decides(item, {}, { veredito: 'certo' })).toBe(true)
    expect(decides(item, {}, { veredito: 'errado' })).toBe(false)
    expect(check(item, { veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Agora mostre: despeje as canecas em copinhos.',
    })
    expect(check(item, { veredito: 'errado', despejadas: [0, 1] })).toMatchObject({
      feedback: 'Para comparar, meça as duas com o mesmo copinho.',
      marks: ['canecas'],
    })
    expect(
      decides(
        item,
        { veredito: 'errado', despejadas: [0, 1, 2, 3] },
        { veredito: 'errado', despejadas: [0, 1, 2, 3, 4] },
      ),
    ).toBe(true)
    expect(
      decides(
        item,
        { veredito: 'errado', despejadas: [0, 1] },
        { veredito: 'errado', despejadas: [0, 1, 2] },
      ),
    ).toBe(false)
    expect(valid(item, { veredito: 'errado', despejadas: [1, 1] })).toBe(false)
    expect(valid(item, { veredito: 'errado', despejadas: [5] })).toBe(false)
    expectPorque(
      item,
      { veredito: 'errado', despejadas: [4, 3, 2, 1, 0] },
      1,
      'Por que a B é maior, se levou menos medidas?',
      [
        'É menor, mas as canecas são maiores.',
        '8 copinhos contra 15: a B é maior. Medida grande, número pequeno!',
        'Altura não basta: compare com o mesmo copinho.',
      ],
    )
  })

  test('o brinquedo da balança: 3 pesos de 200 g equilibram 600 g', () => {
    const item = at(16, 2)
    if (item.config.mechanic !== 'unidade') throw new Error('mecânica')
    expect(unidadeEquilibra(item.config)).toBe(3)
    expect(toy(item, { n: 2 })).toMatchObject({ result: 'not_yet' })
    expect(toy(item, { n: 3 })).toMatchObject({ result: 'passed' })
    expect(valid(item, { n: 5 })).toBe(true)
    expect(valid(item, { n: 6 })).toBe(false)
  })
})
