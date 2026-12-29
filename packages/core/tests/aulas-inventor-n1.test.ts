import { describe, expect, test } from 'bun:test'
import { AULAS_INVENTOR_BASE } from '../src/activity-games/aulas-inventor'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import {
  invParidadeCabe,
  invParidadeRecusa,
  invSinaisFase,
  invSinaisMmc,
} from '../src/activity-games/explorador/n1'
import { N1_AULAS } from '../src/activity-games/explorador/n1-aulas'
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

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = N1_AULAS[aula]?.[m - 1]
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
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) => {
  const state = stateOf(item, patch)
  // Toda jogada conferida é uma jogada possível.
  expect(() => parseFaiscaGameState(item.config, state)).not.toThrow()
  return evaluateFaiscaGame(item.config, item.solution, state)
}
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))
const invalida = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  expect(() => parseFaiscaGameState(item.config, stateOf(item, patch))).toThrow()

type Cfg = Readonly<{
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

/** A jogada do brinquedo que chega ao fim (já com a previsão: ver `passo`). */
const BRINQUEDO: Readonly<Record<string, Record<string, unknown>>> = {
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
  '21-1': { pedaco: 'volta', registro: [10, 5, 6] },
  '21-2': { pedaco: 'fora', registro: [9] },
}

/**
 * O passo do Inventor de cada momento, como no protótipo (`PREVER` e `RAZOES`): a pergunta da
 * previsão, qual opção acontece, a pergunta do porquê, o cartão certo e a fala exata dos errados.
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
      festa: string
    }>
  >
> = {
  '5-1': {
    prever: '16 em grupos de 3: vai sobrar alguma peça?',
    previsao: 0,
    porque: 'Por que o resto é 1, e não 4?',
    certo: 0,
    errados: {
      1: 'Par fala de grupos de 2. Aqui os grupos são de 3.',
      2: 'O resto muda: 17 em grupos de 3 sobra 2.',
    },
    festa: 'Isso! 16 = 3 × 5 + 1. O resto, 1, é menor que 3.',
  },
  '5-2': {
    prever: 'Um número deixa resto 2 por 5. O triplo mais 1 deixa que resto?',
    previsao: 0,
    porque: 'Por que dá sempre 2?',
    certo: 1,
    errados: {
      0: 'Dois testes não provam para todos. A conta com o resto prova.',
      2: '37 termina em 7 e também deixa resto 2.',
    },
    festa: 'O resto é sempre 2: só o resto do número importa.',
  },
  '6-1': {
    prever: 'Três ímpares podem somar um número par?',
    previsao: 1,
    porque: 'Por que nunca dá par?',
    certo: 2,
    errados: {
      0: 'Testes ajudam, mas não provam. A bolinha que sobra explica.',
      1: '15 é um caso. Precisa valer para quaisquer três ímpares.',
    },
    festa: 'Isso! 3 + 5 + 7 = 15, ímpar. E 1 + 9 + 11 = 21, ímpar também.',
  },
  '6-2': {
    prever: 'Dá para cobrir o tabuleiro 5×5 com dominós?',
    previsao: 1,
    porque: 'Por que não dá?',
    certo: 0,
    errados: {
      1: 'Não conseguir não prova. A conta das casas prova.',
      2: 'Um 4×4 também é quadrado e dá para cobrir.',
    },
    festa: 'Não dá: 25 casas, de 2 em 2, sempre sobra 1.',
  },
  '7-1': {
    prever: 'Um sinal toca a cada 12 s e o outro a cada 18 s. Coincidem de novo antes de 1 minuto?',
    previsao: 0,
    porque: 'Por que 36?',
    certo: 1,
    errados: {
      0: 'Somar não dá o encontro: 30 não é múltiplo de 12.',
      2: '12 × 18 = 216. 36 é o primeiro múltiplo comum.',
    },
    festa: 'Isso! 36 está nas duas listas: o primeiro encontro é aos 36 s.',
  },
  '7-2': {
    prever: '16 e 24. Vão coincidir antes de 16 × 24 segundos?',
    previsao: 0,
    porque: 'Por que 48, e não 384?',
    certo: 2,
    errados: {
      0: 'Tamanho não decide: aos 384 também coincidem, mas antes já coincidiram.',
      1: 'Somar não explica. Olhe as duas listas.',
    },
    festa: '48 s! É o primeiro número que está nas duas listas.',
  },
  '8-1': {
    prever: 'Soma 7, diferença 3. O maior passa da metade de 7?',
    previsao: 0,
    porque: 'Por que tirar o 3 primeiro?',
    certo: 0,
    errados: {
      1: '7 − 3 = 4 são as duas barras iguais juntas.',
      2: '3 é a diferença. O menor é a barra repartida: 2.',
    },
    festa: 'Isso! O maior é 5: 5 + 2 = 7 e 5 − 2 = 3.',
  },
  '8-2': {
    prever: 'Diferença 0: os dois números são iguais?',
    previsao: 0,
    porque: 'Por que cada barra vale 4?',
    certo: 1,
    errados: {
      0: 'Só com diferença 0. Com soma 7 e diferença 3, deu 5.',
      2: '8 é a soma dos dois juntos.',
    },
    festa: 'Cada barra vale 4. Juntas somam 8 e a diferença é 0.',
  },
  '21-1': {
    prever: 'Soma 11, diferença 1: os dois números são quase iguais?',
    previsao: 0,
    porque: 'Por que o maior é 6?',
    certo: 0,
    errados: {
      1: 'Não se arredonda: o maior é 5 + 1, exato.',
      2: 'Os dois não são iguais: 6 + 5 = 11 e 6 − 5 = 1.',
    },
    festa: 'Isso! O maior é 6: 6 + 5 = 11 e 6 − 5 = 1.',
  },
  '21-2': {
    prever: 'Soma 14, diferença 4. O maior passa de 7?',
    previsao: 0,
    porque: 'Por que 9?',
    certo: 1,
    errados: {
      0: '10 são as duas barras iguais; cada uma tem 5.',
      2: 'A metade é 7. Se um ganha 2 e o outro perde 2, a diferença já é 4.',
    },
    festa: 'O maior é 9: 9 + 5 = 14 e 9 − 5 = 4.',
  },
}

const AULAS: Readonly<Record<number, Readonly<{ mechanic: string; tema: string }>>> = {
  5: { mechanic: 'aula_inv_restos', tema: '#1b5cf3' },
  6: { mechanic: 'aula_inv_paridade', tema: '#1b5cf3' },
  7: { mechanic: 'aula_inv_sinais', tema: '#1b5cf3' },
  8: { mechanic: 'aula_inv_barras', tema: '#1b5cf3' },
  21: { mechanic: 'aula_inv_barras', tema: '#0b6e8a' },
}

/** Com a previsão feita (a que acontece): o brinquedo do momento. */
const comPrevisao = (aula: number, m: 1 | 2, patch: Record<string, unknown>) => ({
  previsao: PASSO[`${aula}-${m}`]?.previsao ?? 0,
  ...patch,
})
/** O erro do brinquedo devolve o seu porquê, exato, e as marcas pedidas (entre outras). */
const erro = (
  aula: number,
  m: 1 | 2,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[] = [],
) => {
  const result = check(momento(aula, m), comPrevisao(aula, m, patch))
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  for (const mark of marks) expect(result.marks ?? []).toContain(mark)
}

describe('aulas do Inventor, grupo n1 (I05, I06, I07, I08, I21)', () => {
  test('as cinco aulas têm os dois momentos, com o plano, o tema e o passo do Inventor', () => {
    expect(
      Object.keys(N1_AULAS)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([5, 6, 7, 8, 21])
    for (const [aula, { mechanic, tema }] of Object.entries(AULAS)) {
      const pair = N1_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_INVENTOR_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = cfg(item)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(tema)
        expect(config.plano.length).toBeGreaterThanOrEqual(2)
        const passo = PASSO[`${aula}-${index + 1}`]
        expect(config.previsao.pergunta).toBe(passo?.prever ?? '')
        expect(config.porque.pergunta).toBe(passo?.porque ?? '')
        expect(sol(item).previsao).toBe(passo?.previsao ?? -1)
        expect(sol(item).porque.certo).toBe(passo?.certo ?? -1)
        expect(sol(item).explanation).toBe(passo?.festa ?? '')
        expect(sol(item).porque.falas[sol(item).porque.certo]).toBe(passo?.festa ?? '')
      }
    }
  })

  test('cada momento: válido, sem erro editorial, pede a previsão, depois o porquê; o certo passa', () => {
    for (const [aula, pair] of Object.entries(N1_AULAS))
      for (const [index, item] of pair.entries()) {
        const chave = `${aula}-${index + 1}`
        const passo = PASSO[chave]
        if (!passo) throw new Error(chave)
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(start.play).toMatchObject({ previsao: null, porque: null })
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        // A jogada inicial não passa: pede a previsão.
        const inicio = evaluateFaiscaGame(config, solution, start)
        expect(inicio).toMatchObject({ result: 'not_yet', feedback: passo.prever })
        expect(inicio.marks).toEqual(['previsao'])
        const brinquedo = BRINQUEDO[chave] ?? {}
        // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
        expect(check(item, brinquedo).marks).toEqual(['previsao'])
        // Com a previsão e o brinquedo certo: pede o porquê e compara com a previsão.
        const certa = check(item, { ...brinquedo, previsao: passo.previsao })
        expect(certa).toMatchObject({ result: 'not_yet', feedback: passo.porque })
        expect(certa.marks).toEqual(['porque', 'previsao-certa'])
        const outra = check(item, { ...brinquedo, previsao: 1 - passo.previsao })
        expect(outra.marks).toEqual(['porque', 'previsao-diferente'])
        // O porquê decide na hora; o errado devolve o seu porquê exato.
        expect(
          decides(
            item,
            { ...brinquedo, previsao: 0 },
            { ...brinquedo, previsao: 0, porque: passo.certo },
          ),
        ).toBe(true)
        for (const [i, fala] of Object.entries(passo.errados)) {
          const errado = check(item, { ...brinquedo, previsao: 1, porque: Number(i) })
          expect(errado.result).toBe('not_yet')
          expect(errado.feedback).toBe(fala)
          expect(errado.marks).toContain('porque')
          expect(errado.marks).toContain(`porque-${i}`)
        }
        // O certo passa, com a fala da festa.
        const vence = check(item, { ...brinquedo, previsao: 0, porque: passo.certo })
        expect(vence).toMatchObject({ result: 'passed', feedback: passo.festa })
        // A solução fica no servidor.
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
        for (const privado of ['explanation', 'falas', 'realce', 'erros', 'certo', 'outro'])
          expect(learner).not.toContain(`"${privado}"`)
      }
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (aula: number, m: 1 | 2): Record<string, unknown> => ({ ...momento(aula, m).config })
    const bad: unknown[] = [
      { ...c(5, 1), pecas: 18 },
      { ...c(5, 1), cartoes: [7, 12] },
      { ...c(5, 2), cartoes: [7, 13] },
      {
        ...c(6, 1),
        trios: [
          [3, 5, 8],
          [1, 9, 11],
        ],
      },
      { ...c(6, 2), lado: 4 },
      { ...c(7, 1), ate: 30 },
      { ...c(7, 1), a: 18, b: 12 },
      { ...c(8, 1), diferenca: 2 },
      { ...c(8, 1), diferenca: 0, soma: 8 },
      { ...c(21, 2), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(5, 1), { quociente: 4 }],
      [momento(5, 1), { registro: [{ certo: 5 }, { certo: 2 }] }],
      [momento(5, 2), { voltas: undefined }],
      [momento(5, 2), { realce: [{ lacuna: 0, marca: 'chave' }] }],
      [momento(6, 1), { resposta: 14, registro: [{ certo: 14 }] }],
      [momento(6, 2), { resposta: 0, registro: [{ certo: 0 }] }],
      [momento(7, 1), { encontro: 72 }],
      [momento(7, 2), { registro: [{ certo: 96 }] }],
      [momento(8, 1), { registro: [{ certo: 4 }, { certo: 2 }] }],
      [momento(21, 2), { maior: 10, registro: [{ certo: 10 }] }],
      [momento(21, 2), { previsao: undefined }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
  })
})

describe('I05 · O que sobra', () => {
  const m1 = momento(5, 1)
  const m2 = momento(5, 2)

  test('M1: os grupos a tela guia; ver a sobra decide e abre o registro', () => {
    expect(decides(m1, { grupos: 3 }, { grupos: 4 })).toBe(false)
    expect(decides(m1, { grupos: 5 }, { grupos: 5, viuSobra: true })).toBe(true)
    erro(5, 1, { grupos: 2 }, '2 grupos. Continue.', ['etapa-1'])
    erro(5, 1, { grupos: 5 }, '5 grupos. Ainda cabe outro? Tente mais um grupo de 3.', ['etapa-2'])
    erro(
      5,
      1,
      { grupos: 5, viuSobra: true },
      'Só sobra 1: não cabe outro grupo de 3. Complete o registro: quantos grupos?',
      ['etapa-3'],
    )
    invalida(m1, { grupos: 6 })
    invalida(m1, { grupos: 4, viuSobra: true })
    invalida(m1, { grupos: 5, registro: [5] })
  })

  test('M1: “16 = 3 × ☐ + ☐”: 4 grupos, resto 4, 3 e 0 têm o seu porquê; 5 e 1 passam', () => {
    const sobra = { grupos: 5, viuSobra: true }
    expect(decides(m1, sobra, { ...sobra, registro: [4] })).toBe(true)
    erro(5, 1, { ...sobra, registro: [4] }, 'Com 4 sobrando, ainda cabe um grupo de 3.', [
      'lacuna-0',
      'sobra',
    ])
    erro(5, 1, { ...sobra, registro: [6] }, 'Conte as bandejas cheias.', ['lacuna-0'])
    erro(5, 1, { ...sobra, registro: [5] }, 'Isso: 5 grupos. E quantas peças sobram?', ['etapa-3'])
    erro(
      5,
      1,
      { ...sobra, registro: [5, 4] },
      'O resto é sempre menor que 3. Com 4 soltas, ainda cabe um grupo.',
      ['lacuna-1', 'sobra'],
    )
    erro(
      5,
      1,
      { ...sobra, registro: [5, 3] },
      'O resto é sempre menor que 3. Com 3 soltas, ainda cabe um grupo.',
    )
    erro(5, 1, { ...sobra, registro: [5, 0] }, 'Ainda tem peça fora das bandejas. Olhe a sobra.', [
      'sobra',
    ])
    erro(5, 1, { ...sobra, registro: [5, 2] }, 'Conte as peças que ficaram fora das bandejas.')
  })

  test('M2: dois testes na máquina (7 → 22, 12 → 37) e a conclusão; os erros do resto', () => {
    expect(decides(m2, { testes: [] }, { testes: [0] })).toBe(true)
    erro(
      5,
      2,
      { testes: [] },
      'Os cartões deixam resto 2 por 5. Toque num deles e veja a máquina.',
      ['etapa-1'],
    )
    erro(5, 2, { testes: [0] }, '7 × 3 + 1 = 22. Veja as 22 peças dando voltas no relógio de 5.', [
      'etapa-1',
    ])
    erro(5, 2, { testes: [0], registro: [7] }, 'O resto por 5 vai de 0 a 4.', [
      'lacuna-0',
      'ponteiro',
    ])
    erro(
      5,
      2,
      { testes: [0], registro: [4] },
      '4 são as voltas completas. O resto é onde o ponteiro parou.',
      ['ponteiro'],
    )
    erro(5, 2, { testes: [0], registro: [3] }, 'Olhe a casa onde o ponteiro parou.')
    erro(5, 2, { testes: [0], registro: [2] }, 'Isso: resto 2. Será sorte? Teste outro cartão.', [
      'etapa-2',
    ])
    erro(
      5,
      2,
      { testes: [0, 1], registro: [2] },
      '12 × 3 + 1 = 37. Veja as 37 peças dando voltas no relógio de 5.',
      ['etapa-2'],
    )
    erro(5, 2, { testes: [0, 1], registro: [2, 3] }, 'Olhe a casa onde o ponteiro parou.', [
      'lacuna-1',
      'ponteiro',
    ])
    erro(
      5,
      2,
      { testes: [0, 1], registro: [2, 2] },
      'De novo resto 2! Conclua: o resto é sempre quanto?',
      ['etapa-3'],
    )
    erro(5, 2, { testes: [0, 1], registro: [2, 2, 5] }, 'O resto por 5 vai de 0 a 4.', ['lacuna-2'])
    erro(
      5,
      2,
      { testes: [0, 1], registro: [2, 2, 1] },
      'Nos dois testes o ponteiro parou na mesma casa. Qual?',
    )
    invalida(m2, { testes: [0, 0] })
    invalida(m2, { testes: [0, 1] })
    invalida(m2, { registro: [2] })
    invalida(m2, { testes: [0], registro: [2, null, 2] })
  })
})

describe('I06 · Pares e o que sobra', () => {
  const m1 = momento(6, 1)
  const m2 = momento(6, 2)

  test('M1: juntar dois faz par; juntar o terceiro abre o registro; 8 e 14 têm o seu porquê', () => {
    expect(decides(m1, {}, { grupos: [[0, 1], [2]] })).toBe(true)
    erro(
      6,
      1,
      { grupos: [[0, 1], [2]] },
      '3 + 5 = 8: as duas sozinhas formaram um par. 8 é par! Agora junte o terceiro.',
      ['etapa-2'],
    )
    erro(
      6,
      1,
      { grupos: [[0], [1, 2]] },
      '5 + 7 = 12: as duas sozinhas formaram um par. 12 é par! Agora junte o terceiro.',
    )
    const juntos = { grupos: [[0, 1, 2]] }
    erro(6, 1, juntos, '15: ímpar. Uma bolinha ficou sem par. Complete: 3 + 5 + 7 = ?', ['etapa-3'])
    erro(6, 1, { ...juntos, registro: [8] }, '8 é a soma de só dois cartões. Falta o terceiro.', [
      'lacuna-0',
    ])
    erro(6, 1, { ...juntos, registro: [14] }, 'Conte de novo: 3 + 5 dá 8, mais 7.')
    erro(6, 1, { ...juntos, registro: [15] }, '15. E 15 é par ou ímpar? Toque num botão.')
    invalida(m1, {
      grupos: [
        [0, 1],
        [1, 2],
      ],
    })
    invalida(m1, { grupos: [[0, 1], [2]], registro: [8] })
  })

  test('M1: par explica a bolinha sozinha; ímpar pede outro trio; no 2º trio, ímpar passa', () => {
    const feito = { grupos: [[0, 1, 2]], registro: [15] }
    expect(decides(m1, feito, { ...feito, paridade: ['par'] })).toBe(true)
    erro(
      6,
      1,
      { ...feito, paridade: ['par'] },
      'Olhe a bolinha sozinha: em 15, uma fica sem par.',
      ['sozinha', 'paridade-par'],
    )
    erro(6, 1, { ...feito, paridade: ['impar'] }, '15 é ímpar. Será sorte? Teste outro trio.', [
      'outro',
    ])
    const outro = { trio: 1, grupos: [[0], [1], [2]], registro: [15], paridade: ['impar'] }
    // Abrir o 2º trio e juntar nele a tela guia; escolher decide.
    expect(decides(m1, { ...feito, paridade: ['impar'] }, outro)).toBe(false)
    expect(decides(m1, outro, { ...outro, grupos: [[0], [1, 2]] })).toBe(false)
    expect(decides(m1, outro, { ...outro, paridade: ['impar', 'par'] })).toBe(true)
    erro(
      6,
      1,
      outro,
      'Outro trio: 1, 9 e 11. A soma é par ou ímpar? Escolha. Pode juntar para ver.',
    )
    erro(
      6,
      1,
      { ...outro, grupos: [[0], [1, 2]], paridade: ['impar', 'par'] },
      'Junte as sozinhas: duas fazem par, e a terceira fica sem par.',
      ['sozinha'],
    )
    invalida(m1, { trio: 1, registro: [15], paridade: ['par'] })
  })

  test('M2: os dominós a tela guia; contar decide; sobra 0, 2 e 12 têm o seu porquê', () => {
    expect(invParidadeRecusa(5, [], { r: 0, c: 4, d: 'h' })).toBe('fora')
    expect(invParidadeRecusa(5, [{ r: 0, c: 0, d: 'h' }], { r: 0, c: 1, d: 'v' })).toBe('ocupada')
    expect(invParidadeRecusa(5, [{ r: 0, c: 0, d: 'h' }], { r: 1, c: 1, d: 'v' })).toBeNull()
    expect(invParidadeRecusa(5, [{ r: 0, c: 2, d: 'v' }], { r: 1, c: 1, d: 'h' })).toBe('metade')
    expect(invParidadeCabe(5, [])).toBe(true)
    const tres = (BRINQUEDO['6-2']?.dominos ?? []) as unknown[]
    expect(decides(m2, { dominos: tres.slice(0, 2) }, { dominos: tres })).toBe(false)
    expect(decides(m2, { dominos: tres }, { dominos: tres, contou: true })).toBe(true)
    erro(
      6,
      2,
      { dominos: tres },
      'Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé.',
      ['etapa-1'],
    )
    const contou = { dominos: tres, contou: true }
    erro(6, 2, contou, 'São 5 × 5 = 25 casas. Cada dominó cobre 2. De 2 em 2, sobra quanto?', [
      'etapa-2',
    ])
    erro(6, 2, { ...contou, registro: [0] }, '25 é ímpar: de 2 em 2, não fecha. Olhe a casa 25.', [
      'lacuna-0',
      'sobra',
    ])
    erro(6, 2, { ...contou, registro: [2] }, 'Se sobram 2, ainda cabe mais um dominó.', ['sobra'])
    erro(
      6,
      2,
      { ...contou, registro: [12] },
      '12 são os dominós que cabem. A pergunta é quantas casas sobram.',
    )
    invalida(m2, { dominos: tres.slice(0, 2), contou: true })
    invalida(m2, { dominos: [{ r: 0, c: 4, d: 'h' }] })
    invalida(m2, { dominos: tres, registro: [1] })
  })
})

describe('I07 · Os sinais que coincidem', () => {
  const m1 = momento(7, 1)
  const m2 = momento(7, 2)

  test('o encontro é o MMC; as fases da jogada', () => {
    expect(invSinaisMmc({ a: 12, b: 18 })).toBe(36)
    expect(invSinaisMmc({ a: 16, b: 24 })).toBe(48)
    const c1 = FaiscaGameConfigSchema.parse(m1.config) as never
    expect(invSinaisFase(c1, { A: 1, B: 0, registro: [] })).toBe('A')
    expect(invSinaisFase(c1, { A: 2, B: 0, registro: [] })).toBe('a3')
    expect(invSinaisFase(c1, { A: 2, B: 1, registro: [36] })).toBe('B')
    expect(invSinaisFase(c1, { A: 2, B: 2, registro: [36] })).toBe('enc')
  })

  test('M1: 12, 24, ☐☐ → 36 (48 e 30 têm o seu porquê); B; o primeiro encontro 36', () => {
    expect(decides(m1, { A: 1 }, { A: 2 })).toBe(true)
    expect(decides(m1, { A: 0 }, { A: 1 })).toBe(false)
    erro(
      7,
      1,
      { A: 1 },
      'O sino A toca a cada 12 s e o apito B a cada 18 s. Toque em +12 s para marcar A.',
      ['etapa-1'],
    )
    erro(7, 1, { A: 2 }, 'A toca aos 12 e aos 24. Qual é o próximo toque? Complete o registro.', [
      'etapa-1',
    ])
    erro(7, 1, { A: 2, registro: [48] }, '48 vem depois. Qual vem logo depois de 24?', [
      'lacuna-0',
      'trilha-a',
    ])
    erro(7, 1, { A: 2, registro: [30] }, 'A toca a cada 12 s: some 12 ao 24.', ['trilha-a'])
    erro(
      7,
      1,
      { A: 2, registro: [36] },
      'Isso: 12, 24, 36. Agora os toques de B: toque em +18 s.',
      ['etapa-2'],
    )
    expect(decides(m1, { A: 2, B: 1, registro: [36] }, { A: 2, B: 2, registro: [36] })).toBe(true)
    const marcado = { A: 2, B: 2 }
    erro(
      7,
      1,
      { ...marcado, registro: [36] },
      'Os dois tocam juntos! Complete: o primeiro encontro é aos quantos segundos?',
      ['etapa-3'],
    )
    erro(
      7,
      1,
      { ...marcado, registro: [36, 216] },
      '12 × 18 também é um encontro, mas não o primeiro.',
      ['lacuna-1'],
    )
    erro(
      7,
      1,
      { ...marcado, registro: [36, 6] },
      '6 divide os dois. A pergunta é quando tocam juntos.',
    )
    erro(
      7,
      1,
      { ...marcado, registro: [36, 30] },
      'Somar não dá o encontro: 30 não é múltiplo de 12.',
    )
    erro(
      7,
      1,
      { ...marcado, registro: [36, 72] },
      '72 também é encontro, mas antes já tocaram juntos.',
    )
    erro(7, 1, { ...marcado, registro: [36, 24] }, 'Aos 24 s só um sinal toca.')
    erro(
      7,
      1,
      { ...marcado, registro: [36, 20] },
      'Procure a primeira marca que brilha nas duas trilhas.',
    )
    invalida(m1, { A: 7 })
    invalida(m1, { A: 1, B: 1 })
    invalida(m1, { A: 2, B: 1 })
  })

  test('M2: sem o registro do meio; 384, 8, 24, 40 e 32 têm o seu porquê; 48 passa', () => {
    expect(decides(m2, { A: 1 }, { A: 2 })).toBe(true)
    expect(decides(m2, { A: 2, B: 1 }, { A: 2, B: 2 })).toBe(true)
    erro(7, 2, { A: 2 }, 'A: 16 e 32. Agora marque os toques de B: toque em +24 s.', ['etapa-2'])
    const marcado = { A: 2, B: 2 }
    erro(
      7,
      2,
      marcado,
      'Quando tocam juntos pela primeira vez? Marque mais, se precisar, e digite.',
      ['etapa-3'],
    )
    erro(7, 2, { ...marcado, registro: [384] }, 'Também é encontro, mas antes já tocaram juntos.')
    erro(7, 2, { ...marcado, registro: [8] }, 'Aos 8 s nenhum sinal toca.')
    erro(7, 2, { ...marcado, registro: [24] }, 'A toca aos 16, 32, 48: não toca aos 24.')
    erro(7, 2, { ...marcado, registro: [40] }, 'Somar não dá o encontro: A não toca aos 40.')
    erro(7, 2, { ...marcado, registro: [32] }, 'A toca aos 32, mas B não: B toca aos 24, 48, 72.')
    erro(7, 2, { ...marcado, registro: [72] }, 'B toca aos 72, mas A não: A toca aos 16, 32, 48.')
    erro(7, 2, { ...marcado, registro: [96] }, 'Também é encontro, mas antes já tocaram juntos.')
    erro(7, 2, { ...marcado, registro: [50] }, 'Compare as marcas: quando as duas trilhas tocam?')
    invalida(m2, { A: 2, registro: [48] })
  })
})

describe('I08 e I21 · Duas barras', () => {
  test('I08 M1: tirar, 7 − 3, 4 ÷ 2, devolver e o maior; os erros do vídeo', () => {
    const m1 = momento(8, 1)
    expect(decides(m1, {}, { pedaco: 'fora' })).toBe(true)
    erro(
      8,
      1,
      { pedaco: 'barra' },
      'Juntos são 7; o maior tem o pedaço 3 a mais. Tire o pedaço: arraste, toque nele ou no botão.',
      ['etapa-1'],
    )
    erro(
      8,
      1,
      { pedaco: 'fora' },
      'Sem o pedaço, as duas barras ficaram iguais. Complete: 7 − 3 = ?',
      ['etapa-1'],
    )
    erro(8, 1, { pedaco: 'fora', registro: [10] }, 'Tire o pedaço: 7 menos 3, não mais.', [
      'lacuna-0',
      'pedaco',
    ])
    erro(8, 1, { pedaco: 'fora', registro: [5] }, 'Tire a diferença da soma: 7 menos o pedaço.', [
      'chave',
    ])
    erro(
      8,
      1,
      { pedaco: 'fora', registro: [4] },
      'Isso: 4 nas duas barras iguais juntas. Reparta: 4 ÷ 2 = ?',
      ['etapa-2'],
    )
    erro(8, 1, { pedaco: 'fora', registro: [4, 4] }, '4 são as duas barras iguais juntas.', [
      'lacuna-1',
      'iguais',
    ])
    erro(8, 1, { pedaco: 'fora', registro: [4, 3] }, 'Reparta em 2 barras iguais.', ['iguais'])
    erro(
      8,
      1,
      { pedaco: 'fora', registro: [4, 2] },
      'Cada barra igual vale 2: esse é o menor. Agora devolva o pedaço 3 ao maior.',
      ['etapa-3'],
    )
    expect(
      decides(m1, { pedaco: 'fora', registro: [4, 2] }, { pedaco: 'volta', registro: [4, 2] }),
    ).toBe(true)
    const volta = { pedaco: 'volta', registro: [4, 2] }
    erro(8, 1, volta, 'O pedaço voltou ao maior. Complete: maior = 2 + 3 = ?', ['etapa-3'])
    erro(8, 1, { ...volta, registro: [4, 2, 2] }, '2 é o menor. O maior tem o pedaço 3 a mais.', [
      'lacuna-2',
      'pedaco',
    ])
    erro(8, 1, { ...volta, registro: [4, 2, 3] }, '3 é só o pedaço. Some o menor e o pedaço.', [
      'iguais',
    ])
    erro(8, 1, { ...volta, registro: [4, 2, 7] }, '7 é a soma dos dois.')
    erro(8, 1, { ...volta, registro: [4, 2, 9] }, 'Some o menor e o pedaço.')
    invalida(m1, { pedaco: 'barra', registro: [4] })
    invalida(m1, { pedaco: 'volta', registro: [4] })
    invalida(m1, { pedaco: 'fora', registro: [4, 2, 5] })
    invalida(m1, { pedaco: 'fora', registro: [4, 10] })
  })

  test('I08 M2: diferença 0, as barras já são iguais; 8 e 0 têm o seu porquê', () => {
    erro(
      8,
      2,
      {},
      'Agora somam 8 e a diferença é 0. Toque em “Comparar barras” e descubra quanto vale cada uma.',
      ['etapa-1'],
    )
    erro(8, 2, { pedaco: 'fora' }, 'A diferença é 0. As barras são iguais. Quanto vale cada uma?', [
      'etapa-2',
    ])
    erro(8, 2, { pedaco: 'fora', registro: [8] }, '8 é a soma dos dois.', ['lacuna-0'])
    erro(8, 2, { pedaco: 'fora', registro: [0] }, '0 é a diferença.')
    erro(8, 2, { pedaco: 'fora', registro: [2] }, 'Reparta a soma entre as duas barras iguais.', [
      'iguais',
    ])
    invalida(momento(8, 2), { pedaco: 'volta' })
  })

  test('I21 M1: 11 − 1 = 10, 10 ÷ 2 = 5, maior = 5 + 1 = 6', () => {
    erro(21, 1, { pedaco: 'fora', registro: [12] }, 'Tire o pedaço: 11 menos 1, não mais.')
    erro(21, 1, { pedaco: 'fora', registro: [11] }, 'Tire a diferença da soma: 11 menos o pedaço.')
    erro(21, 1, { pedaco: 'fora', registro: [10, 6] }, 'Reparta em 2 barras iguais.')
    const volta = { pedaco: 'volta', registro: [10, 5] }
    erro(21, 1, volta, 'O pedaço voltou ao maior. Complete: maior = 5 + 1 = ?')
    erro(21, 1, { ...volta, registro: [10, 5, 5] }, '5 é o menor. O maior tem o pedaço 1 a mais.')
    erro(21, 1, { ...volta, registro: [10, 5, 11] }, '11 é a soma dos dois.')
  })

  test('I21 M2: soma 14, diferença 4; 7, 10, 5, 14 e 4 têm o seu porquê; 9 passa', () => {
    erro(21, 2, {}, 'Agora somam 14 e a diferença é 4. Tire o pedaço e descubra o maior.', [
      'etapa-1',
    ])
    const fora = { pedaco: 'fora' }
    erro(21, 2, fora, 'Sem o pedaço, as duas barras são iguais. Quanto é o maior?', ['etapa-2'])
    erro(
      21,
      2,
      { ...fora, registro: [7] },
      '7 é a metade da soma; o maior tem 4 a mais que o menor.',
      ['pedaco'],
    )
    erro(21, 2, { ...fora, registro: [10] }, '10 são as duas barras iguais juntas.', ['iguais'])
    erro(21, 2, { ...fora, registro: [5] }, '5 é o menor.', ['pedaco'])
    erro(21, 2, { ...fora, registro: [14] }, '14 é a soma dos dois.')
    erro(21, 2, { ...fora, registro: [4] }, '4 é a diferença, o pedaço.', ['pedaco'])
    erro(21, 2, { ...fora, registro: [8] }, 'Reparta as barras iguais e junte o pedaço ao maior.', [
      'iguais',
    ])
  })
})
