import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import {
  arqChave,
  arqDistribuicao,
  arqFilas,
  arqRaizLado,
} from '../src/activity-games/explorador/q2'
import { Q2_AULAS } from '../src/activity-games/explorador/q2-aulas'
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
  const item = Q2_AULAS[aula]?.[m - 1]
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
  revisao: Readonly<{ titulo: string; linhas: readonly string[]; pergunta: string }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg

/** A jogada do brinquedo que chega ao fim (já com a previsão: ver `PASSO`). */
const BRINQUEDO: Readonly<Record<string, Record<string, unknown>>> = {
  '19-1': {
    lista: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ],
    registro: [6],
  },
  '19-2': { seps: [0, 2], montou: true, registro: [15] },
  '23-1': { lado: 12, registro: [12], raiz: 'positiva' },
  '23-2': { lado: 14, registro: [14] },
  '28-1': { tirou: true, registro: [11, 6] },
  '28-2': { tirou: true, registro: [13, 8] },
}

/**
 * O passo do Arquiteto de cada momento, como no protótipo (`PREVER` e `REVISAR`): a pergunta da
 * previsão e a opção que acontece; o título da revisão, uma linha certa e a fala dela, a linha
 * errada, a pergunta da correção, uma correção errada e o porquê dela, a certa e a festa.
 */
type Passo = Readonly<{
  prever: string
  previsao: number
  titulo: string
  linhaCerta: number
  falaLinha: string
  errada: number
  pergunta: string
  correcaoErrada: number
  falaCorrecao: string
  certo: number
  festa: string
}>
const PASSO: Readonly<Record<string, Passo>> = {
  '19-1': {
    prever: '2 objetos iguais em 3 caixas. Quantas distribuições?',
    previsao: 0,
    titulo: 'A solução de um colega para 2 objetos e 3 caixas',
    linhaCerta: 0,
    falaLinha: 'Esta está certa: é o que o problema diz.',
    errada: 1,
    pergunta: 'Como fica a linha 2 certa?',
    correcaoErrada: 1,
    falaCorrecao: 'Os objetos são iguais: 1 na caixa 1 e 1 na caixa 2 é uma fila só, não duas.',
    certo: 2,
    festa: 'Isso! 2 separadores em 4 posições: 4 × 3 ÷ 2 = 6 filas.',
  },
  '19-2': {
    prever: 'De 2 para 4 objetos. As distribuições...',
    previsao: 1,
    titulo: 'Outra solução, para 4 objetos e 3 caixas',
    linhaCerta: 1,
    falaLinha: 'Esta está certa: 3 caixas pedem 2 separadores, e 4 + 2 = 6.',
    errada: 2,
    pergunta: 'O que está errado na linha 3?',
    correcaoErrada: 2,
    falaCorrecao: 'Reservar é para quando nenhuma caixa pode ficar vazia. Aqui pode.',
    certo: 0,
    festa: '15 filas: 2 separadores em 6 posições, 6 × 5 ÷ 2 = 15.',
  },
  '23-1': {
    prever: 'Um quadrado com 144 quadradinhos. O lado tem 72?',
    previsao: 1,
    titulo: 'A solução de um colega para √144',
    linhaCerta: 0,
    falaLinha: 'Esta está certa: a raiz de 144 é o lado desse quadrado.',
    errada: 1,
    pergunta: 'Como fica a linha 2 certa?',
    correcaoErrada: 0,
    falaCorrecao: '36 × 36 = 1.296, bem mais que 144. Confira: lado vezes lado.',
    certo: 1,
    festa: 'Isso! 12 × 12 = 144, e 12 não é negativo: √144 = 12.',
  },
  '23-2': {
    prever: 'De 144 para 196 quadradinhos. O lado cresce 52?',
    previsao: 1,
    titulo: 'Outra solução, para √196',
    linhaCerta: 1,
    falaLinha: 'Esta está certa: 100 < 196 < 400, então o lado fica entre 10 e 20.',
    errada: 2,
    pergunta: 'O que está errado na linha 3?',
    correcaoErrada: 1,
    falaCorrecao: 'A pergunta pede o valor exato. 13 × 13 = 169: faltam 27 quadradinhos.',
    certo: 2,
    festa: '√196 = 14: 14 × 14 = 196, exato.',
  },
  '28-1': {
    prever: 'Tirando a 2ª barra da 1ª, o que sobra?',
    previsao: 0,
    titulo: 'A solução de um colega para 28 e 17',
    linhaCerta: 0,
    falaLinha: 'Esta está certa: são as duas relações do problema.',
    errada: 1,
    pergunta: 'Como fica a linha 2 certa?',
    correcaoErrada: 0,
    falaCorrecao: 'Ainda supõe 3 preços quase iguais. O reduzido custa menos que o inteiro.',
    certo: 2,
    festa: 'Isso! Inteiro 11, reduzido 6: 22 + 6 = 28 e 11 + 6 = 17.',
  },
  '28-2': {
    prever: 'Agora 34 e 21. A conta 34 − 21 ainda dá o inteiro?',
    previsao: 0,
    titulo: 'Outra solução, para 34 e 21',
    linhaCerta: 1,
    falaLinha: 'Esta conta está certa: 15 + 15 + 4 = 34.',
    errada: 2,
    pergunta: 'O que está errado na linha 3?',
    correcaoErrada: 2,
    falaCorrecao: 'Muitos pares dão 34 na 1ª. Só a 2ª separa o par certo.',
    certo: 0,
    festa: 'Inteiro 13, reduzido 8: 26 + 8 = 34 e 13 + 8 = 21.',
  },
}

const AULAS: Readonly<Record<number, Readonly<{ mechanic: string; tema: string }>>> = {
  19: { mechanic: 'aula_arq_separadores', tema: '#a51957' },
  23: { mechanic: 'aula_arq_raiz', tema: '#0b6e8a' },
  28: { mechanic: 'aula_arq_sistema', tema: '#8a5a00' },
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

describe('aulas do Arquiteto, grupo q2 (A19, A23, A28)', () => {
  test('as três aulas têm os dois momentos, com o plano, o tema e o passo do Arquiteto', () => {
    expect(
      Object.keys(Q2_AULAS)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([19, 23, 28])
    for (const [aula, { mechanic, tema }] of Object.entries(AULAS)) {
      const pair = Q2_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_ARQUITETO_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = cfg(item)
        const passo = PASSO[`${aula}-${index + 1}`]
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(tema)
        expect(config.plano).toHaveLength(index === 0 ? 3 : 2)
        expect(config.previsao.pergunta).toBe(passo?.prever ?? '')
        expect(config.revisao.titulo).toBe(passo?.titulo ?? '')
        expect(config.revisao.linhas).toHaveLength(4)
        expect(config.revisao.pergunta).toBe(passo?.pergunta ?? '')
        // Nenhum momento tem o “Por quê?”: o Arquiteto revisa.
        expect('porque' in item.config).toBe(false)
        expect('porque' in item.solution).toBe(false)
      }
    }
  })

  test('cada momento: válido, pede a previsão, depois a revisão; a linha, a correção; a certa passa', () => {
    for (const [aula, pair] of Object.entries(Q2_AULAS))
      for (const [index, item] of pair.entries()) {
        const chave = `${aula}-${index + 1}`
        const passo = PASSO[chave]
        if (!passo) throw new Error(chave)
        const config = FaiscaGameConfigSchema.parse(item.config)
        const solution = FaiscaGameSolutionSchema.parse(item.solution)
        expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
        const start = createFaiscaGameState(config)
        expect(parseFaiscaGameState(config, start)).toEqual(start)
        expect(start.play).toMatchObject({
          previsao: null,
          revisaoLinha: null,
          revisaoCorrecao: null,
        })
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
        // A jogada inicial não passa: pede a previsão.
        const inicio = evaluateFaiscaGame(config, solution, start)
        expect(inicio).toMatchObject({ result: 'not_yet', feedback: passo.prever })
        expect(inicio.marks).toEqual(['previsao'])
        // Com a previsão, a jogada inicial pede a primeira fala do momento (o `prompt`).
        expect(check(item, { previsao: passo.previsao }).feedback).toBe(item.prompt)
        const brinquedo = BRINQUEDO[chave] ?? {}
        // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
        expect(check(item, brinquedo).marks).toEqual(['previsao'])
        // Com a previsão e o brinquedo certo: pede a revisão e compara com a previsão.
        const certa = check(item, { ...brinquedo, previsao: passo.previsao })
        expect(certa).toMatchObject({
          result: 'not_yet',
          feedback: 'Agora revise a solução de um colega: toque na linha com o erro.',
        })
        expect(certa.marks).toEqual(['revisao', 'previsao-certa'])
        const outra = check(item, { ...brinquedo, previsao: passo.previsao === 0 ? 1 : 0 })
        expect(outra.marks).toEqual(['revisao', 'previsao-diferente'])
        const prev = { ...brinquedo, previsao: passo.previsao }
        // A linha decide na hora; uma linha certa devolve a sua fala exata.
        expect(decides(item, prev, { ...prev, revisaoLinha: passo.linhaCerta })).toBe(true)
        const linha = check(item, { ...prev, revisaoLinha: passo.linhaCerta })
        expect(linha).toMatchObject({ result: 'not_yet', feedback: passo.falaLinha })
        expect(linha.marks).toEqual([
          'revisao',
          `revisao-linha-${passo.linhaCerta}`,
          'previsao-certa',
        ])
        // A linha errada pede a correção.
        const achou = { ...prev, revisaoLinha: passo.errada }
        const corrigir = check(item, achou)
        expect(corrigir).toMatchObject({ result: 'not_yet', feedback: passo.pergunta })
        expect(corrigir.marks).toEqual(['revisao', 'revisao-corrigir', 'previsao-certa'])
        // A correção errada devolve o seu porquê exato.
        expect(decides(item, achou, { ...achou, revisaoCorrecao: passo.correcaoErrada })).toBe(true)
        const errada = check(item, { ...achou, revisaoCorrecao: passo.correcaoErrada })
        expect(errada).toMatchObject({ result: 'not_yet', feedback: passo.falaCorrecao })
        expect(errada.marks).toContain(`revisao-correcao-${passo.correcaoErrada}`)
        // A certa passa, com a fala da festa.
        const vence = check(item, { ...achou, revisaoCorrecao: passo.certo })
        expect(vence).toMatchObject({ result: 'passed', feedback: passo.festa })
        expect((item.solution as unknown as { explanation: string }).explanation).toBe(passo.festa)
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
        for (const privado of [
          'explanation',
          'falas',
          'falasLinhas',
          'errada',
          'realce',
          'erros',
          'certo',
          'outro',
          'ladoErrado',
          'negativa',
          'filas',
        ])
          expect(learner).not.toContain(`"${privado}"`)
      }
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (aula: number, m: 1 | 2): Record<string, unknown> => ({ ...momento(aula, m).config })
    const bad: unknown[] = [
      { ...c(19, 1), objetos: 3 },
      { ...c(19, 2), objetos: 5 },
      { ...c(23, 1), area: 150 },
      { ...c(23, 2), area: 256 },
      { ...c(28, 1), reduzido: 11 },
      { ...c(28, 2), inteiro: 40, reduzido: 30 },
      { ...c(28, 2), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(19, 1), { filas: 9 }],
      [momento(19, 2), { registro: [{ certo: 30 }] }],
      [momento(19, 2), { realce: [{ lacuna: 0, marca: 'fila' }] }],
      [momento(23, 1), { lado: 11 }],
      [momento(23, 1), { negativa: undefined }],
      [momento(23, 2), { negativa: 'A raiz principal não é negativa.' }],
      [momento(28, 1), { registro: [{ certo: 11 }, { certo: 7 }] }],
      [momento(28, 2), { previsao: undefined }],
      [momento(28, 2), { revisao: undefined }],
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

describe('A19 · Caixas e separadores', () => {
  const m1 = momento(19, 1)
  const m2 = momento(19, 2)
  const lista6 = BRINQUEDO['19-1']?.lista as readonly (readonly [number, number])[]

  test('a fila: as caixas, a chave dos separadores iguais e o total', () => {
    expect(arqDistribuicao(4, [0, 1])).toEqual([0, 0, 2])
    expect(arqDistribuicao(4, [1, 0])).toEqual([0, 0, 2])
    expect(arqDistribuicao(6, [0, 2])).toEqual([0, 1, 3])
    expect(arqDistribuicao(4, [0, null])).toBeNull()
    expect(arqChave([1, 0])).toBe(arqChave([0, 1]))
    expect(arqFilas({ objetos: 2 })).toBe(6)
    expect(arqFilas({ objetos: 4 })).toBe(15)
  })

  test('M1: as filas do meio a tela guia; a lista completa decide e abre o registro', () => {
    erro(19, 1, {}, 'Ponha os 2 separadores na fila: toque num separador e depois numa posição.', [
      'etapa-1',
    ])
    erro(19, 1, { lista: [[0, 1]] }, 'Nova: 0, 0, 2. Monte outra fila.', ['etapa-2'])
    expect(
      decides(
        m1,
        { lista: [[0, 1]] },
        {
          lista: [
            [0, 1],
            [0, 2],
          ],
        },
      ),
    ).toBe(false)
    expect(decides(m1, { lista: lista6.slice(0, 5) }, { lista: lista6 })).toBe(true)
    erro(
      19,
      1,
      { lista: lista6 },
      'Todas na lista! Agora conte sem listar: 4 posições, escolha 2. 4 × 3 ÷ 2 = ?',
      ['etapa-3'],
    )
  })

  test('M1: “4 × 3 ÷ 2 = ☐”: 12 e 9 têm o seu porquê; outro número aponta a conta', () => {
    erro(
      19,
      1,
      { lista: lista6, registro: [12] },
      '4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
      ['lacuna-0', 'etapa-3'],
    )
    erro(
      19,
      1,
      { lista: lista6, registro: [9] },
      '3 × 3 = 9 trata os 2 objetos como diferentes. Confira na lista.',
    )
    erro(19, 1, { lista: lista6, registro: [8] }, 'Faça 4 × 3 e divida por 2. Confira com a lista.')
    invalida(m1, { lista: lista6.slice(0, 5), registro: [6] })
    invalida(m1, {
      lista: [
        [0, 1],
        [1, 0],
      ],
    })
    invalida(m1, { seps: [2, 2] })
    invalida(m1, { seps: [4, null] })
    invalida(m1, { montou: true })
  })

  test('M2: a 1ª fila decide e abre o teclado; 30, 81, 3, 6, 10 e 36 têm o seu porquê', () => {
    erro(
      19,
      2,
      { seps: [0, null] },
      'Agora 4 objetos e 6 posições. Monte uma fila com os 2 separadores.',
      ['etapa-1'],
    )
    expect(decides(m2, { seps: [0, null] }, { seps: [0, 4], montou: true })).toBe(true)
    expect(decides(m2, { seps: [0, 4], montou: true }, { seps: [1, 4], montou: true })).toBe(false)
    const fila = { seps: [1, 4], montou: true }
    erro(19, 2, fila, 'Esta fila é a distribuição 1, 2, 1. Quantas filas diferentes existem?', [
      'etapa-2',
    ])
    erro(
      19,
      2,
      { ...fila, registro: [30] },
      '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
      ['lacuna-0'],
    )
    erro(
      19,
      2,
      { ...fila, registro: [81] },
      '3 × 3 × 3 × 3 trata os objetos como diferentes. Aqui eles são iguais.',
    )
    erro(
      19,
      2,
      { ...fila, registro: [3] },
      'Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.',
      ['vazia'],
    )
    erro(
      19,
      2,
      { ...fila, registro: [6] },
      '6 era com 2 objetos, em 4 posições. Agora são 6 posições.',
    )
    erro(
      19,
      2,
      { ...fila, registro: [10] },
      '10 seria com 3 objetos, em 5 posições. Agora são 6 posições.',
    )
    erro(
      19,
      2,
      { ...fila, registro: [36] },
      '6 × 6 deixa os 2 separadores na mesma posição. Não pode.',
    )
    erro(
      19,
      2,
      { ...fila, registro: [12] },
      'São 6 posições. Escolha 2 para os separadores: 6 × 5, e divida por 2.',
    )
    invalida(m2, { registro: [15] })
    invalida(m2, { lista: [[0, 1]] })
  })
})

describe('A23 · O lado do quadrado', () => {
  const m1 = momento(23, 1)
  const m2 = momento(23, 2)

  test('o lado é a raiz exata da área', () => {
    expect(arqRaizLado(144)).toBe(12)
    expect(arqRaizLado(196)).toBe(14)
    expect(arqRaizLado(150)).toBeNull()
  })

  test('M1: crescer a tela guia; 144 exato decide; passar de 144 é avisado', () => {
    expect(decides(m1, { lado: 3 }, { lado: 4 })).toBe(false)
    expect(decides(m1, { lado: 13 }, { lado: 12 })).toBe(true)
    erro(23, 1, { lado: 3 }, 'São 9; faltam 135.', ['etapa-1'])
    erro(23, 1, { lado: 13 }, 'Passou: 169 é mais que 144. Tire uma borda.', ['etapa-1'])
    erro(
      23,
      1,
      { lado: 12 },
      'Pronto: 144 num quadrado. Quantos quadradinhos tem o lado? Conte e digite.',
      ['etapa-2'],
    )
  })

  test('M1: “lado = ☐☐”: 72 é a metade; 11 mostra 121; outro aponta a fila; 12 pede a raiz principal', () => {
    const lado = { lado: 12 }
    erro(
      23,
      1,
      { ...lado, registro: [72] },
      '144 ÷ 2 = 72 é a metade, não o lado. 72 × 72 = 5.184.',
      ['lacuna-0', 'etapa-2'],
    )
    const area = check(m1, comPrevisao(23, 1, { ...lado, registro: [72] }))
    expect(area.marks).not.toContain('fila')
    // O teclado do lado aceita só 2 algarismos (como no protótipo): a área não cabe.
    invalida(m1, { ...lado, registro: [144] })
    erro(
      23,
      1,
      { ...lado, registro: [11] },
      'Com lado 11 seriam 11 × 11 = 121, não 144. Conte a fila de cima.',
      ['fila'],
    )
    erro(
      23,
      1,
      { ...lado, registro: [40] },
      'O lado é quantos quadradinhos tem uma fila. Conte a de cima.',
      ['fila'],
    )
    erro(
      23,
      1,
      { ...lado, registro: [12] },
      'Isso: 12 × 12 = 144. E −12 × −12 também dá 144. Qual é a raiz principal?',
      ['etapa-3'],
    )
    expect(
      decides(m1, { ...lado, registro: [12] }, { ...lado, registro: [12], raiz: 'negativa' }),
    ).toBe(true)
    erro(
      23,
      1,
      { ...lado, registro: [12], raiz: 'negativa' },
      '−12 × −12 também dá 144, mas a raiz principal não é negativa. E um lado não mede −12.',
      ['raiz-negativa'],
    )
    invalida(m1, { lado: 11, registro: [11] })
    invalida(m1, { lado: 12, raiz: 'positiva' })
  })

  test('M2: sem o “faltam” e sem a raiz principal; 98, 13 e 15 têm o seu porquê', () => {
    erro(23, 2, { lado: 5 }, '25 quadradinhos. Ainda não é 196.', ['etapa-1'])
    erro(23, 2, { lado: 15 }, 'Passou: 225 é mais que 196. Tire uma borda.')
    erro(23, 2, { lado: 14 }, '196 num quadrado. Quanto mede o lado?', ['etapa-2'])
    const lado = { lado: 14 }
    erro(
      23,
      2,
      { ...lado, registro: [98] },
      '196 ÷ 2 = 98 é a metade, não o lado. 98 × 98 = 9.604.',
    )
    erro(
      23,
      2,
      { ...lado, registro: [13] },
      'Com lado 13 seriam 13 × 13 = 169, não 196. Conte a fila de cima.',
    )
    erro(
      23,
      2,
      { ...lado, registro: [15] },
      'Com lado 15 seriam 15 × 15 = 225, não 196. Conte a fila de cima.',
    )
    invalida(m2, { lado: 14, registro: [14], raiz: 'positiva' })
  })
})

describe('A28 · Duas relações em barras', () => {
  const m1 = momento(28, 1)

  test('M1: tirar decide; “28 − 17 = ☐☐”: 9, 45, 14 e 17 têm o seu porquê', () => {
    expect(decides(m1, {}, { tirou: true })).toBe(true)
    erro(
      28,
      1,
      {},
      '2 inteiros e 1 reduzido custam 28; 1 inteiro e 1 reduzido, 17. Leve a 2ª barra até a 1ª.',
      ['etapa-1'],
    )
    const tirou = { tirou: true }
    erro(28, 1, tirou, 'A parte igual saiu: sobrou 1 inteiro. Complete: 28 − 17 = ?', ['etapa-2'])
    erro(
      28,
      1,
      { ...tirou, registro: [9] },
      'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
      ['lacuna-0', 'b1'],
    )
    erro(28, 1, { ...tirou, registro: [45] }, 'Tire, não some: sobra 28 − 17.', ['sobra'])
    erro(
      28,
      1,
      { ...tirou, registro: [14] },
      '28 ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.',
      ['b1'],
    )
    erro(28, 1, { ...tirou, registro: [17] }, '17 é a 2ª barra toda: inteiro mais reduzido.', [
      'b2',
    ])
    erro(28, 1, { ...tirou, registro: [12] }, 'Olhe o que sobrou na 1ª barra: 28 menos 17.', [
      'sobra',
    ])
  })

  test('M1: “reduzido = 17 − 11 = ☐”: 17, 11 e 28 têm o seu porquê; 6 passa', () => {
    const inteiro = { tirou: true, registro: [11] }
    erro(
      28,
      1,
      inteiro,
      'Isso: o inteiro custa 11. Na 2ª: 11 + reduzido = 17. Reduzido = 17 − 11 = ?',
      ['etapa-3'],
    )
    erro(
      28,
      1,
      { ...inteiro, registro: [11, 17] },
      '17 é o inteiro mais o reduzido juntos. Tire o inteiro.',
      ['lacuna-1', 'b2'],
    )
    erro(
      28,
      1,
      { ...inteiro, registro: [11, 11] },
      '11 é o inteiro. O reduzido é o resto da 2ª barra.',
    )
    erro(28, 1, { ...inteiro, registro: [11, 28] }, 'Tire, não some: 17 − 11.')
    erro(
      28,
      1,
      { ...inteiro, registro: [11, 5] },
      'Na 2ª barra: inteiro + reduzido = 17. Tire o 11.',
      ['b2'],
    )
    invalida(m1, { registro: [11] })
    invalida(m1, { tirou: true, registro: [null, 6] })
  })

  test('M2: sem a conta do meio; 11, 17, 55 e 21 no inteiro; 21, 13 e 34 no reduzido', () => {
    erro(28, 2, {}, 'Agora 34 e 21. Tire a 2ª da 1ª e ache os dois preços.', ['etapa-1'])
    const tirou = { tirou: true }
    erro(28, 2, tirou, 'Sobrou 1 inteiro. Quanto custa o inteiro?', ['etapa-2'])
    erro(
      28,
      2,
      { ...tirou, registro: [11] },
      'Dividir 34 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    )
    erro(
      28,
      2,
      { ...tirou, registro: [17] },
      '34 ÷ 2 trata o reduzido como um inteiro. Olhe o que sobrou.',
    )
    erro(28, 2, { ...tirou, registro: [55] }, 'Tire, não some: sobra 34 − 21.')
    erro(28, 2, { ...tirou, registro: [21] }, '21 é a 2ª barra toda: inteiro mais reduzido.')
    erro(28, 2, { ...tirou, registro: [13] }, 'Isso: 13. E o reduzido? Olhe a 2ª barra.', [
      'etapa-2',
    ])
    erro(
      28,
      2,
      { ...tirou, registro: [13, 21] },
      '21 é o inteiro mais o reduzido juntos. Tire o inteiro.',
    )
    erro(
      28,
      2,
      { ...tirou, registro: [13, 13] },
      '13 é o inteiro. O reduzido é o resto da 2ª barra.',
    )
    erro(28, 2, { ...tirou, registro: [13, 34] }, 'Tire, não some: 21 − 13.')
  })
})
