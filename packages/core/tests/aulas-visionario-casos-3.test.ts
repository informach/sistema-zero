import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { AULA_POLIGONO } from '../src/activity-games/explorador/k5'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import {
  ARQ_SEMELHANCA_FIGURAS,
  ARQ_SEMELHANCA_RETOS,
  arqSemelhancaMaximos,
} from '../src/activity-games/explorador/q1'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import { WR1_AULAS } from '../src/activity-games/explorador/wr1-aulas'
import { WR2_AULAS } from '../src/activity-games/explorador/wr2-aulas'
import { CASOS_WV3 } from '../src/activity-games/explorador/wv3-casos'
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

/**
 * O módulo 3 do Visionário (aulas 11 a 15) com o caso próprio (`wv3-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa abre a fronteira, os erros típicos dão a fala
 * exata, a previsão e a fronteira têm a forma certa (a fala da condição certa é a festa), nada da
 * solução vai para a tela, nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz uma
 * resposta ainda não registrada, nenhum caso repete o de outra faixa (nem o de outra aula do
 * Visionário), as mecânicas ampliadas aceitam o caso novo sem mudar os de antes e os protótipos
 * (`AULAS_VISIONARIO_BASE`) continuam os mesmos.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly { valor: number; fala: string }[]
  outro?: string
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro?: readonly Lacuna[]
  lacunas?: readonly Lacuna[]
  proximos?: readonly string[]
  falas?: readonly string[]
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
/** Confere a jogada (que precisa ser válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

const AULAS = [11, 12, 13, 14, 15] as const
const MECANICA: Readonly<Record<number, string>> = {
  11: 'aula_arq_separadores',
  12: 'aula_con_tabela',
  13: 'aula_con_caixas',
  14: 'aula_con_diagonais',
  15: 'aula_arq_semelhanca',
}

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da fronteira).
const tabela = (n: number, proibida: number) =>
  Array.from({ length: n }, (_, k) => k).filter((k) => k !== proibida)
/** As peças postas nas caixas, uma por vez, na ordem das caixas (o pior caso), e as a mais. */
const postas = (caixas: number, total: number) =>
  Array.from({ length: total }, (_, peca) => ({ peca, caixa: peca % caixas }))
const de = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k)
const VENCE: Readonly<Record<string, Patch>> = {
  // 1 objeto, 3 posições: as 3 filas na lista e 3 × 2 ÷ 2 = 3.
  '11-1': {
    lista: [
      [0, 1],
      [0, 2],
      [1, 2],
    ],
    registro: [3],
  },
  // 3 objetos, 5 posições: a fila 1, 1, 1 e 10 filas.
  '11-2': { seps: [1, 3], montou: true, registro: [10] },
  // 3 × 3, o raio no círculo proibido (casa 2 × 3 + 0 = 6).
  '12-1': { casas: tabela(9, 6), registro: [9, 8] },
  // 5 × 5, a gota no pentágono proibida (casa 3 × 5 + 4 = 19).
  '12-2': { casas: tabela(25, 19), registro: [24] },
  // 3 caixas, 3 em cada (9) e a 10ª.
  '13-1': { postas: postas(3, 10), registro: [9, 10] },
  // 5 caixas, 1 em cada (5) e a 6ª.
  '13-2': { postas: postas(5, 6), registro: [6] },
  // 15 lados: as 12 diagonais do canto 0 (cantos 2 a 13), 13 triângulos, 2340°.
  '14-1': { diagonais: de(2, 13), registro: [13, 2340] },
  // 16 lados: as 13 diagonais (cantos 2 a 14), 2520°.
  '14-2': { diagonais: de(2, 14), registro: [2520] },
  // 5-12-13: os 3 pares, as 4 cópias, × 4 e 120.
  '15-1': { pares: [0, 1, 2], cobertos: [true, true, true, true], registro: [4, 120] },
  // 13-14-15: os 3 pares e 336.
  '15-2': { pares: [0, 1, 2], registro: [336] },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '11-1': {
    previsao: 1,
    festa:
      'Isso! Separadores iguais: 3 × 2 conta cada fila duas vezes, então são 3 × 2 ÷ 2 = 3 filas.',
  },
  '11-2': {
    previsao: 1,
    festa: 'Isso! Objetos iguais: cada fila de 5 posições é uma distribuição, e 5 × 4 ÷ 2 = 10.',
  },
  '12-1': {
    previsao: 0,
    festa: 'Isso! Sem par contado duas vezes, é só tirar: 3 × 3 = 9 pares, menos o proibido, 8.',
  },
  '12-2': {
    previsao: 0,
    festa: 'Isso! 5 × 5 = 25 pares, cada um uma vez; tirando o proibido, 24.',
  },
  '13-1': {
    previsao: 1,
    festa:
      'Isso! No pior caso, 3 em cada caixa: 9. Mais uma garante 4: 10. Pelo menos 4, não exatamente 4.',
  },
  '13-2': {
    previsao: 1,
    festa:
      'Isso! Com 5, pode ser uma em cada caixa. A 6ª repete uma caixa: mais peças que caixas garante 2 numa.',
  },
  '14-1': { previsao: 1, festa: 'Isso! 13 triângulos de 180°: 13 × 180 = 2340°.' },
  '14-2': {
    previsao: 0,
    festa: 'Isso! 14 triângulos de 180°: 2520°. E as 16 viradas: 16 × 180 − 2520 = 360°.',
  },
  '15-1': {
    previsao: 0,
    festa:
      'Isso! Lado × 2, área × 4: 4 cópias de 30 dão 120. O perímetro, que também era 30, só dobra.',
  },
  '15-2': { previsao: 0, festa: 'Isso! Lados × 2 com a mesma forma: área × 4, de 84 para 336.' },
}

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string, string?])[]>> = {
  '11-1': [
    [
      { ...VENCE['11-1'], registro: [6] },
      '6 conta cada fila duas vezes: trocar os dois separadores de lugar dá a mesma fila.',
    ],
    [{ ...VENCE['11-1'], registro: [2] }, '2 são os separadores. Conte as filas da sua lista.'],
    [
      { ...VENCE['11-1'], registro: [1] },
      '1 é o objeto. Cada fila da lista é uma distribuição: conte as filas.',
    ],
    [
      { ...VENCE['11-1'], registro: [5] },
      'Cada fila da lista é uma escolha de 2 posições para os separadores. Confira a conta com a lista.',
    ],
    // Antes da lista completa: a fala da mecânica (a nova entra na lista).
    [{ lista: [[0, 1]] }, 'Nova: 0, 0, 1. Monte outra fila.'],
  ],
  '11-2': [
    [
      { ...VENCE['11-2'], registro: [20] },
      '20 conta cada fila duas vezes: trocar os separadores dá a mesma fila.',
    ],
    [
      { ...VENCE['11-2'], registro: [27] },
      '3 × 3 × 3 trata os objetos como diferentes. Aqui eles são iguais.',
    ],
    [
      { ...VENCE['11-2'], registro: [1] },
      'Caixa vazia vale: a fila 3, 0, 0 também conta. 1 é sem caixa vazia.',
      'vazia',
    ],
    [
      { ...VENCE['11-2'], registro: [15] },
      '15 seria com 4 objetos, em 6 posições. Conte as posições desta fila.',
    ],
    [
      { ...VENCE['11-2'], registro: [12] },
      'Cada fila é uma escolha de 2 posições, entre as 5, para os separadores. Trocar os dois não faz fila nova.',
    ],
  ],
  '12-1': [
    [
      { casas: tabela(9, 6), registro: [6] },
      '3 mais 3 conta as peças, não os pares. Cada linha tem uma casa por moldura.',
    ],
    [
      { casas: tabela(9, 6), registro: [8] },
      'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
    ],
    [{ casas: tabela(9, 6), registro: [9, 9] }, 'Esse número conta o proibido também. Tire ele.'],
    [{ casas: tabela(9, 6), registro: [9, 7] }, 'Só um par é proibido. Tire só ele.'],
    [
      { casas: tabela(9, 6), registro: [9, 6] },
      'Só sai a casa do cadeado, não a linha inteira do raio.',
    ],
    [
      { casas: tabela(9, 6), registro: [9, 4] },
      'Só sai a casa do cadeado, não a linha e a coluna dela.',
    ],
    // A fala fixa entre as duas lacunas não diz o número que falta.
    [{ casas: tabela(9, 6), registro: [9] }, 'Isso, a tabela toda. Agora tire só o par proibido.'],
  ],
  '12-2': [
    [{ casas: tabela(25, 19), registro: [25] }, 'Essa é a tabela toda. Um par é proibido.'],
    [{ casas: tabela(25, 19), registro: [10] }, '5 mais 5 conta as peças, não os pares.'],
    [
      { casas: tabela(25, 19), registro: [20] },
      'Só sai a casa do cadeado, não a linha inteira da gota.',
    ],
    [
      { casas: tabela(25, 19), registro: [16] },
      'Só sai a casa do cadeado, não a linha e a coluna dela.',
    ],
    [{ casas: tabela(25, 19), registro: [23] }, 'Conte os pares de cada linha e some.'],
  ],
  '13-1': [
    [
      {
        postas: [0, 1, 2, 3].map((peca) => ({ peca, caixa: 0 })),
      },
      'Com 4 numa caixa ficou fácil. Espalhe.',
    ],
    [{ postas: postas(3, 9) }, 'Todas com 3: é o pior caso. Registre quantas peças há nas caixas.'],
    [
      { postas: postas(3, 9), registro: [6, null] },
      'Faltou uma caixa: conte as peças das 3 caixas.',
    ],
    [{ postas: postas(3, 9), registro: [9, null] }, 'Ainda nenhuma caixa com 4. Ponha mais uma.'],
    [
      { postas: postas(3, 10), registro: [9, null] },
      'Mais uma fez 4 numa caixa! Registre: quantas peças ao todo?',
    ],
    [
      { postas: postas(3, 10), registro: [9, 9] },
      'Com essas ainda dá para não ter 4. Conte a peça a mais.',
    ],
    [{ postas: postas(3, 10), registro: [9, 12] }, '12 é 4 em todas. Basta uma caixa com 4.'],
    [
      { postas: postas(3, 10), registro: [9, 13] },
      'Esse soma uma caixa inteira a mais. Basta uma peça além do pior caso.',
    ],
  ],
  '13-2': [
    [
      { postas: [0, 1].map((peca) => ({ peca, caixa: 0 })) },
      'Com 2 numa caixa ficou fácil. Espalhe.',
    ],
    [{ postas: postas(5, 5) }, 'Todas com uma: é o pior caso. E a próxima peça?'],
    [{ postas: postas(5, 6) }, 'Com mais uma, uma caixa ficou com 2! Quantas peças garantem 2?'],
    [
      { postas: postas(5, 6), registro: [5] },
      'Com uma em cada caixa ainda não há 2 numa. Conte a peça a mais.',
    ],
    [{ postas: postas(5, 6), registro: [10] }, 'Esse é 2 em todas. Basta uma caixa com 2.'],
    [
      { postas: postas(5, 6), registro: [2] },
      '2 é numa caixa só, se tiver sorte. Garantir é no pior caso.',
    ],
    [
      { postas: postas(5, 6), registro: [7] },
      'Uma peça além do pior caso já basta. Confira as peças postas.',
    ],
  ],
  '14-1': [
    [
      { diagonais: de(2, 13), registro: [12, null] },
      '12 são as diagonais. Conte os triângulos pintados.',
    ],
    [
      { diagonais: de(2, 13), registro: [15, null] },
      '15 são os lados. Conte os triângulos pintados.',
    ],
    [
      { diagonais: de(2, 13), registro: [13, 2700] },
      '15 × 180 conta um triângulo por lado. Use os triângulos que você contou.',
    ],
    [
      { diagonais: de(2, 13), registro: [13, 2160] },
      'Isso dá 12 triângulos: 12 são as diagonais. Use os triângulos.',
    ],
    [
      { diagonais: de(2, 13), registro: [13, 2000] },
      'Confira a conta: 180 é 100 + 80. Multiplique cada parte pelos triângulos e some.',
    ],
  ],
  '14-2': [
    [
      { diagonais: de(2, 14), registro: [2880] },
      '16 × 180 conta um por lado. De um canto saem menos triângulos.',
    ],
    [
      { diagonais: de(2, 14), registro: [2340] },
      'Isso dá 13 triângulos: são as diagonais, e é a soma do de 15 lados. Conte os triângulos pintados.',
    ],
    [{ diagonais: de(2, 14), registro: [3000] }, 'Conte os triângulos pintados. Cada um tem 180°.'],
  ],
  '15-1': [
    [
      { pares: [0, 1, 2], cobertos: [true, true, true, true], registro: [2] },
      '2 é o fator do lado. Conte as cópias que cobrem o maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: [true, true, true, true], registro: [8] },
      'Conte só as cópias dentro do maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: [true, true, true, true], registro: [4, 60] },
      '60 = 30 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: [true, true, true, true], registro: [4, 34] },
      '30 + 4 soma. Cada cópia tem a área inteira do menor.',
    ],
    [
      { pares: [0, 1, 2], cobertos: [true, true, true, true], registro: [4, 900] },
      '900 = 30 × 30 multiplica a área por ela mesma. Use o número de cópias.',
    ],
  ],
  '15-2': [
    [
      { pares: [0, 1, 2], registro: [168] },
      '168 = 84 × 2 usa o fator do lado. Veja quantas cópias cabem no maior.',
    ],
    [{ pares: [0, 1, 2], registro: [252] }, '252 = 84 × 3: três cópias ainda não cobrem o maior.'],
    [{ pares: [0, 1, 2], registro: [88] }, '84 + 4 soma. Cada cópia tem a área inteira do menor.'],
    [
      { pares: [0, 1, 2], registro: [200] },
      'Os lados dobraram. Quantas cópias de área 84 cobririam o maior?',
    ],
  ],
}

/**
 * As respostas de cada momento, por lacuna (a última é o resultado; o resultado que a tela não
 * pede, como os 14 triângulos do momento 2 da aula 14, entra com a primeira lacuna).
 */
const RESPOSTAS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  '11-1': [[3]],
  '11-2': [[10]],
  '12-1': [[9], [8]],
  '12-2': [[24]],
  '13-1': [[9], [10]],
  '13-2': [[6]],
  '14-1': [[13], [2340]],
  '14-2': [[14, 2520]],
  '15-1': [[4], [120]],
  '15-2': [[336]],
}

const todos = () =>
  AULAS.flatMap((aula) => {
    const par = AULAS_VISIONARIO[aula]
    if (!par) throw new Error(`Sem aula: ${aula}`)
    return par.map((item, i) => ({ aula, m: (i + 1) as 1 | 2, chave: `${aula}-${i + 1}`, item }))
  })

/** A jogada certa com a previsão que acontece (a comparação é `previsao-certa`). */
const pronto = (chave: string): Patch => ({ ...VENCE[chave], previsao: PASSO[chave]?.previsao })

/** O caso de um momento: a config sem o que é só da faixa (como o `registros/repetidos.ts`). */
const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'fronteira',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
  'semAntecipar',
])
const caso = (item: AulaFaiscaMomento) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(item.config).filter(([k]) => !SO_DA_FAIXA.has(k))),
  )

/** O número dito por inteiro no texto. */
const diz = (texto: string, resposta: number) =>
  new RegExp(`(?<![\\d.,])${resposta}(?![\\d.,]\\d|\\d)`).test(texto)

describe('Visionário, módulo 3 (aulas 11 a 15): o caso próprio', () => {
  test('os cinco casos estão no catálogo do Visionário, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_WV3).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(10)
    for (const { aula, m, item } of todos()) {
      const casoDoMomento = CASOS_WV3[aula]?.[m - 1]
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      expect(item.prompt).toBe(casoDoMomento?.prompt as string)
      expect(item.hints).toEqual(casoDoMomento?.hints as readonly string[])
    }
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(sol(item).explanation).toBe(PASSO[chave]?.festa as string)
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
      for (const privado of ['explanation', 'falas', 'falasCasos', 'certa', 'certo'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      for (const fala of [...sol(item).fronteira.falasCasos, ...sol(item).fronteira.falas])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(cfg(item).previsao.pergunta))
      expect(learner).toContain(JSON.stringify(cfg(item).fronteira.afirmacao))
    }
  })

  test('a previsão e a fronteira têm a forma certa: a fala da condição certa é a festa', () => {
    for (const { aula, m, chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      const casoDoMomento = CASOS_WV3[aula]?.[m - 1]
      const fronteira = casoDoMomento?.fronteira
      if (!casoDoMomento?.prever || !fronteira) throw new Error(`Sem passo: ${chave}`)
      expect(s.previsao).toBe(PASSO[chave]?.previsao as number)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.previsao).toEqual({
        pergunta: casoDoMomento.prever.pergunta,
        opcoes: casoDoMomento.prever.opcoes,
      })
      expect(c.fronteira).toEqual({
        afirmacao: fronteira.afirmacao,
        casos: fronteira.casos.map((k) => k.t),
        pergunta: fronteira.pergunta,
        condicoes: fronteira.condicoes.map((k) => k.t),
      })
      expect(s.fronteira.caso).toBe(fronteira.casoCerto)
      expect(s.fronteira.certa).toBe(fronteira.certa)
      expect(s.fronteira.falasCasos).toEqual(fronteira.casos.map((k) => k.fala))
      // O caso certo diz que a afirmação cai; os outros, não.
      for (const [i, fala] of s.fronteira.falasCasos.entries())
        expect(fala.endsWith('A afirmação cai!')).toBe(i === s.fronteira.caso)
      expect(s.fronteira.falas[s.fronteira.certa]).toBe(s.explanation)
      for (const [i, fala] of s.fronteira.falas.entries())
        if (i !== s.fronteira.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
      for (const [i, condicao] of fronteira.condicoes.entries())
        expect(condicao.porque.length > 0).toBe(i !== fronteira.certa)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caso da fronteira', () => {
    for (const { chave, item } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, VENCE[chave] ?? {}).marks).toEqual(['previsao'])
      expect(check(item, pronto(chave))).toEqual({
        result: 'not_yet',
        feedback: K_FRONTEIRA_PEDIDO,
        summary: expect.any(String),
        marks: ['fronteira', 'previsao-certa'],
      })
      const outra = PASSO[chave]?.previsao === 0 ? 1 : 0
      expect(check(item, { ...VENCE[chave], previsao: outra }).marks).toEqual([
        'fronteira',
        'previsao-diferente',
      ])
    }
  })

  test('a fronteira: cada caso dá a sua fala, a condição errada o porquê, a certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item)
      const jogada = pronto(chave)
      for (const [i, fala] of s.fronteira.falasCasos.entries()) {
        if (i === s.fronteira.caso) continue
        const tocou = { ...jogada, fronteiraCaso: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['fronteira', `fronteira-caso-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, fronteiraCaso: s.fronteira.caso }
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: s.fronteira.falasCasos[s.fronteira.caso] as string,
        summary: expect.any(String),
        marks: ['fronteira', 'fronteira-condicao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.fronteira.certa)) {
        const escolheu = { ...achou, fronteiraCondicao: i }
        expect(decides(item, achou, escolheu)).toBe(true)
        expect(check(item, escolheu)).toEqual({
          result: 'not_yet',
          feedback: s.fronteira.falas[i] as string,
          summary: expect.any(String),
          marks: ['fronteira', 'fronteira-condicao', `fronteira-condicao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...achou, fronteiraCondicao: s.fronteira.certa }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: s.explanation })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A condição certa sem o caso que testa não passa.
      expect(check(item, { ...jogada, fronteiraCondicao: s.fronteira.certa }).result).toBe(
        'not_yet',
      )
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a fronteira', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala, marca] of erros) {
        const result = check(item, { ...patch, previsao: PASSO[chave]?.previsao })
        expect({ chave, feedback: result.feedback }).toEqual({ chave, feedback: fala })
        expect(result.result).toBe('not_yet')
        expect(result.marks ?? []).not.toContain('fronteira')
        if (marca) expect(result.marks ?? []).toContain(marca)
      }
    }
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz uma resposta ainda vazia', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const lacunas = [...(s.registro ?? []), ...(s.lacunas ?? [])]
      const respostas = RESPOSTAS[chave] ?? []
      // Cada texto, com a primeira lacuna cuja resposta ele não pode dizer.
      const textos: (readonly [string, number])[] = [
        ...item.hints.map((t) => [t, 0] as const),
        [cfg(item).previsao.pergunta, 0],
        ...cfg(item).previsao.opcoes.map((t) => [t, 0] as const),
        ...lacunas.flatMap((l, i) =>
          [...(l.erros ?? []).map((e) => e.fala), ...(l.outro ? [l.outro] : [])].map(
            (t) => [t, i] as const,
          ),
        ),
        ...(s.proximos ?? []).map((t, k) => [t, k + 1] as const),
        // As falas dos passos do pior caso (a do pior caso e a da peça a mais).
        ...(s.falas ?? []).map((t, k) => [t, s.falas?.length === 4 && k >= 2 ? 1 : 0] as const),
        // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o
        // core (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar.
        ...(REVER_DO_VISIONARIO[aula] ? [[item.rever, 0] as const] : []),
      ]
      for (const [texto, desde] of textos)
        for (const resposta of respostas.slice(desde).flat())
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
    }
  })

  test('o caso de cada momento não repete o de nenhum momento das outras faixas nem de outra aula do Visionário', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA as never,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        arquiteto: AULAS_ARQUITETO,
        realizador: AULAS_REALIZADOR,
        visionario: AULAS_VISIONARIO,
      }
    const daMecanica = (mecanica: string, aulaDoVisionario: number) =>
      Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          faixa === 'visionario' && Number(aula) === aulaDoVisionario
            ? []
            : momentos
                .filter((m) => m.config.mechanic === mecanica)
                .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      )
    for (const { aula, chave, item } of todos()) {
      const iguais = daMecanica(MECANICA[aula] as string, aula).filter((o) => o.caso === caso(item))
      expect({ chave, iguais }).toEqual({ chave, iguais: [] })
    }
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_VISIONARIO[aula] ?? []
      if (!m1 || !m2) throw new Error(`Sem aula: ${aula}`)
      expect(caso(m1)).not.toBe(caso(m2))
    }
  })

  test('as mecânicas ampliadas aceitam o caso novo e não mudam os de antes', () => {
    const aceita = (aula: number, m: 1 | 2, patch: Patch) =>
      FaiscaGameConfigSchema.safeParse({
        ...(AULAS_VISIONARIO[aula]?.[m - 1]?.config as Patch),
        ...patch,
      }).success
    // O polígono: de 5 a 16 lados.
    expect(aceita(14, 2, { lados: 16 })).toBe(true)
    expect(aceita(14, 2, { lados: 17 })).toBe(false)
    expect(aceita(14, 2, { lados: 4 })).toBe(false)
    expect(AULA_POLIGONO[15]).toBe('pentadecágono')
    expect(AULA_POLIGONO[16]).toBe('hexadecágono')
    // A tabela 5 × 5 joga até a última casa; a 5 × 6 também cabe na jogada.
    const item = AULAS_VISIONARIO[12]?.[1]
    if (!item) throw new Error('Sem a aula 12')
    expect(() =>
      parseFaiscaGameState(item.config, stateOf(item, { casas: tabela(25, 19) })),
    ).not.toThrow()
    expect(() => parseFaiscaGameState(item.config, stateOf(item, { casas: [25] }))).toThrow()
    // A semelhança: as figuras de antes continuam com 2 algarismos na área do maior; as novas, 3.
    expect(arqSemelhancaMaximos({ momento: 1, figura: 'retangulo' })).toEqual([1, 2])
    expect(arqSemelhancaMaximos({ momento: 2, figura: 'isosceles' })).toEqual([2])
    expect(arqSemelhancaMaximos({ momento: 1, figura: 'retangulo-5-12-13' })).toEqual([1, 3])
    expect(arqSemelhancaMaximos({ momento: 2, figura: 'escaleno-13-14-15' })).toEqual([3])
    expect(ARQ_SEMELHANCA_FIGURAS.retangulo).toEqual({
      menor: [3, 4, 5],
      maior: [6, 8, 10],
      area: 6,
    })
    // As retas do Visionário (o Realizador acrescentou a `retangulo-8-15-17` depois, só por acréscimo).
    expect(ARQ_SEMELHANCA_RETOS.slice(0, 2)).toEqual(['retangulo', 'retangulo-5-12-13'])
    // O momento 1 cobre com a cópia da pilha: só figura com ângulo reto.
    expect(aceita(15, 1, { figura: 'retangulo' })).toBe(true)
    expect(aceita(15, 1, { figura: 'escaleno-13-14-15' })).toBe(false)
    expect(aceita(15, 1, { figura: 'isosceles' })).toBe(false)
    expect(aceita(15, 2, { figura: 'retangulo-5-12-13' })).toBe(true)
  })

  test('o protótipo (AULAS_VISIONARIO_BASE) continua o mesmo', () => {
    for (const aula of [11, 12, 13]) {
      expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR1_AULAS[aula] as never)
      expect(AULAS_VISIONARIO[aula]).not.toBe(AULAS_VISIONARIO_BASE[aula])
    }
    for (const aula of [14, 15]) expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR2_AULAS[aula] as never)
    const base = (aula: number, m: 1 | 2) =>
      AULAS_VISIONARIO_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(11, 1)).toMatchObject({ objetos: 2 })
    expect(base(11, 2)).toMatchObject({ objetos: 4 })
    expect(base(12, 1)).toMatchObject({ simbolos: ['estrela', 'lua'], proibido: [1, 2] })
    expect(base(12, 2)).toMatchObject({ simbolos: ['estrela', 'lua', 'coracao', 'gota'] })
    expect(base(13, 1)).toMatchObject({ caixas: 2, limite: 3, pecas: 8 })
    expect(base(13, 2)).toMatchObject({ caixas: 4, limite: 3, pecas: 16 })
    expect(base(14, 1)).toMatchObject({ lados: 5 })
    expect(base(14, 2)).toMatchObject({ lados: 6 })
    expect(base(15, 1)).toMatchObject({ figura: 'retangulo' })
    expect(base(15, 2)).toMatchObject({ figura: 'isosceles' })
    expect(AULAS_VISIONARIO_BASE[11]?.[0]?.prompt).toBe(
      'Ponha os 2 separadores na fila: toque num separador e depois numa posição.',
    )
  })
})
