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
import type { CasoDoRealizador } from '../src/activity-games/explorador/realizador-casos'
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR3_AULAS } from '../src/activity-games/explorador/rr3-aulas'
import { RR4_AULAS } from '../src/activity-games/explorador/rr4-aulas'
import { CASOS_RV9 } from '../src/activity-games/explorador/rv9-casos'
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
 * O caso próprio do Realizador nas aulas 48 a 54 (módulo 9, revisão de 22/12/2026): cada momento com
 * números que nenhuma outra faixa, nenhum protótipo e nenhuma outra aula do Realizador usa na mesma
 * mecânica, a resposta recalculada pela mecânica, a previsão nova, a situação nova do protótipo com a
 * fala da razão certa igual à festa nova, e nenhuma dica, previsão, retorno ou "No vídeo:" que diga a
 * resposta de uma lacuna ainda vazia.
 */

const AULAS = [48, 49, 50, 51, 52, 53, 54] as const
const MECANICA: Readonly<Record<number, string>> = {
  48: 'aula_con_codigo',
  49: 'aula_con_guardar',
  50: 'aula_con_unidade',
  51: 'aula_con_tempo',
  52: 'aula_con_retangulos',
  53: 'aula_con_aros',
  54: 'aula_con_trocas',
}

type Patch = Record<string, unknown>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
type Sol = Readonly<{
  registro: readonly Lacuna[]
  explanation: string
  previsao: number
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>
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
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )
const decides = (item: AulaFaiscaMomento, before: Patch, after: Patch) =>
  faiscaGameDecides(item.config, stateOf(item, before), stateOf(item, after))

function base(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_REALIZADOR_BASE[aula]?.[m - 1]
  if (!item) throw new Error(`Base ausente: ${aula}-${m}`)
  return item
}
function todos() {
  return AULAS.flatMap((aula) => {
    const par = AULAS_REALIZADOR[aula]
    if (!par) throw new Error(`Aula ausente: ${aula}`)
    return par.map((item, i) => {
      const caso = CASOS_RV9[aula]?.[i]
      if (!caso) throw new Error(`Caso ausente: ${aula}-${i + 1}`)
      const m = (i + 1) as 1 | 2
      return { aula, m, chave: `${aula}-${m}`, item, caso, proto: base(aula, m) }
    })
  })
}
const prever = (caso: CasoDoRealizador) => {
  if (!caso.prever) throw new Error('Sem previsão no caso.')
  return caso.prever
}

const cheias = (n: number, cabe: number, resto: number[]) => [
  ...Array.from({ length: n }, () => cabe),
  ...resto,
]
const PESOS_1 = [200, 200, 200, 200, 20, 20, 20]
const PESOS_2 = [100, 100, 100, 15, 15, 15]
// As jogadas que chegam ao fim do brinquedo, com os números do caso próprio.
const VENCE: Readonly<Record<string, Patch>> = {
  '48-1': { tirados: [5, 5], registro: [12, 6, 17] },
  '48-2': { registro: [14, 9, 32] },
  '49-1': { caixas: cheias(8, 6, [4]), registro: [4, 9] },
  '49-2': { caixas: cheias(7, 5, [2, 0]), registro: [8] },
  '50-1': { registro: [7000, 860], pesos: PESOS_1 },
  '50-2': { registro: [9000, 345], pesos: PESOS_2 },
  '51-1': { andou: 7, registro: [25, 150] },
  '51-2': { andou: 11, registro: [300] },
  '52-1': { lista: [[3, 5]], registro: [16], escolha: 1 },
  '52-2': {
    lista: [
      [1, 14],
      [2, 7],
    ],
    registro: [30, 18],
    escolha: 1,
  },
  '53-1': { regiao: 1, registro: [35, 22, 74] },
  '53-2': { regiao: 1, registro: [108] },
  '54-1': { trocas: [1, 1, 1, 0], registro: [8, 6, 4, 3, 8030] },
  '54-2': { trocas: [1, 1, 1, 0], registro: [3255, 6002] },
}
/** As respostas certas de cada lacuna, pela conta (não pela própria solução). */
const RESPOSTAS: Readonly<Record<string, readonly number[]>> = {
  '48-1': [17 - 5, (17 - 5) / 2, 17],
  '48-2': [28 / 2, 23 - 28 / 2, 2 * (23 - 28 / 2) + 28 / 2],
  '49-1': [52 % 6, Math.ceil(52 / 6)],
  '49-2': [Math.ceil(37 / 5)],
  '50-1': [7 * 1000, 7 * 1000 - 6140],
  '50-2': [9 * 1000, 9 * 1000 - 8655],
  '51-1': [7 * 60 - (6 * 60 + 35), 6 * 60 + 35 + 175 - 7 * 60],
  '51-2': [13 * 60 + 30 + 330 - 14 * 60],
  '52-1': [2 * (3 + 5)],
  '52-2': [2 * (1 + 14), 2 * (2 + 7)],
  '53-1': [52 - 17, 39 - 17, 52 + 39 - 17],
  '53-2': [76 + 63 - 31],
  '54-1': [8, 6, 4, 3, 8030],
  '54-2': [6002 - 2747, 6002],
}
// Os erros típicos do brinquedo e a fala exata (depois da previsão).
const ERRO: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '48-1': [
    [
      { tirados: [5, 5], registro: [22] },
      '22 é 17 mais 5. Tirar é menos: conte o que ficou do lado do 17.',
    ],
    [
      { tirados: [5, 5], registro: [12, 24] },
      '24 é 12 vezes 2. Repartir é dividir: 12 em 2 partes iguais.',
    ],
    [{ tirados: [5, 5], registro: [12, 6, 11] }, 'São duas peças iguais, e mais 5.'],
  ],
  '48-2': [
    [{ registro: [13] }, '13 mais 13 dá 26, não 28.'],
    [{ registro: [14, 9, 37] }, 'A pista 3 tem duas luas e uma estrela, não duas estrelas.'],
  ],
  '49-1': [
    [
      { caixas: cheias(8, 6, [0]), registro: [48] },
      '48 já estão nas caixas. Quantas ficaram fora?',
    ],
    [
      { caixas: cheias(8, 6, [4]), registro: [4, 8] },
      'As 4 peças que sobraram também precisam de caixa.',
    ],
  ],
  '49-2': [
    [{ caixas: cheias(7, 5, [2, 0]), registro: [7] }, 'A caixa da sobra também conta.'],
    [
      { caixas: cheias(7, 5, [0, 0]), registro: [7] },
      'Sobraram peças fora. Elas também precisam de caixa.',
    ],
  ],
  '50-1': [
    [{ registro: [700] }, '1 kg são 1000 g. 700 g não chega nem a 1 kg.'],
    [{ registro: [7000, 6133], pesos: PESOS_1 }, '7 está em quilos e 6140 em gramas.'],
    [{ registro: [7000, 1860], pesos: PESOS_1 }, 'Confira: 6140 + 1860 passa de 7000.'],
  ],
  '50-2': [
    [{ registro: [9] }, '9 é em quilos. Aqui vai em gramas: 1 kg são 1000 g.'],
    [{ registro: [9000, 245], pesos: PESOS_2 }, 'Confira somando: 8655 + 245 não chega a 9000.'],
  ],
  '51-1': [
    [{ andou: 1, registro: [35] }, '35 é o minuto do começo. Conte de 6h35 até 7h.'],
    [
      { andou: 7, registro: [25, 140] },
      'Esse tirou 35, o minuto do relógio. Tire só o pedaço antes das 7h.',
    ],
  ],
  '51-2': [
    [{ andou: 11, registro: [330] }, '330 é o simulado todo.'],
    [{ andou: 11, registro: [30] }, 'Esses 30 minutos ficam antes das 14h.'],
  ],
  '52-1': [
    [
      { lista: [[3, 5]], registro: [15] },
      '15 são os quadradinhos de dentro. Some os 4 lados: 3 + 5 + 3 + 5.',
    ],
  ],
  '52-2': [
    [
      {
        lista: [
          [1, 14],
          [2, 7],
        ],
        registro: [30, 9],
      },
      'Isso é só a metade. Some os 4 lados: 2 + 7 + 2 + 7.',
    ],
  ],
  '53-1': [
    [{ regiao: 1, registro: [52] }, '52 conta também os 17 do meio. Só A é sem eles.'],
    [{ regiao: 1, registro: [35, 22, 91] }, 'Os 17 do meio foram contados duas vezes.'],
  ],
  '53-2': [[{ regiao: 1, registro: [139] }, 'Os 31 do meio foram contados duas vezes.']],
  '54-1': [
    [
      { trocas: [1, 1, 1, 0], registro: [8, 6, 4, 3, 1094] },
      'Para conferir, some: 3468 mais 4562.',
    ],
    [
      { trocas: [1, 1, 1, 0], registro: [8, 6, 4, 3, 7920] },
      'Faltou o vai-um: quando passa de 9, troque 10 por 1 da ordem de cima.',
    ],
  ],
  '54-2': [
    [{ registro: [4745] }, 'Em cada ordem você tirou o menor do maior. Quando falta, troque.'],
    [{ registro: [3355] }, 'Depois de trocar, a ordem de cima fica com uma a menos.'],
    [
      { registro: [3255, 5992] },
      'Faltou o vai-um: quando passa de 9, troque 10 por 1 da ordem de cima.',
    ],
  ],
}
const vence = (chave: string) => {
  const v = VENCE[chave]
  if (!v) throw new Error(`Sem jogada: ${chave}`)
  return v
}

/** Os números escritos num texto (6h35 dá 6 e 35; 3,2 fica de fora; 1.080 vira 1080). */
const numeros = (texto: string) =>
  new Set(
    [...texto.replace(/(\d)\.(\d{3})/g, '$1$2').matchAll(/\d+(?:,\d+)?/g)]
      .map((m) => m[0])
      .filter((n) => !n.includes(',')),
  )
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
    semAntecipar: _a,
    ...resto
  } = config as Record<string, unknown>
  return resto
}

describe('aulas 48 a 54 do Realizador com caso próprio (módulo 9)', () => {
  test('o protótipo continua o mesmo; o caso entra só no catálogo do curso', () => {
    expect(Object.keys(CASOS_RV9).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) {
      const prototipo = aula <= 52 ? RR3_AULAS[aula] : RR4_AULAS[aula]
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(prototipo as never)
      expect(CASOS_RV9[aula]?.every((c) => c !== null)).toBe(true)
    }
    expect(RR3_AULAS[48]?.[0].prompt).toBe(
      'As duas peças são iguais. Tire 6 cubinhos dos dois lados, um de cada vez.',
    )
    expect(RR3_AULAS[49]?.[0].prompt).toBe(
      'Guarde as 31 peças. Cabem 5 em cada caixa. Toque numa caixa para encher.',
    )
    expect((RR4_AULAS[54]?.[1].config as unknown as { a: number }).a).toBe(3005)
    for (const { item, caso, proto } of todos()) {
      expect(item.prompt).toBe((caso.prompt ?? proto.prompt) as never)
      // Só o momento 2 da aula 48 guarda a fala do começo (a do brinquedo, sem números).
      if (caso.prompt) expect(item.prompt).not.toBe(proto.prompt)
      else
        expect(item.prompt).toBe(
          'Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1.',
        )
    }
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { aula, m, chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect([chave, faiscaGameSolutionIssue(config, solution)]).toEqual([chave, null])
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as never)
      expect(cfg(item).momento).toBe(m)
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(start.play).toMatchObject({
        previsao: null,
        situacaoMetodo: null,
        situacaoRazao: null,
      })
      for (const chaveFora of ['porque', 'revisao', 'fronteira']) {
        expect(chaveFora in item.config).toBe(false)
        expect(chaveFora in item.solution).toBe(false)
      }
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
      for (const segredo of ['"solution"', '"falas"', '"falasMetodos"', '"certa"', '"certo"'])
        expect(learner).not.toContain(segredo)
      expect(learner).not.toContain('explanation')
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).situacao.contexto)
    }
  })

  test('as respostas da solução são as da conta, e a festa diz a resposta final', () => {
    for (const { chave, item } of todos()) {
      const certos = sol(item).registro.map((l) => l.certo)
      expect([chave, certos]).toEqual([chave, RESPOSTAS[chave] as never])
      const final = chave === '54-1' ? 8030 - 4562 : (certos.at(-1) as number)
      expect([chave, numeros(sol(item).explanation).has(String(final))]).toEqual([chave, true])
    }
  })

  test('a previsão é a do caso; a situação nova é a do protótipo, com a razão certa na festa', () => {
    for (const { chave, item, caso, proto } of todos()) {
      const p = prever(caso)
      expect(cfg(item).previsao).toEqual({ pergunta: p.pergunta, opcoes: p.opcoes })
      expect(sol(item).previsao).toBe(p.certo)
      expect(p.certo).toBeLessThan(p.opcoes.length)
      expect(cfg(item).previsao).not.toEqual(cfg(proto).previsao)
      // A situação continua a do protótipo (de adulto, com as contas conferidas na revisão).
      expect(cfg(item).situacao).toEqual(cfg(proto).situacao)
      const s = sol(item).situacao
      const b = sol(proto).situacao
      expect(s.metodo).toBe(b.metodo)
      expect(s.certa).toBe(b.certa)
      expect(s.falasMetodos).toEqual(b.falasMetodos)
      expect(s.falasMetodos[s.metodo]).toMatch(/^É a mesma (matemática|ideia) da aula/)
      for (const [i, fala] of s.falas.entries())
        expect([chave, i, fala]).toEqual([
          chave,
          i,
          i === s.certa ? sol(item).explanation : (b.falas[i] as string),
        ])
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede o caminho', () => {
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
      expect([chave, check(item, { ...jogada, previsao: p.certo })]).toMatchObject([
        chave,
        { result: 'not_yet', feedback: K_SITUACAO_PEDIDO, marks: ['situacao', 'previsao-certa'] },
      ])
      expect(check(item, { ...jogada, previsao: outra })).toMatchObject({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        marks: ['situacao', 'previsao-diferente'],
      })
    }
  })

  test('o caminho errado devolve a fala dele; o certo pede a razão; a errada, o porquê; a certa passa', () => {
    for (const { chave, item, caso } of todos()) {
      const s = sol(item).situacao
      const jogada = { ...vence(chave), previsao: prever(caso).certo }
      for (const i of [0, 1, 2]) {
        if (i === s.metodo) continue
        const metodo = { ...jogada, situacaoMetodo: i }
        expect([chave, check(item, metodo)]).toEqual([
          chave,
          {
            result: 'not_yet',
            feedback: s.falasMetodos[i]!,
            summary: expect.any(String),
            marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
          },
        ])
        expect(decides(item, jogada, metodo)).toBe(true)
      }
      const achou = { ...jogada, situacaoMetodo: s.metodo }
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: s.falasMetodos[s.metodo]!,
        summary: expect.any(String),
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2]) {
        if (i === s.certa) continue
        const razao = { ...achou, situacaoRazao: i }
        expect(check(item, razao)).toEqual({
          result: 'not_yet',
          feedback: s.falas[i]!,
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
        expect(decides(item, achou, razao)).toBe(true)
      }
      const certa = { ...achou, situacaoRazao: s.certa }
      expect(check(item, certa)).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(decides(item, achou, certa)).toBe(true)
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata', () => {
    for (const { chave, item, caso } of todos()) {
      const erros = ERRO[chave]
      if (!erros?.length) throw new Error(`Sem erro: ${chave}`)
      const p = prever(caso).certo
      for (const [jogada, fala] of erros) {
        expect(check(item, jogada)).toMatchObject({ marks: ['previsao'] })
        const avaliado = check(item, { ...jogada, previsao: p })
        expect([chave, avaliado]).toMatchObject([chave, { result: 'not_yet', feedback: fala }])
        expect(avaliado.marks).toContain('lacuna')
        expect(avaliado.marks).not.toContain('situacao')
        // Com o brinquedo errado, tocar no caminho certo não adianta.
        expect(
          check(item, { ...jogada, previsao: p, situacaoMetodo: sol(item).situacao.metodo })
            .feedback,
        ).toBe(fala)
      }
    }
  })

  test('nenhuma dica, previsão, retorno ou "No vídeo:" diz uma resposta ainda não preenchida', () => {
    for (const { aula, m, chave, item, proto } of todos()) {
      const registro = sol(item).registro
      const respostas = registro.map((l) => l.certo)
      // Na aula 54, momento 1, as lacunas são os algarismos: o resultado inteiro também é resposta.
      const todas = chave === '54-1' ? [...respostas, 8030 - 4562] : respostas
      const p = cfg(item).previsao
      for (const texto of [...item.hints, p.pergunta, ...p.opcoes])
        expect([chave, texto, dizResposta(texto, todas, item.prompt)]).toEqual([chave, texto, []])
      // O retorno de uma lacuna pode citar as de antes (já preenchidas), nunca a dela nem as de depois.
      for (const [i, lacuna] of registro.entries()) {
        const adiante = respostas.slice(i)
        if (chave === '54-1' && i < 4) adiante.push(8030 - 4562)
        for (const texto of [...(lacuna.erros ?? []).map((e) => e.fala), lacuna.outro ?? ''])
          expect([chave, texto, dizResposta(texto, adiante, item.prompt)]).toEqual([
            chave,
            texto,
            [],
          ])
      }
      // O "No vídeo:" vem da fonte dos vídeos (o coordenador copia); antes da cópia, o do protótipo.
      const rever = REVER_DO_REALIZADOR[aula]?.[m - 1]
      if (rever) {
        expect(item.rever).toBe(rever)
        expect(rever).not.toMatch(/\d/)
      } else expect(item.rever).toBe(proto.rever)
    }
  })

  test('`semAntecipar`: ligado em guardar e nas trocas; sem ele, a fala é a de antes', () => {
    const fala = (item: AulaFaiscaMomento, patch: Patch) =>
      check(item, { ...patch, previsao: 0 }).feedback
    const meu = (aula: number, m: 1 | 2) => {
      const item = AULAS_REALIZADOR[aula]?.[m - 1]
      if (!item) throw new Error(`Momento ausente: ${aula}-${m}`)
      return item
    }
    for (const aula of [49, 54])
      for (const m of [1, 2] as const) {
        expect((meu(aula, m).config as { semAntecipar?: true }).semAntecipar).toBe(true)
        expect('semAntecipar' in base(aula, m).config).toBe(false)
      }
    for (const aula of [48, 50, 51, 52, 53])
      for (const m of [1, 2] as const) expect('semAntecipar' in meu(aula, m).config).toBe(false)

    // 49, momento 1: a fala que pede a sobra (antes, com a conta das caixas cheias).
    expect(fala(meu(49, 1), { caixas: cheias(8, 6, [0]) })).toBe(
      'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.',
    )
    expect(fala(base(49, 1), { caixas: cheias(6, 5, [0, 0]) })).toBe(
      '6 caixas cheias: 6 × 5 = 30. Quantas peças sobraram? Escreva no registro.',
    )
    // 49, momento 2: a caixa da sobra (antes, com as peças da sobra).
    expect(fala(base(49, 2), { caixas: cheias(7, 6, [5, 0]), registro: [7] })).toBe(
      'A caixa com as 5 da sobra também conta.',
    )
    // 54, momento 1: o retorno da coluna (sem dizer as fichas dela).
    expect(fala(meu(54, 1), { trocas: [1, 1, 1, 0], registro: [8, 7] })).toBe(
      'Depois de trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.',
    )
    expect(fala(meu(54, 1), { trocas: [1, 1, 1, 0], registro: [8, 5] })).toBe(
      'Confira no quadro quantas fichas há nas dezenas agora e tire as da conta de baixo.',
    )
  })

  test('o caso é diferente do de todas as outras faixas, dos protótipos e das outras aulas do Realizador', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        arquiteto: AULAS_ARQUITETO,
        'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
        visionario: AULAS_VISIONARIO,
        'visionario-prototipo': AULAS_VISIONARIO_BASE,
        'realizador-prototipo': AULAS_REALIZADOR_BASE,
      }
    for (const { aula, chave, item, caso } of todos()) {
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
            if (caso.prompt) expect([chave, x.prompt]).not.toEqual([chave, item.prompt])
          }
      expect(comparados).toBeGreaterThanOrEqual(10)
      for (const [outra, par] of Object.entries(AULAS_REALIZADOR))
        for (const [i, x] of par.entries()) {
          if (x.config.mechanic !== mecanica || (Number(outra) === aula && x === item)) continue
          expect([chave, `realizador/${outra}/${i + 1}`, casoDaConfig(x.config)]).not.toEqual([
            chave,
            `realizador/${outra}/${i + 1}`,
            meu,
          ])
        }
    }
  })
})
