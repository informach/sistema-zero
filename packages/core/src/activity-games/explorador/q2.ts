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
 * Arquiteto · experiências NOVAS das aulas do curso de matemática (13–14 anos), grupo 2: A19
 * separadores, A23 raiz, A28 sistema (canvas de 18/12/2026). Arquivo do agente deste grupo: só ele
 * mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`), cada um uma config de
 * uma destas mecânicas `aula_arq_*`: as caixas e os separadores (A19: pôr os 2 separadores numa
 * fila; no momento 1 listar todas as filas e contar sem listar; no momento 2 montar uma e contar),
 * o lado do quadrado (A23: crescer o quadrado borda a borda até a área, ler o lado e, no momento 1,
 * escolher a raiz principal entre 12 e −12) e as duas relações em barras (A28: tirar a 2ª barra da
 * 1ª, achar o inteiro e o reduzido). Todas usam o kit comum (`./kit-aulas`): o plano, o tema, o
 * registro parcial pelo teclado de toque e o passo do Arquiteto (a previsão antes, a revisão da
 * solução de um colega depois do acerto).
 *
 * Referência de comportamento, falas e números: os protótipos `A19-Separadores`, `A23-Raiz` e
 * `A28-Sistema` (`gen-aulas-arq/a19.py`, `a23.py`, `a28.py`). Nenhum tem botão Conferir: o toque
 * que decide já confere. Quando o passo atual está certo e falta o próximo, o avaliador devolve
 * `not_yet` com a fala do próximo passo e a marca `etapa-N` (N = o passo do plano, de 1 a 3). O
 * número errado de uma lacuna devolve o porquê dele (da solução), as marcas `lacuna` e
 * `lacuna-<i>` e o que muda no material (`realce` da solução). As ações que só guiam (pôr um
 * separador, uma fila nova na lista, crescer o quadrado, “Repartir em 3”) a tela confere sozinha,
 * com as falas do protótipo (as `arq…Fala` daqui).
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
/** O número com o ponto dos milhares, como no protótipo (5.184). */
export const arqMilhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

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
 * Confere as lacunas `desde`…`ate - 1` (`kConfereRegistro`). No número errado que não é um dos
 * erros previstos, `especial` pode dar a fala (um erro que depende do número); o realce do
 * material entra nas marcas.
 */
function confere(
  registro: readonly KitLacunaSolucao[],
  valores: readonly (number | null)[] | undefined,
  realces: Realce | undefined,
  opcoes: Readonly<{
    desde?: number
    ate?: number
    extras?: readonly string[]
    especial?: (indice: number, valor: number) => string | null
  }> = {},
): KitRegistroConferido {
  const conferido = kConfereRegistro(registro, valores, opcoes)
  if (conferido.tipo !== 'errado') return conferido
  const valor = valores?.[conferido.indice] ?? 0
  const previsto = registro[conferido.indice]?.erros?.some((erro) => erro.valor === valor)
  const especial = previsto ? null : opcoes.especial?.(conferido.indice, valor)
  const daLacuna = realces?.filter((item) => item.lacuna === conferido.indice) ?? []
  // O realce sem `valor` é o de qualquer outro número (o `outro` e o `especial`), não dos previstos.
  const marca = (
    daLacuna.find((item) => item.valor === valor) ??
    (previsto ? undefined : daLacuna.find((item) => item.valor === undefined))
  )?.marca
  const avaliacao = conferido.avaliacao
  return {
    ...conferido,
    avaliacao: {
      ...avaliacao,
      feedback: especial ?? avaliacao.feedback,
      marks: [...(avaliacao.marks ?? []), ...(marca ? [marca] : [])],
    },
  }
}

/** Quantos algarismos cabem em cada lacuna (o protótipo deixa digitar o erro provável, como 12). */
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

// ── A19 · Caixas e separadores ────────────────────────────────────────────────────────────

/**
 * A posição de um separador na fila (0 = a primeira). Até a 8ª posição desde a revisão do
 * Realizador de 22/12/2026 (`listar` e `reserva`, abaixo); sem eles, a fila tem até 6 posições.
 */
const posicao = xint(0, 7)
/** Uma fila montada: a posição do separador 1 e a do separador 2. */
const fila = z.tuple([posicao, posicao]).readonly()

/**
 * `objetos` objetos iguais em 3 caixas, caixa vazia vale: uma fila de `objetos + 2` posições e 2
 * separadores numa bandeja. A criança põe os 2 separadores (toque no separador e depois na posição,
 * ou arrasta); as outras posições viram objetos e as caixas mostram quantos ficaram em cada uma.
 * Momento 1: cada fila nova entra na lista (a repetida é recusada: os separadores são iguais); com
 * todas na lista, o registro “4 × 3 ÷ 2 = ☐”. Momento 2: monta uma fila e digita “filas = ☐☐”.
 */
const separadoresConfig = z
  .strictObject({
    mechanic: z.literal('aula_arq_separadores'),
    momento,
    /**
     * Os objetos iguais (a fila tem 2 posições a mais, as dos separadores). Até 4; até 6 só com
     * `listar` ou `reserva`.
     */
    objetos: xint(1, 6),
    /**
     * Momento 1 (Realizador 38, revisão de 22/12/2026): quantas filas diferentes listar antes de
     * contar sem listar. Sem o campo, todas (como antes).
     */
    listar: xint(2, 6).optional(),
    /**
     * Momento 2 (Realizador 38, revisão de 22/12/2026): “pelo menos `reserva` em cada caixa”. Os
     * reservados já estão nas caixas; `objetos` são os que sobram para a fila. Sem o campo, caixa
     * vazia vale (como antes).
     */
    reserva: xint(1, 2).optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const separadoresPlay = z
  .strictObject({
    mechanic: z.literal('aula_arq_separadores'),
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
export const ARQ_SEPARADORES_REALCES = ['vazia'] as const
const separadoresSolution = z
  .strictObject({
    mechanic: z.literal('aula_arq_separadores'),
    /** Quantas filas diferentes existem (2 posições em `objetos + 2`; até 28 com 6 objetos). */
    filas: xint(1, 28),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type SeparadoresConfig = z.infer<typeof separadoresConfig>

/** As posições da fila (os objetos e os 2 separadores). */
export const arqPosicoes = (config: Readonly<{ objetos: number }>) => config.objetos + 2
/** Quantas filas diferentes: escolher 2 posições em P, P × (P − 1) ÷ 2. */
export const arqFilas = (config: Readonly<{ objetos: number }>) => {
  const p = arqPosicoes(config)
  return (p * (p - 1)) / 2
}
/** Quantas filas o momento 1 lista antes do registro: `listar`, ou todas. */
export const arqListar = (config: Readonly<{ objetos: number; listar?: number }>) =>
  config.listar ?? arqFilas(config)
/** Os objetos ao todo: os da fila e os reservados (`reserva` em cada uma das 3 caixas). */
export const arqTotalDeObjetos = (config: Readonly<{ objetos: number; reserva?: number }>) =>
  config.objetos + 3 * (config.reserva ?? 0)
/** A distribuição de verdade: a da fila mais os reservados de cada caixa (sem `reserva`, a mesma). */
export const arqComReserva = (
  config: Readonly<{ reserva?: number }>,
  d: readonly number[] | null,
): [number, number, number] | null =>
  d ? ([0, 1, 2].map((i) => (d[i] ?? 0) + (config.reserva ?? 0)) as [number, number, number]) : null
/** Quantos objetos ficam em cada caixa com os separadores nas posições `seps` (ou `null`). */
export function arqDistribuicao(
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
export const arqChave = (f: readonly (number | null)[]) =>
  [...f].sort((x, y) => (x ?? -1) - (y ?? -1)).join(',')
const txt = (d: readonly number[]) => d.join(', ')
/** As falas do protótipo que a tela também diz. */
export const arqSeparadoresFala = {
  comeco: (config: SeparadoresConfig) =>
    config.momento === 1
      ? config.listar
        ? `Monte ${config.listar} filas diferentes: toque num separador e depois numa posição.`
        : 'Ponha os 2 separadores na fila: toque num separador e depois numa posição.'
      : config.reserva
        ? `Agora ${arqTotalDeObjetos(config)} objetos, com pelo menos ${config.reserva} em cada caixa. Monte uma fila com os 2 separadores.`
        : `Agora ${config.objetos} objetos e ${arqPosicoes(config)} posições. Monte uma fila com os 2 separadores.`,
  escolheu: 'Agora toque numa posição da fila.',
  escolheuNaFila: 'Toque noutra posição, ou neste separador de novo para tirar.',
  semSeparador: 'Toque primeiro num separador. Depois, numa posição da fila.',
  voltou: 'O separador voltou para a bandeja.',
  mesmaPosicao:
    'Cada posição recebe uma coisa só. Para uma caixa ficar vazia, ponha os separadores lado a lado.',
  outro: 'Isso. Agora o outro separador.',
  nova: (d: readonly number[]) => `Nova: ${txt(d)}. Monte outra fila.`,
  repetida: (d: readonly number[]) =>
    `A fila ${txt(d)} já está na lista. Mude um separador de lugar.`,
  trocada: (d: readonly number[]) =>
    `Os separadores são iguais: trocar um pelo outro dá a mesma fila, ${txt(d)}.`,
  todas: (config: SeparadoresConfig) => {
    const p = arqPosicoes(config)
    // Com `listar`, a fala não repete a conta que o registro já mostra (“7 × 6 ÷ 2 =”): com ela, o
    // balão do tablet passava de duas linhas (revisão do Faça você de 22/12/2026).
    if (config.listar)
      return `Já são ${config.listar} filas, e há muitas mais. Agora conte sem listar: ${p} posições, escolha 2.`
    return `Todas na lista! Agora conte sem listar: ${p} posições, escolha 2. ${p} × ${p - 1} ÷ 2 = ?`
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
    label: 'Arquiteto · Aula 19 · Caixas e separadores',
    guide: {
      skill:
        'Contar distribuições de objetos iguais em caixas: cada fila de objetos e separadores é uma escolha de posições',
      home: 'Distribuam 2 balas iguais em 3 potes (pote vazio vale): listem todas, com 2 palitos como separadores. São 6: 4 posições, escolha 2, 4 × 3 ÷ 2. E com 4 balas?',
    },
    configIssue(config) {
      if (config.objetos > 4 && !config.listar && !config.reserva)
        return [['objetos'], 'Sem listar algumas filas nem reservar, a fila tem até 4 objetos.']
      if (config.listar && config.momento !== 1)
        return [['listar'], 'Listar algumas filas é do momento 1.']
      if (config.reserva && config.momento !== 2)
        return [['reserva'], 'A reserva em cada caixa é do momento 2.']
      if (config.listar && config.listar >= arqFilas(config))
        return [['listar'], 'Listar algumas é menos que todas as filas.']
      if (config.momento === 1 && arqListar(config) > 6)
        return [['objetos'], 'A lista do momento 1 tem no máximo 6 filas.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const filas = arqFilas(config)
      if (solution.filas !== filas) return 'As filas são 2 posições escolhidas na fila.'
      return registroIssue(solution.registro, [filas], solution.realce, ARQ_SEPARADORES_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_arq_separadores',
      seps: [null, null],
      lista: [],
      montou: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const p = arqPosicoes(config)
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
      const chaves = play.lista.map(arqChave)
      if (new Set(chaves).size !== chaves.length) return 'Fila repetida na lista.'
      if (play.lista.length > arqListar(config)) return 'Filas demais.'
      if (temNumero(play.registro) && play.lista.length < arqListar(config))
        return 'Primeiro liste todas as filas.'
      return registroPlayIssue(play.registro, [2])
    },
    answered: (_config, play) =>
      play.lista.length > 0 ||
      play.montou ||
      play.seps.some((s) => s !== null) ||
      temNumero(play.registro),
    evaluate(config, solution, play) {
      const p = arqPosicoes(config)
      const total = arqFilas(config)
      const summary = `Fila ${lista([...play.seps])}; lista ${play.lista.map(arqChave).join(' ') || '-'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (config.momento === 1) {
          if (!play.lista.length)
            return xnotYet(arqSeparadoresFala.comeco(config), summary, ['etapa-1'])
          if (play.lista.length < arqListar(config)) {
            const ultima = play.lista[play.lista.length - 1] ?? [0, 1]
            const d = arqDistribuicao(p, ultima) ?? [0, 0, 0]
            return xnotYet(arqSeparadoresFala.nova(d), summary, ['etapa-2'])
          }
          const conta = confere(solution.registro, play.registro, solution.realce, {
            extras: ['etapa-3'],
          })
          if (conta.tipo === 'falta')
            return xnotYet(arqSeparadoresFala.todas(config), summary, ['etapa-3'])
          if (conta.tipo === 'errado') return conta.avaliacao
          return xok(solution.explanation, `${summary} ${p} × ${p - 1} ÷ 2 = ${total}.`)
        }
        if (!play.montou) return xnotYet(arqSeparadoresFala.comeco(config), summary, ['etapa-1'])
        const conta = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-2'],
        })
        if (conta.tipo === 'falta')
          return xnotYet(
            arqSeparadoresFala.quantas(arqComReserva(config, arqDistribuicao(p, play.seps))),
            summary,
            ['etapa-2'],
          )
        if (conta.tipo === 'errado') return conta.avaliacao
        return xok(solution.explanation, `${summary} ${total} filas.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A lista completa (momento 1) e a primeira fila montada (momento 2) decidem; as filas do
    // meio a tela guia. O número e a revisão também decidem.
    decides: (config, before, after) =>
      (config.momento === 1 &&
        after.lista.length === arqListar(config) &&
        before.lista.length < after.lista.length) ||
      (after.montou && !before.montou) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── A23 · O lado do quadrado ──────────────────────────────────────────────────────────────

/** O maior lado da malha. */
export const ARQ_RAIZ_MAX = 15
/** O lado do quadrado de área `area`, se ela é um quadrado perfeito. */
export const arqRaizLado = (area: number) => {
  const lado = Math.round(Math.sqrt(area))
  return lado * lado === area ? lado : null
}

/**
 * A malha de até 15 × 15: o quadrado cresce borda a borda (“+ borda”, toque no canto ou arrasto
 * do canto) e encolhe (“− borda”); a borda nova aparece em amarelo (a borda em L). Com a `area`
 * exata, o teclado lê o lado: “lado = ☐☐”. Momento 1: depois, a raiz principal entre os cartões
 * 12 e −12. Momento 2: sem o “faltam” e sem a escolha da raiz.
 */
const raizConfig = z
  .strictObject({
    mechanic: z.literal('aula_arq_raiz'),
    momento,
    /** Os quadradinhos do quadrado (um quadrado perfeito, lado de 2 a 15). */
    area: xint(4, ARQ_RAIZ_MAX * ARQ_RAIZ_MAX),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const raizPlay = z
  .strictObject({
    mechanic: z.literal('aula_arq_raiz'),
    /** O lado do quadrado montado na malha. */
    lado: xint(1, ARQ_RAIZ_MAX),
    /** O lado lido no teclado. */
    registro: kregistro,
    /** Momento 1: o cartão da raiz principal escolhido (o positivo ou o negativo). */
    raiz: z.enum(['positiva', 'negativa']).nullable(),
    ...KIT_JOGADA,
  })
  .readonly()
/** O que acende no material: a fila de cima (o lado). */
export const ARQ_RAIZ_REALCES = ['fila'] as const
const raizSolution = z
  .strictObject({
    mechanic: z.literal('aula_arq_raiz'),
    lado: xint(2, ARQ_RAIZ_MAX),
    registro: kregistroSolucao,
    /** A fala de um lado errado de 1 a 15: `{n}` = o número, `{q}` = n × n. */
    ladoErrado: fala,
    /** Momento 1: a fala do cartão negativo. */
    negativa: fala.optional(),
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type RaizConfig = z.infer<typeof raizConfig>

/** As falas do protótipo que a tela também diz. */
export const arqRaizFala = {
  comeco: (config: RaizConfig) =>
    config.momento === 1
      ? `Monte um quadrado de ${config.area} quadradinhos: toque em + borda, ou arraste o canto.`
      : `Agora ${config.area} quadradinhos. Monte o quadrado e leia o lado.`,
  /** O quadrado foi de `de` a `n` de lado (ainda sem chegar à área). */
  borda: (config: RaizConfig, de: number, n: number) => {
    const area = n * n
    if (config.momento === 2) return `${area} quadradinhos. Ainda não é ${config.area}.`
    const falta = `São ${area}; faltam ${config.area - area}.`
    return n > de ? `A borda nova pôs ${area - de * de}. ${falta}` : falta
  },
  passou: (config: RaizConfig, n: number) =>
    `Passou: ${arqMilhar(n * n)} é mais que ${config.area}. Tire uma borda.`,
  exato: (config: RaizConfig) =>
    config.momento === 1
      ? `Pronto: ${config.area} num quadrado. Quantos quadradinhos tem o lado? Conte e digite.`
      : `${config.area} num quadrado. Quanto mede o lado?`,
  raiz: (lado: number) =>
    `Isso: ${lado} × ${lado} = ${lado * lado}. E −${lado} × −${lado} também dá ${lado * lado}. Qual é a raiz principal?`,
  naoCabe: 'Não cabe mais nada aqui. Tire uma borda.',
  menor: 'Já é o menor quadrado: 1 quadradinho.',
  parado: (config: RaizConfig) => `O quadrado já tem ${config.area}. Agora siga o plano.`,
}

const raiz = defineExplorador(
  { config: raizConfig, play: raizPlay, solution: raizSolution },
  {
    label: 'Arquiteto · Aula 23 · O lado do quadrado',
    guide: {
      skill:
        'A raiz quadrada como o lado de um quadrado de área dada: valor exato, não aproximação; a raiz principal não é negativa',
      home: 'Montem um quadrado com 144 quadradinhos (papel quadriculado): o lado é 12, porque 12 × 12 = 144, e não 72 (a metade). −12 × −12 também dá 144, mas a raiz principal é 12. E √196?',
    },
    configIssue(config) {
      const lado = arqRaizLado(config.area)
      if (lado === null || lado < 2) return [['area'], 'A área é um quadrado perfeito.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const lado = arqRaizLado(config.area) ?? 0
      if (solution.lado !== lado) return 'O lado é a raiz da área.'
      if ((config.momento === 1) !== Boolean(solution.negativa))
        return 'Só o momento 1 escolhe a raiz principal.'
      return registroIssue(solution.registro, [lado], solution.realce, ARQ_RAIZ_REALCES)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_arq_raiz',
      lado: 1,
      registro: [],
      raiz: null,
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (temNumero(play.registro) && play.lado * play.lado !== config.area)
        return 'Primeiro monte o quadrado.'
      if (play.raiz !== null) {
        if (config.momento === 2) return 'O momento 2 não escolhe a raiz.'
        if (play.registro[0] == null) return 'Primeiro leia o lado.'
      }
      return registroPlayIssue(play.registro, [2])
    },
    answered: (_config, play) => play.lado > 1 || temNumero(play.registro) || play.raiz !== null,
    evaluate(config, solution, play) {
      const area = play.lado * play.lado
      const summary = `Lado ${play.lado} (${area}); registro ${lista(play.registro)}; raiz ${play.raiz ?? '-'}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (area < config.area)
          return xnotYet(
            play.lado === 1
              ? arqRaizFala.comeco(config)
              : arqRaizFala.borda(config, play.lado, play.lado),
            summary,
            ['etapa-1'],
          )
        if (area > config.area)
          return xnotYet(arqRaizFala.passou(config, play.lado), summary, ['etapa-1'])
        const lado = confere(solution.registro, play.registro, solution.realce, {
          extras: ['etapa-2'],
          especial: (_indice, valor) =>
            valor >= 1 && valor <= ARQ_RAIZ_MAX
              ? solution.ladoErrado
                  .replaceAll('{n}', String(valor))
                  .replaceAll('{q}', arqMilhar(valor * valor))
              : null,
        })
        if (lado.tipo === 'falta') return xnotYet(arqRaizFala.exato(config), summary, ['etapa-2'])
        if (lado.tipo === 'errado') return lado.avaliacao
        if (config.momento === 1) {
          if (play.raiz === null)
            return xnotYet(arqRaizFala.raiz(solution.lado), summary, ['etapa-3'])
          if (play.raiz === 'negativa')
            return xnotYet(solution.negativa ?? 'A raiz principal não é negativa.', summary, [
              'raiz-negativa',
              'etapa-3',
            ])
        }
        return xok(solution.explanation, `${summary} √${config.area} = ${solution.lado}.`)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Chegar à área decide (abre o teclado); crescer e encolher a tela guia. O número, o cartão
    // da raiz e a revisão também decidem.
    decides: (config, before, after) =>
      (after.lado * after.lado === config.area && before.lado !== after.lado) ||
      kDigitou(before.registro, after.registro) ||
      (after.raiz !== null && after.raiz !== before.raiz) ||
      kEscolheuPorque(before, after),
  },
)

// ── A28 · Duas relações em barras ─────────────────────────────────────────────────────────

/**
 * 1ª barra = inteiro + inteiro + reduzido; 2ª barra = inteiro + reduzido, em escala. A criança
 * tira a 2ª da 1ª (arrasta a 2ª até a 1ª, toca na 2ª e depois na 1ª, ou o botão “Tirar a 2ª da
 * 1ª”): a parte igual apaga e sobra 1 inteiro. “Repartir em 3” é recusado (supõe 3 preços iguais).
 * Momento 1: “28 − 17 = ☐☐” e “reduzido = 17 − 11 = ☐”. Momento 2 (uma etapa a menos): “inteiro =
 * ☐☐” e “reduzido = ☐”. No fim, a conferência nas duas relações.
 */
const sistemaConfig = z
  .strictObject({
    mechanic: z.literal('aula_arq_sistema'),
    momento,
    /** O preço do inteiro. */
    inteiro: xint(2, 30),
    /** O preço do reduzido (menor que o inteiro). */
    reduzido: xint(1, 29),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const sistemaPlay = z
  .strictObject({
    mechanic: z.literal('aula_arq_sistema'),
    /** A 2ª barra já saiu da 1ª. */
    tirou: z.boolean(),
    /** O inteiro e o reduzido. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
/** O que treme no material: o inteiro que sobrou, a 1ª barra ou a 2ª. */
export const ARQ_SISTEMA_REALCES = ['sobra', 'b1', 'b2'] as const
const sistemaSolution = z
  .strictObject({
    mechanic: z.literal('aula_arq_sistema'),
    registro: kregistroSolucao,
    realce: realce.optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type SistemaConfig = z.infer<typeof sistemaConfig>

/** Os totais das duas barras (públicos: só repetem a config). */
export const arqSistema = (config: Readonly<{ inteiro: number; reduzido: number }>) => ({
  s1: 2 * config.inteiro + config.reduzido,
  s2: config.inteiro + config.reduzido,
})
/** Quantos algarismos cabem em cada lacuna (como o protótipo: o erro provável de 2 algarismos). */
export const ARQ_SISTEMA_MAXIMOS = [2, 2] as const
/** As falas do protótipo que a tela também diz. */
export const arqSistemaFala = {
  comeco: (config: SistemaConfig) => {
    const { s1, s2 } = arqSistema(config)
    return config.momento === 1
      ? `2 inteiros e 1 reduzido custam ${s1}; 1 inteiro e 1 reduzido, ${s2}. Leve a 2ª barra até a 1ª.`
      : `Agora ${s1} e ${s2}. Tire a 2ª da 1ª e ache os dois preços.`
  },
  tirou: (config: SistemaConfig) => {
    const { s1, s2 } = arqSistema(config)
    return config.momento === 1
      ? `A parte igual saiu: sobrou 1 inteiro. Complete: ${s1} − ${s2} = ?`
      : 'Sobrou 1 inteiro. Quanto custa o inteiro?'
  },
  inteiro: (config: SistemaConfig) => {
    const { s2 } = arqSistema(config)
    const i = config.inteiro
    return config.momento === 1
      ? `Isso: o inteiro custa ${i}. Na 2ª: ${i} + reduzido = ${s2}. Reduzido = ${s2} − ${i} = ?`
      : `Isso: ${i}. E o reduzido? Olhe a 2ª barra.`
  },
  repartir: (config: SistemaConfig) =>
    `Repartir ${arqSistema(config).s1} em 3 partes iguais supõe 3 preços iguais. Veja: o reduzido é mais curto.`,
  escolheuB2: 'Agora toque na 1ª barra.',
  b1Antes: 'Toque primeiro na 2ª barra. Depois na 1ª, para tirar uma da outra.',
  longe: 'Leve a 2ª barra para cima, até a 1ª.',
  jaTirou: 'A 2ª já saiu da 1ª. Agora o registro.',
  sobrou: 'Sobrou 1 inteiro na 1ª barra.',
}

const sistema = defineExplorador(
  { config: sistemaConfig, play: sistemaPlay, solution: sistemaSolution },
  {
    label: 'Arquiteto · Aula 28 · Duas relações em barras',
    guide: {
      skill:
        'Resolver duas relações ao mesmo tempo: tirar uma da outra para isolar um preço, e conferir o par nas duas',
      home: 'Dois ingressos inteiros e um reduzido custam 28; um inteiro e um reduzido, 17. Desenhem as duas barras: tirando a 2ª da 1ª sobra 1 inteiro, 28 − 17 = 11; o reduzido é 17 − 11 = 6. Confiram nas duas.',
    },
    configIssue(config) {
      if (config.reduzido >= config.inteiro)
        return [['reduzido'], 'O reduzido custa menos que o inteiro.']
      if (arqSistema(config).s1 > 99) return [['inteiro'], 'A 1ª barra soma no máximo 99.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return registroIssue(
        solution.registro,
        [config.inteiro, config.reduzido],
        solution.realce,
        ARQ_SISTEMA_REALCES,
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_arq_sistema',
      tirou: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (temNumero(play.registro) && !play.tirou) return 'Primeiro tire a 2ª da 1ª.'
      if (play.registro[1] != null && play.registro[0] == null) return 'Uma lacuna de cada vez.'
      return registroPlayIssue(play.registro, ARQ_SISTEMA_MAXIMOS)
    },
    answered: (_config, play) => play.tirou || temNumero(play.registro),
    evaluate(config, solution, play) {
      const { s1, s2 } = arqSistema(config)
      const summary = `${play.tirou ? 'Tirou a 2ª da 1ª' : 'Barras inteiras'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (!play.tirou) return xnotYet(arqSistemaFala.comeco(config), summary, ['etapa-1'])
        const inteiro = confere(solution.registro, play.registro, solution.realce, {
          ate: 1,
          extras: ['etapa-2'],
        })
        if (inteiro.tipo === 'falta')
          return xnotYet(arqSistemaFala.tirou(config), summary, ['etapa-2'])
        if (inteiro.tipo === 'errado') return inteiro.avaliacao
        const passo = config.momento === 1 ? 'etapa-3' : 'etapa-2'
        const reduzido = confere(solution.registro, play.registro, solution.realce, {
          desde: 1,
          extras: [passo],
        })
        if (reduzido.tipo === 'falta')
          return xnotYet(arqSistemaFala.inteiro(config), summary, [passo])
        if (reduzido.tipo === 'errado') return reduzido.avaliacao
        const { inteiro: i, reduzido: r } = config
        return xok(
          solution.explanation,
          `${summary} 2 × ${i} + ${r} = ${s1} e ${i} + ${r} = ${s2}.`,
        )
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Tirar a 2ª da 1ª decide; “Repartir em 3” a tela recusa. O número e a revisão também.
    decides: (_config, before, after) =>
      (after.tirou && !before.tirou) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

export const Q2_MECHANICS = ['aula_arq_separadores', 'aula_arq_raiz', 'aula_arq_sistema'] as const
export const Q2_CONFIGS = [separadoresConfig, raizConfig, sistemaConfig] as const
export const Q2_PLAYS = [separadoresPlay, raizPlay, sistemaPlay] as const
export const Q2_SOLUTIONS = [separadoresSolution, raizSolution, sistemaSolution] as const
export const Q2_LOGICA = {
  aula_arq_separadores: separadores,
  aula_arq_raiz: raiz,
  aula_arq_sistema: sistema,
} as const
