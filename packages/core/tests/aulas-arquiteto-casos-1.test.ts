import { describe, expect, test } from 'bun:test'
import { AULAS_ARQUITETO, AULAS_ARQUITETO_BASE } from '../src/activity-games/aulas-arquiteto'
import { AULAS_CONSTRUTOR } from '../src/activity-games/aulas-construtor'
import { AULAS_EXPLORADOR } from '../src/activity-games/aulas-explorador'
import { AULAS_FAISCA } from '../src/activity-games/aulas-faisca'
import { AULAS_INVENTOR } from '../src/activity-games/aulas-inventor'
import { AULAS_REALIZADOR } from '../src/activity-games/aulas-realizador'
import { AULAS_VISIONARIO } from '../src/activity-games/aulas-visionario'
import { faiscaGameDecides, faiscaGameHasCheckButton } from '../src/activity-games/decides'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import type { AulaFaiscaMomento } from '../src/activity-games/explorador/aulas-tipos'
import { CON_CASAS_PORQUE } from '../src/activity-games/explorador/k1'
import { K_REVISAO_PEDIDO } from '../src/activity-games/explorador/kit-aulas'
import { CASOS_QA1 } from '../src/activity-games/explorador/qa1-casos'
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
 * O módulo 1 do Arquiteto (aulas 1 a 4) com o caso próprio (`qa1-casos.ts`, revisão de 22/12/2026):
 * cada momento é válido, a jogada certa passa, os erros típicos dão a fala exata, a previsão e a
 * revisão têm a forma certa, nada da solução vai para a tela, nenhuma dica ou retorno diz a resposta,
 * nenhum caso repete o de outra faixa e os protótipos (`AULAS_ARQUITETO_BASE`) continuam os mesmos.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{
    titulo: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
  }>
}>
type Lacuna = Readonly<{
  certo: number
  erros?: readonly { valor: number; fala: string }[]
  outro?: string
}>
type Sol = Readonly<{
  explanation: string
  previsao: number
  registro?: readonly Lacuna[]
  lacunas?: readonly Lacuna[]
  porques?: readonly { figura: string; text: string }[]
  proximos?: readonly string[]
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

const AULAS = [1, 2, 3, 4] as const
const MECANICA: Readonly<Record<number, string>> = {
  1: 'aula_con_casas',
  2: 'aula_con_fracoes',
  3: 'aula_con_ciclo',
  4: 'aula_con_tabela',
}

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da revisão).
const tabela = (n: number, proibida: number) =>
  Array.from({ length: n }, (_, k) => k).filter((k) => k !== proibida)
const VENCE: Readonly<Record<string, Patch>> = {
  // 0, 5 e 9 (cartões [5, 0, 9]): 9 na centena, 5 na dezena, 0 na unidade.
  '1-1': { casas: [2, 0, 1], registro: [950] },
  // 0, 7 e 7 (cartões [7, 0, 7]): 7, 7, 0.
  '1-2': { casas: [0, 2, 1] },
  // 30 peças: a metade da direita usada; o resto [0, 15) cortado em 5 e 10; o primeiro terço usado.
  '2-1': { corte: 15, metade: 'direita', cortes: [5, 10], terco: 0, registro: [15, 5, 10] },
  // 36 peças: a metade da direita usada; o resto [0, 18) cortado em 6 e 12.
  '2-2': { corte: 18, metade: 'direita', cortes: [6, 12], terco: 0, registro: [12] },
  // Posição 38: 12 blocos de 3, sobra 2, o círculo.
  '3-1': { marcados: [0, 1, 2], blocos: 12, parou: true, registro: [2], figura: 'circulo' },
  // Posição 42 com o bloco círculo, quadrado, estrela: 14 blocos, sobra zero, a estrela.
  '3-2': { blocos: 14, parou: true, figura: 'estrela' },
  // 3 × 4, o coração no losango proibido (casa 2 × 4 + 3 = 11).
  '4-1': { casas: tabela(12, 11), registro: [12, 11] },
  // 4 × 5, a lua no hexágono proibida (casa 1 × 5 + 4 = 9).
  '4-2': { casas: tabela(20, 9), registro: [19] },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '1-1': { previsao: 1, festa: 'Isso! 9 × 100 + 5 × 10 + 0 = 950, o maior número com 0, 5 e 9.' },
  '1-2': { previsao: 1, festa: '770 é o maior: o mesmo 7 vale 700 na centena e 70 na dezena.' },
  '2-1': {
    previsao: 0,
    festa: 'Isso! Metade de 30 é 15. Um terço de 15 é 5. Sobram 10: um terço da barra toda.',
  },
  '2-2': {
    previsao: 0,
    festa: 'Sobram 12, um terço das 36! Metade de 36 é 18, um terço de 18 é 6, e 18 − 6 = 12.',
  },
  '3-1': { previsao: 1, festa: 'Isso! 38 = 3 × 12 + 2. Sobra 2: o 2º do bloco é o círculo.' },
  '3-2': {
    previsao: 0,
    festa: 'Estrela! 42 = 3 × 14 + 0: o 42 fecha o 14º bloco, e este bloco termina na estrela.',
  },
  '4-1': { previsao: 0, festa: 'Isso! 3 × 4 = 12 pares ao todo, menos 1 proibido: 11.' },
  '4-2': { previsao: 1, festa: 'Isso! 4 × 5 = 20 pares na tabela, menos o proibido: 19.' },
}

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '1-1': [
    [{ casas: [0, null, null] }, CON_CASAS_PORQUE[0]],
    [
      { casas: [2, 0, 1], registro: [14] },
      'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
    ],
    [{ casas: [2, 0, 1], registro: [905] }, 'Leia na ordem das casas: centena, dezena, unidade.'],
    [
      { casas: [2, 0, 1], registro: [123] },
      'Leia o número que você montou, casa por casa, da esquerda para a direita.',
    ],
  ],
  '1-2': [
    // A fala vem do molde da mecânica (`k1.ts`), compartilhado com as outras faixas.
    [
      { casas: [0, 1, 2] },
      '707 não é o maior. A dezena vale mais que a unidade: o 7 rende mais nas dezenas.',
    ],
  ],
  '2-1': [
    [
      { corte: 15, metade: 'direita', cortes: [5, 10], terco: 0, registro: [15, 10] },
      'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
    ],
    [
      { corte: 15, metade: 'direita', cortes: [5, 10], terco: 0, registro: [15, 5, 25] },
      'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
    ],
    [
      { corte: 15, metade: 'direita', cortes: [5, 10], terco: 0, registro: [15, 5, 20] },
      'O terço é do que restou da metade, e a metade usada também saiu da barra.',
    ],
    [
      { corte: 15, metade: 'direita', cortes: [5, 10], terco: 0, registro: [15, 5, 5] },
      'Esse é o terço que você usou. Conte as peças que ficaram.',
    ],
    [
      { corte: 15, metade: 'direita', cortes: [5, 10], terco: 0, registro: [15, 5, 40] },
      'Conte as peças que não estão cinza.',
    ],
  ],
  '2-2': [
    [
      { corte: 18, metade: 'direita', cortes: [6, 12], terco: 0, registro: [24] },
      'O terço é do resto, as peças que sobraram da metade, e não das 36.',
    ],
    [
      { corte: 18, metade: 'direita', cortes: [6, 12], terco: 0, registro: [30] },
      'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
    ],
    [
      { corte: 18, metade: 'direita', cortes: [6, 12], terco: 0, registro: [18] },
      'Essa é a metade. Falta usar um terço do resto.',
    ],
  ],
  '3-1': [
    [
      { marcados: [0, 1, 2], blocos: 12, parou: true, registro: [3] },
      'Com 3 fecha outro bloco: chegaria ao 39, depois do 38.',
    ],
    [
      { marcados: [0, 1, 2], blocos: 12, parou: true, registro: [2], figura: 'estrela' },
      'A estrela abre o bloco: seria sobra 1. Confira a sobra do registro.',
    ],
    [
      { marcados: [0, 1, 2], blocos: 12, parou: true, registro: [2], figura: 'quadrado' },
      'O quadrado fecha o bloco: seria sobra zero. Confira a sobra do registro.',
    ],
  ],
  '3-2': [
    [
      { blocos: 14, parou: true, figura: 'circulo' },
      'O círculo abre o bloco. Veja se sobra alguma posição depois dos blocos inteiros.',
    ],
    [
      { blocos: 14, parou: true, figura: 'quadrado' },
      'O quadrado fica no meio do bloco. Veja onde termina o último bloco inteiro.',
    ],
  ],
  '4-1': [
    [
      { casas: tabela(12, 11), registro: [11] },
      'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
    ],
    [
      { casas: tabela(12, 11), registro: [7] },
      '3 mais 4 conta as peças, não os pares. Cada linha da tabela tem uma casa por moldura.',
    ],
    [{ casas: tabela(12, 11), registro: [12, 10] }, 'Só um par é proibido. Tire só ele.'],
    [
      { casas: tabela(12, 11), registro: [12, 8] },
      'Só sai a casa do cadeado, não a linha inteira do coração.',
    ],
    [
      { casas: tabela(12, 11), registro: [12, 6] },
      'Só sai a casa do cadeado, não a linha e a coluna dela.',
    ],
  ],
  '4-2': [
    [{ casas: tabela(20, 9), registro: [20] }, 'Essa é a tabela toda. Um par é proibido.'],
    [{ casas: tabela(20, 9), registro: [9] }, '4 mais 5 conta as peças, não os pares.'],
    [
      { casas: tabela(20, 9), registro: [15] },
      'Só sai a casa do cadeado, não a linha inteira da lua.',
    ],
    [
      { casas: tabela(20, 9), registro: [12] },
      'Só sai a casa do cadeado, não a linha e a coluna dela.',
    ],
  ],
}

/** As respostas de cada momento: os números certos das lacunas, o resultado e a figura. */
const RESPOSTAS: Readonly<Record<string, readonly (number | string)[]>> = {
  '1-1': [950],
  '1-2': [770],
  '2-1': [15, 5, 10],
  '2-2': [12],
  '3-1': [2, 'círculo'],
  '3-2': ['estrela'],
  '4-1': [12, 11],
  '4-2': [19],
}

const todos = () =>
  AULAS.flatMap((aula) => {
    const par = AULAS_ARQUITETO[aula]
    if (!par) throw new Error(`Sem aula: ${aula}`)
    return par.map((item, i) => ({ aula, m: (i + 1) as 1 | 2, chave: `${aula}-${i + 1}`, item }))
  })

/** A jogada certa com a previsão que acontece (a comparação é `previsao-certa`). */
const pronto = (chave: string): Patch => ({ ...VENCE[chave], previsao: PASSO[chave]?.previsao })

/** O caso de um momento: a config sem o que é só da faixa (como o `registros/repetidos.ts`). */
const SO_DA_FAIXA = new Set([
  'tema',
  'plano',
  'previsao',
  'revisao',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
])
const caso = (item: AulaFaiscaMomento) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(item.config).filter(([k]) => !SO_DA_FAIXA.has(k))),
  )

/** O número (ou a palavra) dito por inteiro no texto. */
const diz = (texto: string, resposta: number | string) =>
  typeof resposta === 'number'
    ? new RegExp(`(?<![\\d.,])${resposta}(?![\\d.,]\\d|\\d)`).test(texto)
    : texto.toLowerCase().includes(resposta)

describe('Arquiteto, módulo 1 (aulas 1 a 4): o caso próprio', () => {
  test('os quatro casos estão no catálogo do Arquiteto, com a mecânica de cada aula', () => {
    expect(Object.keys(CASOS_QA1).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(8)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      expect(item.prompt).toBe(CASOS_QA1[aula]?.[m - 1]?.prompt as string)
      expect(item.hints).toEqual(CASOS_QA1[aula]?.[m - 1]?.hints as readonly string[])
    }
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect(faiscaGameSolutionIssue(config, solution)).toBeNull()
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(sol(item).explanation).toBe(PASSO[chave]?.festa as string)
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
      expect(learner).not.toContain('"solution"')
      for (const privado of ['explanation', 'falas', 'falasLinhas', 'errada', 'certo'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      for (const fala of sol(item).revisao.falas) expect(learner).not.toContain(fala)
      expect(learner).toContain(cfg(item).previsao.pergunta)
      expect(learner).toContain(cfg(item).revisao.titulo)
    }
  })

  test('a previsão e a revisão têm a forma certa', () => {
    for (const { chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      expect(s.previsao).toBe(PASSO[chave]?.previsao as number)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      expect(c.revisao.itens).toHaveLength(3)
      expect(s.revisao.falasLinhas).toHaveLength(c.revisao.linhas.length)
      expect(s.revisao.errada).toBeLessThan(c.revisao.linhas.length)
      for (const [i, fala] of s.revisao.falasLinhas.entries())
        expect(fala.length > 0).toBe(i !== s.revisao.errada)
      // A fala do cartão certo é a festa; as dos errados, os porquês deles.
      expect(s.revisao.falas[s.revisao.certo]).toBe(s.explanation)
      for (const [i, fala] of s.revisao.falas.entries())
        if (i !== s.revisao.certo) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede a revisão', () => {
    for (const { chave, item } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, VENCE[chave] ?? {}).marks).toEqual(['previsao'])
      expect(check(item, pronto(chave))).toEqual({
        result: 'not_yet',
        feedback: K_REVISAO_PEDIDO,
        summary: expect.any(String),
        marks: ['revisao', 'previsao-certa'],
      })
      const outra = PASSO[chave]?.previsao === 0 ? 1 : 0
      expect(check(item, { ...VENCE[chave], previsao: outra }).marks).toEqual([
        'revisao',
        'previsao-diferente',
      ])
    }
  })

  test('a revisão: a linha certa dá a sua fala, a errada pede a correção, a certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item)
      const jogada = pronto(chave)
      for (const [i, fala] of s.revisao.falasLinhas.entries()) {
        if (i === s.revisao.errada) continue
        expect(decides(item, jogada, { ...jogada, revisaoLinha: i })).toBe(true)
        expect(check(item, { ...jogada, revisaoLinha: i })).toMatchObject({
          result: 'not_yet',
          feedback: fala,
        })
      }
      const errada = { ...jogada, revisaoLinha: s.revisao.errada }
      expect(check(item, errada)).toMatchObject({
        result: 'not_yet',
        feedback: cfg(item).revisao.pergunta,
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.revisao.certo))
        expect(check(item, { ...errada, revisaoCorrecao: i })).toMatchObject({
          result: 'not_yet',
          feedback: s.revisao.falas[i],
        })
      const certa = { ...errada, revisaoCorrecao: s.revisao.certo }
      expect(check(item, certa)).toMatchObject({ result: 'passed', feedback: s.explanation })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a revisão', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: PASSO[chave]?.previsao })
        expect(result.result).toBe('not_yet')
        expect(result.feedback).toBe(fala)
        expect(result.marks ?? []).not.toContain('revisao')
      }
    }
  })

  test('nenhuma dica, retorno, previsão ou "No vídeo:" diz a resposta', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const lacunas = [...(s.registro ?? []), ...(s.lacunas ?? [])]
      const textos = [
        ...item.hints,
        ...lacunas.flatMap((l) => [
          ...(l.erros ?? []).map((e) => e.fala),
          ...(l.outro ? [l.outro] : []),
        ]),
        ...(s.porques ?? []).map((p) => p.text),
        ...(s.proximos ?? []),
        cfg(item).previsao.pergunta,
        // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o core
        // (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar. O `checar.py` confere a fonte.
        ...(REVER_DO_ARQUITETO[aula] ? [item.rever] : []),
      ]
      for (const resposta of RESPOSTAS[chave] ?? [])
        for (const texto of textos)
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
    }
  })

  test('o caso de cada momento não repete o de nenhum momento das outras faixas com a mesma mecânica', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA as never,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        visionario: AULAS_VISIONARIO,
        realizador: AULAS_REALIZADOR,
      }
    const daMecanica = (mecanica: string) =>
      Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          momentos
            .filter((m) => m.config.mechanic === mecanica)
            .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      )
    for (const { aula, chave, item } of todos()) {
      const iguais = daMecanica(MECANICA[aula] as string).filter((o) => o.caso === caso(item))
      expect({ chave, iguais }).toEqual({ chave, iguais: [] })
    }
    // Os dois momentos de cada aula também são casos diferentes entre si.
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_ARQUITETO[aula] ?? []
      if (!m1 || !m2) throw new Error(`Sem aula: ${aula}`)
      expect(caso(m1)).not.toBe(caso(m2))
    }
  })

  test('a barra aceita 30 e 36 peças sem as tesouras; acima de 36, ou com tesouras acima de 24, não', () => {
    const barra = (pecas: number, tesouras: boolean) => {
      const base = AULAS_ARQUITETO[2]?.[1]
      if (!base) throw new Error('Sem a aula 2')
      const config = FaiscaGameConfigSchema.safeParse({ ...base.config, pecas, tesouras })
      return config.success
    }
    for (const pecas of [6, 12, 18, 24, 30, 36]) expect(barra(pecas, false)).toBe(true)
    for (const pecas of [6, 12, 18, 24]) expect(barra(pecas, true)).toBe(true)
    expect(barra(30, true)).toBe(false)
    expect(barra(36, true)).toBe(false)
    expect(barra(42, false)).toBe(false)
    expect(barra(32, false)).toBe(false)
  })

  test('o protótipo (AULAS_ARQUITETO_BASE) continua o mesmo', () => {
    for (const aula of AULAS) {
      expect(AULAS_ARQUITETO_BASE[aula]).toBe(QR1_AULAS[aula] as never)
      expect(AULAS_ARQUITETO[aula]).not.toBe(AULAS_ARQUITETO_BASE[aula])
    }
    const base = (aula: number, m: 1 | 2) => QR1_AULAS[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(1, 1)).toMatchObject({ cartas: [3, 0, 4] })
    expect(base(1, 2)).toMatchObject({ cartas: [4, 0, 5] })
    expect(base(2, 1)).toMatchObject({ pecas: 12, tesouras: true, lacunas: [1, 1, 1] })
    expect(base(2, 2)).toMatchObject({ pecas: 24, tesouras: false, lacunas: [2] })
    expect(base(3, 1)).toMatchObject({ posicao: 23, bloco: ['estrela', 'circulo', 'quadrado'] })
    expect(base(3, 2)).toMatchObject({ posicao: 30, bloco: ['estrela', 'circulo', 'quadrado'] })
    expect(base(4, 1)).toMatchObject({ simbolos: ['estrela', 'lua'], proibido: [1, 2] })
    expect(base(4, 2)).toMatchObject({
      simbolos: ['estrela', 'lua', 'coracao', 'gota'],
      proibido: [2, 1],
    })
    expect(QR1_AULAS[1]?.[0]?.prompt).toBe(
      'Forme o maior número com 0, 3 e 4. Siga o plano: comece pela centena.',
    )
  })
})
