import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR_BASE } from '../src/activity-games/aulas-construtor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaConstrutorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K5_AULAS } from '../src/activity-games/explorador/k5-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  type FaiscaGameSolution,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  isAulaExploradorMechanic,
  isFaiscaGameAnswered,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = K5_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const stateOf = (
  item: Pick<AulaFaiscaMomento, 'config'>,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (
  item: Pick<AulaFaiscaMomento, 'config' | 'solution'>,
  patch: Record<string, unknown>,
) => evaluateFaiscaGame(item.config, item.solution, stateOf(item, patch))
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
const valida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).not.toThrow()
/** A fala do número errado na lacuna, com as marcas. */
const erro = (feedback: string, marks: readonly string[]) => ({
  result: 'not_yet',
  feedback,
  marks,
})

// As jogadas certas de cada momento, do começo à festa.
const T1 = aulaDivisaoEtapas(1125, 7)
const T2 = aulaDivisaoEtapas(950, 6)
const CERTAS: Record<string, Record<string, unknown>> = {
  '21-1': { tiradas: T1, registro: [160, 5] },
  '21-2': { tiradas: T2, registro: [2] },
  '22-1': { registro: [6000, 350], pesos: [100, 100, 100, 50] },
  '22-2': { registro: [3000, 525], pesos: [100, 100, 100, 100, 100, 25] },
  '23-1': { andou: 6, registro: [15, 75] },
  '23-2': { andou: 10, registro: [90] },
  '24-1': {
    lista: [
      [2, 6],
      [3, 4],
    ],
    registro: [16, 14],
    escolha: 2,
  },
  '24-2': {
    lista: [
      [1, 24],
      [2, 12],
      [3, 8],
      [4, 6],
    ],
    registro: [50, 28, 22, 20],
    escolha: 3,
  },
  '25-1': { diagonais: [2, 3, 4, 5, 6, 7], registro: [7, 1260] },
  '25-2': { diagonais: [2, 3, 4, 5], registro: [900] },
}
const MECANICAS: Record<number, string> = {
  21: 'aula_con_divisao',
  22: 'aula_con_unidade',
  23: 'aula_con_tempo',
  24: 'aula_con_retangulos',
  25: 'aula_con_diagonais',
}

describe('aulas do Construtor, grupo 5 (C21–C25)', () => {
  test('as cinco aulas têm os dois momentos, com o tema e o plano', () => {
    expect(Object.keys(K5_AULAS).map(Number)).toEqual([21, 22, 23, 24, 25])
    for (const [aula, mechanic] of Object.entries(MECANICAS)) {
      const pair = K5_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_CONSTRUTOR_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        const config = item.config as FaiscaGameConfig & {
          momento?: number
          tema?: string
          plano?: readonly string[]
        }
        expect(config.mechanic).toBe(mechanic as never)
        expect(isAulaConstrutorMechanic(config.mechanic)).toBe(true)
        expect(isAulaExploradorMechanic(config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe('#a51957')
        expect(config.plano?.length).toBeGreaterThanOrEqual(2)
      }
    }
  })

  test('cada momento é válido, sem erro editorial; o começo não passa; a jogada certa passa', () => {
    for (const [aula, pair] of Object.entries(K5_AULAS))
      for (const [index, item] of pair.entries()) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
        const certa = CERTAS[`${aula}-${index + 1}`] ?? {}
        const final = stateOf(item, certa)
        expect(() => parseFaiscaGameState(config, final)).not.toThrow()
        expect(evaluateFaiscaGame(config, solution, final)).toMatchObject({
          result: 'passed',
          feedback: (solution as { explanation: string }).explanation,
        })
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.hints.length).toBeLessThanOrEqual(2)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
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
        expect(learner).not.toContain('explanation')
        expect(learner).not.toContain('"erros"')
        expect(learner).not.toContain('"certo"')
        expect(learner).not.toContain('"outro"')
      }
  })

  test('erros editoriais: conta fora da config, lacuna pequena, solução que não fecha', () => {
    const lac = (caixas: number, max: number) => ({ caixas, max })
    const bad = [
      {
        mechanic: 'aula_con_divisao',
        momento: 1,
        dividendo: 9000,
        divisor: 7,
        lacunas: [lac(3, 3)],
      },
      {
        mechanic: 'aula_con_divisao',
        momento: 1,
        dividendo: 1125,
        divisor: 7,
        lacunas: [lac(2, 2), lac(1, 1)],
      },
      {
        mechanic: 'aula_con_divisao',
        momento: 2,
        dividendo: 950,
        divisor: 6,
        lacunas: [lac(3, 1)],
      },
      {
        mechanic: 'aula_con_unidade',
        momento: 1,
        kg: 6,
        ja: 5650,
        escala: 4000,
        pesos: [100, 50],
        conta: true,
        lacunas: [lac(4, 4), lac(3, 4)],
      },
      {
        mechanic: 'aula_con_unidade',
        momento: 1,
        kg: 6,
        ja: 5650,
        escala: 5000,
        pesos: [100, 40],
        conta: true,
        lacunas: [lac(4, 4), lac(3, 4)],
      },
      {
        mechanic: 'aula_con_tempo',
        momento: 1,
        inicio: 585,
        passo: 15,
        blocos: 6,
        marco: 610,
        nome: 'evento',
        lacunas: [lac(2, 2), lac(2, 2)],
      },
      {
        mechanic: 'aula_con_retangulos',
        momento: 1,
        quadradinhos: 12,
        linhasMax: 2,
        prontos: [],
      },
      {
        mechanic: 'aula_con_retangulos',
        momento: 1,
        quadradinhos: 12,
        linhasMax: 6,
        prontos: [[1, 11]],
      },
      // O polígono vai até 16 lados (o Visionário 14 usa 15 e 16).
      { mechanic: 'aula_con_diagonais', momento: 1, lados: 17, lacunas: [lac(4, 4)] },
      { mechanic: 'aula_con_diagonais', momento: 1, lados: 9, lacunas: [lac(3, 3)] },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(21, 1), { registro: [{ certo: 161 }, { certo: 5 }] }],
      [momento(21, 2), { registro: [{ certo: 2 }, { certo: 2 }] }],
      [momento(22, 1), { registro: [{ certo: 6000 }, { certo: 450 }] }],
      [momento(23, 2), { registro: [{ certo: 100 }] }],
      [momento(24, 1), { registro: [{ certo: 16 }] }],
      [momento(25, 2), { registro: [{ certo: 1260 }] }],
      [momento(25, 1), { porque: { certo: 0, falas: ['a', 'b', 'c'] } }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
  })

  test('o kit: com previsão e porquê, pede a previsão, depois o porquê, e passa com o certo', () => {
    const previsao = { pergunta: 'O que você acha?', opcoes: ['Isso', 'Aquilo'] }
    const porque = {
      pergunta: 'Por que deu certo?',
      itens: ['Porque conferi o material.', 'Porque chutei.', 'Porque é grande.'],
    }
    const porqueSolucao = { certo: 0, falas: ['Isso! Conferiu.', 'Chutar não prova.', 'Não.'] }
    for (const [aula, pair] of Object.entries(K5_AULAS))
      for (const [index, item] of pair.entries()) {
        const config = FaiscaGameConfigSchema.parse({ ...item.config, previsao, porque })
        const solution = FaiscaGameSolutionSchema.parse({
          ...item.solution,
          previsao: 1,
          porque: porqueSolucao,
        })
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const inv = { config: config as FaiscaGameConfig, solution: solution as FaiscaGameSolution }
        const start = createFaiscaGameState(config)
        expect(start.play).toMatchObject({ previsao: null, porque: null })
        expect(evaluateFaiscaGame(config, solution, start).marks).toEqual(['previsao'])
        const certa = CERTAS[`${aula}-${index + 1}`] ?? {}
        expect(check(inv, { ...certa, previsao: 0 })).toMatchObject({
          result: 'not_yet',
          feedback: 'Por que deu certo?',
          marks: ['porque', 'previsao-diferente'],
        })
        expect(check(inv, { ...certa, previsao: 1, porque: 1 })).toMatchObject({
          result: 'not_yet',
          feedback: 'Chutar não prova.',
          marks: ['porque', 'porque-1', 'previsao-certa'],
        })
        expect(check(inv, { ...certa, previsao: 1, porque: 0 })).toMatchObject({
          result: 'passed',
          feedback: 'Isso! Conferiu.',
        })
        const antes = stateOf(inv, { ...certa, previsao: 1, porque: null })
        const depois = stateOf(inv, { ...certa, previsao: 1, porque: 2 })
        expect(faiscaGameDecides(config, antes, depois)).toBe(true)
      }
  })
})

describe('C21 · Dividir em etapas', () => {
  const m1 = momento(21, 1)
  const m2 = momento(21, 2)

  test('as tiradas: sempre o maior grupo que cabe', () => {
    expect(T1).toEqual([100, 10, 10, 10, 10, 10, 10])
    expect(T2).toEqual([100, 10, 10, 10, 10, 10, 1, 1, 1, 1, 1, 1, 1, 1])
    valida(m1, { tiradas: [100] })
    invalida(m1, { tiradas: [10] })
    invalida(m1, { tiradas: [100, 100] })
    invalida(m1, { tiradas: [100, 1] })
    invalida(m1, { tiradas: [...T1, 1] })
    invalida(m1, { tiradas: [100], registro: [160, null] })
    invalida(m1, { tiradas: T1, registro: [106, 5] })
    invalida(m1, { tiradas: T1, registro: [1600, null] })
    valida(m2, { tiradas: [100], registro: [50] })
  })

  test('M1: tirar tudo abre o registro (etapa 3); os grupos, depois o resto', () => {
    expect(check(m1, { tiradas: [100, 10] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Tire grupos de 7 do estoque: primeiro os grandes.',
    })
    expect(check(m1, { tiradas: T1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Sobram 5. Agora o registro: quantos grupos de 7 ao todo?',
      marks: ['etapa-3'],
    })
    expect(check(m1, { tiradas: T1, registro: [160, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso: 160 grupos. E o que sobra? Digite o resto.',
      marks: ['etapa-3'],
    })
  })

  test('M1: os porquês dos grupos e do resto', () => {
    const fala10 = 'Cada toque do meio são 10 grupos. Veja o contador de grupos.'
    expect(check(m1, { tiradas: T1, registro: [106, null] })).toMatchObject(
      erro(fala10, ['etapa-3', 'lacuna', 'lacuna-0']),
    )
    expect(check(m1, { tiradas: T1, registro: [16, null] })).toMatchObject({ feedback: fala10 })
    expect(check(m1, { tiradas: T1, registro: [5, null] })).toMatchObject({
      feedback: '5 é o que sobrou. Aqui vai quantos grupos.',
    })
    expect(check(m1, { tiradas: T1, registro: [150, null] })).toMatchObject({
      feedback: 'Confira: some os grupos de cada etapa.',
    })
    expect(check(m1, { tiradas: T1, registro: [160, 8] })).toMatchObject(
      erro('Ainda cabe um grupo de 7 nesse resto.', ['etapa-3', 'lacuna', 'lacuna-1']),
    )
    expect(check(m1, { tiradas: T1, registro: [160, 3] })).toMatchObject({
      feedback: 'Confira: o resto é o que fica no estoque no fim.',
    })
  })

  test('M2: só o resto; 158 são os grupos; resto que ainda cabe; outro número', () => {
    expect(check(m2, { tiradas: T2 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Não cabe mais nenhum grupo. Qual é o resto? Use o teclado.',
      marks: ['etapa-3'],
    })
    expect(check(m2, { tiradas: T2, registro: [158] })).toMatchObject(
      erro('158 são os grupos. A pergunta é o resto.', ['etapa-3', 'lacuna', 'lacuna-0']),
    )
    // Digitado no meio, com 50 restando (o protótipo deixa tocar na lacuna a qualquer hora).
    expect(check(m2, { tiradas: T2.slice(0, 6), registro: [50] })).toMatchObject(
      erro('Ainda cabe um grupo de 6 nesse resto.', ['lacuna', 'lacuna-0']),
    )
    expect(check(m2, { tiradas: T2, registro: [1] })).toMatchObject({
      feedback: 'Confira: o resto é o que fica no estoque no fim.',
    })
  })

  test('decide: a tirada que acaba, e cada número do teclado', () => {
    expect(decides(m1, { tiradas: [] }, { tiradas: [100] })).toBe(false)
    expect(decides(m1, { tiradas: T1.slice(0, -1) }, { tiradas: T1 })).toBe(true)
    expect(decides(m1, { tiradas: T1 }, { tiradas: T1, registro: [160, null] })).toBe(true)
    expect(decides(m2, { tiradas: [100] }, { tiradas: [100], registro: [50] })).toBe(true)
  })
})

describe('C22 · A unidade importa', () => {
  const m1 = momento(22, 1)
  const m2 = momento(22, 2)
  const cheia1 = [100, 100, 100, 50]
  const cheia2 = [100, 100, 100, 100, 100, 25]

  test('M1: os quilos em gramas acendem o limite (etapa 2); chegar abre a conta (etapa 3)', () => {
    expect(check(m1, {})).toMatchObject({
      feedback: 'Primeiro, tudo em gramas: 6 kg são quantos gramas?',
    })
    expect(check(m1, { registro: [6000, null] })).toMatchObject({
      result: 'not_yet',
      feedback: '6 kg são 6000 g: a linha vermelha. Ponha pesos até chegar nela.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { registro: [6000, null], pesos: cheia1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Chegou em 6000 g! Agora o registro: 6000 − 5650 é quanto?',
      marks: ['etapa-3'],
    })
  })

  test('M1: 60 e 600 não chegam a 1 kg; 6 é em quilos; 450 passa; outro número', () => {
    expect(check(m1, { registro: [60, null] })).toMatchObject(
      erro('1 kg são 1000 g. 60 g não chega nem a 1 kg.', ['lacuna', 'lacuna-0']),
    )
    expect(check(m1, { registro: [600, null] })).toMatchObject({
      feedback: '1 kg são 1000 g. 600 g não chega nem a 1 kg.',
    })
    expect(check(m1, { registro: [6, null] })).toMatchObject({
      feedback: '6 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.',
    })
    expect(check(m1, { registro: [5000, null] })).toMatchObject({
      feedback: 'Lembre: 1 kg são 1000 g.',
    })
    expect(check(m1, { registro: [6000, 450], pesos: cheia1 })).toMatchObject(
      erro('Confira: 5650 + 450 passa de 6000.', ['etapa-3', 'lacuna', 'lacuna-1']),
    )
    expect(check(m1, { registro: [6000, 250], pesos: cheia1 })).toMatchObject({
      feedback: 'Some os pesos que você pôs na caixa.',
    })
    expect(check(m1, { registro: [6000, 5994], pesos: cheia1 })).toMatchObject({
      feedback: '6 está em quilos e 5650 em gramas.',
    })
  })

  test('M2: 3 em quilos; 2472 mistura as unidades; 625 passa de 3000', () => {
    expect(check(m2, { registro: [3, null] })).toMatchObject({
      feedback: '3 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.',
    })
    expect(check(m2, { registro: [300, null] })).toMatchObject({
      feedback: '1 kg são 1000 g. 300 g não chega nem a 1 kg.',
    })
    expect(check(m2, { registro: [3000, null], pesos: cheia2 })).toMatchObject({
      feedback: 'Chegou em 3000 g! Quantos gramas ainda cabiam?',
      marks: ['etapa-3'],
    })
    expect(check(m2, { registro: [3000, 2472], pesos: cheia2 })).toMatchObject({
      feedback: '3 está em quilos e 2475 em gramas.',
    })
    expect(check(m2, { registro: [3000, 625], pesos: cheia2 })).toMatchObject({
      feedback: 'Confira: 2475 + 625 passa de 3000.',
    })
  })

  test('pesos antes dos gramas, passar do limite ou responder antes de chegar não é jogada', () => {
    invalida(m1, { pesos: [100] })
    invalida(m1, { registro: [60, null], pesos: [100] })
    invalida(m1, { registro: [6000, null], pesos: [100, 100, 100, 100] })
    invalida(m1, { registro: [6000, 350], pesos: [100] })
    invalida(m1, { registro: [6000, null], pesos: [25] })
    invalida(m1, { registro: [60000, null] })
    expect(decides(m1, {}, { registro: [6000, null] })).toBe(true)
    expect(decides(m1, { registro: [6000, null] }, { registro: [6000, null], pesos: [100] })).toBe(
      false,
    )
    expect(
      decides(
        m1,
        { registro: [6000, null], pesos: [100, 100, 100] },
        { registro: [6000, null], pesos: cheia1 },
      ),
    ).toBe(true)
  })
})

describe('C23 · A linha do tempo', () => {
  const m1 = momento(23, 1)
  const m2 = momento(23, 2)

  test('M1: chegar às 10h pede o registro; 15 abre a etapa 2; o fim pede o que passa', () => {
    expect(check(m1, {})).toMatchObject({ feedback: 'Ande até as 10h.' })
    expect(check(m1, { andou: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Chegou às 10h! Registre: de 9h45 até 10h são quantos minutos?',
    })
    expect(check(m1, { andou: 1, registro: [15, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso: 15 minutos até as 10h. Agora ande até o fim do evento.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { andou: 6, registro: [15, null] })).toMatchObject({
      feedback: '90 minutos: o evento acabou. Quanto passa das 10h? Use o teclado.',
      marks: ['etapa-2'],
    })
  })

  test('M1: 45 é o minuto do começo; 90 é o evento todo; 15 é antes das 10h', () => {
    expect(check(m1, { andou: 1, registro: [45, null] })).toMatchObject(
      erro('45 é o minuto do começo. Conte de 9h45 até 10h.', ['bloco-0', 'lacuna', 'lacuna-0']),
    )
    expect(check(m1, { andou: 1, registro: [20, null] })).toMatchObject({
      feedback: 'Conte os minutos do pedaço amarelo, até a linha das 10h.',
    })
    const fim = { andou: 6 }
    expect(check(m1, { ...fim, registro: [15, 90] })).toMatchObject({
      feedback: '90 é o evento todo.',
      marks: [
        'etapa-2',
        'bloco-0',
        'bloco-1',
        'bloco-2',
        'bloco-3',
        'bloco-4',
        'bloco-5',
        'lacuna',
        'lacuna-1',
      ],
    })
    expect(check(m1, { ...fim, registro: [15, 15] })).toMatchObject(
      erro('15 é antes das 10h.', ['etapa-2', 'bloco-0', 'lacuna', 'lacuna-1']),
    )
    expect(check(m1, { ...fim, registro: [15, 60] })).toMatchObject({
      feedback: 'Conte só os pedaços depois da linha das 10h.',
    })
  })

  test('M2: sem o registro do meio; 100 é o filme todo; 10 é antes das 15h', () => {
    expect(check(m2, { andou: 1 })).toMatchObject({
      feedback: 'Chegou às 15h! Agora ande até o fim do filme.',
      marks: ['etapa-2'],
    })
    expect(check(m2, { andou: 10 })).toMatchObject({
      feedback: '100 minutos: o filme acabou. Quanto passa das 15h? Use o teclado.',
    })
    expect(check(m2, { andou: 10, registro: [100] })).toMatchObject({
      feedback: '100 é o filme todo.',
    })
    expect(check(m2, { andou: 10, registro: [10] })).toMatchObject({
      feedback: '10 é antes das 15h.',
    })
  })

  test('andar antes do registro, ou responder antes do fim, não é jogada', () => {
    invalida(m1, { andou: 2 })
    invalida(m1, { andou: 2, registro: [45, null] })
    invalida(m1, { andou: 0, registro: [15, null] })
    invalida(m1, { andou: 3, registro: [15, 75] })
    invalida(m2, { andou: 11 })
    invalida(m2, { andou: 5, registro: [90] })
    expect(decides(m1, { andou: 0 }, { andou: 1 })).toBe(false)
    expect(decides(m1, { andou: 1 }, { andou: 1, registro: [15, null] })).toBe(true)
    expect(decides(m2, { andou: 9 }, { andou: 10 })).toBe(true)
  })
})

describe('C24 · O menor contorno', () => {
  const m1 = momento(24, 1)
  const m2 = momento(24, 2)
  const lista1 = [
    [2, 6],
    [3, 4],
  ]

  test('M1: guardar; escolher antes de listar todos; a lista completa abre a medida', () => {
    expect(check(m1, { lista: [[2, 6]] })).toMatchObject({
      feedback: 'Guardou 2 × 6. Tem outro retângulo? Mude as linhas.',
    })
    expect(check(m1, { lista: [[2, 6]], escolha: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Antes, confira todas as escolhas.',
    })
    expect(check(m1, { lista: lista1 })).toMatchObject({
      feedback: 'Todos na lista! Agora meça o contorno de 2 × 6.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { lista: lista1, registro: [16, null] })).toMatchObject({
      feedback: 'Isso: 16. Agora o contorno de 3 × 4.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { lista: lista1, registro: [16, 14] })).toMatchObject({
      feedback: 'Todos medidos! Qual tem o menor contorno? Toque nele na lista.',
      marks: ['etapa-3'],
    })
  })

  test('M1: contorno errado (some os 4 lados), a área, a metade; o maior não é o menor', () => {
    expect(check(m1, { lista: lista1, registro: [14, null] })).toMatchObject(
      erro('Some os 4 lados: 2 + 6 + 2 + 6.', ['etapa-2', 'linha-1', 'lacuna', 'lacuna-0']),
    )
    expect(check(m1, { lista: lista1, registro: [12, null] })).toMatchObject({
      feedback: '12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.',
    })
    expect(check(m1, { lista: lista1, registro: [8, null] })).toMatchObject({
      feedback: 'Isso é só a metade. Some os 4 lados: 2 + 6 + 2 + 6.',
    })
    expect(check(m1, { lista: lista1, registro: [16, 14], escolha: 1 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Compare os números do contorno: tem um menor.',
      marks: ['etapa-3', 'linha-1'],
    })
  })

  test('M2: a ordem da lista não importa; 4 × 6 deitado também vale', () => {
    const lista = [
      [4, 6],
      [1, 24],
      [8, 3],
      [2, 12],
    ]
    expect(check(m2, { lista })).toMatchObject({
      feedback: 'Todos na lista! Agora meça o contorno de 4 × 6.',
    })
    expect(check(m2, { lista, registro: [null, null, null, 24] })).toMatchObject({
      feedback: '24 são os quadradinhos de dentro. Some os 4 lados: 4 + 6 + 4 + 6.',
      marks: ['etapa-2', 'linha-0', 'lacuna', 'lacuna-3'],
    })
    expect(check(m2, { lista, registro: [null, null, null, 20] })).toMatchObject({
      feedback: 'Isso: 20. Agora o contorno de 1 × 24.',
    })
    expect(check(m2, { lista, registro: [25, null, null, 20] })).toMatchObject({
      feedback: 'Isso é só a metade. Some os 4 lados: 1 + 24 + 1 + 24.',
    })
    expect(check(m2, { lista, registro: [50, 28, 22, 20], escolha: 0 })).toMatchObject({
      result: 'passed',
    })
  })

  test('repetido, girado, sobra ou escolher antes de medir não é jogada', () => {
    invalida(m1, { lista: [[1, 12]] })
    invalida(m1, { lista: [[12, 1]] })
    invalida(m1, { lista: [[5, 2]] })
    invalida(m1, { lista: [[2, 6]], registro: [16, null] })
    invalida(m1, { lista: lista1, registro: [16, null], escolha: 2 })
    invalida(m2, {
      lista: [
        [3, 8],
        [8, 3],
      ],
    })
    valida(m1, { lista: [[2, 6]], escolha: 0 })
    expect(decides(m1, { lista: [] }, { lista: [[2, 6]] })).toBe(true)
    expect(decides(m1, { linhas: 1 }, { linhas: 2 })).toBe(false)
    expect(decides(m1, { lista: lista1 }, { lista: lista1, registro: [16, null] })).toBe(true)
  })
})

describe('C25 · Triângulos dentro do polígono', () => {
  const m1 = momento(25, 1)
  const m2 = momento(25, 2)
  const todas1 = [2, 3, 4, 5, 6, 7]
  const todas2 = [5, 2, 4, 3]

  test('M1: as 6 diagonais abrem a contagem (etapa 2); 7 abre a soma (etapa 3)', () => {
    expect(check(m1, { diagonais: [4] })).toMatchObject({ feedback: '1 diagonal. Tem mais?' })
    expect(check(m1, { diagonais: todas1 })).toMatchObject({
      feedback: '6 diagonais! O polígono virou triângulos. Quantos triângulos?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { diagonais: todas1, registro: [7, null] })).toMatchObject({
      feedback: '7 triângulos. Cada um tem 180°. Quanto é 7 × 180?',
      marks: ['etapa-3'],
    })
  })

  test('M1: 9 triângulos (conte os pintados); 6 são as diagonais; 1620 usa os lados', () => {
    expect(check(m1, { diagonais: todas1, registro: [9, null] })).toMatchObject(
      erro('Conte os triângulos pintados.', ['etapa-2', 'triangulos', 'lacuna', 'lacuna-0']),
    )
    expect(check(m1, { diagonais: todas1, registro: [6, null] })).toMatchObject({
      feedback: '6 são as diagonais. Conte os triângulos pintados.',
    })
    expect(check(m1, { diagonais: todas1, registro: [7, 1620] })).toMatchObject(
      erro('1620 usa os 9 lados. Use os 7 triângulos: 7 × 180.', ['etapa-3', 'lacuna', 'lacuna-1']),
    )
    expect(check(m1, { diagonais: todas1, registro: [7, 1160] })).toMatchObject({
      feedback: 'Confira a conta: 7 × 100 + 7 × 80.',
    })
  })

  test('M2: 1260 é para 9 lados; 1080 conte de novo; 720 conta as diagonais', () => {
    expect(check(m2, { diagonais: todas2 })).toMatchObject({
      feedback: 'Pronto! Conte os triângulos. Qual é a soma dos ângulos?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { diagonais: todas2, registro: [1260] })).toMatchObject({
      feedback: '1260 é para 9 lados.',
      marks: ['etapa-2', 'triangulos', 'lacuna', 'lacuna-0'],
    })
    expect(check(m2, { diagonais: todas2, registro: [1080] })).toMatchObject({
      feedback: 'Conte de novo os triângulos.',
    })
    expect(check(m2, { diagonais: todas2, registro: [720] })).toMatchObject({
      feedback: '4 são as diagonais. Conte os triângulos pintados.',
    })
    expect(check(m2, { diagonais: todas2, registro: [540] })).toMatchObject({
      feedback: 'Conte os triângulos pintados. Cada um tem 180°.',
    })
  })

  test('lado, repetida, ou número antes das diagonais não é jogada', () => {
    invalida(m1, { diagonais: [1] })
    invalida(m1, { diagonais: [8] })
    invalida(m1, { diagonais: [4, 4] })
    invalida(m1, { diagonais: [2, 3], registro: [7, null] })
    invalida(m1, { diagonais: todas1, registro: [6, 1080] })
    invalida(m2, { diagonais: [6] })
    expect(decides(m1, { diagonais: [] }, { diagonais: [2] })).toBe(false)
    expect(decides(m1, { diagonais: [2, 3, 4, 5, 6] }, { diagonais: todas1 })).toBe(true)
  })

  test('o Inventor: pentágono e hexágono (5 e 6 lados) na mesma mecânica', () => {
    for (const lados of [5, 6]) {
      const config = FaiscaGameConfigSchema.parse({
        mechanic: 'aula_con_diagonais',
        momento: 1,
        lados,
        lacunas: [
          { caixas: 1, max: 1 },
          { caixas: 3, max: 4 },
        ],
      })
      const solution = FaiscaGameSolutionSchema.parse({
        mechanic: 'aula_con_diagonais',
        registro: [{ certo: lados - 2 }, { certo: (lados - 2) * 180 }],
        explanation: 'Isso!',
      })
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const item = { config, solution }
      const todas = Array.from({ length: lados - 3 }, (_, i) => i + 2)
      expect(check(item, { diagonais: todas })).toMatchObject({
        feedback: `${lados - 3} diagonais! O polígono virou triângulos. Quantos triângulos?`,
      })
      expect(
        check(item, { diagonais: todas, registro: [lados - 2, (lados - 2) * 180] }),
      ).toMatchObject({ result: 'passed' })
      expect(() =>
        parseFaiscaGameState(config, stateOf(item, { diagonais: [lados - 1] })),
      ).toThrow()
    }
  })
})
