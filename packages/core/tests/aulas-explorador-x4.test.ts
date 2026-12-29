import { describe, expect, test } from 'bun:test'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { X4_AULAS } from '../src/activity-games/explorador/x4-aulas'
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
  const item = X4_AULAS[aula]?.[m - 1]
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
  evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

describe('aulas do Explorador, grupo 4 (E14–E18)', () => {
  test('as cinco aulas têm os dois momentos das mecânicas e, em 14 e 17, os desafios', () => {
    expect(Object.keys(X4_AULAS).map(Number)).toEqual([14, 15, 16, 17, 18])
    const mecanicas = [
      'aula_exp_codigo',
      'aula_exp_guardar',
      'aula_exp_unidade',
      'aula_exp_tempo',
      'aula_exp_retangulos',
    ]
    for (const [i, mechanic] of mecanicas.entries()) {
      const aula = 14 + i
      const pair = X4_AULAS[aula]
      expect(pair).toHaveLength(aula === 17 ? 4 : aula === 14 ? 3 : 2)
      // Os desafios usam o quadro do conteúdo do ano.
      for (const item of (pair ?? []).slice(2)) expect(item.config.mechanic).toBe('aula_exp_ano')
      expect(AULAS_EXPLORADOR[aula]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).slice(0, 2).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(isAulaFaiscaMechanic(item.config.mechanic)).toBe(false)
        expect('momento' in item.config ? Number(item.config.momento) : 0).toBe(index + 1)
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não conta como resposta', () => {
    for (const pair of Object.values(X4_AULAS))
      for (const item of pair.slice(0, 2)) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
        expect(item.hints.length).toBeGreaterThanOrEqual(2)
        expect(item.hints.length).toBeLessThanOrEqual(3)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        // Nenhum protótipo do grupo tem botão Conferir: o jogo confere no toque que decide.
        expect(faiscaGameHasCheckButton(config)).toBe(false)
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
        expect(learner).not.toContain('explanation')
      }
  })

  test('erros editoriais: cartão, resto ímpar, cartas sem a resposta, escala torta, marco fora', () => {
    const bad = [
      { mechanic: 'aula_exp_codigo', momento: 1, soltas: 5, total: 16, cartas: [4, 5, 10] },
      { mechanic: 'aula_exp_codigo', momento: 2, pistas: [13, 10], fichas: [4, 5, 6, 7] },
      { mechanic: 'aula_exp_codigo', momento: 1, pistas: [12, 10], fichas: [4, 6] },
      {
        mechanic: 'aula_exp_guardar',
        momento: 1,
        pecas: 31,
        cabe: 5,
        caixas: 6,
        cartas: [6, 7, 8],
      },
      {
        mechanic: 'aula_exp_guardar',
        momento: 1,
        pecas: 31,
        cabe: 5,
        caixas: 8,
        cartas: [5, 6, 8],
      },
      {
        mechanic: 'aula_exp_unidade',
        momento: 1,
        kg: 6,
        ja: 5650,
        escala: 4000,
        cartasKg: [60, 600, 6000],
        pesos: [100, 50],
        cartas: [350, 450, 650],
      },
      {
        mechanic: 'aula_exp_tempo',
        momento: 1,
        inicio: 585,
        passo: 15,
        blocos: 6,
        marco: 610,
        cartas: [15, 75, 90],
      },
      {
        mechanic: 'aula_exp_tempo',
        momento: 2,
        dias: 31,
        primeiro: 6,
        hoje: 12,
        festa: 3,
        cartas: [9, 10],
      },
      { mechanic: 'aula_exp_retangulos', momento: 1, quadradinhos: 12, linhasMax: 2 },
      { mechanic: 'aula_exp_retangulos', momento: 1, quadradinhos: 7, linhasMax: 6 },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const cartao = {
      ...momento(15, 1).config,
      card: { question: 'Quantas?', options: ['6', '7'] },
    }
    expect(FaiscaGameConfigSchema.safeParse(cartao).success).toBe(false)
    const item = momento(18, 1)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(item.config),
        FaiscaGameSolutionSchema.parse({ ...item.solution, contorno: 16 }),
      ),
    ).not.toBeNull()
  })
})

describe('E14 · O código dos símbolos', () => {
  const m1 = momento(14, 1)
  const m2 = momento(14, 2)

  test('M1: tirar dos dois lados abre a etapa 2; a carta 5 vence', () => {
    expect(check(m1, { tirados: [3, 3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Tire um cubinho de cada lado, até as peças ficarem sozinhas.',
    })
    expect(check(m1, { tirados: [4, 3] })).toMatchObject({
      result: 'not_yet',
      feedback: 'A balança inclinou. Tire o mesmo do outro lado.',
      marks: ['prato-1'],
    })
    expect(check(m1, { tirados: [6, 6] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Ficaram só as peças. Quanto vale cada uma?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { tirados: [6, 6], resposta: 5 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Cada peça vale 5: 5 mais 5 dá 10, e mais 6 dá 16.',
    })
  })

  test('M1: 10 é para as duas peças; 4 daria 8', () => {
    expect(check(m1, { tirados: [6, 6], resposta: 10 })).toMatchObject({
      result: 'not_yet',
      feedback: '10 é das duas peças juntas. Quanto vale uma só?',
      marks: ['etapa-2', 'carta-10'],
    })
    expect(check(m1, { tirados: [6, 6], resposta: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Duas peças de 4 dão 8, não 10.',
      marks: ['etapa-2', 'carta-4'],
    })
  })

  test('M1: tirar dois do mesmo lado, ou responder antes de tirar, não é jogada', () => {
    invalida(m1, { tirados: [2, 0] })
    invalida(m1, { tirados: [7, 7] })
    invalida(m1, { tirados: [3, 3], resposta: 5 })
    invalida(m1, { tirados: [6, 6], estrela: 6 })
  })

  test('M2: a estrela 5 dá 10, não 12; a 6 abre a lua; lua 5 dá 11; lua 4 vence', () => {
    expect(check(m2, { estrela: 5 })).toMatchObject({
      result: 'not_yet',
      feedback: '5 mais 5 dá 10, não 12.',
      marks: ['pista-0', 'simbolo-estrela'],
    })
    expect(check(m2, { estrela: 7 })).toMatchObject({ feedback: '7 mais 7 dá 14, não 12.' })
    expect(check(m2, { estrela: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: '6 mais 6 dá 12! A estrela vale 6 nas duas pistas. Agora a lua.',
      marks: ['etapa-2'],
    })
    expect(check(m2, { estrela: 6, lua: 5 })).toMatchObject({
      result: 'not_yet',
      feedback: '6 mais 5 dá 11, não 10.',
      marks: ['etapa-2', 'pista-1', 'simbolo-lua'],
    })
    expect(check(m2, { estrela: 6, lua: 4 })).toMatchObject({
      result: 'passed',
      feedback: 'A estrela vale 6 e a lua vale 4. O mesmo valor nas duas pistas.',
    })
  })

  test('M2: a lua antes da estrela, ou um cartão que não existe, não é jogada', () => {
    invalida(m2, { lua: 4 })
    invalida(m2, { estrela: 8 })
    invalida(m2, { tirados: [1, 1] })
  })

  test('decide: o último cubinho que iguala, a carta, a estrela e a lua', () => {
    expect(decides(m1, { tirados: [0, 0] }, { tirados: [1, 0] })).toBe(false)
    expect(decides(m1, { tirados: [1, 0] }, { tirados: [1, 1] })).toBe(false)
    expect(decides(m1, { tirados: [6, 5] }, { tirados: [6, 6] })).toBe(true)
    expect(decides(m1, { tirados: [6, 6] }, { tirados: [6, 6], resposta: 5 })).toBe(true)
    expect(decides(m2, {}, { estrela: 5 })).toBe(true)
    expect(decides(m2, { estrela: 6 }, { estrela: 6, lua: 4 })).toBe(true)
    expect(isFaiscaGameAnswered(m1.config, stateOf(m1, { tirados: [6, 6] }))).toBe(true)
  })
})

describe('E15 · Guardar em caixas', () => {
  const m1 = momento(15, 1)
  const m2 = momento(15, 2)
  const cheias1 = [5, 5, 5, 5, 5, 5, 1, 0]
  const cheias2 = [3, 3, 3, 3, 3, 2, 0]

  test('M1: guardar todas abre a etapa 2; 7 vence', () => {
    expect(check(m1, { caixas: [5, 5, 0, 0, 0, 0, 0, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Guarde todas as peças. Toque numa caixa para encher.',
    })
    expect(check(m1, { caixas: cheias1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Todas guardadas! Quantas caixas você usou?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { caixas: cheias1, resposta: 7 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.',
    })
  })

  test('M1: 6 aponta a caixa da sobra; 8 aponta a caixa vazia', () => {
    expect(check(m1, { caixas: cheias1, resposta: 6 })).toMatchObject({
      feedback: 'A peça que sobrou também precisa de caixa.',
      marks: ['etapa-2', 'carta-6', 'caixa-6'],
    })
    expect(check(m1, { caixas: cheias1, resposta: 8 })).toMatchObject({
      feedback: 'Uma caixa vazia não conta. Procure a que tem só uma peça.',
      marks: ['etapa-2', 'carta-8', 'caixa-7'],
    })
  })

  test('M2: 17 peças em caixas de 3, quantas ficam cheias: 6 aponta a da sobra, 2 é o resto, 5 vence', () => {
    expect(check(m2, { caixas: cheias2 })).toMatchObject({
      feedback: 'Todas guardadas! Quantas caixas ficaram cheias?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { caixas: cheias2, resposta: 6 })).toMatchObject({
      feedback: 'A caixa com 2 peças ainda tem um lugar vazio. Conte só as cheias.',
      marks: ['etapa-2', 'carta-6', 'caixa-5'],
    })
    expect(check(m2, { caixas: cheias2, resposta: 2 })).toMatchObject({
      feedback: '2 são as peças que sobram.',
      marks: ['etapa-2', 'carta-2'],
    })
    expect(check(m2, { caixas: cheias2, resposta: 5 })).toMatchObject({ result: 'passed' })
  })

  test('caixa cheia demais, duas começadas ou carta antes de guardar não são jogada', () => {
    invalida(m1, { caixas: [6, 0, 0, 0, 0, 0, 0, 0] })
    invalida(m1, { caixas: [2, 3, 0, 0, 0, 0, 0, 0] })
    invalida(m1, { caixas: [5, 0, 0, 0, 0, 0, 0, 0], resposta: 7 })
    invalida(m2, { caixas: [3, 3, 3] })
  })

  test('decide: a última peça guardada e a carta; encher uma caixa, não', () => {
    expect(
      decides(m1, { caixas: [0, 0, 0, 0, 0, 0, 0, 0] }, { caixas: [5, 0, 0, 0, 0, 0, 0, 0] }),
    ).toBe(false)
    expect(decides(m1, { caixas: [5, 5, 5, 5, 5, 5, 0, 0] }, { caixas: cheias1 })).toBe(true)
    expect(decides(m1, { caixas: cheias1 }, { caixas: cheias1, resposta: 6 })).toBe(true)
  })
})

describe('E16 · A unidade importa', () => {
  const m1 = momento(16, 1)
  const m2 = momento(16, 2)

  test('M1: os quilos em gramas, os pesos até o limite e quantos gramas: 350', () => {
    expect(check(m1, { gramas: 600 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Um quilo são mil gramas. 600 g não chega nem a um quilo.',
      marks: ['carta-600'],
    })
    expect(check(m1, { gramas: 60 })).toMatchObject({
      feedback: 'Um quilo são mil gramas. 60 g não chega nem a um quilo.',
    })
    expect(check(m1, { gramas: 6000 })).toMatchObject({
      feedback: '6 kg são 6000 g: a linha vermelha. Ponha pesos até chegar nela.',
      marks: ['etapa-2'],
    })
    const pesos = [100, 100, 100, 50]
    expect(check(m1, { gramas: 6000, pesos })).toMatchObject({
      feedback: 'Chegou em 6000 g! Quantos gramas você pôs?',
      marks: ['etapa-3'],
    })
    expect(check(m1, { gramas: 6000, pesos, resposta: 650 })).toMatchObject({
      feedback: '650 vem do saco que já estava lá. Some só os pesos que você pôs.',
      marks: ['etapa-3', 'carta-650', 'saco'],
    })
    expect(check(m1, { gramas: 6000, pesos, resposta: 450 })).toMatchObject({
      feedback: 'Some de novo os pesos que você pôs.',
      marks: ['etapa-3', 'carta-450', 'pesos'],
    })
    expect(check(m1, { gramas: 6000, pesos, resposta: 350 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 6000 menos 5650: a caixa ainda recebe 350 g.',
    })
  })

  test('M2: 2 kg com 1700 g; 1700 já estava; 700 vem do saco; 300 vence', () => {
    expect(check(m2, { gramas: 200 })).toMatchObject({ marks: ['carta-200'] })
    const pesos = [50, 50, 100, 100]
    expect(check(m2, { gramas: 2000, pesos, resposta: 1700 })).toMatchObject({
      feedback: '1700 já estava na caixa. Some só os pesos que você pôs.',
      marks: ['etapa-3', 'carta-1700', 'saco'],
    })
    expect(check(m2, { gramas: 2000, pesos, resposta: 700 })).toMatchObject({
      feedback: '700 vem do saco que já estava lá. Some só os pesos que você pôs.',
    })
    expect(check(m2, { gramas: 2000, pesos, resposta: 300 })).toMatchObject({ result: 'passed' })
  })

  test('passar do limite, pôr peso antes dos quilos ou responder antes não são jogada', () => {
    invalida(m1, { gramas: 6000, pesos: [100, 100, 100, 100] })
    invalida(m1, { gramas: 600, pesos: [100] })
    invalida(m1, { gramas: 6000, pesos: [100], resposta: 350 })
    invalida(m1, { gramas: 6000, pesos: [200] })
  })

  test('decide: a carta dos quilos, o peso que chega ao limite e a carta final', () => {
    expect(decides(m1, {}, { gramas: 6000 })).toBe(true)
    expect(decides(m1, { gramas: 6000 }, { gramas: 6000, pesos: [100] })).toBe(false)
    expect(
      decides(
        m1,
        { gramas: 6000, pesos: [100, 100, 100] },
        { gramas: 6000, pesos: [100, 100, 100, 50] },
      ),
    ).toBe(true)
    const pesos = [100, 100, 100, 50]
    expect(decides(m1, { gramas: 6000, pesos }, { gramas: 6000, pesos, resposta: 350 })).toBe(true)
  })
})

describe('E17 · A linha do tempo', () => {
  const m1 = momento(17, 1)
  const m2 = momento(17, 2)

  test('M1: andar os 6 pedaços abre a etapa 2; 90 é o evento todo; 15 é antes; 75 vence', () => {
    expect(check(m1, { andou: 2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque em +15 min para andar.',
    })
    expect(check(m1, { andou: 6 })).toMatchObject({
      feedback: 'A sessão terminou às 11h15. Quantos minutos de sessão vieram depois das 10h?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { andou: 6, resposta: 90 })).toMatchObject({
      feedback: '90 minutos é a sessão toda. Conte apenas os trechos cor-de-rosa, depois das 10h.',
      marks: [
        'etapa-2',
        'carta-90',
        'bloco-0',
        'bloco-1',
        'bloco-2',
        'bloco-3',
        'bloco-4',
        'bloco-5',
      ],
    })
    expect(check(m1, { andou: 6, resposta: 15 })).toMatchObject({
      feedback: '15 é antes das 10h.',
      marks: ['etapa-2', 'carta-15', 'bloco-0'],
    })
    expect(check(m1, { andou: 6, resposta: 75 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 15 minutos até as 10h. Depois das 10h, 90 menos 15: 75 minutos.',
    })
  })

  test('M2: do dia 3 ao 12; 10 conta a casa de partida; 9 vence', () => {
    expect(check(m2, { andou: 4 })).toMatchObject({
      feedback: 'Ande uma casa por toque até a festa.',
    })
    expect(check(m2, { andou: 9 })).toMatchObject({
      feedback: 'Chegou na festa! Quantos dias até a festa?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { andou: 9, resposta: 10 })).toMatchObject({
      feedback: 'Comece no dia 3 sem contar. Conte um quando chegar ao dia 4.',
      marks: ['etapa-2', 'carta-10', 'dia-3'],
    })
    expect(check(m2, { andou: 9, resposta: 9 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Do dia 3 ao dia 12 são 9 movimentos.',
    })
  })

  test('passar do fim ou responder antes de chegar não são jogada', () => {
    invalida(m1, { andou: 7 })
    invalida(m1, { andou: 5, resposta: 75 })
    invalida(m2, { andou: 10 })
  })

  test('decide: chegar ao fim e a carta; andar, não', () => {
    expect(decides(m1, { andou: 1 }, { andou: 2 })).toBe(false)
    expect(decides(m1, { andou: 5 }, { andou: 6 })).toBe(true)
    expect(decides(m2, { andou: 8 }, { andou: 9 })).toBe(true)
    expect(decides(m2, { andou: 9 }, { andou: 9, resposta: 10 })).toBe(true)
  })
})

describe('E18 · O menor contorno', () => {
  const m1 = momento(18, 1)
  const m2 = momento(18, 2)
  const lista1 = [
    [1, 12],
    [2, 6],
    [3, 4],
  ]

  test('M1: cada retângulo guardado diz o contorno; com os 3, a etapa 2; 3 × 4 vence', () => {
    expect(check(m1, { lista: [[1, 12]] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Contorno 26. Tem outro retângulo? Mude as linhas.',
    })
    expect(check(m1, { linhas: 2, lista: lista1.slice(0, 2) })).toMatchObject({
      feedback: 'Contorno 16. Tem outro retângulo? Mude as linhas.',
    })
    expect(check(m1, { linhas: 3, lista: lista1 })).toMatchObject({
      feedback: 'Contorno 14. Todos na lista! Qual tem o menor contorno? Toque nele.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { linhas: 3, lista: lista1, escolha: 2 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 3 linhas de 4 têm o menor contorno: 14. Conferimos todas as escolhas.',
    })
  })

  test('M1: escolher antes de ter os 3; escolher outro: compare os contornos', () => {
    expect(check(m1, { lista: [[1, 12]], escolha: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Antes, confira todas as escolhas.',
    })
    expect(check(m1, { lista: lista1, escolha: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Compare os números do contorno.',
      marks: ['etapa-2', 'linha-1'],
    })
  })

  test('M1: o retângulo deitado e o que não fecha não entram na lista', () => {
    invalida(m1, {
      lista: [
        [3, 4],
        [4, 3],
      ],
    })
    invalida(m1, { lista: [[5, 2]] })
    invalida(m1, { lista: [[1, 12]], escolha: 1 })
  })

  test('M2: 16 quadradinhos: 34, 20 e 16; 4 × 4 vence', () => {
    expect(check(m2, { lista: [[1, 16]] })).toMatchObject({
      feedback: 'Contorno 34. Tem outro retângulo? Mude as linhas.',
    })
    const lista2 = [
      [1, 16],
      [2, 8],
      [4, 4],
    ]
    expect(check(m2, { lista: lista2 })).toMatchObject({
      feedback: 'Contorno 16. Todos na lista! Qual tem o menor contorno? Toque nele.',
      marks: ['etapa-2'],
    })
    expect(check(m2, { lista: lista2, escolha: 0 })).toMatchObject({
      marks: ['etapa-2', 'linha-0'],
    })
    expect(check(m2, { lista: lista2, escolha: 2 })).toMatchObject({ result: 'passed' })
  })

  test('decide: guardar um novo e tocar numa linha; mudar as linhas, não', () => {
    expect(decides(m1, { linhas: 1 }, { linhas: 2 })).toBe(false)
    expect(decides(m1, { lista: [] }, { lista: [[1, 12]] })).toBe(true)
    expect(decides(m1, { lista: lista1 }, { lista: lista1, escolha: 2 })).toBe(true)
  })
})
