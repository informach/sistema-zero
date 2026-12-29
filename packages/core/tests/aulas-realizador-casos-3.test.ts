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
import { REVER_DO_REALIZADOR } from '../src/activity-games/explorador/rever-do-realizador'
import { RR1_AULAS } from '../src/activity-games/explorador/rr1-aulas'
import { RR2_AULAS } from '../src/activity-games/explorador/rr2-aulas'
import { CASOS_RV3 } from '../src/activity-games/explorador/rv3-casos'
import { Y2_AULAS } from '../src/activity-games/explorador/y2-aulas'
import { Y3_AULAS } from '../src/activity-games/explorador/y3-aulas'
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
 * O módulo 3 do Realizador (aulas 13 a 18) com o caso próprio (`rv3-casos.ts`, revisão de
 * 22/12/2026): cada momento é válido, a jogada certa abre a situação nova, os erros típicos dão a
 * fala exata, a previsão e a situação têm a forma certa (a fala da razão certa é a festa), nada da
 * solução vai para a tela, nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz uma
 * resposta ainda não registrada, nenhum caso repete o de outra faixa, de um protótipo ou de outra
 * aula do Realizador, e os protótipos (`AULAS_REALIZADOR_BASE`) continuam os mesmos.
 */

type Patch = Record<string, unknown>
type Cfg = Readonly<{
  mechanic: string
  momento: number
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    pedido?: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
  porque?: unknown
  revisao?: unknown
  fronteira?: unknown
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
  proximos?: readonly string[]
  falas?: readonly string[]
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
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

const AULAS = [13, 14, 15, 16, 17, 18] as const
const MECANICA: Readonly<Record<number, string>> = {
  13: 'aula_con_caixas',
  14: 'aula_rea_duracao',
  15: 'aula_con_fracoes',
  16: 'aula_rea_giros',
  17: 'aula_con_area',
  18: 'aula_con_tabela',
}
/** Os momentos com o caso novo (a config muda); os outros só trocam falas e situações. */
const CASO_NOVO = ['13-1', '13-2', '15-1', '15-2', '17-2', '18-2'] as const

/** A tabela cheia sem a casa proibida. */
const tabela = (n: number, proibida: number) =>
  Array.from({ length: n }, (_, k) => k).filter((k) => k !== proibida)
/** As peças postas nas caixas, uma por vez, na ordem das caixas (o pior caso), e as a mais. */
const postas = (caixas: number, total: number) =>
  Array.from({ length: total }, (_, peca) => ({ peca, caixa: peca % caixas }))
/** A barra cortada ao meio, a metade da direita usada e o resto (a da esquerda) cortado em 3. */
const barra = (pecas: number) => ({
  corte: pecas / 2,
  metade: 'direita',
  cortes: [pecas / 6, pecas / 3],
  terco: 0,
})

// As jogadas que chegam ao fim do brinquedo (antes da previsão e da situação).
const VENCE: Readonly<Record<string, Patch>> = {
  // 3 caixas, 2 em cada (6) e a 7ª.
  '13-1': { postas: postas(3, 7), registro: [6, 7] },
  // 6 caixas, 2 em cada (12) e a 13ª.
  '13-2': { postas: postas(6, 13), registro: [13] },
  // 8h20 a 10h10: 110 minutos.
  '14-1': { chegou: 130, registro: [110] },
  // 8h30 a 10h10: 100 minutos.
  '14-2': { chegou: 130, registro: [100] },
  // 24 peças: metade 12, um terço do resto 4, sobram 8.
  '15-1': { ...barra(24), registro: [12, 4, 8] },
  // 30 peças: sobram 10.
  '15-2': { ...barra(30), registro: [10] },
  // 12 passos = 3 voltas + 0; a seta para cima.
  '16-1': { passos: 12, registro: [3, 0], direcao: 0 },
  // 14 passos: sobram 2 quartos.
  '16-2': { passos: 14, registro: [2] },
  // 6 por 4: contorno 20, e 20 sem o canto.
  '17-1': { tirou: true, registro: [20, 20] },
  // 7 por 6 menos 3 por 1: 39.
  '17-2': { tirou: true, registro: [39] },
  // 3 × 6, a lua no triângulo proibida (casa 1 × 6 + 2 = 8): 18 e 17.
  '18-1': { casas: tabela(18, 8), registro: [18, 17] },
  // 5 × 3, a gota no losango proibida (casa 3 × 3 + 1 = 10): 14.
  '18-2': { casas: tabela(15, 10), registro: [14] },
}

/** O que acontece de fato em cada previsão e a festa de cada momento (literais, como no jogo). */
const PASSO: Readonly<Record<string, Readonly<{ previsao: number; festa: string }>>> = {
  '13-1': {
    previsao: 1,
    festa: 'Isso! No pior caso, 2 em cada uma das 3 caixas: 6. A peça seguinte garante 3: 7.',
  },
  '13-2': {
    previsao: 1,
    festa: 'Isso! Com 12, pode ser 2 em cada uma das 6 caixas. A 13ª força uma caixa a ter 3.',
  },
  '14-1': { previsao: 1, festa: 'Isso! 40 + 60 + 10 = 110 minutos, de 8h20 até 10h10.' },
  '14-2': { previsao: 1, festa: '100 minutos! 30 até as 9h, mais 60, mais 10.' },
  '15-1': {
    previsao: 0,
    festa:
      'Isso! Metade de 24 é 12; um terço de 12 é 4; sobram 8. O terço foi do resto, não das 24.',
  },
  '15-2': {
    previsao: 1,
    festa:
      'Sobram 10! Metade de 30 é 15, um terço de 15 é 5, e 15 − 5 = 10: de novo um terço da barra.',
  },
  '16-1': {
    previsao: 0,
    festa: 'Isso! 12 passos = 3 voltas + 0 quartos. A seta volta para cima.',
  },
  '16-2': { previsao: 1, festa: 'Isso! 14 passos = 3 voltas + 2 quartos. Sobram 2 quartos.' },
  '17-1': {
    previsao: 1,
    festa: 'Isso! Sem o canto, o contorno continua 20 cm: a borda só dobrou para dentro.',
  },
  '17-2': {
    previsao: 1,
    festa: 'Isso! 42 menos 3: sobram 39 quadradinhos. O contorno continuou 26.',
  },
  '18-1': { previsao: 0, festa: 'Isso! 18 pares ao todo, menos 1 proibido: 17.' },
  '18-2': {
    previsao: 1,
    festa:
      'Isso! 5 × 3 = 15 pares, cada um uma vez; tirando o proibido, 14. Mais linhas, porém mais curtas: menos pares que antes.',
  },
}

const HORA_COMO_CEM = 'Isso conta a hora como 100 minutos. Uma hora tem 60.'
const SUBTRAIR =
  'Isso subtrai os horários como números comuns. Uma hora tem 60 minutos: some os trechos.'
const BASE_CEM =
  'Esse número junta as horas e os minutos como se fossem um número só. Uma hora tem 60 minutos.'
const SOBRA = 'A metade usada também saiu da barra. Conte só as peças que não estão cinza.'
const RECORTE =
  'Você tirou da borda os lados do canto, mas o recorte criou lados novos. Siga a borda nova.'

/** Os erros típicos do brinquedo (depois da previsão) e a fala exata de cada um. */
const ERROS: Readonly<Record<string, readonly (readonly [Patch, string])[]>> = {
  '13-1': [
    [
      { postas: [0, 1, 2].map((peca) => ({ peca, caixa: 0 })) },
      'Com 3 numa caixa ficou fácil. Espalhe.',
    ],
    [{ postas: postas(3, 6) }, 'Todas com 2: é o pior caso. Registre quantas peças há nas caixas.'],
    [
      { postas: postas(3, 6), registro: [4, null] },
      'Faltou uma caixa: conte as peças das 3 caixas.',
    ],
    [
      { postas: postas(3, 6), registro: [3, null] },
      'Esse conta as caixas. Conte as peças dentro delas.',
    ],
    [{ postas: postas(3, 6), registro: [6, null] }, 'Ainda nenhuma caixa com 3. Ponha mais uma.'],
    [
      { postas: postas(3, 7), registro: [6, null] },
      'Mais uma fez 3 numa caixa! Registre: quantas peças ao todo?',
    ],
    [
      { postas: postas(3, 7), registro: [6, 6] },
      'Com essas ainda dá para não ter 3. Conte a peça a mais.',
    ],
    [{ postas: postas(3, 7), registro: [6, 9] }, 'Esse é 3 em todas. Basta uma caixa com 3.'],
    [
      { postas: postas(3, 7), registro: [6, 3] },
      '3 é numa caixa só, se tiver sorte. Garantir é no pior caso.',
    ],
    [{ postas: postas(3, 7), registro: [6, 8] }, 'Some a peça que fez 3 ao pior caso.'],
  ],
  '13-2': [
    [
      { postas: [0, 1, 2].map((peca) => ({ peca, caixa: 0 })) },
      'Com 3 numa caixa ficou fácil. Espalhe.',
    ],
    [{ postas: postas(6, 12) }, 'Todas com 2: é o pior caso. E a próxima peça?'],
    [{ postas: postas(6, 13) }, 'Com mais uma, uma caixa ficou com 3! Quantas peças garantem 3?'],
    [
      { postas: postas(6, 13), registro: [12] },
      'Com essas ainda dá para ter 2 em cada caixa. Conte a peça a mais.',
    ],
    [{ postas: postas(6, 13), registro: [18] }, 'Esse é 3 em todas. Basta uma caixa com 3.'],
    [
      { postas: postas(6, 13), registro: [14] },
      'Uma peça além do pior caso já basta. Confira as peças postas.',
    ],
    [
      { postas: postas(6, 13), registro: [7] },
      'Esse era com 3 caixas. Agora são 6: o pior caso cresceu.',
    ],
    [{ postas: postas(6, 13), registro: [11] }, 'Conte as peças postas: o pior caso e mais uma.'],
  ],
  '14-1': [
    [{ chegou: 130, registro: [190] }, HORA_COMO_CEM],
    [{ chegou: 130, registro: [150] }, BASE_CEM],
    [
      { chegou: 130, registro: [50] },
      'Faltou um trecho: a linha do tempo tem três. Confira o do meio.',
    ],
    [{ chegou: 130, registro: [120] }, 'Some os três trechos da linha.'],
  ],
  '14-2': [
    [{ chegou: 130, registro: [180] }, SUBTRAIR],
    [{ chegou: 130, registro: [140] }, BASE_CEM],
    [{ chegou: 130, registro: [110] }, '110 era o caso anterior. Agora a sessão começa às 8h30.'],
  ],
  '15-1': [
    [
      { corte: 12, metade: 'direita', registro: [24, null, null] },
      'Essa é a barra toda. Conte só as peças de uma metade.',
    ],
    [
      { ...barra(24), registro: [12, 8, null] },
      'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
    ],
    [
      { ...barra(24), registro: [12, 6, null] },
      'Esse divide o resto em 2. Um terço são 3 partes iguais: conte uma delas.',
    ],
    [
      { ...barra(24), registro: [12, 4, 4] },
      'Esse é o terço que você usou. Conte as peças que ficaram.',
    ],
    [{ ...barra(24), registro: [12, 4, 12] }, 'Falta tirar o terço que você usou.'],
    [{ ...barra(24), registro: [12, 4, 20] }, SOBRA],
    [
      { ...barra(24), registro: [12, 4, 16] },
      'O terço é do que restou da metade, e a metade usada também saiu da barra.',
    ],
  ],
  '15-2': [
    [
      { ...barra(30), registro: [5] },
      'Esse é o tamanho do terço que saiu. Conte as peças que ficaram.',
    ],
    [{ ...barra(30), registro: [15] }, 'Essa é a metade. Falta usar um terço do resto.'],
    [
      { ...barra(30), registro: [20] },
      'Falta tirar a metade usada. Conte só as peças que não estão cinza.',
    ],
    [{ ...barra(30), registro: [25] }, SOBRA],
    [{ ...barra(30), registro: [8] }, '8 era com 24 peças. Agora a barra tem 30.'],
  ],
  '16-1': [
    [{ passos: 12, registro: [12] }, '12 são os passos. Cada 4 passos fazem uma volta.'],
    [{ passos: 12, registro: [3, 4] }, '4 quartos fecham mais uma volta. Sobra algum passo?'],
  ],
  '16-2': [
    [{ passos: 14, registro: [3] }, '3 são as voltas inteiras. A pergunta é o que sobra.'],
    [{ passos: 14, registro: [14] }, 'Cada 4 quartos é uma volta e a roda volta ao início.'],
  ],
  '17-1': [
    [{ registro: [24] }, '24 conta os quadradinhos de dentro: é a área. O contorno mede a borda.'],
    [
      { registro: [20] },
      'Isso, esse é o contorno. Agora tire o canto: arraste o pedaço para fora ou toque nele.',
    ],
    [
      { tirou: true, registro: [20, 14] },
      'Esse número tira quadradinhos, que são área. Siga a borda nova, lado a lado.',
    ],
    [{ tirou: true, registro: [20, 15] }, RECORTE],
    [{ tirou: true, registro: [20, 10] }, RECORTE],
    [
      { tirou: true, registro: [20, 18] },
      '18 é a área que sobra: 24 − 6 quadradinhos. A pergunta é a borda.',
    ],
  ],
  '17-2': [
    [{ tirou: true, registro: [42] }, 'Esse era antes de tirar.'],
    [{ tirou: true, registro: [26] }, 'Esse é o contorno. A área conta os quadradinhos.'],
    [
      { tirou: true, registro: [38] },
      '3 + 1 mede os lados do pedaço. O que sai são os quadradinhos dele.',
    ],
    [{ tirou: true, registro: [45] }, 'Tirar diminui: o pedaço sai, não entra.'],
    [{ tirou: true, registro: [50] }, 'Tirar diminui.'],
    [{ tirou: true, registro: [20] }, 'Confira: a área toda, 6 linhas de 7, menos o pedaço.'],
  ],
  '18-1': [
    [
      { casas: tabela(18, 8), registro: [17] },
      'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
    ],
    [
      { casas: tabela(18, 8), registro: [18] },
      'Isso, a tabela toda. Agora tire só o par proibido.',
    ],
    [
      { casas: tabela(18, 8), registro: [18, 12] },
      'Só sai a casa do cadeado, não a linha inteira da lua.',
    ],
    [
      { casas: tabela(18, 8), registro: [18, 10] },
      'Só sai a casa do cadeado, não a linha e a coluna dela.',
    ],
    [
      { casas: tabela(18, 8), registro: [18, 18] },
      'Esse número conta o proibido também. Tire só ele.',
    ],
  ],
  '18-2': [
    [{ casas: tabela(15, 10), registro: [15] }, 'Essa é a tabela toda. Um par é proibido.'],
    [{ casas: tabela(15, 10), registro: [8] }, '5 mais 3 conta as peças, não os pares.'],
    [
      { casas: tabela(15, 10), registro: [12] },
      'Só sai a casa do cadeado, não a linha inteira da gota.',
    ],
    [
      { casas: tabela(15, 10), registro: [10] },
      'Só sai a casa do cadeado, não a coluna inteira do losango.',
    ],
    [{ casas: tabela(15, 10), registro: [13] }, 'Só uma casa tem o cadeado. Tire só ela.'],
    [
      { casas: tabela(15, 10), registro: [17] },
      'Esse era o da tabela de antes. Conte as casas desta.',
    ],
    [{ casas: tabela(15, 10), registro: [16] }, 'Conte os pares de cada linha e some.'],
  ],
}

/** As respostas de cada momento, por lacuna (a última é o resultado). */
const RESPOSTAS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  '13-1': [[6], [7]],
  '13-2': [[13]],
  '14-1': [[110]],
  '14-2': [[100]],
  '15-1': [[12], [4], [8]],
  '15-2': [[10]],
  '16-1': [[3], [0]],
  '16-2': [[2]],
  '17-1': [[20], [20]],
  '17-2': [[39]],
  '18-1': [[18], [17]],
  '18-2': [[14]],
}

const todos = () =>
  AULAS.flatMap((aula) => {
    const par = AULAS_REALIZADOR[aula]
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
  'fronteira',
  'situacao',
  'porque',
  'momento',
  'muda',
  'explica',
  'escolha',
  'semAntecipar',
])
const caso = (item: AulaFaiscaMomento) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(item.config).filter(([k]) => !SO_DA_FAIXA.has(k))),
  )

/** O número dito por inteiro no texto. */
const diz = (texto: string, resposta: number) =>
  new RegExp(`(?<![\\d.,])${resposta}(?![\\d.,]\\d|\\d)`).test(texto)

describe('Realizador, módulo 3 (aulas 13 a 18): o caso próprio', () => {
  test('as seis aulas estão no catálogo do Realizador, com a mecânica de cada uma', () => {
    expect(Object.keys(CASOS_RV3).map(Number)).toEqual([...AULAS])
    expect(todos()).toHaveLength(12)
    for (const { aula, m, item } of todos()) {
      expect(cfg(item).mechanic).toBe(MECANICA[aula] as string)
      expect(cfg(item).momento).toBe(m)
      const casoDoMomento = CASOS_RV3[aula]?.[m - 1]
      if (casoDoMomento?.prompt) expect(item.prompt).toBe(casoDoMomento.prompt)
      if (casoDoMomento?.hints) expect(item.hints).toEqual(casoDoMomento.hints)
    }
  })

  test('cada momento é válido, sem erro editorial, e a solução não vai para a tela', () => {
    for (const { chave, item } of todos()) {
      const config = FaiscaGameConfigSchema.parse(item.config)
      const solution = FaiscaGameSolutionSchema.parse(item.solution)
      expect({ chave, issue: faiscaGameSolutionIssue(config, solution) }).toEqual({
        chave,
        issue: null,
      })
      expect(faiscaGameHasCheckButton(config)).toBe(false)
      expect(sol(item).explanation).toBe(PASSO[chave]?.festa as string)
      // Nem o porquê, nem a revisão, nem a fronteira: o Realizador leva a uma situação nova.
      expect(cfg(item).porque).toBeUndefined()
      expect(cfg(item).revisao).toBeUndefined()
      expect(cfg(item).fronteira).toBeUndefined()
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
      for (const privado of ['explanation', 'falasMetodos', 'certa', 'certo'])
        expect(learner).not.toContain(`"${privado}"`)
      expect(learner).not.toContain(sol(item).explanation)
      for (const fala of [...sol(item).situacao.falasMetodos, ...sol(item).situacao.falas])
        expect(learner).not.toContain(JSON.stringify(fala))
      expect(learner).toContain(JSON.stringify(cfg(item).previsao.pergunta))
      expect(learner).toContain(JSON.stringify(cfg(item).situacao.contexto))
    }
  })

  test('a previsão e a situação têm a forma certa: a fala da razão certa é a festa', () => {
    for (const { aula, m, chave, item } of todos()) {
      const c = cfg(item)
      const s = sol(item)
      const casoDoMomento = CASOS_RV3[aula]?.[m - 1]
      expect(s.previsao).toBe(PASSO[chave]?.previsao as number)
      expect(s.previsao).toBeLessThan(c.previsao.opcoes.length)
      if (casoDoMomento?.prever)
        expect(c.previsao).toEqual({
          pergunta: casoDoMomento.prever.pergunta,
          opcoes: casoDoMomento.prever.opcoes,
        })
      const situacao = casoDoMomento?.situacao
      if (situacao) {
        expect(c.situacao).toEqual({
          contexto: situacao.contexto,
          metodos: situacao.metodos.map((k) => k.t),
          pergunta: situacao.pergunta,
          razoes: situacao.razoes.map((k) => k.t),
        })
        expect(s.situacao.metodo).toBe(situacao.metodoCerto)
        expect(s.situacao.certa).toBe(situacao.certa)
        expect(s.situacao.falasMetodos).toEqual(situacao.metodos.map((k) => k.fala))
        for (const [i, razao] of situacao.razoes.entries())
          expect(razao.porque.length > 0).toBe(i !== situacao.certa)
      }
      expect(c.situacao.metodos).toHaveLength(3)
      expect(c.situacao.razoes).toHaveLength(3)
      // O caminho certo é o da mesma matemática; os outros, não.
      for (const [i, fala] of s.situacao.falasMetodos.entries())
        expect(fala.startsWith('É a mesma matemática da aula')).toBe(i === s.situacao.metodo)
      expect(s.situacao.falas[s.situacao.certa]).toBe(s.explanation)
      for (const [i, fala] of s.situacao.falas.entries())
        if (i !== s.situacao.certa) expect(fala.length > 0 && fala !== s.explanation).toBe(true)
    }
  })

  test('sem a previsão não começa; com ela e o brinquedo certo, pede a situação nova', () => {
    for (const { chave, item } of todos()) {
      const start = createFaiscaGameState(item.config)
      expect(parseFaiscaGameState(item.config, start)).toEqual(start)
      expect(isFaiscaGameAnswered(item.config, start)).toBe(false)
      expect(check(item, {})).toMatchObject({ result: 'not_yet', marks: ['previsao'] })
      expect(check(item, VENCE[chave] ?? {}).marks).toEqual(['previsao'])
      expect(check(item, pronto(chave))).toEqual({
        result: 'not_yet',
        feedback: K_SITUACAO_PEDIDO,
        summary: expect.any(String),
        marks: ['situacao', 'previsao-certa'],
      })
      const outra = PASSO[chave]?.previsao === 0 ? 1 : 0
      expect(check(item, { ...VENCE[chave], previsao: outra }).marks).toEqual([
        'situacao',
        'previsao-diferente',
      ])
    }
  })

  test('a situação: cada caminho dá a sua fala, a razão errada o porquê, a certa passa com a festa', () => {
    for (const { chave, item } of todos()) {
      const s = sol(item).situacao
      const jogada = pronto(chave)
      for (const i of [0, 1, 2].filter((k) => k !== s.metodo)) {
        const tocou = { ...jogada, situacaoMetodo: i }
        expect(decides(item, jogada, tocou)).toBe(true)
        expect(check(item, tocou)).toEqual({
          result: 'not_yet',
          feedback: s.falasMetodos[i] as string,
          summary: expect.any(String),
          marks: ['situacao', `situacao-metodo-${i}`, 'previsao-certa'],
        })
      }
      const achou = { ...jogada, situacaoMetodo: s.metodo }
      expect(check(item, achou)).toEqual({
        result: 'not_yet',
        feedback: s.falasMetodos[s.metodo] as string,
        summary: expect.any(String),
        marks: ['situacao', 'situacao-razao', 'previsao-certa'],
      })
      for (const i of [0, 1, 2].filter((k) => k !== s.certa)) {
        const escolheu = { ...achou, situacaoRazao: i }
        expect(decides(item, achou, escolheu)).toBe(true)
        expect(check(item, escolheu)).toEqual({
          result: 'not_yet',
          feedback: s.falas[i] as string,
          summary: expect.any(String),
          marks: ['situacao', 'situacao-razao', `situacao-razao-${i}`, 'previsao-certa'],
        })
      }
      const certa = { ...achou, situacaoRazao: s.certa }
      expect(check(item, certa)).toMatchObject({
        result: 'passed',
        feedback: sol(item).explanation,
      })
      expect(isFaiscaGameAnswered(item.config, stateOf(item, certa))).toBe(true)
      // A razão certa sem o caminho certo não passa.
      expect(check(item, { ...jogada, situacaoRazao: s.certa }).result).toBe('not_yet')
    }
  })

  test('os erros típicos do brinquedo dão a fala exata, sem abrir a situação', () => {
    for (const { chave, item } of todos()) {
      const erros = ERROS[chave] ?? []
      expect(erros.length).toBeGreaterThan(0)
      for (const [patch, fala] of erros) {
        const result = check(item, { ...patch, previsao: PASSO[chave]?.previsao })
        expect({ chave, feedback: result.feedback }).toEqual({ chave, feedback: fala })
        expect(result.result).toBe('not_yet')
        expect(result.marks ?? []).not.toContain('situacao')
      }
    }
  })

  test('nenhuma dica, retorno, fala fixa, previsão ou "No vídeo:" diz uma resposta ainda vazia', () => {
    for (const { aula, chave, item } of todos()) {
      const s = sol(item)
      const lacunas = [...(s.registro ?? []), ...(s.lacunas ?? [])]
      const respostas = RESPOSTAS[chave] ?? []
      expect(lacunas.map((l) => l.certo)).toEqual(respostas.map((r) => r.at(-1) as number))
      // Cada texto, com a primeira lacuna cuja resposta ele não pode dizer.
      const textos: (readonly [string, number])[] = [
        [item.prompt, 0],
        ...item.hints.map((t) => [t, 0] as const),
        [cfg(item).previsao.pergunta, 0],
        ...cfg(item).previsao.opcoes.map((t) => [t, 0] as const),
        ...lacunas.flatMap((l, i) =>
          [...(l.erros ?? []).map((e) => e.fala), ...(l.outro ? [l.outro] : [])].map(
            (t) => [t, i] as const,
          ),
        ),
        ...(s.proximos ?? []).map((t, k) => [t, k + 1] as const),
        // As falas dos passos do pior caso (a do pior caso e a da peça a mais).
        ...(s.falas ?? []).map((t, k) => [t, s.falas?.length === 4 && k >= 2 ? 1 : 0] as const),
        // O "No vídeo:" é conferido depois que o coordenador copia o da fonte dos vídeos para o
        // core (`rever_no_core.py`); antes disso, o protótipo ainda está no lugar.
        ...(REVER_DO_REALIZADOR[aula] ? [[item.rever, 0] as const] : []),
      ]
      for (const [texto, desde] of textos)
        for (const resposta of respostas.slice(desde).flat())
          expect({ chave, texto, diz: diz(texto, resposta) }).toEqual({ chave, texto, diz: false })
    }
  })

  test('o caso de cada momento não repete o de outra faixa, de um protótipo nem de outra aula do Realizador', () => {
    const outras: Readonly<Record<string, Readonly<Record<number, readonly AulaFaiscaMomento[]>>>> =
      {
        faisca: AULAS_FAISCA as never,
        explorador: AULAS_EXPLORADOR,
        construtor: AULAS_CONSTRUTOR,
        inventor: AULAS_INVENTOR,
        arquiteto: AULAS_ARQUITETO,
        'arquiteto-prototipo': AULAS_ARQUITETO_BASE,
        visionario: AULAS_VISIONARIO,
        'visionario-prototipo': AULAS_VISIONARIO_BASE,
        realizador: AULAS_REALIZADOR,
        'realizador-prototipo': AULAS_REALIZADOR_BASE,
      }
    const daMecanica = (mecanica: string, aulaDoRealizador: number) =>
      Object.entries(outras).flatMap(([faixa, aulas]) =>
        Object.entries(aulas).flatMap(([aula, momentos]) =>
          faixa.startsWith('realizador') && Number(aula) === aulaDoRealizador
            ? []
            : momentos
                .filter((m) => m.config.mechanic === mecanica)
                .map((m, i) => ({ onde: `${faixa}/${aula}/${i + 1}`, caso: caso(m) })),
        ),
      )
    for (const { aula, chave, item } of todos()) {
      const iguais = daMecanica(MECANICA[aula] as string, aula).filter((o) => o.caso === caso(item))
      expect({ chave, iguais }).toEqual({ chave, iguais: [] })
    }
    // Os casos novos também saem do protótipo da própria aula.
    for (const chave of CASO_NOVO) {
      const [aula, m] = chave.split('-').map(Number)
      const base = AULAS_REALIZADOR_BASE[aula ?? 0]?.[(m ?? 1) - 1]
      const item = AULAS_REALIZADOR[aula ?? 0]?.[(m ?? 1) - 1]
      if (!base || !item) throw new Error(`Sem momento: ${chave}`)
      expect(caso(item)).not.toBe(caso(base))
    }
    for (const aula of AULAS) {
      const [m1, m2] = AULAS_REALIZADOR[aula] ?? []
      if (!m1 || !m2) throw new Error(`Sem aula: ${aula}`)
      expect(caso(m1)).not.toBe(caso(m2))
    }
  })

  test('o protótipo (AULAS_REALIZADOR_BASE) continua o mesmo', () => {
    for (const aula of [13, 15, 18]) {
      expect(AULAS_REALIZADOR_BASE[aula]).toBe(RR1_AULAS[aula] as never)
      expect(AULAS_REALIZADOR[aula]).not.toBe(AULAS_REALIZADOR_BASE[aula])
    }
    expect(AULAS_REALIZADOR_BASE[17]).toBe(RR2_AULAS[17] as never)
    expect(AULAS_REALIZADOR_BASE[14]).toBe(Y2_AULAS[14] as never)
    expect(AULAS_REALIZADOR_BASE[16]).toBe(Y3_AULAS[16] as never)
    const base = (aula: number, m: 1 | 2) =>
      AULAS_REALIZADOR_BASE[aula]?.[m - 1]?.config as unknown as Patch
    expect(base(13, 1)).toMatchObject({ caixas: 2, limite: 3, pecas: 8 })
    expect(base(13, 2)).toMatchObject({ caixas: 4, limite: 3, pecas: 16 })
    expect(base(14, 1)).toMatchObject({ hora: 8, inicio: 20, fim: 130 })
    expect(base(15, 1)).toMatchObject({ pecas: 12, tesouras: true })
    expect(base(15, 2)).toMatchObject({ pecas: 24, tesouras: false })
    expect(base(16, 2)).toMatchObject({ passos: 14 })
    expect(base(17, 2)).toMatchObject({ colunas: 7, linhas: 6 })
    expect(base(18, 2)).toMatchObject({ simbolos: ['estrela', 'lua', 'coracao', 'gota'] })
    expect(AULAS_REALIZADOR_BASE[18]?.[0]?.solution).toMatchObject({
      proximos: ['Isso, 18 pares ao todo. Agora tire o proibido: 18 − 1.'],
    })
    expect(AULAS_REALIZADOR_BASE[14]?.[1]?.hints).toEqual([
      'Primeiro chegue à hora cheia. Uma hora tem 60 minutos, não 100.',
    ])
    expect(AULAS_REALIZADOR_BASE[16]?.[1]?.config).toMatchObject({
      previsao: { pergunta: 'Agora são 14 passos, 2 a mais. Para onde a seta vai apontar?' },
    })
  })
})
