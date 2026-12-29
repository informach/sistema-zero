import { describe, expect, test } from 'bun:test'
import { AULAS_INVENTOR, AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { REVISAO_DO_INVENTOR } from '../src/activity-games/explorador/inventor-revisao'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { N1_AULAS } from '../src/activity-games/explorador/n1-aulas'
import { N2_AULAS } from '../src/activity-games/explorador/n2-aulas'
import { N3_AULAS } from '../src/activity-games/explorador/n3-aulas'
import { NR1_AULAS } from '../src/activity-games/explorador/nr1-aulas'
import { NR2_AULAS } from '../src/activity-games/explorador/nr2-aulas'
import {
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  type FaiscaGamePlay,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  parseFaiscaGameState,
} from '../src/activity-games/schemas'
import {
  ACTIVITY_INTERACTION_VERSION,
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'

/**
 * A revisão do "Faça você" do Inventor (22/12/2026): o curso (`AULAS_INVENTOR`) é a base com a
 * revisão por cima; a base (`AULAS_INVENTOR_BASE`), que o Arquiteto e o Realizador leem, não muda.
 */

type Patch = Record<string, unknown>
type Sol = Readonly<{
  explanation: string
  previsao: number
  porque: Readonly<{ certo: number; falas: readonly string[] }>
  falas?: readonly string[]
}>
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_INVENTOR[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const base = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_INVENTOR_BASE[aula]?.[m - 1]
  if (!item) throw new Error(`Momento da base ausente: aula ${aula}, momento ${m}`)
  return item
}
/** A jogada com a previsão já feita (o passo do Inventor) e o `patch` do brinquedo. */
const check = (item: AulaFaiscaMomento, patch: Patch) => {
  const start = createFaiscaGameState(item.config)
  const state = {
    ...start,
    play: { ...start.play, previsao: sol(item).previsao, ...patch } as FaiscaGamePlay,
  }
  expect(() => parseFaiscaGameState(item.config, state)).not.toThrow()
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const fala = (item: AulaFaiscaMomento, patch: Patch) => {
  const result = check(item, patch)
  expect(result.result).toBe('not_yet')
  return result.feedback
}

// As jogadas que chegam ao fim do brinquedo (as mesmas dos testes da base, `aulas-inventor-n*` e `-nr*`).
const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))
const cartao = (forma: string, pintura: string) => ({ forma, pintura })
const ciclo1 = { marcados: [0, 1, 2], blocos: 17, parou: true }
const porcento1 = { novas: 2, nova: true, tirado: 2 }
const escala1 = { regua: true, medida: 3, tocados: [1, 0, 2] }
const lista16 = [
  [2, 8],
  [4, 4],
]
const VENCE: Readonly<Record<string, Patch>> = {
  '1-1': { casas: [2, 0, 1], registro: [840] },
  '1-2': { casas: [2, 0, 1] },
  '2-1': { corte: 9, metade: 'direita', cortes: [3, 6], terco: 3, registro: [9, 3, 6] },
  '2-2': { corte: 3, metade: 'direita', cortes: [1, 2], terco: 1, registro: [2] },
  '3-1': { ...porcento1, registro: [160, 960, 240, 720] },
  '3-2': { novas: 3, nova: true, tirado: 0, registro: [585] },
  '4-1': { ...escala1, registro: [24000, 240] },
  '4-2': { regua: true, medida: 3, tocados: [0, 1, 2], registro: [30] },
  '5-1': { grupos: 5, viuSobra: true, registro: [5, 1] },
  '5-2': { testes: [0, 1], registro: [2, 2, 2] },
  '6-1': { trio: 1, grupos: [[0], [1], [2]], paridade: ['impar', 'impar'], registro: [15] },
  '6-2': {
    dominos: [
      { r: 0, c: 0, d: 'h' },
      { r: 0, c: 2, d: 'v' },
      { r: 2, c: 0, d: 'h' },
    ],
    contou: true,
    registro: [1],
  },
  '7-1': { A: 2, B: 2, registro: [36, 36] },
  '7-2': { A: 3, B: 2, registro: [48] },
  '8-1': { pedaco: 'volta', registro: [4, 2, 5] },
  '8-2': { pedaco: 'fora', registro: [4] },
  '9-1': { ...ciclo1, registro: [1], figura: 'estrela' },
  '9-2': { blocos: 19, parou: true, figura: 'quadrado' },
  '10-1': { caminho: 'xxxyyyy', registro: [400, 20] },
  '10-2': { caminho: 'xxxyyyy', registro: [40] },
  '11-1': { diagonais: [2, 3], registro: [3, 540] },
  '11-2': { diagonais: [4, 2, 3], registro: [720] },
  '12-1': { tirou: true, registro: [56, 47] },
  '12-2': { tirou: true, registro: [52] },
  '13-1': { camadas: 2, despejos: 3, registro: [60, 20] },
  '13-2': { camadas: 2, despejos: 3, registro: [32] },
  '14-1': {
    casas: Array.from({ length: 20 }, (_, k) => k).filter((k) => k !== 17),
    registro: [20, 19],
  },
  '14-2': {
    casas: Array.from({ length: 15 }, (_, k) => k).filter((k) => k !== 3),
    registro: [14],
  },
  '15-1': { postas: em(0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0), registro: [10, 11] },
  '15-2': { postas: em(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 2), registro: [16] },
  '16-1': {
    tirada: 1,
    fracoes: [
      [2, 7],
      [1, 6],
      [2, 42],
    ],
  },
  '16-2': {
    tirada: 0,
    fracoes: [
      [null, null],
      [3, 7],
      [12, 56],
    ],
  },
  '17-1': { leu: true, olhou: true, conclusao: 'liso', desenho: 'liso' },
  '17-2': {
    cartoes: [
      cartao('circulo', 'liso'),
      cartao('circulo', 'listrado'),
      cartao('quadrado', 'liso'),
      cartao('triangulo', 'listrado'),
    ],
  },
  '18-1': { jogadas: [1, 1, -1, 1], registro: [1, 1] },
  '18-2': { jogadas: [1, 1, 1], registro: [12, 13] },
  '19-1': { tirados: [9, 9], registro: [8, 4, 17] },
  '19-2': { registro: [11, 4, 19] },
  '20-1': { lugar: [1, 2, 0], registro: [8, 8] },
  '20-2': { mudou: true, registro: [8, 15] },
  '21-1': { pedaco: 'volta', registro: [10, 5, 6] },
  '21-2': { pedaco: 'fora', registro: [9] },
  '22-1': { regiao: 1, registro: [20, 12, 38] },
  '22-2': { regiao: 1, registro: [28] },
  '23-1': { trocas: [1, 1, 0, 0], registro: [5, 2, 6, 3, 5007] },
  '23-2': { trocas: [1, 1, 1, 0], registro: [4535, 7003] },
  '24-1': { corteLargura: 1, corteAltura: 2, registro: [null, 30, 240, null, 688] },
  '24-2': { corteLargura: 1, corteAltura: 0, registro: [200, 70, 60, 21, 351] },
  '25-1': { tiradas: aulaDivisaoEtapas(1647, 8), registro: [205, 7] },
  '25-2': { tiradas: aulaDivisaoEtapas(860, 7), registro: [6] },
  '26-1': { diagonais: [2, 3, 4, 5, 6], registro: [6, 1080] },
  '26-2': { diagonais: [2, 3, 4, 5, 6, 7, 8, 9, 10], registro: [1800] },
  '27-1': { casas: [null, 2, null, 3, null, 0, null, 1, null], registro: [45, 15] },
  '27-2': { casas: [null, 3, null, 4, null, 0, 2, 1, null], registro: [18] },
  '28-1': { desfeitos: [1, 0], registro: [12, 6, 17] },
  '28-2': { desfeitos: [1, 0], registro: [8] },
  '29-1': { caixas: [5, 5, 5, 5, 5, 1, 0, 0], registro: [1, 6] },
  '29-2': { caixas: [6, 6, 6, 6, 6, 6, 2, 0, 0], registro: [7] },
  '30-1': { registro: [8000, 650], pesos: [100, 100, 100, 100, 100, 100, 50] },
  '30-2': { registro: [9000, 625], pesos: [100, 100, 100, 100, 100, 100, 25] },
  '31-1': { andou: 5, registro: [30, 120] },
  '31-2': { andou: 8, registro: [105] },
  '32-1': { lista: lista16, registro: [20, 16], escolha: 2 },
  '32-2': {
    lista: [
      [1, 20],
      [2, 10],
      [4, 5],
    ],
    registro: [42, 24, 18],
    escolha: 2,
  },
}

const todos = () =>
  Object.entries(AULAS_INVENTOR).flatMap(([aula, par]) =>
    par.map((item, i) => ({ aula: Number(aula), m: (i + 1) as 1 | 2, item })),
  )

/** A estrutura sem os textos: os números, as listas e os campos (só os textos podem mudar). */
const semTextos = (valor: unknown): unknown => {
  if (typeof valor === 'string') return ''
  if (Array.isArray(valor)) return valor.map(semTextos)
  if (valor && typeof valor === 'object')
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, semTextos(v)]))
  return valor
}

describe('a revisão do Faça você do Inventor (22/12/2026)', () => {
  test('a base continua sendo os grupos NR1, NR2 e N1 a N3, e o curso tem as mesmas 32 aulas', () => {
    const grupos = { ...NR1_AULAS, ...NR2_AULAS, ...N1_AULAS, ...N2_AULAS, ...N3_AULAS }
    expect(Object.keys(AULAS_INVENTOR_BASE).sort()).toEqual(Object.keys(grupos).sort())
    for (const [aula, par] of Object.entries(grupos))
      expect(AULAS_INVENTOR_BASE[Number(aula)]).toBe(par as never)
    expect(Object.keys(AULAS_INVENTOR).map(Number)).toEqual(
      Array.from({ length: 32 }, (_, i) => i + 1),
    )
    // O momento sem revisão é o mesmo objeto da base.
    for (const { aula, m, item } of todos())
      if (!REVISAO_DO_INVENTOR[aula]?.[m - 1]) expect(item).toBe(base(aula, m))
  })

  test('cada momento do curso é válido, a solução fica no servidor e a jogada certa passa', () => {
    expect(todos()).toHaveLength(64)
    for (const { aula, m, item } of todos()) {
      const chave = `${aula}-${m}`
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect({ chave, issue: faiscaGameSolutionIssue(config, solution) }).toEqual({
        chave,
        issue: null,
      })
      expect(item.prompt.length).toBeLessThanOrEqual(120)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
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
      for (const privado of ['explanation', 'falas', 'erros', 'outro', 'realce'])
        expect(learner).not.toContain(`"${privado}"`)
      // A jogada certa da base, com a previsão e o porquê certo, ainda passa com a festa de antes.
      const vence = VENCE[chave]
      if (!vence) throw new Error(`Sem a jogada certa de ${chave}`)
      const passou = check(item, { ...vence, porque: sol(item).porque.certo })
      expect({ chave, result: passou.result }).toEqual({ chave, result: 'passed' })
      expect(passou.feedback).toBe(sol(base(aula, m)).explanation)
    }
  })

  test('só os textos mudam: os números, a festa e o porquê certo são os da base', () => {
    for (const { aula, m, item } of todos()) {
      const antes = base(aula, m)
      const { semAntecipar, ...config } = item.config as Patch
      if (semAntecipar !== undefined) expect(semAntecipar).toBe(true)
      expect(semTextos(config)).toEqual(semTextos(antes.config))
      expect(semTextos(item.solution)).toEqual(semTextos(antes.solution))
      expect(item.config.mechanic).toBe(antes.config.mechanic)
      expect(sol(item).explanation).toBe(sol(antes).explanation)
      expect(sol(item).porque.falas[sol(item).porque.certo]).toBe(sol(item).explanation)
      expect(item.rever).toBe(antes.rever)
      // A primeira fala dos passos é o pedido.
      if (sol(antes).falas?.[0] === antes.prompt) expect(sol(item).falas?.[0]).toBe(item.prompt)
    }
    // A base, que outras faixas leem, segue sem o interruptor.
    for (const par of Object.values(AULAS_INVENTOR_BASE))
      for (const item of par) expect(item.config).not.toHaveProperty('semAntecipar')
  })

  test('os pedidos revisados: uma ação por vez, sem o dado que a tela já mostra', () => {
    expect(momento(1, 1).prompt).toBe('Forme o maior número. Siga o plano: comece pela centena.')
    expect(momento(15, 2).prompt).toBe(
      'Agora a meta é 4 numa caixa. Monte o pior caso: toque numa caixa para pôr.',
    )
    expect(momento(20, 1).prompt).toBe('Ponha as barras em ordem: a menor à esquerda.')
    expect(momento(26, 2).prompt).not.toContain('ache a soma')
    expect(momento(32, 1).prompt.length).toBeLessThan(base(32, 1).prompt.length)
    // Sem nada feito, o balão repete o pedido novo (a primeira fala dos passos).
    for (const [aula, m] of [
      [15, 2],
      [20, 1],
      [20, 2],
    ] as const)
      expect(fala(momento(aula, m), {})).toBe(momento(aula, m).prompt)
  })

  test('as falas novas de erro aparecem nas jogadas erradas', () => {
    const casos: readonly (readonly [number, 1 | 2, Patch, string])[] = [
      [
        1,
        1,
        { casas: [2, 0, 1], registro: [12] },
        'Somar os algarismos não forma o número. Cada cartão vale pela casa em que está.',
      ],
      [3, 1, { ...porcento1, registro: [160, 961] }, 'Confira: o valor de antes mais o aumento.'],
      [4, 1, { ...escala1, registro: [23999] }, 'Olhe o contador: quanto vale cada cm do mapa?'],
      [
        6,
        1,
        { trio: 0, grupos: [[0, 1, 2]], registro: [14] },
        'Conte de novo: os dois primeiros cartões e depois o terceiro.',
      ],
      [
        6,
        2,
        { ...VENCE['6-2'], registro: [0] },
        'Conte as casas de 2 em 2. A conta chega certinho no fim?',
      ],
      [7, 1, { A: 2, registro: [37] }, 'A toca a cada 12 s. Qual toque vem depois do 24?'],
      [7, 2, { A: 3, B: 2, registro: [24] }, 'A toca de 16 em 16: não toca aos 24.'],
      [7, 2, { A: 3, B: 2, registro: [32] }, 'A toca aos 32, mas B não. Olhe a trilha de B.'],
      [8, 1, { pedaco: 'fora', registro: [10] }, 'Tirar o pedaço é subtrair, não somar.'],
      [21, 1, { pedaco: 'fora', registro: [12] }, 'Tirar o pedaço é subtrair, não somar.'],
      [
        9,
        1,
        { ...ciclo1, registro: [1], figura: 'circulo' },
        'Conte a sobra a partir do começo do bloco.',
      ],
      [
        9,
        2,
        { blocos: 19, parou: true, figura: 'estrela' },
        'A estrela abre o bloco. Pule blocos até o 57: sobra alguma posição?',
      ],
      [
        10,
        1,
        { caminho: 'xxxyyyy', registro: [28] },
        '12 + 16 soma os lados. Aqui some os dois quadrados.',
      ],
      [
        13,
        1,
        { camadas: 2, despejos: 3, registro: [60, 57] },
        '60 − 3 tira 3. A pirâmide enche um terço do prisma.',
      ],
      [
        13,
        2,
        { camadas: 2, despejos: 3, registro: [16] },
        'O terço é do prisma inteiro, não da base.',
      ],
      [
        14,
        1,
        { ...VENCE['14-1'], registro: [20] },
        'Isso, 20 pares ao todo. Agora tire o proibido.',
      ],
      [15, 1, { ...VENCE['15-1'], registro: [10, 12] }, 'Conte também a peça que fez 3.'],
      [
        18,
        1,
        { jogadas: [1, 1, -1, 1], registro: [1, 0] },
        '+2 ou −2 põe ou tira um par inteiro. E a peça sem par, sai?',
      ],
      [18, 2, { jogadas: [1, 1, 1], registro: [27] }, 'Aqui é somar, não multiplicar.'],
      [
        28,
        1,
        { desfeitos: [1, 0], registro: [12, 6, 12] },
        'Falta o + 5: rode os dois passos da máquina.',
      ],
      [
        19,
        1,
        { tirados: [9, 9], registro: [8, 4, 13] },
        'Faltou uma peça: são duas peças e mais as soltas.',
      ],
      [
        20,
        2,
        { mudou: true, registro: [8, 16] },
        'Confira: some as três medidas de agora e divida por 3.',
      ],
      [22, 1, { regiao: 1, registro: [21] }, 'Confira: dos que usam A, tire os que estão no meio.'],
      [
        23,
        1,
        { trocas: [1, 1, 0, 0], registro: [5, 2, 6, 3, 2243] },
        'Para conferir, some o resultado com o número de baixo.',
      ],
      [
        24,
        2,
        { ...VENCE['24-2'], registro: [200, 70, 60, 21, 221] },
        'Faltaram dois retângulos. Some as quatro áreas.',
      ],
      [
        26,
        2,
        { ...VENCE['26-2'], registro: [2160] },
        '12 × 180 conta um por lado. Conte os triângulos pintados.',
      ],
      [
        27,
        2,
        { ...VENCE['27-2'], registro: [15] },
        'Os números agora vão de 2 a 10. Some todos de novo e reparta em 3.',
      ],
      [
        32,
        1,
        { lista: lista16, registro: [16] },
        '16 são os quadradinhos de dentro. O contorno soma os 4 lados.',
      ],
    ]
    for (const [aula, m, patch, esperada] of casos) {
      const chave = `${aula}-${m}`
      expect({ chave, fala: fala(momento(aula, m), patch) }).toEqual({ chave, fala: esperada })
      // A mesma jogada na base ainda dá a fala de antes (a base não muda).
      expect(fala(base(aula, m), patch)).not.toBe(esperada)
    }
  })

  test('com semAntecipar, as falas fixas não dizem o número da lacuna ainda vazia', () => {
    expect(fala(momento(5, 1), { grupos: 5 })).toBe('Ainda cabe outro? Tente mais um grupo de 3.')
    expect(fala(base(5, 1), { grupos: 5 })).toBe(
      '5 grupos. Ainda cabe outro? Tente mais um grupo de 3.',
    )
    expect(fala(momento(5, 2), { testes: [0, 1], registro: [2, 2] })).not.toContain('resto 2')
    expect(fala(momento(1, 2), { casas: [2, 1, 0] })).not.toContain('7 rende')
    expect(fala(momento(18, 1), { jogadas: [1, 1, -1, 1] })).not.toContain('ímpares')
  })
})
