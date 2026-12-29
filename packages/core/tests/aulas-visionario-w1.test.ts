import { describe, expect, test } from 'bun:test'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import {
  VIS_POLINOMIO_CERTO,
  visInducaoFala,
  visPolinomio,
  visPolinomioFala,
  visRecorrenciaConta,
  visRecorrenciaFala,
  visRecorrenciaRecusa,
  visRecorrenciaTermos,
} from '../src/activity-games/explorador/w1'
import { W1_AULAS } from '../src/activity-games/explorador/w1-aulas'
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
  const item = W1_AULAS[aula]?.[m - 1]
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
  '8-1': { testados: [0, 3, 5, 4], registro: [8, 4, 17] },
  '8-2': { testados: [0, 4], registro: [20] },
  '9-1': {
    maquina: [
      [1, 0],
      [2, 1],
      [3, 2],
    ],
    registro: [4, 7, 11],
  },
  '9-2': { registro: [5, 9, 14] },
  '10-1': { camadas: [1, 3, 0, 5, 6, 2, 4], registro: [49] },
  '10-2': { camada: true, fechou: true, registro: [25] },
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
      casosQueNaoTestam: Readonly<Record<number, string>>
      caso: number
      falaCaso: string
      pergunta: string
      errados: Readonly<Record<number, string>>
      certa: number
      festa: string
    }>
  >
> = {
  '8-1': {
    prever: 'O resto por x − 2 vai ser um número ou vai ter x?',
    opcoes: ['Um número', 'Vai ter x'],
    previsao: 0,
    afirmacao: 'Para achar o resto, troque x pelo número do divisor.',
    casosQueNaoTestam: {
      0: 'Por x − 3: resto P(3) = 27 + 6 + 5 = 38. Este caso só confirma.',
      2: '17 ÷ 5 é conta de números, sem x: nem testa a afirmação.',
    },
    caso: 1,
    falaCaso: 'x + 2 zera em −2: o resto é P(−2) = −7, não P(2) = 17. A afirmação cai!',
    pergunta: 'Quando trocar x pelo número do divisor dá o resto?',
    errados: {
      1: 'Em x + 2 o 2 é positivo, e o resto é P(−2) = −7, não 17.',
      2: 'x³ + 2x + 5 só tem coeficientes positivos e, por x + 2, o resto é −7.',
    },
    certa: 0,
    festa: 'Isso! O resto é P(2) = 8 + 4 + 5 = 17.',
  },
  '8-2': {
    prever: 'Agora 2x vira 4x e o 5 vira 4. O resto aumenta ou diminui?',
    opcoes: ['Aumenta', 'Diminui', 'Fica igual'],
    previsao: 0,
    afirmacao: 'Se P(2) = Q(2), então P e Q são o mesmo polinômio.',
    casosQueNaoTestam: {
      0: 'x + 3 e 3 + x são o mesmo polinômio em outra ordem. Este caso só confirma.',
      1: 'Em x = 2 dão 4 e 8: os valores já diferem. Nem testa a afirmação.',
    },
    caso: 2,
    falaCaso: 'Os dois dão 20 em x = 2, mas em x = 0 dão 4 e 20. A afirmação cai!',
    pergunta: 'Quando valores iguais garantem o mesmo polinômio?',
    errados: {
      0: '20 é o resto por x − 2, e x³ + 4x + 4 não é o número 20.',
      2: 'x³ + 4x + 4 e 20 têm termo constante e são diferentes.',
    },
    certa: 1,
    festa: 'O resto é P(2) = 8 + 8 + 4 = 20, sem fazer a divisão.',
  },
  '9-1': {
    prever: 'Com a₁ = 1 e a₂ = 3, o a₅ vai passar de 10?',
    opcoes: ['Passa de 10', 'Não passa'],
    previsao: 0,
    afirmacao: 'Se a sequência só cresce, ela cresce sempre do mesmo tanto.',
    casosQueNaoTestam: {
      1: 'Diferenças: 3, 3, 3. É uma PA: este caso só confirma.',
      2: '9, 7, 5, 3 diminui, não cresce: nem testa a afirmação.',
    },
    caso: 0,
    falaCaso: 'Diferenças: 2, 1, 3, 4. Cresce, mas não do mesmo tanto. A afirmação cai!',
    pergunta: 'Para a diferença ser sempre a mesma, o que precisa valer?',
    errados: {
      0: '1 e 3 são ímpares, e as diferenças foram 2, 1, 3, 4.',
      1: '1, 3, 4, 7, 11 sobe a cada passo, e as diferenças variam.',
    },
    certa: 2,
    festa: 'Isso! a₃ = 4, a₄ = 7 e a₅ = 11.',
  },
  '9-2': {
    prever: 'Agora a₂ = 4 em vez de 3. Quanto o a₅ muda?',
    opcoes: ['Sobe 1', 'Sobe 3', 'Fica igual'],
    previsao: 1,
    afirmacao: 'Com a regra e o a₁, a sequência fica toda decidida.',
    casosQueNaoTestam: {
      0: 'A PA usa só o termo anterior: 1, 4, 7, 10… Este caso só confirma.',
      2: 'Mesmos a₁ e a₂: dá 1, 4, 5, 9, 14 de novo. Este caso só confirma.',
    },
    caso: 1,
    falaCaso: 'Mesmo a₁, mesma regra, e o a₅ dá 11 ou 14. A afirmação cai!',
    pergunta: 'Para a regra dos dois anteriores fixar tudo, o que é preciso?',
    errados: {
      1: 'Com a₁ = 1, as duas sequências crescem e dão a₅ = 11 e 14.',
      2: 'a₅ = 14 vem de a₁ = 1, a₂ = 4 e também de a₁ = 4, a₂ = 2.',
    },
    certa: 0,
    festa: 'a₅ = 14: a sequência é 1, 4, 5, 9, 14.',
  },
  '10-1': {
    prever: 'Somando os 7 primeiros ímpares, o total passa de 40?',
    opcoes: ['Passa de 40', 'Não passa'],
    previsao: 0,
    afirmacao: 'Se vale para n = 1 até 5, então vale para todo n.',
    casosQueNaoTestam: {
      0: 'Dá 36 = 6²: o padrão segue. Este caso só confirma.',
      2: 'Em n = 1: 1 ≠ 2. Não vale nem no começo: nem testa a afirmação.',
    },
    caso: 1,
    falaCaso: 'Dobram até n = 5: 1, 2, 4, 8, 16. Com 6 pontos, 31, não 32. A afirmação cai!',
    pergunta: 'O que faz "vale nos primeiros" virar "vale para todo n"?',
    errados: {
      1: 'As regiões passaram até n = 5 e falharam em n = 6.',
      2: '1, 2, 4, 8, 16 é um padrão claro e falha em n = 6.',
    },
    certa: 0,
    festa: 'Isso! 1 + 3 + 5 + 7 + 9 + 11 + 13 = 49 = 7².',
  },
  '10-2': {
    prever: 'Do quadrado 4 × 4 para o 5 × 5, quantos quadradinhos entram?',
    opcoes: ['8', '9', '5'],
    previsao: 1,
    afirmacao: 'Se o passo de k para k + 1 funciona, a fórmula vale.',
    casosQueNaoTestam: {
      1: 'Aqui há o passo e a base, 1 = 1². Este caso só confirma.',
      2: 'Aqui só há a base, sem o passo: nem testa a afirmação.',
    },
    caso: 0,
    falaCaso:
      'O passo fecha: k² + 1 + 2k + 1 = (k + 1)² + 1. Mas em n = 1, 1 ≠ 2. A afirmação cai!',
    pergunta: 'Para a indução provar a fórmula, o que mais é preciso?',
    errados: {
      0: 'Com k = 4, o passo de n² + 1 também fecha, e a fórmula é falsa.',
      1: 'Partir do que se quer provar é usar a conclusão como premissa.',
    },
    certa: 2,
    festa: 'k² + 2k + 1 = (k + 1)². Com k = 4: 16 + 9 = 25 = 5².',
  },
}

const AULAS: Readonly<
  Record<number, Readonly<{ mechanic: string; tema: string; planos: readonly string[][] }>>
> = {
  8: {
    mechanic: 'aula_vis_polinomio',
    tema: '#1b5cf3',
    planos: [
      ['Zerar o divisor', 'Somar as parcelas', 'Ler o resto'],
      ['Zerar o divisor', 'Calcular P(2)', 'Ler o resto'],
    ],
  },
  9: {
    mechanic: 'aula_vis_recorrencia',
    tema: '#0b7a3e',
    planos: [
      ['Gerar o a₃', 'Gerar o a₄', 'Gerar o a₅'],
      ['Gerar o a₃', 'Gerar o a₄', 'Gerar o a₅'],
    ],
  },
  10: {
    mechanic: 'aula_vis_inducao',
    tema: '#0b7a3e',
    planos: [
      ['Camada nova em L', 'Até o lado 7', 'Somar tudo'],
      ['Camada nova', 'Fechar o quadrado', 'Conferir com k = 4'],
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
) => {
  const result = check(momento(aula, m), comPrevisao(aula, m, patch))
  expect(result.result).toBe('not_yet')
  expect(result.feedback).toBe(feedback)
  for (const mark of marks) expect(result.marks ?? []).toContain(mark)
}

describe('aulas do Visionário, grupo w1 (V08, V09, V10)', () => {
  test('as três aulas têm os dois momentos, com o plano, o tema e o passo do Visionário', () => {
    expect(
      Object.keys(W1_AULAS)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([8, 9, 10])
    for (const [aula, { mechanic, tema, planos }] of Object.entries(AULAS)) {
      const pair = W1_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_VISIONARIO_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = cfg(item)
        const passo = PASSO[`${aula}-${index + 1}`]
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(tema)
        expect(config.plano).toEqual(planos[index] ?? [])
        // Nem o “Por quê?” do Inventor nem a revisão do Arquiteto: o Visionário testa a fronteira.
        expect(config.porque).toBeUndefined()
        expect(config.revisao).toBeUndefined()
        expect(sol(item).porque).toBeUndefined()
        expect(sol(item).revisao).toBeUndefined()
        expect(config.previsao.pergunta).toBe(passo?.prever ?? '')
        expect(config.previsao.opcoes).toEqual(passo?.opcoes ?? [])
        expect(config.fronteira.afirmacao).toBe(passo?.afirmacao ?? '')
        expect(config.fronteira.pedido).toBeUndefined()
        expect(config.fronteira.pergunta).toBe(passo?.pergunta ?? '')
        expect(sol(item).previsao).toBe(passo?.previsao ?? -1)
        expect(sol(item).fronteira.caso).toBe(passo?.caso ?? -1)
        expect(sol(item).fronteira.certa).toBe(passo?.certa ?? -1)
        expect(sol(item).explanation).toBe(passo?.festa ?? '')
        expect(sol(item).fronteira.falas[sol(item).fronteira.certa]).toBe(passo?.festa ?? '')
        expect(item.hints).toHaveLength(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
      }
    }
  })

  test('cada momento: válido, pede a previsão, depois a fronteira; casos, condições e a festa', () => {
    for (const [aula, pair] of Object.entries(W1_AULAS))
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
        expect(check(item, { previsao: 0, fronteiraCaso: passo.caso }).result).toBe('not_yet')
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
          'termos',
          'resto',
          'total',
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
      { ...c(8, 1), linear: 1 },
      { ...c(8, 1), constante: 0 },
      { ...c(9, 1), a1: 0 },
      { ...c(10, 1), cartoes: [1, 3, 5, 7, 9, 11, 15] },
      { ...c(10, 1), cartoes: [1, 3] },
      { ...c(10, 1), k: 4 },
      { ...c(10, 2), k: undefined },
      { ...c(10, 2), cartoes: [1, 3, 5] },
      { ...c(8, 2), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(8, 1), { resto: 18 }],
      [momento(8, 1), { registro: [{ certo: 8 }, { certo: 4 }] }],
      [momento(8, 2), { registro: [{ certo: 17 }] }],
      [momento(9, 1), { termos: [1, 3, 4, 7, 12] }],
      [momento(9, 2), { registro: [{ certo: 5 }, { certo: 9 }, { certo: 15 }] }],
      [momento(10, 1), { total: 36 }],
      [momento(10, 2), { registro: [{ certo: 16 }] }],
      [momento(10, 2), { fronteira: undefined }],
      [momento(9, 1), { previsao: undefined }],
    ]
    for (const [item, patch] of erros)
      expect(
        faiscaGameSolutionIssue(
          FaiscaGameConfigSchema.parse(item.config),
          FaiscaGameSolutionSchema.parse({ ...item.solution, ...patch }),
        ),
      ).not.toBeNull()
    // Uma aula tem a fronteira, nunca o porquê junto.
    const comPorque = {
      ...momento(8, 1).config,
      porque: { pergunta: 'Por quê?', itens: ['a', 'b', 'c'] },
    }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(comPorque),
        FaiscaGameSolutionSchema.parse({
          ...momento(8, 1).solution,
          porque: { certo: 0, falas: ['a', 'b', 'c'] },
        }),
      ),
    ).not.toBeNull()
  })
})

describe('V08 · Valor e resto', () => {
  const m1 = momento(8, 1)
  const m2 = momento(8, 2)
  const c1 = m1.config as Parameters<typeof visPolinomioFala.comeco>[0]

  test('as parcelas e os x que não zeram o divisor (a tela os recusa sozinha)', () => {
    expect(visPolinomio(c1)).toEqual({ cubo: 8, parcela: 4, resto: 17 })
    expect(visPolinomio(m2.config as typeof c1)).toEqual({ cubo: 8, parcela: 8, resto: 20 })
    expect(VIS_POLINOMIO_CERTO).toBe(4)
    expect(visPolinomioFala.x(0)).toBe(
      'Em x = −2, x − 2 vale −4: a parcela com Q não some. O sinal engana.',
    )
    expect(visPolinomioFala.x(3)).toBe(
      'Em x = 1, x − 2 vale −1: a parcela com Q não some. P(1) só soma os coeficientes.',
    )
    expect(visPolinomioFala.x(5)).toBe('Em x = 3, x − 2 vale 1: a parcela com Q não some.')
    expect(visPolinomioFala.x(1)).toBe('Em x = −1, x − 2 vale −3: a parcela com Q não some.')
    expect(visPolinomioFala.jaCerto(true)).toBe('O x já está certo. Agora use o teclado.')
  })

  test('M1: os x errados não decidem; x = 2 decide e abre o registro das parcelas', () => {
    expect(decides(m1, {}, { testados: [0] })).toBe(false)
    expect(decides(m1, { testados: [0] }, { testados: [0, 4] })).toBe(true)
    erro(8, 1, { testados: [0] }, visPolinomioFala.x(0), ['etapa-1', 'x-0'])
    erro(8, 1, { testados: [0, 3] }, visPolinomioFala.x(3), ['etapa-1', 'x-3'])
    erro(8, 1, { testados: [0, 4] }, 'Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?', [
      'etapa-2',
    ])
    invalida(m1, { testados: [4, 0] })
    invalida(m1, { testados: [0], registro: [8] })
    invalida(m1, { testados: [6] })
  })

  test('M1: “2³ + 2 · 2 + 5 = ☐ + ☐ + 5 = ☐☐”: os erros têm o seu porquê', () => {
    const x = { testados: [4] }
    const cubo: [number, string][] = [
      [6, '2³ não é 3 · 2: são três fatores 2 multiplicados.'],
      [5, '2³ não é 2 + 3: são três fatores 2 multiplicados.'],
      [9, '2³ é 2 · 2 · 2.'],
    ]
    for (const [v, fala] of cubo)
      erro(8, 1, { ...x, registro: [v] }, fala, ['lacuna', 'lacuna-0', 'etapa-2'])
    erro(8, 1, { ...x, registro: [8] }, 'Isso: 2³ = 8. E a parcela 2x, com x = 2?', ['etapa-2'])
    erro(8, 1, { ...x, registro: [8, 22] }, '2x é 2 vezes x, não o número 22.', ['lacuna-1'])
    erro(8, 1, { ...x, registro: [8, 3] }, '2x com x = 2 é 2 vezes 2.', ['lacuna-1'])
    erro(8, 1, { ...x, registro: [8, 4] }, 'Isso. Agora some as três parcelas.', ['etapa-2'])
    const soma: [number, string][] = [
      [12, 'Faltou o 5: o termo constante também entra.'],
      [13, 'Faltou a parcela 2 · 2: são três parcelas.'],
      [9, 'Faltou a parcela 2³: são três parcelas.'],
      [18, 'Some as três parcelas do registro: 8, 4 e 5.'],
    ]
    for (const [v, fala] of soma) erro(8, 1, { ...x, registro: [8, 4, v] }, fala, ['lacuna-2'])
    expect(decides(m1, { ...x, registro: [8, 4] }, { ...x, registro: [8, 4, 17] })).toBe(true)
    invalida(m1, { ...x, registro: [8, null, 17] })
    invalida(m1, { ...x, registro: [123] })
  })

  test('M2: sem as parcelas; x = 2 pede o resto direto; 9, 17, 18, 16 e 12 têm o seu porquê', () => {
    erro(8, 2, {}, 'Agora x³ + 4x + 4 por x − 2, sem as parcelas. Ache o x e o resto.', ['etapa-1'])
    erro(8, 2, { testados: [0] }, visPolinomioFala.x(0), ['etapa-1'])
    erro(
      8,
      2,
      { testados: [0, 4] },
      'Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.',
      ['etapa-2'],
    )
    const resto: [number, string][] = [
      [9, '9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.'],
      [17, '17 era o resto de x³ + 2x + 5. Aqui as parcelas mudaram.'],
      [18, '2³ não é 3 · 2: são três fatores 2 multiplicados.'],
      [16, 'Confira as três parcelas em x = 2: x³, 4x e o 4 do fim.'],
      [12, 'Confira as três parcelas em x = 2: x³, 4x e o 4 do fim.'],
      [30, 'Troque x por 2 em cada parcela de x³ + 4x + 4 e some.'],
    ]
    for (const [v, fala] of resto)
      erro(8, 2, { testados: [4], registro: [v] }, fala, ['lacuna-0', 'etapa-2'])
    invalida(m2, { testados: [4], registro: [20, 20] })
  })
})

describe('V09 · A máquina do próximo termo', () => {
  const m1 = momento(9, 1)
  const m2 = momento(9, 2)
  const c1 = m1.config as Parameters<typeof visRecorrenciaFala.comeco>[0]
  const c2 = m2.config as Parameters<typeof visRecorrenciaFala.comeco>[0]

  test('os termos e o que a máquina recusa (a tela recusa sozinha)', () => {
    expect(visRecorrenciaTermos(c1)).toEqual([1, 3, 4, 7, 11])
    expect(visRecorrenciaTermos(c2)).toEqual([1, 4, 5, 9, 14])
    expect(visRecorrenciaRecusa(1, 2, 1)).toBe(
      'O a₂ já está na máquina. Somar o último com ele mesmo não é a regra: são dois termos.',
    )
    expect(visRecorrenciaRecusa(0, 3, null)).toBe(
      'Pulou um passo: o a₁ não fica logo antes do a₄. A regra usa os dois vizinhos de trás.',
    )
    expect(visRecorrenciaRecusa(0, 2, 1)).toBeNull()
    expect(visRecorrenciaRecusa(2, 2, null)).toBe(visRecorrenciaFala.naoGerado)
    expect(visRecorrenciaFala.cheia(2)).toBe(
      'A máquina tem os dois. Quanto dá o a₃? Use o teclado.',
    )
    expect(visRecorrenciaFala.teclado(2)).toBe('Use o teclado: digite o a₃.')
    // As contas do momento 2 que a tela mostra (os termos usados ficam vermelhos).
    expect(visRecorrenciaConta(c2, 2, 8)).toEqual({ usados: [1], conta: '4 + 4 = 8' })
    expect(visRecorrenciaConta(c2, 3, 6)).toEqual({ usados: [2, 0], conta: '5 + 1 = 6' })
    expect(visRecorrenciaConta(c2, 4, 13)).toEqual({ usados: [3, 1], conta: '9 + 4 = 13' })
    expect(visRecorrenciaConta(c2, 4, 4)).toEqual({ usados: [3, 2], conta: '9 − 5 = 4' })
    expect(visRecorrenciaConta(c2, 4, 20)).toBeNull()
  })

  test('M1: a 1ª entrada não decide; a máquina cheia decide e pede a saída', () => {
    expect(decides(m1, {}, { maquina: [[1, null]] })).toBe(false)
    expect(decides(m1, { maquina: [[1, null]] }, { maquina: [[1, 0]] })).toBe(true)
    erro(9, 1, { maquina: [[1, null]] }, visRecorrenciaFala.comeco(c1), ['etapa-1'])
    erro(9, 1, { maquina: [[1, 0]] }, 'A máquina tem os dois. Quanto dá o a₃? Use o teclado.', [
      'etapa-1',
    ])
    invalida(m1, { maquina: [[1, 1]] })
    invalida(m1, { maquina: [[1, 2]] })
    invalida(m1, { maquina: [[1, null]], registro: [4] })
    invalida(m1, {
      maquina: [
        [1, 0],
        [0, 2],
      ],
      registro: [4],
    })
    invalida(m1, {
      maquina: [
        [1, 0],
        [2, 1],
      ],
    })
  })

  test('M1: a saída da máquina: subtrair e juntar os algarismos têm o seu porquê', () => {
    const a3 = { maquina: [[1, 0]] }
    erro(9, 1, { ...a3, registro: [2] }, 'A máquina soma, não subtrai.', ['lacuna-0', 'etapa-1'])
    erro(9, 1, { ...a3, registro: [31] }, '31 junta os algarismos. A máquina soma os dois.')
    erro(9, 1, { ...a3, registro: [13] }, '13 junta os algarismos. A máquina soma os dois.')
    erro(9, 1, { ...a3, registro: [5] }, 'Some as duas entradas da máquina: 1 + 3.')
    erro(
      9,
      1,
      { ...a3, registro: [4] },
      'Isso: a₃ = 4. Agora o a₄: quais dois termos vão para a máquina?',
      ['etapa-2'],
    )
    const a4 = {
      maquina: [
        [1, 0],
        [2, 1],
      ],
      registro: [4],
    }
    expect(decides(m1, { ...a4, maquina: [[1, 0]] }, a4)).toBe(true)
    erro(9, 1, a4, visRecorrenciaFala.cheia(3), ['etapa-2'])
    erro(9, 1, { ...a4, registro: [4, 8] }, 'Some as duas entradas da máquina: 3 + 4.', [
      'lacuna-1',
      'etapa-2',
    ])
    erro(9, 1, { ...a4, registro: [4, 1] }, 'A máquina soma, não subtrai.')
    erro(
      9,
      1,
      { ...a4, registro: [4, 7] },
      'Isso: a₄ = 7. Agora o a₅: quais dois termos vão para a máquina?',
      ['etapa-3'],
    )
  })

  test('M2: sem a máquina; cada termo errado mostra a conta que usou', () => {
    erro(9, 2, {}, 'Agora a₁ = 1 e a₂ = 4, sem as entradas da máquina. Digite a₃, a₄ e a₅.', [
      'etapa-1',
    ])
    erro(
      9,
      2,
      { registro: [8] },
      '8 = 4 + 4: somou o último com ele mesmo. A regra soma os dois anteriores.',
      ['lacuna-0', 'etapa-1'],
    )
    erro(9, 2, { registro: [5] }, 'Isso: a₃ = 5. E o a₄?', ['etapa-2'])
    erro(
      9,
      2,
      { registro: [5, 6] },
      '6 = 5 + 1: pulou o a₂. Use os dois termos logo antes do a₄.',
      ['lacuna-1', 'etapa-2'],
    )
    erro(9, 2, { registro: [5, 9] }, 'Isso: a₄ = 9. E o a₅?', ['etapa-3'])
    const a5: [number, string][] = [
      [13, '13 = 9 + 4: pulou o a₃. Use os dois termos logo antes do a₅.'],
      [18, '18 = 9 + 9: somou o último com ele mesmo. A regra soma os dois anteriores.'],
      [4, '4 = 9 − 5: a regra soma, não subtrai.'],
      [20, 'Some os dois termos logo antes do a₅.'],
    ]
    for (const [v, fala] of a5) erro(9, 2, { registro: [5, 9, v] }, fala, ['lacuna-2', 'etapa-3'])
    expect(decides(m2, { registro: [5] }, { registro: [5, 9] })).toBe(true)
    invalida(m2, { maquina: [[1, 0]] })
    invalida(m2, { registro: [5, null, 14] })
  })
})

describe('V10 · O quadrado por camadas', () => {
  const m1 = momento(10, 1)
  const m2 = momento(10, 2)
  const c1 = m1.config as Parameters<typeof visInducaoFala.comeco>[0]

  test('as falas das camadas e dos cartões do passo (a tela as diz sozinha)', () => {
    expect(visInducaoFala.errada(5, 0)).toBe(
      'A camada 5 tem braços de 3: deixa um buraco no canto. Comece pelo menor.',
    )
    expect(visInducaoFala.errada(13, 2)).toBe(
      'A camada 13 tem braços de 7: deixa um buraco entre ela e o quadrado 2 × 2.',
    )
    expect(visInducaoFala.errada(5, 4)).toBe(
      'A camada 5 tem braços de 3: cai em cima da parte antiga. O 4 × 4 pede uma borda maior.',
    )
    expect(visInducaoFala.cabe(1)).toBe(
      'Isso: a camada 1 é o começo. Qual camada abraça este quadrado?',
    )
    expect(visInducaoFala.cabe(3)).toBe(
      'Isso: lado 3. A parte antiga ficou verde; qual é a próxima camada?',
    )
    expect(visInducaoFala.camada(4, 0)).toBe(
      '2k = 8 cobre os dois braços de 4, mas o canto fica vazio.',
    )
    expect(visInducaoFala.camada(4, 2)).toBe(
      'k + 1 = 5 cobre um lado só: o outro braço fica vazio.',
    )
    expect(visInducaoFala.fecho(4, 1)).toBe(
      'k² + 1 só junta 1 quadradinho. Com k = 4 dá 17, e o desenho tem 16 + 9.',
    )
    expect(visInducaoFala.fecho(4, 2)).toBe(
      '(2k + 1)² é um quadrado de lado 2k + 1 = 9. O desenho tem lado k + 1.',
    )
  })

  test('M1: as camadas na ordem; a 7ª decide e abre o registro da soma', () => {
    expect(decides(m1, {}, { camadas: [1] })).toBe(false)
    const seis = [1, 3, 0, 5, 6, 2]
    expect(decides(m1, { camadas: seis }, { camadas: [...seis, 4] })).toBe(true)
    erro(10, 1, {}, visInducaoFala.comeco(c1), ['etapa-1'])
    erro(10, 1, { camadas: [1] }, visInducaoFala.cabe(1), ['etapa-2'])
    erro(10, 1, { camadas: [1, 3] }, visInducaoFala.cabe(2), ['etapa-2'])
    erro(
      10,
      1,
      { camadas: [...seis, 4] },
      'Lado 7! Quantos quadradinhos somam as 7 camadas? Use o teclado.',
      ['etapa-3'],
    )
    invalida(m1, { camadas: [0] })
    invalida(m1, { camadas: [1, 0] })
    invalida(m1, { camadas: [1, 3], registro: [4] })
    invalida(m1, { camada: true })
  })

  test('M1: “1 + 3 + … + 13 = ☐☐”: 14, 13, 36 e 64 têm o seu porquê', () => {
    const pronto = { camadas: [1, 3, 0, 5, 6, 2, 4] }
    const soma: [number, string][] = [
      [14, '14 = 7 + 7 só conta dois lados. O quadrado tem 7 linhas de 7.'],
      [13, '13 é só a última camada. Some todas, ou conte o quadrado.'],
      [36, '36 é o quadrado 6 × 6: falta a camada 13.'],
      [64, '64 é 8 × 8, mas o quadrado tem lado 7.'],
      [48, 'Conte os quadradinhos do quadrado: são 7 linhas iguais.'],
    ]
    for (const [v, fala] of soma)
      erro(10, 1, { ...pronto, registro: [v] }, fala, ['lacuna-0', 'etapa-3'])
  })

  test('M2: a camada nova e o fecho decidem; “16 + 9 = ☐☐”: 24, 81 e 17 têm o seu porquê', () => {
    expect(decides(m2, {}, { camada: true })).toBe(true)
    expect(decides(m2, { camada: true }, { camada: true, fechou: true })).toBe(true)
    erro(10, 2, {}, 'O quadrado antigo tem lado k = 4. Qual camada leva ao lado k + 1?', [
      'etapa-1',
    ])
    erro(10, 2, { camada: true }, visInducaoFala.camadaCerta, ['etapa-2'])
    erro(
      10,
      2,
      { camada: true, fechou: true },
      'k² + 2k + 1 = (k + 1)². Confira com k = 4: quanto dá 16 + 9?',
      ['etapa-3'],
    )
    const conf: [number, string][] = [
      [24, '16 + 8 esquece o canto: a camada tem 9.'],
      [81, '81 é (2k + 1)² = 9 × 9, não o quadrado novo.'],
      [17, '17 = 16 + 1: a camada nova tem 9 quadradinhos, não 1.'],
      [26, 'Some os 16 da parte antiga com os 9 da camada nova.'],
    ]
    for (const [v, fala] of conf)
      erro(10, 2, { camada: true, fechou: true, registro: [v] }, fala, ['lacuna-0', 'etapa-3'])
    invalida(m2, { fechou: true })
    invalida(m2, { camada: true, registro: [25] })
    invalida(m2, { camadas: [1] })
  })
})
