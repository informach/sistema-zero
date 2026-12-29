import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok } from './base'
import {
  KIT_CONFIG,
  KIT_JOGADA,
  KIT_SOLUCAO,
  type KitLacunaSolucao,
  type KitRegistroConferido,
  kAvalia,
  kConfereRegistro,
  kDigitou,
  kEscolheuPorque,
  kitIssue,
  kitJogadaInicial,
  kitPlayIssue,
  kRegistroPlayIssue,
  kregistro,
  kregistroSolucao,
} from './kit-aulas'

/**
 * Visionário · experiências NOVAS das aulas do curso de matemática (15–17 anos), grupo 3: V33
 * peças iguais e separadores, V34 entre dois quadrados (canvas de 18/12/2026). Arquivo do agente
 * deste grupo: só ele mexe aqui.
 *
 * As duas partem dos brinquedos do Arquiteto (A19 `aula_arq_separadores` e A23 `aula_arq_raiz`, em
 * `./q2`), copiados e adaptados sem mexer neles: o Arquiteto não muda. O que o Visionário pede a
 * mais:
 * - V33 (`aula_vis_separadores`): até 6 peças (fila de até 8 posições, 28 filas), as falas com
 *   “peças”, e o momento 1 lista só algumas filas (`listar`, 3 no protótipo) antes de contar sem
 *   listar (“8 × 7 ÷ 2 = ☐☐”). O momento 2 monta uma fila e digita “filas = ☐☐”. Com `filaLonga`
 *   (acréscimo do Realizador, revisão de 22/12/2026), 7 e 8 peças (fila de 9 e 10 posições).
 * - V34 (`aula_vis_entre_quadrados`): o número não é um quadrado perfeito. O quadrado cresce até
 *   PASSAR do número e trava no primeiro que passa, com a última borda em amarelo. Momento 1: o
 *   registro “√36 = ☐” (o quadrado que cabe) e o intervalo entre os cartões “5 e 6 · 6 e 7 ·
 *   7 e 8”. Momento 2 (uma etapa a menos): “menor = ☐☐”.
 * Ambas usam o kit comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado de
 * toque e o passo do Visionário (a previsão antes; depois do acerto, a fronteira).
 *
 * Referência de comportamento, falas e números: os protótipos `V33-Repeticao` e `V34-Raiz`
 * (`gen-aulas-vis/v33.py`, `v34.py`). Nenhum tem botão Conferir: o toque que decide já confere.
 * Quando o passo atual está certo e falta o próximo, o avaliador devolve `not_yet` com a fala do
 * próximo passo e a marca `etapa-N` (N = o passo do plano). O número errado de uma lacuna devolve o
 * porquê dele (da solução), as marcas `lacuna` e `lacuna-<i>` e o que muda no material (`vazia`:
 * a fila vira a de uma caixa só; `fila`: a fila de cima do quadrado que cabe treme). As ações que
 * só guiam (pôr um separador, uma fila nova na lista, crescer o quadrado) a tela confere sozinha,
 * com as falas do protótipo (as `vis…Fala` daqui, as mesmas do servidor).
 */

const momento = z.union([z.literal(1), z.literal(2)])
const fala = z.string().trim().min(1).max(300)

/**
 * O que acende no material quando a lacuna `lacuna` recebe `valor` (sem `valor`: qualquer número
 * que não é um dos erros previstos da lacuna).
 */
const realce = z
  .array(
    z
      .strictObject({
        lacuna: xint(0, 7),
        valor: xint(0, 99_999).optional(),
        marca: z.string().regex(/^[a-z][a-z0-9-]{0,23}$/),
      })
      .readonly(),
  )
  .max(16)
  .readonly()
type Realce = z.infer<typeof realce>

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'
/** O número com o ponto dos milhares, como no protótipo (2.025). */
export const visMilhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** O registro da solução: os números certos na ordem, e cada realce de uma lacuna e do material. */
function registroIssue(
  registro: readonly KitLacunaSolucao[],
  certos: readonly number[],
  realces: Realce | undefined,
  marcas: readonly string[],
): string | null {
  if (registro.map((lacuna) => lacuna.certo).join() !== certos.join())
    return `O registro é ${certos.join(', ')}.`
  if (realces?.some((item) => item.lacuna >= registro.length || !marcas.includes(item.marca)))
    return 'Cada realce é de uma lacuna e de uma parte do material.'
  return null
}

/**
 * Confere as lacunas (`kConfereRegistro`). No número errado que não é um dos erros previstos,
 * `especial` pode dar a fala e a marca (um erro que depende do número); senão vale o `outro` e o
 * realce sem `valor`. O realce do material entra nas marcas.
 */
function confere(
  registro: readonly KitLacunaSolucao[],
  valores: readonly (number | null)[] | undefined,
  realces: Realce | undefined,
  opcoes: Readonly<{
    extras?: readonly string[]
    especial?: (valor: number) => Readonly<{ fala: string; marca?: string }> | null
  }> = {},
): KitRegistroConferido {
  const conferido = kConfereRegistro(registro, valores, opcoes)
  if (conferido.tipo !== 'errado') return conferido
  const valor = valores?.[conferido.indice] ?? 0
  const previsto = registro[conferido.indice]?.erros?.some((erro) => erro.valor === valor)
  const especial = previsto ? null : opcoes.especial?.(valor)
  const daLacuna = realces?.filter((item) => item.lacuna === conferido.indice) ?? []
  const marca = previsto
    ? daLacuna.find((item) => item.valor === valor)?.marca
    : especial
      ? especial.marca
      : daLacuna.find((item) => item.valor === undefined)?.marca
  const avaliacao = conferido.avaliacao
  return {
    ...conferido,
    avaliacao: {
      ...avaliacao,
      feedback: especial?.fala ?? avaliacao.feedback,
      marks: [...(avaliacao.marks ?? []), ...(marca ? [marca] : [])],
    },
  }
}

/** Quantos algarismos cabem em cada lacuna (o protótipo deixa digitar o erro provável, como 56). */
function registroPlayIssue(
  valores: readonly (number | null)[],
  maximos: readonly number[],
): string | null {
  const issue = kRegistroPlayIssue(valores, maximos.length, Math.max(...maximos))
  if (issue) return issue
  if (valores.some((v, i) => v !== null && String(v).length > (maximos[i] ?? 0)))
    return 'Algarismos demais numa lacuna.'
  return null
}

// ── V33 · Peças iguais e separadores ──────────────────────────────────────────────────────

/**
 * A posição de um separador na fila (0 = a primeira; até 8 posições, ou até 10 com a fila longa do
 * Realizador, `filaLonga`).
 */
const posicao = xint(0, 9)
/** As peças de sempre (fila de até 8 posições, 28 filas). */
export const VIS_SEP_MAX_PECAS = 6
/**
 * As peças com a fila longa (`filaLonga`, revisão do Realizador de 22/12/2026): fila de até 10
 * posições, 45 filas. Sem o campo, o teto continua `VIS_SEP_MAX_PECAS`.
 */
export const VIS_SEP_MAX_PECAS_LONGA = 8
/** Uma fila montada: a posição do separador 1 e a do separador 2. */
const fila = z.tuple([posicao, posicao]).readonly()

/**
 * `pecas` peças iguais em 3 caixas, caixa vazia vale: uma fila de `pecas + 2` posições e 2
 * separadores numa bandeja. A pessoa põe os 2 separadores (toque no separador e depois na
 * posição, ou arrasta); as outras posições viram peças e as caixas mostram quantas ficaram em cada
 * uma. Momento 1: cada fila nova entra na lista (a repetida é recusada: os separadores são
 * iguais); com `listar` filas na lista, o registro “8 × 7 ÷ 2 = ☐☐”. Momento 2: monta uma fila e
 * digita “filas = ☐☐”.
 */
const separadoresConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_separadores'),
    momento,
    /** As peças iguais (a fila tem 2 posições a mais, as dos separadores). */
    pecas: xint(1, VIS_SEP_MAX_PECAS_LONGA),
    /** Momento 1: quantas filas a lista pede antes de contar sem listar. */
    listar: xint(1, 6).optional(),
    /**
     * `true` (o caso próprio do Realizador, revisão de 22/12/2026): aceita 7 e 8 peças (fila de 9 e
     * 10 posições, 36 e 45 filas); a tela aperta o passo da fila para caber no mesmo quadro.
     * Ausente = até 6 peças, como antes (o Visionário continua igual).
     */
    filaLonga: z.literal(true).optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const separadoresPlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_separadores'),
    /** A fila na mesa: a posição de cada separador, ou `null` (na bandeja). */
    seps: z.tuple([posicao.nullable(), posicao.nullable()]).readonly(),
    /** Momento 1: as filas que entraram na lista, na ordem. */
    lista: z.array(fila).max(6).readonly(),
    /** Momento 2: já montou uma fila (abre o teclado). */
    montou: z.boolean(),
    /** Momento 1: o total pela conta. Momento 2: quantas filas existem. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
/** O que muda no material: a fila vira a de uma caixa só (“caixa vazia vale”). */
export const VIS_SEP_REALCES = ['vazia'] as const
const separadoresSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_separadores'),
    /** Quantas filas diferentes existem (2 posições em `pecas + 2`; até 45 com a fila longa). */
    filas: xint(1, 45),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type SeparadoresBase = Readonly<{ momento: 1 | 2; pecas: number }>

/** As posições da fila (as peças e os 2 separadores). */
export const visSepPosicoes = (config: Readonly<{ pecas: number }>) => config.pecas + 2
/** Quantas filas diferentes: escolher 2 posições em P, P × (P − 1) ÷ 2. */
export const visSepFilas = (config: Readonly<{ pecas: number }>) => {
  const p = visSepPosicoes(config)
  return (p * (p - 1)) / 2
}
/** Quantas filas a lista do momento 1 pede (o `META` do protótipo). */
export const visSepListar = (config: Readonly<{ listar?: number }>) => config.listar ?? 0
/** Quantas peças ficam em cada caixa com os separadores nas posições `seps` (ou `null`). */
export function visSepDistribuicao(
  posicoes: number,
  seps: readonly (number | null)[],
): [number, number, number] | null {
  const [s0, s1] = seps
  if (s0 == null || s1 == null || s0 === s1) return null
  const a = Math.min(s0, s1)
  const b = Math.max(s0, s1)
  return [a, b - a - 1, posicoes - 1 - b]
}
/** A chave da fila, com os separadores trocados ou não (eles são iguais). */
export const visSepChave = (f: readonly (number | null)[]) =>
  [...f].sort((x, y) => (x ?? -1) - (y ?? -1)).join(',')
const txt = (d: readonly number[]) => d.join(', ')
/** As falas do protótipo que a tela também diz. */
export const visSepFala = {
  comeco: (config: SeparadoresBase) =>
    config.momento === 1
      ? `${config.pecas} peças iguais, 3 caixas. Ponha os 2 separadores: toque num separador e depois numa posição.`
      : `Agora ${config.pecas} peças e ${visSepPosicoes(config)} posições. Monte uma fila com os 2 separadores.`,
  escolheu: 'Agora toque numa posição da fila.',
  escolheuNaFila: 'Toque noutra posição, ou neste separador de novo para tirar.',
  semSeparador: 'Toque primeiro num separador. Depois, numa posição da fila.',
  voltou: 'O separador voltou para a bandeja.',
  mesmaPosicao:
    'Cada posição recebe uma coisa só. Para uma caixa ficar vazia, ponha os separadores lado a lado.',
  outro: 'Isso. Agora o outro separador.',
  nova: (d: readonly number[]) => `Nova: ${txt(d)}. Cada fila é uma distribuição. Monte outra.`,
  repetida: (d: readonly number[]) =>
    `A fila ${txt(d)} já está na lista. Mude um separador de lugar.`,
  trocada: (d: readonly number[]) =>
    `Os separadores são iguais: trocar um pelo outro dá a mesma fila, ${txt(d)}.`,
  contar: (config: SeparadoresBase) => {
    const p = visSepPosicoes(config)
    return `Listar todas daria trabalho. Conte sem listar: ${p} posições, escolha 2. ${p} × ${p - 1} ÷ 2 = ?`
  },
  quantas: (d: readonly number[] | null) =>
    d
      ? `Esta fila é a distribuição ${txt(d)}. Quantas filas diferentes existem?`
      : 'Quantas filas diferentes existem?',
  esta: (d: readonly number[]) => `Esta fila é ${txt(d)}.`,
}

const separadores = defineExplorador(
  { config: separadoresConfig, play: separadoresPlay, solution: separadoresSolution },
  {
    label: 'Visionário · Aula 33 · Peças iguais e separadores',
    guide: {
      skill:
        'Contar distribuições de peças iguais em caixas sem listar: cada fila de peças e separadores é uma escolha de 2 posições',
      home: 'Distribuam 6 balas iguais em 3 potes (pote vazio vale) com 2 palitos como separadores: listem 3 jeitos e depois contem sem listar, 8 posições, escolha 2: 8 × 7 ÷ 2 = 28. E sem pote vazio?',
    },
    configIssue(config) {
      if (!config.filaLonga && config.pecas > VIS_SEP_MAX_PECAS)
        return [['pecas'], `Até ${VIS_SEP_MAX_PECAS} peças: a fila tem até 8 posições.`]
      if (config.momento === 1) {
        if (config.listar === undefined)
          return [['listar'], 'O momento 1 diz quantas filas a lista pede.']
        if (config.listar > visSepFilas(config))
          return [['listar'], 'A lista não pede mais filas do que existem.']
      } else if (config.listar !== undefined) return [['listar'], 'O momento 2 não tem lista.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const filas = visSepFilas(config)
      if (solution.filas !== filas) return 'As filas são 2 posições escolhidas na fila.'
      return registroIssue(solution.registro, [filas], solution.realce, VIS_SEP_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_separadores',
      seps: [null, null],
      lista: [],
      montou: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const p = visSepPosicoes(config)
      const [s0, s1] = play.seps
      if ((s0 != null && s0 >= p) || (s1 != null && s1 >= p)) return 'Posição fora da fila.'
      if (s0 != null && s0 === s1) return 'Cada posição recebe uma coisa só.'
      if (config.momento === 2) {
        if (play.lista.length) return 'O momento 2 não tem lista.'
        if (temNumero(play.registro) && !play.montou) return 'Primeiro monte uma fila.'
        return registroPlayIssue(play.registro, [2])
      }
      if (play.montou) return 'O momento 1 monta a lista.'
      if (play.lista.some(([a, b]) => a >= p || b >= p || a === b)) return 'Fila impossível.'
      const chaves = play.lista.map(visSepChave)
      if (new Set(chaves).size !== chaves.length) return 'Fila repetida na lista.'
      const listar = visSepListar(config)
      if (play.lista.length > listar) return 'Filas demais na lista.'
      if (temNumero(play.registro) && play.lista.length < listar)
        return 'Primeiro monte as filas da lista.'
      return registroPlayIssue(play.registro, [2])
    },
    answered: (_config, play) =>
      play.lista.length > 0 ||
      play.montou ||
      play.seps.some((s) => s !== null) ||
      temNumero(play.registro),
    evaluate(config, solution, play) {
      const p = visSepPosicoes(config)
      const total = visSepFilas(config)
      const summary = `Fila ${lista([...play.seps])}; lista ${play.lista.map(visSepChave).join(' ') || '-'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (config.momento === 1) {
          if (!play.lista.length) return xnotYet(visSepFala.comeco(config), summary, ['etapa-1'])
          if (play.lista.length < visSepListar(config)) {
            const ultima = play.lista[play.lista.length - 1] ?? [0, 1]
            const d = visSepDistribuicao(p, ultima) ?? [0, 0, 0]
            return xnotYet(visSepFala.nova(d), summary, ['etapa-2'])
          }
          const conta = confere(solution.registro, play.registro, solution.realce, {
            extras: ['etapa-3'],
          })
          if (conta.tipo === 'falta')
            return xnotYet(visSepFala.contar(config), summary, ['etapa-3'])
          if (conta.tipo === 'errado') return conta.avaliacao
          return xok(solution.explanation, `${summary} ${p} × ${p - 1} ÷ 2 = ${total}.`)
        }
        if (!play.montou) return xnotYet(visSepFala.comeco(config), summary, ['etapa-1'])
        const conta = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-2'],
        })
        if (conta.tipo === 'falta')
          return xnotYet(visSepFala.quantas(visSepDistribuicao(p, play.seps)), summary, ['etapa-2'])
        if (conta.tipo === 'errado') return conta.avaliacao
        return xok(solution.explanation, `${summary} ${total} filas.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A lista completa (momento 1) e a primeira fila montada (momento 2) decidem; as filas do
    // meio a tela guia. O número e a fronteira também decidem.
    decides: (config, before, after) =>
      (config.momento === 1 &&
        after.lista.length === visSepListar(config) &&
        before.lista.length < after.lista.length) ||
      (after.montou && !before.montou) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── V34 · Entre dois quadrados ────────────────────────────────────────────────────────────

/** O maior lado da malha. */
export const VIS_ENTRE_MAX = 15
/** O lado do maior quadrado que cabe no número (o menor dos dois inteiros vizinhos da raiz). */
export const visEntreMenor = (numero: number) => Math.floor(Math.sqrt(numero))
/** O número é um quadrado perfeito (a raiz não fica entre dois inteiros). */
export const visEntreQuadrado = (numero: number) => {
  const l = Math.round(Math.sqrt(numero))
  return l * l === numero
}
/** Os cartões do intervalo (momento 1), na ordem: abaixo, o certo, acima. */
export const VIS_ENTRE_INTERVALOS = ['abaixo', 'entre', 'acima'] as const
export type VisEntreIntervalo = (typeof VIS_ENTRE_INTERVALOS)[number]
/** O texto de cada cartão do intervalo: “5 e 6”, “6 e 7”, “7 e 8” (públicos: só repetem a config). */
export const visEntreCartoes = (
  config: Readonly<{ numero: number }>,
): Readonly<Record<VisEntreIntervalo, string>> => {
  const l = visEntreMenor(config.numero)
  return { abaixo: `${l - 1} e ${l}`, entre: `${l} e ${l + 1}`, acima: `${l + 1} e ${l + 2}` }
}

/**
 * A malha de até 15 × 15: o quadrado cresce borda a borda (“+ borda”, toque no canto ou arrasto
 * do canto) e encolhe (“− borda”) até PASSAR do `numero` (que não é um quadrado perfeito). O
 * primeiro quadrado que passa trava, com a última borda em amarelo: sem ela sobra o quadrado que
 * cabe. Momento 1: “√36 = ☐” e depois o intervalo entre os cartões. Momento 2: sem o “faltam” e
 * sem o registro do meio, “menor = ☐☐”.
 */
const entreConfig = z
  .strictObject({
    mechanic: z.literal('aula_vis_entre_quadrados'),
    momento,
    /** Os quadradinhos do alvo (não é um quadrado perfeito; o 1º quadrado que passa cabe na malha). */
    numero: xint(5, VIS_ENTRE_MAX * VIS_ENTRE_MAX - 1),
    /**
     * `true` (o caso próprio do Visionário, revisão de 22/12/2026): depois da raiz do quadrado que
     * cabe, a fala que pede o intervalo não diz as duas contas (“10 × 10 = 100 cabe e 11 × 11 =
     * 121 passa”), que já são os dois inteiros do cartão certo; diz o que comparar. Ausente = como
     * antes (o Realizador continua igual).
     */
    semAntecipar: z.literal(true).optional(),
    /**
     * `true` (só o momento 1; o Visionário liga, revisão do Faça você de 22/12/2026): a fala do
     * começo cabe em duas linhas no balão do tablet (`visEntreFala.comecoCurto`; a do protótipo tem
     * três). Ausente = como antes.
     */
    pedidoCurto: z.literal(true).optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const entrePlay = z
  .strictObject({
    mechanic: z.literal('aula_vis_entre_quadrados'),
    /** O lado do quadrado montado na malha. */
    lado: xint(1, VIS_ENTRE_MAX),
    /** Momento 1: a raiz do quadrado que cabe. Momento 2: o menor inteiro. */
    registro: kregistro,
    /** Momento 1: o cartão do intervalo escolhido. */
    intervalo: z.enum(VIS_ENTRE_INTERVALOS).nullable(),
    ...KIT_JOGADA,
  })
  .readonly()
/** O que acende no material: a fila de cima do quadrado que cabe (o lado). */
export const VIS_ENTRE_REALCES = ['fila'] as const
/**
 * A fala de um número errado de `de` a `ate` que não é um erro previsto: `{n}` = o número,
 * `{q}` = n × n; `marca` (opcional) é o realce do material.
 */
const faixa = z
  .strictObject({
    de: xint(0, 99),
    ate: xint(0, 99),
    fala,
    marca: z.enum(VIS_ENTRE_REALCES).optional(),
  })
  .readonly()
const entreSolution = z
  .strictObject({
    mechanic: z.literal('aula_vis_entre_quadrados'),
    /** O menor dos dois inteiros: o lado do quadrado que cabe. */
    menor: xint(2, VIS_ENTRE_MAX - 1),
    registro: kregistroSolucao,
    /** As falas dos números errados por faixa (a primeira que contém o número vale). */
    faixas: z.array(faixa).max(4).readonly(),
    /** Momento 1: a fala do cartão abaixo (“5 e 6”) e a do acima (“7 e 8”). */
    abaixo: fala.optional(),
    acima: fala.optional(),
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type EntreBase = Readonly<{ momento: 1 | 2; numero: number; pedidoCurto?: true }>

/** A fala do começo do momento 1 com `pedidoCurto` (duas linhas no balão do tablet). */
const entreComecoCurto = (numero: number) =>
  `Cresça o quadrado até passar de ${numero}: toque em + borda ou arraste o canto.`
/** As falas do protótipo que a tela também diz. */
export const visEntreFala = {
  comeco: (config: EntreBase) =>
    config.momento === 1
      ? config.pedidoCurto
        ? entreComecoCurto(config.numero)
        : `√${config.numero}: cresça o quadrado até passar de ${config.numero} quadradinhos. Toque em + borda, ou arraste o canto.`
      : `Agora ${config.numero} quadradinhos. Cresça até passar e ache o menor inteiro.`,
  /** A fala do começo do momento 1 com `pedidoCurto` (duas linhas no balão do tablet). */
  comecoCurto: (numero: number) => entreComecoCurto(numero),
  /** O quadrado foi de `de` a `n` de lado (ainda sem passar do número). */
  borda: (config: EntreBase, de: number, n: number) => {
    const area = n * n
    if (config.momento === 2) return `${area} quadradinhos. Ainda não passou de ${config.numero}.`
    const falta = `São ${area}; faltam ${config.numero - area} para ${config.numero}.`
    return n > de ? `A borda nova pôs ${area - de * de}. ${falta}` : falta
  },
  /** Passou bem: não é o primeiro quadrado que passa. */
  passouBem: (config: EntreBase, n: number) =>
    `Passou: ${visMilhar(n * n)} é bem mais que ${config.numero}. Tire uma borda.`,
  /** O primeiro quadrado que passa: trava e pede o registro. */
  passou: (config: EntreBase) => {
    const l = visEntreMenor(config.numero)
    const passa = visMilhar((l + 1) * (l + 1))
    return config.momento === 1
      ? `${passa} passou de ${config.numero}. Sem a borda amarela sobra um quadrado de ${l * l}, que cabe. Qual é √${l * l}?`
      : `${passa} passou de ${config.numero}. √${config.numero} fica entre quais inteiros? Digite o menor.`
  },
  /** Momento 1: o lado certo; falta o intervalo. */
  cabe: (config: EntreBase) => {
    const l = visEntreMenor(config.numero)
    return `Isso: ${l} × ${l} = ${l * l} cabe e ${l + 1} × ${l + 1} = ${(l + 1) * (l + 1)} passa. Entre quais inteiros fica √${config.numero}?`
  },
  /** Momento 1 com `semAntecipar`: o lado certo; aponta o que comparar, sem os dois inteiros. */
  cabeSemAntecipar: (config: EntreBase) =>
    `Isso. Agora compare ${config.numero} com o quadrado que cabe e com o que passou: entre quais inteiros fica √${config.numero}?`,
  naoCabe: 'Não cabe mais nada aqui. Tire uma borda.',
  menor: 'Já é o menor quadrado: 1 quadradinho.',
  parado: (config: EntreBase) => `O quadrado já passou de ${config.numero}. Agora siga o plano.`,
}

const entre = defineExplorador(
  { config: entreConfig, play: entrePlay, solution: entreSolution },
  {
    label: 'Visionário · Aula 34 · Entre dois quadrados',
    guide: {
      skill:
        'Estimar uma raiz quadrada entre dois inteiros: o maior quadrado que cabe e o primeiro que passa',
      home: 'Com papel quadriculado, cresçam um quadrado até passar de 37 quadradinhos: 6 por 6 = 36 cabe e 7 por 7 = 49 passa, então √37 fica entre 6 e 7. E √90?',
    },
    configIssue(config) {
      if (visEntreQuadrado(config.numero))
        return [['numero'], 'O número não é um quadrado perfeito: a raiz fica entre dois inteiros.']
      if (config.momento === 2 && config.pedidoCurto)
        return [['pedidoCurto'], 'O pedido curto é do momento 1.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const menor = visEntreMenor(config.numero)
      if (solution.menor !== menor) return 'O menor é o lado do maior quadrado que cabe.'
      if ((config.momento === 1) !== Boolean(solution.abaixo && solution.acima))
        return 'Só o momento 1 escolhe o intervalo (com as falas dos dois cartões errados).'
      if (solution.faixas.some((f) => f.de > f.ate)) return 'Cada faixa vai de um número a outro.'
      return registroIssue(solution.registro, [menor], solution.realce, VIS_ENTRE_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_vis_entre_quadrados',
      lado: 1,
      registro: [],
      intervalo: null,
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const passa = visEntreMenor(config.numero) + 1
      if (temNumero(play.registro) && play.lado !== passa)
        return 'Primeiro passe do número com o quadrado.'
      if (play.intervalo !== null) {
        if (config.momento === 2) return 'O momento 2 não escolhe o intervalo.'
        if (play.registro[0] == null) return 'Primeiro a raiz do quadrado que cabe.'
      }
      return registroPlayIssue(play.registro, [2])
    },
    answered: (_config, play) =>
      play.lado > 1 || temNumero(play.registro) || play.intervalo !== null,
    evaluate(config, solution, play) {
      const menor = visEntreMenor(config.numero)
      const area = play.lado * play.lado
      const summary = `Lado ${play.lado} (${area}); registro ${lista(play.registro)}; intervalo ${play.intervalo ?? '-'}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.lado <= menor)
          return xnotYet(
            play.lado === 1
              ? visEntreFala.comeco(config)
              : visEntreFala.borda(config, play.lado, play.lado),
            summary,
            ['etapa-1'],
          )
        if (play.lado > menor + 1)
          return xnotYet(visEntreFala.passouBem(config, play.lado), summary, ['etapa-1'])
        const lado = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-2'],
          especial: (valor) => {
            const f = solution.faixas.find((item) => valor >= item.de && valor <= item.ate)
            if (!f) return null
            return {
              fala: f.fala
                .replaceAll('{n}', String(valor))
                .replaceAll('{q}', visMilhar(valor * valor)),
              marca: f.marca,
            }
          },
        })
        if (lado.tipo === 'falta') return xnotYet(visEntreFala.passou(config), summary, ['etapa-2'])
        if (lado.tipo === 'errado') return lado.avaliacao
        if (config.momento === 1) {
          if (play.intervalo === null)
            return xnotYet(
              config.semAntecipar
                ? visEntreFala.cabeSemAntecipar(config)
                : visEntreFala.cabe(config),
              summary,
              ['etapa-3'],
            )
          if (play.intervalo !== 'entre')
            return xnotYet(
              (play.intervalo === 'abaixo' ? solution.abaixo : solution.acima) ??
                'Confira com os dois quadrados vizinhos.',
              summary,
              [`intervalo-${play.intervalo}`, 'etapa-3'],
            )
        }
        return xok(
          solution.explanation,
          `${summary} ${menor * menor} < ${config.numero} < ${(menor + 1) * (menor + 1)}.`,
        )
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O primeiro quadrado que passa decide (trava e abre o teclado); crescer e encolher a tela
    // guia. O número, o cartão do intervalo e a fronteira também decidem.
    decides: (config, before, after) =>
      (after.lado === visEntreMenor(config.numero) + 1 && before.lado !== after.lado) ||
      kDigitou(before.registro, after.registro) ||
      (after.intervalo !== null && after.intervalo !== before.intervalo) ||
      kEscolheuPorque(before, after),
  },
)

export const W3_MECHANICS = ['aula_vis_separadores', 'aula_vis_entre_quadrados'] as const
export const W3_CONFIGS = [separadoresConfig, entreConfig] as const
export const W3_PLAYS = [separadoresPlay, entrePlay] as const
export const W3_SOLUTIONS = [separadoresSolution, entreSolution] as const
export const W3_LOGICA = {
  aula_vis_separadores: separadores,
  aula_vis_entre_quadrados: entre,
} as const
