import { describe, expect, test } from 'bun:test'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { X2_AULAS } from '../src/activity-games/explorador/x2-aulas'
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
  const item = X2_AULAS[aula]?.[m - 1]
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

describe('aulas do Explorador, grupo 2 (E05–E09)', () => {
  test('as cinco aulas têm os dois momentos da aula e, em 6, 7 e 9, mais um', () => {
    expect(Object.keys(X2_AULAS).map(Number)).toEqual([5, 6, 7, 8, 9])
    const mecanicas = [
      'aula_exp_regua',
      'aula_exp_direita',
      'aula_exp_tabela',
      'aula_exp_grafico',
      'aula_exp_balanca',
    ]
    for (const [k, mechanic] of mecanicas.entries()) {
      const aula = k + 5
      const pair = X2_AULAS[aula]
      // O terceiro momento (criar ou o desafio) usa o quadro do conteúdo do ano.
      const criar = [6, 7, 9].includes(aula)
      expect(pair).toHaveLength(criar ? 3 : 2)
      expect(pair?.[2]?.config.mechanic === 'aula_exp_ano').toBe(criar)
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
    for (const pair of Object.values(X2_AULAS))
      for (const item of pair) {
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
        // Os protótipos não têm botão: o toque que decide já confere. O de criar tem.
        expect(faiscaGameHasCheckButton(config)).toBe(config.mechanic === 'aula_exp_ano')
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

  test('erros editoriais: cartão, fita fora da régua, estrela fora, proibido fora, balança torta', () => {
    const bad = [
      {
        mechanic: 'aula_exp_regua',
        momento: 1,
        regua: 10,
        inicio: 5,
        fim: 8,
        cartas: [4, 5, 8],
      },
      { mechanic: 'aula_exp_regua', momento: 1, regua: 6, inicio: 5, fim: 8, cartas: [3, 5] },
      { mechanic: 'aula_exp_regua', momento: 2, metros: 4, centimetros: 535, cartas: [35, 135] },
      {
        mechanic: 'aula_exp_direita',
        momento: 1,
        colunas: 4,
        linhas: 4,
        direita: 4,
        cima: 2,
        cartas: [4, 6],
      },
      { mechanic: 'aula_exp_direita', momento: 2, pedidos: ['frente'], cartas: [1, 2] },
      {
        mechanic: 'aula_exp_tabela',
        momento: 2,
        simbolos: ['estrela', 'lua'],
        molduras: ['circulo', 'quadrado'],
        proibido: [2, 0],
        cartas: [3, 4],
      },
      {
        mechanic: 'aula_exp_grafico',
        momento: 2,
        linhas: [
          { fruta: 'maca', quantas: 5 },
          { fruta: 'banana', quantas: 6 },
          { fruta: 'uva', quantas: 3 },
        ],
        chegam: { linha: 1, quantas: 2 },
        cartas: [14, 16],
      },
      {
        mechanic: 'aula_exp_balanca',
        momento: 2,
        incognita: 'caixa',
        quantas: 2,
        soltas: 4,
        direita: 11,
        cartas: [4, 6],
      },
      {
        mechanic: 'aula_exp_balanca',
        momento: 1,
        incognita: 'grande',
        quantas: 2,
        soltas: 0,
        direita: 6,
        cartas: [2, 3],
        card: { options: [1, 2, 3, 4, 5], toyPrompt: 'Mexa.' },
      },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const item = momento(5, 1)
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(item.config),
        FaiscaGameSolutionSchema.parse({ ...item.solution, resposta: 8 }),
      ),
    ).not.toBeNull()
  })
})

describe('E05 · A fita na régua', () => {
  const m1 = momento(5, 1)
  const m2 = momento(5, 2)

  test('M1: a fita começa no 5; 8 acende os centímetros, 5 marca o começo', () => {
    expect(createFaiscaGameState(m1.config).play).toMatchObject({ fita: 5, resposta: null })
    expect(check(m1, { resposta: 8 })).toMatchObject({
      result: 'not_yet',
      feedback: '8 é onde ela termina. Ela começou no 5.',
      marks: ['carta-8', 'vaos'],
    })
    expect(check(m1, { resposta: 5 })).toMatchObject({
      result: 'not_yet',
      feedback: '5 é onde ela começa.',
      marks: ['carta-5', 'inicio'],
    })
  })

  test('M1: 3 abre a etapa 2 (levar ao zero); no 2 ainda não; no zero passa', () => {
    expect(check(m1, { resposta: 3 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Acertou! Toque na fita rosa para levar até o zero.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { resposta: 3, fita: 2 })).toMatchObject({ marks: ['etapa-2'] })
    expect(check(m1, { resposta: 3, fita: 0 })).toMatchObject({
      result: 'passed',
      feedback: 'Do zero, a ponta chega no 3. A fita mede 3 cm.',
    })
  })

  test('M1: mexer a fita antes de prever, ou para fora da régua, não é jogada', () => {
    invalida(m1, { fita: 0 })
    invalida(m1, { resposta: 3, fita: 8 })
    invalida(m1, { resposta: 4 })
  })

  test('M2: trocar os 4 metros, depois a diferença; 431 e 31 explicam; 35 passa', () => {
    expect(check(m2, { trocados: [2, 0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque em cada metro para trocar por 100 centímetros.',
      marks: ['etapa-1'],
    })
    const trocados = [0, 1, 2, 3]
    expect(check(m2, { trocados })).toMatchObject({
      feedback: '4 m são 400 cm. Qual é a diferença?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { trocados, resposta: 431 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Não dá para tirar 4 de 435: o 4 é metro, o 435 é centímetro.',
      marks: ['carta-431', 'metros'],
    })
    expect(check(m2, { trocados, resposta: 31 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Olhe só o pedaço da fita de baixo que passa do 400.',
      marks: ['carta-31', 'marcos'],
    })
    expect(check(m2, { trocados, resposta: 35 })).toMatchObject({
      result: 'passed',
      feedback: 'De 400 até 435: a diferença é 35 cm.',
    })
    invalida(m2, { trocados: [0, 1], resposta: 35 })
    invalida(m2, { trocados: [0, 0] })
  })

  test('decide: a carta e a fita que chega ao zero; trocar metros, não', () => {
    expect(decides(m1, {}, { resposta: 8 })).toBe(true)
    expect(decides(m1, { resposta: 3 }, { resposta: 3, fita: 2 })).toBe(false)
    expect(decides(m1, { resposta: 3, fita: 2 }, { resposta: 3, fita: 0 })).toBe(true)
    expect(decides(m2, { trocados: [0] }, { trocados: [0, 1] })).toBe(false)
    expect(decides(m2, { trocados: [0, 1, 2] }, { trocados: [0, 1, 2, 3] })).toBe(false)
    const trocados = [0, 1, 2, 3]
    expect(decides(m2, { trocados }, { trocados, resposta: 35 })).toBe(true)
  })
})

describe('E06 · A direita de quem anda', () => {
  const m1 = momento(6, 1)
  const m2 = momento(6, 2)
  const caminho = ['dir', 'dir', 'dir', 'dir', 'cima', 'cima']

  test('M1: andar até a estrela, depois a carta; 4 é só a direita; 6 passa', () => {
    expect(check(m1, { passos: ['dir', 'dir'] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Leve a Debinha até a estrela. Um passo de cada vez.',
      marks: ['etapa-1'],
    })
    expect(check(m1, { passos: caminho })).toMatchObject({
      feedback: 'Quantos passos ela deu?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { passos: caminho, resposta: 4 })).toMatchObject({
      result: 'not_yet',
      feedback: '4 é só para a direita. Conte os para cima também.',
      marks: ['carta-4', 'cima'],
    })
    expect(check(m1, { passos: caminho, resposta: 8 })).toMatchObject({
      result: 'not_yet',
      feedback: '8 é demais. Conte os números do caminho.',
      marks: ['carta-8', 'passos'],
    })
    // Com curvas também são 6.
    const curvas = ['dir', 'cima', 'dir', 'dir', 'cima', 'dir']
    expect(check(m1, { passos: curvas, resposta: 6 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 4 para a direita e 2 para cima: 6 passos.',
    })
  })

  test('M1: o passo que afasta da estrela e a carta antes de chegar não são jogada', () => {
    invalida(m1, { passos: ['dir', 'dir', 'dir', 'dir', 'dir'] })
    invalida(m1, { passos: ['cima', 'cima', 'cima'] })
    invalida(m1, { passos: ['dir'], resposta: 6 })
  })

  test('M2: de frente, a direita dele é a seta da esquerda; os erros dizem o porquê', () => {
    expect(check(m2, { setas: ['dir'] })).toMatchObject({
      result: 'not_yet',
      feedback:
        'Essa é a direita da tela. Imagine você no lugar do Dedé, olhando para onde ele olha.',
      marks: ['seta-dir', 'mao'],
    })
    expect(check(m2, { setas: ['baixo'] })).toMatchObject({
      feedback: 'Essa é para a frente dele. Ele vai virar, não seguir reto.',
      marks: ['seta-baixo'],
    })
    expect(check(m2, { setas: ['cima'] })).toMatchObject({
      feedback: 'Essa é para trás dele. Ele vai virar para um lado.',
      marks: ['seta-cima'],
    })
  })

  test('M2: a certa abre a etapa 2 (de costas); a esquerda dele explica; a direita passa', () => {
    expect(check(m2, { setas: ['esq'] })).toMatchObject({
      result: 'not_yet',
      feedback:
        'Isso! De frente, a direita dele é a nossa esquerda. Agora de costas: e a direita DELE?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { setas: ['esq', 'esq'] })).toMatchObject({
      result: 'not_yet',
      feedback:
        'Essa é a esquerda dele. Agora ele está de costas para nós. Veja a mão direita dele.',
      marks: ['etapa-2', 'seta-esq', 'mao'],
    })
    expect(check(m2, { setas: ['esq', 'cima'] })).toMatchObject({
      feedback: 'Essa é para a frente dele. Ele vai virar, não seguir reto.',
      marks: ['etapa-2', 'seta-cima'],
    })
    expect(check(m2, { setas: ['esq', 'dir'] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! A direita dele depende de para onde ele olha.',
    })
    // O segundo pedido só vem depois de acertar o primeiro.
    invalida(m2, { setas: ['dir', 'dir'] })
  })

  test('decide: a carta (andar, não); cada seta tocada', () => {
    expect(decides(m1, { passos: ['dir'] }, { passos: ['dir', 'dir'] })).toBe(false)
    expect(decides(m1, { passos: caminho }, { passos: caminho, resposta: 6 })).toBe(true)
    expect(decides(m2, {}, { setas: ['dir'] })).toBe(true)
    expect(decides(m2, { setas: ['dir'] }, { setas: ['esq'] })).toBe(true)
    expect(decides(m2, { setas: ['esq'] }, { setas: ['esq', 'dir'] })).toBe(true)
    expect(decides(m2, { setas: ['esq'] }, { setas: ['esq'] })).toBe(false)
  })
})

describe('E07 · A tabela das combinações', () => {
  const m1 = momento(7, 1)
  const m2 = momento(7, 2)
  const todas1 = Array.from({ length: 15 }, (_, i) => i)
  // A tabela 4 × 4 sem a casa proibida (linha 2, coluna 1 = casa 9).
  const todas2 = Array.from({ length: 16 }, (_, i) => i).filter((i) => i !== 9)

  test('M1: encher a tabela, depois a carta; 8 e 18 mostram os pares de cada linha', () => {
    expect(check(m1, { casas: [0, 1, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque numa casa para fazer o par. Ou toque no símbolo para testar cada moldura.',
      marks: ['etapa-1'],
    })
    expect(check(m1, { casas: todas1 })).toMatchObject({
      feedback: 'A tabela está cheia. Quantos pares diferentes?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { casas: todas1, resposta: 8 })).toMatchObject({
      result: 'not_yet',
      feedback: '5 mais 3 conta as peças, não os pares. Conte os pares de cada linha.',
      marks: ['carta-8', 'contas'],
    })
    expect(check(m1, { casas: todas1, resposta: 18 })).toMatchObject({
      feedback: '18 é demais. Conte os pares linha por linha.',
      marks: ['carta-18', 'contas'],
    })
    expect(check(m1, { casas: todas1, resposta: 15 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 5 símbolos, 3 molduras cada: 15 pares.',
    })
  })

  test('M2: o proibido fica fora; 16 pisca o cadeado; 8 conta as peças; 15 passa', () => {
    expect(check(m2, { casas: todas2 })).toMatchObject({
      feedback: 'Pronto, só o proibido ficou fora. Quantos pares podem ser feitos?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { casas: todas2, resposta: 16 })).toMatchObject({
      result: 'not_yet',
      feedback: '16 é a tabela toda. Um par é proibido.',
      marks: ['carta-16', 'proibido'],
    })
    expect(check(m2, { casas: todas2, resposta: 8 })).toMatchObject({
      feedback: '4 mais 4 conta as peças, não os pares. Conte os pares de cada linha.',
      marks: ['carta-8', 'contas'],
    })
    expect(check(m2, { casas: todas2, resposta: 15 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 16 pares na tabela, menos o proibido: 15.',
    })
  })

  test('o par proibido, a casa repetida e a carta antes da tabela cheia não são jogada', () => {
    invalida(m2, { casas: [9] })
    invalida(m1, { casas: [0, 0] })
    invalida(m1, { casas: [0, 1], resposta: 15 })
  })

  test('decide: só a carta (encher a tabela, o componente guia)', () => {
    expect(decides(m1, { casas: [0] }, { casas: [0, 1] })).toBe(false)
    expect(decides(m1, { casas: todas1 }, { casas: todas1, resposta: 8 })).toBe(true)
  })
})

describe('E08 · A tabela e o gráfico', () => {
  const m1 = momento(8, 1)
  const m2 = momento(8, 2)

  test('M1: somar as três barras, depois o total; 8 faltou uma barra; 11 passa', () => {
    expect(check(m1, { somadas: [0, 2] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Toque em cada barra para juntar no total.',
      marks: ['etapa-1'],
    })
    const somadas = [0, 1, 2]
    expect(check(m1, { somadas })).toMatchObject({
      feedback: 'Qual é o total?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { somadas, resposta: 8 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Faltou uma barra. Some as três.',
      marks: ['carta-8', 'total'],
    })
    expect(check(m1, { somadas, resposta: 13 })).toMatchObject({
      feedback: '13 é demais. Confira o número de cada barra.',
    })
    expect(check(m1, { somadas, resposta: 11 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 5 mais 3 mais 3: 11 frutas.',
    })
  })

  test('M2: prever a barra (a errada explica), +1 duas vezes e o total', () => {
    expect(check(m2, { prevista: 0 })).toMatchObject({
      result: 'not_yet',
      feedback: 'As maçãs não mudaram: chegaram bananas.',
      marks: ['barra-0'],
    })
    expect(check(m2, { prevista: 2 })).toMatchObject({
      feedback: 'As uvas não mudaram: chegaram bananas.',
      marks: ['barra-2'],
    })
    expect(check(m2, { prevista: 1 })).toMatchObject({
      feedback: 'Isso, a da banana. Agora toque +1 na linha da banana, uma vez para cada banana.',
      marks: ['etapa-2'],
    })
    expect(check(m2, { prevista: 1, mais: 1 })).toMatchObject({ marks: ['etapa-2'] })
    expect(check(m2, { prevista: 1, mais: 2 })).toMatchObject({
      feedback: 'E o total agora?',
      marks: ['etapa-3'],
    })
    expect(check(m2, { prevista: 1, mais: 2, resposta: 15 })).toMatchObject({
      result: 'not_yet',
      feedback: 'Chegaram 2, não 4.',
      marks: ['etapa-3', 'carta-15', 'total'],
    })
    expect(check(m2, { prevista: 1, mais: 2, resposta: 11 })).toMatchObject({
      feedback: '11 era antes. Chegaram mais 2 bananas.',
    })
    expect(check(m2, { prevista: 1, mais: 2, resposta: 13 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Só a barra da banana mudou. 11 mais 2: 13.',
    })
  })

  test('M2: +1 sem prever a banana, demais ou a carta antes não são jogada', () => {
    invalida(m2, { prevista: 0, mais: 1 })
    invalida(m2, { prevista: 1, mais: 3 })
    invalida(m2, { prevista: 1, mais: 1, resposta: 13 })
    invalida(m1, { somadas: [0, 1], resposta: 11 })
  })

  test('decide: a barra prevista e a carta; somar e +1, não', () => {
    expect(decides(m1, { somadas: [0] }, { somadas: [0, 1] })).toBe(false)
    expect(decides(m1, { somadas: [0, 1, 2] }, { somadas: [0, 1, 2], resposta: 11 })).toBe(true)
    expect(decides(m2, {}, { prevista: 0 })).toBe(true)
    expect(decides(m2, { prevista: 0 }, { prevista: 1 })).toBe(true)
    expect(decides(m2, { prevista: 1 }, { prevista: 1, mais: 1 })).toBe(false)
    expect(decides(m2, { prevista: 1, mais: 1 }, { prevista: 1, mais: 2 })).toBe(false)
    expect(decides(m2, { prevista: 1, mais: 2 }, { prevista: 1, mais: 2, resposta: 13 })).toBe(true)
  })
})

describe('E09 · A balança', () => {
  const m1 = momento(9, 1)
  const m2 = momento(9, 2)
  // M1: grandes 0 e 1; pequenas da direita 2…7. M2: caixas 0 e 1; soltas 2…5; direita 6…17.

  test('M1: tirar só de um lado inclina; um grande e três pequenas, depois a carta', () => {
    expect(check(m1, { fora: [0] })).toMatchObject({
      result: 'not_yet',
      feedback: 'A balança inclinou. Tire o mesmo dos dois lados.',
      marks: ['etapa-1', 'inclinada'],
    })
    expect(check(m1, { fora: [0, 2, 3] })).toMatchObject({ marks: ['etapa-1', 'inclinada'] })
    const fora = [0, 2, 3, 4]
    expect(check(m1, { fora })).toMatchObject({
      feedback: 'Quanto vale uma peça roxa?',
      marks: ['etapa-2'],
    })
    expect(check(m1, { fora, resposta: 6 })).toMatchObject({
      result: 'not_yet',
      feedback: '6 era para os dois grandes. Agora só tem um.',
      marks: ['carta-6', 'direita'],
    })
    expect(check(m1, { fora, resposta: 2 })).toMatchObject({
      feedback: 'Conte as pequenas que equilibram o grande.',
    })
    expect(check(m1, { fora, resposta: 3 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Um grande equilibra três pequenas: vale 3.',
    })
    // Começando pelas pequenas também vale.
    expect(check(m1, { fora: [2, 1, 3, 4], resposta: 3 })).toMatchObject({ result: 'passed' })
  })

  test('M1: tirar do lado que já subiu e a carta antes de equilibrar não são jogada', () => {
    invalida(m1, { fora: [0, 1] })
    invalida(m1, { fora: [2, 3] })
    invalida(m1, { fora: [0], resposta: 3 })
  })

  test('M2: tirar uma de cada lado até sobrar só as caixas; 8 é das duas; 4 passa', () => {
    expect(check(m2, { fora: [2] })).toMatchObject({
      feedback: 'A balança inclinou. Tire o mesmo dos dois lados.',
    })
    expect(check(m2, { fora: [2, 6] })).toMatchObject({
      feedback: 'Tire o mesmo dos dois lados.',
      marks: ['etapa-1'],
    })
    const fora = [2, 6, 7, 3, 4, 8, 9, 5]
    expect(check(m2, { fora })).toMatchObject({
      feedback: 'Quanto vale cada caixa?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { fora, resposta: 8 })).toMatchObject({
      result: 'not_yet',
      feedback: '8 é para as duas caixas juntas.',
      marks: ['carta-8', 'direita'],
    })
    expect(check(m2, { fora, resposta: 6 })).toMatchObject({
      feedback: 'Duas caixas de 6 dariam 12, não 8.',
    })
    expect(check(m2, { fora, resposta: 4 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 2 caixas valem 8: cada caixa vale 4.',
    })
  })

  test('M2: a caixa não sai', () => {
    invalida(m2, { fora: [0] })
  })

  test('decide: só a carta (tirar peças, o componente guia)', () => {
    expect(decides(m1, {}, { fora: [0] })).toBe(false)
    expect(decides(m1, { fora: [0, 2, 3, 4] }, { fora: [0, 2, 3, 4], resposta: 6 })).toBe(true)
    expect(decides(m2, { fora: [2] }, { fora: [2, 6] })).toBe(false)
  })
})
