import { describe, expect, test } from 'bun:test'
import type { FaiscaCatalogRound } from '../src/activity-games/catalog'
import { EXPLORADOR_I4_ACTIVITIES } from '../src/activity-games/catalog-explorador-i4'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import {
  certezaAzar,
  cofrePistas,
  cofrePode,
  I4_LOGICA,
  quiloChave,
  quiloJeitos,
} from '../src/activity-games/explorador/i4'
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
  const item = EXPLORADOR_I4_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
/** O brinquedo do cartão não é conferido pelo motor (só a carta): a lógica da mecânica, direto. */
const toy = (item: FaiscaCatalogRound, patch: Record<string, unknown>) => {
  const state = stateOf(item, patch)
  const logica = I4_LOGICA[item.config.mechanic as keyof typeof I4_LOGICA] as unknown as {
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

describe('catálogo do Explorador Intermediário, acampamento 4', () => {
  test('quatro jogos de três rodadas, iguais à trilha, com a terceira em cartão', () => {
    expect(EXPLORADOR_I4_ACTIVITIES.map((item) => item.number)).toEqual([13, 14, 15, 16])
    for (const activity of EXPLORADOR_I4_ACTIVITIES) {
      const stop = EXPLORADOR_INTERMEDIARIO_STOPS.find((item) => item.number === activity.number)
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
    for (const activity of EXPLORADOR_I4_ACTIVITIES)
      for (const item of activity.rounds) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(item.prompt.split(/\s+/).length).toBeLessThanOrEqual(22)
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
        for (const secret of ['whys', 'porques', 'seConcordar', 'outroCaminho', 'palavraErrada'])
          expect(learner).not.toContain(secret)
        expect(learner).not.toContain('"resposta":')
      }
  })

  test('o cartão: a certa passa e a errada devolve o porquê (e convida a testar)', () => {
    const cases = [
      [13, 1, 0, 'Com 15, cada caixa pode ficar com 3.'],
      [14, 2, 3, 'Fez 300 menos 140.'],
      [15, 1, 0, 'Sete vans levam 70: ficam 5 de fora!'],
      [16, 1, 2, 'Três copos são 750: falta um.'],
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
    for (const number of [13, 14, 15, 16]) {
      const item = at(number, 2)
      const card = item.solution.card
      if (!card) throw new Error('sem cartão')
      const broken = { ...item.solution, card: { ...card, answer: (card.answer + 1) % 5 } }
      expect(faiscaGameSolutionIssue(item.config, broken)).toBe(
        'A alternativa certa do cartão não corresponde ao brinquedo.',
      )
    }
  })

  test('erros editoriais: cartão fora da R3, R3 sem cartão, solução que não fecha', () => {
    const r1 = at(13, 0).config
    const r3 = at(13, 2).config
    expect(FaiscaGameConfigSchema.safeParse({ ...r1, card: r3.card }).success).toBe(false)
    expect(FaiscaGameConfigSchema.safeParse({ ...r3, card: undefined }).success).toBe(false)
    expect(faiscaGameSolutionIssue(r1, { ...at(13, 0).solution, resposta: 7 } as never)).toBe(
      'A resposta não é a do pior caso.',
    )
    const cofre = at(14, 0)
    expect(
      FaiscaGameConfigSchema.safeParse({
        ...cofre.config,
        pistas: [{ tipo: 'soma', termos: [1, 1], total: 12 }],
      }).success,
    ).toBe(false)
    expect(
      faiscaGameSolutionIssue(cofre.config, { ...cofre.solution, valores: [6, 6] } as never),
    ).toBe('Os valores não fecham as pistas.')
    const regra = at(14, 1)
    expect(FaiscaGameConfigSchema.safeParse({ ...regra.config, foco: 3 }).success).toBe(false)
    const quilo = at(16, 0)
    expect(
      FaiscaGameConfigSchema.safeParse({ ...quilo.config, pesos: [500, 300, 200] }).success,
    ).toBe(false)
    const agrupar = at(15, 1)
    expect(
      faiscaGameSolutionIssue(agrupar.config, { ...agrupar.solution, palavra: 'sobram' } as never),
    ).toBe('Sobram ou faltam não confere.')
  })
})

describe('I13 Certeza com azar', () => {
  test('R1: com azar saem as vermelhas e as verdes; 8 é certeza, 7 não, 9 é demais', () => {
    const item = at(13, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    if (item.config.mechanic !== 'certeza') throw new Error('mecânica')
    expect(certezaAzar(item.config)).toEqual([
      'vermelha',
      'vermelha',
      'vermelha',
      'vermelha',
      'verde',
      'verde',
      'azul',
      'azul',
      'azul',
    ])
    expect(check(item, { n: 8, azar: true })).toMatchObject({
      result: 'passed',
      feedback: 'Com azar saem 4 vermelhas e 2 verdes. A 7ª e a 8ª são azuis!',
    })
    expect(check(item, { n: 7 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com azar, ainda não vieram duas azuis.',
      marks: ['azuis'],
    })
    expect(check(item, { n: 3 })).toMatchObject({ result: 'not_yet', marks: ['azuis'] })
    expect(check(item, { n: 9 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Deu certo, mas dá com menos.',
      marks: ['extra'],
    })
    expect(valid(item, { n: 10 })).toBe(false)
  })

  test('R2: 9 bolas espalhadas (3, 3, 3); a carta 10 passa e as outras dizem o porquê', () => {
    const item = at(13, 1)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    const cheio = { caixas: [3, 3, 3] }
    expect(check(item, { ...cheio, resposta: 10 })).toMatchObject({
      result: 'passed',
      feedback: 'Com 9 dá para espalhar 3 em cada. A 10ª sempre faz uma caixa com 4.',
    })
    expect(check(item, { ...cheio, resposta: 9 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Com 9, cada caixa pode ficar com 3.',
      marks: ['caixas', 'carta-9'],
    })
    expect(check(item, { ...cheio, resposta: 12 })).toMatchObject({
      feedback: 'Doze é cada caixa com 4: dá com menos.',
    })
    expect(check(item, { ...cheio, resposta: 4 })).toMatchObject({
      feedback: 'Quatro bolas podem se espalhar: nenhuma caixa fica com 4.',
    })
    expect(decides(item, cheio, { ...cheio, resposta: 9 })).toBe(true)
    expect(decides(item, cheio, { caixas: [3, 3, 2] })).toBe(false)
    expect(valid(item, { caixas: [4, 3, 2] })).toBe(false)
  })

  test('o brinquedo: 15 espalhadas e mais uma fazem uma caixa com 4', () => {
    const item = at(13, 2)
    expect(valid(item, { caixas: [4, 3, 3, 3, 3] })).toBe(true)
    expect(toy(item, { caixas: [3, 3, 3, 3, 3] })).toMatchObject({ result: 'not_yet' })
    expect(toy(item, { caixas: [4, 3, 3, 3, 3] })).toMatchObject({ result: 'passed' })
  })
})

describe('I14 O cofre das pistas', () => {
  test('R1: as pistas acendem ao vivo; 8 e 4 passa; 6 e 6 explica a diferença', () => {
    const item = at(14, 0)
    if (item.config.mechanic !== 'cofre') throw new Error('mecânica')
    expect(cofrePistas(item.config, [6, 6])).toEqual([true, false])
    expect(faiscaGameHasCheckButton(item.config)).toBe(true)
    expect(check(item, { valores: [8, 4] })).toMatchObject({
      result: 'passed',
      feedback: 'As duas pistas acendem: estrela 8, lua 4.',
    })
    expect(check(item, { valores: [6, 6] })).toMatchObject({
      result: 'not_yet',
      feedback: 'A primeira pista acende, a segunda não: a estrela precisa de 4 a mais.',
      marks: ['pista-1'],
    })
    expect(check(item, { valores: [7, 3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Uma pista está vermelha: confira essa.',
      marks: ['pista-0'],
    })
    expect(valid(item, { valores: [9, 4] })).toBe(false)
  })

  test('R2: separar pela regra “todo”; separado certo, a Debinha; “Está certo” erra, “Não está” passa', () => {
    const item = at(14, 1)
    if (item.config.mechanic !== 'cofre') throw new Error('mecânica')
    expect([0, 1, 2, 3, 4].map((i) => cofrePode(item.config as never, i))).toEqual([
      true,
      true,
      true,
      false,
      true,
    ])
    const certo = ['pode', 'pode', 'pode', 'nao', 'pode']
    expect(check(item, { onde: ['pode', null, 'pode', 'nao', 'pode'] })).toMatchObject({
      feedback: 'Ponha todos os cartões numa caixa.',
    })
    expect(check(item, { onde: ['pode', 'nao', 'pode', 'pode', 'pode'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'A regra não proíbe círculo listrado. Ela só manda triângulo ser listrado.',
      marks: ['cartao-1', 'cartao-3'],
    })
    expect(check(item, { onde: ['pode', 'pode', 'pode', 'pode', 'pode'] })).toMatchObject({
      feedback: 'Triângulo precisa ser listrado. Esse é liso: não pode.',
      marks: ['cartao-3'],
    })
    expect(check(item, { onde: certo })).toMatchObject({
      result: 'not_yet',
      feedback:
        'Separou certo! A Debinha pegou um cartão da caixa e diz: este cartão é listrado, então é triangular. Está certo?',
      marks: ['placa', 'cartao-1'],
    })
    expect(check(item, { onde: certo, veredito: 'certo' })).toMatchObject({
      result: 'not_yet',
      feedback: 'Olhe a caixa: tem um listrado que não é triângulo.',
      marks: ['cartao-1', 'placa'],
    })
    expect(check(item, { onde: certo, veredito: 'errado' })).toMatchObject({
      result: 'passed',
      feedback: 'Listrado pode ser círculo. A regra só fala dos triângulos!',
    })
    expect(decides(item, { onde: certo }, { onde: certo, veredito: 'certo' })).toBe(true)
    expect(
      decides(item, { onde: certo, veredito: 'certo' }, { onde: certo, veredito: 'errado' }),
    ).toBe(true)
    expect(decides(item, { onde: [] }, { onde: certo })).toBe(false)
  })

  test('o brinquedo: de 10 em 10, triângulo 100 e bola 40 acendem as duas pistas', () => {
    const item = at(14, 2)
    if (item.config.mechanic !== 'cofre') throw new Error('mecânica')
    expect(createFaiscaGameState(item.config).play).toMatchObject({ valores: [50, 50] })
    expect(cofrePistas(item.config, [100, 50])).toEqual([true, false])
    expect(toy(item, { valores: [100, 40] })).toMatchObject({ result: 'passed' })
    expect(valid(item, { valores: [105, 40] })).toBe(false)
  })
})

describe('I15 Agrupar e repartir', () => {
  test('R1: 29 biscoitos em pratos de 6; a carta 4 passa e as outras mostram o porquê', () => {
    const item = at(15, 0)
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    const mesa = { abertas: [0, 1, 2], soltos: true, pratos: [6, 6, 6, 6, 5, 0] }
    expect(valid(item, mesa)).toBe(true)
    expect(valid(item, { pratos: [6, 0, 0, 0, 0, 0] })).toBe(false)
    expect(check(item, { ...mesa, resposta: 4 })).toMatchObject({
      result: 'passed',
      feedback: '29 biscoitos: 4 pratos cheios e sobram 5.',
    })
    expect(check(item, { ...mesa, resposta: 5 })).toMatchObject({
      feedback: 'O quinto prato fica com 5: não está cheio.',
      marks: ['parcial', 'carta-5'],
    })
    expect(check(item, { ...mesa, resposta: 29 })).toMatchObject({
      feedback: 'Vinte e nove são todos os biscoitos.',
      marks: ['contador', 'carta-29'],
    })
    expect(check(item, { ...mesa, resposta: 24 })).toMatchObject({ marks: ['cheios', 'carta-24'] })
    expect(decides(item, mesa, { ...mesa, resposta: 24 })).toBe(true)
    expect(check(item, {})).toMatchObject({ feedback: 'Primeiro abra as caixas e conte tudo.' })
  })

  test('R2: “Faltam” e 2 passa; as duas partes são precisas; o número errado explica antes', () => {
    const item = at(15, 1)
    expect(check(item, { palavra: 'faltam', resposta: 2 })).toMatchObject({
      result: 'passed',
      feedback: '48 cadeiras para 50 crianças: faltam 2.',
    })
    expect(check(item, { palavra: 'sobram', resposta: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: '48 é menos que 50: faltam!',
      marks: ['comparar', 'palavra'],
    })
    expect(check(item, { palavra: 'sobram', resposta: 48 })).toMatchObject({
      feedback: 'Quarenta e oito são as cadeiras.',
      marks: ['comparar', 'carta-48'],
    })
    expect(check(item, { palavra: 'faltam', resposta: 8 })).toMatchObject({
      feedback: 'Oito é uma fileira.',
      marks: ['fila', 'carta-8'],
    })
    expect(check(item, { palavra: 'faltam', resposta: 58 })).toMatchObject({
      feedback: 'Somou em vez de comparar.',
    })
    expect(decides(item, {}, { palavra: 'faltam' })).toBe(false)
    expect(decides(item, {}, { resposta: 2 })).toBe(false)
    expect(decides(item, { resposta: 2 }, { resposta: 2, palavra: 'faltam' })).toBe(true)
    expect(decides(item, { palavra: 'faltam' }, { palavra: 'faltam', resposta: 2 })).toBe(true)
  })

  test('o brinquedo: 75 alunos, oito vans levam todos', () => {
    const item = at(15, 2)
    expect(toy(item, { vans: 7 })).toMatchObject({ result: 'not_yet' })
    expect(toy(item, { vans: 8 })).toMatchObject({ result: 'passed' })
    expect(valid(item, { vans: 9 })).toBe(false)
  })
})

describe('I16 Um quilo de muitos jeitos', () => {
  test('R1: dois jeitos diferentes de 1000 g passam; o repetido não conta', () => {
    const item = at(16, 0)
    if (item.config.mechanic !== 'quilo') throw new Error('mecânica')
    expect(faiscaGameHasCheckButton(item.config)).toBe(false)
    const jeitos = quiloJeitos(item.config)
    expect(jeitos.has('500 + 500')).toBe(true)
    expect(jeitos.has('200 + 200 + 200 + 100 + 100 + 100 + 100')).toBe(true)
    expect(quiloChave([100, 500, 200, 200])).toBe('500 + 200 + 200 + 100')
    const dois = { achados: ['500 + 500', '500 + 200 + 200 + 100'] }
    expect(check(item, dois)).toMatchObject({
      result: 'passed',
      feedback: 'Dois jeitos de fazer 1000 gramas: um quilo!',
    })
    expect(
      check(item, {
        achados: ['200 + 200 + 200 + 100 + 100 + 100 + 100', '500 + 200 + 100 + 100 + 100'],
      }),
    ).toMatchObject({ result: 'passed' })
    expect(valid(item, { achados: ['500 + 500', '500 + 500'] })).toBe(false)
    expect(valid(item, { achados: ['500 + 400 + 100'] })).toBe(false)
    expect(check(item, { achados: ['500 + 500'], prato: [0, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Esse jeito você já achou. Ache outro jeito.',
      marks: ['achado-0'],
    })
    expect(check(item, { prato: [0] })).toMatchObject({
      feedback: 'Falta peso: o quilo ainda desce.',
      marks: ['falta'],
    })
    expect(check(item, { prato: [0, 1, 2] })).toMatchObject({
      feedback: 'Passou de 1000 gramas.',
      marks: ['passou'],
    })
    expect(check(item, { prato: [0, 1] })).toMatchObject({
      result: 'not_yet',
      feedback: '500 + 500 faz 1000 gramas! Ache outro jeito.',
    })
    expect(decides(item, { achados: ['500 + 500'] }, dois)).toBe(true)
    expect(decides(item, {}, { achados: ['500 + 500'] })).toBe(false)
  })

  test('R2: de 650 até 1000; passar pelo 700 muda a fala; passar de 1000 rasga', () => {
    const item = at(16, 1)
    expect(check(item, { pilha: [50, 200, 100] })).toMatchObject({
      result: 'passed',
      feedback: 'Cinquenta até 700, trezentos até 1000: cabem 350 gramas.',
    })
    expect(check(item, { pilha: [200, 100, 50] })).toMatchObject({
      result: 'passed',
      feedback: 'De 650 até 1000: cabem 350 gramas.',
    })
    expect(check(item, { pilha: [50, 200, 200] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Passou de 1 quilo: a sacola rasga!',
      marks: ['rasga'],
    })
    expect(valid(item, { pilha: [50, 200, 200, 50] })).toBe(false)
    expect(valid(item, { pilha: [75] })).toBe(false)
    expect(decides(item, { pilha: [50, 200] }, { pilha: [50, 200, 100] })).toBe(true)
    expect(decides(item, { pilha: [50, 200] }, { pilha: [50, 200, 200] })).toBe(true)
    expect(decides(item, { pilha: [50] }, { pilha: [50, 200] })).toBe(false)
  })

  test('o brinquedo: quatro copos de 250 mL enchem a garrafa', () => {
    const item = at(16, 2)
    expect(toy(item, { copos: 3 })).toMatchObject({ result: 'not_yet' })
    expect(toy(item, { copos: 4 })).toMatchObject({ result: 'passed' })
    expect(valid(item, { copos: 5 })).toBe(false)
  })
})
