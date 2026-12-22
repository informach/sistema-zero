import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import {
  ARQ_SEMELHANCA_FIGURAS,
  arqCandidatosCerto,
  arqCandidatosFala,
  arqCandidatosPares,
  arqPitagoras,
  arqPitagorasFala,
  arqRegras,
  arqRegrasFala,
  arqSemelhancaCorresponde,
  arqSemelhancaFala,
} from '../src/activity-games/explorador/q1'
import { Q1_AULAS } from '../src/activity-games/explorador/q1-aulas'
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
  const item = Q1_AULAS[aula]?.[m - 1]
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
  porque?: unknown
  revisao: Readonly<{ titulo: string; linhas: readonly string[]; pergunta: string }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  porque?: unknown
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

/** A jogada do brinquedo que chega ao fim (sem a previsão e a revisão). */
const BRINQUEDO: Readonly<Record<string, Record<string, unknown>>> = {
  '10-1': { testados: [0, 2, 1], registro: [7, 3, 10] },
  '10-2': { testados: [1, 4, 0], registro: [4] },
  '13-1': { x: 6, empate: true, registro: [7, 5] },
  '13-2': { x: 4, empate: true, registro: [4] },
  '15-1': { pares: [0, 1, 2], cobertos: [true, true, true, true], registro: [4, 24] },
  '15-2': { pares: [0, 2, 1], registro: [48] },
  '16-1': { hipotenusa: true, registro: [576, 24] },
  '16-2': { hipotenusa: true, registro: [48] },
}

/**
 * O passo do Arquiteto de cada momento, como no protótipo (`PREVER` e `REVISAR`): a pergunta da
 * previsão e a opção que acontece; uma linha certa e a fala dela; a linha errada e a pergunta da
 * correção; as correções erradas com o porquê exato; a certa e a fala da festa.
 */
const PASSO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      previsao: number
      titulo: string
      linhasCertas: Readonly<Record<number, string>>
      errada: number
      pergunta: string
      errados: Readonly<Record<number, string>>
      certo: number
      festa: string
    }>
  >
> = {
  '10-1': {
    prever: 'Quantos pares somam 7 e têm diferença 3?',
    previsao: 1,
    titulo: 'A solução de um colega para soma 7 e diferença 3',
    linhasCertas: {
      0: 'Esta está certa: são os dados do enunciado.',
      1: 'Esta está certa: sem a diferença, sobram dois números iguais.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    errada: 2,
    pergunta: 'Como fica a linha 3 certa?',
    errados: {
      0: 'Com maior 7, o menor é 0: a diferença daria 7, não 3.',
      2: '2 é o menor: cada parte igual. O maior tem 3 a mais.',
    },
    certo: 1,
    festa: 'Isso! Maior + maior = 10, então o maior é 5. Só o par 5 e 2 serve.',
  },
  '10-2': {
    prever: 'Agora a diferença é 0. Os dois números vão ser…',
    previsao: 0,
    titulo: 'Outra solução, para soma 8 e diferença 0',
    linhasCertas: {
      0: 'Esta está certa: são os dados do enunciado.',
      2: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    errada: 1,
    pergunta: 'O que está errado na linha 2?',
    errados: {
      0: '5 + 3 = 8 está certo. O problema é outro.',
      1: '6 − 2 = 4, não 0. Somar 8 não basta: falta a diferença.',
    },
    certo: 2,
    festa: 'O maior é 4: só 4 e 4 somam 8 com diferença 0.',
  },
  '13-1': {
    prever: 'f começa em 2 e g em 7. A saída de f vai alcançar a de g?',
    previsao: 0,
    titulo: 'A solução de um colega para 2x + 2 e x + 7',
    linhasCertas: {
      0: 'Esta está certa: são as duas regras do enunciado.',
      1: 'Esta está certa: um x por vez mostra as saídas.',
      2: 'Esta está certa: 2 × 5 + 2 = 12 e 5 + 7 = 12.',
    },
    errada: 3,
    pergunta: 'Como fica a linha 4 certa?',
    errados: {
      0: 'Em x = 6, f dá 14 e g dá 13: saídas diferentes.',
      1: 'Somar as saídas não responde. A pergunta pede a entrada x.',
    },
    certo: 2,
    festa: 'Isso! x = 5: as duas regras dão 12. A resposta é a entrada.',
  },
  '13-2': {
    prever: 'Agora 2x + 4 e x + 8. O empate vem antes de x = 5?',
    previsao: 0,
    titulo: 'Outra solução, para 2x + 4 e x + 8',
    linhasCertas: {
      1: 'Esta está certa: 2 × 0 + 4 = 4 e 0 + 8 = 8.',
      3: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    errada: 2,
    pergunta: 'O que está errado na linha 3?',
    errados: {
      1: 'Em x = 1, f dá 6 e g dá 9: g é maior mesmo. O erro é outro.',
      2: 'Em x = 2, f dá 8 e g dá 10: ainda diferentes.',
    },
    certo: 0,
    festa: 'x = 4: as duas regras dão 12. O 12 é a saída; a resposta é a entrada.',
  },
  '15-1': {
    prever: 'O lado dobra. Quantas cópias do menor cobrem o maior?',
    previsao: 1,
    titulo: 'A solução de um colega para razão 2 e área 6',
    linhasCertas: {
      0: 'Esta está certa: 3 × 2 = 6, 4 × 2 = 8 e 5 × 2 = 10.',
      2: 'A resposta vem do erro de antes. Procure onde ele começou.',
    },
    errada: 1,
    pergunta: 'Como fica a linha 2 certa?',
    errados: {
      1: 'Somar não segue a ampliação: cabem 4 cópias de área 6 no maior.',
      2: 'Os 3 lados não multiplicam a área. Conte as cópias no maior: são 4.',
    },
    certo: 0,
    festa: 'Isso! Área 24: o lado dobrou e a área ficou 4 vezes maior.',
  },
  '15-2': {
    prever: 'Agora o menor tem área 12. O número de cópias muda?',
    previsao: 0,
    titulo: 'Outra solução, para razão 2 e área 12',
    linhasCertas: {
      1: 'Esta está certa: cada lado dobra, então a soma dos lados dobra.',
    },
    errada: 2,
    pergunta: 'O que está errado na linha 3?',
    errados: {
      0: 'Não crescem igual: no maior cabem 4 cópias do menor, não 2.',
      2: 'O perímetro dobra mesmo: 10 + 10 + 12 = 2 × (5 + 5 + 6).',
    },
    certo: 1,
    festa: 'Área 48: o lado dobrou e cabem 4 cópias de área 12.',
  },
  '16-1': {
    prever: 'O outro lado vai dar mais ou menos que 26 − 10 = 16?',
    previsao: 0,
    titulo: 'A solução de um colega para lado 10 e diagonal 26',
    linhasCertas: {
      0: 'Esta está certa: a diagonal fica de frente para o ângulo reto.',
      2: 'Essa conferência vem do erro de antes. Procure onde ele começou.',
    },
    errada: 1,
    pergunta: 'Como fica a linha 2 certa?',
    errados: {
      0: 'O outro lado é cateto: é menor que a hipotenusa 26.',
      1: '32 passa da hipotenusa 26. Um cateto é sempre menor.',
    },
    certo: 2,
    festa: 'Isso! O outro lado é 24: 24 × 24 = 576 = 676 − 100.',
  },
  '16-2': {
    prever: 'Agora lado 20 e diagonal 52: o dobro de 10 e 26. O outro lado também dobra?',
    previsao: 0,
    titulo: 'Outra solução, para lado 20 e diagonal 52',
    linhasCertas: {
      1: 'Esta está certa: são os quadrados dos dois lados dados.',
    },
    errada: 2,
    pergunta: 'O que está errado na linha 3?',
    errados: {
      0: '400 + 2704 = 3104 está certo. O erro é usar a soma aqui.',
      2: 'Pitágoras usa os quadrados. E 72 passa da diagonal 52.',
    },
    certo: 1,
    festa: 'O outro lado é 48: 2704 − 400 = 2304 = 48 × 48.',
  },
}

const AULAS: Readonly<Record<number, Readonly<{ mechanic: string; tema: string }>>> = {
  10: { mechanic: 'aula_arq_candidatos', tema: '#7036a7' },
  13: { mechanic: 'aula_arq_regras', tema: '#b5470a' },
  15: { mechanic: 'aula_arq_semelhanca', tema: '#b5470a' },
  16: { mechanic: 'aula_arq_pitagoras', tema: '#b5470a' },
}

/** Com a previsão feita: o brinquedo do momento. */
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

describe('aulas do Arquiteto, grupo q1 (A10, A13, A15, A16)', () => {
  test('as quatro aulas têm os dois momentos, com o plano, o tema e o passo do Arquiteto', () => {
    expect(
      Object.keys(Q1_AULAS)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([10, 13, 15, 16])
    for (const [aula, { mechanic, tema }] of Object.entries(AULAS)) {
      const pair = Q1_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_ARQUITETO_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = cfg(item)
        const passo = PASSO[`${aula}-${index + 1}`]
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(tema)
        expect(config.plano.length).toBeGreaterThanOrEqual(2)
        // Nenhum momento tem o “Por quê?” do Inventor: o Arquiteto revisa.
        expect(config.porque).toBeUndefined()
        expect(sol(item).porque).toBeUndefined()
        expect(config.previsao.pergunta).toBe(passo?.prever ?? '')
        expect(config.revisao.titulo).toBe(passo?.titulo ?? '')
        expect(config.revisao.pergunta).toBe(passo?.pergunta ?? '')
        expect(sol(item).previsao).toBe(passo?.previsao ?? -1)
        expect(sol(item).revisao.errada).toBe(passo?.errada ?? -1)
        expect(sol(item).revisao.certo).toBe(passo?.certo ?? -1)
        expect(sol(item).explanation).toBe(passo?.festa ?? '')
        expect(sol(item).revisao.falas[sol(item).revisao.certo]).toBe(passo?.festa ?? '')
        expect(item.hints.length).toBeGreaterThanOrEqual(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
      }
    }
  })

  test('cada momento: válido, pede a previsão, depois a revisão; linhas, correções e a festa', () => {
    for (const [aula, pair] of Object.entries(Q1_AULAS))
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
        expect(start.play).not.toHaveProperty('porque')
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        // A jogada inicial não passa: pede a previsão.
        const inicio = evaluateFaiscaGame(config, solution, start)
        expect(inicio).toMatchObject({ result: 'not_yet', feedback: passo.prever })
        expect(inicio.marks).toEqual(['previsao'])
        const brinquedo = BRINQUEDO[chave] ?? {}
        // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
        expect(check(item, brinquedo).marks).toEqual(['previsao'])
        // Com a previsão e o brinquedo certo: pede a revisão e compara com a previsão.
        const pronto = { ...brinquedo, previsao: passo.previsao }
        const certa = check(item, pronto)
        expect(certa).toMatchObject({ result: 'not_yet', feedback: K_REVISAO_PEDIDO })
        expect(certa.marks).toEqual(['revisao', 'previsao-certa'])
        const outra = check(item, { ...brinquedo, previsao: passo.previsao === 0 ? 1 : 0 })
        expect(outra.marks).toEqual(['revisao', 'previsao-diferente'])
        // Uma linha certa devolve a sua fala exata; a linha decide na hora.
        expect(decides(item, pronto, { ...pronto, revisaoLinha: 0 })).toBe(true)
        for (const [i, fala] of Object.entries(passo.linhasCertas)) {
          const linha = check(item, { ...pronto, revisaoLinha: Number(i) })
          expect(linha.result).toBe('not_yet')
          expect(linha.feedback).toBe(fala)
          expect(linha.marks).toEqual(['revisao', `revisao-linha-${i}`, 'previsao-certa'])
        }
        // A linha errada pede a correção.
        const achou = { ...pronto, revisaoLinha: passo.errada }
        const corrigir = check(item, achou)
        expect(corrigir).toMatchObject({ result: 'not_yet', feedback: passo.pergunta })
        expect(corrigir.marks).toEqual(['revisao', 'revisao-corrigir', 'previsao-certa'])
        // Cada correção errada devolve o seu porquê exato.
        expect(Object.keys(passo.errados)).toHaveLength(2)
        for (const [i, fala] of Object.entries(passo.errados)) {
          expect(decides(item, achou, { ...achou, revisaoCorrecao: Number(i) })).toBe(true)
          const errado = check(item, { ...achou, revisaoCorrecao: Number(i) })
          expect(errado.result).toBe('not_yet')
          expect(errado.feedback).toBe(fala)
          expect(errado.marks).toContain('revisao-corrigir')
          expect(errado.marks).toContain(`revisao-correcao-${i}`)
        }
        // A certa passa, com a fala da festa.
        const vence = check(item, { ...achou, revisaoCorrecao: passo.certo })
        expect(vence).toMatchObject({ result: 'passed', feedback: passo.festa })
        // Antes do brinquedo certo, tocar na revisão não adianta.
        expect(check(item, { previsao: 0, revisaoLinha: passo.errada }).result).toBe('not_yet')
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
          'erros',
          'certo',
          'outro',
        ])
          expect(learner).not.toContain(`"${privado}"`)
        // O prompt é a primeira fala do brinquedo, depois da previsão.
        const comeco = check(item, { previsao: passo.previsao })
        expect(comeco.feedback).toBe(item.prompt)
        expect(comeco.marks).toContain('etapa-1')
      }
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (aula: number, m: 1 | 2): Record<string, unknown> => ({ ...momento(aula, m).config })
    const bad: unknown[] = [
      { ...c(10, 1), diferenca: 2 },
      { ...c(10, 1), diferenca: 7 },
      { ...c(10, 1), soma: 9 },
      { ...c(13, 1), gMais: 2 },
      { ...c(13, 1), gMais: 9 },
      { ...c(13, 1), fMais: 5, gMais: 8 },
      { ...c(15, 1), figura: 'isosceles' },
      { ...c(15, 2), figura: 'quadrado' },
      { ...c(16, 1), diagonal: 25 },
      { ...c(16, 1), lado: 30 },
      { ...c(16, 2), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(10, 1), { maior: 4 }],
      [momento(10, 1), { registro: [{ certo: 7 }, { certo: 3 }] }],
      [momento(10, 2), { previsao: undefined }],
      [momento(13, 1), { entrada: 4 }],
      [momento(13, 1), { registro: [{ certo: 12 }, { certo: 5 }] }],
      [momento(13, 2), { saida: 13 }],
      [momento(15, 1), { areaMaior: 12 }],
      [momento(15, 2), { registro: [{ certo: 24 }] }],
      [momento(16, 1), { outroLado: 16 }],
      [momento(16, 2), { registro: [{ certo: 2304 }] }],
      [momento(16, 2), { revisao: undefined }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
    // Uma aula tem a revisão, nunca o porquê junto.
    const comPorque = {
      ...momento(10, 1).config,
      porque: { pergunta: 'Por quê?', itens: ['a', 'b', 'c'] },
    }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(comPorque),
        FaiscaGameSolutionSchema.parse({
          ...momento(10, 1).solution,
          porque: { certo: 0, falas: ['a', 'b', 'c'] },
        }),
      ),
    ).not.toBeNull()
  })
})

describe('A10 · Os candidatos', () => {
  const m1 = momento(10, 1)
  const m2 = momento(10, 2)
  const c1 = m1.config as Parameters<typeof arqCandidatosFala.par>[0]
  const c2 = m2.config as Parameters<typeof arqCandidatosFala.par>[0]

  test('os pares da tabela e o que cai na linha', () => {
    expect(arqCandidatosPares(c1)).toEqual([
      [4, 3],
      [5, 2],
      [6, 1],
      [7, 0],
    ])
    expect(arqCandidatosCerto(c1)).toBe(1)
    expect(arqCandidatosPares(c2)).toHaveLength(5)
    expect(arqCandidatosCerto(c2)).toBe(0)
  })

  test('M1: os pares fora da linha a tela recusa; o 5 e 2 decide e abre as condições', () => {
    expect(arqCandidatosFala.par(c1, 2)).toBe('6 + 1 = 7, mas 6 − 1 = 5: diferença 5, não 3.')
    expect(arqCandidatosFala.par(c1, 0)).toBe('4 + 3 = 7, mas 4 − 3 = 1: diferença 1, não 3.')
    expect(decides(m1, {}, { testados: [0] })).toBe(false)
    expect(decides(m1, { testados: [0] }, { testados: [0, 1] })).toBe(true)
    erro(10, 1, {}, 'Estes pares somam 7. Toque num par para testar a diferença.', ['etapa-1'])
    erro(10, 1, { testados: [2] }, '6 + 1 = 7, mas 6 − 1 = 5: diferença 5, não 3.', [
      'etapa-1',
      'par-2',
    ])
    erro(
      10,
      1,
      { testados: [0, 1] },
      '5 − 2 = 3: o ponto cai na linha. Volte ao enunciado: 5 + 2 = ?',
      ['etapa-2'],
    )
    invalida(m1, { testados: [4] })
    invalida(m1, { testados: [0], registro: [7] })
  })

  test('M1: “5 + 2 = ☐”, “5 − 2 = ☐” e maior + maior: os erros têm o seu porquê', () => {
    const par = { testados: [1] }
    erro(
      10,
      1,
      { ...par, registro: [3] },
      '3 é a diferença. Aqui é a soma: o maior mais o menor.',
      ['lacuna-0', 'etapa-2'],
    )
    erro(10, 1, { ...par, registro: [6] }, 'Some os dois números da linha marcada: 5 e 2.')
    erro(10, 1, { ...par, registro: [7] }, 'Somam 7: confere. Agora a outra condição: 5 − 2 = ?', [
      'etapa-2',
    ])
    erro(10, 1, { ...par, registro: [7, 7] }, '7 é a soma. A diferença é o maior menos o menor.', [
      'lacuna-1',
    ])
    erro(10, 1, { ...par, registro: [7, 1] }, 'Tire o menor do maior, na linha marcada.')
    erro(
      10,
      1,
      { ...par, registro: [7, 3] },
      'As duas batem. Só esse par serve? Some as duas condições: o menor se cancela.',
      ['etapa-3'],
    )
    const dobro: [number, string][] = [
      [4, '7 − 3 = 4 tira a diferença: dá menor + menor. Aqui é maior + maior.'],
      [5, '5 é um maior só. Aqui são dois: maior + maior.'],
      [7, '7 é só a soma. Junte as duas condições: 7 + 3.'],
      [21, 'Junte as condições somando, não multiplicando.'],
      [9, 'Some as duas condições: a soma e a diferença.'],
    ]
    for (const [v, fala] of dobro)
      erro(10, 1, { ...par, registro: [7, 3, v] }, fala, ['lacuna-2', 'etapa-3'])
    expect(decides(m1, { ...par, registro: [7, 3] }, { ...par, registro: [7, 3, 10] })).toBe(true)
    invalida(m1, { ...par, registro: [7, null, 10] })
    invalida(m1, { ...par, registro: [17] })
  })

  test('M2: diferença 0, o par 4 e 4 confere as duas; 8 e 0 têm o seu porquê', () => {
    expect(arqCandidatosFala.par(c2, 1)).toBe('5 + 3 = 8, mas 5 − 3 = 2: diferença 2, não 0.')
    expect(arqCandidatosFala.par(c2, 4)).toBe('8 + 0 = 8, mas 8 − 0 = 8: diferença 8, não 0.')
    erro(10, 2, {}, 'Agora os pares somam 8 e a diferença é 0. Teste os pares.', ['etapa-1'])
    erro(10, 2, { testados: [1, 4, 0] }, '4 − 4 = 0 e 4 + 4 = 8: as duas batem. Qual é o maior?', [
      'etapa-2',
    ])
    erro(10, 2, { testados: [0], registro: [8] }, '8 é a soma dos dois. O maior é um número só.', [
      'lacuna-0',
    ])
    erro(
      10,
      2,
      { testados: [0], registro: [0] },
      '0 é a diferença. O maior é um dos números do par.',
    )
    erro(10, 2, { testados: [0], registro: [5] }, 'Leia o maior na linha com diferença 0.')
    invalida(m2, { testados: [0], registro: [4, 4] })
  })
})

describe('A13 · Duas regras', () => {
  const m1 = momento(13, 1)
  const m2 = momento(13, 2)
  const c1 = m1.config as Parameters<typeof arqRegrasFala.mais>[0]
  const c2 = m2.config as Parameters<typeof arqRegrasFala.mais>[0]

  test('as falas de avançar x e das colunas (a tela as diz sozinha)', () => {
    expect(arqRegras(c1).empate).toBe(5)
    expect(arqRegras(c2).empate).toBe(4)
    expect(arqRegrasFala.mais(c1, 3)).toBe('x = 3: f dá 8 e g dá 10. A distância é 2.')
    expect(arqRegrasFala.mais(c1, 5)).toBe('x = 5: f dá 12 e g dá 12. Achou? Toque na coluna.')
    expect(arqRegrasFala.mais(c1, 6)).toBe('x = 6: f dá 14 e g dá 13. Agora f passou de g.')
    expect(arqRegrasFala.mais(c2, 3)).toBe('x = 3: f dá 10 e g dá 11. A distância é 1.')
    expect(arqRegrasFala.coluna(c1, 3)).toBe('Em x = 3, f dá 8 e g dá 10: saídas diferentes.')
    expect(arqRegrasFala.coluna(c1, 0)).toBe('Em x = 0, f dá 2 e g dá 7: saídas diferentes.')
    expect(arqRegrasFala.vazia).toBe('Essa coluna ainda está vazia. Avance x primeiro.')
    expect(arqRegrasFala.fim).toBe('A tabela acaba em x = 7. Volte às colunas e procure o empate.')
  })

  test('M1: avançar x a tela guia; o empate decide e abre o registro pela regra', () => {
    expect(decides(m1, { x: 2 }, { x: 3 })).toBe(false)
    expect(decides(m1, { x: 5 }, { x: 5, empate: true })).toBe(true)
    erro(13, 1, { x: 3 }, 'x = 3: f dá 8 e g dá 10. A distância é 2.', ['etapa-1'])
    erro(13, 1, { x: 5 }, 'x = 5: f dá 12 e g dá 12. Achou? Toque na coluna.', ['etapa-2'])
    erro(
      13,
      1,
      { x: 6, empate: true },
      'Empate em x = 5: as duas dão 12. Confira pela regra: tire x dos dois lados.',
      ['etapa-3'],
    )
    invalida(m1, { x: 4, empate: true })
    invalida(m1, { x: 5, registro: [7] })
    invalida(m1, { x: 8 })
  })

  test('M1: “x + 2 = ☐☐” e “x = ☐☐”: a saída no lugar da entrada tem o seu porquê', () => {
    const empate = { x: 5, empate: true }
    erro(
      13,
      1,
      { ...empate, registro: [12] },
      '12 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.',
      ['lacuna-0'],
    )
    erro(13, 1, { ...empate, registro: [14] }, 'Tire x dos dois lados, não some.')
    erro(13, 1, { ...empate, registro: [8] }, 'Do lado direito, x + 7 menos x: o que sobra?')
    erro(13, 1, { ...empate, registro: [7] }, 'x + 2 = 7. Agora tire 2 dos dois lados: x = ?', [
      'etapa-3',
    ])
    erro(13, 1, { ...empate, registro: [7, 12] }, '12 é a saída. A pergunta pede a entrada x.', [
      'lacuna-1',
    ])
    erro(13, 1, { ...empate, registro: [7, 9] }, 'Tire 2, não some: 7 menos 2.')
    erro(13, 1, { ...empate, registro: [7, 3] }, 'x + 2 = 7: que x mais 2 dá 7?')
  })

  test('M2: o empate em x = 4 pede a entrada; 12 e 8 têm o seu porquê', () => {
    erro(
      13,
      2,
      { x: 4, empate: true },
      'As duas dão 12 nessa coluna. Para qual x? Responda com a entrada.',
      ['etapa-3'],
    )
    erro(
      13,
      2,
      { x: 4, empate: true, registro: [12] },
      '12 é a saída das duas regras. A pergunta pede a entrada x.',
      ['lacuna-0'],
    )
    erro(
      13,
      2,
      { x: 4, empate: true, registro: [8] },
      '8 é a saída de g em x = 0. Leia o x da coluna do empate.',
    )
    erro(13, 2, { x: 4, empate: true, registro: [5] }, 'Leia o x da coluna onde f e g dão o mesmo.')
    invalida(m2, { x: 4, empate: true, registro: [4, 4] })
  })
})

describe('A15 · Mesma forma', () => {
  const m1 = momento(15, 1)
  const m2 = momento(15, 2)
  const c1 = m1.config as Parameters<typeof arqSemelhancaFala.comeco>[0]
  const c2 = m2.config as Parameters<typeof arqSemelhancaFala.comeco>[0]

  test('os lados que correspondem e as falas de ligar e cobrir (a tela as diz sozinha)', () => {
    expect(ARQ_SEMELHANCA_FIGURAS.retangulo.area).toBe(6)
    expect(arqSemelhancaCorresponde(c1, 0, 0)).toBe(true)
    expect(arqSemelhancaCorresponde(c1, 0, 1)).toBe(false)
    expect(arqSemelhancaCorresponde(c2, 1, 2)).toBe(true)
    expect(arqSemelhancaCorresponde(c2, 1, 0)).toBe(false)
    expect(arqSemelhancaFala.errado(3, 8)).toBe('3 e 8 não correspondem: 8 não é o dobro de 3.')
    expect(arqSemelhancaFala.errado(5, 12)).toBe('5 e 12 não correspondem: 12 não é o dobro de 5.')
    expect(arqSemelhancaFala.ligou(3, 6)).toBe('Isso: 6 é o dobro de 3. Ligue os outros lados.')
    expect(arqSemelhancaFala.escolheu('menor')).toBe('Agora toque no lado correspondente do maior.')
    expect(arqSemelhancaFala.cobriu(true)).toBe('A cópia gira para caber no meio. Cubra o resto.')
  })

  test('M1: ligar os 3 lados decide; cobrir com 4 cópias decide e abre o registro', () => {
    expect(decides(m1, {}, { pares: [0, null, null] })).toBe(false)
    expect(decides(m1, { pares: [0, 1, null] }, { pares: [0, 1, 2] })).toBe(true)
    const ligados = { pares: [0, 1, 2] }
    expect(
      decides(
        m1,
        { ...ligados, cobertos: [true, true, false, true] },
        { ...ligados, cobertos: [true, true, true, true] },
      ),
    ).toBe(true)
    expect(
      decides(
        m1,
        { ...ligados, cobertos: [true, false, false, false] },
        { ...ligados, cobertos: [true, true, false, false] },
      ),
    ).toBe(false)
    erro(15, 1, ligados, 'Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.', [
      'etapa-2',
    ])
    erro(
      15,
      1,
      { ...ligados, cobertos: [true, true, true, true] },
      'As cópias cobrem o maior todo. Registre: a área ficou vezes quanto?',
      ['etapa-3'],
    )
    invalida(m1, { pares: [1, null, null] })
    invalida(m1, { pares: [0, 0, null] })
    invalida(m1, { pares: [0, null, null], cobertos: [true, false, false, false] })
    invalida(m1, { ...ligados, cobertos: [true, true, true, false], registro: [4] })
  })

  test('M1: “área: × ☐” e “maior: 4 × 6 = ☐☐”: o fator do lado tem o seu porquê', () => {
    const cobriu = { pares: [0, 1, 2], cobertos: [true, true, true, true] }
    erro(
      15,
      1,
      { ...cobriu, registro: [2] },
      'O lado é que dobrou. Conte as cópias que cobrem o maior.',
      ['lacuna-0'],
    )
    erro(15, 1, { ...cobriu, registro: [8] }, 'Conte só as cópias dentro do maior.')
    erro(15, 1, { ...cobriu, registro: [4] }, 'Área × 4. Agora: 4 cópias de área 6 dão quanto?', [
      'etapa-3',
    ])
    const area: [number, string][] = [
      [12, '12 = 6 × 2 usa o fator do lado. São 4 cópias de 6.'],
      [10, '6 + 4 soma. São 4 cópias, cada uma de área 6.'],
      [36, '36 = 6 × 6. São 4 cópias de 6.'],
      [20, 'Cada cópia tem área 6. Junte as 4.'],
    ]
    for (const [v, fala] of area) erro(15, 1, { ...cobriu, registro: [4, v] }, fala, ['lacuna-1'])
  })

  test('M2: sem cópias; ligar os lados pede a área direto; 24 e 36 têm o seu porquê', () => {
    expect(decides(m2, { pares: [0, 2, null] }, { pares: [0, 2, 1] })).toBe(true)
    erro(
      15,
      2,
      {},
      'Agora o menor tem área 12. Ligue cada lado do menor ao lado correspondente do maior.',
      ['etapa-1'],
    )
    // Os dois lados 5 vão com qualquer lado 10.
    erro(15, 2, { pares: [0, 1, 2] }, 'Razão 2 nos três lados. Qual é a área do maior?', [
      'etapa-2',
    ])
    const ligados = { pares: [0, 2, 1] }
    erro(
      15,
      2,
      { ...ligados, registro: [24] },
      '24 = 12 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.',
      ['lacuna-0'],
    )
    erro(
      15,
      2,
      { ...ligados, registro: [36] },
      '36 = 12 × 3: três cópias ainda não cobrem o maior.',
    )
    erro(
      15,
      2,
      { ...ligados, registro: [16] },
      'O lado dobrou. Quantas cópias de área 12 cobrem o maior?',
    )
    invalida(m2, { ...ligados, cobertos: [true, false, false, false] })
    invalida(m2, { pares: [0, 2, null], registro: [48] })
  })
})

describe('A16 · Os quadrados dos lados', () => {
  const m1 = momento(16, 1)
  const m2 = momento(16, 2)
  const c1 = m1.config as Parameters<typeof arqPitagorasFala.comeco>[0]

  test('os quadrados e a fala do cateto', () => {
    expect(arqPitagoras(c1)).toEqual({ hipotenusa2: 676, lado2: 100, quadrado: 576, outro: 24 })
    expect(arqPitagorasFala.cateto).toBe(
      'Esse lado encosta no ângulo reto: é um cateto. A hipotenusa fica de frente para ele.',
    )
  })

  test('M1: a hipotenusa decide; “676 − 100 = ☐☐☐”: tirar os lados e somar têm o seu porquê', () => {
    expect(decides(m1, {}, { hipotenusa: true })).toBe(true)
    erro(
      16,
      1,
      { hipotenusa: true },
      'A diagonal é a hipotenusa. Os quadrados: 676 e 100. Quanto sobra para o quadrado do outro lado?',
      ['etapa-2'],
    )
    const hip = { hipotenusa: true }
    erro(
      16,
      1,
      { ...hip, registro: [16] },
      'Isso tira os lados. Aqui são os quadrados: 676 − 100.',
      ['lacuna-0'],
    )
    erro(
      16,
      1,
      { ...hip, registro: [776] },
      'Você somou. A hipotenusa tem o quadrado maior: tire 100 de 676.',
    )
    erro(16, 1, { ...hip, registro: [566] }, 'Confira a conta: 676 − 100.')
    erro(
      16,
      1,
      { ...hip, registro: [576] },
      'O quadrado do outro lado tem área 576. Que número vezes ele mesmo dá 576?',
      ['etapa-3'],
    )
    invalida(m1, { registro: [576] })
    invalida(m1, { ...hip, registro: [5760] })
  })

  test('M1: “lado = ☐☐”: cada tentativa mostra v × v; 16 e ≥ 26 têm o seu porquê', () => {
    const q = { hipotenusa: true, registro: [576] }
    const lado: [number, string][] = [
      [16, '16 = 26 − 10 tira os lados. 16 × 16 = 256, não 576.'],
      [20, '20 × 20 = 400: falta para 576.'],
      [25, '25 × 25 = 625: passou de 576.'],
      [36, 'Um cateto é menor que a hipotenusa 26.'],
      [26, 'Um cateto é menor que a hipotenusa 26.'],
    ]
    for (const [v, fala] of lado) erro(16, 1, { ...q, registro: [576, v] }, fala, ['lacuna-1'])
  })

  test('M2: a hipotenusa pede o outro lado direto; 32, 72, 40 e 55 têm o seu porquê', () => {
    erro(16, 2, {}, 'Agora lado 20 e diagonal 52. Toque na hipotenusa.', ['etapa-1'])
    erro(16, 2, { hipotenusa: true }, 'A diagonal 52 é a hipotenusa. Quanto mede o outro lado?', [
      'etapa-2',
    ])
    const lado: [number, string][] = [
      [32, '52 − 20 = 32 tira os lados. 32 × 32 = 1024, e o quadrado do outro lado é 2704 − 400.'],
      [72, '52 + 20 soma os lados. Um cateto é menor que a hipotenusa 52.'],
      [40, '40 × 40 = 1600, mas o quadrado do outro lado é 2704 − 400.'],
      [55, 'Um cateto é menor que a hipotenusa 52.'],
    ]
    for (const [v, fala] of lado)
      erro(16, 2, { hipotenusa: true, registro: [v] }, fala, ['lacuna-0', 'etapa-2'])
    invalida(m2, { hipotenusa: true, registro: [48, 48] })
  })
})
