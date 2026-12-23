import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR, AULAS_REALIZADOR_BASE } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO, AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR1_AULAS } from '../src/activity-games/explorador/rr1-aulas'
import { RR2_AULAS } from '../src/activity-games/explorador/rr2-aulas'
import { CASOS_RV5 } from '../src/activity-games/explorador/rv5-casos'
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
 * O módulo 5 do Realizador (aulas 25 a 30) com o caso próprio (`rv5-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa passa pela previsão e pela situação nova, os
 * erros típicos dão a fala exata, a previsão e a situação têm a forma certa (a fala da razão certa é
 * a festa), nada da solução vai para a tela, nenhuma dica, retorno, porquê ou previsão diz a resposta
 * ainda não dada, nenhum caso repete o de outra faixa, de um protótipo ou de outra aula do
 * Realizador, e o protótipo (`AULAS_REALIZADOR_BASE`) continua o mesmo.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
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
  porques?: readonly { figura: string; text: string }[]
  mesmo?: Readonly<{ pedido: string; porques: readonly { posicao: number; text: string }[] }>
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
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

const AULAS = [25, 26, 27, 28, 29, 30] as const
const MECANICA: Readonly<Record<number, string>> = {
  25: 'aula_inv_barras',
  26: 'aula_con_ciclo',
  27: 'aula_inv_malha',
  28: 'aula_con_diagonais',
  29: 'aula_inv_piramide',
  30: 'aula_con_tabela',
}

const ciclo1 = { marcados: [0, 1, 2], blocos: 8, parou: true }
const ciclo2 = { blocos: 13, parou: true }
const malha1 = { caminho: 'xxxyyyy' }
const malha2 = { caminho: 'xxxxyyy' }
const hepta = { diagonais: [2, 3, 4, 5] }
const deca = { diagonais: [2, 3, 4, 5, 6, 7, 8] }
const prisma = { camadas: 2, despejos: 3 }
const tabela1 = { casas: Array.from({ length: 15 }, (_, i) => i) }
// 5 × 4 sem a casa do cadeado (o raio no quadrado: 4 × 4 + 1 = 17).
const tabela2 = { casas: Array.from({ length: 20 }, (_, i) => i).filter((i) => i !== 17) }

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da situação).
const VENCE: Readonly<Record<string, Patch>> = {
  // Soma 31, diferença 17: 31 − 17 = 14, 14 ÷ 2 = 7, o pedaço volta, 7 + 17 = 24.
  '25-1': { pedaco: 'volta', registro: [14, 7, 24] },
  // Soma 38, diferença 12: o maior 25.
  '25-2': { pedaco: 'fora', registro: [25] },
  // Posição 25: 8 blocos de 3, sobra 1, a estrela; de 26 a 30, o 28.
  '26-1': { ...ciclo1, registro: [1], figura: 'estrela', mesmo: 28 },
  // Posição 39: 13 blocos, sobra zero, o quadrado.
  '26-2': { ...ciclo2, figura: 'quadrado' },
  // B = (18, 24), cada quadrado vale 6: 324 + 576 = 900, AB = 30.
  '27-1': { ...malha1, registro: [900, 30] },
  // B = (52, 39), cada quadrado vale 13: AB = 65.
  '27-2': { ...malha2, registro: [65] },
  // Heptágono: 4 diagonais, 5 triângulos, 900.
  '28-1': { ...hepta, registro: [5, 900] },
  // Decágono: 7 diagonais, 1440.
  '28-2': { ...deca, registro: [1440] },
  // Base 21, altura 2: prisma 42, pirâmide 14.
  '29-1': { ...prisma, registro: [42, 14] },
  // Base 60, altura 2: prisma 120, pirâmide 40.
  '29-2': { ...prisma, registro: [40] },
  // 5 × 3, sem proibido: 15.
  '30-1': { ...tabela1, registro: [15] },
  // 5 × 4 com o raio no quadrado proibido: 19.
  '30-2': { ...tabela2, registro: [19] },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '25-1': { previsao: 0, festa: 'Isso! O maior é 24: 24 + 7 = 31 e 24 − 7 = 17.' },
  '25-2': { previsao: 0, festa: 'O maior é 25: 25 + 13 = 38 e 25 − 13 = 12.' },
  '26-1': { previsao: 1, festa: 'Isso! 25 e 28 têm estrela: a diferença, 3, é um bloco inteiro.' },
  '26-2': {
    previsao: 1,
    festa: 'Quadrado! 39 = 3 × 13 + 0: o 39 fecha o 13º bloco, e o bloco termina no quadrado.',
  },
  '27-1': { previsao: 0, festa: 'Isso! AB = 30. A reta é mais curta que os 42 pela malha.' },
  '27-2': { previsao: 0, festa: 'AB = 65: 52 × 52 + 39 × 39 = 4225 = 65 × 65.' },
  '28-1': { previsao: 1, festa: 'Isso! 5 triângulos de 180°: 5 × 180 = 900°.' },
  '28-2': { previsao: 0, festa: 'Isso! 8 triângulos de 180°: 8 × 180 = 1440°.' },
  '29-1': { previsao: 0, festa: 'Isso! O prisma tem 42, e a pirâmide enche um terço dele: 14.' },
  '29-2': { previsao: 0, festa: 'A pirâmide tem 40: um terço do prisma de 120.' },
  '30-1': { previsao: 0, festa: 'Isso! 5 símbolos, cada um com 3 molduras: 5 × 3 = 15 pares.' },
  '30-2': { previsao: 0, festa: 'Isso! 20 pares na tabela, menos o proibido: 19.' },
}

/** O caminho que usa a mesma matemática e a razão certa de cada situação (conferidos à mão). */
const SITUACAO: Readonly<Record<string, Readonly<{ metodo: number; certa: number }>>> = {
  '25-1': { metodo: 1, certa: 2 },
  '25-2': { metodo: 1, certa: 1 },
  '26-1': { metodo: 0, certa: 2 },
  '26-2': { metodo: 2, certa: 0 },
  '27-1': { metodo: 1, certa: 0 },
  '27-2': { metodo: 2, certa: 1 },
  '28-1': { metodo: 2, certa: 0 },
  '28-2': { metodo: 0, certa: 1 },
  '29-1': { metodo: 1, certa: 2 },
  '29-2': { metodo: 0, certa: 0 },
  '30-1': { metodo: 2, certa: 0 },
  '30-2': { metodo: 1, certa: 2 },
}

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '25-1': [
    [{ pedaco: 'fora', registro: [48] }, 'O pedaço sai da soma: tire, não some.'],
    [
      { pedaco: 'fora', registro: [20] },
      'Tire a diferença da soma: o que sobra são as duas barras iguais.',
    ],
    [
      { pedaco: 'fora', registro: [14, 4] },
      'As duas barras iguais dividem o que sobrou: quanto fica em cada uma?',
    ],
    [{ pedaco: 'volta', registro: [14, 7, 7] }, '7 é o menor. Falta devolver o pedaço ao maior.'],
    [{ pedaco: 'volta', registro: [14, 7, 17] }, '17 é só o pedaço. Junte o menor e o pedaço.'],
    [{ pedaco: 'volta', registro: [14, 7, 31] }, '31 é a soma dos dois.'],
    [{ pedaco: 'volta', registro: [14, 7, 22] }, 'Junte o menor e o pedaço que voltou.'],
  ],
  '25-2': [
    [
      { pedaco: 'fora', registro: [19] },
      '19 é a metade da soma: assim os dois seriam iguais, e a diferença é 12.',
    ],
    [
      { pedaco: 'fora', registro: [26] },
      '26 são as duas barras iguais juntas. Reparta e devolva o pedaço.',
    ],
    [{ pedaco: 'fora', registro: [13] }, '13 é o menor. O maior tem o pedaço a mais.'],
    [{ pedaco: 'fora', registro: [12] }, '12 é só o pedaço da diferença.'],
    [
      { pedaco: 'fora', registro: [50] },
      '38 + 12 junta o pedaço à soma. O pedaço sai antes de repartir.',
    ],
    [
      { pedaco: 'fora', registro: [31] },
      '19 + 12 conta o pedaço demais: a metade da soma já tem metade do pedaço.',
    ],
    [
      { pedaco: 'fora', registro: [27] },
      'Tire o pedaço, reparta o que sobra e devolva o pedaço ao maior.',
    ],
  ],
  '26-1': [
    [{ ...ciclo1, registro: [3] }, 'Com 3 fecha outro bloco: chegaria ao 27.'],
    [
      { ...ciclo1, registro: [0] },
      'Com sobra zero, o 25 fecharia um bloco. Confira onde param os blocos inteiros.',
    ],
    [
      { ...ciclo1, registro: [2] },
      'Veja onde param os blocos inteiros e conte as posições entre esse ponto e o 25.',
    ],
    [
      { ...ciclo1, registro: [1], figura: 'circulo' },
      'O círculo é o 2º do bloco: seria sobra 2. Confira a sobra do registro.',
    ],
    [
      { ...ciclo1, registro: [1], figura: 'quadrado' },
      'O quadrado fecha o bloco: seria sobra zero. Confira a sobra do registro.',
    ],
    [
      { ...ciclo1, registro: [1], figura: 'estrela', mesmo: 26 },
      '26 − 25 = 1: anda 1 dentro do bloco. É círculo.',
    ],
  ],
  '26-2': [
    [
      { ...ciclo2, figura: 'estrela' },
      'A estrela abre cada bloco. Confira se depois dos blocos inteiros sobra alguma posição.',
    ],
    [
      { ...ciclo2, figura: 'circulo' },
      'O círculo fica no meio do bloco. Onde termina o último bloco inteiro?',
    ],
  ],
  '27-1': [
    [
      { ...malha1, registro: [42] },
      'Somar os lados não dá AB. Some os números dos dois quadrados.',
    ],
    [{ ...malha1, registro: [900, 42] }, 'Pela malha são 42. AB é a reta, mais curta.'],
  ],
  '27-2': [
    [
      { ...malha2, registro: [91] },
      'Pela malha são 91: os dois lados somados. AB é a reta, mais curta.',
    ],
    [
      { ...malha2, registro: [4225] },
      '4225 é AB vezes AB. Falta o número que, vezes ele mesmo, dá isso.',
    ],
    [{ ...malha2, registro: [60] }, '60 × 60 = 3600. Ainda falta para 4225.'],
    [{ ...malha2, registro: [70] }, '70 × 70 = 4900. Passou de 4225.'],
    [{ caminho: 'xxxyyyy' }, 'O par é (x, y): primeiro 52 para a direita, depois 39 para cima.'],
  ],
  '28-1': [
    [{ ...hepta, registro: [4, null] }, '4 são as diagonais. Conte os triângulos pintados.'],
    [{ ...hepta, registro: [7, null] }, '7 são os lados. Conte os triângulos pintados.'],
    [
      { ...hepta, registro: [5, 1260] },
      '7 × 180 conta um triângulo por lado; de um canto saem menos.',
    ],
    [{ ...hepta, registro: [5, 720] }, '720 conta 4 triângulos: use os que você contou.'],
    [{ ...hepta, registro: [5, 800] }, 'Multiplique os triângulos que você contou por 180.'],
  ],
  '28-2': [
    [
      { ...deca, registro: [1800] },
      '10 × 180 conta um triângulo por lado. De um canto saem menos.',
    ],
    [{ ...deca, registro: [1260] }, '7 × 180 usa as diagonais. Conte os triângulos pintados.'],
    [{ ...deca, registro: [900] }, '900 é a soma do heptágono, com 3 lados a menos.'],
    [{ ...deca, registro: [1620] }, 'Confira a contagem: conte de novo os triângulos pintados.'],
  ],
  '29-1': [
    [
      { camadas: 2, registro: [23] },
      'Somar base e altura não conta cubinhos. Conte as camadas do prisma.',
    ],
    [{ camadas: 2, registro: [21] }, '21 é uma camada só. O prisma tem 2 camadas.'],
    [{ ...prisma, registro: [42, 21] }, '21 é a área da base, não o volume da pirâmide.'],
    [{ ...prisma, registro: [42, 42] }, '42 é o prisma todo. A pirâmide enche só uma parte dele.'],
    [
      { ...prisma, registro: [42, 39] },
      'Tirar 3 não é tirar um terço. A pirâmide é um terço do prisma inteiro.',
    ],
    [
      { ...prisma, registro: [42, 7] },
      '7 é um terço da base. A pirâmide é um terço do prisma inteiro.',
    ],
  ],
  '29-2': [
    [{ ...prisma, registro: [120] }, '120 é o prisma inteiro. A pirâmide enche uma parte dele.'],
    [{ ...prisma, registro: [60] }, '60 é a área da base, uma camada só.'],
    [
      { ...prisma, registro: [20] },
      '20 é um terço da base. A pirâmide é um terço do prisma inteiro.',
    ],
    [{ ...prisma, registro: [62] }, '60 + 2 soma base e altura. Primeiro o prisma: camadas de 60.'],
    [
      { ...prisma, registro: [33] },
      'Primeiro o prisma inteiro, camada por camada. A pirâmide enche um terço dele.',
    ],
  ],
  '30-1': [
    [
      { ...tabela1, registro: [8] },
      'Somar símbolos e molduras conta as peças, não os pares. Cada linha tem uma casa por moldura.',
    ],
    [{ ...tabela1, registro: [3] }, '3 é uma linha só. Conte as linhas também.'],
  ],
  '30-2': [
    [
      { ...tabela2, registro: [20] },
      'Essa conta inclui a casa do cadeado, e esse par não pode ser feito.',
    ],
    [{ ...tabela2, registro: [9] }, '5 mais 4 soma símbolos e molduras, não conta os pares.'],
    [{ ...tabela2, registro: [18] }, 'Tirou um par a mais: só a casa do cadeado sai.'],
    [{ ...tabela2, registro: [16] }, 'Tirou uma linha inteira: só a casa do cadeado sai.'],
    [{ ...tabela2, registro: [15] }, 'Tirou uma coluna inteira: só a casa do cadeado sai.'],
    [{ ...tabela2, registro: [17] }, 'Conte os pares que cada linha pode e some.'],
  ],
}

/**
 * O resultado de cada momento (além dos números certos das lacunas, que o teste lê da solução):
 * nenhuma dica, previsão ou "No vídeo:" pode dizer nenhum deles; o retorno de uma lacuna não pode
 * dizer o número dela nem o de uma lacuna seguinte, nem o resultado; o porquê de uma figura errada
 * (e o de uma posição errada no passo do mesmo símbolo) não pode dizer a figura nem a posição certas.
 */
const RESULTADO: Readonly<Record<string, readonly (number | string)[]>> = {
  '25-1': [24],
  '25-2': [25],
  '26-1': [28, 'estrela'],
  '26-2': ['quadrado'],
  '27-1': [30],
  '27-2': [65],
  '28-1': [900],
  '28-2': [1440],
  '29-1': [14],
  '29-2': [40],
  '30-1': [15],
  '30-2': [19],
}

const todos = () =>
  AULAS.flatMap((aula) => {
    const par = AULAS_REALIZADOR[aula]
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
  'situacao',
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

describe('Realizador, módulo 5 (aulas 25 a 30): o caso próprio', () => {
  test('os seis casos estão no catálogo do Realizador, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_RV5).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(12)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      const meu = CASOS_RV5[aula]?.[m - 1]
      if (meu?.prompt) expect(item.prompt).toBe(meu.prompt)
      if (meu?.hints) expect(item.hints).toEqual(meu.hints)
    }
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect({ chave, issue: faiscaGameSolutionIssue(config, solution) }).toEqual({
        chave,
        issue: null,
      })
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
      for (const privado of ['explanation', 'falas', 'falasMetodos', 'certa', 'certo'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(JSON.stringify(sol(item).explanation))
      for (const fala of [...sol(item).situacao.falasMetodos, ...sol(item).situacao.falas])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(cfg(item).previsao.pergunta))
      expect(learner).toContain(JSON.stringify(cfg(item).situacao.contexto))
    }
  })

  test('a previsão e a situação têm a forma certa; a fala da razão certa é a festa', () => {
    for (const { chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(s.previsao).toBe(PASSO[chave]?.previsao as number)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.situacao.metodos).toHaveLength(3)
      expect(c.situacao.razoes).toHaveLength(3)
      expect(s.situacao.metodo).toBe(SITUACAO[chave]?.metodo as number)
      expect(s.situacao.certa).toBe(SITUACAO[chave]?.certa as number)
      expect(s.situacao.falasMetodos).toHaveLength(3)
      // O caminho certo diz que é a mesma matemática; os outros dizem por que não servem.
      expect(s.situacao.falasMetodos[s.situacao.metodo]).toStartWith('É a mesma matemática da aula')
      for (const [i, fala] of s.situacao.falasMetodos.entries())
        if (i !== s.situacao.metodo) expect(fala).not.toStartWith('É a mesma matemática')
      expect(s.situacao.falas[s.situacao.certa]).toBe(s.explanation)
      for (const [i, fala] of s.situacao.falas.entries())
        if (i !== s.situacao.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
      expect(c.plano.length).toBeGreaterThan(1)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, abre a situação nova', () => {
    for (const { chave, item } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, VENCE[chave] ?? {}).marks).toEqual(['previsao'])
      expect({ chave, ...check(item, pronto(chave)) }).toEqual({
        chave,
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = PASSO[chave]?.previsao === 0 ? 1 : 0
      expect(check(item, { ...VENCE[chave], previsao: outra }).marks).toEqual([
        'situacao',
        'previsao-diferente',
      ])
    }
  })

  test('a situação: cada caminho dá a sua fala, o certo pede a razão, a razão certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item).situacao
      const jogada = pronto(chave)
      for (const [i, fala] of s.falasMetodos.entries()) {
        if (i === s.metodo) continue
        const tocou = { ...jogada, situacaoMetodo: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toMatchObject({
          result: 'not_yet',
          feedback: fala,
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, situacaoMetodo: s.metodo }
      expect(check(item, achou)).toMatchObject({
        result: 'not_yet',
        feedback: s.falasMetodos[s.metodo] as string,
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.certa))
        expect(check(item, { ...achou, situacaoRazao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.falas[i],
        })
      const certa = { ...achou, situacaoRazao: s.certa }
      expect(decides(item, achou, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A razão certa sem o caminho certo não passa.
      expect(check(item, { ...jogada, situacaoRazao: s.certa }).result).toBe('not_yet')
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a situação', () => {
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
        expect(result.marks ?? []).not.toContain('situacao')
      }
    }
  })

  test('nenhuma dica, retorno, porquê, previsão ou "No vídeo:" diz a resposta ainda não dada', () => {
    const naoDiz = (
      chave: string,
      textos: readonly string[],
      respostas: readonly (number | string)[],
    ) => {
      for (const resposta of respostas)
        for (const texto of textos)
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
    }
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const lacunas = [...(s.registro ?? []), ...(s.lacunas ?? [])]
      const certos = lacunas.map((l) => l.certo)
      const resultado = RESULTADO[chave] ?? []
      naoDiz(
        chave,
        [
          item.prompt,
          ...item.hints,
          cfg(item).previsao.pergunta,
          ...cfg(item).previsao.opcoes,
          // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o
          // core (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar. O `checar.py`
          // confere a fonte.
          ...(REVER_DO_REALIZADOR[aula] ? [item.rever] : []),
        ],
        [...certos, ...resultado],
      )
      for (const [i, l] of lacunas.entries())
        naoDiz(
          chave,
          [...(l.erros ?? []).map((e) => e.fala), ...(l.outro ? [l.outro] : [])],
          [...certos.slice(i), ...resultado],
        )
      naoDiz(
        chave,
        [...(s.porques ?? []).map((p) => p.text), ...(s.mesmo?.porques ?? []).map((p) => p.text)],
        resultado,
      )
    }
  })

  test('o caso de cada momento não repete o de nenhuma outra faixa, protótipo ou aula do Realizador', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA as never,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        arquiteto: AULAS_ARQUITETO,
        'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
        visionario: AULAS_VISIONARIO,
        'visionario-prototipo': AULAS_VISIONARIO_BASE,
        'realizador-prototipo': AULAS_REALIZADOR_BASE,
      }
    const daMecanica = (mecanica: string, aulaAtual: number) => [
      ...Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      ),
      ...Object.entries(AULAS_REALIZADOR)
        .filter(([aula]) => Number(aula) !== aulaAtual)
        .flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `realizador/${aula}/${i + 1}`, caso: caso(m) })),
        ),
    ]
    for (const { aula, chave, item } of todos()) {
      // O protótipo do próprio momento conta só quando o caso não mudou (os momentos que já eram
      // próprios, 26/1, 27/1 e 30/1, ficam com o caso do protótipo deles).
      const iguais = daMecanica(MECANICA[aula] as string, aula).filter(
        (o) =>
          o.caso === caso(item) && o.onde !== `realizador-prototipo/${chave.replace('-', '/')}`,
      )
      expect({ chave, iguais }).toEqual({ chave, iguais: [] })
    }
    // Os dois momentos de cada aula também são casos diferentes entre si.
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_REALIZADOR[aula] ?? []
      if (!m1 || !m2) throw new Error(`Sem aula: ${aula}`)
      expect(caso(m1)).not.toBe(caso(m2))
    }
  })

  test('o protótipo (AULAS_REALIZADOR_BASE) continua o mesmo', () => {
    for (const aula of AULAS) {
      const fonte = aula === 26 || aula === 30 ? RR1_AULAS : RR2_AULAS
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(fonte[aula] as never)
      expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    }
    const base = (aula: number, m: 1 | 2) =>
      AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(25, 1)).toMatchObject({ soma: 7, diferenca: 3 })
    expect(base(25, 2)).toMatchObject({ soma: 8, diferenca: 0 })
    expect(base(26, 1)).toMatchObject({ posicao: 25, mesmo: { de: 26, ate: 30 } })
    expect(base(26, 2)).toMatchObject({ posicao: 30 })
    expect(base(27, 1)).toMatchObject({ unidade: 6, alvo: [3, 4] })
    expect(base(27, 2)).toMatchObject({ unidade: 8, alvo: [3, 4] })
    expect(base(28, 1)).toMatchObject({ lados: 5 })
    expect(base(28, 2)).toMatchObject({ lados: 6 })
    expect(base(29, 1)).toMatchObject({ largura: 6, profundidade: 5, altura: 2 })
    expect(base(29, 2)).toMatchObject({ largura: 8, profundidade: 6, altura: 2 })
    expect(base(30, 1)).toMatchObject({ proibido: null })
    expect(base(30, 2)).toMatchObject({ proibido: [2, 1] })
    expect(AULAS_REALIZADOR_BASE[25]?.[0]?.prompt).toBe(
      'Juntos são 7; o maior tem o pedaço 3 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
    )
  })
})
