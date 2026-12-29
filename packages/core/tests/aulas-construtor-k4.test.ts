import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR_BASE } from '../src/activity-games/aulas-construtor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K4_AULAS } from '../src/activity-games/explorador/k4-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isAulaExploradorMechanic,
  isAulaFaiscaMechanic,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = K4_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
/** O porquê de um número errado numa lacuna: a fala exata e as marcas da lacuna. */
const porque = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
  fala: string,
  indice: number,
  extras: readonly string[] = [],
) =>
  expect(check(item, patch)).toEqual({
    result: 'not_yet',
    feedback: fala,
    summary: expect.any(String),
    marks: ['lacuna', `lacuna-${indice}`, ...extras],
  })

const MECANICAS: Readonly<Record<number, string>> = {
  16: 'aula_con_aros',
  17: 'aula_con_codigo',
  18: 'aula_con_guardar',
  19: 'aula_con_trocas',
  20: 'aula_con_produtos',
}
/** A jogada que vence cada momento. */
const VENCE: Readonly<Record<string, Record<string, unknown>>> = {
  '16-1': { regiao: 1, registro: [10, 8, 21] },
  '16-2': { regiao: 1, registro: [22] },
  '17-1': { tirados: [6, 6], registro: [10, 5, 16] },
  '17-2': { registro: [8, 5, 18] },
  '18-1': { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 7] },
  '18-2': { caixas: [6, 6, 6, 6, 6, 6, 6, 5, 0], registro: [8] },
  '19-1': { trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 4006] },
  '19-2': { trocas: [1, 1, 1, 0], registro: [1757, 3005] },
  '20-1': { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 390] },
  '20-2': { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 408] },
}

describe('aulas do Construtor, grupo 4 (C16–C20)', () => {
  test('as cinco aulas têm os dois momentos, com as mecânicas e o tema do grupo', () => {
    expect(Object.keys(K4_AULAS).map(Number)).toEqual([16, 17, 18, 19, 20])
    for (const [aula, mechanic] of Object.entries(MECANICAS)) {
      const pair = K4_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_CONSTRUTOR_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        const config = item.config as Record<string, unknown>
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(isAulaFaiscaMechanic(item.config.mechanic)).toBe(false)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe('#b5470a')
        expect((config.plano as string[]).length).toBe(3)
      }
    }
  })

  test('cada momento é válido, sem erro editorial; o começo não passa e a jogada certa passa', () => {
    for (const [aula, pair] of Object.entries(K4_AULAS))
      for (const [index, item] of pair.entries()) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        const vence = VENCE[`${aula}-${index + 1}`] ?? {}
        expect(check(item, vence)).toMatchObject({
          result: 'passed',
          feedback: (item.solution as { explanation: string }).explanation,
        })
        expect(isFaiscaGameAnswered(config, stateOf(item, vence))).toBe(true)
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
        expect(learner).not.toContain('"registro"')
        expect(learner).not.toContain('"certo"')
        expect(learner).not.toContain('explanation')
      }
  })

  test('erros editoriais: números que não fecham, lacunas a mais, cartão', () => {
    const bad = [
      { mechanic: 'aula_con_aros', momento: 1, a: 3, b: 11, ab: 3, lacunas: [2] },
      { mechanic: 'aula_con_aros', momento: 1, a: 13, b: 11, ab: 3, lacunas: [2, 2] },
      { mechanic: 'aula_con_codigo', momento: 1, soltas: 6, total: 15, lacunas: [2, 1, 2] },
      { mechanic: 'aula_con_codigo', momento: 2, pistas: [15, 13], lacunas: [2, 2, 2] },
      { mechanic: 'aula_con_codigo', momento: 2, lacunas: [2, 2, 2] },
      { mechanic: 'aula_con_guardar', momento: 1, pecas: 30, cabe: 5, caixas: 8, lacunas: [1] },
      { mechanic: 'aula_con_guardar', momento: 1, pecas: 31, cabe: 5, caixas: 6, lacunas: [1] },
      { mechanic: 'aula_con_trocas', momento: 1, a: 1756, b: 4006, lacunas: [4, 4] },
      {
        mechanic: 'aula_con_produtos',
        momento: 1,
        largura: 26,
        altura: 15,
        cortesLargura: [
          [13, 13],
          [25, 1],
        ],
        cortesAltura: [
          [10, 5],
          [7, 8],
        ],
        prontas: [],
        lacunas: [3, 3, 3, 3, 3],
      },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const cartao = { ...momento(16, 1).config, card: { question: 'Quantos?', options: ['21'] } }
    expect(FaiscaGameConfigSchema.safeParse(cartao).success).toBe(false)
    const trocado: [AulaFaiscaMomento, number, number][] = [
      [momento(16, 1), 2, 24],
      [momento(17, 2), 2, 21],
      [momento(18, 2), 0, 7],
      [momento(19, 1), 4, 4016],
      [momento(20, 1), 4, 364],
    ]
    for (const [item, indice, valor] of trocado) {
      const solution = item.solution as unknown as { registro: { certo: number }[] }
      const registro = solution.registro.map((lacuna, i) =>
        i === indice ? { certo: valor } : lacuna,
      )
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, registro }),
        ),
      ).not.toBeNull()
    }
  })

  test('o kit do Inventor: previsão, depois o porquê, e passa com o porquê certo', () => {
    const previsao = { pergunta: 'O que acontece?', opcoes: ['Isto', 'Aquilo'] }
    const porqueConfig = { pergunta: 'Por quê?', itens: ['Porque A.', 'Porque B.', 'Porque C.'] }
    const porqueSolucao = { certo: 1, falas: ['Não é A.', 'Isso! É B.', 'Não é C.'] }
    for (const [aula, pair] of Object.entries(K4_AULAS))
      for (const [index, item] of pair.entries()) {
        const config = FaiscaGameConfigSchema.parse({
          ...item.config,
          previsao,
          porque: porqueConfig,
        })
        const solution = FaiscaGameSolutionSchema.parse({
          ...item.solution,
          previsao: 0,
          porque: porqueSolucao,
        })
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        const vence = VENCE[`${aula}-${index + 1}`] ?? {}
        const com = (patch: Record<string, unknown>) =>
          evaluateFaiscaGame(config, solution, {
            ...start,
            play: { ...start.play, ...vence, ...patch } as FaiscaGamePlay,
          })
        expect(com({})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
        expect(com({ previsao: 0 })).toMatchObject({
          result: 'not_yet',
          marks: ['porque', 'previsao-certa'],
        })
        expect(com({ previsao: 1, porque: 0 })).toMatchObject({
          feedback: 'Não é A.',
          marks: ['porque', 'porque-0', 'previsao-diferente'],
        })
        expect(com({ previsao: 1, porque: 1 })).toMatchObject({
          result: 'passed',
          feedback: 'Isso! É B.',
        })
      }
  })
})

describe('C16 · Os dois aros', () => {
  const m1 = momento(16, 1)
  const m2 = momento(16, 2)

  test('M1: o cartão vai para o meio; fora dele, o porquê', () => {
    expect(check(m1, {})).toMatchObject({
      result: 'not_yet',
      feedback: 'Onde ficam os 3 que usam os dois? Toque na região.',
    })
    for (const regiao of [0, 2])
      expect(check(m1, { regiao })).toMatchObject({
        result: 'not_yet',
        feedback: 'Quem usa os dois fica dentro dos dois aros.',
        marks: [`regiao-${regiao}`],
      })
    expect(check(m1, { regiao: 1 })).toMatchObject({
      feedback: 'Isso: os 3 ficam no meio. Quantos usam só A? 13 − 3.',
      marks: ['etapa-2'],
    })
  })

  test('M1: só A, só B e o total, com os porquês', () => {
    porque(m1, { regiao: 1, registro: [13] }, '13 conta também os 3 do meio. Só A é sem eles.', 0)
    porque(m1, { regiao: 1, registro: [9] }, 'Confira: 13 usam A; tire os 3 que estão no meio.', 0)
    expect(check(m1, { regiao: 1, registro: [10] })).toMatchObject({
      feedback: 'Isso: 10 só A. E só B? 11 − 3.',
      marks: ['etapa-2'],
    })
    porque(
      m1,
      { regiao: 1, registro: [10, 11] },
      '11 conta também os 3 do meio. Só B é sem eles.',
      1,
    )
    expect(check(m1, { regiao: 1, registro: [10, 8] })).toMatchObject({
      feedback: 'Isso: 8 só B. Agora todos: 10 + 3 + 8.',
      marks: ['etapa-3'],
    })
    porque(m1, { regiao: 1, registro: [10, 8, 24] }, 'Os 3 do meio foram contados duas vezes.', 2)
    porque(m1, { regiao: 1, registro: [10, 8, 18] }, 'Faltou o meio: os 3 que usam os dois.', 2)
    porque(m1, { regiao: 1, registro: [10, 8, 20] }, 'Some as três regiões: 10, 3 e 8.', 2)
  })

  test('M2: sem as lacunas do meio, direto ao total', () => {
    expect(check(m2, { regiao: 2 })).toMatchObject({
      feedback: 'Quem usa os dois fica dentro dos dois aros.',
    })
    expect(check(m2, { regiao: 1 })).toMatchObject({
      feedback: 'Isso: os 5 no meio. Quantos usam pelo menos um? Digite o total.',
      marks: ['etapa-3'],
    })
    porque(m2, { regiao: 1, registro: [27] }, 'Os 5 do meio foram contados duas vezes.', 0)
    porque(m2, { regiao: 1, registro: [17] }, 'Tirou o meio duas vezes.', 0)
    porque(m2, { regiao: 1, registro: [25] }, 'Conte cada região uma vez: só A, o meio e só B.', 0)
  })

  test('jogadas impossíveis e o que decide', () => {
    invalida(m1, { regiao: 0, registro: [10] })
    invalida(m1, { regiao: 1, registro: [null, 8] })
    invalida(m1, { regiao: 1, registro: [100] })
    invalida(m2, { regiao: 1, registro: [22, 1] })
    expect(decides(m1, {}, { regiao: 0 })).toBe(true)
    expect(decides(m1, { regiao: 1 }, { regiao: 1, registro: [10] })).toBe(true)
    expect(decides(m1, { regiao: 1, registro: [10] }, { regiao: 1, registro: [10] })).toBe(false)
  })
})

describe('C17 · O código dos símbolos', () => {
  const m1 = momento(17, 1)
  const m2 = momento(17, 2)

  test('M1: a balança; tirar dos dois lados abre o registro', () => {
    expect(check(m1, { tirados: [3, 3] })).toMatchObject({
      feedback: 'Tire 6 cubinhos dos dois lados, um de cada vez.',
    })
    expect(check(m1, { tirados: [4, 3] })).toMatchObject({
      feedback: 'A balança inclinou. Tire o mesmo do outro lado.',
      marks: ['prato-1'],
    })
    expect(check(m1, { tirados: [6, 6] })).toMatchObject({
      feedback: 'Tirou 6 dos dois lados. Complete o registro: 16 menos 6 é igual a quanto?',
      marks: ['etapa-1'],
    })
  })

  test('M1: 16 − 6, 10 ÷ 2 e a conferência, com os porquês', () => {
    const t = { tirados: [6, 6] }
    porque(
      m1,
      { ...t, registro: [22] },
      '22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.',
      0,
    )
    porque(
      m1,
      { ...t, registro: [6] },
      'Os 6 já saíram. Conte os cubinhos que ficaram do lado do 16.',
      0,
    )
    porque(m1, { ...t, registro: [9] }, 'Confira: conte os cubinhos que ficaram do lado do 16.', 0)
    expect(check(m1, { ...t, registro: [10] })).toMatchObject({
      feedback: 'Isso: 2 peças valem 10. Agora reparta: 10 dividido por 2.',
      marks: ['etapa-2'],
    })
    porque(m1, { ...t, registro: [10, 10] }, '10 é para as duas peças. Reparta o 10 nas duas.', 1)
    porque(
      m1,
      { ...t, registro: [10, 20] },
      '20 é 10 vezes 2. Repartir é dividir: 10 em 2 partes iguais.',
      1,
    )
    porque(m1, { ...t, registro: [10, 4] }, 'Duas peças de 4 dão 8, não 10.', 1)
    expect(check(m1, { ...t, registro: [10, 5] })).toMatchObject({
      feedback: '5 e 5 dá 10. Agora confira: as duas peças e mais 6 dão quanto?',
      marks: ['etapa-3'],
    })
    porque(m1, { ...t, registro: [10, 5, 10] }, '10 são só as duas peças. Some também o 6.', 2)
    porque(m1, { ...t, registro: [10, 5, 11] }, 'São duas peças de 5, e mais 6.', 2)
  })

  test('M2: a estrela, a lua e a pista 3', () => {
    porque(m2, { registro: [6] }, '6 mais 6 dá 12, não 16.', 0, ['pista-0'])
    expect(check(m2, { registro: [8] })).toMatchObject({
      feedback: '8 mais 8 dá 16! A estrela vale 8 em todas as pistas. E a lua?',
      marks: ['etapa-2'],
    })
    porque(m2, { registro: [8, 4] }, '8 mais 4 dá 12, não 13.', 1, ['pista-1'])
    expect(check(m2, { registro: [8, 5] })).toMatchObject({
      feedback: '8 mais 5 dá 13! A lua vale 5. Agora a pista 3, com os mesmos valores.',
      marks: ['etapa-3'],
    })
    porque(m2, { registro: [8, 5, 21] }, 'Use os mesmos valores das outras pistas.', 2, ['pista-2'])
    porque(m2, { registro: [8, 5, 13] }, 'São três símbolos: duas luas e uma estrela.', 2, [
      'pista-2',
    ])
  })

  test('jogadas impossíveis e o que decide', () => {
    invalida(m1, { tirados: [2, 0] })
    invalida(m1, { tirados: [3, 3], registro: [10] })
    invalida(m2, { tirados: [1, 1] })
    invalida(m2, { registro: [null, 5] })
    expect(decides(m1, { tirados: [6, 5] }, { tirados: [6, 6] })).toBe(true)
    expect(decides(m1, { tirados: [1, 0] }, { tirados: [1, 1] })).toBe(false)
    expect(decides(m2, {}, { registro: [8] })).toBe(true)
  })
})

describe('C18 · Guardar em caixas', () => {
  const m1 = momento(18, 1)
  const m2 = momento(18, 2)
  const seis = [5, 5, 5, 5, 5, 5, 0, 0]

  test('M1: 6 cheias pedem a sobra; a sobra vai para a 7ª; caixas 7', () => {
    expect(check(m1, { caixas: [5, 5, 0, 0, 0, 0, 0, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Guarde as 31 peças. Cabem 5 em cada caixa. Toque numa caixa para encher.',
    })
    expect(check(m1, { caixas: seis })).toMatchObject({
      feedback: '6 caixas cheias: 6 × 5 = 30. Quantas peças sobraram? Escreva no registro.',
      marks: ['etapa-2'],
    })
    porque(
      m1,
      { caixas: seis, registro: [30] },
      '30 já estão nas caixas. Quantas ficaram fora?',
      0,
      ['pilha'],
    )
    porque(
      m1,
      { caixas: seis, registro: [6] },
      '6 são as caixas cheias. Quantas peças ficaram fora?',
      0,
      ['pilha'],
    )
    porque(
      m1,
      { caixas: seis, registro: [0] },
      'Olhe o montinho: ainda tem peça fora das caixas.',
      0,
      ['pilha'],
    )
    porque(m1, { caixas: seis, registro: [3] }, 'Conte as peças que ficaram no montinho.', 0, [
      'pilha',
    ])
    expect(check(m1, { caixas: seis, registro: [1] })).toMatchObject({
      feedback: 'Sobrou uma. E ela? Ela também precisa de caixa.',
      marks: ['etapa-2', 'pilha'],
    })
    const todas = [5, 5, 5, 5, 5, 5, 1, 0]
    expect(check(m1, { caixas: todas, registro: [1] })).toMatchObject({
      feedback: 'Todas guardadas! Quantas caixas você usou? Escreva no registro.',
      marks: ['etapa-3'],
    })
    porque(
      m1,
      { caixas: todas, registro: [1, 6] },
      'A peça que sobrou também precisa de caixa.',
      1,
      ['caixa-6'],
    )
    porque(m1, { caixas: todas, registro: [1, 8] }, 'A 8ª ficou vazia.', 1, ['caixa-7'])
    porque(m1, { caixas: todas, registro: [1, 31] }, '31 são as peças, não as caixas.', 1)
  })

  test('M2: sem o registro da sobra; 7 deixa a sobra fora; 5 é a sobra', () => {
    const sete = [6, 6, 6, 6, 6, 6, 6, 0, 0]
    expect(check(m2, { caixas: sete })).toMatchObject({
      feedback: 'Não dá mais uma caixa cheia. Quantas caixas para guardar todas as 47?',
      marks: ['etapa-2'],
    })
    porque(
      m2,
      { caixas: sete, registro: [7] },
      'Sobraram 5 peças fora. Elas também precisam de caixa.',
      0,
      ['pilha'],
    )
    porque(m2, { caixas: sete, registro: [5] }, '5 são as peças que sobram, não as caixas.', 0, [
      'pilha',
    ])
    porque(m2, { caixas: sete, registro: [47] }, '47 são as peças, não as caixas.', 0)
    const todas = [6, 6, 6, 6, 6, 6, 6, 5, 0]
    expect(check(m2, { caixas: todas })).toMatchObject({
      feedback: 'Todas guardadas! Quantas caixas você usou?',
      marks: ['etapa-3'],
    })
    porque(m2, { caixas: todas, registro: [7] }, 'A caixa com as 5 da sobra também conta.', 0, [
      'caixa-7',
    ])
    porque(m2, { caixas: todas, registro: [9] }, 'A 9ª ficaria vazia.', 0, ['caixa-8'])
    // 8 com a sobra ainda fora também vence (a tela guarda a sobra na 8ª caixa).
    expect(check(m2, { caixas: sete, registro: [8] }).result).toBe('passed')
  })

  test('jogadas impossíveis e o que decide', () => {
    invalida(m1, { caixas: [3, 2, 0, 0, 0, 0, 0, 0] })
    invalida(m1, { caixas: [6, 0, 0, 0, 0, 0, 0, 0] })
    invalida(m1, { caixas: [5, 0, 0, 0, 0, 0, 0, 0], registro: [1] })
    expect(decides(m1, { caixas: [5, 5, 5, 5, 5, 0, 0, 0] }, { caixas: seis })).toBe(true)
    expect(
      decides(m1, { caixas: [5, 5, 5, 5, 0, 0, 0, 0] }, { caixas: [5, 5, 5, 5, 5, 0, 0, 0] }),
    ).toBe(false)
    expect(
      decides(
        m1,
        { caixas: seis, registro: [1] },
        { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1] },
      ),
    ).toBe(true)
  })
})

describe('C19 · O quadro das trocas', () => {
  const m1 = momento(19, 1)
  const m2 = momento(19, 2)

  test('M1: coluna por coluna; nas dezenas, trocar primeiro', () => {
    porque(m1, { registro: [1] }, 'Confira no quadro: são 6 unidades; tire 6.', 0, ['ordem-3'])
    expect(check(m1, { registro: [0] })).toMatchObject({
      feedback: 'Dezenas: 0 − 5 não dá. Falta: troque uma ficha da ordem de cima.',
      marks: ['etapa-1'],
    })
    porque(m1, { registro: [0, 5] }, 'Não dá para tirar 5 de 0. Troque primeiro.', 1, ['ordem-1'])
    // 1 milhar vira 10 centenas; 1 centena vira 10 dezenas.
    const trocou = { trocas: [1, 1, 0, 0] }
    expect(check(m1, { ...trocou, registro: [0, 5] })).toMatchObject({
      feedback: 'Isso. Agora as centenas.',
      marks: ['etapa-2'],
    })
    porque(
      m1,
      { ...trocou, registro: [0, 5, 3] },
      'Depois de trocar, a ordem fica com uma a menos: são 9.',
      2,
      ['ordem-1'],
    )
    porque(
      m1,
      { ...trocou, registro: [0, 5, 2, 3] },
      'Depois de trocar, a ordem fica com uma a menos: são 3.',
      3,
      ['ordem-0'],
    )
    expect(check(m1, { ...trocou, registro: [0, 5, 2, 2] })).toMatchObject({
      feedback: '2250! Agora confira: some 2250 com o que foi tirado, 1756.',
      marks: ['etapa-3'],
    })
    porque(
      m1,
      { ...trocou, registro: [0, 5, 2, 2, 494] },
      'Para conferir, some: 2250 mais 1756.',
      4,
    )
    porque(
      m1,
      { ...trocou, registro: [0, 5, 2, 2, 3006] },
      'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
      4,
    )
  })

  test('M2: o resultado inteiro, com os porquês das trocas', () => {
    porque(
      m2,
      { registro: [2243] },
      'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
      0,
    )
    porque(m2, { registro: [1767] }, 'Depois de trocar, a ordem de cima fica com uma a menos.', 0)
    porque(m2, { registro: [1857] }, 'Depois de trocar, a ordem de cima fica com uma a menos.', 0)
    porque(
      m2,
      { registro: [1700] },
      'Confira ordem por ordem, das unidades para a esquerda. Quando falta, troque.',
      0,
    )
    expect(check(m2, { trocas: [1, 1, 1, 0], registro: [1757] })).toMatchObject({
      feedback: '1757! Agora confira: some 1757 com 1248.',
      marks: ['etapa-3'],
    })
    porque(
      m2,
      { registro: [1757, 3015] },
      'Some ordem por ordem, das unidades. Quando passa de 9, troque 10 por 1 da ordem de cima.',
      1,
    )
  })

  test('jogadas impossíveis e o que decide', () => {
    invalida(m1, { trocas: [0, 1, 0, 0] })
    invalida(m1, { trocas: [0, 0, 0, 1] })
    invalida(m2, { registro: [null, 3005] })
    expect(decides(m1, {}, { trocas: [1, 0, 0, 0] })).toBe(false)
    expect(decides(m1, {}, { registro: [0] })).toBe(true)
  })
})

describe('C20 · O retângulo dos produtos', () => {
  const m1 = momento(20, 1)
  const m2 = momento(20, 2)
  const cortado1 = { corteLargura: 1, corteAltura: 2 }
  const cortado2 = { corteLargura: 1, corteAltura: 0 }

  test('M1: cortar em dezenas e unidades', () => {
    expect(check(m1, { corteLargura: 0 })).toMatchObject({
      feedback: 'Corte em dezenas e unidades: 20 e 6.',
      marks: ['corte-largura-0'],
    })
    expect(check(m1, { corteLargura: 1, corteAltura: 0 })).toMatchObject({
      feedback: 'Corte em dezenas e unidades: 10 e 5.',
      marks: ['corte-altura-0'],
    })
    expect(check(m1, { corteLargura: 1 })).toMatchObject({
      feedback: '26 = 20 + 6. Agora corte o outro lado.',
      marks: ['etapa-1'],
    })
    expect(check(m1, cortado1)).toMatchObject({
      feedback: 'Quatro retângulos! 200 e 30 já estão feitos. Toque num outro e escreva a área.',
      marks: ['etapa-2'],
    })
  })

  test('M1: as duas áreas e a soma, com os porquês', () => {
    porque(
      m1,
      { ...cortado1, foco: 1, registro: [null, 16] },
      '6 + 10 soma os lados. A área é 6 vezes 10.',
      1,
      ['regiao-1'],
    )
    porque(
      m1,
      { ...cortado1, foco: 1, registro: [null, 6] },
      'O 10 vale 10, não 1. Confira: 6 vezes 10.',
      1,
      ['regiao-1'],
    )
    expect(check(m1, { ...cortado1, foco: 1, registro: [null, 60] })).toMatchObject({
      feedback: 'Isso! 6 × 10 = 60. Toque noutro retângulo.',
      marks: ['etapa-2'],
    })
    porque(
      m1,
      { ...cortado1, foco: 2, registro: [null, 60, 10] },
      'O 20 vale 20, não 2. Confira: 20 vezes 5.',
      2,
      ['regiao-2'],
    )
    porque(
      m1,
      { ...cortado1, foco: 2, registro: [null, 60, 99] },
      'Confira: 5 fileiras de 20.',
      2,
      ['regiao-2'],
    )
    const areas = { ...cortado1, foco: 2, registro: [null, 60, 100] }
    expect(check(m1, areas)).toMatchObject({
      feedback: 'As quatro áreas estão prontas. Agora some todas.',
      marks: ['etapa-3'],
    })
    const somou = (v: number) => ({ ...areas, registro: [null, 60, 100, null, v] })
    porque(m1, somou(230), 'Faltaram dois retângulos.', 4, ['regiao-1', 'regiao-2'])
    porque(m1, somou(290), 'Faltou um retângulo. Some as quatro áreas.', 4)
    porque(m1, somou(380), 'Some as quatro áreas, uma por uma.', 4)
  })

  test('M2: nenhuma área pronta; o corte errado não dá a resposta', () => {
    expect(check(m2, { corteLargura: 0 })).toMatchObject({
      feedback: 'Corte em dezenas e unidades: quantas dezenas inteiras cabem no 34?',
    })
    expect(check(m2, cortado2)).toMatchObject({
      feedback: 'Quatro retângulos! Toque num deles e escreva a área.',
    })
    porque(
      m2,
      { ...cortado2, foco: 2, registro: [null, null, 6] },
      'O 30 vale 30, não 3. Confira: 30 vezes 2.',
      2,
      ['regiao-2'],
    )
    porque(
      m2,
      { ...cortado2, foco: 1, registro: [null, 14] },
      '4 + 10 soma os lados. A área é 4 vezes 10.',
      1,
      ['regiao-1'],
    )
    porque(
      m2,
      { ...cortado2, foco: 3, registro: [300, 40, 60, 8, 308] },
      'Faltaram dois retângulos: 30 × 2 e 4 × 10.',
      4,
      ['regiao-1', 'regiao-2'],
    )
  })

  test('jogadas impossíveis e o que decide', () => {
    invalida(m1, { corteLargura: 0, corteAltura: 2, registro: [null, 60] })
    invalida(m1, { ...cortado1, registro: [200] })
    invalida(m1, { ...cortado1, foco: 0 })
    invalida(m1, { ...cortado1, registro: [null, 60, null, null, 390] })
    expect(decides(m1, {}, { corteLargura: 0 })).toBe(true)
    expect(decides(m1, cortado1, { ...cortado1, foco: 1 })).toBe(false)
    expect(
      decides(m1, { ...cortado1, foco: 1 }, { ...cortado1, foco: 1, registro: [null, 60] }),
    ).toBe(true)
  })
})
