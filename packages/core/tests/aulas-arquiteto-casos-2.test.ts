import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { CASOS_QA2 } from '../src/activity-games/explorador/qa2-casos'
import { QR1_AULAS } from '../src/activity-games/explorador/qr1-aulas'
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
 * O caso próprio do Arquiteto nas aulas 5 a 9 (módulo 2 da revisão de 22/12/2026,
 * `explorador/qa2-casos.ts`), contra o catálogo que o curso usa (`AULAS_ARQUITETO`).
 */

type Patch = Record<string, unknown>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly Readonly<{ valor: number; fala: string }>[]
  outro?: string
}>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  plano: readonly string[]
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{
    titulo: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
  }>
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro: readonly Lacuna[]
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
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

const AULAS = [5, 6, 7, 8, 9] as const
const MECANICA: Readonly<Record<number, string>> = {
  5: 'aula_con_caixas',
  6: 'aula_inv_sinais',
  7: 'aula_inv_restos',
  8: 'aula_inv_paridade',
  9: 'aula_inv_barras',
}

// As jogadas do brinquedo que chegam ao fim.
const em = (...caixas: number[]) => caixas.map((caixa, peca) => ({ peca, caixa }))
const oitoCaixas = em(0, 1, 0, 1, 0, 1, 0, 1)
const noveCaixas = em(0, 1, 0, 1, 0, 1, 0, 1, 0)
const dozeCaixas = em(0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2)
const trezeCaixas = em(0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 1)
const sobra = { grupos: 4, viuSobra: true }
const trio = { trio: 1, grupos: [[0], [1], [2]], paridade: ['impar', 'impar'] }
const tres = [
  { r: 0, c: 0, d: 'h' },
  { r: 0, c: 2, d: 'v' },
  { r: 2, c: 0, d: 'h' },
]
const juntos = [[0, 1, 2]]

const VENCE: Readonly<Record<string, Patch>> = {
  '5-1': { postas: noveCaixas, registro: [8, 9] },
  '5-2': { postas: trezeCaixas, registro: [13] },
  '6-1': { A: 4, B: 3, registro: [54, 72] },
  '6-2': { A: 5, B: 2, registro: [70] },
  '7-1': { ...sobra, registro: [4, 3] },
  '7-2': { testes: [0, 1], registro: [4, 4, 4] },
  '8-1': { ...trio, registro: [27] },
  '8-2': { dominos: tres, contou: true, registro: [1] },
  '9-1': { pedaco: 'volta', registro: [16, 8, 19] },
  '9-2': { pedaco: 'fora', registro: [22] },
}

/** Os erros típicos do brinquedo: a jogada e a fala exata (depois da previsão). */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '5-1': [
    [{ postas: em(0, 0, 0, 0, 0) }, 'Com 5 numa caixa ficou fácil. Espalhe.'],
    [{ postas: oitoCaixas, registro: [7] }, 'Conte as peças nas duas caixas, com 4 em cada.'],
    [{ postas: noveCaixas, registro: [8, 8] }, 'Com 8 dá para não ter 5. Conte a peça a mais.'],
  ],
  '5-2': [
    [{ postas: trezeCaixas, registro: [12] }, 'Com 12 todas ficam com 4.'],
    [{ postas: trezeCaixas, registro: [15] }, '15 é 5 em todas. Basta uma caixa com 5.'],
    [
      { postas: trezeCaixas, registro: [5] },
      '5 é numa caixa só, se tiver sorte. Garantir é no pior caso.',
    ],
    [{ postas: dozeCaixas }, 'Todas com 4: é o pior caso. E a próxima peça?'],
  ],
  '6-1': [
    [{ A: 2, registro: [60] }, '60 é 36 + 24, o passo de B. A toca a cada 18 s.'],
    [
      { A: 2, registro: [50] },
      'Os toques de A vão de 18 em 18. Confira o toque que vem depois do 36.',
    ],
    [{ A: 4, B: 3, registro: [54, 432] }, '18 × 24 também é um encontro, mas não o primeiro.'],
    [{ A: 4, B: 3, registro: [54, 42] }, 'Somar não dá o encontro: 42 não é múltiplo de 18.'],
    [{ A: 4, B: 3, registro: [54, 48] }, 'Aos 48 s só o apito B toca.'],
    [{ A: 4, B: 3, registro: [54, 36] }, 'Aos 36 s só o sino A toca.'],
    [{ A: 4, B: 3, registro: [54, 144] }, '144 também é encontro, mas antes já tocaram juntos.'],
  ],
  '6-2': [
    [{ A: 2, B: 2, registro: [490] }, 'Também é encontro, mas antes já tocaram juntos.'],
    [{ A: 2, B: 2, registro: [49] }, 'Somar não dá o encontro: A não toca aos 49.'],
    [{ A: 2, B: 2, registro: [35] }, 'A toca aos 14, 28, 42: não toca aos 35.'],
    [
      { A: 2, B: 2, registro: [28] },
      'A toca aos 28, mas B não: confira os toques de B, de 35 em 35.',
    ],
  ],
  '7-1': [
    [{ ...sobra, registro: [3] }, 'Com 7 sobrando, ainda cabe um grupo de 4.'],
    [{ ...sobra, registro: [5] }, '5 grupos de 4 pedem 20 peças, e só há 19.'],
    [
      { ...sobra, registro: [4, 5] },
      'O resto é sempre menor que 4. Com 5 soltas, ainda cabe um grupo.',
    ],
    [{ ...sobra, registro: [4, 0] }, 'Ainda tem peça fora das bandejas. Olhe a sobra.'],
  ],
  '7-2': [
    [{ testes: [0], registro: [6] }, '6 é só 2 × 3. Falta o + 5 da máquina.'],
    [{ testes: [0], registro: [3] }, '3 são as voltas completas. O resto é onde o ponteiro parou.'],
    [{ testes: [0, 1], registro: [4, 4, 8] }, 'O resto por 7 vai de 0 a 6.'],
  ],
  '8-1': [
    [{ grupos: juntos, registro: [16] }, '16 é a soma de só dois cartões. Falta o terceiro.'],
    [{ grupos: juntos, registro: [20] }, '20 é a soma de só dois cartões. Falta o terceiro.'],
    [{ grupos: juntos, registro: [26] }, 'Some os três cartões: junte dois e depois o terceiro.'],
  ],
  '8-2': [
    [
      { dominos: tres, contou: true, registro: [0] },
      '9 é ímpar: de 2 em 2, não fecha. Olhe a casa 9.',
    ],
    [
      { dominos: tres, contou: true, registro: [4] },
      '4 são os dominós que cabem. A pergunta é quantas casas sobram.',
    ],
    [{ dominos: tres, contou: true, registro: [3] }, 'Se sobram 3, ainda cabe mais um dominó.'],
  ],
  '9-1': [
    [{ pedaco: 'fora', registro: [38] }, 'Tire o pedaço: 27 menos 11, não mais.'],
    [
      { pedaco: 'fora', registro: [20] },
      'Tire a diferença da soma: o que sobra são duas barras iguais.',
    ],
    [{ pedaco: 'fora', registro: [16, 7] }, 'Reparta em 2 barras iguais: cada uma é o menor.'],
    [{ pedaco: 'volta', registro: [16, 8, 8] }, 'Esse é o menor. O maior tem o pedaço 11 a mais.'],
    [{ pedaco: 'volta', registro: [16, 8, 16] }, 'Essas são as duas barras iguais juntas.'],
    [{ pedaco: 'volta', registro: [16, 8, 27] }, '27 é a soma dos dois.'],
  ],
  '9-2': [
    [{ pedaco: 'fora', registro: [13] }, 'Esse é o menor. Devolva o pedaço ao maior.'],
    [{ pedaco: 'fora', registro: [44] }, '44 é 35 + 9: essa conta pega o maior duas vezes.'],
    [{ pedaco: 'fora', registro: [26] }, '26 são as duas barras iguais juntas. Falta repartir.'],
    [
      { pedaco: 'fora', registro: [20] },
      'Sem o pedaço, reparta; depois devolva o pedaço ao maior.',
    ],
  ],
}

/** O caso de cada momento (a config sem tema, plano e o passo do Arquiteto) e as respostas. */
const CASO: Readonly<Record<string, Readonly<{ caso: Patch; respostas: readonly number[] }>>> = {
  '5-1': {
    caso: { mechanic: 'aula_con_caixas', caixas: 2, limite: 4, pecas: 10, lacunas: [1, 1] },
    respostas: [8, 9],
  },
  '5-2': {
    caso: { mechanic: 'aula_con_caixas', caixas: 3, limite: 4, pecas: 15, lacunas: [2] },
    respostas: [13],
  },
  '6-1': {
    caso: {
      mechanic: 'aula_inv_sinais',
      a: 18,
      b: 24,
      ate: 96,
      marca: 6,
      brilho: true,
      multiplos: true,
    },
    respostas: [54, 72],
  },
  '6-2': {
    caso: {
      mechanic: 'aula_inv_sinais',
      a: 14,
      b: 35,
      ate: 98,
      marca: 7,
      brilho: false,
      multiplos: false,
    },
    respostas: [70],
  },
  '7-1': {
    caso: { mechanic: 'aula_inv_restos', divisor: 4, pecas: 19, semAntecipar: true },
    respostas: [4, 3],
  },
  '7-2': {
    caso: {
      mechanic: 'aula_inv_restos',
      divisor: 7,
      cartoes: [10, 17, 31],
      vezes: 2,
      mais: 5,
      semAntecipar: true,
    },
    respostas: [4],
  },
  '8-1': {
    caso: {
      mechanic: 'aula_inv_paridade',
      trios: [
        [7, 9, 11],
        [1, 5, 13],
      ],
      semAntecipar: true,
    },
    respostas: [27],
  },
  '8-2': { caso: { mechanic: 'aula_inv_paridade', lado: 3, semAntecipar: true }, respostas: [1] },
  '9-1': {
    caso: { mechanic: 'aula_inv_barras', soma: 27, diferenca: 11 },
    respostas: [16, 8, 19],
  },
  '9-2': { caso: { mechanic: 'aula_inv_barras', soma: 35, diferenca: 9 }, respostas: [22] },
}

/** O protótipo de antes (o Construtor 15 e o Inventor 5 a 8), que não muda. */
const PROTOTIPO: Readonly<Record<string, Patch>> = {
  '5-1': { mechanic: 'aula_con_caixas', caixas: 2, limite: 3, pecas: 8, lacunas: [1, 1] },
  '5-2': { mechanic: 'aula_con_caixas', caixas: 4, limite: 3, pecas: 16, lacunas: [2] },
  '6-1': {
    mechanic: 'aula_inv_sinais',
    a: 12,
    b: 18,
    ate: 72,
    marca: 6,
    brilho: true,
    multiplos: true,
  },
  '6-2': {
    mechanic: 'aula_inv_sinais',
    a: 16,
    b: 24,
    ate: 96,
    marca: 8,
    brilho: false,
    multiplos: false,
  },
  '7-1': { mechanic: 'aula_inv_restos', divisor: 3, pecas: 16 },
  '7-2': { mechanic: 'aula_inv_restos', divisor: 5, cartoes: [7, 12, 17], vezes: 3, mais: 1 },
  '8-1': {
    mechanic: 'aula_inv_paridade',
    trios: [
      [3, 5, 7],
      [1, 9, 11],
    ],
  },
  '8-2': { mechanic: 'aula_inv_paridade', lado: 5 },
  '9-1': { mechanic: 'aula_inv_barras', soma: 7, diferenca: 3 },
  '9-2': { mechanic: 'aula_inv_barras', soma: 8, diferenca: 0 },
}

/**
 * O "No vídeo:" da fonte dos vídeos (`arquiteto_video/m2.py`), que o `rever_no_core.py` copia para
 * `rever-do-arquiteto.ts`. Cita frases ditas nos clipes 1 e 2, sem algarismos e sem resposta.
 */
const REVER_DA_FONTE: Readonly<Record<number, readonly [string, string]>> = {
  5: [
    'No vídeo: Quem garante não conta com a sorte. Monta o pior caso e põe mais um.',
    'No vídeo: Testar muitas vezes mostra o que é comum, não o que é garantido.',
  ],
  6: [
    'No vídeo: O primeiro encontro é o menor múltiplo comum, o MMC.',
    'No vídeo: Na decomposição, cada primo entra com a maior quantidade de vezes que aparece.',
  ],
  7: [
    'No vídeo: O resto precisa ser menor que o divisor.',
    'No vídeo: Só o resto importa. Troque o número pelo resto e faça a conta.',
  ],
  8: [
    'No vídeo: Cada ímpar é pares de bolinhas e uma sozinha. Duas sozinhas formam um par novo.',
    'No vídeo: Dominós sempre cobrem um número par de casas.',
  ],
  9: [
    'No vídeo: Tirando a diferença, sobram duas barras iguais ao menor.',
    'No vídeo: A resposta precisa valer nas duas condições do problema.',
  ],
}

/** A config sem o que não é o caso (o tema, o plano e o passo de cada faixa). */
function casoDe(config: unknown): Patch {
  const {
    tema: _t,
    plano: _p,
    previsao: _v,
    revisao: _r,
    porque: _q,
    momento: _m,
    fronteira: _f,
    situacao: _s,
    ...caso
  } = config as Patch
  return caso
}
/** O caso sem o interruptor `semAntecipar` (que muda as falas, não os números). */
function numerosDoCaso(config: unknown): Patch {
  const { semAntecipar: _s, ...caso } = casoDe(config)
  return caso
}
/** Os números inteiros escritos num texto. */
const numerosDe = (texto: string) => (texto.match(/\d+/g) ?? []).map(Number)
/** Os números da config do caso (os dados que a tela mostra). */
function dadosDe(item: AulaFaiscaMomento): Set<number> {
  const dados = new Set<number>(numerosDe(item.prompt))
  const anda = (v: unknown) => {
    if (typeof v === 'number') dados.add(v)
    else if (Array.isArray(v)) v.forEach(anda)
  }
  const { lacunas: _l, ...caso } = casoDe(item.config)
  Object.values(caso).forEach(anda)
  return dados
}

const todos = () =>
  AULAS.flatMap((aula) => {
    const par = AULAS_ARQUITETO[aula]
    if (!par) throw new Error(`Sem aula: ${aula}`)
    return par.map((item, i) => {
      const chave = `${aula}-${i + 1}`
      const caso = CASO[chave]
      if (!caso) throw new Error(`Sem caso: ${chave}`)
      return { aula, m: (i + 1) as 1 | 2, chave, item, ...caso, vence: VENCE[chave] ?? {} }
    })
  })
const pronto = (chave: string, item: AulaFaiscaMomento): Patch => ({
  ...VENCE[chave],
  previsao: sol(item).previsao,
})

const OUTRAS_FAIXAS = {
  explorador: AULAS_EXPLORADOR,
  construtor: AULAS_CONSTRUTOR,
  inventor: AULAS_INVENTOR,
  visionario: AULAS_VISIONARIO,
  realizador: AULAS_REALIZADOR,
  'arquiteto (protótipo)': AULAS_ARQUITETO_BASE,
} as const

describe('Arquiteto, módulo 2 (aulas 5 a 9): o caso próprio de cada momento', () => {
  test('as cinco aulas têm os dois momentos com caso próprio e a mecânica do protótipo', () => {
    expect(Object.keys(CASOS_QA2).map(Number)).toEqual([...AULAS])
    for (const aula of AULAS) {
      const casos = CASOS_QA2[aula]
      expect(casos?.[0]).not.toBeNull()
      expect(casos?.[1]).not.toBeNull()
    }
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      expect(cfg(item).plano.length).toBeGreaterThanOrEqual(2)
      expect(item.hints.length).toBeGreaterThanOrEqual(1)
    }
  })

  test('o protótipo (AULAS_ARQUITETO_BASE) continua o mesmo', () => {
    for (const aula of AULAS) {
      expect(AULAS_ARQUITETO_BASE[aula]).toBe(QR1_AULAS[aula] as never)
      for (const m of [1, 2] as const) {
        const base = AULAS_ARQUITETO_BASE[aula]?.[m - 1]
        if (!base) throw new Error(`Sem protótipo: ${aula}-${m}`)
        expect(casoDe(base.config)).toEqual(PROTOTIPO[`${aula}-${m}`] as Patch)
      }
    }
  })

  test('cada momento joga o caso novo, diferente de todos os das outras faixas com a mesma mecânica', () => {
    for (const { chave, item, caso } of todos()) {
      expect(casoDe(item.config)).toEqual(caso)
      for (const [faixa, catalogo] of Object.entries(OUTRAS_FAIXAS))
        for (const [aula, par] of Object.entries(catalogo))
          for (const [i, outro] of (par as readonly AulaFaiscaMomento[]).entries()) {
            if (outro.config.mechanic !== item.config.mechanic) continue
            const igual = Bun.deepEquals(numerosDoCaso(outro.config), numerosDoCaso(item.config))
            if (igual) throw new Error(`${chave} repete ${faixa} ${aula}-${i + 1}`)
          }
    }
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_ARQUITETO[aula] ?? []
      expect(numerosDoCaso(m1?.config)).not.toEqual(numerosDoCaso(m2?.config))
    }
  })

  test('cada momento é válido, sem erro editorial; a solução não vai para a tela', () => {
    for (const { item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(faiscaGameHasCheckButton(config)).toBe(false)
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
      for (const privado of ['explanation', 'falas', 'falasLinhas', 'errada', 'registro'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      expect(learner).toContain(cfg(item).revisao.titulo)
    }
  })

  test('a previsão e a revisão têm a forma certa', () => {
    for (const { item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(s.previsao).toBeGreaterThanOrEqual(0)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.revisao.linhas.length).toBe(s.revisao.falasLinhas.length)
      expect(s.revisao.falasLinhas[s.revisao.errada]).toBe('')
      for (const [i, fala] of s.revisao.falasLinhas.entries())
        if (i !== s.revisao.errada) expect(fala.length).toBeGreaterThan(0)
      expect(c.revisao.itens).toHaveLength(3)
      expect(s.revisao.falas[s.revisao.certo]).toBe(s.explanation)
      expect(c.revisao.pergunta).toContain(`linha ${s.revisao.errada + 1}`)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede a revisão com a comparação', () => {
    for (const { item, vence } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).previsao.pergunta,
        marks: ['previsao'],
      })
      expect(check(item, vence).marks).toEqual(['previsao'])
      const certa = sol(item).previsao
      expect(check(item, { ...vence, previsao: certa })).toEqual({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        summary: expect.any(String),
        marks: ['revisao', 'previsao-certa'],
      })
      const outra = certa === 0 ? 1 : 0
      expect(check(item, { ...vence, previsao: outra }).marks).toEqual([
        'revisao',
        'previsao-diferente',
      ])
    }
  })

  test('na revisão, a linha certa devolve a sua fala; a errada pede a correção; a certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item)
      const jogada = pronto(chave, item)
      for (const [i, fala] of s.revisao.falasLinhas.entries()) {
        if (i === s.revisao.errada) continue
        expect(decides(item, jogada, { ...jogada, revisaoLinha: i })).toBe(true)
        expect(check(item, { ...jogada, revisaoLinha: i })).toMatchObject({
          result: 'not_yet',
          feedback: fala,
          marks: ['revisao', `revisao-linha-${i}`, 'previsao-certa'],
        })
      }
      const errada = { ...jogada, revisaoLinha: s.revisao.errada }
      expect(check(item, errada)).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).revisao.pergunta,
        marks: ['revisao', 'revisao-corrigir', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.revisao.certo)) {
        expect(check(item, { ...errada, revisaoCorrecao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.revisao.falas[i] as string,
          marks: ['revisao', 'revisao-corrigir', `revisao-correcao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...errada, revisaoCorrecao: s.revisao.certo }
      expect(decides(item, errada, certa)).toBe(true)
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: s.explanation })
    }
  })

  test('os erros típicos do brinquedo dão a fala exata (depois da previsão), sem revisão', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: sol(item).previsao })
        expect(result.result).toBe('not_yet')
        expect(result.feedback).toBe(fala)
        expect(result.marks ?? []).not.toContain('revisao')
      }
    }
  })

  test('com semAntecipar (aulas 7 e 8), as falas fixas não dizem o número da lacuna ainda vazia', () => {
    const [r1, r2] = AULAS_ARQUITETO[7] ?? []
    const [p1] = AULAS_ARQUITETO[8] ?? []
    if (!r1 || !r2 || !p1) throw new Error('Sem as aulas 7 e 8')
    const casos: readonly (readonly [AulaFaiscaMomento, Patch, string])[] = [
      [r1, { grupos: 4 }, 'Ainda cabe outro? Tente mais um grupo de 4.'],
      [r1, sobra, 'Não cabe outro grupo de 4. Complete o registro: quantos grupos você fez?'],
      [r2, { testes: [0], registro: [4] }, 'Isso. Será sorte? Teste outro cartão.'],
      [
        r2,
        { testes: [0, 1], registro: [4, 4] },
        'De novo a mesma casa! Conclua: o resto é sempre quanto?',
      ],
      [p1, { grupos: juntos }, 'Os três juntos. Olhe a bolinha sozinha e complete a soma.'],
    ]
    for (const [item, patch, fala] of casos) {
      expect((item.config as Patch).semAntecipar).toBe(true)
      const result = check(item, { ...patch, previsao: sol(item).previsao })
      expect(result.result).toBe('not_yet')
      expect(result.feedback).toBe(fala)
    }
  })

  test('sem semAntecipar, as falas são as de antes (o mesmo caso e o Inventor 5 e 6 sem o campo)', () => {
    const sem = (item: AulaFaiscaMomento): AulaFaiscaMomento => {
      const { semAntecipar: _s, ...config } = item.config as Patch
      return { ...item, config: config as AulaFaiscaMomento['config'] }
    }
    const [r1, r2] = AULAS_ARQUITETO[7] ?? []
    const [p1] = AULAS_ARQUITETO[8] ?? []
    const [i5a, i5b] = AULAS_INVENTOR[5] ?? []
    const [i6] = AULAS_INVENTOR[6] ?? []
    if (!r1 || !r2 || !p1 || !i5a || !i5b || !i6) throw new Error('Sem os momentos')
    // O Inventor também liga o `semAntecipar` (revisão do Faça você de 22/12/2026): sem o campo, as
    // falas dos casos dele são as de antes.
    const casos: readonly (readonly [AulaFaiscaMomento, Patch, string])[] = [
      [sem(r1), { grupos: 4 }, '4 grupos. Ainda cabe outro? Tente mais um grupo de 4.'],
      [
        sem(r1),
        sobra,
        'Só sobra 3: não cabe outro grupo de 4. Complete o registro: quantos grupos?',
      ],
      [sem(r2), { testes: [0], registro: [4] }, 'Isso: resto 4. Será sorte? Teste outro cartão.'],
      [
        sem(r2),
        { testes: [0, 1], registro: [4, 4] },
        'De novo resto 4! Conclua: o resto é sempre quanto?',
      ],
      [
        sem(p1),
        { grupos: juntos },
        '27: ímpar. Uma bolinha ficou sem par. Complete: 7 + 9 + 11 = ?',
      ],
      [
        sem(i5a),
        { grupos: 5, viuSobra: true },
        'Só sobra 1: não cabe outro grupo de 3. Complete o registro: quantos grupos?',
      ],
      [sem(i5b), { testes: [0], registro: [2] }, 'Isso: resto 2. Será sorte? Teste outro cartão.'],
      [
        sem(i6),
        { grupos: juntos },
        '15: ímpar. Uma bolinha ficou sem par. Complete: 3 + 5 + 7 = ?',
      ],
    ]
    for (const [item, patch, fala] of casos) {
      const previsao = (item.solution as Patch).previsao
      const result = check(item, { ...patch, ...(previsao === undefined ? {} : { previsao }) })
      expect(result.result).toBe('not_yet')
      expect(result.feedback).toBe(fala)
    }
  })

  test('nenhuma dica, retorno ou previsão diz uma resposta ainda não preenchida', () => {
    for (const { chave, item, respostas } of todos()) {
      const dados = dadosDe(item)
      // A resposta que é um dado do caso (o 4 dos grupos de 4) a tela já mostra.
      const proibidas = (desde: number) =>
        new Set(
          [...respostas.slice(desde), respostas.at(-1) as number].filter((n) => !dados.has(n)),
        )
      const confere = (texto: string, proibido: Set<number>, onde: string, eco?: number) => {
        for (const n of numerosDe(texto))
          if (proibido.has(n) && n !== eco)
            throw new Error(`${chave}: ${onde} diz a resposta ${n}: “${texto}”`)
      }
      const todas = proibidas(0)
      for (const dica of item.hints) confere(dica, todas, 'a dica')
      const c = cfg(item)
      confere(c.previsao.pergunta, todas, 'a previsão')
      for (const opcao of c.previsao.opcoes) confere(opcao, todas, 'a opção da previsão')
      const s = item.solution as unknown as Record<string, unknown>
      for (const campo of ['espalhar', 'grande', 'voltas'])
        if (typeof s[campo] === 'string') confere(s[campo] as string, todas, campo)
      for (const fala of (s.falas as readonly string[] | undefined) ?? [])
        confere(fala, todas, 'a fala do passo')
      for (const fala of Object.values((s.toques as Record<string, string> | undefined) ?? {}))
        confere(fala, todas, 'a fala dos toques')
      for (const [i, lacuna] of sol(item).registro.entries()) {
        const daqui = proibidas(i)
        if (lacuna.outro) confere(lacuna.outro, daqui, `o outro da lacuna ${i}`)
        for (const erro of lacuna.erros ?? [])
          confere(erro.fala, daqui, `o erro ${erro.valor} da lacuna ${i}`, erro.valor)
      }
    }
  })

  test('o "No vídeo:" cita os vídeos sem algarismos e sem resposta', () => {
    for (const { aula, m, item } of todos()) {
      const fonte = REVER_DA_FONTE[aula]?.[m - 1]
      if (!fonte) throw new Error(`Sem rever: ${aula}-${m}`)
      expect(fonte.startsWith('No vídeo: ')).toBe(true)
      expect(fonte).not.toMatch(/\d/)
      // Depois do `rever_no_core.py`, o jogo leva o texto da fonte.
      const noCore = REVER_DO_ARQUITETO[aula]?.[m - 1]
      if (noCore !== undefined) {
        expect(noCore).toBe(fonte)
        expect(item.rever).toBe(fonte)
      }
    }
    for (const aula of AULAS) expect(REVER_DA_FONTE[aula]?.[0]).not.toBe(REVER_DA_FONTE[aula]?.[1])
  })
})
