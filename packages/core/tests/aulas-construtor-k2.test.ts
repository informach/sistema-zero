import { describe, expect, test } from 'bun:test'
import { AULAS_CONSTRUTOR_BASE } from '../src/activity-games/aulas-construtor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import {
  caminhosSoma,
  girosFalaSeta,
  montarCoberto,
  montarCobertura,
} from '../src/activity-games/explorador/k2'
import { K2_AULAS } from '../src/activity-games/explorador/k2-aulas'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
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
  const item = K2_AULAS[aula]?.[m - 1]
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
/** Confere a jogada (que precisa ser válida: passa pelo parse do estado). */
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) => {
  const state = parseFaiscaGameState(item.config, stateOf(item, patch))
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()
/** O erro da SPEC devolve o seu porquê e as marcas da lacuna. */
const erro = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[],
) => expect(check(item, patch)).toMatchObject({ result: 'not_yet', feedback, marks })

/** A cobertura toda deitada do tabuleiro 4 × 6 (12 dominós). */
const deitados = Array.from({ length: 12 }, (_, k) => ({
  r: Math.floor(k / 3),
  c: (k % 3) * 2,
  o: 'h',
}))

describe('aulas do Construtor, grupo 2 (aulas 6–10)', () => {
  test('as cinco aulas têm os dois momentos, com as mecânicas e o tema do grupo', () => {
    expect(Object.keys(K2_AULAS).map(Number)).toEqual([6, 7, 8, 9, 10])
    const mecanicas = [
      'aula_con_montar',
      'aula_con_giros',
      'aula_con_area',
      'aula_con_tabela',
      'aula_con_caminhos',
    ]
    for (const [k, mechanic] of mecanicas.entries()) {
      const pair = K2_AULAS[k + 6]
      expect(pair).toHaveLength(2)
      expect(AULAS_CONSTRUTOR_BASE[k + 6]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = item.config as Record<string, unknown>
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe('#0b7a54')
        expect((config.plano as string[]).length).toBeGreaterThanOrEqual(2)
      }
    }
  })

  test('cada momento é válido, sem erro editorial, e o começo não passa', () => {
    for (const pair of Object.values(K2_AULAS))
      for (const item of pair) {
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(evaluateFaiscaGame(config, solution, start).result).toBe('not_yet')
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
        // Os números certos e os porquês ficam só na solução.
        const learner = JSON.stringify(toLearnerActivityInteraction(definition))
        expect(learner).not.toContain('"solution"')
        expect(learner).not.toContain('lacunas')
        expect(learner).not.toContain('"certo"')
        expect(learner).not.toContain('proximos')
        expect(learner).not.toContain('explanation')
      }
  })

  test('erros editoriais: números que não fecham com o material', () => {
    const certo = (item: AulaFaiscaMomento, i: number, valor: number) => {
      const solution = item.solution as unknown as { lacunas: { certo: number }[] }
      const lacunas = solution.lacunas.map((lacuna, k) =>
        k === i ? { ...lacuna, certo: valor, erros: [] } : lacuna,
      )
      return faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(item.config),
        FaiscaGameSolutionSchema.parse({ ...item.solution, lacunas }),
      )
    }
    expect(certo(momento(6, 1), 0, 13)).not.toBeNull()
    expect(certo(momento(6, 2), 0, 24)).not.toBeNull()
    expect(certo(momento(7, 1), 1, 2)).not.toBeNull()
    expect(certo(momento(8, 2), 0, 42)).not.toBeNull()
    expect(certo(momento(9, 1), 1, 10)).not.toBeNull()
    expect(certo(momento(10, 2), 3, 14)).not.toBeNull()
    // A config como objeto solto: o spread da união inteira de configs é complexo demais para o tsc.
    const com = (aula: number, m: 1 | 2, extra: object): unknown => ({
      ...(momento(aula, m).config as object),
      ...extra,
    })
    const bad = [
      com(6, 2, { tabuleiro: [3, 3] }),
      com(8, 1, { contas: ['sobra', 'total'] }),
      com(8, 1, { pedaco: { x: 5, y: 0, w: 3, h: 2 } }),
      com(9, 1, { proibido: [2, 0] }),
      com(10, 1, {
        pontos: [
          [3, 2],
          [2, 2],
          [3, 1],
        ],
      }),
      com(10, 2, { toque: [] }),
      com(6, 1, { card: { options: [], toyPrompt: 'x' } }),
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
  })
})

describe('C06 · Montar sem perder nada', () => {
  const m1 = momento(6, 1)
  const m2 = momento(6, 2)

  test('M1: a camada errada acende a vista de cima, com o porquê de cada erro', () => {
    expect(check(m1, {})).toMatchObject({ result: 'not_yet', marks: ['etapa-1'] })
    const marcas = ['lacuna', 'lacuna-0', 'vista-cima', 'realce']
    erro(m1, { registro: [24] }, 'Isso é o bloco todo. Uma camada é o que se vê de cima.', marcas)
    erro(m1, { registro: [8] }, '6 + 2 soma os lados. Conte os quadradinhos de cima.', marcas)
    erro(m1, { registro: [10] }, 'Veja de cima e conte os quadradinhos.', marcas)
  })

  test('M1: 12 pede as camadas (etapa-2); o total errado mostra as camadas; 24 passa', () => {
    expect(check(m1, { registro: [12, null] })).toMatchObject({
      result: 'not_yet',
      feedback: 'Isso! Uma camada tem 12. Quantas camadas há? Veja de frente.',
      marks: ['etapa-2'],
    })
    erro(m1, { registro: [12, 12] }, 'Essa é uma camada só. Olhe de frente: são duas.', [
      'lacuna',
      'lacuna-1',
      'etapa-2',
      'vista-frente2',
    ])
    const escondido = 'Você contou só as faces que aparecem. Tem cubinho escondido.'
    for (const valor of [16, 20])
      erro(m1, { registro: [12, valor] }, escondido, [
        'lacuna',
        'lacuna-1',
        'etapa-2',
        'vista-camadas',
      ])
    erro(m1, { registro: [12, 30] }, 'Junte as duas camadas de 12.', [
      'lacuna',
      'lacuna-1',
      'etapa-2',
      'vista-camadas',
    ])
    expect(check(m1, { registro: [12, 24] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! Duas camadas de 12: o bloco tem 24 cubinhos.',
    })
  })

  test('M2: qualquer cobertura vale; coberto pede os dominós; 24 explica; 12 passa', () => {
    expect(check(m2, { pecas: deitados.slice(0, 5) })).toMatchObject({ marks: ['etapa-1'] })
    const mista = [
      { r: 0, c: 0, o: 'v' },
      { r: 0, c: 1, o: 'h' },
      ...(montarCobertura(
        [4, 6],
        [
          { r: 0, c: 0, o: 'v' },
          { r: 0, c: 1, o: 'h' },
        ],
      ) ?? []),
    ]
    expect(montarCoberto([4, 6], mista as never)).toBe(true)
    expect(check(m2, { pecas: mista })).toMatchObject({
      feedback: 'Tudo coberto, sem buraco! Quantos dominós você usou?',
      marks: ['etapa-2'],
    })
    erro(m2, { pecas: deitados, registro: [24] }, '24 são os quadradinhos. Cada dominó cobre 2.', [
      'lacuna',
      'lacuna-0',
      'etapa-2',
      'pisca',
    ])
    erro(m2, { pecas: deitados, registro: [11] }, 'Conte as peças no tabuleiro, uma por uma.', [
      'lacuna',
      'lacuna-0',
      'etapa-2',
      'pisca',
    ])
    expect(check(m2, { pecas: mista, registro: [12] })).toMatchObject({
      result: 'passed',
      feedback: '12 dominós cobrem os 24 quadradinhos. Girar não muda o tamanho da peça.',
    })
  })

  test('M2: peça fora da borda, em cima de outra, ou número antes de cobrir não é jogada', () => {
    invalida(m2, { pecas: [{ r: 0, c: 5, o: 'h' }] })
    invalida(m2, { pecas: [{ r: 3, c: 0, o: 'v' }] })
    invalida(m2, {
      pecas: [
        { r: 0, c: 0, o: 'h' },
        { r: 0, c: 1, o: 'h' },
      ],
    })
    invalida(m2, { pecas: deitados.slice(0, 3), registro: [12] })
    // Um quadradinho isolado: nenhum dominó cobre o resto.
    expect(
      montarCobertura(
        [4, 6],
        [
          { r: 0, c: 1, o: 'v' },
          { r: 1, c: 0, o: 'h' },
        ],
      ),
    ).toBeNull()
  })

  test('decide: só o número que entra no registro', () => {
    expect(decides(m2, {}, { pecas: deitados })).toBe(false)
    expect(decides(m2, { pecas: deitados }, { pecas: deitados, registro: [12] })).toBe(true)
    expect(decides(m1, { registro: [12] }, { registro: [12, 24] })).toBe(true)
  })
})

describe('C07 · A roda que gira', () => {
  const m1 = momento(7, 1)
  const m2 = momento(7, 2)

  test('M1: antes dos 12 passos, girar; em 12, as voltas', () => {
    expect(check(m1, { passos: 3 })).toMatchObject({ marks: ['etapa-1'] })
    expect(check(m1, { passos: 8 })).toMatchObject({ marks: ['etapa-2'] })
    expect(check(m1, { passos: 12 })).toMatchObject({
      feedback: '12 passos! Complete o registro: quantas voltas inteiras?',
      marks: ['etapa-2'],
    })
    invalida(m1, { passos: 13 })
    invalida(m1, { passos: 8, registro: [3] })
  })

  test('M1: os porquês das voltas e dos quartos; a seta', () => {
    const voltas = ['lacuna', 'lacuna-0', 'etapa-2']
    erro(
      m1,
      { passos: 12, registro: [12] },
      '12 são os passos. Cada 4 passos fazem uma volta.',
      voltas,
    )
    erro(
      m1,
      { passos: 12, registro: [4] },
      '4 são os quartos de uma volta. Conte as voltas.',
      voltas,
    )
    erro(
      m1,
      { passos: 12, registro: [5] },
      'Conte os grupos de 4 passos: cada grupo é uma volta.',
      voltas,
    )
    expect(check(m1, { passos: 12, registro: [3] })).toMatchObject({
      feedback: 'Isso, 3 voltas. E quantos quartos sobram depois delas?',
      marks: ['etapa-3'],
    })
    const quartos = ['lacuna', 'lacuna-1', 'etapa-3']
    erro(
      m1,
      { passos: 12, registro: [3, 12] },
      'Cada 4 quartos é uma volta e a roda volta ao início.',
      quartos,
    )
    erro(
      m1,
      { passos: 12, registro: [3, 4] },
      '4 quartos fecham mais uma volta. Sobra algum passo?',
      quartos,
    )
    expect(check(m1, { passos: 12, registro: [3, 0] })).toMatchObject({
      feedback: 'Sobram 0 quartos. Para onde a seta aponta?',
      marks: ['etapa-3', 'setas'],
    })
    erro(
      m1,
      { passos: 12, registro: [3, 0], direcao: 1 },
      'Para a direita seria 1 quarto a mais. Sobraram 0.',
      ['etapa-3', 'setas', 'seta-1'],
    )
    erro(
      m1,
      { passos: 12, registro: [3, 0], direcao: 2 },
      'Para baixo seriam 2 quartos a mais. Sobraram 0.',
      ['etapa-3', 'setas', 'seta-2'],
    )
    expect(check(m1, { passos: 12, registro: [3, 0], direcao: 0 })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 12 passos = 3 voltas + 0 quartos. A seta volta para cima.',
    })
    expect(girosFalaSeta(3, 0)).toBe('Para a esquerda seriam 3 quartos a mais. Sobraram 0.')
  })

  test('M2: 14 passos, só os quartos: 14, 3 e 4 explicam; 2 passa', () => {
    const marcas = ['lacuna', 'lacuna-0', 'etapa-2']
    erro(
      m2,
      { passos: 14, registro: [14] },
      'Cada 4 quartos é uma volta e a roda volta ao início.',
      marcas,
    )
    erro(
      m2,
      { passos: 14, registro: [3] },
      '3 são as voltas inteiras. A pergunta é o que sobra.',
      marcas,
    )
    erro(
      m2,
      { passos: 14, registro: [4] },
      '4 quartos já fecham uma volta. Conte o que sobra.',
      marcas,
    )
    erro(
      m2,
      { passos: 14, registro: [6] },
      'Tire as voltas de 4. Conte os passos que ficam fora delas.',
      marcas,
    )
    expect(check(m2, { passos: 14, registro: [2] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 14 passos = 3 voltas + 2 quartos. Sobram 2 quartos.',
    })
    invalida(m2, { passos: 14, registro: [2], direcao: 0 })
  })

  test('decide: o número no registro e a seta; girar não', () => {
    expect(decides(m1, { passos: 3 }, { passos: 4 })).toBe(false)
    expect(decides(m1, { passos: 12 }, { passos: 12, registro: [3] })).toBe(true)
    expect(
      decides(m1, { passos: 12, registro: [3, 0] }, { passos: 12, registro: [3, 0], direcao: 0 }),
    ).toBe(true)
  })
})

describe('C08 · Tirar um pedaço', () => {
  const m1 = momento(8, 1)
  const m2 = momento(8, 2)

  test('M1: a área toda (12 mostra as linhas); 35 pede para tirar; tirar abre o que sobra', () => {
    expect(check(m1, {})).toMatchObject({ marks: ['etapa-1'] })
    erro(m1, { registro: [12] }, '5 mais 7 não conta os quadradinhos. São 5 linhas de 7.', [
      'lacuna',
      'lacuna-0',
      'etapa-1',
      'linhas',
    ])
    erro(m1, { registro: [30] }, 'Conte: são 5 linhas, cada uma com 7 quadradinhos.', [
      'lacuna',
      'lacuna-0',
      'etapa-1',
      'linhas',
    ])
    expect(check(m1, { registro: [35] })).toMatchObject({
      feedback: 'Isso, 35! Agora tire o pedaço: arraste para fora ou toque nele.',
      marks: ['etapa-2'],
    })
    expect(check(m1, { registro: [35], tirou: true })).toMatchObject({ marks: ['etapa-3'] })
    invalida(m1, { tirou: true })
    invalida(m1, { registro: [35, 29] })
  })

  test('M1: o que sobra: 35 era antes, maior diminui, outro aponta o pedaço; 29 passa', () => {
    const base = { tirou: true }
    erro(m1, { ...base, registro: [35, 35] }, '35 era antes de tirar.', [
      'lacuna',
      'lacuna-1',
      'etapa-3',
      'buraco',
    ])
    erro(m1, { ...base, registro: [35, 41] }, 'Tirar diminui. O pedaço saiu do retângulo.', [
      'lacuna',
      'lacuna-1',
      'etapa-3',
      'buraco',
    ])
    erro(m1, { ...base, registro: [35, 28] }, 'Confira: 35 menos os 6 quadradinhos do pedaço.', [
      'lacuna',
      'lacuna-1',
      'etapa-3',
      'buraco',
    ])
    expect(check(m1, { ...base, registro: [35, 29] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! A área toda é 35. Tirando 6, sobram 29 quadradinhos.',
    })
  })

  test('M2: sem o registro do meio: 42, 26 (contorno), 48 e outro; 36 passa', () => {
    expect(check(m2, {})).toMatchObject({ marks: ['etapa-2'] })
    const base = { tirou: true }
    erro(m2, { ...base, registro: [42] }, '42 era antes de tirar.', [
      'lacuna',
      'lacuna-0',
      'etapa-3',
      'buraco',
    ])
    erro(m2, { ...base, registro: [26] }, '26 é o contorno. A área conta os quadradinhos.', [
      'lacuna',
      'lacuna-0',
      'etapa-3',
      'contorno',
    ])
    erro(m2, { ...base, registro: [48] }, 'Tirar diminui.', [
      'lacuna',
      'lacuna-0',
      'etapa-3',
      'buraco',
    ])
    erro(m2, { ...base, registro: [50] }, 'Tirar diminui.', [
      'lacuna',
      'lacuna-0',
      'etapa-3',
      'buraco',
    ])
    erro(m2, { ...base, registro: [30] }, 'Confira: a área toda, 6 linhas de 7, menos o pedaço.', [
      'lacuna',
      'lacuna-0',
      'etapa-3',
      'linhas',
    ])
    expect(check(m2, { ...base, registro: [36] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 42 menos 6: sobram 36 quadradinhos.',
    })
    invalida(m2, { registro: [36] })
  })

  test('decide: só o número; tirar o pedaço a tela guia', () => {
    expect(decides(m1, { registro: [35] }, { registro: [35], tirou: true })).toBe(false)
    expect(decides(m1, { registro: [35], tirou: true }, { registro: [35, 29], tirou: true })).toBe(
      true,
    )
  })
})

describe('C09 · A tabela dos pares', () => {
  const m1 = momento(9, 1)
  const m2 = momento(9, 2)
  // M1: 2 × 5, a lua no triângulo (casa 7) é proibida. M2: 4 × 4, o coração no quadrado (casa 9).
  const cheia1 = [0, 1, 2, 3, 4, 5, 6, 8, 9]
  const cheia2 = Array.from({ length: 16 }, (_, k) => k).filter((k) => k !== 9)

  test('M1: a tabela antes; o proibido não entra na jogada', () => {
    expect(check(m1, { casas: [0, 1] })).toMatchObject({ marks: ['etapa-1'] })
    invalida(m1, { casas: [7] })
    invalida(m1, { casas: [0, 1], registro: [10] })
    expect(check(m1, { casas: cheia1 })).toMatchObject({
      feedback: 'Tabela pronta. Registro: quantos pares há ao todo, contando o proibido?',
      marks: ['etapa-1'],
    })
  })

  test('M1: 2 × 5 (7 e 9 explicam), depois 10 − 1 (10 e 8 explicam); 9 passa', () => {
    const casas = cheia1
    const todos = ['lacuna', 'lacuna-0', 'etapa-1', 'contas-todas']
    erro(
      m1,
      { casas, registro: [7] },
      '2 mais 5 conta as peças, não os pares. Cada linha tem 5 casas.',
      todos,
    )
    erro(
      m1,
      { casas, registro: [9] },
      '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
      todos,
    )
    erro(m1, { casas, registro: [12] }, 'Conte as casas: 2 linhas de 5.', todos)
    expect(check(m1, { casas, registro: [10] })).toMatchObject({
      feedback: 'Isso, 10 pares ao todo. Agora tire o proibido: 10 − 1.',
      marks: ['etapa-2'],
    })
    const podem = ['lacuna', 'lacuna-1', 'etapa-2']
    erro(m1, { casas, registro: [10, 10] }, '10 conta o proibido também. Tire ele.', [
      ...podem,
      'proibido',
    ])
    erro(m1, { casas, registro: [10, 8] }, 'Só um par é proibido. Tire só ele.', [
      ...podem,
      'proibido',
    ])
    erro(m1, { casas, registro: [10, 5] }, 'Confira: 10 menos o par proibido.', podem)
    expect(check(m1, { casas, registro: [10, 9] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 10 pares ao todo, menos 1 proibido: 9.',
    })
  })

  test('M2: 4 × 4 com um proibido: 16, 8 e outro; 15 passa', () => {
    const casas = cheia2
    const marcas = ['lacuna', 'lacuna-0', 'etapa-2']
    expect(check(m2, { casas })).toMatchObject({
      feedback: 'Tabela pronta. Quantos pares podem ser feitos?',
      marks: ['etapa-2'],
    })
    erro(m2, { casas, registro: [16] }, '16 é a tabela toda. Um par é proibido.', [
      ...marcas,
      'proibido',
    ])
    erro(m2, { casas, registro: [8] }, '4 mais 4 conta as peças, não os pares.', [
      ...marcas,
      'contas',
    ])
    erro(m2, { casas, registro: [14] }, 'Conte os pares de cada linha e some.', [
      ...marcas,
      'contas',
    ])
    expect(check(m2, { casas, registro: [15] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 16 pares na tabela, menos o proibido: 15.',
    })
  })
})

describe('C10 · O mapa dos caminhos', () => {
  const m1 = momento(10, 1)
  const m2 = momento(10, 2)

  test('as somas das entradas', () => {
    expect([
      caminhosSoma(1, 1),
      caminhosSoma(3, 1),
      caminhosSoma(2, 2),
      caminhosSoma(3, 2),
    ]).toEqual([2, 4, 6, 10])
    expect(caminhosSoma(4, 2)).toBe(15)
  })

  test('M1: primeiro um caminho (5 passos); depois o mapa de somas', () => {
    expect(check(m1, { caminho: 'RU' })).toMatchObject({ marks: ['etapa-1'] })
    invalida(m1, { caminho: 'RRRR' })
    invalida(m1, { caminho: 'RU', registro: [4] })
    expect(check(m1, { caminho: 'RURRU' })).toMatchObject({
      feedback: 'Quantos caminhos ao todo? Some as entradas. Toque num ponto vazio.',
      marks: ['etapa-2'],
    })
    // O ponto (2, 2) precisa do (3, 1)? Não: das entradas (2, 1) e (1, 2), que já vêm somadas.
    expect(check(m1, { caminho: 'RURRU', registro: [null, 6] })).toMatchObject({
      feedback: 'Isso! Toque noutro ponto vazio.',
    })
    // A estrela antes das entradas não é jogada.
    invalida(m1, { caminho: 'RURRU', registro: [null, null, 10] })
  })

  test('M1: a soma errada faz as entradas piscarem; 4, 6 e, na estrela, 10', () => {
    const caminho = 'RRRUU'
    erro(m1, { caminho, registro: [3] }, 'Some as duas entradas: a de baixo e a da esquerda.', [
      'lacuna',
      'lacuna-0',
      'entradas',
      'etapa-2',
    ])
    expect(check(m1, { caminho, registro: [4, 6] })).toMatchObject({
      feedback: 'Isso! Agora a estrela.',
      marks: ['etapa-3'],
    })
    erro(
      m1,
      { caminho, registro: [4, 6, 6] },
      'Some as duas entradas: a de baixo e a da esquerda.',
      ['lacuna', 'lacuna-2', 'entradas', 'etapa-3'],
    )
    expect(check(m1, { caminho, registro: [4, 6, 10] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 10 caminhos chegam à estrela: 3 para a direita e 2 para cima.',
    })
  })

  test('M2: a linha 1 por toque, a 2 pelo teclado; 6 na estrela explica; 15 passa', () => {
    expect(check(m2, {})).toMatchObject({ marks: ['etapa-1'] })
    invalida(m2, { caminho: 'R' })
    invalida(m2, { tocados: [1] })
    expect(check(m2, { tocados: [0, 1, 2, 3] })).toMatchObject({
      feedback: 'Isso! Toque noutro ponto vazio.',
      marks: ['etapa-1'],
    })
    const tocados = [0, 1, 2, 3]
    erro(m2, { tocados, registro: [2] }, 'Some as duas entradas: a de baixo e a da esquerda.', [
      'lacuna',
      'lacuna-0',
      'entradas',
      'etapa-1',
    ])
    expect(check(m2, { tocados, registro: [3, 6, 10] })).toMatchObject({
      feedback: 'Isso! Agora a estrela.',
      marks: ['etapa-2'],
    })
    erro(
      m2,
      { tocados, registro: [3, 6, 10, 6] },
      '6 é só para 2 e 2. Continue somando até a estrela.',
      ['lacuna', 'lacuna-3', 'entradas', 'etapa-2'],
    )
    erro(
      m2,
      { tocados, registro: [3, 6, 10, 14] },
      'Some as duas entradas: a de baixo e a da esquerda.',
      ['lacuna', 'lacuna-3', 'entradas', 'etapa-2'],
    )
    expect(check(m2, { tocados, registro: [3, 6, 10, 15] })).toMatchObject({
      result: 'passed',
      feedback: 'Isso! 15 caminhos chegam à estrela.',
    })
  })

  test('decide: só o número digitado num ponto', () => {
    expect(decides(m1, { caminho: 'RRRU' }, { caminho: 'RRRUU' })).toBe(false)
    expect(decides(m2, {}, { tocados: [0] })).toBe(false)
    expect(decides(m2, { tocados: [0, 1, 2, 3] }, { tocados: [0, 1, 2, 3], registro: [3] })).toBe(
      true,
    )
  })
})

describe('o kit do Inventor sobre as mecânicas do grupo (previsão + porquê)', () => {
  const previsao = { pergunta: 'O que acontece?', opcoes: ['Isto', 'Aquilo'] } as const
  const porque = {
    pergunta: 'Por quê?',
    itens: ['Porque sim.', 'Porque a conta fecha.', 'Porque testei.'],
  } as const
  const porqueSolucao = { certo: 1, falas: ['Não é isso.', 'Isso mesmo!', 'Testar não prova.'] }
  const certas: [number, 1 | 2, Record<string, unknown>][] = [
    [6, 1, { registro: [12, 24] }],
    [6, 2, { pecas: deitados, registro: [12] }],
    [7, 1, { passos: 12, registro: [3, 0], direcao: 0 }],
    [7, 2, { passos: 14, registro: [2] }],
    [8, 1, { tirou: true, registro: [35, 29] }],
    [8, 2, { tirou: true, registro: [36] }],
    [9, 1, { casas: [0, 1, 2, 3, 4, 5, 6, 8, 9], registro: [10, 9] }],
    [
      9,
      2,
      { casas: Array.from({ length: 16 }, (_, k) => k).filter((k) => k !== 9), registro: [15] },
    ],
    [10, 1, { caminho: 'RRRUU', registro: [4, 6, 10] }],
    [10, 2, { tocados: [0, 1, 2, 3], registro: [3, 6, 10, 15] }],
  ]
  for (const [aula, m, jogada] of certas)
    test(`aula ${aula}, momento ${m}: pede a previsão, depois o porquê, e passa com o certo`, () => {
      const base = momento(aula, m)
      const item: AulaFaiscaMomento = {
        ...base,
        config: { ...base.config, previsao, porque } as never,
        solution: { ...base.solution, previsao: 0, porque: porqueSolucao } as never,
      }
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(check(item, jogada)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, { ...jogada, previsao: 0 })).toMatchObject({
        result: 'not_yet',
        feedback: 'Por quê?',
        marks: ['porque', 'previsao-certa'],
      })
      expect(check(item, { ...jogada, previsao: 1, porque: 2 })).toMatchObject({
        feedback: 'Testar não prova.',
        marks: ['porque', 'porque-2', 'previsao-diferente'],
      })
      expect(check(item, { ...jogada, previsao: 0, porque: 1 })).toMatchObject({
        result: 'passed',
        feedback: 'Isso mesmo!',
      })
      expect(decides(item, { ...jogada, previsao: 0 }, { ...jogada, previsao: 0, porque: 1 })).toBe(
        true,
      )
    })
})
