import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../src/activity-games/aulas-visionario'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { CASOS_QA5 } from '../src/activity-games/explorador/qa5-casos'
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
 * O módulo 5 da Matemática do Arquiteto (aulas 23 a 30, revisão de 22/12/2026): o caso próprio de
 * cada momento (`qa5-casos.ts`) como o curso usa (`AULAS_ARQUITETO`). Os protótipos
 * (`AULAS_ARQUITETO_BASE`) ficam como estavam: o Visionário e o Realizador partem deles.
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
    pergunta: string
    titulo: string
    linhas: readonly string[]
    itens: readonly string[]
  }>
}>
type Sol = Readonly<{
  registro: readonly Lacuna[]
  explanation: string
  previsao: number
  falas?: readonly string[]
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
    falas: readonly string[]
  }>
}>
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg
const sol = (item: AulaFaiscaMomento) => item.solution as unknown as Sol

const AULAS = [23, 24, 25, 26, 27, 28, 29, 30] as const
/** As aulas em que os dois momentos ganharam caso próprio (as outras usam mecânicas do Arquiteto). */
const COM_CASO = [24, 25, 26, 27, 29, 30] as const
const MECANICA: Readonly<Record<number, string>> = {
  23: 'aula_arq_raiz',
  24: 'aula_con_codigo',
  25: 'aula_con_mediana',
  26: 'aula_inv_barras',
  27: 'aula_con_aros',
  28: 'aula_arq_sistema',
  29: 'aula_inv_maquina',
  30: 'aula_inv_magico',
}

const momento = (aula: number, m: 1 | 2): AulaFaiscaMomento => {
  const item = AULAS_ARQUITETO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula}-${m}`)
  return item
}
const todos = () =>
  AULAS.flatMap((aula) =>
    ([1, 2] as const).map((m) => ({ aula, m, chave: `${aula}-${m}`, item: momento(aula, m) })),
  )

const stateOf = (item: AulaFaiscaMomento, patch: Patch): ActivityFaiscaGameState => {
  const start = createFaiscaGameState(item.config)
  return { ...start, play: { ...start.play, ...patch } as FaiscaGamePlay }
}
/** Confere a jogada (válida: o servidor só confere jogadas válidas). */
const check = (item: AulaFaiscaMomento, patch: Patch) =>
  evaluateFaiscaGame(
    item.config,
    item.solution,
    parseFaiscaGameState(item.config, stateOf(item, patch)),
  )

/** O caminho de cada momento, do primeiro gesto à jogada que acerta o brinquedo (a última). */
const vazio3 = [null, null, null]
const CAMINHO: Readonly<Record<string, readonly Patch[]>> = {
  '23-1': [
    { lado: 5 },
    { lado: 12 },
    { lado: 12, registro: [12] },
    { lado: 12, registro: [12], raiz: 'positiva' },
  ],
  '23-2': [{ lado: 9 }, { lado: 14 }, { lado: 14, registro: [14] }],
  '24-1': [
    { tirados: [1, 0] },
    { tirados: [4, 4] },
    { tirados: [4, 4], registro: [14] },
    { tirados: [4, 4], registro: [14, 7] },
    { tirados: [4, 4], registro: [14, 7, 18] },
  ],
  '24-2': [{ registro: [12] }, { registro: [12, 19] }, { registro: [12, 19, 50] }],
  '25-1': [
    { lugar: [1, 2, 0] },
    { lugar: [1, 2, 0], registro: [5, null] },
    { lugar: [1, 2, 0], registro: [5, 5] },
  ],
  '25-2': [
    { mudou: true },
    { mudou: true, registro: [7, null] },
    { mudou: true, registro: [7, 16] },
  ],
  '26-1': [
    { pedaco: 'fora' },
    { pedaco: 'fora', registro: [18] },
    { pedaco: 'fora', registro: [18, 9] },
    { pedaco: 'volta', registro: [18, 9] },
    { pedaco: 'volta', registro: [18, 9, 14] },
  ],
  '26-2': [{ pedaco: 'fora' }, { pedaco: 'fora', registro: [21] }],
  '27-1': [
    { regiao: 1 },
    { regiao: 1, registro: [26] },
    { regiao: 1, registro: [26, 19] },
    { regiao: 1, registro: [26, 19, 53] },
  ],
  '27-2': [{ regiao: 1 }, { regiao: 1, registro: [56] }],
  '28-1': [{ tirou: true }, { tirou: true, registro: [11] }, { tirou: true, registro: [11, 6] }],
  '28-2': [{ tirou: true }, { tirou: true, registro: [13] }, { tirou: true, registro: [13, 8] }],
  '29-1': [
    { desfeitos: [1], registro: vazio3 },
    { desfeitos: [1], registro: [39, null, null] },
    { desfeitos: [1, 0], registro: [39, null, null] },
    { desfeitos: [1, 0], registro: [39, 13, null] },
    { desfeitos: [1, 0], registro: [39, 13, 32] },
  ],
  '29-2': [{ desfeitos: [1] }, { desfeitos: [1, 0] }, { desfeitos: [1, 0], registro: [7] }],
  '30-1': [
    { registro: [81, null] },
    { registro: [81, 27] },
    { casas: [null, 3, null, null, null, null, null, null, null], registro: [81, 27] },
    { casas: [null, 3, null, 1, null, 2, null, 0, null], registro: [81, 27] },
  ],
  '30-2': [
    { registro: [33] },
    { casas: [null, 0, null, null, null, null, null, null, null], registro: [33] },
    { casas: [null, 0, null, 3, null, 2, 1, 4, null], registro: [33] },
  ],
}
const vence = (chave: string): Patch => CAMINHO[chave]?.at(-1) ?? {}

/** Erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '23-1': [
    [{ lado: 12, registro: [72] }, '144 ÷ 2 = 72 é a metade, não o lado. 72 × 72 = 5.184.'],
    [
      { lado: 12, registro: [12], raiz: 'negativa' },
      '−12 × −12 também dá 144, mas a raiz principal não é negativa. E um lado não mede −12.',
    ],
  ],
  '23-2': [
    [
      { lado: 14, registro: [13] },
      'Com lado 13 seriam 13 × 13 = 169, não 196. Conte a fila de cima.',
    ],
  ],
  '24-1': [
    [
      { tirados: [4, 4], registro: [22] },
      '22 é 18 mais 4. Tirar é menos: conte o que ficou do lado do 18.',
    ],
    [
      { tirados: [4, 4], registro: [14, 9] },
      '18 ÷ 2 reparte também os 4 cubinhos soltos. Reparta só o que ficou com as peças.',
    ],
    [{ tirados: [4, 4], registro: [14, 7, 11] }, 'São duas peças, e mais os 4 cubinhos.'],
  ],
  '24-2': [
    [{ registro: [11] }, '11 mais 11 dá 22, não 24.'],
    [{ registro: [12, 20] }, '12 mais 20 dá 32, não 31.'],
    [{ registro: [12, 19, 43] }, 'A pista 3 tem duas luas e uma estrela, não duas estrelas.'],
  ],
  '25-1': [
    [
      { lugar: [1, 2, 0], registro: [5, 7] },
      '7 é a média, a conta dividida. A mediana é a do meio, em ordem.',
    ],
  ],
  '25-2': [
    [
      { mudou: true, registro: [16, null] },
      'A mediana não é uma conta: é a barra do meio, com a fila em ordem.',
    ],
    [
      { mudou: true, registro: [7, 7] },
      '7 é a mediana, e era também a média antes da mudança. Agora a ponta é 37.',
    ],
  ],
  '26-1': [
    [{ pedaco: 'fora', registro: [28] }, 'Tire o pedaço: 23 menos 5, não mais.'],
    [{ pedaco: 'volta', registro: [18, 9, 4] }, 'O pedaço volta para o maior: some, não tire.'],
  ],
  '26-2': [
    [{ pedaco: 'fora', registro: [16] }, '16 são as duas barras iguais juntas.'],
    [
      { pedaco: 'fora', registro: [15] },
      'Metade da soma não confere a diferença: o maior tem 13 a mais que o menor.',
    ],
  ],
  '27-1': [
    [{ regiao: 1, registro: [34] }, '34 conta também os 8 do meio. Só A é sem eles.'],
    [{ regiao: 1, registro: [26, 19, 61] }, 'Os 8 do meio foram contados duas vezes.'],
  ],
  '27-2': [
    [{ regiao: 1, registro: [73] }, 'Os 17 do meio foram contados duas vezes.'],
    [{ regiao: 1, registro: [39] }, 'Tirou o meio duas vezes.'],
  ],
  '28-1': [
    [
      { tirou: true, registro: [9] },
      'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
    ],
  ],
  '28-2': [
    [{ tirou: true, registro: [13, 13] }, '13 é o inteiro. O reduzido é o resto da 2ª barra.'],
  ],
  '29-1': [
    [
      { desfeitos: [1], registro: [25, null, null] },
      'Desfazer o − 7 é somar 7, não tirar de novo.',
    ],
    [
      { desfeitos: [1, 0], registro: [39, 36, null] },
      'Desfazer o × 3 é dividir por 3, não tirar 3.',
    ],
    [{ desfeitos: [1, 0], registro: [39, 13, 46] }, 'A máquina tira 7 no fim, não soma.'],
  ],
  '29-2': [
    [{ desfeitos: [1, 0], registro: [13] }, 'Confira: (13 + 8) × 4 = 84. O último passo foi × 4.'],
    [{ desfeitos: [1, 0], registro: [15] }, '15 é o meio do caminho: falta desfazer o + 8.'],
  ],
  '30-1': [
    [{ registro: [68, null] }, 'Faltou o 13.'],
    [{ registro: [81, 9] }, '81 ÷ 9 reparte em 9 casas. São 3 linhas.'],
    [
      { casas: [null, 0, null, null, null, null, null, null, null], registro: [81, 27] },
      'Essa linha ficou com 19, menos que 27.',
    ],
  ],
  '30-2': [
    [{ registro: [29] }, 'Cada linha tem 3 números, e cada um deles cresceu 2.'],
    [
      { registro: [27] },
      '27 era a soma com 5 a 13. Agora os números vão de 7 a 15: some todos de novo.',
    ],
  ],
}

/** Os números de um texto (inteiros e decimais com vírgula; o ponto do milhar junta). */
const numerosDe = (texto: string) =>
  new Set(
    [...texto.replaceAll(/(\d)\.(\d{3})/g, '$1$2').matchAll(/\d+(?:,\d+)?/g)].map((m) => m[0]),
  )
/** Os números que o aluno já tem: os da fala do começo e os da config pública (sem a previsão e a revisão). */
function dados(item: AulaFaiscaMomento): Set<string> {
  const { previsao: _p, revisao: _r, ...publica } = item.config as Record<string, unknown>
  return new Set([...numerosDe(item.prompt), ...numerosDe(JSON.stringify(publica))])
}
/** As respostas das lacunas `desde` em diante que não são dados do problema. */
function respostas(item: AulaFaiscaMomento, desde = 0): string[] {
  const conhecidos = dados(item)
  return sol(item)
    .registro.slice(desde)
    .map((lacuna) => String(lacuna.certo))
    .filter((n) => !conhecidos.has(n))
}
const semResposta = (texto: string, proibidas: readonly string[], onde: string) => {
  const ditos = numerosDe(texto)
  for (const n of proibidas)
    expect(`${onde}: ${ditos.has(n) ? `diz ${n}` : 'ok'}`).toBe(`${onde}: ok`)
}

const OUTRAS: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> = {
  explorador: AULAS_EXPLORADOR as never,
  construtor: AULAS_CONSTRUTOR as never,
  inventor: AULAS_INVENTOR as never,
  visionario: AULAS_VISIONARIO as never,
  realizador: AULAS_REALIZADOR as never,
}
/** Os números do caso: a config sem o que não é número do caso. */
const numerosDoCaso = (config: unknown) => {
  const {
    tema: _t,
    plano: _p,
    previsao: _v,
    revisao: _r,
    porque: _q,
    momento: _m,
    ...resto
  } = config as Record<string, unknown>
  return JSON.stringify(resto, Object.keys(resto).sort())
}

describe('Arquiteto, módulo 5 (aulas 23 a 30): o caso próprio de cada momento', () => {
  test('as oito aulas, com os dois momentos, a mecânica e o caso do qa5-casos', () => {
    expect(Object.keys(CASOS_QA5).map(Number)).toEqual([24, 25, 26, 27, 28, 29, 30])
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as never)
      expect(cfg(item).momento).toBe(m)
      expect(item.hints.length).toBeGreaterThanOrEqual(1)
      expect(cfg(item).plano.length).toBeGreaterThanOrEqual(2)
    }
  })

  test('o protótipo continua o mesmo (o Visionário e o Realizador partem dele)', () => {
    const base = (aula: number, m: 1 | 2) => AULAS_ARQUITETO_BASE[aula]?.[m - 1]?.config as never
    expect(base(24, 1)).toMatchObject({ soltas: 6, total: 16 })
    expect(base(24, 2)).toMatchObject({ pistas: [16, 13] })
    expect(base(25, 1)).toMatchObject({ medidas: [13, 6, 8] })
    expect(base(25, 2)).toMatchObject({ medidas: [6, 8, 13], muda: { barra: 2, para: 31 } })
    expect(base(26, 1)).toMatchObject({ soma: 11, diferenca: 1 })
    expect(base(26, 2)).toMatchObject({ soma: 14, diferenca: 4 })
    expect(base(27, 1)).toMatchObject({ a: 13, b: 11, ab: 3 })
    expect(base(27, 2)).toMatchObject({ a: 15, b: 12, ab: 5 })
    expect(base(29, 1)).toMatchObject({ saida: 17 })
    expect(base(29, 2)).toMatchObject({ saida: 33 })
    expect(base(30, 1)).toMatchObject({ primeiro: 1 })
    expect(base(30, 2)).toMatchObject({ primeiro: 2 })
    expect(AULAS_ARQUITETO_BASE[28]?.[0]?.hints).toEqual([
      'Leve a 2ª barra até a 1ª: a parte igual some e sobra 1 inteiro.',
    ])
    // Os protótipos são os mesmos objetos do Visionário e do Realizador que partem deles.
    for (const aula of AULAS) {
      const par = AULAS_ARQUITETO_BASE[aula]
      expect(par).toBeDefined()
      expect(AULAS_ARQUITETO[aula]).not.toBe(par as never)
    }
  })

  test('cada momento é válido e sem erro editorial; a solução não vai para a tela', () => {
    for (const { item, chave } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(`${chave}: ${faiscaGameSolutionIssue(config, solution)}`).toBe(`${chave}: null`)
      const start = createFaiscaGameState(config)
      expect(parseFaiscaGameState(config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(config, start)).toBe(false)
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
      for (const privado of ['"solution"', '"falas"', '"falasLinhas"', '"errada"', '"certo"'])
        expect(learner).not.toContain(privado)
      expect(learner).not.toContain(sol(item).explanation)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).revisao.titulo)
    }
  })

  test('a previsão e a revisão têm a forma certa', () => {
    for (const { item, chave } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(s.revisao.errada).toBeLessThan(c.revisao.linhas.length)
      expect(s.revisao.falasLinhas).toHaveLength(c.revisao.linhas.length)
      for (const [i, fala] of s.revisao.falasLinhas.entries())
        expect(`${chave} linha ${i}: ${fala === '' ? 'vazia' : 'fala'}`).toBe(
          `${chave} linha ${i}: ${i === s.revisao.errada ? 'vazia' : 'fala'}`,
        )
      expect(c.revisao.itens).toHaveLength(3)
      expect(s.revisao.falas).toHaveLength(3)
      // A fala do cartão certo é a da festa.
      expect(s.revisao.falas[s.revisao.certo]).toBe(s.explanation)
      for (const [i, fala] of s.revisao.falas.entries())
        if (i !== s.revisao.certo) expect(fala).not.toBe(s.explanation)
    }
  })

  test('sem a previsão não começa; a jogada certa abre a revisão; a correção certa passa com a festa', () => {
    for (const { item, chave } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      const jogada = vence(chave)
      expect(check(item, jogada)).toMatchObject({
        result: 'not_yet',
        feedback: c.previsao.pergunta,
        marks: ['previsao'],
      })
      const previu = { ...jogada, previsao: s.previsao }
      expect(check(item, previu)).toMatchObject({ result: 'not_yet', feedback: K_REVISAO_PEDIDO })
      const certa = s.revisao.errada === 0 ? 1 : 0
      expect(check(item, { ...previu, revisaoLinha: certa }).feedback).toBe(
        s.revisao.falasLinhas[certa] as string,
      )
      const achou = { ...previu, revisaoLinha: s.revisao.errada }
      expect(check(item, achou).feedback).toBe(c.revisao.pergunta)
      const errado = s.revisao.certo === 0 ? 1 : 0
      expect(check(item, { ...achou, revisaoCorrecao: errado })).toMatchObject({
        result: 'not_yet',
        feedback: s.revisao.falas[errado],
      })
      expect(check(item, { ...achou, revisaoCorrecao: s.revisao.certo })).toMatchObject({
        result: 'passed',
        feedback: s.explanation,
      })
    }
  })

  test('os erros típicos do brinquedo dão a fala exata', () => {
    for (const { item, chave } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThanOrEqual(1)
      for (const [jogada, fala] of erros) {
        const avaliado = check(item, { ...jogada, previsao: 0 })
        expect(`${chave}: ${avaliado.result}`).toBe(`${chave}: not_yet`)
        expect(avaliado.feedback).toBe(fala)
      }
    }
  })

  test('nenhuma dica, previsão ou retorno diz uma resposta que ainda falta', () => {
    for (const { item, chave } of todos()) {
      const todas = respostas(item)
      for (const dica of item.hints) semResposta(dica, todas, `${chave} dica`)
      const { pergunta, opcoes } = cfg(item).previsao
      semResposta([pergunta, ...opcoes].join(' | '), todas, `${chave} previsão`)
      // Cada lacuna: o porquê de um número errado e o `outro` não dizem a resposta dela nem das seguintes.
      for (const [i, lacuna] of sol(item).registro.entries()) {
        const proibidas = respostas(item, i)
        for (const erro of lacuna.erros ?? [])
          semResposta(erro.fala, proibidas, `${chave} lacuna ${i} erro ${erro.valor}`)
        if (lacuna.outro) semResposta(lacuna.outro, proibidas, `${chave} lacuna ${i} outro`)
      }
      // O caminho certo, passo a passo: a fala da mecânica não adianta a lacuna que falta.
      for (const passo of CAMINHO[chave] ?? []) {
        const avaliado = check(item, { ...passo, previsao: sol(item).previsao })
        const preenchidas = ((passo.registro as readonly (number | null)[]) ?? []).filter(
          (v) => v !== null,
        ).length
        if (avaliado.feedback === K_REVISAO_PEDIDO) continue
        expect(`${chave}: ${avaliado.result}`).toBe(`${chave}: not_yet`)
        semResposta(avaliado.feedback, respostas(item, preenchidas), `${chave} passo`)
      }
      // As falas fixas dos passos (a mediana) também.
      for (const [k, fala] of (sol(item).falas ?? []).entries())
        semResposta(fala, respostas(item, Math.max(0, k - 1)), `${chave} fala ${k}`)
    }
  })

  test.skipIf(!REVER_DO_ARQUITETO[23])(
    'o "No vídeo:" é o da fonte dos vídeos, sem algarismo nem resposta (depois do rever_no_core.py)',
    () => {
      for (const { aula, m, item, chave } of todos()) {
        expect(item.rever).toBe(REVER_DO_ARQUITETO[aula]?.[m - 1] as string)
        expect(item.rever.startsWith('No vídeo: ')).toBe(true)
        expect(`${chave}: ${/\d/.test(item.rever)}`).toBe(`${chave}: false`)
      }
      for (const aula of AULAS)
        expect(REVER_DO_ARQUITETO[aula]?.[0]).not.toBe(REVER_DO_ARQUITETO[aula]?.[1] as string)
    },
  )

  test('o caso é diferente do de todos os momentos das outras faixas com a mesma mecânica', () => {
    for (const { aula, item, chave } of todos()) {
      const meu = numerosDoCaso(item.config)
      const iguais: string[] = []
      for (const [faixa, catalogo] of Object.entries(OUTRAS))
        for (const [outra, par] of Object.entries(catalogo))
          for (const [i, outro] of par.entries())
            if (
              outro.config.mechanic === item.config.mechanic &&
              numerosDoCaso(outro.config) === meu
            )
              iguais.push(`${faixa}/${outra}/${i + 1}`)
      // As outras aulas do próprio Arquiteto (a aula 9 também usa as barras).
      for (const [outra, par] of Object.entries(AULAS_ARQUITETO))
        for (const [i, outro] of par.entries())
          if (
            `${outra}-${i + 1}` !== chave &&
            outro.config.mechanic === item.config.mechanic &&
            numerosDoCaso(outro.config) === meu
          )
            iguais.push(`arquiteto/${outra}/${i + 1}`)
      if ((COM_CASO as readonly number[]).includes(aula))
        expect(`${chave}: ${iguais}`).toBe(`${chave}: `)
      // 23 e 28 são mecânicas do Arquiteto: só o Visionário e o Realizador, que partem do protótipo, repetem.
      else for (const onde of iguais) expect(onde).toMatch(/^(visionario|realizador)\//)
    }
  })

  test('nos momentos com caso próprio, a fala, a solução e a festa mudaram', () => {
    for (const aula of COM_CASO)
      for (const m of [1, 2] as const) {
        const item = momento(aula, m)
        const base = AULAS_ARQUITETO_BASE[aula]?.[m - 1]
        if (!base) throw new Error(`Sem protótipo: ${aula}-${m}`)
        expect(numerosDoCaso(item.config)).not.toBe(numerosDoCaso(base.config))
        expect(sol(item).explanation).not.toBe(sol(base).explanation)
        expect(cfg(item).revisao.linhas).not.toEqual(cfg(base).revisao.linhas)
        expect(sol(item).registro).not.toEqual(sol(base).registro)
      }
  })
})
