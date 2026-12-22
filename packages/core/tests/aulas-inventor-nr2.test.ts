import { describe, expect, test } from 'bun:test'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K2_AULAS } from '../src/activity-games/explorador/k2-aulas'
import { K3_AULAS } from '../src/activity-games/explorador/k3-aulas'
import { K4_AULAS } from '../src/activity-games/explorador/k4-aulas'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K5_AULAS } from '../src/activity-games/explorador/k5-aulas'
import { NR2_AULAS, REVER_DO_INVENTOR_NR2 } from '../src/activity-games/explorador/nr2-aulas'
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
type Cfg = Readonly<{
  mechanic: string
  momento: number
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque: Readonly<{ pergunta: string; itens: readonly string[] }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  porque: Readonly<{ certo: number; falas: readonly string[] }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

/** Aula do Inventor → a mecânica, o tema do módulo e a aula do Construtor de onde vem o brinquedo. */
const AULAS: Readonly<
  Record<number, Readonly<{ mechanic: string; tema: string; base: AulaFaiscaMomento[] }>>
> = {
  14: { mechanic: 'aula_con_tabela', tema: '#b5470a', base: [...(K2_AULAS[9] ?? [])] },
  15: { mechanic: 'aula_con_caixas', tema: '#b5470a', base: [...(K3_AULAS[15] ?? [])] },
  19: { mechanic: 'aula_con_codigo', tema: '#a51957', base: [...(K4_AULAS[17] ?? [])] },
  22: { mechanic: 'aula_con_aros', tema: '#0b6e8a', base: [...(K4_AULAS[16] ?? [])] },
  23: { mechanic: 'aula_con_trocas', tema: '#0b6e8a', base: [...(K4_AULAS[19] ?? [])] },
  24: { mechanic: 'aula_con_produtos', tema: '#0b6e8a', base: [...(K4_AULAS[20] ?? [])] },
  25: { mechanic: 'aula_con_divisao', tema: '#8a5a00', base: [...(K5_AULAS[21] ?? [])] },
  26: { mechanic: 'aula_con_diagonais', tema: '#8a5a00', base: [...(K5_AULAS[25] ?? [])] },
  29: { mechanic: 'aula_con_guardar', tema: '#3f3fb5', base: [...(K4_AULAS[18] ?? [])] },
  30: { mechanic: 'aula_con_unidade', tema: '#3f3fb5', base: [...(K5_AULAS[22] ?? [])] },
  31: { mechanic: 'aula_con_tempo', tema: '#3f3fb5', base: [...(K5_AULAS[23] ?? [])] },
  32: { mechanic: 'aula_con_retangulos', tema: '#3f3fb5', base: [...(K5_AULAS[24] ?? [])] },
}

// As jogadas do brinquedo que chegam ao fim (as mesmas do Construtor).
const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))
const cheiaTabela1 = [0, 1, 2, 3, 4, 5, 6, 8, 9]
const cheiaTabela2 = Array.from({ length: 16 }, (_, k) => k).filter((k) => k !== 9)
const seteCaixas = em(0, 1, 0, 1, 0, 1, 1)
const trezeCaixas = em(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2)
const T1 = aulaDivisaoEtapas(1125, 7)
const T2 = aulaDivisaoEtapas(950, 6)
const lista12 = [
  [2, 6],
  [3, 4],
]
const lista24 = [
  [1, 24],
  [2, 12],
  [3, 8],
  [4, 6],
]
const VENCE: Readonly<Record<string, Record<string, unknown>>> = {
  '14-1': { casas: cheiaTabela1, registro: [10, 9] },
  '14-2': { casas: cheiaTabela2, registro: [15] },
  '15-1': { postas: seteCaixas, registro: [6, 7] },
  '15-2': { postas: trezeCaixas, registro: [13] },
  '19-1': { tirados: [6, 6], registro: [10, 5, 16] },
  '19-2': { registro: [8, 5, 18] },
  '22-1': { regiao: 1, registro: [10, 8, 21] },
  '22-2': { regiao: 1, registro: [22] },
  '23-1': { trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 4006] },
  '23-2': { trocas: [1, 1, 1, 0], registro: [1757, 3005] },
  '24-1': { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 390] },
  '24-2': { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 408] },
  '25-1': { tiradas: T1, registro: [160, 5] },
  '25-2': { tiradas: T2, registro: [2] },
  '26-1': { diagonais: [2, 3, 4, 5, 6, 7], registro: [7, 1260] },
  '26-2': { diagonais: [2, 3, 4, 5], registro: [900] },
  '29-1': { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 7] },
  '29-2': { caixas: [6, 6, 6, 6, 6, 6, 6, 5, 0], registro: [8] },
  '30-1': { registro: [6000, 350], pesos: [100, 100, 100, 50] },
  '30-2': { registro: [3000, 525], pesos: [100, 100, 100, 100, 100, 25] },
  '31-1': { andou: 6, registro: [15, 75] },
  '31-2': { andou: 10, registro: [90] },
  '32-1': { lista: lista12, registro: [16, 14], escolha: 2 },
  '32-2': { lista: lista24, registro: [50, 28, 22, 20], escolha: 3 },
}

/**
 * O passo do Inventor de cada momento, como no protótipo (`PREVER` e `RAZOES`): a primeira opção da
 * previsão, qual acontece, o primeiro cartão, o certo e a fala exata de cada cartão errado.
 */
const PASSO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      previsao: number
      porque: string
      certo: number
      errados: Readonly<Record<number, string>>
    }>
  >
> = {
  '14-1': {
    prever: '2 símbolos e 5 molduras: há mais de 7 pares?',
    previsao: 0,
    porque: 'Por que 2 × 5 − 1?',
    certo: 0,
    errados: {
      1: 'Somar conta as peças, não os pares.',
      2: 'Só um par é proibido, não um por símbolo.',
    },
  },
  '14-2': {
    prever: '4 símbolos, 4 molduras, 1 proibido. Passa de 12?',
    previsao: 0,
    porque: 'Por que 15?',
    certo: 2,
    errados: {
      0: 'Só um par é proibido: tira 1.',
      1: '8 é o total de peças. Pares são símbolo com moldura: 4 × 4.',
    },
  },
  '15-1': {
    prever: 'Para garantir 4 numa caixa, com 2 caixas, bastam 4 peças?',
    previsao: 1,
    porque: 'Por que 7?',
    certo: 1,
    errados: {
      0: 'Garantir é no pior caso, não com sorte.',
      2: 'Conta que bate por acaso. O pior caso é 3 + 3, mais 1.',
    },
  },
  '15-2': {
    prever: 'Com 4 caixas, precisa de 14 peças ou mais?',
    previsao: 0,
    porque: 'Por que 13, e não 12?',
    certo: 0,
    errados: {
      1: 'Par não importa. Importa o pior caso: 3 em cada uma.',
      2: '16 é 4 em todas. Basta uma caixa com 4.',
    },
  },
  '19-1': {
    prever: 'Duas peças e mais 6 somam 16. Cada peça vale mais que 6?',
    previsao: 1,
    porque: 'Por que tirar o 6 primeiro?',
    certo: 1,
    errados: {
      0: '16 ÷ 2 reparte também o 6. Tire o 6: 10 ÷ 2.',
      2: '6 são as unidades soltas, não a peça.',
    },
  },
  '19-2': {
    prever: 'Estrela + estrela = 16 e estrela + lua = 13. A lua vale menos que a estrela?',
    previsao: 0,
    porque: 'Como saber que estrela 8 e lua 5 estão certos?',
    certo: 0,
    errados: {
      1: 'Uma pista só não basta: confira todas.',
      2: 'Tamanho do desenho não é valor.',
    },
  },
  '22-1': {
    prever: 'Quem usa pelo menos um: dá 13 + 11 = 24?',
    previsao: 1,
    porque: 'Por que tirar 3?',
    certo: 1,
    errados: {
      0: 'Os 3 usam os dois: estão no meio dos aros.',
      2: 'Tira-se o meio, que muda de caso para caso.',
    },
  },
  '22-2': {
    prever: 'Agora 15, 12 e 5 nos dois. O total passa de 27?',
    previsao: 1,
    porque: 'Por que 22?',
    certo: 0,
    errados: {
      1: 'Tirou o meio duas vezes: ele conta uma vez.',
      2: 'Faltou quem usa só A: 15 − 5 = 10.',
    },
  },
  '23-1': {
    prever: '4006 − 1756 dá mais ou menos que 2000?',
    previsao: 0,
    porque: 'Por que trocar um milhar?',
    certo: 0,
    errados: {
      1: 'De 0 não se tiram 5. A troca traz 10 da ordem de cima.',
      2: 'Isso daria 3750. Tira-se o de baixo do de cima, trocando quando falta.',
    },
  },
  '23-2': {
    prever: '3005 − 1248 vai precisar de troca?',
    previsao: 0,
    porque: 'Como saber que 1757 está certo?',
    certo: 1,
    errados: {
      0: 'Parecer não confere. A soma inversa confere.',
      2: 'Depois da troca, nos milhares ficou 2 − 1 = 1.',
    },
  },
  '24-1': {
    prever: '26 × 15 passa de 300?',
    previsao: 0,
    porque: 'Por que somar 4 áreas?',
    certo: 2,
    errados: {
      0: 'Faltam dois retângulos: 6 × 10 e 20 × 5.',
      1: 'Somar os lados não dá a área.',
    },
  },
  '24-2': {
    prever: '34 × 12 passa de 400?',
    previsao: 0,
    porque: 'Por que 408?',
    certo: 0,
    errados: { 1: 'Faltaram 30 × 2 e 4 × 10.', 2: 'O 2 multiplica o 34 todo: 34 × 2 = 68.' },
  },
  '25-1': {
    prever: '1125 ÷ 7: dá mais de 100 grupos?',
    previsao: 0,
    porque: 'Por que o resto é 5?',
    certo: 0,
    errados: {
      1: '1135 também termina em 5 e sobra 1.',
      2: '160 são os grupos. O resto é o que não forma grupo.',
    },
  },
  '25-2': {
    prever: '950 ÷ 6: o resto pode ser 6?',
    previsao: 1,
    porque: 'Por que o resto é 2?',
    certo: 1,
    errados: {
      0: 'O último é 0, e o resto é 2.',
      2: 'Somar os algarismos não dá o resto por 6. Os grupos dão.',
    },
  },
  '26-1': {
    prever: 'De um canto do polígono de 9 lados saem quantos triângulos?',
    previsao: 1,
    porque: 'Por que 7 triângulos?',
    certo: 0,
    errados: {
      1: 'Os dois lados do canto ficam no mesmo triângulo: são 7.',
      2: 'Isso usa a resposta para achar a resposta. Conte as diagonais.',
    },
  },
  '26-2': {
    prever: 'Com 7 lados, a soma é menor que 1260?',
    previsao: 0,
    porque: 'Por que 900?',
    certo: 2,
    errados: {
      0: '180° é a soma de um triângulo, não um ângulo do polígono.',
      1: 'Cada lado a menos tira um triângulo: 180°, não 1.',
    },
  },
  '29-1': {
    prever: '31 peças em caixas de 5: bastam 6 caixas?',
    previsao: 1,
    porque: 'Por que 7 caixas?',
    certo: 1,
    errados: { 0: '6 caixas deixam 1 peça fora.', 2: 'Esse 2 não vem do problema.' },
  },
  '29-2': {
    prever: '47 em caixas de 6: vai sobrar peça depois das caixas cheias?',
    previsao: 0,
    porque: 'Por que 8, e não 7?',
    certo: 0,
    errados: {
      1: '5 são as peças que sobram, não as caixas.',
      2: 'Esse 2 não vem do problema: veja as peças fora.',
    },
  },
  '30-1': {
    prever: 'A caixa aguenta 6 kg e já tem 5650 g. Ainda cabe mais de 1 kg?',
    previsao: 1,
    porque: 'Por que passar 6 kg para gramas?',
    certo: 0,
    errados: { 1: 'O 6 está em quilos: essa conta mistura unidades.', 2: '1 kg são 1000 g.' },
  },
  '30-2': {
    prever: 'Agora aguenta 3 kg e já tem 2475 g. Cabe mais de 500 g?',
    previsao: 0,
    porque: 'Por que 525?',
    certo: 1,
    errados: {
      0: 'Unidades diferentes: passe 3 kg para gramas.',
      2: 'Confira: 2475 + 625 passa de 3000.',
    },
  },
  '31-1': {
    prever: 'O evento passa das 10h por mais ou menos de 1 hora?',
    previsao: 0,
    porque: 'Por que 75?',
    certo: 0,
    errados: {
      1: 'Uma hora tem 60 minutos: não existe 10h75.',
      2: '45 são os minutos depois das 9h. Antes das 10h faltam 15.',
    },
  },
  '31-2': {
    prever: 'O filme passa das 15h por mais de 1 hora?',
    previsao: 0,
    porque: 'Por que 90?',
    certo: 1,
    errados: {
      0: '50 são os minutos do relógio às 14h50. Antes das 15h faltam 10.',
      2: '100 é o filme todo; a pergunta é o que passa das 15h.',
    },
  },
  '32-1': {
    prever: 'O retângulo mais comprido, 1\u00a0×\u00a012, tem o menor contorno?',
    previsao: 1,
    porque: 'Como saber que 14 é o menor?',
    certo: 1,
    errados: {
      0: 'Parecer ajuda a prever, mas a lista completa prova.',
      2: 'Dois testes não bastam: confira todos os retângulos.',
    },
  },
  '32-2': {
    prever: 'Com 24, o menor contorno vai ser o mais parecido com um quadrado?',
    previsao: 0,
    porque: 'Por que 4\u00a0×\u00a06?',
    certo: 0,
    errados: {
      1: 'O mais comprido tem o maior contorno: 50.',
      2: 'O contorno soma os 4 lados: 4 + 6 + 4 + 6 = 20.',
    },
  },
}

/** Um erro do brinquedo de cada momento (os do Construtor): a jogada e o porquê exato. */
const ERRO: Readonly<Record<string, readonly [Record<string, unknown>, string]>> = {
  '14-1': [
    { casas: cheiaTabela1, registro: [7] },
    '2 mais 5 conta as peças, não os pares. Cada linha tem 5 casas.',
  ],
  '14-2': [{ casas: cheiaTabela2, registro: [16] }, '16 é a tabela toda. Um par é proibido.'],
  '15-1': [
    { postas: seteCaixas, registro: [6, 6] },
    'Com 6 dá para não ter 4. Conte a peça a mais.',
  ],
  '15-2': [{ postas: trezeCaixas, registro: [12] }, 'Com 12 todas ficam com 3.'],
  '19-1': [
    { tirados: [6, 6], registro: [22] },
    '22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.',
  ],
  '19-2': [{ registro: [6] }, '6 mais 6 dá 12, não 16.'],
  '22-1': [{ regiao: 1, registro: [10, 8, 24] }, 'Os 3 do meio foram contados duas vezes.'],
  '22-2': [{ regiao: 1, registro: [17] }, 'Tirou o meio duas vezes.'],
  '23-1': [
    { trocas: [1, 1, 0, 0], registro: [0, 5, 2, 2, 494] },
    'Para conferir, some: 2250 mais 1756.',
  ],
  '23-2': [
    { registro: [2243] },
    'Em cada ordem você tirou o menor do maior. Quando falta, troque.',
  ],
  '24-1': [
    { corteLargura: 1, corteAltura: 2, registro: [null, 60, 100, null, 230] },
    'Faltaram dois retângulos.',
  ],
  '24-2': [
    { corteLargura: 1, corteAltura: 0, registro: [300, 40, 60, 8, 308] },
    'Faltaram dois retângulos: 30 × 2 e 4 × 10.',
  ],
  '25-1': [
    { tiradas: T1, registro: [106, null] },
    'Cada toque do meio são 10 grupos. Veja o contador de grupos.',
  ],
  '25-2': [{ tiradas: T2, registro: [158] }, '158 são os grupos. A pergunta é o resto.'],
  '26-1': [
    { diagonais: [2, 3, 4, 5, 6, 7], registro: [6, null] },
    '6 são as diagonais. Conte os triângulos pintados.',
  ],
  '26-2': [{ diagonais: [2, 3, 4, 5], registro: [1260] }, '1260 é para 9 lados.'],
  '29-1': [
    { caixas: [5, 5, 5, 5, 5, 5, 1, 0], registro: [1, 6] },
    'A peça que sobrou também precisa de caixa.',
  ],
  '29-2': [
    { caixas: [6, 6, 6, 6, 6, 6, 6, 0, 0], registro: [5] },
    '5 são as peças que sobram, não as caixas.',
  ],
  '30-1': [{ registro: [600, null] }, '1 kg são 1000 g. 600 g não chega nem a 1 kg.'],
  '30-2': [
    { registro: [3000, 2472], pesos: [100, 100, 100, 100, 100, 25] },
    '3 está em quilos e 2475 em gramas.',
  ],
  '31-1': [{ andou: 1, registro: [45, null] }, '45 é o minuto do começo. Conte de 9h45 até 10h.'],
  '31-2': [{ andou: 10, registro: [100] }, '100 é o filme todo.'],
  '32-1': [
    { lista: lista12, registro: [12, null] },
    '12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.',
  ],
  '32-2': [
    { lista: lista24, registro: [24, null, null, null] },
    '24 são os quadradinhos de dentro. Some os 4 lados: 1 + 24 + 1 + 24.',
  ],
}

const todos = () =>
  Object.entries(NR2_AULAS).flatMap(([aula, pair]) =>
    pair.map((item, index) => ({ chave: `${aula}-${index + 1}`, aula: Number(aula), item })),
  )

describe('aulas do Inventor que reaproveitam o Construtor (nr2)', () => {
  test('as doze aulas, com os dois momentos, a mecânica e o tema do módulo', () => {
    expect(Object.keys(NR2_AULAS).map(Number)).toEqual([
      14, 15, 19, 22, 23, 24, 25, 26, 29, 30, 31, 32,
    ])
    for (const [aula, pair] of Object.entries(NR2_AULAS)) {
      const esperado = AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_INVENTOR[Number(aula)]).toBe(pair as never)
      for (const [index, item] of pair.entries()) {
        const config = cfg(item)
        expect(config.mechanic).toBe(esperado?.mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(esperado?.tema as never)
        expect(config.plano.length).toBeGreaterThanOrEqual(2)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
      }
    }
  })

  test('o brinquedo, os números e as falas são os do Construtor; só o tema e o passo mudam', () => {
    for (const { aula, item, chave } of todos()) {
      const base = AULAS[aula]?.base[Number(chave.at(-1)) - 1]
      if (!base) throw new Error(`Sem base: ${chave}`)
      expect(item.prompt).toBe(base.prompt)
      expect(item.hints).toEqual(base.hints)
      // O "No vídeo:" é o do Inventor: cita os vídeos do Inventor (revisão flat 2D de 22/12/2026),
      // e não os do Construtor.
      expect(item.rever).toBe(REVER_DO_INVENTOR_NR2[aula]?.[Number(chave.at(-1)) - 1] as never)
      expect(item.rever).not.toBe(base.rever)
      const { tema, previsao, porque, ...resto } = item.config as Record<string, unknown>
      const { tema: _temaBase, ...restoBase } = base.config as Record<string, unknown>
      expect(tema).toBe(AULAS[aula]?.tema as never)
      expect(previsao).toBeDefined()
      expect(porque).toBeDefined()
      expect(resto).toEqual(restoBase)
      const {
        previsao: previsaoSol,
        porque: porqueSol,
        ...restoSol
      } = item.solution as Record<string, unknown>
      expect(previsaoSol).toBeDefined()
      expect(porqueSol).toBeDefined()
      expect(restoSol).toEqual(base.solution as Record<string, unknown>)
    }
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(start.play).toMatchObject({ previsao: null, porque: null })
      const learner = JSON.stringify(
        toLearnerActivityInteraction(
          ActivityInteractionDefinitionSchema.parse({
            version: ACTIVITY_INTERACTION_VERSION,
            kind: 'faisca_game',
            prompt: item.prompt,
            hints: item.hints,
            config: item.config,
            solution: item.solution,
          }),
        ),
      )
      expect(learner).not.toContain('"solution"')
      expect(learner).not.toContain('"falas"')
      expect(learner).not.toContain('"certo"')
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
    }
  })

  test('o passo do Inventor é o do protótipo: a previsão, os cartões e as falas exatas', () => {
    for (const { chave, item } of todos()) {
      const passo = PASSO[chave]
      if (!passo) throw new Error(`Sem passo: ${chave}`)
      const config = cfg(item)
      const solution = sol(item)
      expect(config.previsao.pergunta).toBe(passo.prever)
      expect(solution.previsao).toBe(passo.previsao)
      expect(config.porque.pergunta).toBe(passo.porque)
      expect(solution.porque.certo).toBe(passo.certo)
      // A fala do certo é a da festa; as dos errados, os porquês do protótipo.
      expect(solution.porque.falas[passo.certo]).toBe(solution.explanation)
      for (const [indice, fala] of Object.entries(passo.errados))
        expect(solution.porque.falas[Number(indice)]).toBe(fala)
      expect(Object.keys(passo.errados).map(Number)).not.toContain(passo.certo)
      for (const texto of config.porque.itens) expect(texto.length).toBeLessThanOrEqual(80)
    }
    // O cartão certo muda de lugar entre os momentos (0, 1 ou 2).
    const certos = new Set(todos().map(({ item }) => sol(item).porque.certo))
    expect([...certos].sort()).toEqual([0, 1, 2])
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o porquê', () => {
    for (const { chave, item } of todos()) {
      const passo = PASSO[chave]
      const vence = VENCE[chave]
      if (!passo || !vence) throw new Error(`Sem jogada: ${chave}`)
      const config = cfg(item)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: config.previsao.pergunta,
        marks: ['previsao'],
      })
      // Nem o brinquedo pronto passa sem a previsão.
      expect(check(item, vence)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const outra = config.previsao.opcoes.findIndex((_, i) => i !== passo.previsao)
      expect(check(item, { ...vence, previsao: passo.previsao })).toMatchObject({
        result: 'not_yet',
        feedback: config.porque.pergunta,
        marks: ['porque', 'previsao-certa'],
      })
      expect(check(item, { ...vence, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: config.porque.pergunta,
        marks: ['porque', 'previsao-diferente'],
      })
    }
  })

  test('o porquê errado devolve a fala dele; o certo passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const passo = PASSO[chave]
      const vence = VENCE[chave]
      if (!passo || !vence) throw new Error(`Sem jogada: ${chave}`)
      const jogada = { ...vence, previsao: passo.previsao }
      for (const [indice, fala] of Object.entries(passo.errados)) {
        expect(check(item, { ...jogada, porque: Number(indice) })).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['porque', `porque-${indice}`, 'previsao-certa'],
        })
        // Tocar num cartão decide na hora.
        expect(
          faiscaGameDecides(
            item.config,
            stateOf(item, jogada),
            stateOf(item, { ...jogada, porque: Number(indice) }),
          ),
        ).toBe(true)
      }
      expect(check(item, { ...jogada, porque: passo.certo })).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, { ...jogada, porque: 0 }))).toBe(true)
    }
  })

  test('os erros do brinquedo continuam com os porquês do Construtor (depois da previsão)', () => {
    for (const { chave, item } of todos()) {
      const erro = ERRO[chave]
      if (!erro) throw new Error(`Sem erro: ${chave}`)
      const [jogada, fala] = erro
      // Antes da previsão, o que falta é a previsão.
      expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
      const avaliado = check(item, { ...jogada, previsao: 0 })
      expect(avaliado).toMatchObject({ result: 'not_yet', feedback: fala })
      expect(avaliado.marks).toContain('lacuna')
      expect(avaliado.marks).not.toContain('porque')
    }
  })

  test('a previsão e o porquê fora das opções não entram na jogada', () => {
    for (const { item } of todos()) {
      const opcoes = cfg(item).previsao.opcoes.length
      expect(() => parseFaiscaGameState(item.config, stateOf(item, { previsao: opcoes }))).toThrow()
      expect(() => parseFaiscaGameState(item.config, stateOf(item, { porque: 3 }))).toThrow()
    }
  })
})
