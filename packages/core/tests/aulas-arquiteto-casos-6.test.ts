import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { CasoDoArquiteto } from '../src/activity-games/explorador/arquiteto-casos'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { aulaDivisaoEtapas } from '../src/activity-games/explorador/k5'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { CASOS_QA6 } from '../src/activity-games/explorador/qa6-casos'
import { QR3_AULAS } from '../src/activity-games/explorador/qr3-aulas'
import { REVER_DO_ARQUITETO } from '../src/activity-games/explorador/rever-do-arquiteto'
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
 * O caso próprio do Arquiteto nas aulas 31 a 38 (módulo 6, revisão de 22/12/2026): cada momento
 * com números que nenhuma outra faixa usa na mesma mecânica, a resposta recalculada pela mecânica,
 * a previsão e a revisão do colega recalculadas, e nenhuma dica, retorno ou "No vídeo:" que diga a
 * resposta de uma lacuna ainda vazia.
 */

const AULAS = [31, 32, 33, 34, 35, 36, 37, 38] as const
const MECANICA: Readonly<Record<number, string>> = {
  31: 'aula_con_diagonais',
  32: 'aula_con_guardar',
  33: 'aula_con_unidade',
  34: 'aula_con_tempo',
  35: 'aula_con_retangulos',
  36: 'aula_con_trocas',
  37: 'aula_con_produtos',
  38: 'aula_con_divisao',
}

type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
type Sol = Readonly<{
  registro: readonly Lacuna[]
  explanation: string
  previsao: number
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
    falas: readonly string[]
  }>
}>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{ titulo: string; linhas: readonly string[]; itens: readonly string[] }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const stateOf = (
  item: AulaFaiscaMomento,
  patch: Record<string, unknown>,
): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (
  item: AulaFaiscaMomento,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

function todos() {
  return AULAS.flatMap((aula) => {
    const par = AULAS_ARQUITETO[aula]
    if (!par) throw new Error(`Aula ausente: ${aula}`)
    return par.map((item, i) => {
      const caso = CASOS_QA6[aula]?.[i]
      if (!caso) throw new Error(`Caso ausente: ${aula}-${i + 1}`)
      return { aula, m: (i + 1) as 1 | 2, chave: `${aula}-${i + 1}`, item, caso }
    })
  })
}
const prever = (caso: CasoDoArquiteto) => {
  if (!caso.prever) throw new Error('Sem previsão no caso.')
  return caso.prever
}
const revisar = (caso: CasoDoArquiteto) => {
  if (!caso.revisar) throw new Error('Sem revisão no caso.')
  return caso.revisar
}

const vezes = (n: number, v: number) => Array<number>(n).fill(v)
// As jogadas que chegam ao fim do brinquedo, com os números do caso próprio.
const VENCE: Readonly<Record<string, Record<string, unknown>>> = {
  '31-1': { diagonais: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], registro: [12, 2160] },
  '31-2': { diagonais: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], registro: [1980] },
  '32-1': { caixas: [...vezes(7, 6), 3, 0], registro: [3, 8] },
  '32-2': { caixas: [...vezes(6, 5), 3, 0], registro: [7] },
  '33-1': { registro: [7000, 720], pesos: [...vezes(7, 100), 20] },
  '33-2': { registro: [5000, 675], pesos: [...vezes(6, 100), 25, 25, 25] },
  '34-1': { andou: 7, registro: [20, 120] },
  '34-2': { andou: 5, registro: [100] },
  '35-1': {
    lista: [
      [2, 9],
      [3, 6],
    ],
    registro: [22, 18],
    escolha: 2,
  },
  '35-2': {
    lista: [
      [1, 21],
      [3, 7],
    ],
    registro: [44, 20],
    escolha: 1,
  },
  '36-1': { trocas: [1, 1, 1, 0], registro: [6, 6, 2, 3, 6004] },
  '36-2': { trocas: [1, 1, 1, 0], registro: [4615, 9001] },
  '37-1': { corteLargura: 1, corteAltura: 2, registro: [null, 20, 120, null, 448] },
  '37-2': { corteLargura: 1, corteAltura: 0, registro: [600, 140, 60, 14, 814] },
  '38-1': { tiradas: aulaDivisaoEtapas(2130, 7), registro: [304, 2] },
  '38-2': { tiradas: aulaDivisaoEtapas(862, 8), registro: [6] },
}
/** As respostas certas de cada lacuna, conferidas contra a conta (não contra a própria solução). */
const RESPOSTAS: Readonly<Record<string, readonly number[]>> = {
  '31-1': [14 - 2, (14 - 2) * 180],
  '31-2': [(13 - 2) * 180],
  '32-1': [45 % 6, Math.ceil(45 / 6)],
  '32-2': [Math.ceil(33 / 5)],
  '33-1': [7000, 7000 - 6280],
  '33-2': [5000, 5000 - 4325],
  '34-1': [14 * 60 - (13 * 60 + 40), 13 * 60 + 40 + 140 - 14 * 60],
  '34-2': [16 * 60 + 35 + 125 - 17 * 60],
  '35-1': [2 * (2 + 9), 2 * (3 + 6)],
  '35-2': [2 * (1 + 21), 2 * (3 + 7)],
  '36-1': [6, 6, 2, 3, 6004],
  '36-2': [9001 - 4386, 9001],
  '37-1': [30 * 10, 2 * 10, 30 * 4, 2 * 4, 32 * 14],
  '37-2': [30 * 20, 7 * 20, 30 * 2, 7 * 2, 37 * 22],
  '38-1': [Math.floor(2130 / 7), 2130 % 7],
  '38-2': [862 % 8],
}
// Os erros típicos do brinquedo e a fala exata (depois da previsão).
const ERRO: Readonly<Record<string, readonly (readonly [Record<string, unknown>, string])[]>> = {
  '31-1': [
    [
      { diagonais: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], registro: [11] },
      '11 são as diagonais. Conte os triângulos pintados.',
    ],
    [
      { diagonais: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], registro: [12, 2520] },
      '2520 usa os 14 lados. Use os triângulos que você contou.',
    ],
  ],
  '31-2': [
    [
      { diagonais: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], registro: [2160] },
      '2160 é para 14 lados. Conte os triângulos pintados.',
    ],
  ],
  '32-1': [
    [
      { caixas: [...vezes(7, 6), 0, 0], registro: [42] },
      '42 já estão nas caixas. Quantas ficaram fora?',
    ],
    [
      { caixas: [...vezes(7, 6), 3, 0], registro: [3, 7] },
      'As 3 peças que sobraram também precisam de caixa.',
    ],
  ],
  '32-2': [
    [
      { caixas: [...vezes(6, 5), 0, 0], registro: [6] },
      'Sobraram peças fora. Elas também precisam de caixa.',
    ],
    // Com a sobra guardada, o 6 recebe a fala do molde, sem a sobra (`semAntecipar`).
    [{ caixas: [...vezes(6, 5), 3, 0], registro: [6] }, 'A caixa da sobra também conta.'],
  ],
  '33-1': [
    [{ registro: [700] }, '1 kg são 1000 g. 700 g não chega nem a 1 kg.'],
    [
      { registro: [7000, 6273], pesos: [...vezes(7, 100), 20] },
      '7 está em quilos e 6280 em gramas.',
    ],
  ],
  '33-2': [
    [
      { registro: [5000, 775], pesos: [...vezes(6, 100), 25, 25, 25] },
      'Confira somando: 4325 + 775 passa de 5000.',
    ],
  ],
  '34-1': [
    [{ andou: 1, registro: [40] }, '40 é o minuto do começo. Conte de 13h40 até 14h.'],
    [
      { andou: 7, registro: [20, 100] },
      'Esse tirou 40, o minuto do relógio. Tire só o pedaço antes das 14h.',
    ],
  ],
  '34-2': [[{ andou: 5, registro: [25] }, '25 é antes das 17h.']],
  '35-1': [
    [
      {
        lista: [
          [2, 9],
          [3, 6],
        ],
        registro: [18],
      },
      '18 são os quadradinhos de dentro. Some os 4 lados: 2 + 9 + 2 + 9.',
    ],
    [
      {
        lista: [
          [2, 9],
          [3, 6],
        ],
        registro: [22, 9],
      },
      'Isso é só a metade. Some os 4 lados: 3 + 6 + 3 + 6.',
    ],
  ],
  '35-2': [
    [
      {
        lista: [
          [1, 21],
          [3, 7],
        ],
        registro: [22],
      },
      'Isso é só a metade. Some os 4 lados: 1 + 21 + 1 + 21.',
    ],
    [
      {
        lista: [
          [1, 21],
          [3, 7],
        ],
        registro: [44, 21],
      },
      '21 são os quadradinhos de dentro. Some os 4 lados: 3 + 7 + 3 + 7.',
    ],
  ],
  '36-1': [
    [{ trocas: [1, 1, 1, 0], registro: [6, 6, 2, 3, 528] }, 'Para conferir, some: 3266 mais 2738.'],
  ],
  '36-2': [
    [{ registro: [5385] }, 'Em cada ordem você tirou o menor do maior. Quando falta, troque.'],
    [{ registro: [4615, 229] }, 'Para conferir, some: 4615 mais 4386.'],
  ],
  '37-1': [
    [
      { corteLargura: 1, corteAltura: 2, registro: [null, 20, 120, null, 308] },
      'Faltaram dois retângulos.',
    ],
  ],
  '37-2': [
    [
      { corteLargura: 1, corteAltura: 0, registro: [600, 140, 60, 14, 614] },
      'Faltaram dois retângulos: 7 × 20 e 30 × 2.',
    ],
  ],
  '38-1': [
    [
      { tiradas: aulaDivisaoEtapas(2130, 7), registro: [34] },
      'Os 3 toques de 100 grupos valem 300. Confira as tiradas de cada tamanho.',
    ],
  ],
  '38-2': [
    [
      { tiradas: aulaDivisaoEtapas(862, 8), registro: [75] },
      'O resto da divisão por 8 tem de ser menor que 8.',
    ],
  ],
}
const vence = (chave: string) => {
  const v = VENCE[chave]
  if (!v) throw new Error(`Sem jogada: ${chave}`)
  return v
}

/** Os números escritos num texto (13h40 dá 13 e 40; 7,5 fica de fora). */
const numeros = (texto: string) =>
  new Set([...texto.matchAll(/\d+(?:,\d+)?/g)].map((m) => m[0]).filter((n) => !n.includes(',')))
/** As respostas de 10 para cima que o texto diz, fora os números dados na fala do começo. */
function dizResposta(texto: string, respostas: readonly number[], prompt: string): number[] {
  const ditos = numeros(texto)
  const dados = numeros(prompt)
  return respostas.filter((r) => r >= 10 && !dados.has(String(r)) && ditos.has(String(r)))
}
/** A config sem o que não é o caso (o passo de cada faixa, o tema, o plano e o momento). */
function casoDaConfig(config: unknown) {
  const {
    tema: _t,
    plano: _p,
    previsao: _pr,
    revisao: _r,
    porque: _q,
    momento: _m,
    fronteira: _f,
    situacao: _s,
    ...resto
  } = config as Record<string, unknown>
  return resto
}

describe('aulas 31 a 38 do Arquiteto com caso próprio (módulo 6)', () => {
  test('o protótipo continua o mesmo; o caso entra só no catálogo do curso', () => {
    for (const aula of AULAS) {
      expect(AULAS_ARQUITETO_BASE[aula]).toBe(QR3_AULAS[aula] as never)
      expect(CASOS_QA6[aula]?.every((c) => c !== null)).toBe(true)
    }
    expect(QR3_AULAS[31]?.[0].prompt).toBe(
      'Qual é a soma dos ângulos de um polígono de 9 lados? Do canto amarelo, trace as diagonais.',
    )
    expect((QR3_AULAS[38]?.[1].config as unknown as { dividendo: number }).dividendo).toBe(950)
    expect(Object.keys(CASOS_QA6).map(Number)).toEqual([...AULAS])
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { aula, m, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as never)
      expect(cfg(item).momento).toBe(m)
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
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
      for (const segredo of ['"solution"', '"falas"', '"falasLinhas"', '"errada"', '"certo"'])
        expect(learner).not.toContain(segredo)
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).revisao.titulo)
    }
  })

  test('as respostas da solução são as da conta, e a festa diz a resposta final', () => {
    for (const { chave, item } of todos()) {
      const certos = sol(item).registro.map((l) => l.certo)
      expect(certos).toEqual(RESPOSTAS[chave] as never)
      const final = certos.at(-1) as number
      expect(numeros(sol(item).explanation).has(String(final))).toBe(true)
    }
  })

  test('a previsão e a revisão têm a forma certa, com a fala do cartão certo igual à festa', () => {
    for (const { item, caso } of todos()) {
      const p = prever(caso)
      const r = revisar(caso)
      expect(cfg(item).previsao).toEqual({ pergunta: p.pergunta, opcoes: p.opcoes })
      expect(sol(item).previsao).toBe(p.certo)
      expect(p.certo).toBeLessThan(p.opcoes.length)
      expect(cfg(item).revisao.linhas).toEqual(r.linhas)
      expect(cfg(item).revisao.itens).toEqual(r.cartoes.map(([texto]) => texto))
      const s = sol(item).revisao
      expect(s.errada).toBe(r.errada)
      expect(s.certo).toBe(r.certo)
      expect(s.falasLinhas[r.errada]).toBe('')
      expect(s.falasLinhas.filter((f) => f === '')).toHaveLength(1)
      expect(s.falas[r.certo]).toBe(sol(item).explanation)
      for (const [i, [, porque]] of r.cartoes.entries())
        if (i !== r.certo) expect(s.falas[i]).toBe(porque)
      // O porquê do cartão certo fica vazio no caso: a fala dele é a festa.
      expect(r.cartoes[r.certo]?.[1]).toBe('')
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede a revisão', () => {
    for (const { chave, item, caso } of todos()) {
      const p = prever(caso)
      const jogada = vence(chave)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: p.pergunta,
        marks: ['previsao'],
      })
      expect(check(item, jogada)).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      const outra = p.opcoes.findIndex((_, i) => i !== p.certo)
      expect(check(item, { ...jogada, previsao: p.certo })).toMatchObject({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        marks: ['revisao', 'previsao-certa'],
      })
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        marks: ['revisao', 'previsao-diferente'],
      })
    }
  })

  test('linha certa devolve a fala dela; a errada pede a correção; a correção certa passa', () => {
    for (const { chave, item, caso } of todos()) {
      const r = revisar(caso)
      const jogada = { ...vence(chave), previsao: prever(caso).certo }
      for (const [i, fala] of r.falasLinhas.entries()) {
        if (i === r.errada) continue
        const linha = { ...jogada, revisaoLinha: i }
        expect(check(item, linha)).toEqual({
          result: 'not_yet',
          feedback: fala,
          summary: expect.any(String),
          marks: ['revisao', `revisao-linha-${i}`, 'previsao-certa'],
        })
        expect(decides(item, jogada, linha)).toBe(true)
      }
      const achou = { ...jogada, revisaoLinha: r.errada }
      expect(check(item, achou)).toMatchObject({
        result: 'not_yet',
        feedback: r.pergunta,
        marks: ['revisao', 'revisao-corrigir', 'previsao-certa'],
      })
      for (const [i, [, porque]] of r.cartoes.entries()) {
        if (i === r.certo) continue
        expect(check(item, { ...achou, revisaoCorrecao: i })).toMatchObject({
          result: 'not_yet',
          feedback: porque,
          marks: ['revisao', 'revisao-corrigir', `revisao-correcao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...achou, revisaoCorrecao: r.certo }
      expect(check(item, certa)).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(decides(item, achou, certa)).toBe(true)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata', () => {
    for (const { chave, item } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      for (const [jogada, fala] of erros) {
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(avaliado).toMatchObject({ result: 'not_yet', feedback: fala })
        expect(avaliado.marks).toContain('lacuna')
      }
    }
  })

  test('nenhuma dica, previsão, retorno ou "No vídeo:" diz uma resposta ainda não preenchida', () => {
    for (const { aula, m, chave, item } of todos()) {
      const registro = sol(item).registro
      const respostas = registro.map((l) => l.certo)
      const p = cfg(item).previsao
      for (const texto of [...item.hints, p.pergunta, ...p.opcoes])
        expect([chave, texto, dizResposta(texto, respostas, item.prompt)]).toEqual([
          chave,
          texto,
          [],
        ])
      // O retorno de uma lacuna pode citar as de antes (já preenchidas), nunca a dela nem as de depois.
      for (const [i, lacuna] of registro.entries()) {
        const adiante = respostas.slice(i)
        for (const texto of [...(lacuna.erros ?? []).map((e) => e.fala), lacuna.outro ?? ''])
          expect([chave, texto, dizResposta(texto, adiante, item.prompt)]).toEqual([
            chave,
            texto,
            [],
          ])
      }
      // O "No vídeo:" do Arquiteto vem da fonte dos vídeos (o coordenador copia); antes da cópia, o do
      // protótipo continua.
      const rever = REVER_DO_ARQUITETO[aula]?.[m - 1]
      if (rever) {
        expect(item.rever).toBe(rever)
        const todasDaAula = (AULAS_ARQUITETO[aula] ?? []).flatMap((x) =>
          sol(x).registro.map((l) => l.certo),
        )
        expect([chave, dizResposta(rever, todasDaAula, item.prompt)]).toEqual([chave, []])
      } else expect(item.rever).toBe(AULAS_ARQUITETO_BASE[aula]?.[m - 1]?.rever as never)
    }
  })

  test('`semAntecipar`: as falas do molde não antecipam a lacuna; sem o campo, a fala é a de antes', () => {
    const base = (aula: number, m: 1 | 2) => {
      const item = AULAS_ARQUITETO_BASE[aula]?.[m - 1]
      if (!item) throw new Error(`Base ausente: ${aula}-${m}`)
      return item
    }
    const meu = (aula: number, m: 1 | 2) => {
      const item = AULAS_ARQUITETO[aula]?.[m - 1]
      if (!item) throw new Error(`Momento ausente: ${aula}-${m}`)
      return item
    }
    const fala = (item: AulaFaiscaMomento, patch: Record<string, unknown>) =>
      check(item, { ...patch, previsao: 0 }).feedback
    // O campo está ligado só nos momentos do Arquiteto com estas mecânicas, nunca no protótipo.
    for (const aula of [32, 36, 37, 38])
      for (const m of [1, 2] as const) {
        expect((meu(aula, m).config as { semAntecipar?: true }).semAntecipar).toBe(true)
        expect('semAntecipar' in base(aula, m).config).toBe(false)
      }
    // O campo é `true` ou ausente.
    expect(() =>
      FaiscaGameConfigSchema.parse({ ...meu(32, 1).config, semAntecipar: false }),
    ).toThrow()

    // 32, momento 1: a fala que pede a sobra (antes, com o produto das caixas cheias).
    expect(fala(meu(32, 1), { caixas: [...vezes(7, 6), 0, 0] })).toBe(
      'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.',
    )
    expect(fala(base(32, 1), { caixas: [...vezes(6, 5), 0, 0] })).toBe(
      '6 caixas cheias: 6 × 5 = 30. Quantas peças sobraram? Escreva no registro.',
    )
    // 32, momento 2: a caixa da sobra (antes, com o tamanho da sobra).
    expect(fala(base(32, 2), { caixas: [...vezes(7, 6), 5, 0], registro: [7] })).toBe(
      'A caixa com as 5 da sobra também conta.',
    )
    // 36, momento 1: os retornos de coluna (antes, com as fichas da coluna).
    expect(fala(meu(36, 1), { trocas: [1, 1, 1, 0], registro: [6, 7] })).toBe(
      'Depois de trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.',
    )
    expect(fala(meu(36, 1), { trocas: [1, 1, 1, 0], registro: [6, 5] })).toBe(
      'Confira no quadro quantas fichas há nas dezenas agora e tire as da conta de baixo.',
    )
    expect(fala(base(36, 1), { trocas: [1, 1, 0, 0], registro: [0, 5, 3] })).toBe(
      'Depois de trocar, a ordem fica com uma a menos: são 9.',
    )
    expect(fala(base(36, 1), { trocas: [1, 1, 0, 0], registro: [0, 6] })).toBe(
      'Confira no quadro: são 10 dezenas; tire 5.',
    )
    // 37, momento 1: o corte errado (antes, com o corte certo).
    expect(fala(meu(37, 1), { corteLargura: 0 })).toBe(
      'Corte em dezenas e unidades: quantas dezenas inteiras cabem no 32?',
    )
    expect(fala(base(37, 1), { corteLargura: 0 })).toBe('Corte em dezenas e unidades: 20 e 6.')
    // 38, momento 1: a fala do registro (antes, com o que sobrou).
    expect(fala(meu(38, 1), { tiradas: aulaDivisaoEtapas(2130, 7) })).toBe(
      'Não cabe mais nenhum grupo de 7. Agora o registro: some os grupos de cada etapa.',
    )
    expect(fala(base(38, 1), { tiradas: aulaDivisaoEtapas(1125, 7) })).toBe(
      'Sobram 5. Agora o registro: quantos grupos de 7 ao todo?',
    )
  })

  test('o caso é diferente do de todas as outras faixas e das outras aulas do Arquiteto', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        visionario: AULAS_VISIONARIO,
        realizador: AULAS_REALIZADOR,
      }
    for (const { aula, chave, item } of todos()) {
      const meu = casoDaConfig(item.config)
      const mecanica = cfg(item).mechanic
      let comparados = 0
      for (const [faixa, catalogo] of Object.entries(outras))
        for (const [outra, momentos] of Object.entries(catalogo))
          for (const [i, x] of momentos.entries()) {
            if (x.config.mechanic !== mecanica) continue
            comparados++
            expect([chave, `${faixa}/${outra}/${i + 1}`, casoDaConfig(x.config)]).not.toEqual([
              chave,
              `${faixa}/${outra}/${i + 1}`,
              meu,
            ])
            expect([chave, x.prompt]).not.toEqual([chave, item.prompt])
          }
      expect(comparados).toBeGreaterThanOrEqual(4)
      for (const [outra, par] of Object.entries(AULAS_ARQUITETO))
        for (const [i, x] of par.entries()) {
          if (x.config.mechanic !== mecanica || (Number(outra) === aula && x === item)) continue
          expect([chave, `arquiteto/${outra}/${i + 1}`, casoDaConfig(x.config)]).not.toEqual([
            chave,
            `arquiteto/${outra}/${i + 1}`,
            meu,
          ])
        }
    }
  })
})
