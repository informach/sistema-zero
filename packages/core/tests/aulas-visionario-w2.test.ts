import { describe, expect, test } from 'bun:test'
import { AULAS_VISIONARIO_BASE } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import { isAulaExploradorMechanic } from '../src/activity-games/explorador'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import {
  VIS_RETA_TMAX,
  visFuncionalEscolha,
  visFuncionalFala,
  visFuncionalPasso,
  visFuncionalTabela,
  visRetaFala,
  visTrig,
  visTrigCabe,
  visTrigFala,
} from '../src/activity-games/explorador/w2'
import { W2_AULAS } from '../src/activity-games/explorador/w2-aulas'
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
  const item = W2_AULAS[aula]?.[m - 1]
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
  '19-1': { num: 0, den: 2, registro: [25, 3, 5] },
  '19-2': { registro: [4, 16] },
  '24-1': {
    escolhas: [
      { x: 1, y: 1, valor: 12 },
      { x: 2, y: 1, valor: 18 },
      { x: 3, y: 2, valor: 30 },
    ],
  },
  '24-2': {
    escolhas: [
      { x: 1, y: 1, valor: 14 },
      { x: 2, y: 2, valor: 28 },
    ],
  },
  '25-1': { registro: [6, 6], t: 6 },
  '25-2': { registro: [4], t: 4 },
}

/**
 * O passo do Visionário de cada momento, como no protótipo (`PREVER` e `FRONTEIRA`): a pergunta
 * da previsão, as opções e a que acontece; a afirmação; os casos que não testam com a fala exata;
 * o caso certo e a fala dele; as condições erradas com o porquê exato; a certa e a festa.
 */
const PASSO: Readonly<
  Record<
    string,
    Readonly<{
      prever: string
      opcoes: readonly string[]
      previsao: number
      afirmacao: string
      casos: Readonly<Record<number, string>>
      caso: number
      falaCaso: string
      pergunta: string
      errados: Readonly<Record<number, string>>
      certa: number
      festa: string
      tema: string
      plano: readonly string[]
      prompt: string
    }>
  >
> = {
  '19-1': {
    prever: 'O seno do ângulo oposto ao 15 vai dar mais ou menos que 1/2?',
    opcoes: ['Mais que 1/2', 'Menos que 1/2'],
    previsao: 0,
    afirmacao: 'Neste triângulo 15, 20, 25, todo ângulo agudo tem seno 15/25.',
    casos: {
      1: 'Oposto ao 15: sen = 15/25. É o que já fizemos: só confirma.',
      2: '30, 40, 50 é outro triângulo: nem testa a afirmação.',
    },
    caso: 0,
    falaCaso: 'Oposto ao 20: sen = 20/25 = 4/5, não 15/25. A afirmação cai!',
    pergunta: 'Para o seno ser 15/25, o que precisa valer?',
    errados: {
      0: 'Ele é retângulo, e o ângulo oposto ao 20 tem seno 20/25.',
      1: '15, 20 e 25 são múltiplos de 5, e o oposto ao 20 dá 20/25.',
    },
    certa: 2,
    festa: 'Isso! sen θ = 15/25 = 3/5.',
    tema: '#b5470a',
    plano: ['A hipotenusa', 'Oposto e hipotenusa', 'Simplificar'],
    prompt: 'Catetos 15 e 20. Qual é o seno de θ, o ângulo oposto ao 15? Primeiro, a hipotenusa.',
  },
  '19-2': {
    prever: 'Agora sem ângulo reto: lados 8 e 8 com 30°. A área dá 8 × 8 ÷ 2 = 32?',
    opcoes: ['Dá 32', 'Dá menos que 32', 'Dá mais que 32'],
    previsao: 1,
    afirmacao: 'Quanto maior o ângulo entre os lados 8 e 8, maior a área.',
    casos: {
      0: 'Aqui muda um lado, não o ângulo: nem testa a afirmação.',
      1: 'Com 90°, a altura é 8 e a área 32, maior que 16. Só confirma.',
    },
    caso: 2,
    falaCaso: 'Com 150°, a altura volta a ser 4: área 16, menor que 32. A afirmação cai!',
    pergunta: 'Quando aumentar o ângulo aumenta mesmo a área?',
    errados: {
      1: '8 e 8 são iguais, e de 90° para 150° a área cai de 32 para 16.',
      2: 'De 90° para 120° também é +30°, e a altura cai de 8 para quase 6,9.',
    },
    certa: 0,
    festa: 'Área 16: a altura é 8 · sen 30° = 4, e 8 × 4 ÷ 2 = 16.',
    tema: '#b5470a',
    plano: ['A altura', 'A área'],
    prompt: 'Lados 8 e 8 com 30° entre eles. Qual é a área? Comece pela altura.',
  },
  '24-1': {
    prever: 'f(1) = 6. Quanto você acha que vale f(5)?',
    opcoes: ['6 + 5 = 11', '5 × 6 = 30', 'Não dá para saber'],
    previsao: 1,
    afirmacao: 'Se f(1) = 6, então f(5) = 30.',
    casos: {
      0: 'Em 2x, f(1) = 2, não 6: nem testa a afirmação.',
      2: '6x tem f(1) = 6 e f(5) = 30. Este caso só confirma.',
    },
    caso: 1,
    falaCaso: 'x + 5 tem f(1) = 6, mas f(5) = 10. E f(1 + 1) = 7, não 12. A afirmação cai!',
    pergunta: 'Para a afirmação valer, o que f precisa cumprir?',
    errados: {
      0: 'x + 5 é uma reta com f(1) = 6, e f(5) = 10.',
      1: 'Em x + 5, f(5) = 10 é maior que 6 e não é 30.',
    },
    certa: 2,
    festa: 'Isso! f(5) = 30: cada escolha somou saídas que a tabela já tinha.',
    tema: '#0b6e8a',
    plano: ['Escolher x e y', 'Registrar o novo', 'Chegar a f(5)'],
    prompt: 'f(x + y) = f(x) + f(y) e f(1) = 6. Escolha x e y para revelar f(5).',
  },
  '24-2': {
    prever: 'Agora f(1) vira 7 e o alvo é f(4). Como fica f(4)?',
    opcoes: ['4 × 7 = 28', '7 + 4 = 11', '4 × 6 = 24'],
    previsao: 0,
    afirmacao: 'Toda escolha de x e y revela um valor novo de f.',
    casos: {
      1: 'f(2 + 2) = 14 + 14 revela f(4) = 28. Este caso só confirma.',
      2: 'f(3 + 1) = 21 + 7 = 28 também revela f(4). Só confirma.',
    },
    caso: 0,
    falaCaso: 'f(0 + 4) = f(0) + f(4) só repete f(4): nada novo. A afirmação cai!',
    pergunta: 'Quando uma escolha revela mesmo um valor novo?',
    errados: {
      1: '0 e 4 são diferentes, e f(0 + 4) só repete f(4).',
      2: '0 + 4 = 4 cabe na tabela e não revela nada.',
    },
    certa: 0,
    festa: 'f(4) = 28: as escolhas certas revelaram a regra, 4 × 7.',
    tema: '#0b6e8a',
    plano: ['Escolher x e y', 'Chegar a f(4)'],
    prompt: 'Agora f(1) = 7. Escolha x e y até revelar f(4).',
  },
  '25-1': {
    prever: 'O t que leva P ao plano x + y + z = 36 é:',
    opcoes: ['t = 36', 'Menor que 36', 'Maior que 36'],
    previsao: 1,
    afirmacao: 'Toda reta t·v encontra o plano x + y + z = 36 em um ponto.',
    casos: {
      0: 't + 2t + 3t = 6t = 36 dá t = 6. É o que fizemos: só confirma.',
      1: 'Com v = (0, 0, 0), P fica parado: não é reta. Nem testa a afirmação.',
    },
    caso: 2,
    falaCaso: 't − t + 0 = 0 para todo t: nunca chega a 36. A afirmação cai!',
    pergunta: 'Quando a reta t·v encontra o plano em um ponto?',
    errados: {
      0: '(1, −1, 0) não é nulo, e t − t + 0 = 0 nunca chega a 36.',
      1: '(1, −2, 1) não tem zero, e t − 2t + t = 0 nunca chega a 36.',
    },
    certa: 2,
    festa: 'Isso! t = 6: P = (6, 12, 18) e 6 + 12 + 18 = 36.',
    tema: '#a51957',
    plano: ['Substituir', 'Achar t', 'Conferir no desenho'],
    prompt: 'P anda na reta t(1, 2, 3). Qual t põe P no plano x + y + z = 36? Substitua primeiro.',
  },
  '25-2': {
    prever: 'Agora o plano é x + y + z = 24. O t fica:',
    opcoes: ['Menor que 6', 'Igual a 6', 'Maior que 6'],
    previsao: 0,
    afirmacao: 'Dobrar o número do plano (24 → 48) sempre dobra o t.',
    casos: {
      0: '2x + 2y + 2z = 48 é o mesmo plano x + y + z = 24: nem testa.',
      2: '6t = 48 dá t = 8, o dobro de 4. Este caso só confirma.',
    },
    caso: 1,
    falaCaso: 'Aqui x + y + z = 6 + 6t: 24 dá t = 3 e 48 dá t = 7. A afirmação cai!',
    pergunta: 'Quando dobrar o número do plano dobra o t?',
    errados: {
      0: '(6, 0, 0) + t(1, 2, 3) tem essa direção, e t vai de 3 para 7.',
      2: 'Em (6, 0, 0) + t(1, 2, 3), t = 3 e t = 7 são inteiros, e 7 não é o dobro.',
    },
    certa: 1,
    festa: 'Com t = 4, P = (4, 8, 12) e 4 + 8 + 12 = 24: P está no plano.',
    tema: '#a51957',
    plano: ['Achar t', 'Conferir no desenho'],
    prompt: 'Agora o plano é x + y + z = 24. Qual t põe P nele?',
  },
}

const MECANICA: Readonly<Record<number, string>> = {
  19: 'aula_vis_trigonometria',
  24: 'aula_vis_funcional',
  25: 'aula_vis_reta3d',
}

/** Com a previsão feita: o brinquedo do momento. */
const comPrevisao = (aula: number, m: 1 | 2, patch: Record<string, unknown>) => ({
  previsao: PASSO[`${aula}-${m}`]?.previsao ?? 0,
  ...patch,
})
/** O passo do brinquedo devolve a fala exata e as marcas pedidas (entre outras). */
const fala = (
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

describe('aulas do Visionário, grupo w2 (V19, V24, V25)', () => {
  test('as três aulas têm os dois momentos, com o plano, o tema e o passo do Visionário', () => {
    expect(
      Object.keys(W2_AULAS)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([19, 24, 25])
    for (const [aula, mechanic] of Object.entries(MECANICA)) {
      const pair = W2_AULAS[Number(aula)]
      expect(pair).toHaveLength(2)
      expect(AULAS_VISIONARIO_BASE[Number(aula)]).toBe(pair as never)
      for (const [index, item] of (pair ?? []).entries()) {
        const passo = PASSO[`${aula}-${index + 1}`]
        if (!passo) throw new Error(`${aula}-${index + 1}`)
        expect(item.config.mechanic).toBe(mechanic as never)
        expect(isAulaExploradorMechanic(item.config.mechanic)).toBe(true)
        const config = cfg(item)
        expect(config.momento).toBe(index + 1)
        expect(config.tema).toBe(passo.tema)
        expect(config.plano).toEqual(passo.plano)
        // Nenhum momento tem o “Por quê?” do Inventor nem a revisão do Arquiteto.
        expect(config.porque).toBeUndefined()
        expect(config.revisao).toBeUndefined()
        expect(sol(item).porque).toBeUndefined()
        expect(sol(item).revisao).toBeUndefined()
        expect(config.previsao).toEqual({ pergunta: passo.prever, opcoes: passo.opcoes })
        expect(sol(item).previsao).toBe(passo.previsao)
        expect(config.fronteira.afirmacao).toBe(passo.afirmacao)
        expect(config.fronteira.pedido).toBeUndefined()
        expect(config.fronteira.pergunta).toBe(passo.pergunta)
        expect(sol(item).fronteira.caso).toBe(passo.caso)
        expect(sol(item).fronteira.certa).toBe(passo.certa)
        expect(sol(item).explanation).toBe(passo.festa)
        expect(sol(item).fronteira.falas[passo.certa]).toBe(passo.festa)
        expect(item.prompt).toBe(passo.prompt)
        expect(item.hints).toHaveLength(1)
        expect(item.rever.startsWith('No vídeo:')).toBe(true)
      }
    }
  })

  test('cada momento: válido, pede a previsão, depois a fronteira; casos, condições e a festa', () => {
    for (const [aula, pair] of Object.entries(W2_AULAS))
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
        expect(check(item, brinquedo).marks).toEqual(['previsao'])
        // Com a previsão e o brinquedo certo: pede o caso e compara com a previsão.
        const pronto = { ...brinquedo, previsao: passo.previsao }
        const certa = check(item, pronto)
        expect(certa).toMatchObject({ result: 'not_yet', feedback: K_FRONTEIRA_PEDIDO })
        expect(certa.marks).toEqual(['fronteira', 'previsao-certa'])
        const outra = check(item, { ...brinquedo, previsao: passo.previsao === 0 ? 1 : 0 })
        expect(outra.marks).toEqual(['fronteira', 'previsao-diferente'])
        // Um caso que não testa devolve a sua fala exata; o caso decide na hora.
        expect(Object.keys(passo.casos)).toHaveLength(2)
        for (const [i, texto] of Object.entries(passo.casos)) {
          expect(decides(item, pronto, { ...pronto, fronteiraCaso: Number(i) })).toBe(true)
          const caso = check(item, { ...pronto, fronteiraCaso: Number(i) })
          expect(caso.result).toBe('not_yet')
          expect(caso.feedback).toBe(texto)
          expect(caso.marks).toEqual(['fronteira', `fronteira-caso-${i}`, 'previsao-certa'])
        }
        // O caso certo devolve a fala dele e pede a condição.
        const achou = { ...pronto, fronteiraCaso: passo.caso }
        const condicao = check(item, achou)
        expect(condicao).toMatchObject({ result: 'not_yet', feedback: passo.falaCaso })
        expect(condicao.marks).toEqual(['fronteira', 'fronteira-condicao', 'previsao-certa'])
        // Cada condição errada devolve o seu porquê exato.
        expect(Object.keys(passo.errados)).toHaveLength(2)
        for (const [i, texto] of Object.entries(passo.errados)) {
          expect(decides(item, achou, { ...achou, fronteiraCondicao: Number(i) })).toBe(true)
          const errado = check(item, { ...achou, fronteiraCondicao: Number(i) })
          expect(errado.result).toBe('not_yet')
          expect(errado.feedback).toBe(texto)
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
        expect(
          check(item, { previsao: 0, fronteiraCaso: passo.caso, fronteiraCondicao: passo.certa })
            .result,
        ).toBe('not_yet')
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
          'certa',
          'erros',
          'certo',
          'outro',
          'tabela',
          'registro',
        ])
          expect(learner).not.toContain(`"${privado}"`)
        for (const texto of Object.values(passo.errados)) expect(learner).not.toContain(texto)
        // O prompt é a primeira fala do brinquedo, depois da previsão.
        const comeco = check(item, { previsao: passo.previsao })
        expect(comeco.feedback).toBe(item.prompt)
        expect(comeco.marks).toContain('etapa-1')
      }
  })

  test('erros editoriais: a config e a solução batem com o brinquedo', () => {
    const c = (aula: number, m: 1 | 2): Record<string, unknown> => ({ ...momento(aula, m).config })
    const bad: unknown[] = [
      { ...c(19, 1), adjacente: 21 },
      { ...c(19, 1), lado: 8 },
      { ...c(19, 2), lado: 7 },
      { ...c(19, 2), oposto: 3 },
      { ...c(19, 2), lado: undefined },
      { ...c(24, 1), f1: 20 },
      { ...c(24, 1), alvo: 6 },
      { ...c(25, 1), total: 35 },
      { ...c(25, 1), total: 72 },
      { ...c(25, 2), card: { options: [], toyPrompt: 'x' } },
    ]
    for (const config of bad) expect(FaiscaGameConfigSchema.safeParse(config).success).toBe(false)
    const erros: [AulaFaiscaMomento, Record<string, unknown>][] = [
      [momento(19, 1), { registro: [{ certo: 25 }, { certo: 15 }, { certo: 25 }] }],
      [momento(19, 2), { registro: [{ certo: 4 }, { certo: 32 }] }],
      [momento(19, 2), { previsao: undefined }],
      [momento(24, 1), { tabela: [0, 6, 12, 18, 24, 31].map((certo) => ({ certo })) }],
      [momento(24, 2), { fronteira: undefined }],
      [momento(25, 1), { registro: [{ certo: 6 }, { certo: 36 }] }],
      [momento(25, 2), { registro: [{ certo: 6 }] }],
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
      ...momento(19, 1).config,
      porque: { pergunta: 'Por quê?', itens: ['a', 'b', 'c'] },
    }
    expect(
      faiscaGameSolutionIssue(
        FaiscaGameConfigSchema.parse(comPorque),
        FaiscaGameSolutionSchema.parse({
          ...momento(19, 1).solution,
          porque: { certo: 0, falas: ['a', 'b', 'c'] },
        }),
      ),
    ).not.toBeNull()
  })
})

describe('V19 · Seno e área com seno', () => {
  const m1 = momento(19, 1)
  const m2 = momento(19, 2)
  const c1 = m1.config as Parameters<typeof visTrig>[0]
  const c2 = m2.config as Parameters<typeof visTrig>[0]

  test('os números do protótipo: hipotenusa 25, 15/25 = 3/5; altura 4, área 16', () => {
    expect(visTrig(c1)).toMatchObject({ op: 15, adj: 20, hip: 25, soma: 625, g: 5, sn: 3, sd: 5 })
    expect(visTrig(c2)).toMatchObject({ lado: 8, alt: 4, area: 16 })
    expect(visTrigCabe(0, 'num')).toBe(true)
    expect(visTrigCabe(1, 'num')).toBe(false)
    expect(visTrigCabe(2, 'den')).toBe(true)
    expect(visTrigFala.recusa(c1, 1, 'num')).toBe(
      'O 20 encosta no ângulo θ: é o adjacente. O oposto fica de frente para θ.',
    )
    expect(visTrigFala.recusa(c1, 2, 'num')).toBe(
      '25 é a hipotenusa: ela vai embaixo. Em cima, o lado de frente para θ.',
    )
    expect(visTrigFala.recusa(c1, 0, 'den')).toBe(
      'O seno divide pela hipotenusa, o lado de frente para o ângulo reto.',
    )
    expect(visTrigFala.pos(c1, 'num')).toBe('Isso: o 15 fica de frente para θ. E embaixo?')
    expect(visTrigFala.pos(c1, 'den')).toBe('Isso: 25 é a hipotenusa. E em cima?')
  })

  test('M1: a hipotenusa; 35, 18, 22 e 30 têm o seu porquê', () => {
    fala(19, 1, { registro: [35] }, '15 + 20 soma os lados: 35 × 35 = 1225, não 625.', [
      'lacuna',
      'lacuna-0',
      'etapa-1',
    ])
    fala(
      19,
      1,
      { registro: [18] },
      'A hipotenusa fica de frente para o ângulo reto: é o maior lado, maior que 20.',
    )
    fala(19, 1, { registro: [22] }, '22 × 22 = 484: falta para 625.')
    fala(19, 1, { registro: [30] }, '30 × 30 = 900: passou de 625.')
    fala(
      19,
      1,
      { registro: [25] },
      'Hipotenusa 25. Monte sen θ: arraste o lado oposto para cima e a hipotenusa para baixo.',
      ['etapa-2'],
    )
    expect(decides(m1, {}, { registro: [25] })).toBe(true)
  })

  test('M1: as etiquetas: só o oposto em cima e a hipotenusa embaixo; depois simplificar', () => {
    invalida(m1, { num: 1, registro: [25] })
    invalida(m1, { num: 2, registro: [25] })
    invalida(m1, { den: 0, registro: [25] })
    invalida(m1, { num: 0, registro: [] })
    invalida(m1, { num: 0, registro: [25, 3] })
    invalida(m1, { num: 0, den: 2, registro: [25, null, 5] })
    invalida(m1, { num: 0, den: 2, registro: [25, 33] })
    fala(
      19,
      1,
      { num: 0, registro: [25] },
      'Hipotenusa 25. Monte sen θ: arraste o lado oposto para cima e a hipotenusa para baixo.',
    )
    // Pôr a primeira etiqueta não decide; completar a fração decide.
    expect(decides(m1, { registro: [25] }, { num: 0, registro: [25] })).toBe(false)
    expect(decides(m1, { num: 0, registro: [25] }, { num: 0, den: 2, registro: [25] })).toBe(true)
    const fracao = { num: 0, den: 2 }
    fala(
      19,
      1,
      { ...fracao, registro: [25] },
      'sen θ = 15/25. Simplifique: divida em cima e embaixo pelo mesmo número.',
      ['etapa-3'],
    )
    fala(
      19,
      1,
      { ...fracao, registro: [25, 5] },
      'Em cima fica o oposto: é o 15 que você divide.',
      ['lacuna-1'],
    )
    fala(
      19,
      1,
      { ...fracao, registro: [25, 1] },
      'Que número divide 15 e 25 ao mesmo tempo? Divida o 15 por ele.',
    )
    fala(19, 1, { ...fracao, registro: [25, 3] }, '15 ÷ 5 = 3. E embaixo?', ['etapa-3'])
    fala(
      19,
      1,
      { ...fracao, registro: [25, 3, 4] },
      '4 = 20 ÷ 5 viria do adjacente. Embaixo fica a hipotenusa 25.',
      ['lacuna-2'],
    )
    fala(
      19,
      1,
      { ...fracao, registro: [25, 3, 2] },
      'Divida o 25 pelo mesmo número que dividiu o 15.',
    )
  })

  test('M2: a altura e a área, sem o registro das contas; os erros do protótipo', () => {
    invalida(m2, { num: 0 })
    fala(
      19,
      2,
      { registro: [8] },
      '8 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
      ['lacuna-0', 'etapa-1'],
    )
    for (const v of [6, 7])
      fala(
        19,
        2,
        { registro: [v] },
        'Perto de 6,9 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
      )
    fala(
      19,
      2,
      { registro: [16] },
      'A altura é cateto do triângulo pequeno: menor que a hipotenusa 8.',
    )
    fala(19, 2, { registro: [2] }, 'No triângulo pequeno: sen 30° = altura ÷ 8.')
    fala(19, 2, { registro: [4] }, 'Altura 4. Agora a área do triângulo, com base 8.', ['etapa-2'])
    fala(19, 2, { registro: [4, 32] }, '8 × 4 = 32 é o retângulo. O triângulo é metade dele.', [
      'lacuna-1',
    ])
    fala(
      19,
      2,
      { registro: [4, 64] },
      '8 × 8 usa o lado inclinado como altura. A altura é a medida em pé: 4.',
    )
    fala(19, 2, { registro: [4, 12] }, '8 + 4 soma. A área do triângulo é base × altura ÷ 2.')
    fala(
      19,
      2,
      { registro: [4, 15] },
      'Área do triângulo: base × altura ÷ 2, com base 8 e altura 4.',
    )
  })
})

describe('V24 · Escolhas que revelam a regra', () => {
  const m1 = momento(24, 1)
  const m2 = momento(24, 2)
  const c1 = m1.config as Parameters<typeof visFuncionalFala.comeco>[0]
  const c2 = m2.config as Parameters<typeof visFuncionalFala.comeco>[0]
  const e = (x: number, y: number, valor: number | null = null) => ({ x, y, valor })

  test('as escolhas: o zero, as que revelam e as que a tela recusa, como no protótipo', () => {
    const inicio = visFuncionalTabela(c1, [])
    expect(inicio).toEqual([null, 6, null, null, null, null])
    expect(visFuncionalEscolha(inicio, 0, 0)).toEqual({ tipo: 'zero' })
    expect(visFuncionalFala.zero(c1, 0, 0)).toBe(
      'x = y = 0: f(0) = f(0) + f(0), logo f(0) = 0. É verdade, mas não aproxima de f(5).',
    )
    const comZero = visFuncionalTabela(c1, [e(0, 0)])
    expect(comZero).toEqual([0, 6, null, null, null, null])
    expect(visFuncionalEscolha(comZero, 0, 1)).toEqual({
      tipo: 'recusa',
      fala: 'f(0 + 1) = f(0) + f(1) só repete f(1): nada novo.',
    })
    expect(visFuncionalEscolha(comZero, 2, 1)).toEqual({
      tipo: 'recusa',
      fala: 'f(2) ainda é ?: essa escolha não revela nada. Use entradas que a tabela já tem.',
    })
    expect(visFuncionalEscolha(comZero, 3, 3)).toEqual({
      tipo: 'recusa',
      fala: 'f(6) fica fora da tabela: ela vai até f(5).',
    })
    expect(visFuncionalEscolha(comZero, 1, 1)).toEqual({ tipo: 'revela', n: 2 })
    const comDois = visFuncionalTabela(c1, [e(0, 0), e(1, 1, 12)])
    expect(visFuncionalEscolha(comDois, 1, 1)).toEqual({
      tipo: 'recusa',
      fala: 'f(2) já está na tabela: nada novo.',
    })
    // O passo do plano: escolher · registrar o novo · chegar.
    expect(visFuncionalPasso(c1, [e(0, 0)], true)).toBe(0)
    expect(visFuncionalPasso(c1, [e(1, 1)], true)).toBe(1)
    expect(visFuncionalPasso(c1, [e(1, 1, 8)], false)).toBe(1)
    expect(visFuncionalPasso(c1, [e(1, 1, 12)], true)).toBe(2)
    expect(visFuncionalPasso(c2, [e(1, 1)], true)).toBe(0)
    expect(visFuncionalPasso(c2, [e(1, 1, 14)], true)).toBe(1)
  })

  test('M1: o zero; a escolha que revela pede a soma; os erros do teclado; o caminho do vídeo', () => {
    fala(
      24,
      1,
      { escolhas: [e(0, 0)] },
      'x = y = 0: f(0) = f(0) + f(0), logo f(0) = 0. É verdade, mas não aproxima de f(5).',
      ['etapa-1'],
    )
    // A escolha que não revela nada não entra na jogada (a tela recusa).
    invalida(m1, { escolhas: [e(0, 0), e(0, 1)] })
    invalida(m1, { escolhas: [e(2, 1)] })
    invalida(m1, { escolhas: [e(3, 3)] })
    invalida(m1, { escolhas: [e(1, 1, 12), e(1, 1)] })
    invalida(m1, { escolhas: [e(0, 0, 0)] })
    invalida(m1, { escolhas: [e(1, 1), e(2, 1)] })
    invalida(m1, { escolhas: [e(1, 4, 30), e(1, 1)] })
    const um = [e(0, 0), e(1, 1)]
    expect(decides(m1, { escolhas: [e(0, 0)] }, { escolhas: um })).toBe(false)
    fala(24, 1, { escolhas: um }, 'Essa revela f(2). Some as saídas: quanto dá?', ['etapa-2'])
    const digitou = (v: number) => [e(0, 0), e(1, 1, v)]
    expect(decides(m1, { escolhas: um }, { escolhas: digitou(12) })).toBe(true)
    fala(
      24,
      1,
      { escolhas: digitou(8) },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
      ['lacuna', 'lacuna-2', 'etapa-2'],
    )
    fala(24, 1, { escolhas: digitou(36) }, 'A regra soma f(1) e f(1), não multiplica.')
    fala(24, 1, { escolhas: digitou(2) }, '2 é a entrada x + y. O que se pede é a saída f(2).')
    fala(24, 1, { escolhas: digitou(13) }, 'Confira a soma: 6 + 6.')
    fala(
      24,
      1,
      { escolhas: digitou(12) },
      'f(2) = 12 entrou na tabela. Que escolha chega mais perto de f(5)?',
      ['etapa-3'],
    )
    const tres = [...digitou(12), e(2, 1, 18)]
    fala(
      24,
      1,
      { escolhas: [...tres, e(3, 2, 11)] },
      'f(1) + 5 soma a entrada à saída. A regra soma saídas: f(3) + f(2).',
      ['lacuna-5', 'etapa-3'],
    )
    fala(24, 1, { escolhas: [...tres, e(3, 2, 31)] }, 'Confira a soma: 18 + 12.')
    const fim = check(m1, { previsao: 0, escolhas: [...tres, e(3, 2, 30)] })
    expect(fim).toMatchObject({ result: 'not_yet', feedback: K_FRONTEIRA_PEDIDO })
    expect(fim.marks).toEqual(['fronteira', 'previsao-diferente'])
    // f(4) = 24 também vale no caminho.
    const outro = [e(1, 1, 12), e(2, 2, 24), e(4, 1, 30)]
    expect(check(m1, { previsao: 1, escolhas: outro }).feedback).toBe(K_FRONTEIRA_PEDIDO)
  })

  test('M2: f(1) = 7, alvo f(4), sem a soma no registro; uma etapa a menos', () => {
    fala(24, 2, { escolhas: [e(1, 1)] }, 'Quanto vale f(2)?', ['etapa-1'])
    fala(
      24,
      2,
      { escolhas: [e(1, 1, 9)] },
      'f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).',
    )
    fala(24, 2, { escolhas: [e(1, 1, 15)] }, 'Some as saídas f(1) e f(1) da tabela.')
    fala(
      24,
      2,
      { escolhas: [e(1, 1, 14)] },
      'f(2) = 14 entrou na tabela. Que escolha chega mais perto de f(4)?',
      ['etapa-2'],
    )
    fala(24, 2, { escolhas: [e(1, 1, 14), e(2, 2)] }, 'Quanto vale f(4)?', ['etapa-2'])
    invalida(m2, { escolhas: [e(1, 3)] })
    expect(
      check(m2, { previsao: 0, escolhas: [e(1, 1, 14), e(2, 1, 21), e(3, 1, 28)] }).feedback,
    ).toBe(K_FRONTEIRA_PEDIDO)
  })
})

describe('V25 · A reta fura o plano', () => {
  const m1 = momento(25, 1)
  const m2 = momento(25, 2)
  const c1 = m1.config as Parameters<typeof visRetaFala.comeco>[0]

  test('M1: 6t = 36; os erros do registro; P só anda depois do registro', () => {
    invalida(m1, { t: 3 })
    invalida(m1, { t: 3, registro: [6] })
    invalida(m1, { registro: [36] })
    invalida(m1, { t: VIS_RETA_TMAX + 1, registro: [6, 6] })
    fala(25, 1, { registro: [3] }, 'Só 3t olha o z. Junte os três: t + 2t + 3t.', [
      'lacuna-0',
      'etapa-1',
    ])
    fala(25, 1, { registro: [5] }, 'Junte os termos: t, 2t e 3t são quantos t ao todo?')
    fala(25, 1, { registro: [6] }, '6t = 36. Quanto vale t?', ['etapa-2'])
    fala(
      25,
      1,
      { registro: [6, 36] },
      '36 é o lado direito. A reta dá t + 2t + 3t = 6t = 36: t é bem menor.',
      ['lacuna-1', 'etapa-2'],
    )
    fala(25, 1, { registro: [6, 30] }, '36 − 6 tira. 6t quer dizer 6 vezes t.')
    fala(25, 1, { registro: [6, 5] }, 'Com t = 5: 5 + 10 + 15 = 30, não 36.')
    fala(25, 1, { registro: [6, 6] }, 't = 6. Confira no desenho: leve P até t = 6 com o +.', [
      'etapa-3',
    ])
    fala(25, 1, { registro: [6, 6], t: 2 }, 'x + y + z = 12: ainda falta para 36.', ['etapa-3'])
    fala(25, 1, { registro: [6, 6], t: 7 }, '42 passou de 36: P já atravessou o plano. Volte.')
    expect(visRetaFala.limite).toBe('Neste desenho, t vai de 0 a 11.')
    expect(visRetaFala.chega(c1, 7)).toBe('42 passou de 36: P já atravessou o plano. Volte.')
    // Mover P fora do plano não decide; chegar ao plano decide.
    const pronto = { registro: [6, 6] }
    expect(decides(m1, { ...pronto, t: 1 }, { ...pronto, t: 2 })).toBe(false)
    expect(decides(m1, { ...pronto, t: 7 }, { ...pronto, t: 6 })).toBe(true)
  })

  test('M2: só “t = ☐☐”; 24, 8, 12 e 3 têm o seu porquê; P em t = 4', () => {
    invalida(m2, { registro: [4, 4] })
    fala(
      25,
      2,
      { registro: [24] },
      '24 é o lado direito. A reta dá t + 2t + 3t = 6t = 24: t é bem menor.',
      ['lacuna-0', 'etapa-1'],
    )
    fala(25, 2, { registro: [8] }, '3t = 24 olha só o z. A soma toda é t + 2t + 3t.')
    fala(25, 2, { registro: [12] }, '2t = 24 olha só o y. A soma toda é t + 2t + 3t.')
    fala(25, 2, { registro: [3] }, 'Com t = 3: 3 + 6 + 9 = 18, não 24.')
    fala(25, 2, { registro: [4] }, 't = 4. Confira no desenho: leve P até t = 4 com o +.', [
      'etapa-2',
    ])
    fala(25, 2, { registro: [4], t: 5 }, '30 passou de 24: P já atravessou o plano. Volte.')
  })
})
