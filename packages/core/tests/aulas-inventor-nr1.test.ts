import { describe, expect, test } from 'bun:test'
import { AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K1_AULAS } from '../src/activity-games/explorador/k1-aulas'
import { areaBorda, areaContorno, areaFalaTirou } from '../src/activity-games/explorador/k2'
import { K2_AULAS } from '../src/activity-games/explorador/k2-aulas'
import {
  aulaConMedianaFinais,
  aulaConMedianaMedia,
  aulaConMedianaPassos,
  aulaConMedianaValores,
} from '../src/activity-games/explorador/k3'
import { K3_AULAS } from '../src/activity-games/explorador/k3-aulas'
import { NR1_AULAS } from '../src/activity-games/explorador/nr1-aulas'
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

type Patch = Record<string, unknown>
type Kit = Readonly<{
  previsao: { pergunta: string; opcoes: readonly string[] }
  porque: { pergunta: string; itens: readonly string[] }
}>
type KitSolucao = Readonly<{
  previsao: number
  porque: { certo: number; falas: readonly string[] }
  explanation: string
}>

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = NR1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}
const kit = (item: AulaFaiscaMomento) => item.config as unknown as Kit
const kitSolucao = (item: AulaFaiscaMomento) => item.solution as unknown as KitSolucao
const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
/** Confere a jogada (que precisa ser válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) => {
  const state = parseFaiscaGameState(item.config, stateOf(item, patch))
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Patch) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

/**
 * Cada momento: o brinquedo certo (`vence`), a previsão escolhida no teste (como no `tNN.mjs`) e
 * a comparação que ela dá, os porquês dos cartões errados (exatos, da SPEC) e os erros do
 * brinquedo, cada um com o seu porquê.
 */
type Caso = Readonly<{
  aula: number
  m: 1 | 2
  mecanica: string
  tema: string
  vence: Patch
  prevista: number
  comparacao: 'previsao-certa' | 'previsao-diferente'
  porques: Readonly<Record<number, string>>
  erros: readonly (readonly [Patch, string])[]
}>

const A = '#7036a7'
const C = '#0b7a54'
const E = '#a51957'
const ciclo1 = { marcados: [0, 1, 2], blocos: 17, parou: true }
const fracoes1 = { corte: 9, metade: 'direita', cortes: [3, 6], terco: 3 }
const fracoes2 = { corte: 3, metade: 'direita', cortes: [1, 2], terco: 1 }
const porcento1 = { novas: 2, nova: true, tirado: 2 }
const porcento2 = { novas: 3, nova: true, tirado: 0 }
const escala1 = { regua: true, medida: 3, tocados: [1, 0, 2] }
const escala2 = { regua: true, medida: 3, tocados: [0, 1, 2] }
const cartao = (forma: string, pintura: string) => ({ forma, pintura })
const visto = { leu: true, olhou: true }

const CASOS: readonly Caso[] = [
  {
    aula: 1,
    m: 1,
    mecanica: 'aula_con_casas',
    tema: A,
    vence: { casas: [2, 0, 1], registro: [840] },
    prevista: 1,
    comparacao: 'previsao-diferente',
    porques: {
      0: 'Somar dá 12 em qualquer ordem. O que muda é a casa de cada cartão.',
      2: 'Zero na frente nem é centena: 048 é só 48.',
    },
    erros: [
      [{ casas: [0, null, null] }, 'Para o maior número, a centena recebe o maior cartão.'],
      [
        { casas: [2, 0, 1], registro: [12] },
        '8 + 4 + 0 soma os algarismos. Cada um vale pela casa: 800, 40 e 0.',
      ],
      [{ casas: [2, 0, 1], registro: [804] }, 'Leia na ordem das casas: centena, dezena, unidade.'],
    ],
  },
  {
    aula: 1,
    m: 2,
    mecanica: 'aula_con_casas',
    tema: A,
    vence: { casas: [2, 0, 1] },
    prevista: 0,
    comparacao: 'previsao-certa',
    porques: {
      0: 'Os dois têm três algarismos: 8, 7 e 0.',
      1: 'Em 870 o zero ficou na unidade, não no meio.',
    },
    erros: [
      [
        { casas: [2, 1, 0] },
        '807 não é o maior. A dezena vale mais que a unidade: o 7 rende mais nas dezenas.',
      ],
    ],
  },
  {
    aula: 2,
    m: 1,
    mecanica: 'aula_con_fracoes',
    tema: A,
    vence: { ...fracoes1, registro: [9, 3, 6] },
    prevista: 0,
    comparacao: 'previsao-diferente',
    porques: {
      0: 'Um terço de 18 seria 6. Aqui o terço é do resto.',
      1: 'Não se somam denominadores. Cada fração tem o seu inteiro.',
    },
    erros: [
      [{ ...fracoes1, registro: [9, 6] }, '6 é o terço de 18. O inteiro agora é o resto: 9.'],
      [{ ...fracoes1, registro: [9, 3, 9] }, 'Falta tirar o terço que você usou.'],
    ],
  },
  {
    aula: 2,
    m: 2,
    mecanica: 'aula_con_fracoes',
    tema: A,
    vence: { ...fracoes2, registro: [2] },
    prevista: 0,
    comparacao: 'previsao-certa',
    porques: {
      1: 'O terço usado é do resto, 3 peças: é 1, não 2.',
      2: 'Não se anulam: sobra um terço da barra.',
    },
    erros: [
      [{ ...fracoes2, registro: [4] }, 'O terço é do resto, 3 peças, não das 6.'],
      [{ ...fracoes2, registro: [3] }, 'Essa é a metade. Falta usar um terço do resto.'],
    ],
  },
  {
    aula: 3,
    m: 1,
    mecanica: 'aula_con_porcento',
    tema: A,
    vence: { ...porcento1, registro: [160, 960, 240, 720] },
    prevista: 0,
    comparacao: 'previsao-diferente',
    porques: {
      0: 'Se anulassem, voltaria a 800. Deu 720.',
      2: '20% de 800 são 160: duas colunas de 80.',
    },
    erros: [
      [
        { novas: 2, registro: [80, null, null, null] },
        '80 é 10%, uma coluna só. 20% são duas colunas.',
      ],
      [{ ...porcento1, registro: [160, 960, 200, null] }, 'Os 25% são do novo valor, 960.'],
    ],
  },
  {
    aula: 3,
    m: 2,
    mecanica: 'aula_con_porcento',
    tema: A,
    vence: { ...porcento2, registro: [585] },
    prevista: 0,
    comparacao: 'previsao-diferente',
    porques: {
      0: 'Porcentagens de bases diferentes não se subtraem: 25% de 780 é 195.',
      2: '25% é do novo valor, 780, não de 600.',
    },
    erros: [
      [{ ...porcento2, registro: [630] }, 'Não se subtraem: os 25% são de 780, não de 600.'],
      [{ ...porcento2, registro: [600] }, 'Aumentar 30% e tirar 25% não se anulam.'],
      [{ ...porcento2, registro: [780] }, 'Esse é depois do aumento. Falta tirar 25%.'],
    ],
  },
  {
    aula: 4,
    m: 1,
    mecanica: 'aula_con_escala',
    tema: A,
    vence: { ...escala1, registro: [24000, 240] },
    prevista: 1,
    comparacao: 'previsao-diferente',
    porques: {
      1: '1 m tem 100 cm. São 1000 m que fazem 1 km.',
      2: 'Tirar um zero divide por 10. Para metros, divida por 100.',
    },
    erros: [
      [{ regua: true, medida: 2 }, 'O segmento passa do 2. Olhe na régua onde ele termina.'],
      [{ ...escala1, registro: [24000, 2400] }, '1 m tem 100 cm, não 10.'],
      [{ ...escala1, registro: [24000, 24] }, '1 m tem 100 cm, não 1000.'],
    ],
  },
  {
    aula: 4,
    m: 2,
    mecanica: 'aula_con_escala',
    tema: A,
    vence: { ...escala2, registro: [30] },
    prevista: 2,
    comparacao: 'previsao-certa',
    porques: {
      0: 'O segmento continua com 3 cm. Mudou a escala.',
      2: 'Não se subtrai: cada cm vale 1000, então multiplica por 3.',
    },
    erros: [
      [{ ...escala2, registro: [3000] }, 'Isso está em centímetros. A pergunta pede metros.'],
      [{ ...escala2, registro: [300] }, '1 m tem 100 cm, não 10.'],
    ],
  },
  {
    aula: 9,
    m: 1,
    mecanica: 'aula_con_ciclo',
    tema: C,
    vence: { ...ciclo1, registro: [1], figura: 'estrela' },
    prevista: 1,
    comparacao: 'previsao-diferente',
    porques: {
      0: 'Par ou ímpar não decide: o bloco tem 3 símbolos.',
      2: 'Olhar o começo não basta. O resto por 3 decide.',
    },
    erros: [
      [{ ...ciclo1, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 54.'],
      [{ ...ciclo1, registro: [1], figura: 'circulo' }, 'Sobra 1: é o 1º do bloco.'],
    ],
  },
  {
    aula: 9,
    m: 2,
    mecanica: 'aula_con_ciclo',
    tema: C,
    vence: { blocos: 19, parou: true, figura: 'quadrado' },
    prevista: 1,
    comparacao: 'previsao-diferente',
    porques: {
      1: 'Resto zero quer dizer bloco completo: cai no último.',
      2: 'A posição 47 também termina em 7 e cai no círculo.',
    },
    erros: [
      [
        { blocos: 19, parou: true, figura: 'estrela' },
        'Sobra zero: a posição 57 fecha o 19º bloco.',
      ],
      [{ blocos: 19, parou: true, figura: 'circulo' }, 'Círculo fica no meio do bloco.'],
    ],
  },
  {
    aula: 11,
    m: 1,
    mecanica: 'aula_con_diagonais',
    tema: C,
    vence: { diagonais: [2, 3], registro: [3, 540] },
    prevista: 0,
    comparacao: 'previsao-diferente',
    porques: {
      0: '5 × 180 = 900. De um canto só saem 3 triângulos.',
      1: 'Medir parece, mas não prova. Os triângulos provam.',
    },
    erros: [
      [{ diagonais: [3] }, '1 diagonal. Tem mais?'],
      [
        { diagonais: [2, 3], registro: [2, null] },
        '2 são as diagonais. Conte os triângulos pintados.',
      ],
      [{ diagonais: [2, 3], registro: [5, null] }, '5 são os lados. Conte os triângulos pintados.'],
      [
        { diagonais: [2, 3], registro: [3, 900] },
        '5 × 180 conta um triângulo por lado; de um canto saem 3.',
      ],
      [{ diagonais: [2, 3], registro: [3, 500] }, 'Confira a conta: 3 × 100 + 3 × 80.'],
    ],
  },
  {
    aula: 11,
    m: 2,
    mecanica: 'aula_con_diagonais',
    tema: C,
    vence: { diagonais: [4, 2, 3], registro: [720] },
    prevista: 0,
    comparacao: 'previsao-certa',
    porques: {
      0: 'Lado não tem ângulo. Os ângulos estão nos cantos.',
      2: 'Não é dobrar. Conte os triângulos: são 4.',
    },
    erros: [
      [
        { diagonais: [4, 2, 3], registro: [1080] },
        '6 × 180 conta um por lado. De um canto saem 4 triângulos.',
      ],
      [{ diagonais: [4, 2, 3], registro: [540] }, '540 é do pentágono.'],
      [
        { diagonais: [4, 2, 3], registro: [360] },
        '3 são as diagonais. Conte os triângulos pintados.',
      ],
    ],
  },
  {
    aula: 12,
    m: 1,
    mecanica: 'aula_con_area',
    tema: C,
    vence: { tirou: true, registro: [56, 47] },
    prevista: 0,
    comparacao: 'previsao-diferente',
    porques: {
      0: 'Área conta quadradinhos; contorno mede a borda.',
      2: '47 é a área. O contorno continuou 30.',
    },
    erros: [
      [{ registro: [15] }, '7 mais 8 não conta os quadradinhos. São 7 linhas de 8.'],
      [{ tirou: true, registro: [56, 30] }, '30 é o contorno. A área conta os quadradinhos.'],
      [{ tirou: true, registro: [56, 56] }, '56 era antes de tirar.'],
      [{ tirou: true, registro: [56, 62] }, 'Tirar diminui. O pedaço saiu do retângulo.'],
      [{ tirou: true, registro: [56, 50] }, 'Confira: 56 menos os 9 quadradinhos do pedaço.'],
    ],
  },
  {
    aula: 12,
    m: 2,
    mecanica: 'aula_con_area',
    tema: C,
    vence: { tirou: true, registro: [52] },
    prevista: 0,
    comparacao: 'previsao-certa',
    porques: {
      1: '32 é o contorno. A área conta os quadradinhos.',
      2: 'Conta que bate por acaso não prova. 60 − 8 = 52 explica.',
    },
    erros: [
      [{ tirou: true, registro: [60] }, '60 era antes de tirar.'],
      [{ tirou: true, registro: [32] }, '32 é o contorno. A área conta os quadradinhos.'],
      [{ tirou: true, registro: [68] }, 'Tirar diminui.'],
      [{ tirou: true, registro: [40] }, 'Confira: a área toda, 6 linhas de 10, menos o pedaço.'],
    ],
  },
  {
    aula: 17,
    m: 1,
    mecanica: 'aula_con_pistas',
    tema: E,
    vence: { ...visto, conclusao: 'liso', desenho: 'liso' },
    prevista: 1,
    comparacao: 'previsao-certa',
    porques: {
      1: 'Maioria não garante. A regra sobre todo quadrado garante.',
      2: 'O cartão estava virado: quem garante é a regra.',
    },
    erros: [
      [{ ...visto, conclusao: 'listrado' }, 'Listrado não pode: a regra vale para todo quadrado.'],
      [
        { ...visto, conclusao: 'nao' },
        'Dá para saber, sim. A regra garante: todo quadrado é liso.',
      ],
      [
        { ...visto, conclusao: 'liso', desenho: 'listrado' },
        'Listrado não pode: o cartão é quadrado, e todo quadrado é liso.',
      ],
    ],
  },
  {
    aula: 17,
    m: 2,
    mecanica: 'aula_con_pistas',
    tema: E,
    vence: {
      cartoes: [
        cartao('circulo', 'liso'),
        cartao('circulo', 'listrado'),
        cartao('quadrado', 'liso'),
        cartao('triangulo', 'listrado'),
      ],
    },
    prevista: 1,
    comparacao: 'previsao-certa',
    porques: {
      0: 'A regra é ao contrário: todo círculo é listrado.',
      1: 'Testes não bastam. Um contraexemplo basta: o triângulo listrado.',
    },
    erros: [
      [{ cartoes: [cartao('circulo', 'liso')] }, 'Quebra a regra: todo círculo é listrado.'],
      [
        {
          cartoes: [
            cartao('circulo', 'liso'),
            cartao('circulo', 'listrado'),
            cartao('quadrado', 'liso'),
          ],
        },
        'Respeita a regra: ela só fala de círculos. Teste outras formas listradas.',
      ],
    ],
  },
  {
    aula: 20,
    m: 1,
    mecanica: 'aula_con_mediana',
    tema: E,
    vence: { lugar: [1, 2, 0], registro: [8, 8] },
    prevista: 0,
    comparacao: 'previsao-certa',
    porques: {
      1: '9 é a média. A mediana é o valor do meio.',
      2: 'Na lista 13, 6, 8, o do meio era o 6. Primeiro ponha em ordem.',
    },
    erros: [
      // Barras: 0 = 13, 1 = 6, 2 = 8. O 13 no meio é maior que a do lado.
      [
        { recusada: { barra: 0, lugar: 1 } },
        'Essa é maior que a do lado. Ela vai mais para a direita.',
      ],
      [
        { lugar: [1, 2, 0], registro: [9, null] },
        'Olhe as barras em ordem: qual fica entre o 6 e o 13?',
      ],
      [
        { lugar: [1, 2, 0], registro: [8, 9] },
        '9 é a média, a conta dividida. A mediana é a do meio, em ordem.',
      ],
      [{ lugar: [1, 2, 0], registro: [8, 13] }, 'Essa é uma ponta. A mediana fica no meio.'],
    ],
  },
  {
    aula: 20,
    m: 2,
    mecanica: 'aula_con_mediana',
    tema: E,
    vence: { mudou: true, registro: [8, 15] },
    prevista: 0,
    comparacao: 'previsao-diferente',
    porques: {
      0: '31 é muito maior: a média foi de 9 para 15.',
      1: 'Antes eram 8 e 9; agora 8 e 15.',
    },
    erros: [
      [{ mudou: true, registro: [31, null] }, '31 é a ponta. A mediana fica no meio.'],
      [
        { mudou: true, registro: [15, null] },
        '15 é a média, a conta dividida. A mediana é a barra do meio.',
      ],
      [{ mudou: true, registro: [13, null] }, 'O 13 virou 31. Olhe a barra do meio.'],
      [{ mudou: true, registro: [8, 45] }, '45 é a soma. Reparta em 3.'],
      [{ mudou: true, registro: [8, 9] }, '9 era a média de antes. Agora é 31, não 13.'],
      [{ mudou: true, registro: [8, 8] }, '8 é a mediana. A média é a soma repartida em 3.'],
      [{ mudou: true, registro: [8, 20] }, 'Confira: 6 + 8 + 31, e depois divida por 3.'],
    ],
  },
]

describe('aulas do Inventor, grupo nr1 (I01–I04, I09, I11, I12, I17, I20)', () => {
  test('as nove aulas têm os dois momentos, no catálogo do Inventor', () => {
    expect(Object.keys(NR1_AULAS).map(Number)).toEqual([1, 2, 3, 4, 9, 11, 12, 17, 20])
    for (const [aula, pair] of Object.entries(NR1_AULAS)) {
      expect(pair).toHaveLength(2)
      expect(AULAS_INVENTOR_BASE[Number(aula)]).toBe(pair)
    }
    expect(CASOS).toHaveLength(18)
  })

  test('cada momento é válido, sem erro editorial, com plano, tema, previsão e porquê', () => {
    for (const caso of CASOS) {
      const item = momento(caso.aula, caso.m)
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(config.mechanic).toBe(caso.mecanica as never)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const c = config as unknown as { momento: number; tema: string; plano: string[] } & Kit
      expect(c.momento).toBe(caso.m)
      expect(c.tema).toBe(caso.tema)
      expect(c.plano.length).toBeGreaterThanOrEqual(2)
      expect(c.previsao.opcoes.length).toBeGreaterThanOrEqual(2)
      expect(c.porque.itens).toHaveLength(3)
      const s = kitSolucao(item)
      // A fala do cartão certo é a festa do momento.
      expect(s.porque.falas[s.porque.certo]).toBe(s.explanation)
      expect(item.rever.startsWith('No vídeo:')).toBe(true)
      expect(item.hints.length).toBeGreaterThanOrEqual(1)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      const definition = ActivityInteractionDefinitionSchema.parse({
        version: ACTIVITY_INTERACTION_VERSION,
        kind: 'faisca_game',
        prompt: item.prompt,
        hints: item.hints,
        config: item.config,
        solution: item.solution,
      })
      // A previsão certa, o porquê certo e as falas ficam só na solução (privada).
      const learner = JSON.stringify(toLearnerActivityInteraction(definition))
      expect(learner).not.toContain('"solution"')
      expect(learner).not.toContain('explanation')
      expect(learner).not.toContain('falas')
      for (const fala of Object.values(caso.porques)) expect(learner).not.toContain(fala)
    }
  })

  test('a jogada inicial não passa: pede a previsão', () => {
    for (const caso of CASOS) {
      const item = momento(caso.aula, caso.m)
      expect(createFaiscaGameState(item.config).play).toMatchObject({
        previsao: null,
        porque: null,
      })
      expect(check(item, {})).toEqual({
        result: 'not_yet',
        feedback: kit(item).previsao.pergunta,
        summary: expect.any(String),
        marks: ['previsao'],
      })
      // Mesmo com o brinquedo certo, sem a previsão não passa.
      expect(check(item, caso.vence).marks).toEqual(['previsao'])
      // Com a previsão e nada feito, o brinquedo ainda não está pronto.
      expect(check(item, { previsao: caso.prevista }).result).toBe('not_yet')
    }
  })

  test('com a previsão e o brinquedo certo, pede o porquê com a comparação', () => {
    for (const caso of CASOS) {
      const item = momento(caso.aula, caso.m)
      const jogada = { ...caso.vence, previsao: caso.prevista }
      expect(check(item, jogada)).toEqual({
        result: 'not_yet',
        feedback: kit(item).porque.pergunta,
        summary: expect.any(String),
        marks: ['porque', caso.comparacao],
      })
      const certa = kitSolucao(item).previsao
      expect(caso.comparacao).toBe(
        caso.prevista === certa ? 'previsao-certa' : 'previsao-diferente',
      )
    }
  })

  test('o porquê errado devolve o seu porquê; o certo passa com a festa', () => {
    for (const caso of CASOS) {
      const item = momento(caso.aula, caso.m)
      const s = kitSolucao(item)
      const jogada = { ...caso.vence, previsao: caso.prevista }
      const errados = [0, 1, 2].filter((i) => i !== s.porque.certo)
      expect(Object.keys(caso.porques).map(Number)).toEqual(errados)
      for (const i of errados) {
        expect(decides(item, jogada, { ...jogada, porque: i })).toBe(true)
        const errado = check(item, { ...jogada, porque: i })
        expect(errado.result).toBe('not_yet')
        expect(errado.feedback).toBe(caso.porques[i] as string)
        expect(errado.marks).toEqual(['porque', `porque-${i}`, caso.comparacao])
      }
      expect(check(item, { ...jogada, porque: s.porque.certo })).toMatchObject({
        result: 'passed',
        feedback: s.explanation,
      })
    }
  })

  test('os erros do brinquedo devolvem os porquês da SPEC', () => {
    for (const caso of CASOS) {
      const item = momento(caso.aula, caso.m)
      for (const [patch, fala] of caso.erros) {
        const result = check(item, { ...patch, previsao: caso.prevista })
        expect(result.result).toBe('not_yet')
        expect(result.feedback).toBe(fala)
        expect(result.marks ?? []).not.toContain('porque')
      }
    }
  })

  test('os dois momentos têm caso próprio do Inventor, não o do Construtor com os mesmos números', () => {
    const construtor: Readonly<Record<number, readonly AulaFaiscaMomento[] | undefined>> = {
      1: K1_AULAS[1],
      2: K1_AULAS[4],
      3: K3_AULAS[13],
      4: K3_AULAS[14],
      9: K1_AULAS[3],
      12: K2_AULAS[8],
      17: K3_AULAS[12],
    }
    const numeros = (config: unknown) => {
      const {
        tema: _t,
        plano: _p,
        previsao: _v,
        porque: _q,
        contorno: _c,
        ...resto
      } = config as Record<string, unknown>
      return resto
    }
    for (const [aula, base] of Object.entries(construtor)) {
      const [c1, c2] = base ?? []
      if (!c1 || !c2) throw new Error(`Sem o Construtor: aula ${aula}`)
      const festa = (m: AulaFaiscaMomento) => (m.solution as { explanation: string }).explanation
      for (const m of [1, 2] as const) {
        const item = momento(Number(aula), m)
        expect(item.config.mechanic).toBe(c1.config.mechanic)
        expect(numeros(item.config)).not.toEqual(numeros(c1.config))
        expect(numeros(item.config)).not.toEqual(numeros(c2.config))
        expect(festa(item)).not.toBe(festa(m === 1 ? c1 : c2))
      }
    }
  })

  test('o prompt é a fala do começo, depois da previsão (onde a mecânica abre com ela)', () => {
    for (const [aula, m] of [
      [3, 1],
      [3, 2],
      [4, 1],
      [4, 2],
      [9, 1],
      [17, 1],
      [17, 2],
      [20, 1],
      [20, 2],
    ] as const) {
      const item = momento(aula, m)
      expect(check(item, { previsao: 0 }).feedback).toBe(item.prompt)
    }
  })
})

describe('I12 · o contorno de aula_con_area', () => {
  const m1 = momento(12, 1)
  const construtor = K2_AULAS[8]?.[0] as AulaFaiscaMomento
  const cfg = (item: AulaFaiscaMomento) => item.config as never

  test('ligado: contorno 30 antes e depois de tirar o canto; a fala mostra o contorno', () => {
    expect(areaContorno(cfg(m1), false)).toBe(30)
    expect(areaContorno(cfg(m1), true)).toBe(30)
    expect(areaContorno(cfg(momento(12, 2)), true)).toBe(32)
    expect(areaFalaTirou(cfg(m1))).toBe(
      'O pedaço saiu. Olhe o contorno: ainda 30. E a área: 56 − 9 dá quanto?',
    )
    expect(check(m1, { previsao: 0, tirou: true, registro: [56] }).feedback).toBe(
      'O pedaço saiu. Olhe o contorno: ainda 30. E a área: 56 − 9 dá quanto?',
    )
    expect(areaFalaTirou(cfg(momento(12, 2)))).toBe('O pedaço saiu. Quantos quadradinhos sobram?')
    // O número do contorno digitado como área acende a borda.
    expect(check(m1, { previsao: 0, tirou: true, registro: [56, 30] }).marks).toContain('contorno')
  })

  test('a borda contorna o buraco; fora do canto o contorno muda', () => {
    const base = { colunas: 7, linhas: 5, pedaco: { x: 4, y: 0, w: 3, h: 2 } }
    expect(areaBorda(base, true)).toContainEqual([4, 0, 4, 1])
    expect(areaBorda(base, true)).toContainEqual([4, 2, 5, 2])
    expect(areaBorda(base, true)).not.toContainEqual([4, 0, 5, 0])
    // No meio de um lado, tirar aumenta o contorno; no meio do retângulo, o buraco soma a borda.
    expect(areaContorno({ ...base, pedaco: { x: 2, y: 0, w: 3, h: 2 } }, true)).toBe(28)
    expect(areaContorno({ ...base, pedaco: { x: 2, y: 1, w: 3, h: 2 } }, true)).toBe(34)
    const lado = {
      ...(m1.config as Record<string, unknown>),
      pedaco: { x: 2, y: 0, w: 3, h: 2 },
    } as never
    expect(areaFalaTirou(lado)).toBe(
      'O pedaço saiu. Olhe o contorno: agora 34. E a área: 56 − 6 dá quanto?',
    )
  })

  test('desligado: o Construtor não muda', () => {
    expect((construtor.config as { contorno?: unknown }).contorno).toBeUndefined()
    expect(areaFalaTirou(cfg(construtor))).toBe('O pedaço saiu. Quantos quadradinhos sobram?')
    const start = createFaiscaGameState(construtor.config)
    const state = parseFaiscaGameState(construtor.config, {
      ...start,
      play: { ...start.play, tirou: true, registro: [35] } as FaiscaGamePlay,
    })
    expect(evaluateFaiscaGame(construtor.config, construtor.solution, state).feedback).toBe(
      'O pedaço saiu. Quantos quadradinhos sobram?',
    )
    const config: Record<string, unknown> = { ...construtor.config }
    expect(FaiscaGameConfigSchema.safeParse({ ...config, contorno: false }).success).toBe(false)
    expect(FaiscaGameConfigSchema.safeParse({ ...config, contorno: true }).success).toBe(true)
  })
})

describe('I17 · a resposta por razão de aula_con_pistas', () => {
  const m2 = momento(17, 2)
  const construtor = K3_AULAS[12]?.[1] as AulaFaiscaMomento
  const contra = [cartao('quadrado', 'listrado')]

  test('ligada: o contraexemplo fecha o brinquedo e abre os cartões de razão; sem Sim / Não', () => {
    expect(check(m2, { previsao: 1, cartoes: contra })).toMatchObject({
      feedback: 'Por que não precisa?',
      marks: ['porque', 'previsao-certa'],
    })
    expect(decides(m2, { previsao: 1 }, { previsao: 1, cartoes: contra })).toBe(true)
    invalida(m2, { previsao: 1, cartoes: contra, resposta: 'nao' })
  })

  test('erros editoriais: só no momento 2, com os cartões do porquê, sem Sim / Não', () => {
    const config: Record<string, unknown> = { ...m2.config }
    const solution: Record<string, unknown> = { ...m2.solution }
    const m1: Record<string, unknown> = { ...momento(17, 1).config }
    expect(FaiscaGameConfigSchema.safeParse({ ...m1, respostaPorRazao: true }).success).toBe(false)
    expect(
      FaiscaGameConfigSchema.safeParse({ ...config, previsao: undefined, porque: undefined })
        .success,
    ).toBe(false)
    const issue = (patch: Record<string, unknown>) =>
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(config),
        FaiscaGameSolutionSchema.parse({ ...solution, ...patch }),
      )
    expect(issue({})).toBeNull()
    expect(issue({ resposta: { certa: 'nao', erros: [] } })).not.toBeNull()
    expect(issue({ falas: ['a', 'b'] })).not.toBeNull()
  })

  test('desligada: o Construtor ainda pergunta Sim / Não', () => {
    const state = (patch: Record<string, unknown>) => {
      const start = createFaiscaGameState(construtor.config)
      return parseFaiscaGameState(construtor.config, {
        ...start,
        play: { ...start.play, ...patch } as FaiscaGamePlay,
      })
    }
    expect(
      evaluateFaiscaGame(construtor.config, construtor.solution, state({ cartoes: contra }))
        .feedback,
    ).toBe('Respeita a regra, é listrado e não é triângulo. Precisa ser triângulo?')
    expect(
      evaluateFaiscaGame(
        construtor.config,
        construtor.solution,
        state({ cartoes: contra, resposta: 'nao' }),
      ).result,
    ).toBe('passed')
  })
})

describe('I20 · a medida que muda de aula_con_mediana', () => {
  const m2 = momento(20, 2)
  const construtor = K3_AULAS[11]?.[1] as AulaFaiscaMomento
  const cfg = (item: AulaFaiscaMomento) => item.config as never

  test('ligada: mudar é o 1º passo; os valores trocam; a mediana e a média de agora', () => {
    expect(createFaiscaGameState(m2.config).play).toMatchObject({ mudou: false })
    expect(aulaConMedianaValores(cfg(m2))).toEqual([6, 8, 13])
    expect(aulaConMedianaValores(cfg(m2), { mudou: true })).toEqual([6, 8, 31])
    expect(aulaConMedianaFinais(cfg(m2))).toEqual([6, 8, 31])
    expect(aulaConMedianaMedia(cfg(m2))).toBe(15)
    expect(
      aulaConMedianaPassos(cfg(m2), { lugar: [0, 1, 2], mudou: false }).map((p) => p.tipo),
    ).toEqual(['acao', 'lacuna', 'lacuna'])
    expect(check(m2, { previsao: 1 })).toMatchObject({ marks: ['etapa-1'] })
    expect(decides(m2, { previsao: 1 }, { previsao: 1, mudou: true })).toBe(true)
    expect(check(m2, { previsao: 1, mudou: true })).toMatchObject({
      feedback: 'O 13 virou 31! A fila continua em ordem. Qual é a mediana agora?',
      marks: ['etapa-2'],
    })
    expect(check(m2, { previsao: 1, mudou: true, registro: [8, null] })).toMatchObject({
      feedback: 'A mediana ficou 8. E a média? Some 6 + 8 + 31 e reparta em 3.',
      marks: ['etapa-3'],
    })
    expect(check(m2, { previsao: 1, mudou: true, registro: [8, 45] }).marks).toEqual([
      'lacuna',
      'lacuna-1',
      'etapa-3',
    ])
    // Antes de mudar, nada de registro; as barras ficam paradas.
    invalida(m2, { registro: [8, null] })
    invalida(m2, { mudou: true, lugar: [1, 0, 2] })
  })

  test('erros editoriais: a mudança mantém a ordem, a média é inteira e é da medida que muda', () => {
    const config: Record<string, unknown> = { ...m2.config }
    const ruim = (patch: Record<string, unknown>) =>
      expect(FaiscaGameConfigSchema.safeParse({ ...config, ...patch }).success).toBe(false)
    ruim({ muda: { barra: 2, para: 7 } })
    ruim({ muda: { barra: 2, para: 13 } })
    ruim({ muda: { barra: 2, para: 30 } })
    ruim({ medidas: [8, 6, 13] })
    ruim({ lacunas: ['ordem', 'mediana', 'media'] })
    ruim({ lacunas: ['media', 'mediana'] })
    ruim({ muda: undefined })
    const m1: Record<string, unknown> = { ...momento(20, 1).config }
    ruim({ ...m1, lacunas: ['mediana', 'media'] })
    const solution: Record<string, unknown> = { ...m2.solution }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(config),
        FaiscaGameSolutionSchema.parse({
          ...solution,
          registro: [{ certo: 8 }, { certo: 16 }],
        }),
      ),
    ).not.toBeNull()
  })

  test('desligada: o Construtor não muda', () => {
    expect(createFaiscaGameState(construtor.config).play).not.toHaveProperty('mudou')
    expect(aulaConMedianaValores(cfg(construtor), { mudou: true })).toEqual([11, 4, 6])
    expect(aulaConMedianaPassos(cfg(construtor), { lugar: [1, 2, 0] }).map((p) => p.tipo)).toEqual([
      'acao',
      'lacuna',
    ])
    const start = createFaiscaGameState(construtor.config)
    expect(() =>
      parseFaiscaGameState(construtor.config, {
        ...start,
        play: { ...start.play, mudou: true } as FaiscaGamePlay,
      }),
    ).toThrow()
  })
})
