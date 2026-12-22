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
import {
  ARQ_SEMELHANCA_FIGURAS,
  ARQ_SEMELHANCA_RETOS,
  arqSemelhancaMaximos,
} from '../src/activity-games/explorador/q1'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR2_AULAS } from '../src/activity-games/explorador/rr2-aulas'
import { RR3_AULAS } from '../src/activity-games/explorador/rr3-aulas'
import { CASOS_RV6 } from '../src/activity-games/explorador/rv6-casos'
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
 * O módulo 6 do Realizador (aulas 31 a 36) com o caso próprio (`rv6-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa passa pela previsão e pela situação nova, os
 * erros típicos dão a fala exata, a previsão e a situação têm a forma certa (a fala da razão certa é
 * a festa), nada da solução vai para a tela, nenhuma dica, retorno, fala fixa ou previsão diz uma
 * resposta ainda não dada, nenhum caso repete o de outra faixa, de um protótipo ou de outra aula do
 * Realizador, as figuras novas da semelhança valem só por acréscimo e os protótipos
 * (`AULAS_REALIZADOR_BASE`) continuam os mesmos.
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
  certo: number | readonly number[]
  erros?: readonly { fala: string }[]
  outro?: string
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro?: readonly Lacuna[]
  fracoes?: readonly Lacuna[]
  falas?: readonly string[]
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

const AULAS = [31, 32, 33, 34, 35, 36] as const
const MECANICA: Readonly<Record<number, string>> = {
  31: 'aula_inv_urna',
  32: 'aula_inv_invariante',
  33: 'aula_arq_candidatos',
  34: 'aula_con_porcento',
  35: 'aula_arq_regras',
  36: 'aula_arq_semelhanca',
}

const todosCobertos = [true, true, true, true]
const porcento1 = { novas: 2, nova: true, tirado: 2 }
const porcento2 = { novas: 3, nova: true, tirado: 0 }

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da situação).
const VENCE: Readonly<Record<string, Patch>> = {
  // 3 A e 6 B ('BABBBABBA'): a peça 1 é uma A.
  '31-1': {
    tirada: 1,
    fracoes: [
      [3, 9],
      [2, 8],
      [6, 72],
    ],
  },
  // 4 A e 6 B ('ABBABBABBA'), a 1ª pronta: a peça 0 é uma A.
  '31-2': {
    tirada: 0,
    fracoes: [
      [null, null],
      [3, 9],
      [12, 90],
    ],
  },
  // 13 → 15 → 17 → 15 → 17: sobra 1 e 1.
  '32-1': { jogadas: [1, 1, -1, 1], registro: [1, 1] },
  // (5, 14) → (9, 10): somas 19 e 20.
  '32-2': { jogadas: [1, 1, 1, 1], registro: [19, 20] },
  // Soma 8: [4,4] [5,3] [6,2] [7,1] [8,0]; o par 6 e 2 é o 2.
  '33-1': { testados: [0, 2], registro: [8, 4, 12] },
  // Soma 7: [4,3] [5,2] [6,1] [7,0]; o par 4 e 3 é o 0.
  '33-2': { testados: [1, 0], registro: [4] },
  '34-1': { ...porcento1, registro: [60, 360, 90, 270] },
  '34-2': { ...porcento2, registro: [507] },
  '35-1': { x: 6, empate: true, registro: [9, 6] },
  '35-2': { x: 5, empate: true, registro: [5] },
  '36-1': { pares: [0, 1, 2], cobertos: todosCobertos, registro: [4, 240] },
  '36-2': { pares: [0, 1, 2], registro: [192] },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '31-1': {
    previsao: 1,
    festa:
      'Isso! 3/9 × 2/8 = 6/72, ou 1/12. Menos que 1/9: sem devolver, a 2ª A fica mais difícil.',
  },
  '31-2': {
    previsao: 2,
    festa:
      'Isso! 4/10 × 3/9 = 12/90, ou 2/15. A 2ª retirada tem 3 A em 9: menos chance que no começo.',
  },
  '32-1': {
    previsao: 1,
    festa: 'Isso! A sobra fica sempre 1: todo número do jogo é ímpar. 6 é par: não dá para chegar.',
  },
  '32-2': {
    previsao: 1,
    festa: 'Isso! A soma fica sempre 19, e (9, 11) soma 20. Não dá para chegar.',
  },
  '33-1': {
    previsao: 1,
    festa: 'Isso! Maior + maior = 12, então o maior é 6. Só o par 6 e 2 serve.',
  },
  '33-2': { previsao: 0, festa: 'O maior é 4: só 4 e 3 somam 7 com diferença 1.' },
  '34-1': { previsao: 2, festa: 'Isso! 300 virou 360, e 25% de 360 é 90: sobram 270.' },
  '34-2': {
    previsao: 0,
    festa: 'Isso! 520 virou 676, e um quarto de 676 é 169: dá 507, ainda menos que 520.',
  },
  '35-1': { previsao: 0, festa: 'Isso! x = 6: as duas regras dão 15. A resposta é a entrada.' },
  '35-2': {
    previsao: 0,
    festa: 'x = 5: as duas regras dão 11. O 11 é a saída; a resposta é a entrada.',
  },
  '36-1': { previsao: 0, festa: 'Isso! Lado × 2, área × 4: 4 cópias de 60 dão 240.' },
  '36-2': { previsao: 0, festa: 'Área 192: o lado dobrou e cabem 4 cópias de área 48.' },
}

/** O caminho que usa a mesma matemática e a razão certa de cada situação (conferidos à mão). */
const SITUACAO: Readonly<Record<string, Readonly<{ metodo: number; certa: number }>>> = {
  '31-1': { metodo: 0, certa: 1 },
  '31-2': { metodo: 2, certa: 0 },
  '32-1': { metodo: 1, certa: 2 },
  '32-2': { metodo: 1, certa: 1 },
  '33-1': { metodo: 2, certa: 1 },
  '33-2': { metodo: 0, certa: 2 },
  '34-1': { metodo: 1, certa: 2 },
  '34-2': { metodo: 1, certa: 2 },
  '35-1': { metodo: 0, certa: 1 },
  '35-2': { metodo: 2, certa: 0 },
  '36-1': { metodo: 0, certa: 1 },
  '36-2': { metodo: 1, certa: 0 },
}

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '31-1': [
    [
      {
        fracoes: [
          [3, 6],
          [null, null],
          [null, null],
        ],
      },
      'Embaixo vão todas as peças, A e B juntas.',
    ],
    [
      {
        fracoes: [
          [1, 2],
          [null, null],
          [null, null],
        ],
      },
      'A e B não têm a mesma chance: conte quantas são de cada.',
    ],
    [
      {
        tirada: 1,
        fracoes: [
          [3, 9],
          [3, 9],
          [null, null],
        ],
      },
      'A A que saiu não voltou: a urna não é mais a do começo.',
    ],
    [
      {
        tirada: 1,
        fracoes: [
          [3, 9],
          [2, 8],
          [5, 17],
        ],
      },
      'Não se somam frações aqui: multiplique. Em cima 3 × 2, embaixo 9 × 8.',
    ],
    [
      {
        tirada: 1,
        fracoes: [
          [3, 9],
          [2, 8],
          [1, 9],
        ],
      },
      'Isso usa 3/9 nas duas. A 2ª chance é a da urna depois da retirada.',
    ],
  ],
  '31-2': [
    [
      {
        tirada: 0,
        fracoes: [
          [null, null],
          [2, 5],
          [null, null],
        ],
      },
      'A A que saiu não voltou: a urna não é mais a do começo.',
    ],
    [
      {
        tirada: 0,
        fracoes: [
          [null, null],
          [4, 9],
          [null, null],
        ],
      },
      'Uma A saiu: conte as A que sobraram.',
    ],
    [
      {
        tirada: 0,
        fracoes: [
          [null, null],
          [3, 9],
          [4, 25],
        ],
      },
      'Isso usa 4/10 nas duas. A 2ª chance é a da urna depois da retirada.',
    ],
  ],
  '32-1': [
    [
      { jogadas: [1, 1, -1, 1], registro: [6, null] },
      'Esses são os pares. A sobra é o que ficou fora deles.',
    ],
    [
      { jogadas: [1, 1, -1, 1], registro: [1, 0] },
      '+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.',
    ],
  ],
  '32-2': [
    [{ jogadas: [1, 1, 1, 1], registro: [70, null] }, 'Aqui é somar, não multiplicar: 5 mais 14.'],
    [
      { jogadas: [1, 1, 1, 1], registro: [19, 19] },
      'Essa é a soma do começo. Agora some o alvo: 9 mais 11.',
    ],
  ],
  '33-1': [
    [{ testados: [2], registro: [4] }, '4 é a diferença. Aqui é a soma: o maior mais o menor.'],
    [{ testados: [2], registro: [8, 4, 6] }, 'Aqui são dois maiores: maior + maior.'],
    [{ testados: [2], registro: [8, 4, 32] }, 'Junte as condições somando, não multiplicando.'],
  ],
  '33-2': [
    [{ testados: [0], registro: [3] }, 'Confira: a pergunta pede o maior do par.'],
    [{ testados: [0], registro: [7] }, '7 é a soma dos dois. O maior é um número só.'],
  ],
  '34-1': [
    [
      { novas: 2, registro: [30, null, null, null] },
      '30 é 10%, uma coluna só. 20% são duas colunas.',
    ],
    [
      { ...porcento1, registro: [60, 360, 75, null] },
      '75 é 25% de 300. Os 25% são do novo valor, 360.',
    ],
  ],
  '34-2': [
    [{ ...porcento2, registro: [546] }, 'Os 25% são do novo valor, não de 520.'],
    [{ ...porcento2, registro: [520] }, 'Aumentar 30% e tirar 25% não se anulam.'],
    [
      { ...porcento2, registro: [500] },
      'Confira: 30% de 520 a mais, depois tire um quarto do novo valor.',
    ],
  ],
  '35-1': [
    [
      { x: 6, empate: true, registro: [15] },
      'Esse número é a saída. Aqui é o lado direito sem o x: x + 9 menos x.',
    ],
    [{ x: 6, empate: true, registro: [9, 12] }, 'Tire 3 dos dois lados; não some.'],
  ],
  '35-2': [
    [
      { x: 5, empate: true, registro: [11] },
      'Esse número é a saída das duas regras. A pergunta pede a entrada x.',
    ],
    [
      { x: 5, empate: true, registro: [6] },
      '6 é a saída de g em x = 0. Leia o x da coluna do empate.',
    ],
  ],
  '36-1': [
    [
      { pares: [0, 1, 2], cobertos: todosCobertos, registro: [2] },
      '2 é o fator do lado. Conte as cópias que cobrem o maior.',
    ],
    [
      { pares: [0, 1, 2], cobertos: todosCobertos, registro: [4, 120] },
      '120 = 60 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
    ],
  ],
  '36-2': [
    [
      { pares: [0, 1, 2], registro: [96] },
      '96 = 48 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.',
    ],
  ],
}

/**
 * As respostas de cada lacuna, na ordem (sem os dados que a própria tela já mostra, como a soma e a
 * diferença das condições ou o número somado de g): o retorno da lacuna k não diz a resposta dela
 * nem a das seguintes; as dicas e a previsão não dizem nenhuma. O último grupo traz o resultado.
 */
const RESPOSTAS: Readonly<Record<string, readonly (readonly (number | string)[])[]>> = {
  '31-1': [
    ['3/9', '1/3'],
    ['2/8', '1/4'],
    ['6/72', '1/12', 72],
  ],
  '31-2': [[], ['3/9', '1/3'], ['12/90', '2/15', 90]],
  '32-1': [[1, 'ímpar'], [1]],
  '32-2': [[19], [20]],
  '33-1': [[], [], [12, 6]],
  '33-2': [[4]],
  '34-1': [[60], [360], [90], [270]],
  '34-2': [[507]],
  '35-1': [[15], [6, 15]],
  '35-2': [[5, 11]],
  '36-1': [[4], [240]],
  '36-2': [[192]],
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

/** O número (ou o texto) dito por inteiro. */
const diz = (texto: string, resposta: number | string) =>
  typeof resposta === 'number'
    ? new RegExp(`(?<![\\d.,/])${resposta}(?![\\d.,]\\d|\\d|/)`).test(texto)
    : texto.toLowerCase().includes(resposta)

describe('Realizador, módulo 6 (aulas 31 a 36): o caso próprio', () => {
  test('os seis casos estão no catálogo do Realizador, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_RV6).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(12)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      const meu = CASOS_RV6[aula]?.[m - 1]
      if (meu?.prompt) expect(item.prompt).toBe(meu.prompt)
      if (meu?.hints) expect(item.hints).toEqual(meu.hints)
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
      for (const privado of ['explanation', 'falasMetodos', 'certa', 'certo'])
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
      // O caminho certo é o da mesma matemática; os outros dois dizem por que não servem.
      expect(s.situacao.falasMetodos[s.situacao.metodo]).toStartWith('É a mesma matemática da aula')
      for (const [i, fala] of s.situacao.falasMetodos.entries())
        if (i !== s.situacao.metodo) expect(fala).not.toContain('mesma matemática')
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
      expect(check(item, pronto(chave))).toEqual({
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
      const s = sol(item)
      const jogada = pronto(chave)
      for (const [i, fala] of s.situacao.falasMetodos.entries()) {
        if (i === s.situacao.metodo) continue
        const tocou = { ...jogada, situacaoMetodo: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toMatchObject({
          result: 'not_yet',
          feedback: fala,
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, situacaoMetodo: s.situacao.metodo }
      expect(check(item, achou)).toMatchObject({
        result: 'not_yet',
        feedback: s.situacao.falasMetodos[s.situacao.metodo] as string,
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.situacao.certa))
        expect(check(item, { ...achou, situacaoRazao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.situacao.falas[i],
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
      const certa = { ...achou, situacaoRazao: s.situacao.certa }
      expect(decides(item, achou, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: s.explanation })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A razão certa sem o caminho certo não passa.
      expect(check(item, { ...jogada, situacaoRazao: s.situacao.certa }).result).toBe('not_yet')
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

  test('`semAntecipar` nas aulas 32, 33 e 35: sem ele, a fala de antes (as outras faixas não mudam)', () => {
    const momento = (aula: number, m: 1 | 2) => {
      const item = AULAS_REALIZADOR[aula]?.[m - 1]
      if (!item) throw new Error(`Sem ${aula}-${m}`)
      return item
    }
    const semOCampo = (item: AulaFaiscaMomento) => {
      const { semAntecipar: _s, ...antes } = item.config as Patch
      return { ...item, config: antes as never }
    }
    // Aula 32: depois das jogadas, nada de "todos são ímpares".
    const i32 = momento(32, 1)
    expect((i32.config as Patch).semAntecipar).toBe(true)
    const jogou = { jogadas: [1, 1, -1, 1], previsao: 1 }
    expect(check(i32, jogou).feedback).toBe(
      'Olhe o histórico: o que todos os números têm em comum? Registro: 13 em pares, sobra quanto?',
    )
    expect(check(semOCampo(i32), jogou).feedback).toBe(
      'Olhe o histórico: todos são ímpares! E 6 é par. Registro: 13 em pares, sobra quanto?',
    )
    expect(check(i32, { ...jogou, registro: [1, null] }).feedback).toBe(
      'Isso. Agora a jogada: quando põe ou tira 2, que sobra fica?',
    )
    // Aula 33: achar o par não diz a diferença (momento 1) nem o maior (momento 2).
    const i33 = momento(33, 1)
    expect(check(i33, { testados: [2], previsao: 1 }).feedback).toBe(
      'O ponto cai na linha. Volte ao enunciado: 6 + 2 = ?',
    )
    expect(check(semOCampo(i33), { testados: [2], previsao: 1 }).feedback).toBe(
      '6 − 2 = 4: o ponto cai na linha. Volte ao enunciado: 6 + 2 = ?',
    )
    expect(check(momento(33, 2), { testados: [0], previsao: 0 }).feedback).toBe(
      'Achou o par que cumpre as duas condições. Leia o maior dele.',
    )
    // Aula 35: tocar o empate não diz o x nem a saída.
    const i35 = momento(35, 1)
    expect(check(i35, { x: 6, empate: true, previsao: 0 }).feedback).toBe(
      'As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.',
    )
    expect(check(semOCampo(i35), { x: 6, empate: true, previsao: 0 }).feedback).toBe(
      'Empate em x = 6: as duas dão 15. Confira pela regra: tire x dos dois lados.',
    )
    expect(check(momento(35, 2), { x: 5, empate: true, previsao: 0 }).feedback).toBe(
      'As duas regras se encontram nessa coluna. Para qual x? Responda com a entrada.',
    )
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz a resposta ainda não dada', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const grupos = RESPOSTAS[chave] ?? []
      const todasAsRespostas = grupos.flat()
      const gerais = [
        ...item.hints,
        cfg(item).previsao.pergunta,
        ...cfg(item).previsao.opcoes,
        // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o core
        // (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar. O `checar.py` confere a fonte.
        ...(REVER_DO_REALIZADOR[aula] ? [item.rever] : []),
      ]
      for (const resposta of todasAsRespostas)
        for (const texto of gerais)
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
      // O retorno da lacuna k não diz a resposta dela nem a das que vêm depois.
      const lacunas = s.fracoes ?? s.registro ?? []
      for (const [k, lacuna] of lacunas.entries()) {
        const textos = [
          ...(lacuna.erros ?? []).map((e) => e.fala),
          ...(lacuna.outro ? [lacuna.outro] : []),
        ]
        for (const resposta of grupos.slice(k).flat())
          for (const texto of textos)
            expect({ chave, k, texto, diz: diz(texto, resposta) }).toEqual({
              chave,
              k,
              texto,
              diz: false,
            })
      }
    }
    // A barra: a fala do passo p só aparece com os passos de antes feitos; não diz o que ainda falta.
    const passosDasLacunas: Readonly<Record<string, readonly number[]>> = {
      // aumentar, lacuna 0, lacuna 1, nova barra, tirar, lacuna 2, lacuna 3
      '34-1': [1, 2, 5, 6],
      // aumentar, nova barra, tirar, a lacuna
      '34-2': [3],
    }
    for (const [chave, passos] of Object.entries(passosDasLacunas)) {
      const [aula, m] = chave.split('-').map(Number) as [number, number]
      const item = AULAS_REALIZADOR[aula]?.[m - 1]
      if (!item) throw new Error(`Sem ${chave}`)
      const falas = sol(item).falas ?? []
      const grupos = RESPOSTAS[chave] ?? []
      for (const [p, fala] of falas.entries())
        for (const [k, passo] of passos.entries())
          if (passo >= p)
            for (const resposta of grupos.slice(k).flat())
              expect({ chave, fala, diz: diz(fala, resposta) }).toEqual({ chave, fala, diz: false })
    }
  })

  test('o caso de cada momento não repete o de outra faixa, de um protótipo ou de outra aula do Realizador', () => {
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
    for (const { aula, m, chave, item } of todos()) {
      // O protótipo do próprio momento só conta quando outro lugar também tem o caso (a aula 34,
      // momento 1, já era própria no protótipo).
      const iguais = daMecanica(MECANICA[aula] as string, aula).filter(
        (o) => o.caso === caso(item) && o.onde !== `realizador-prototipo/${aula}/${m}`,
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

  test('as figuras novas da semelhança: o retângulo 8-15-17 cobre com cópias, o isósceles 10-10-16 só no momento 2', () => {
    expect(ARQ_SEMELHANCA_FIGURAS['retangulo-8-15-17']).toEqual({
      menor: [8, 15, 17],
      maior: [16, 30, 34],
      area: 60,
    })
    expect(ARQ_SEMELHANCA_FIGURAS['isosceles-10-10-16']).toEqual({
      menor: [16, 10, 10],
      maior: [32, 20, 20],
      area: 48,
    })
    // As medidas fecham: 8² + 15² = 17²; a altura do isósceles de base 16 e lados 10 é 6.
    expect(8 * 8 + 15 * 15).toBe(17 * 17)
    expect(6 * 6 + 8 * 8).toBe(10 * 10)
    expect(ARQ_SEMELHANCA_RETOS).toContain('retangulo-8-15-17')
    expect(ARQ_SEMELHANCA_RETOS).not.toContain('isosceles-10-10-16')
    expect(arqSemelhancaMaximos({ momento: 1, figura: 'retangulo-8-15-17' })).toEqual([1, 3])
    expect(arqSemelhancaMaximos({ momento: 2, figura: 'isosceles-10-10-16' })).toEqual([3])
    const aceita = (momento: 1 | 2, figura: string) =>
      FaiscaGameConfigSchema.safeParse({ ...AULAS_REALIZADOR[36]?.[momento - 1]?.config, figura })
        .success
    expect(aceita(2, 'retangulo-8-15-17')).toBe(true)
    expect(aceita(1, 'isosceles-10-10-16')).toBe(false)
    // As figuras de antes continuam as mesmas.
    expect(ARQ_SEMELHANCA_FIGURAS.retangulo).toEqual({
      menor: [3, 4, 5],
      maior: [6, 8, 10],
      area: 6,
    })
    expect(ARQ_SEMELHANCA_FIGURAS.isosceles).toEqual({
      menor: [6, 5, 5],
      maior: [12, 10, 10],
      area: 12,
    })
    expect(ARQ_SEMELHANCA_RETOS.slice(0, 2)).toEqual(['retangulo', 'retangulo-5-12-13'])
  })

  test('o protótipo (AULAS_REALIZADOR_BASE) continua o mesmo', () => {
    for (const aula of [31, 32, 33, 34, 35]) {
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(RR2_AULAS[aula] as never)
      expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    }
    expect(AULAS_REALIZADOR_BASE[36]).toBe(RR3_AULAS[36] as never)
    const base = (aula: number, m: 1 | 2) =>
      AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(31, 1)).toMatchObject({ urna: 'BABBBAB', primeiraPronta: false })
    expect(base(31, 2)).toMatchObject({ urna: 'ABBABAAB', primeiraPronta: true })
    expect(base(32, 1)).toMatchObject({ montes: [5], alvo: [12], jogadas: 4 })
    expect(base(32, 1)).not.toHaveProperty('semAntecipar')
    expect(base(32, 2)).toMatchObject({ montes: [3, 9], alvo: [5, 8], jogadas: 3 })
    expect(base(33, 1)).toMatchObject({ soma: 7, diferenca: 3 })
    expect(base(33, 1)).not.toHaveProperty('semAntecipar')
    expect(base(33, 2)).toMatchObject({ soma: 8, diferenca: 0 })
    expect(base(34, 1)).toMatchObject({ base: 300, aumento: 20 })
    expect(base(34, 2)).toMatchObject({ base: 400, aumento: 20 })
    expect(base(35, 1)).toMatchObject({ fMais: 2, gMais: 7 })
    expect(base(35, 2)).toMatchObject({ fMais: 4, gMais: 8 })
    expect(base(36, 1)).toMatchObject({ figura: 'retangulo' })
    expect(base(36, 2)).toMatchObject({ figura: 'isosceles' })
    expect((base(34, 1).previsao as { opcoes: readonly string[] }).opcoes).toEqual([
      '90%',
      '95%',
      '100%',
    ])
  })
})
