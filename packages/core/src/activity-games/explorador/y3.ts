import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xunique } from './base'
import {
  KIT_CONFIG,
  KIT_JOGADA,
  KIT_SOLUCAO,
  type KitLacunaSolucao,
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
import { reaComeco } from './y1'

/**
 * Realizador · experiências NOVAS das aulas do curso de matemática ("Matemática olímpica para
 * retomar e avançar"), grupo y3: R08 a medida do centro, R09 a balança, R16 a roda que gira (canvas
 * de 19/12/2026). Arquivo do agente deste grupo: só ele mexe aqui, em `y3-aulas.ts` e nos `y3-*.tsx`
 * do player.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (`momento: 1 | 2`), cada um uma config de uma
 * destas mecânicas `aula_rea_*`: o gráfico de barras com a escala de 2 em 2 e a fila em ordem (R08),
 * a balança de caixas iguais e pesos de 1 kg (R09) e a roda com a seta, de quarto em quarto de volta
 * (R16). Todas usam o kit comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado de
 * toque e o passo do Realizador (a previsão antes; depois do acerto, a situação nova: o caminho que
 * usa a mesma matemática e a razão).
 *
 * Referência de comportamento, falas e números: os protótipos `R08-Mediana`, `R09-Balanca` e
 * `R16-Giros` (`gen-aulas-rea/r08.py`, `r09.py`, `r16.py`). Nenhum tem botão Conferir: o toque que
 * decide já confere. Quando o passo atual está certo e falta o próximo, o avaliador devolve `not_yet`
 * com a fala do próximo passo e a marca `etapa-N` (N = o passo do plano). O número errado de uma
 * lacuna devolve o porquê dele (da solução) e as marcas `lacuna` e `lacuna-<i>`. As ações que só
 * guiam e cuja conferência é pública (pôr na fila uma barra fora de ordem, tirar uma caixa ou um peso
 * do prato mais leve, girar além dos passos) a tela confere sozinha, com as falas do protótipo (as
 * `rea…Fala` daqui, as mesmas do servidor).
 */

const momento = z.union([z.literal(1), z.literal(2)])

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'

/** O registro da solução tem os números certos na ordem. */
function registroIssue(registro: readonly KitLacunaSolucao[], certos: readonly number[]) {
  if (registro.map((lacuna) => lacuna.certo).join() !== certos.join())
    return `O registro é ${certos.join(', ')}.`
  return null
}

/** As lacunas da jogada: uma de cada vez, na ordem, e cada uma com os algarismos que cabem. */
function registroPlayIssue(
  valores: readonly (number | null)[],
  maximos: readonly number[],
): string | null {
  const issue = kRegistroPlayIssue(valores, maximos.length, Math.max(...maximos))
  if (issue) return issue
  if (valores.some((v, i) => v !== null && String(v).length > (maximos[i] ?? 0)))
    return 'Algarismos demais numa lacuna.'
  if (valores.some((v, i) => v !== null && i > 0 && valores[i - 1] == null))
    return 'Uma lacuna de cada vez.'
  return null
}

/** “1 quarto”, “2 quartos”… */
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

// ── R08 · A medida do centro ────────────────────────────────────────────────────────────────

/**
 * Três barras (A, B, C) num gráfico com a escala de 2 em 2 (0 a 12 cm), fora de ordem. Com `ler`
 * (momento 1, como no vídeo), as barras têm rótulo, menos a barra `ler` (“?”): primeiro o registro
 * “barra A = ☐☐” (ler a escala; 8 e 10 são a linha errada, 4 e 5 contar linhas); depois tocar nas
 * barras da menor para a maior (cada uma entra na fila “menor · centro · maior”; fora de ordem a
 * tela recusa, com o porquê); por fim “mediana = ☐☐” (a média, a soma, a menor e a maior têm o seu
 * porquê). Sem `ler` (momento 2, uma etapa a menos): sem rótulos e sem ler antes; ordenar e ler na
 * escala a medida do centro.
 */
const medianaConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_mediana'),
    momento,
    /** As medidas das barras A, B e C, em cm (diferentes, de 1 a 12). */
    medidas: z.array(xint(1, 12)).length(3).refine(xunique).readonly(),
    /** A barra cuja medida se lê primeiro na escala (sem rótulo até o registro). Sem: sem rótulos. */
    ler: xint(0, 2).optional(),
    /**
     * Com a fila pronta, a fala não lista as medidas em ordem (a do centro seria a mediana, a lacuna
     * ainda vazia): aponta a barra do centro (revisão do Realizador de 22/12/2026). Sem: como antes.
     */
    semAntecipar: z.literal(true).optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const medianaPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_mediana'),
    /** As barras que entraram na fila, da menor para a maior. */
    ordem: z.array(xint(0, 2)).max(3).refine(xunique).readonly(),
    /** Com `ler`: a barra lida e a mediana. Sem: só a mediana. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const medianaSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_mediana'),
    mediana: xint(1, 12),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type MedianaBase = Readonly<{ medidas: readonly number[]; ler?: number; semAntecipar?: true }>

/** As letras das barras. */
export const REA_MEDIANA_LETRAS = ['A', 'B', 'C'] as const
/** Quanto vale cada linha da escala (cm). */
export const REA_MEDIANA_PASSO = 2
/** O topo da escala (cm). */
export const REA_MEDIANA_TOPO = 12
const letra = (i: number) => REA_MEDIANA_LETRAS[i] ?? '?'

/** As barras da menor para a maior (índices) e a medida do centro (públicas: as barras mostram). */
export function reaMediana(config: Readonly<{ medidas: readonly number[] }>) {
  const d = config.medidas
  const ordem = [0, 1, 2].sort((a, b) => (d[a] ?? 0) - (d[b] ?? 0))
  const valores = ordem.map((i) => d[i] ?? 0)
  const soma = valores.reduce((a, b) => a + b, 0)
  return { ordem, valores, mediana: valores[1] ?? 0, soma }
}
/** Quantos algarismos cabem em cada lacuna (como o protótipo: 2 em todas). */
export const reaMedianaMaximos = (config: Readonly<{ ler?: number }>) =>
  config.ler === undefined ? [2] : [2, 2]
/**
 * Pôr a barra `i` na fila depois de `ordem`: `null` se ela é a próxima; senão o porquê (já está na
 * fila, é a mais alta das que faltam, ou ainda há uma mais baixa).
 */
export function reaMedianaRecusa(
  config: Readonly<{ medidas: readonly number[] }>,
  ordem: readonly number[],
  i: number,
): string | null {
  if (ordem.includes(i)) return reaMedianaFala.jaNaFila(i)
  if (reaMediana(config).ordem[ordem.length] === i) return null
  const d = config.medidas
  const maisAlta = d.every((v, j) => ordem.includes(j) || v <= (d[i] ?? 0))
  return maisAlta ? reaMedianaFala.maisAlta(i) : reaMedianaFala.maisBaixa(i)
}
/** As falas do protótipo que a tela também diz. */
export const reaMedianaFala = {
  comeco: (config: MedianaBase) =>
    config.ler === undefined
      ? 'Agora sem rótulos. Toque nas barras da mais baixa para a mais alta.'
      : `Três medidas no gráfico. Primeiro leia a escala: quanto mede a barra ${letra(config.ler)}? Use o teclado.`,
  /** Tocou uma barra antes de ler a escala. */
  lerPrimeiro: (config: MedianaBase) =>
    `Primeiro leia a barra ${letra(config.ler ?? 0)} na escala e complete o registro.`,
  leu: (config: MedianaBase) =>
    `${letra(config.ler ?? 0)} = ${config.medidas[config.ler ?? 0] ?? 0} cm. Agora ponha em ordem: toque nas barras da menor para a maior.`,
  jaNaFila: (i: number) => `A barra ${letra(i)} já está na fila.`,
  maisAlta: (i: number) => `A barra ${letra(i)} é a mais alta: ela fica no fim da fila.`,
  maisBaixa: (i: number) =>
    `Ainda há uma barra mais baixa que a ${letra(i)}. A fila vai da menor para a maior.`,
  /** A `k`-ésima barra (1 ou 2) acabou de entrar na fila. */
  entrou: (k: number, i: number) =>
    k === 1 ? `Isso: a ${letra(i)} é a menor. E a próxima?` : 'Isso. Falta a mais alta.',
  emOrdem: (config: MedianaBase) => {
    if (config.ler === undefined) return 'Em ordem. Qual é a mediana? Leia o valor na escala.'
    if (config.semAntecipar)
      return 'Em ordem. Qual é a mediana? Olhe a barra do centro da fila e complete o registro.'
    const [a, b, c] = reaMediana(config).valores
    return `Em ordem: ${a}, ${b} e ${c}. Qual é a mediana? Complete o registro.`
  },
  /** Tocou uma barra com a fila pronta. */
  filaPronta: 'A fila está em ordem. Agora a mediana: complete o registro.',
}

const mediana = defineExplorador(
  { config: medianaConfig, play: medianaPlay, solution: medianaSolution },
  {
    label: 'Realizador · Aula 8 · A medida do centro',
    guide: {
      skill:
        'Ler a escala de um gráfico antes de calcular e achar a mediana: pôr as medidas em ordem e pegar a do centro',
      home: 'As medidas são 9, 2 e 4 cm num gráfico de 2 em 2. Primeiro confiram a escala; depois ponham em ordem: 2, 4, 9. A mediana é a do centro, 4 (a média seria 5).',
    },
    configIssue(config) {
      if (config.momento === 1 && config.ler === undefined)
        return [['ler'], 'O momento 1 lê uma barra na escala antes de ordenar.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const { mediana } = reaMediana(config)
      if (solution.mediana !== mediana) return 'A mediana é a medida do centro, em ordem.'
      const certos =
        config.ler === undefined ? [mediana] : [config.medidas[config.ler] ?? 0, mediana]
      return registroIssue(solution.registro, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_mediana',
      ordem: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const certa = reaMediana(config).ordem
      if (play.ordem.some((i, k) => certa[k] !== i)) return 'A fila vai da menor para a maior.'
      if (config.ler !== undefined && play.ordem.length > 0)
        if (play.registro[0] !== config.medidas[config.ler]) return 'Primeiro leia a escala.'
      const nLer = config.ler === undefined ? 0 : 1
      if (play.registro[nLer] != null && play.ordem.length < 3) return 'Primeiro ponha em ordem.'
      return registroPlayIssue(play.registro, reaMedianaMaximos(config))
    },
    answered: (_config, play) => play.ordem.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const summary = `Fila ${play.ordem.map(letra).join(', ') || '-'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        const temLer = config.ler !== undefined
        if (temLer) {
          const lida = kConfereRegistro(solution.registro, play.registro, {
            ate: 1,
            extras: ['etapa-1'],
          })
          if (lida.tipo === 'falta')
            return xnotYet(reaMedianaFala.comeco(config), summary, ['etapa-1'])
          if (lida.tipo === 'errado') return lida.avaliacao
        }
        const ordenar = temLer ? 2 : 1
        const k = play.ordem.length
        if (k === 0)
          return temLer
            ? xnotYet(reaMedianaFala.leu(config), summary, [`etapa-${ordenar}`])
            : xnotYet(reaMedianaFala.comeco(config), summary, ['etapa-1'])
        if (k < 3)
          return xnotYet(reaMedianaFala.entrou(k, play.ordem[k - 1] ?? 0), summary, [
            `etapa-${ordenar}`,
          ])
        const centro = kConfereRegistro(solution.registro, play.registro, {
          desde: temLer ? 1 : 0,
          extras: [`etapa-${ordenar + 1}`],
        })
        if (centro.tipo === 'falta')
          return xnotYet(reaMedianaFala.emOrdem(config), summary, [`etapa-${ordenar + 1}`])
        if (centro.tipo === 'errado') return centro.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A fila completa decide (as barras fora de ordem a tela recusa sozinha); o número e a situação
    // também.
    decides: (_config, before, after) =>
      (after.ordem.length === 3 && before.ordem.length < 3) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── R09 · A balança ─────────────────────────────────────────────────────────────────────────

/**
 * A balança de pratos: `caixas` caixas iguais “?” e `junto` pesos de 1 kg à esquerda, contra
 * `direita` pesos de 1 kg. As peças são numeradas: primeiro as caixas, depois os pesos da esquerda,
 * depois os da direita. Tirar (tocar, ou arrastar para fora do prato) o mesmo dos dois lados mantém
 * o equilíbrio; tirar de um lado só inclina a balança (o erro do vídeo 7), e então só sai peso do
 * prato mais pesado. A caixa não sai (a tela recusa, com o porquê). Momento 1 (como no vídeo): com só
 * as caixas na balança, o registro “12 − 2 = ☐☐” e “☐☐ ÷ 2 = ☐”. Momento 2 (uma etapa a menos): só
 * “cada caixa = ☐”, que pode vir de cabeça, antes de tirar (a balança confere).
 */
const balancaConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_balanca'),
    momento,
    /** As caixas iguais do prato da esquerda. */
    caixas: xint(2, 3),
    /** Os pesos de 1 kg junto das caixas. */
    junto: xint(1, 6),
    /** Os pesos de 1 kg do prato da direita. */
    direita: xint(3, 16),
    /**
     * Momento 1: com só as caixas na balança, a fala não diz quantos quilos ficaram à direita (a
     * resposta da 1ª lacuna, ainda vazia): aponta os pesos da direita (revisão do Realizador de
     * 22/12/2026). Sem: como antes.
     */
    semAntecipar: z.literal(true).optional(),
    comeco: reaComeco.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const balancaPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_balanca'),
    /** As peças tiradas, na ordem. */
    fora: z.array(xint(0, 24)).max(25).refine(xunique).readonly(),
    /** Momento 1: o que sobra e o peso de cada caixa. Momento 2: o peso de cada caixa. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const balancaSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_balanca'),
    /** Quanto pesa cada caixa, em kg. */
    valor: xint(1, 16),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type BalancaBase = Readonly<{
  momento: 1 | 2
  caixas: number
  junto: number
  direita: number
  semAntecipar?: true
  comeco?: string
}>
type BalancaPecas = Readonly<{ caixas: number; junto: number; direita: number }>

/** Quantas peças a balança tem. */
export const reaBalancaPecas = (config: BalancaPecas) =>
  config.caixas + config.junto + config.direita
/** A peça é uma caixa. */
export const reaBalancaCaixa = (config: BalancaPecas, peca: number) => peca < config.caixas
/** O prato da peça. */
export const reaBalancaLado = (config: BalancaPecas, peca: number): 'esquerda' | 'direita' =>
  peca < config.caixas + config.junto ? 'esquerda' : 'direita'
/** Quanto pesa cada caixa (público: a balança começa em equilíbrio). */
export const reaBalancaValor = (config: BalancaPecas) =>
  (config.direita - config.junto) / config.caixas
/** Quantos algarismos cabem em cada lacuna (o protótipo: 2 em todas). */
export const reaBalancaMaximos = (config: Readonly<{ momento: 1 | 2 }>) =>
  config.momento === 1 ? [2, 2] : [2]

/**
 * Os pesos de cada prato com as peças `fora` tiradas, os pesos de 1 kg que ficaram em cada um e se
 * a balança está pronta (igual, com só as caixas à esquerda).
 */
export function reaBalanca(config: BalancaPecas, fora: readonly number[]) {
  const valor = reaBalancaValor(config)
  let esquerda = 0
  let direita = 0
  let pesosEsquerda = 0
  let pesosDireita = 0
  for (let peca = 0; peca < reaBalancaPecas(config); peca++) {
    if (fora.includes(peca)) continue
    if (reaBalancaCaixa(config, peca)) esquerda += valor
    else if (reaBalancaLado(config, peca) === 'esquerda') {
      esquerda += 1
      pesosEsquerda++
    } else {
      direita += 1
      pesosDireita++
    }
  }
  const igual = esquerda === direita
  return {
    esquerda,
    direita,
    igual,
    pesosEsquerda,
    pesosDireita,
    pronto: igual && pesosEsquerda === 0,
  }
}

/**
 * Por que essa peça não sai agora (ou `null`, se sai): `pronto` (só as caixas ficaram), `fora` (já
 * saiu), `caixa` (a caixa fica) ou `leve` (o prato dela já está mais leve).
 */
export function reaBalancaRecusa(
  config: BalancaPecas,
  fora: readonly number[],
  peca: number,
): 'pronto' | 'fora' | 'caixa' | 'leve' | null {
  const agora = reaBalanca(config, fora)
  if (agora.pronto) return 'pronto'
  if (fora.includes(peca)) return 'fora'
  if (reaBalancaCaixa(config, peca)) return 'caixa'
  const lado = reaBalancaLado(config, peca)
  if (lado === 'esquerda' ? agora.esquerda < agora.direita : agora.direita < agora.esquerda)
    return 'leve'
  return null
}

/** Quantas vezes a balança saiu do equilíbrio ao tirar as peças de `fora`, na ordem. */
const inclinacoes = (config: BalancaPecas, fora: readonly number[]) => {
  let n = 0
  for (let k = 1; k <= fora.length; k++)
    if (
      reaBalanca(config, fora.slice(0, k - 1)).igual &&
      !reaBalanca(config, fora.slice(0, k)).igual
    )
      n++
  return n
}

/** As falas do protótipo que a tela também diz. */
export const reaBalancaFala = {
  comeco: (config: BalancaBase) =>
    config.comeco ??
    (config.momento === 1
      ? `${config.caixas === 2 ? 'Duas' : 'Três'} caixas iguais e ${config.junto} kg equilibram ${config.direita} kg. Siga o plano: tire o mesmo dos dois lados.`
      : `Agora ${config.caixas} caixas e ${config.junto} kg contra ${config.direita} kg. Tire dos dois lados e digite quanto pesa cada caixa.`),
  caixa: 'A caixa fica: é o peso dela que queremos descobrir.',
  leve: 'Esse prato já está mais leve. Tire do outro, para voltar ao equilíbrio.',
  /** Tocou um peso com a balança pronta. */
  pronto: (config: Readonly<{ momento: 1 | 2 }>) =>
    config.momento === 1 ? 'Agora complete o registro.' : 'Agora digite quanto pesa cada caixa.',
  /** A fala depois da última peça tirada de `fora`. */
  depois: (config: BalancaBase, fora: readonly number[]) => {
    const agora = reaBalanca(config, fora)
    if (agora.igual) {
      if (agora.pronto)
        return config.momento === 1
          ? config.semAntecipar
            ? 'Igual! Só as caixas contra os pesos da direita. Complete o registro: quanto ficou à direita?'
            : `Igual! Só as caixas contra ${agora.direita} kg. Complete o registro.`
          : `Igual! ${config.caixas} caixas contra ${agora.direita} kg. Quanto pesa cada caixa?`
      return 'Igual de novo! Continue: tire o mesmo dos dois lados.'
    }
    if (!reaBalanca(config, fora.slice(0, -1)).igual) return 'Ainda inclinada. Continue desse lado.'
    return inclinacoes(config, fora) === 1
      ? 'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.'
      : 'Inclinou. Agora tire do outro lado.'
  },
  /**
   * Momento 1: o que sobra está certo; falta repartir. Sem a conta pronta (revisão do Faça você de
   * 22/12/2026): o registro na tela já mostra a divisão, e o resultado é de quem joga.
   */
  sobra: (config: BalancaBase) => {
    const sobra = config.direita - config.junto
    return `Isso: as ${config.caixas === 2 ? 'duas' : 'três'} caixas pesam ${sobra} kg. Agora reparta entre elas.`
  },
  /** A conferência, com o peso de cada caixa certo: os montes. */
  conferindo: (config: BalancaPecas) => {
    const valor = reaBalancaValor(config)
    return `Conferindo: os ${valor * config.caixas} kg se repartem em ${config.caixas} montes de ${valor}, um para cada caixa.`
  },
}

const balanca = defineExplorador(
  { config: balancaConfig, play: balancaPlay, solution: balancaSolution },
  {
    label: 'Realizador · Aula 9 · A balança',
    guide: {
      skill:
        'Manter uma igualdade: tirar o mesmo dos dois lados e repartir o que sobra entre as partes iguais',
      home: 'Duas caixas iguais e 2 kg pesam como 12 kg. Tirem 2 kg dos dois lados: as caixas pesam 10. Cada uma pesa 5. Confiram: 5 + 5 + 2 = 12.',
    },
    configIssue(config) {
      const resto = config.direita - config.junto
      if (resto <= 0 || resto % config.caixas)
        return [['direita'], 'Cada caixa pesa um número inteiro de quilos.']
      if (reaBalancaPecas(config) > 25) return [['direita'], 'Peças demais na balança.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const valor = reaBalancaValor(config)
      if (solution.valor !== valor) return 'Cada caixa pesa o que sobra repartido entre as caixas.'
      const certos = config.momento === 1 ? [config.direita - config.junto, valor] : [valor]
      return registroIssue(solution.registro, certos)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_balanca',
      fora: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.fora.some((peca) => peca >= reaBalancaPecas(config))) return 'Peça desconhecida.'
      for (let k = 0; k < play.fora.length; k++) {
        const recusa = reaBalancaRecusa(config, play.fora.slice(0, k), play.fora[k] ?? 0)
        if (recusa) return `Essa peça não sai (${recusa}).`
      }
      if (config.momento === 1 && temNumero(play.registro) && !reaBalanca(config, play.fora).pronto)
        return 'Primeiro deixe só as caixas na balança.'
      return registroPlayIssue(play.registro, reaBalancaMaximos(config))
    },
    answered: (_config, play) => play.fora.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const agora = reaBalanca(config, play.fora)
      const summary = `${agora.esquerda} kg contra ${agora.direita} kg; tirou ${play.fora.length}; registro ${lista(play.registro)}.`
      const naBalanca = (): FaiscaGameEvaluation => {
        if (!play.fora.length) return xnotYet(reaBalancaFala.comeco(config), summary, ['etapa-1'])
        const fala = reaBalancaFala.depois(config, play.fora)
        return xnotYet(fala, summary, agora.igual ? ['etapa-1'] : ['etapa-1', 'inclinada'])
      }
      const jogo = ((): FaiscaGameEvaluation => {
        if (config.momento === 2) {
          // Uma etapa a menos: o peso de cada caixa pode vir antes de tirar (de cabeça).
          const valor = kConfereRegistro(solution.registro, play.registro, {
            extras: ['etapa-2'],
          })
          if (valor.tipo === 'certo') return xok(solution.explanation, summary)
          if (valor.tipo === 'errado') return valor.avaliacao
          if (!agora.pronto) return naBalanca()
          return xnotYet(reaBalancaFala.depois(config, play.fora), summary, ['etapa-2'])
        }
        if (!agora.pronto) return naBalanca()
        const sobra = kConfereRegistro(solution.registro, play.registro, {
          ate: 1,
          extras: ['etapa-1'],
        })
        if (sobra.tipo === 'falta')
          return xnotYet(reaBalancaFala.depois(config, play.fora), summary, ['etapa-1'])
        if (sobra.tipo === 'errado') return sobra.avaliacao
        const cada = kConfereRegistro(solution.registro, play.registro, {
          desde: 1,
          extras: ['etapa-2'],
        })
        if (cada.tipo === 'falta')
          return xnotYet(reaBalancaFala.sobra(config), summary, ['etapa-2'])
        if (cada.tipo === 'errado') return cada.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A balança ficar pronta decide (o resto a tela guia e recusa sozinha); o número e a situação
    // também.
    decides: (config, before, after) =>
      (reaBalanca(config, after.fora).pronto && !reaBalanca(config, before.fora).pronto) ||
      kDigitou(before.registro, after.registro) ||
      kEscolheuPorque(before, after),
  },
)

// ── R16 · A roda que gira ───────────────────────────────────────────────────────────────────

/**
 * A roda com a seta assimétrica (bandeirinha à direita da ponta): cada passo é um quarto de volta
 * horário (“+1 quarto”, ou tocar na roda); “+1 volta” anda 4 passos (no momento 1, só depois da 1ª
 * volta; além de `passos`, a tela recusa). Momento 1 (como no vídeo): as fichas-guia em grupos de 4
 * e, em `passos` passos, o registro “12 passos = ☐ voltas + ☐ quartos” e a direção da seta (as 4
 * setas). Momento 2 (uma etapa a menos): sem as fichas-guia nem o registro das voltas; digita só os
 * quartos desde o início.
 */
const girosConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_giros'),
    momento,
    /** Quantos passos (quartos de volta) dar. */
    passos: xint(5, 40),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const girosPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_giros'),
    /** Os passos dados. */
    passos: xint(0, 40),
    /** Momento 1: as voltas inteiras e os quartos que sobram. Momento 2: os quartos que sobram. */
    registro: kregistro,
    /** Momento 1: a seta tocada (0 = cima, 1 = direita, 2 = baixo, 3 = esquerda), ou ainda nada. */
    direcao: xint(0, 3).nullable().optional(),
    ...KIT_JOGADA,
  })
  .readonly()
const girosSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_giros'),
    /** Os quartos que sobram depois das voltas inteiras (a direção da seta). */
    resto: xint(0, 3),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type GirosBase = Readonly<{ momento: 1 | 2; passos: number }>

/** As direções da seta, a partir de cima, no sentido horário. */
export const REA_GIROS_DIRECOES = [
  'para cima',
  'para a direita',
  'para baixo',
  'para a esquerda',
] as const
/** Os nomes dos botões das setas. */
export const REA_GIROS_SETAS = [
  'Para cima',
  'Para a direita',
  'Para baixo',
  'Para a esquerda',
] as const
/** As voltas inteiras e os quartos que sobram (públicos: os passos estão na config). */
export const reaGiros = (config: Readonly<{ passos: number }>) => ({
  voltas: Math.floor(config.passos / 4),
  resto: config.passos % 4,
})
/** Quantos algarismos cabem em cada lacuna (o protótipo: 2 em todas). */
export const reaGirosMaximos = (config: Readonly<{ momento: 1 | 2 }>) =>
  config.momento === 1 ? [2, 2] : [2]
/** “+1 volta” já aparece (no momento 1, depois da 1ª volta). */
export const reaGirosComVolta = (config: Readonly<{ momento: 1 | 2 }>, passos: number) =>
  config.momento === 2 || passos >= 4
/** As falas do protótipo que a tela também diz. */
export const reaGirosFala = {
  comeco: (config: GirosBase) =>
    config.momento === 1
      ? `A roda gira um quarto de volta a cada passo. Dê ${config.passos} passos com o botão +1 quarto.`
      : `Agora são ${config.passos} passos. Gire a roda; o +1 volta já está liberado.`,
  /** Depois de chegar a `n` passos (antes do fim). */
  passo: (n: number) =>
    n % 4 === 0 ? `${n} passos: a seta voltou para cima.` : `${plural(n, 'passo', 'passos')}.`,
  /** Momento 1: a 1ª volta, de quarto em quarto. */
  primeiraVolta: 'Quatro quartos: voltou ao começo. Agora pode usar +1 volta.',
  passaria: (config: GirosBase) =>
    `Mais uma volta passaria de ${config.passos} passos. Use +1 quarto.`,
  jaDeu: (config: GirosBase) => `Já deu ${config.passos} passos. Agora responda.`,
  teclado: 'Primeiro complete o número com o teclado.',
  chegou: (config: GirosBase) =>
    config.momento === 1
      ? `${config.passos} passos! Complete o registro: quantas voltas inteiras?`
      : `${config.passos} passos! Quantos quartos desde o início? Use o teclado.`,
  voltas: (config: GirosBase) =>
    `Isso, ${reaGiros(config).voltas} voltas. E quantos quartos sobram depois delas?`,
  quartos: (config: GirosBase) =>
    `Sobram ${plural(reaGiros(config).resto, 'quarto', 'quartos')}. Para onde a seta aponta?`,
  /** A seta `i` tocada no lugar da certa. */
  direcao: (config: GirosBase, i: number) => {
    const { resto } = reaGiros(config)
    const a = (i - resto + 4) % 4
    const nome = (REA_GIROS_DIRECOES[i] ?? '').slice(5)
    return `Para ${nome} ${a === 1 ? 'seria 1 quarto' : `seriam ${a} quartos`} a mais. Sobraram ${resto}.`
  },
}

const giros = defineExplorador(
  { config: girosConfig, play: girosPlay, solution: girosSolution },
  {
    label: 'Realizador · Aula 16 · A roda que gira',
    guide: {
      skill:
        'Ver o que se conserva num giro que se repete: tirar as voltas inteiras (grupos de 4) e olhar o que sobra',
      home: 'Uma roda gira um quarto de volta por passo. Em 12 passos: 12 = 3 × 4 + 0, a seta volta ao início. Em 14, sobram 2 quartos: a seta aponta para baixo. É a mesma conta do dia da semana daqui a 30 dias.',
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const { voltas, resto } = reaGiros(config)
      if (solution.resto !== resto) return 'O resto é o que sobra das voltas de 4.'
      return registroIssue(solution.registro, config.momento === 1 ? [voltas, resto] : [resto])
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_giros',
      passos: 0,
      registro: [],
      ...(config.momento === 1 ? { direcao: null } : {}),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.passos > config.passos) return `São só ${config.passos} passos.`
      if (temNumero(play.registro) && play.passos < config.passos)
        return 'Primeiro dê todos os passos.'
      if (play.direcao != null) {
        if (config.momento === 2) return 'O momento 2 não tem as setas.'
        const { voltas, resto } = reaGiros(config)
        if (play.registro[0] !== voltas || play.registro[1] !== resto)
          return 'Primeiro complete o registro.'
      }
      return registroPlayIssue(play.registro, reaGirosMaximos(config))
    },
    answered: (_config, play) => play.passos > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const seta = play.direcao != null ? `; seta ${REA_GIROS_DIRECOES[play.direcao]}` : ''
      const summary = `${play.passos} de ${config.passos} passos; registro ${lista(play.registro)}${seta}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.passos < config.passos) {
          if (play.passos === 0) return xnotYet(reaGirosFala.comeco(config), summary, ['etapa-1'])
          return xnotYet(reaGirosFala.passo(play.passos), summary, [
            play.passos >= 4 ? 'etapa-2' : 'etapa-1',
          ])
        }
        if (config.momento === 2) {
          const quartos = kConfereRegistro(solution.registro, play.registro, {
            extras: ['etapa-3'],
          })
          if (quartos.tipo === 'falta')
            return xnotYet(reaGirosFala.chegou(config), summary, ['etapa-3'])
          if (quartos.tipo === 'errado') return quartos.avaliacao
          return xok(solution.explanation, summary)
        }
        const voltas = kConfereRegistro(solution.registro, play.registro, {
          ate: 1,
          extras: ['etapa-2'],
        })
        if (voltas.tipo === 'falta')
          return xnotYet(reaGirosFala.chegou(config), summary, ['etapa-2'])
        if (voltas.tipo === 'errado') return voltas.avaliacao
        const quartos = kConfereRegistro(solution.registro, play.registro, {
          desde: 1,
          extras: ['etapa-3'],
        })
        if (quartos.tipo === 'falta')
          return xnotYet(reaGirosFala.voltas(config), summary, ['etapa-3'])
        if (quartos.tipo === 'errado') return quartos.avaliacao
        if (play.direcao == null)
          return xnotYet(reaGirosFala.quartos(config), summary, ['etapa-3', 'direcao'])
        if (play.direcao !== solution.resto)
          return xnotYet(reaGirosFala.direcao(config, play.direcao), summary, [
            'etapa-3',
            'direcao',
            `direcao-${play.direcao}`,
          ])
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // Chegar aos passos decide (os passos do meio a tela guia sozinha); o número, a seta e a
    // situação também.
    decides: (config, before, after) =>
      (after.passos === config.passos && before.passos < config.passos) ||
      kDigitou(before.registro, after.registro) ||
      (after.direcao != null && after.direcao !== before.direcao) ||
      kEscolheuPorque(before, after),
  },
)

export const Y3_MECHANICS = ['aula_rea_mediana', 'aula_rea_balanca', 'aula_rea_giros'] as const
export const Y3_CONFIGS = [medianaConfig, balancaConfig, girosConfig] as const
export const Y3_PLAYS = [medianaPlay, balancaPlay, girosPlay] as const
export const Y3_SOLUTIONS = [medianaSolution, balancaSolution, girosSolution] as const
export const Y3_LOGICA = {
  aula_rea_mediana: mediana,
  aula_rea_balanca: balanca,
  aula_rea_giros: giros,
} as const
