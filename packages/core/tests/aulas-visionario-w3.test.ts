import { describe, expect, test } from 'bun:test'
import { AULAS_VISIONARIO } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import {
  visEntreCartoes,
  visEntreFala,
  visEntreMenor,
  visSepDistribuicao,
  visSepFala,
  visSepFilas,
  visSepPosicoes,
} from '../src/activity-games/explorador/w3'
import { W3_AULAS } from '../src/activity-games/explorador/w3-aulas'
import { WR3_AULAS } from '../src/activity-games/explorador/wr3-aulas'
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
  const item = W3_AULAS[aula]?.[m - 1]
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
  momento: 1 | 2
  tema: string
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque?: unknown
  revisao?: unknown
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  porque?: unknown
  revisao?: unknown
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

/** A jogada do brinquedo que chega ao fim (sem a previsão e a fronteira). */
const BRINQUEDO: Readonly<Record<string, Record<string, unknown>>> = {
  '33-1': {
    lista: [
      [1, 4],
      [6, 7],
      [0, 7],
    ],
    registro: [28],
  },
  '33-2': { seps: [2, 5], montou: true, registro: [21] },
  '34-1': { lado: 7, registro: [6], intervalo: 'entre' },
  '34-2': { lado: 10, registro: [9] },
}

/**
 * O passo do Visionário de cada momento, como no protótipo (`PREVER` e `FRONTEIRA`): a pergunta
 * e a opção que acontece; a afirmação; os casos que não testam, com a fala exata; o caso que testa
 * e a fala dele; a pergunta da condição; as condições erradas com o porquê exato; a certa (a festa).
 */
const PASSO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      opcoes: readonly string[]
      previsao: number
      afirmacao: string
      casos: readonly string[]
      casosQueNaoTestam: Readonly<Record<number, string>>
      caso: number
      falaCaso: string
      pergunta: string
      condicoes: readonly string[]
      errados: Readonly<Record<number, string>>
      certa: number
      festa: string
    }>
  >
> = {
  '33-1': {
    prever: '6 peças iguais em 3 caixas, vazia vale. Quantas distribuições?',
    opcoes: ['Menos de 20', 'De 20 a 40', 'Mais de 40'],
    previsao: 1,
    afirmacao: 'n peças iguais em 3 caixas dão sempre C(n + 2, 2) jeitos.',
    casos: ['4 peças, vazia vale', '6 peças, 1 caixa só', '6 peças, sem caixa vazia'],
    casosQueNaoTestam: {
      0: 'C(6, 2) = 15, como no vídeo: 4 peças dão 15 filas. Este caso só confirma.',
      1: 'Com 1 caixa só não há separador: é 1 jeito. Nem testa a afirmação.',
    },
    caso: 2,
    falaCaso: 'C(8, 2) = 28 conta 6, 0, 0. Sem vazia são só C(5, 2) = 10. A afirmação cai!',
    pergunta: 'Para a afirmação valer, o que o problema precisa permitir?',
    condicoes: ['As peças serem iguais.', 'Caixa vazia valer.', 'As caixas serem 3.'],
    errados: {
      0: 'No caso sem caixa vazia as peças são iguais, e 28 ainda erra: são 10.',
      2: 'Eram 3 caixas, e sem caixa vazia o certo é 10, não 28.',
    },
    certa: 1,
    festa: 'Isso! 2 separadores em 8 posições: 8 × 7 ÷ 2 = 28 distribuições.',
  },
  '33-2': {
    prever: 'De 6 para 5 peças. As distribuições...',
    opcoes: ['Caem 1', 'Caem 7', 'Não mudam'],
    previsao: 1,
    afirmacao: 'Para contar as filas de P posições, faça sempre P × (P − 1) ÷ 2.',
    casos: ['5 peças, 3 caixas', '5 peças, 4 caixas', '0 peças, 3 caixas'],
    casosQueNaoTestam: {
      0: '7 × 6 ÷ 2 = 21, como na fila de 7 posições. Este caso só confirma.',
      2: 'Sem peças, 2 posições: 2 × 1 ÷ 2 = 1, tudo vazio. Também só confirma.',
    },
    caso: 1,
    falaCaso: '4 caixas pedem 3 separadores: 8 × 7 × 6 ÷ 6 = 56, não 28. A afirmação cai!',
    pergunta: 'Quando P × (P − 1) ÷ 2 conta as filas certinho?',
    condicoes: [
      'Quando são 3 caixas: 2 separadores.',
      'Quando há pelo menos 1 peça.',
      'Quando caixa vazia vale.',
    ],
    errados: {
      1: 'Com 5 peças e 4 caixas a conta dá 28, e são 56 filas.',
      2: 'Com 4 caixas, vazia valendo, são 56 filas, não 28.',
    },
    certa: 0,
    festa: '21 filas: 2 separadores em 7 posições, 7 × 6 ÷ 2 = 21.',
  },
  '34-1': {
    prever: '√37 é um número inteiro?',
    opcoes: ['Sim, é inteiro', 'Não: fica entre dois'],
    previsao: 1,
    afirmacao: 'A raiz de um número inteiro sempre fica entre dois inteiros.',
    casos: ['√37', '√36', '√2,25'],
    casosQueNaoTestam: {
      0: '36 < 37 < 49: fica entre 6 e 7. Este caso só confirma.',
      2: '2,25 nem é inteiro: a afirmação não fala dele. Nem testa.',
    },
    caso: 1,
    falaCaso: '6 × 6 = 36: √36 = 6 exato, não fica entre dois inteiros. A afirmação cai!',
    pergunta: 'Para a afirmação valer, como precisa ser o número?',
    condicoes: ['Ser maior que 30.', 'Não ser um quadrado perfeito, como 36 = 6 × 6.', 'Ser par.'],
    errados: {
      0: '36 é maior que 30, e √36 = 6 é inteiro.',
      2: '36 é par, e √36 = 6 não fica entre dois inteiros.',
    },
    certa: 1,
    festa: 'Isso! 36 < 37 < 49: √37 fica entre 6 e 7. O menor é 6.',
  },
  '34-2': {
    prever: 'De 37 para 90 quadradinhos. A raiz chega a dobrar?',
    opcoes: ['Chega a dobrar', 'Não chega'],
    previsao: 1,
    afirmacao: 'A raiz de uma soma é a soma das raízes: √(a + b) = √a + √b.',
    casos: ['√(81 + 9)', '√(9 + 0)', '√(9 × 16)'],
    casosQueNaoTestam: {
      1: '√9 + √0 = 3 + 0 = 3, que é √9. Com zero dá certo: só confirma.',
      2: 'Aqui é um produto: √144 = 12 = 3 × 4. Nem testa a afirmação da soma.',
    },
    caso: 0,
    falaCaso: '√81 + √9 = 9 + 3 = 12, mas 12 × 12 = 144, não 90. A afirmação cai!',
    pergunta: 'Quando √(a + b) = √a + √b vale de verdade?',
    condicoes: [
      'Quando a e b são quadrados perfeitos.',
      'Quando a + b é menor que 100.',
      'Quando a ou b é 0.',
    ],
    errados: {
      0: '81 e 9 são quadrados perfeitos, e 9 + 3 = 12 não é √90.',
      1: '81 + 9 = 90 é menor que 100, e mesmo assim falha.',
    },
    certa: 2,
    festa: '81 < 90 < 100: √90 fica entre 9 e 10. O menor é 9.',
  },
}

/** A mecânica, o tema, os planos, as 1as falas, as dicas e o "No vídeo:" de cada aula. */
const AULAS: Readonly<
  Record<
    number,
    Readonly<{
      mechanic: string
      planos: readonly (readonly string[])[]
      prompts: readonly string[]
      hints: readonly string[]
      rever: readonly string[]
    }>
  >
> = {
  33: {
    mechanic: 'aula_vis_separadores',
    planos: [
      ['Pôr os separadores', 'Listar algumas', 'Contar sem listar'],
      ['Pôr os separadores', 'Contar as filas'],
    ],
    prompts: [
      '6 peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.',
      'Agora 5 peças e 7 posições. Monte uma fila com os 2 separadores.',
    ],
    hints: [
      'Ponha os 2 separadores. Cada fila diferente é uma distribuição.',
      'Cada fila é uma escolha de 2 posições em 7 para os separadores.',
    ],
    rever: [
      'No vídeo: 6 peças e duas barras. Escolher 2 lugares em 8: C(8, 2) = 28.',
      'No vídeo: 4 peças e duas barras em 6 lugares: C(6, 2) = 15.',
    ],
  },
  34: {
    mechanic: 'aula_vis_entre_quadrados',
    planos: [
      ['Passar de 37', 'O que cabe', 'Os vizinhos'],
      ['Passar de 90', 'O menor inteiro'],
    ],
    prompts: [
      '√37: cresça o quadrado até passar de 37 quadradinhos. Toque em + borda, ou arraste o canto.',
      'Agora 90 quadradinhos. Cresça até passar e ache o menor inteiro.',
    ],
    hints: [
      'Cresça o quadrado até passar de 37. O de antes ainda cabia.',
      'Cresça até passar de 90. Compare com os quadrados vizinhos.',
    ],
    rever: [
      'No vídeo: 36 < 37 < 49, então a raiz de 37 fica entre 6 e 7.',
      'No vídeo: 16 < 20 < 25, então a raiz de 20 está entre 4 e 5.',
    ],
  },
}

/** Com a previsão feita: o brinquedo do momento. */
const comPrevisao = (aula: number, m: 1 | 2, patch: Record<string, unknown>) => ({
  previsao: PASSO[`${aula}-${m}`]?.previsao ?? 0,
  ...patch,
})
/** O passo do brinquedo devolve a sua fala, exata, e as marcas pedidas (entre outras). */
const erro = (
  aula: number,
  m: 1 | 2,
  patch: Record<string, unknown>,
  feedback: string,
  marks: readonly string[] = [],
  semMarcas: readonly string[] = [],
) => {
  const result = check(momento(aula, m), comPrevisao(aula, m, patch))
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  for (const mark of marks) expect(result.marks ?? []).toContain(mark)
  for (const mark of semMarcas) expect(result.marks ?? []).not.toContain(mark)
}

describe('aulas do Visionário, grupo w3 (V33, V34)', () => {
  test('as duas aulas têm os dois momentos, com o plano, o tema e o passo do Visionário', () => {
    expect(
      Object.keys(W3_AULAS)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([33, 34])
    // Não estão mais no grupo wr3 (que deixou os dados prontos para cá).
    expect(WR3_AULAS[33]).toBeUndefined()
    expect(WR3_AULAS[34]).toBeUndefined()
    for (const [aula, dados] of Object.entries(AULAS)) {
      const pair = W3_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_VISIONARIO[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(dados.mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = cfg(item)
        const passo = PASSO[`${aula}-${index + 1}`]
        expect(config.momento).toBe((index + 1) as 1 | 2)
        // Módulo I (aulas 33–36) do Visionário.
        expect(config.tema).toBe('#3f3fb5')
        expect(config.plano).toEqual(dados.planos[index] ?? [])
        expect(item.prompt).toBe(dados.prompts[index] ?? '')
        expect(item.hints).toEqual([dados.hints[index] ?? ''])
        expect(item.rever).toBe(dados.rever[index] ?? '')
        // Nem o “Por quê?” do Inventor nem a revisão do Arquiteto: o Visionário testa a fronteira.
        expect(config.porque).toBeUndefined()
        expect(config.revisao).toBeUndefined()
        expect(sol(item).porque).toBeUndefined()
        expect(sol(item).revisao).toBeUndefined()
        expect(config.previsao.pergunta).toBe(passo?.prever ?? '')
        expect(config.previsao.opcoes).toEqual(passo?.opcoes ?? [])
        expect(config.fronteira.afirmacao).toBe(passo?.afirmacao ?? '')
        expect(config.fronteira.pedido).toBeUndefined()
        expect(config.fronteira.casos).toEqual(passo?.casos ?? [])
        expect(config.fronteira.pergunta).toBe(passo?.pergunta ?? '')
        expect(config.fronteira.condicoes).toEqual(passo?.condicoes ?? [])
        expect(sol(item).previsao).toBe(passo?.previsao ?? -1)
        expect(sol(item).fronteira.caso).toBe(passo?.caso ?? -1)
        expect(sol(item).fronteira.certa).toBe(passo?.certa ?? -1)
        expect(sol(item).explanation).toBe(passo?.festa ?? '')
        expect(sol(item).fronteira.falas[sol(item).fronteira.certa]).toBe(passo?.festa ?? '')
      }
    }
  })

  test('cada momento: válido, pede a previsão, depois a fronteira; casos, condições e a festa', () => {
    for (const [aula, pair] of Object.entries(W3_AULAS))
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
          fronteiraCaso: null,
          fronteiraCondicao: null,
        })
        expect(start.play).not.toHaveProperty('porque')
        expect(start.play).not.toHaveProperty('revisaoLinha')
        expect(isFaiscaGameAnswered(config, start)).toBe(false)
        expect(faiscaGameHasCheckButton(config)).toBe(false)
        // A jogada inicial não passa: pede a previsão.
        const inicio = evaluateFaiscaGame(config, solution, start)
        expect(inicio).toMatchObject({ result: 'not_yet', feedback: passo.prever })
        expect(inicio.marks).toEqual(['previsao'])
        const brinquedo = BRINQUEDO[chave] ?? {}
        // Sem a previsão, mesmo com o brinquedo certo, pede a previsão.
        expect(check(item, brinquedo).marks).toEqual(['previsao'])
        // Com a previsão e o brinquedo certo: pede o caso e compara com a previsão.
        const pronto = { ...brinquedo, previsao: passo.previsao }
        const certa = check(item, pronto)
        expect(certa).toMatchObject({ result: 'not_yet', feedback: K_FRONTEIRA_PEDIDO })
        expect(certa.marks).toEqual(['fronteira', 'previsao-certa'])
        const outra = check(item, { ...brinquedo, previsao: passo.previsao === 0 ? 1 : 0 })
        expect(outra.marks).toEqual(['fronteira', 'previsao-diferente'])
        // Um caso que não testa devolve a sua fala exata; o caso decide na hora.
        expect(decides(item, pronto, { ...pronto, fronteiraCaso: 0 })).toBe(true)
        expect(Object.keys(passo.casosQueNaoTestam)).toHaveLength(2)
        for (const [i, fala] of Object.entries(passo.casosQueNaoTestam)) {
          const caso = check(item, { ...pronto, fronteiraCaso: Number(i) })
          expect(caso.result).toBe('not_yet')
          expect(caso.feedback).toBe(fala)
          expect(caso.marks).toEqual(['fronteira', `fronteira-caso-${i}`, 'previsao-certa'])
        }
        // O caso que testa devolve a fala dele e pede a condição.
        const achou = { ...pronto, fronteiraCaso: passo.caso }
        const condicao = check(item, achou)
        expect(condicao).toMatchObject({ result: 'not_yet', feedback: passo.falaCaso })
        expect(condicao.marks).toEqual(['fronteira', 'fronteira-condicao', 'previsao-certa'])
        // Cada condição errada devolve o seu porquê exato.
        expect(Object.keys(passo.errados)).toHaveLength(2)
        for (const [i, fala] of Object.entries(passo.errados)) {
          expect(decides(item, achou, { ...achou, fronteiraCondicao: Number(i) })).toBe(true)
          const errado = check(item, { ...achou, fronteiraCondicao: Number(i) })
          expect(errado.result).toBe('not_yet')
          expect(errado.feedback).toBe(fala)
          expect(errado.marks).toEqual([
            'fronteira',
            'fronteira-condicao',
            `fronteira-condicao-${i}`,
            'previsao-certa',
          ])
        }
        // A certa passa, com a fala da festa.
        const vence = check(item, { ...achou, fronteiraCondicao: passo.certa })
        expect(vence).toMatchObject({ result: 'passed', feedback: passo.festa })
        // Antes do brinquedo certo, tocar na fronteira não adianta.
        expect(check(item, { previsao: passo.previsao, fronteiraCaso: passo.caso }).result).toBe(
          'not_yet',
        )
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
          'falasCasos',
          'erros',
          'certo',
          'certa',
          'outro',
          'filas',
          'menor',
          'faixas',
          'abaixo',
          'acima',
          'realce',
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
      { ...c(33, 1), pecas: 7 },
      { ...c(33, 1), pecas: 0 },
      { ...c(33, 1), listar: undefined },
      { ...c(33, 1), listar: 7 },
      { ...c(33, 1), pecas: 1, listar: 4 },
      { ...c(33, 2), listar: 3 },
      { ...c(34, 1), numero: 36 },
      { ...c(34, 1), numero: 225 },
      { ...c(34, 1), numero: 4 },
      { ...c(34, 2), numero: 81 },
      { ...c(33, 2), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(33, 1), { filas: 21 }],
      [momento(33, 1), { registro: [{ certo: 21 }] }],
      [momento(33, 2), { realce: [{ lacuna: 0, valor: 6, marca: 'fila' }] }],
      [momento(33, 2), { fronteira: undefined }],
      [momento(34, 1), { menor: 7 }],
      [momento(34, 1), { registro: [{ certo: 7 }] }],
      [momento(34, 1), { abaixo: undefined }],
      [momento(34, 2), { abaixo: 'x', acima: 'y' }],
      [momento(34, 2), { faixas: [{ de: 9, ate: 3, fala: 'x' }] }],
      [momento(34, 2), { previsao: undefined }],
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

describe('V33 · Peças iguais e separadores', () => {
  const m1 = momento(33, 1)
  const m2 = momento(33, 2)
  const c1 = m1.config as unknown as Parameters<typeof visSepFala.comeco>[0]
  const c2 = m2.config as unknown as Parameters<typeof visSepFala.comeco>[0]

  test('os números do protótipo: 6 peças em 8 posições (28 filas), 5 em 7 (21)', () => {
    expect(visSepPosicoes(c1)).toBe(8)
    expect(visSepFilas(c1)).toBe(28)
    expect(visSepPosicoes(c2)).toBe(7)
    expect(visSepFilas(c2)).toBe(21)
    expect(visSepDistribuicao(8, [1, 4])).toEqual([1, 2, 3])
    expect(visSepDistribuicao(8, [6, 7])).toEqual([6, 0, 0])
    expect(visSepDistribuicao(7, [2, 5])).toEqual([2, 2, 1])
    expect(visSepDistribuicao(7, [2, 3])).toEqual([2, 0, 3])
    // As falas que a tela diz sozinha (o protótipo diz “peças”).
    expect(visSepFala.nova([1, 2, 3])).toBe(
      'Nova: 1, 2, 3. Cada fila é uma distribuição. Monte outra.',
    )
    expect(visSepFala.trocada([1, 2, 3])).toBe(
      'Os separadores são iguais: trocar um pelo outro dá a mesma fila, 1, 2, 3.',
    )
    expect(visSepFala.repetida([1, 2, 3])).toBe(
      'A fila 1, 2, 3 já está na lista. Mude um separador de lugar.',
    )
    expect(visSepFala.esta([2, 0, 3])).toBe('Esta fila é 2, 0, 3.')
  })

  test('M1: a lista pede só 3 filas; a 3ª decide e abre “8 × 7 ÷ 2 = ☐☐”', () => {
    erro(33, 1, { seps: [1, null] }, m1.prompt, ['etapa-1'])
    erro(33, 1, { lista: [[1, 4]] }, 'Nova: 1, 2, 3. Cada fila é uma distribuição. Monte outra.', [
      'etapa-2',
    ])
    erro(
      33,
      1,
      {
        lista: [
          [1, 4],
          [6, 7],
        ],
      },
      'Nova: 6, 0, 0. Cada fila é uma distribuição. Monte outra.',
      ['etapa-2'],
    )
    const tres = {
      lista: [
        [1, 4],
        [6, 7],
        [0, 7],
      ],
    }
    erro(
      33,
      1,
      tres,
      'Listar todas daria trabalho. Conte sem listar: 8 posições, escolha 2. 8 × 7 ÷ 2 = ?',
      ['etapa-3'],
    )
    // As filas do meio a tela guia; a 3ª decide.
    expect(decides(m1, {}, { lista: [[1, 4]] })).toBe(false)
    expect(
      decides(
        m1,
        { lista: [[1, 4]] },
        {
          lista: [
            [1, 4],
            [6, 7],
          ],
        },
      ),
    ).toBe(false)
    expect(
      decides(
        m1,
        {
          lista: [
            [1, 4],
            [6, 7],
          ],
        },
        tres,
      ),
    ).toBe(true)
    expect(decides(m1, tres, { ...tres, registro: [56] })).toBe(true)
    // Fila repetida (ou trocada), na mesma posição, fora da fila, demais ou o número antes da lista.
    invalida(m1, {
      lista: [
        [1, 4],
        [4, 1],
      ],
    })
    invalida(m1, { lista: [[2, 2]] })
    invalida(m1, { lista: [[1, 8]] })
    invalida(m1, { seps: [3, 3] })
    invalida(m1, { lista: [...tres.lista, [0, 1]] })
    invalida(m1, { lista: [[1, 4]], registro: [28] })
    invalida(m1, { montou: true })
    invalida(m1, { ...tres, registro: [123] })
  })

  test('M1: 56, 10 (6, 0, 0), 15, 64 e outro número têm o seu porquê; 28 abre a fronteira', () => {
    const tres = {
      lista: [
        [1, 4],
        [6, 7],
        [0, 7],
      ],
    }
    const total: [number, string, readonly string[], readonly string[]][] = [
      [56, '8 × 7 = 56 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.', [], []],
      [10, '10 seria sem caixa vazia. Aqui vale: a fila 6, 0, 0 também conta.', ['vazia'], []],
      [15, '15 era com 4 peças, em 6 posições. Agora são 8 posições.', [], ['vazia']],
      [64, '8 × 8 deixa os 2 separadores na mesma posição. Não pode.', [], ['vazia']],
      [27, 'Faça 8 × 7 e divida por 2. Cada fila é uma escolha de 2 posições.', [], ['vazia']],
    ]
    for (const [v, fala, com, sem] of total)
      erro(33, 1, { ...tres, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-3', ...com], sem)
    erro(33, 1, { ...tres, registro: [28] }, K_FRONTEIRA_PEDIDO, ['fronteira'])
  })

  test('M2: sem lista; a 1ª fila decide; 42, 6 (5, 0, 0), 28, 15, 49 e outro; 21', () => {
    erro(33, 2, {}, m2.prompt, ['etapa-1'])
    erro(33, 2, { seps: [2, null] }, m2.prompt, ['etapa-1'])
    expect(decides(m2, { seps: [2, null] }, { seps: [2, 5], montou: true })).toBe(true)
    const fila = { seps: [2, 5], montou: true }
    erro(33, 2, fila, 'Esta fila é a distribuição 2, 2, 1. Quantas filas diferentes existem?', [
      'etapa-2',
    ])
    // Mexer na fila com o teclado aberto só guia.
    expect(decides(m2, fila, { ...fila, seps: [2, 3] })).toBe(false)
    erro(
      33,
      2,
      { ...fila, seps: [2, 3] },
      'Esta fila é a distribuição 2, 0, 3. Quantas filas diferentes existem?',
    )
    const filas: [number, string, readonly string[]][] = [
      [42, '7 × 6 = 42 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.', []],
      [6, 'Caixa vazia vale: a fila 5, 0, 0 também conta. 6 é sem caixa vazia.', ['vazia']],
      [28, '28 era com 6 peças, em 8 posições. Agora são 7 posições.', []],
      [15, '15 seria com 4 peças, em 6 posições. Agora são 7 posições.', []],
      [49, '7 × 7 deixa os 2 separadores na mesma posição. Não pode.', []],
      [3, 'São 7 posições. Escolha 2 para os separadores: 7 × 6, e divida por 2.', []],
    ]
    for (const [v, fala, com] of filas)
      erro(33, 2, { ...fila, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-2', ...com])
    erro(33, 2, { ...fila, registro: [21] }, K_FRONTEIRA_PEDIDO, ['fronteira'])
    invalida(m2, { lista: [[1, 2]] })
    invalida(m2, { registro: [21] })
    invalida(m2, { seps: [7, null] })
  })
})

describe('V34 · Entre dois quadrados', () => {
  const m1 = momento(34, 1)
  const m2 = momento(34, 2)
  const c1 = m1.config as unknown as Parameters<typeof visEntreFala.comeco>[0]
  const c2 = m2.config as unknown as Parameters<typeof visEntreFala.comeco>[0]

  test('os números do protótipo: 36 < 37 < 49 e 81 < 90 < 100; os cartões 5 e 6 · 6 e 7 · 7 e 8', () => {
    expect(visEntreMenor(37)).toBe(6)
    expect(visEntreMenor(90)).toBe(9)
    expect(visEntreCartoes(c1)).toEqual({ abaixo: '5 e 6', entre: '6 e 7', acima: '7 e 8' })
    expect(visEntreFala.borda(c1, 2, 3)).toBe('A borda nova pôs 5. São 9; faltam 28 para 37.')
    expect(visEntreFala.borda(c1, 3, 4)).toBe('A borda nova pôs 7. São 16; faltam 21 para 37.')
    expect(visEntreFala.borda(c1, 6, 5)).toBe('São 25; faltam 12 para 37.')
    expect(visEntreFala.borda(c2, 1, 2)).toBe('4 quadradinhos. Ainda não passou de 90.')
    expect(visEntreFala.passouBem(c1, 10)).toBe('Passou: 100 é bem mais que 37. Tire uma borda.')
    expect(visEntreFala.passouBem(c2, 15)).toBe('Passou: 225 é bem mais que 90. Tire uma borda.')
    expect(visEntreFala.parado(c1)).toBe('O quadrado já passou de 37. Agora siga o plano.')
  })

  test('M1: cresce até passar; o 7 por 7 trava e pede √36; 8 por 8 passa bem', () => {
    erro(34, 1, { lado: 1 }, m1.prompt, ['etapa-1'])
    erro(34, 1, { lado: 6 }, 'São 36; faltam 1 para 37.', ['etapa-1'])
    erro(34, 1, { lado: 8 }, 'Passou: 64 é bem mais que 37. Tire uma borda.', ['etapa-1'])
    erro(34, 1, { lado: 10 }, 'Passou: 100 é bem mais que 37. Tire uma borda.', ['etapa-1'])
    erro(
      34,
      1,
      { lado: 7 },
      '49 passou de 37. Sem a borda amarela sobra um quadrado de 36, que cabe. Qual é √36?',
      ['etapa-2'],
    )
    // Crescer e encolher a tela guia; o 1º quadrado que passa decide (de qualquer lado).
    expect(decides(m1, { lado: 3 }, { lado: 4 })).toBe(false)
    expect(decides(m1, { lado: 4 }, { lado: 10 })).toBe(false)
    expect(decides(m1, { lado: 6 }, { lado: 7 })).toBe(true)
    expect(decides(m1, { lado: 8 }, { lado: 7 })).toBe(true)
    invalida(m1, { lado: 6, registro: [6] })
    invalida(m1, { lado: 7, intervalo: 'entre' })
    invalida(m1, { lado: 16 })
    invalida(m1, { lado: 7, registro: [144] })
  })

  test('M1: 18, 7, 36, um lado de 1 a 15 e outro número têm o seu porquê (e a fila de cima)', () => {
    const lado: [number, string, boolean][] = [
      [18, '36 ÷ 2 = 18 é a metade, não a raiz. 18 × 18 = 324.', false],
      [7, '7 × 7 = 49 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.', true],
      [36, '36 é a área, todos os quadradinhos. A raiz é o lado: uma fila só.', true],
      [5, 'Com lado 5 seriam 5 × 5 = 25, não 36. Conte a fila de cima.', true],
      [12, 'Com lado 12 seriam 12 × 12 = 144, não 36. Conte a fila de cima.', true],
      [0, 'A raiz de 36 é o lado do quadrado de 36. Conte a fila de cima.', true],
      [40, 'A raiz de 36 é o lado do quadrado de 36. Conte a fila de cima.', true],
    ]
    for (const [v, fala, fila] of lado)
      erro(
        34,
        1,
        { lado: 7, registro: [v] },
        fala,
        ['lacuna', 'lacuna-0', 'etapa-2', ...(fila ? ['fila'] : [])],
        fila ? [] : ['fila'],
      )
    expect(decides(m1, { lado: 7 }, { lado: 7, registro: [6] })).toBe(true)
  })

  test('M1: depois de √36 = 6, os cartões: 5 e 6 e 7 e 8 têm o seu porquê; 6 e 7 abre a fronteira', () => {
    const lido = { lado: 7, registro: [6] }
    erro(34, 1, lido, 'Isso: 6 × 6 = 36 cabe e 7 × 7 = 49 passa. Entre quais inteiros fica √37?', [
      'etapa-3',
    ])
    erro(
      34,
      1,
      { ...lido, intervalo: 'abaixo' },
      '6 × 6 = 36 ainda é menos que 37: a raiz passa de 6.',
      ['intervalo-abaixo', 'etapa-3'],
    )
    erro(
      34,
      1,
      { ...lido, intervalo: 'acima' },
      '7 × 7 = 49 já passa de 37: a raiz fica antes de 7.',
      ['intervalo-acima', 'etapa-3'],
    )
    expect(decides(m1, lido, { ...lido, intervalo: 'abaixo' })).toBe(true)
    expect(decides(m1, { ...lido, intervalo: 'abaixo' }, { ...lido, intervalo: 'entre' })).toBe(
      true,
    )
    erro(34, 1, { ...lido, intervalo: 'entre' }, K_FRONTEIRA_PEDIDO, ['fronteira'])
  })

  test('M2: sem o “faltam”; o 10 por 10 trava e pede o menor; 10, 45, 81, 90, 8, 12 e outro; 9', () => {
    erro(34, 2, { lado: 2 }, '4 quadradinhos. Ainda não passou de 90.', ['etapa-1'])
    erro(34, 2, { lado: 15 }, 'Passou: 225 é bem mais que 90. Tire uma borda.', ['etapa-1'])
    erro(34, 2, { lado: 11 }, 'Passou: 121 é bem mais que 90. Tire uma borda.', ['etapa-1'])
    erro(34, 2, { lado: 10 }, '100 passou de 90. √90 fica entre quais inteiros? Digite o menor.', [
      'etapa-2',
    ])
    expect(decides(m2, { lado: 11 }, { lado: 10 })).toBe(true)
    const menor: [number, string, boolean][] = [
      [10, '10 × 10 = 100 já passa de 90: a raiz fica antes de 10. Esse é o maior.', true],
      [45, '90 ÷ 2 = 45 é a metade, não a raiz. 45 × 45 = 2.025.', false],
      [81, '81 é a área do 9 por 9, não o lado. Conte a fila de cima sem a borda.', false],
      [90, '90 é a quantidade de quadradinhos. A raiz é um lado.', false],
      [8, '8 × 8 = 64 cabe, mas 9 × 9 = 81 também cabe. Há um inteiro maior.', true],
      [1, '1 × 1 = 1 cabe, mas 9 × 9 = 81 também cabe. Há um inteiro maior.', true],
      [12, '12 × 12 = 144 passa bem de 90. Olhe o quadrado que passou primeiro.', false],
      [0, 'Sem a borda amarela o quadrado cabe em 90. Conte o lado dele.', true],
      [30, 'Sem a borda amarela o quadrado cabe em 90. Conte o lado dele.', true],
    ]
    for (const [v, fala, fila] of menor)
      erro(
        34,
        2,
        { lado: 10, registro: [v] },
        fala,
        ['lacuna', 'lacuna-0', 'etapa-2', ...(fila ? ['fila'] : [])],
        fila ? [] : ['fila'],
      )
    erro(34, 2, { lado: 10, registro: [9] }, K_FRONTEIRA_PEDIDO, ['fronteira'])
    // O momento 2 não escolhe o intervalo.
    invalida(m2, { lado: 10, registro: [9], intervalo: 'entre' })
    invalida(m2, { lado: 9, registro: [9] })
  })
})
