import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR, AULAS_CONSTRUTOR_BASE } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR, AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR, AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { CON_CASAS_PORQUE } from '../src/activity-games/explorador/k1'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_VISIONARIO } from '../src/activity-games/explorador/rever-do-visionario'
import { WR1_AULAS } from '../src/activity-games/explorador/wr1-aulas'
import { CASOS_WV1 } from '../src/activity-games/explorador/wv1-casos'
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
 * O módulo 1 do Visionário (aulas 1 a 5) com o caso próprio (`wv1-casos.ts`, revisão de 22/12/2026):
 * cada momento é válido, a jogada certa passa pela previsão e pela fronteira, os erros típicos dão a
 * fala exata, a previsão e a fronteira têm a forma certa, nada da solução vai para a tela, nenhuma
 * dica, retorno, fala fixa ou previsão diz a resposta, nenhum caso repete o de outra faixa ou de outra
 * aula do Visionário, e os protótipos (`AULAS_VISIONARIO_BASE`) continuam os mesmos.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  plano: readonly string[]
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
  medida?: Lacuna
  porques?: readonly { figura: string; text: string }[]
  toques?: Readonly<Record<string, string>>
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

const AULAS = [1, 2, 3, 4, 5] as const
const MECANICA: Readonly<Record<number, string>> = {
  1: 'aula_con_casas',
  2: 'aula_con_fracoes',
  3: 'aula_con_ciclo',
  4: 'aula_con_escala',
  5: 'aula_inv_sinais',
}

const fracoes1 = { corte: 18, metade: 'direita', cortes: [6, 12], terco: 0 }
const fracoes2 = { corte: 9, metade: 'direita', cortes: [3, 6], terco: 0 }
const ciclo1 = { marcados: [0, 1, 2], blocos: 15, parou: true }
const ciclo2 = { blocos: 17, parou: true }
const escala = { regua: true, medida: 4, tocados: [0, 1, 2, 3] }

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da fronteira).
const VENCE: Readonly<Record<string, Patch>> = {
  // 0, 6 e 8 (cartões [6, 0, 8]): 8 na centena, 6 na dezena, 0 na unidade.
  '1-1': { casas: [2, 0, 1], registro: [860] },
  // 0, 6 e 9 (cartões [0, 9, 6]): 9, 6, 0.
  '1-2': { casas: [1, 2, 0] },
  // 36 peças: a metade da direita usada; o resto [0, 18) cortado em 6 e 12; o primeiro terço usado.
  '2-1': { ...fracoes1, registro: [18, 6, 12] },
  // 18 peças: a metade da direita usada; o resto [0, 9) cortado em 3 e 6.
  '2-2': { ...fracoes2, registro: [6] },
  // Posição 47: 15 blocos de 3, sobra 2, a estrela (o bloco é círculo, estrela, quadrado).
  '3-1': { ...ciclo1, registro: [2], figura: 'estrela' },
  // Posição 51 com o bloco estrela, quadrado, círculo: 17 blocos, sobra zero, o círculo.
  '3-2': { ...ciclo2, figura: 'circulo' },
  // 4 cm em 1 : 7500.
  '4-1': { ...escala, registro: [30000, 300] },
  // 4 cm em 1 : 4500.
  '4-2': { ...escala, registro: [180] },
  // 18 e 30 s: A até 90 (o 3º toque pelo registro), B até 90.
  '5-1': { A: 5, B: 3, registro: [54, 90] },
  // 15 e 20 s: A até 60, B até 60.
  '5-2': { A: 4, B: 3, registro: [60] },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '1-1': { previsao: 0, festa: 'Isso! 8 × 100 + 6 × 10 + 0 = 860, o maior número com 0, 6 e 8.' },
  '1-2': {
    previsao: 2,
    festa: '960 é o maior. O 8 da centena virou 9, e o número subiu 100: a centena vale 100.',
  },
  '2-1': {
    previsao: 1,
    festa:
      'Isso! Metade de 36 é 18. Um terço de 18 é 6. Sobram 12: um terço da barra, porque 2/3 de 1/2 é 1/3.',
  },
  '2-2': {
    previsao: 0,
    festa: 'Sobram 6, a metade das 12 de antes: metade de 18 é 9, um terço de 9 é 3, e 9 − 3 = 6.',
  },
  '3-1': { previsao: 1, festa: 'Isso! 47 = 3 × 15 + 2. Sobra 2: o 2º do bloco é a estrela.' },
  '3-2': {
    previsao: 0,
    festa: 'Círculo! 51 = 3 × 17 + 0: o 51 fecha o 17º bloco, e este bloco termina no círculo.',
  },
  '4-1': { previsao: 1, festa: 'Isso! 4 × 7500 cm = 30000 cm, que são 300 m.' },
  '4-2': {
    previsao: 0,
    festa:
      'Isso! 4 × 4500 cm = 18000 cm, que são 180 m: três quintos dos 300 m, como 4500 é três quintos de 7500.',
  },
  '5-1': {
    previsao: 0,
    festa:
      'Isso! 90 está nas duas listas: 18 = 2 × 3² e 30 = 2 × 3 × 5, e o MMC é 2 × 3² × 5 = 90.',
  },
  '5-2': {
    previsao: 1,
    festa: '60 s! 15 = 3 × 5 e 20 = 2² × 5: o 5 comum entra uma vez, 2² × 3 × 5 = 60.',
  },
}

/** O caso que testa de verdade e a condição certa de cada fronteira (a matemática conferida à mão). */
const FRONTEIRA: Readonly<Record<string, Readonly<{ caso: number; certa: number }>>> = {
  '1-1': { caso: 2, certa: 1 },
  '1-2': { caso: 1, certa: 0 },
  '2-1': { caso: 0, certa: 2 },
  '2-2': { caso: 1, certa: 0 },
  '3-1': { caso: 2, certa: 2 },
  '3-2': { caso: 2, certa: 1 },
  '4-1': { caso: 1, certa: 2 },
  '4-2': { caso: 1, certa: 0 },
  '5-1': { caso: 2, certa: 1 },
  '5-2': { caso: 2, certa: 1 },
}

const METROS = 'Cada 100 cm é 1 m. Divida os centímetros por 100.'
const LEIA = 'Leia na ordem das casas: centena, dezena, unidade.'

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '1-1': [
    [{ casas: [0, null, null] }, CON_CASAS_PORQUE[0]],
    [
      { casas: [2, 0, 1], registro: [14] },
      'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
    ],
    [{ casas: [2, 0, 1], registro: [806] }, LEIA],
    [{ casas: [2, 0, 1], registro: [68] }, LEIA],
    [
      { casas: [2, 0, 1], registro: [123] },
      'Leia o número que você montou, casa por casa, da esquerda para a direita.',
    ],
  ],
  '1-2': [
    // Com `semAntecipar`, a centena certa não entrega o cartão da dezena.
    [
      { casas: [1, 0, 2] },
      '906 não é o maior. A dezena vale mais que a unidade: compare os dois cartões que sobraram.',
    ],
    [
      { casas: [2, 1, 0] },
      '690 não é o maior. A casa das centenas vale mais: ponha nela o maior cartão.',
    ],
  ],
  '2-1': [
    [{ ...fracoes1, registro: [17] }, 'Conte as peças de uma metade.'],
    [
      { ...fracoes1, registro: [18, 12] },
      'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
    ],
    [
      { ...fracoes1, registro: [18, 6, 30] },
      'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
    ],
    [
      { ...fracoes1, registro: [18, 6, 24] },
      'O terço é do que restou da metade, e a metade usada também saiu da barra.',
    ],
    [
      { ...fracoes1, registro: [18, 6, 6] },
      'Esse é o terço que você usou. Conte as peças que ficaram.',
    ],
    [{ ...fracoes1, registro: [18, 6, 18] }, 'Falta tirar o terço que você usou.'],
    [{ ...fracoes1, registro: [18, 6, 40] }, 'Conte as peças que não estão cinza.'],
  ],
  '2-2': [
    [
      { ...fracoes2, registro: [3] },
      'O terço é do resto, as peças que sobraram da metade, e não das 18.',
    ],
    [{ ...fracoes2, registro: [9] }, 'Essa é a metade. Falta usar um terço do resto.'],
    [
      { ...fracoes2, registro: [12] },
      'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
    ],
    [
      { ...fracoes2, registro: [15] },
      'Falta tirar a metade usada. Conte só as peças que não estão cinza.',
    ],
    [{ ...fracoes2, registro: [7] }, 'Conte as peças que não estão cinza.'],
  ],
  '3-1': [
    [{ ...ciclo1, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 48, depois do 47.'],
    [
      { ...ciclo1, registro: [1] },
      'Com sobra 1, a posição seria a 46. Confira até onde chegam os blocos.',
    ],
    [
      { ...ciclo1, registro: [0] },
      'Os blocos inteiros não passam da posição perguntada. Conte o que fica depois deles.',
    ],
    [
      { ...ciclo1, registro: [2], figura: 'circulo' },
      'O círculo abre o bloco: seria sobra 1. Confira a sobra do registro.',
    ],
    [
      { ...ciclo1, registro: [2], figura: 'quadrado' },
      'O quadrado fecha o bloco: seria sobra zero. Confira a sobra do registro.',
    ],
  ],
  '3-2': [
    [
      { ...ciclo2, figura: 'estrela' },
      'A estrela abre o bloco: seria sobra 1. Veja se sobra alguma posição depois dos blocos inteiros.',
    ],
    [
      { ...ciclo2, figura: 'quadrado' },
      'O quadrado fica no meio do bloco. Veja onde termina o último bloco inteiro.',
    ],
  ],
  '4-1': [
    [{ regua: true, medida: 3 }, 'O segmento passa do 3. Olhe na régua onde ele termina.'],
    [{ regua: true, medida: 5 }, 'O segmento termina antes do 5. Olhe na régua.'],
    [
      { ...escala, registro: [3000] },
      'Faltou um zero? Confira quanto vale cada um dos cm do segmento.',
    ],
    [{ ...escala, registro: [123] }, 'Olhe o contador: quatro cm de 7500 cm cada.'],
    [{ ...escala, registro: [30000, 30000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala, registro: [30000, 3000] }, '1 m tem 100 cm, não 10.'],
    [{ ...escala, registro: [30000, 30] }, '1 m tem 100 cm, não 1000.'],
    [{ ...escala, registro: [30000, 777] }, METROS],
  ],
  '4-2': [
    [{ ...escala, registro: [18000] }, 'Isso está em centímetros. A pergunta pede metros.'],
    [{ ...escala, registro: [1800] }, '1 m tem 100 cm, não 10.'],
    [{ ...escala, registro: [18] }, '1 m tem 100 cm, não 1000.'],
    [
      { ...escala, registro: [300] },
      'Essa é a distância da escala de antes. Confira quanto vale cada cm agora.',
    ],
    [{ ...escala, registro: [777] }, METROS],
  ],
  '5-1': [
    [{ A: 2, registro: [66] }, '66 é 36 + 30, o passo de B. A toca a cada 18 s.'],
    [
      { A: 2, registro: [55] },
      'Os toques de A vão de 18 em 18. Confira o toque que vem depois do 36.',
    ],
    [{ A: 5, B: 3, registro: [54, 540] }, '18 × 30 também é um encontro, mas não o primeiro.'],
    [{ A: 5, B: 3, registro: [54, 6] }, '6 divide os dois. A pergunta é quando tocam juntos.'],
    [{ A: 5, B: 3, registro: [54, 48] }, 'Somar não dá o encontro: 48 não é múltiplo de 18.'],
    [{ A: 5, B: 3, registro: [54, 36] }, 'Aos 36 s só o sino A toca.'],
    [{ A: 5, B: 3, registro: [54, 30] }, 'Aos 30 s só o apito B toca.'],
    [{ A: 5, B: 3, registro: [54, 180] }, '180 também é encontro, mas antes já tocaram juntos.'],
    [{ A: 5, B: 3, registro: [54, 77] }, 'Procure a primeira marca que brilha nas duas trilhas.'],
  ],
  '5-2': [
    [{ A: 2, B: 2, registro: [300] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [5] }, 'Aos 5 s nenhum sinal toca.'],
    [{ A: 2, B: 2, registro: [20] }, 'A toca aos 15, 30, 45: não toca aos 20.'],
    [{ A: 2, B: 2, registro: [35] }, 'Somar não dá o encontro: A não toca aos 35.'],
    [
      { A: 2, B: 2, registro: [45] },
      'A toca aos 45, mas B não: confira os toques de B, de 20 em 20.',
    ],
    [
      { A: 2, B: 2, registro: [40] },
      'B toca aos 40, mas A não: confira os toques de A, de 15 em 15.',
    ],
    [{ A: 2, B: 2, registro: [120] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [77] }, 'Compare as marcas: quando as duas trilhas tocam juntas?'],
  ],
}

/** As respostas de cada momento: os números certos das lacunas, o resultado e a figura. */
const RESPOSTAS: Readonly<Record<string, readonly (number | string)[]>> = {
  '1-1': [860],
  '1-2': [960],
  '2-1': [18, 6, 12],
  '2-2': [6],
  '3-1': [2, 'estrela'],
  '3-2': ['círculo'],
  '4-1': [4, 30000, 300],
  '4-2': [4, 180],
  '5-1': [54, 90],
  '5-2': [60],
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

/** O número (ou a palavra) dito por inteiro no texto. */
const diz = (texto: string, resposta: number | string) =>
  typeof resposta === 'number'
    ? new RegExp(`(?<![\\d.,])${resposta}(?![\\d.,]\\d|\\d)`).test(texto)
    : texto.toLowerCase().includes(resposta)

describe('Visionário, módulo 1 (aulas 1 a 5): o caso próprio', () => {
  test('os cinco casos estão no catálogo do Visionário, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_WV1).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(10)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      expect(item.prompt).toBe(CASOS_WV1[aula]?.[m - 1]?.prompt as string)
      expect(item.hints).toEqual(CASOS_WV1[aula]?.[m - 1]?.hints as readonly string[])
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
      expect(learner).not.toContain(JSON.stringify(sol(item).explanation))
      for (const fala of [...sol(item).fronteira.falasCasos, ...sol(item).fronteira.falas])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(cfg(item).previsao.pergunta))
      expect(learner).toContain(JSON.stringify(cfg(item).fronteira.afirmacao))
    }
  })

  test('a previsão e a fronteira têm a forma certa; a fala da condição certa é a festa', () => {
    for (const { chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(s.previsao).toBe(PASSO[chave]?.previsao as number)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.fronteira.casos).toHaveLength(3)
      expect(c.fronteira.condicoes).toHaveLength(3)
      expect(s.fronteira.caso).toBe(FRONTEIRA[chave]?.caso as number)
      expect(s.fronteira.certa).toBe(FRONTEIRA[chave]?.certa as number)
      expect(s.fronteira.falasCasos).toHaveLength(3)
      // O caso que testa derruba a afirmação; os outros dois só confirmam ou nem testam.
      expect(s.fronteira.falasCasos[s.fronteira.caso]).toEndWith('A afirmação cai!')
      for (const [i, fala] of s.fronteira.falasCasos.entries())
        if (i !== s.fronteira.caso) expect(fala).toMatch(/só confirma|nem testa/i)
      expect(s.fronteira.falas[s.fronteira.certa]).toBe(s.explanation)
      for (const [i, fala] of s.fronteira.falas.entries())
        if (i !== s.fronteira.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
      expect(c.plano.length).toBeGreaterThan(1)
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

  test('a fronteira: cada caso dá a sua fala, o certo pede a condição, a condição certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item)
      const jogada = pronto(chave)
      for (const [i, fala] of s.fronteira.falasCasos.entries()) {
        if (i === s.fronteira.caso) continue
        const tocou = { ...jogada, fronteiraCaso: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toMatchObject({
          result: 'not_yet',
          feedback: fala,
          marks: ['fronteira', `fronteira-caso-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, fronteiraCaso: s.fronteira.caso }
      expect(check(item, achou)).toMatchObject({
        result: 'not_yet',
        feedback: s.fronteira.falasCasos[s.fronteira.caso] as string,
        marks: ['fronteira', 'fronteira-condicao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.fronteira.certa))
        expect(check(item, { ...achou, fronteiraCondicao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.fronteira.falas[i],
        })
      const certa = { ...achou, fronteiraCondicao: s.fronteira.certa }
      expect(decides(item, achou, certa)).toBe(true)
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
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: PASSO[chave]?.previsao })
        expect({ chave, patch, result: result.result, fala: result.feedback }).toEqual({
          chave,
          patch,
          result: 'not_yet',
          fala,
        })
        expect(result.marks ?? []).not.toContain('fronteira')
      }
    }
  })

  test('`semAntecipar` no momento 2 da aula 1: sem ele, a fala de antes (as outras faixas não mudam)', () => {
    const item = AULAS_VISIONARIO[1]?.[1]
    if (!item) throw new Error('Sem a aula 1')
    expect((item.config as Patch).semAntecipar).toBe(true)
    const { semAntecipar: _s, ...antes } = item.config as Patch
    const semOCampo = { ...item, config: antes as never }
    expect(check(semOCampo, { casas: [1, 0, 2], previsao: 2 }).feedback).toBe(
      '906 não é o maior. A dezena vale mais que a unidade: o 6 rende mais nas dezenas.',
    )
    expect(check(item, { casas: [1, 0, 2], previsao: 2 }).feedback).not.toContain('6 rende')
    // Nenhuma outra faixa liga o campo.
    // (o Realizador parte dos protótipos e liga o campo no caso próprio dele; o protótipo segue sem.
    // O Construtor e o Inventor ligam no curso, na revisão do Faça você de 22/12/2026; as bases seguem sem.)
    for (const catalogo of [
      AULAS_CONSTRUTOR_BASE,
      AULAS_INVENTOR_BASE,
      AULAS_ARQUITETO,
      AULAS_REALIZADOR_BASE,
    ])
      for (const par of Object.values(catalogo))
        for (const m of par)
          if (m.config.mechanic === 'aula_con_casas')
            expect((m.config as Patch).semAntecipar).toBeUndefined()
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz a resposta ainda não dada', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const lacunas = [...(s.medida ? [s.medida] : []), ...(s.registro ?? [])]
      const textos = [
        ...item.hints,
        ...lacunas.flatMap((l) => [
          ...(l.erros ?? []).map((e) => e.fala),
          ...(l.outro ? [l.outro] : []),
        ]),
        ...(s.porques ?? []).map((p) => p.text),
        ...Object.values(s.toques ?? {}),
        cfg(item).previsao.pergunta,
        ...cfg(item).previsao.opcoes,
        // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o core
        // (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar. O `checar.py` confere a fonte.
        ...(REVER_DO_VISIONARIO[aula] ? [item.rever] : []),
      ]
      for (const resposta of RESPOSTAS[chave] ?? [])
        for (const texto of textos)
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
    }
    // A escala: a fala do passo k só aparece com os passos de antes feitos; não diz o que ainda falta.
    for (const chave of ['4-1', '4-2']) {
      const [aula, m] = chave.split('-').map(Number) as [number, number]
      const item = AULAS_VISIONARIO[aula]?.[m - 1]
      if (!item) throw new Error(`Sem ${chave}`)
      const s = sol(item)
      const passos = [null, s.medida?.certo, null, ...(s.registro ?? []).map((l) => l.certo)]
      for (const [k, fala] of (s.falas ?? []).entries())
        for (const resposta of passos.slice(k))
          if (resposta != null)
            expect({ chave, fala, diz: diz(fala, resposta) }).toEqual({ chave, fala, diz: false })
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
      }
    const daMecanica = (mecanica: string, aulaAtual: number) => [
      ...Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      ),
      ...Object.entries(AULAS_VISIONARIO)
        .filter(([aula]) => Number(aula) !== aulaAtual)
        .flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `visionario/${aula}/${i + 1}`, caso: caso(m) })),
        ),
    ]
    for (const { aula, chave, item } of todos()) {
      const iguais = daMecanica(MECANICA[aula] as string, aula).filter((o) => o.caso === caso(item))
      expect({ chave, iguais }).toEqual({ chave, iguais: [] })
    }
    // Os dois momentos de cada aula também são casos diferentes entre si.
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_VISIONARIO[aula] ?? []
      if (!m1 || !m2) throw new Error(`Sem aula: ${aula}`)
      expect(caso(m1)).not.toBe(caso(m2))
    }
  })

  test('o protótipo (AULAS_VISIONARIO_BASE) continua o mesmo', () => {
    for (const aula of AULAS) {
      expect(AULAS_VISIONARIO_BASE[aula]).toBe(WR1_AULAS[aula] as never)
      expect(AULAS_VISIONARIO[aula]).not.toBe(AULAS_VISIONARIO_BASE[aula])
    }
    const base = (aula: number, m: 1 | 2) => WR1_AULAS[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(1, 1)).toMatchObject({ cartas: [3, 0, 4] })
    expect(base(1, 2)).toMatchObject({ cartas: [4, 0, 5] })
    expect(base(1, 2)).not.toHaveProperty('semAntecipar')
    expect(base(2, 1)).toMatchObject({ pecas: 12, tesouras: true, lacunas: [1, 1, 1] })
    expect(base(2, 2)).toMatchObject({ pecas: 24, tesouras: false, lacunas: [2] })
    expect(base(3, 1)).toMatchObject({ posicao: 23, bloco: ['estrela', 'circulo', 'quadrado'] })
    expect(base(3, 2)).toMatchObject({ posicao: 30, bloco: ['estrela', 'circulo', 'quadrado'] })
    expect(base(4, 1)).toMatchObject({ escala: 2000, cm: 3 })
    expect(base(4, 2)).toMatchObject({ escala: 4000, cm: 3 })
    expect(base(5, 1)).toMatchObject({ a: 12, b: 18 })
    expect(base(5, 2)).toMatchObject({ a: 16, b: 24 })
    expect(WR1_AULAS[1]?.[0]?.prompt).toBe(
      'Forme o maior número com 0, 3 e 4. Siga o plano: comece pela centena.',
    )
  })
})
