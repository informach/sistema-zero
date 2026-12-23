import { z } from 'zod'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xunique } from './base'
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
 * As mecânicas novas das aulas do Realizador, grupo y1 (R03 vistas, R04 barras, R05 fios), canvas
 * de 19/12/2026. Arquivo do agente deste grupo: só ele mexe aqui, em `y1-aulas.ts` e nos `y1-*.tsx`
 * do player.
 *
 * Os três brinquedos são novos (sem base no kit): as ideias vêm do Explorador (E03 vistas fixas,
 * E04 barras, E05 fitas), da balança do Construtor C05 e das fitas do C02, mas nenhum deles muda.
 * Usam o kit comum (`./kit-aulas`): o plano, o tema, o registro parcial pelo teclado de toque e o
 * passo do Realizador (a previsão antes; depois do acerto, a situação nova).
 *
 * Referência de comportamento, falas e números: os protótipos `R03-Vistas`, `R04-Barras` e
 * `R05-Fios` (`gen-aulas-rea/r03.py` … `r05.py`). Não há botão Conferir: o número no teclado
 * decide. O que a tela guia sozinha (trocar a vista, contar as colunas, montar o desenho, tirar as
 * unidades, trocar os metros e alinhar os fios) não decide; a tela diz as falas do protótipo (as de
 * `reaVistasFala`, `reaBarrasFala` e `reaFiosFala`, as mesmas do servidor) e recusa, com o porquê, o
 * que o protótipo recusa (a 3ª peça, o bloco errado, tirar a peça antes das unidades, soltar o fio
 * fora do começo). Quando o passo atual está certo e falta o próximo, o avaliador devolve `not_yet`
 * com a fala do próximo passo e a marca `etapa-N` (N = o passo do plano). O número errado de uma
 * lacuna devolve o porquê dele (da solução), as marcas `lacuna` e `lacuna-<i>` e o que acende no
 * material (`realce`).
 */

const momento = z.union([z.literal(1), z.literal(2)])

/**
 * A 1ª fala do momento quando o caso do Realizador reescreve o pedido (revisão do Faça você de
 * 22/12/2026: uma ação por vez, sem os números que a tela já mostra). A fala do começo é o
 * `prompt`; sem este campo, ela é montada pelos números, como antes.
 */
export const reaComeco = z.string().trim().min(1).max(120)

const temNumero = (valores: readonly (number | null)[]) => valores.some((v) => v !== null)
const lista = (valores: readonly (number | null)[]) =>
  valores.map((v) => (v === null ? '_' : String(v))).join(',') || '-'

/** O registro da solução: os números certos na ordem. */
function registroIssue(registro: readonly KitLacunaSolucao[], certos: readonly number[]) {
  if (registro.map((lacuna) => lacuna.certo).join() !== certos.join())
    return `O registro é ${certos.join(', ')}.`
  return null
}

type RealceItem = Readonly<{ lacuna?: number; valor?: number; marca: string }>

/**
 * Confere as lacunas (`kConfereRegistro`), com o realce do material nas marcas: o do número
 * previsto, ou, no número que não é um dos erros previstos, o realce sem `valor`.
 */
function confere(
  registro: readonly KitLacunaSolucao[],
  valores: readonly (number | null)[] | undefined,
  realces: readonly RealceItem[] | undefined,
  opcoes: Readonly<{ desde?: number; ate?: number; extras?: readonly string[] }>,
): KitRegistroConferido {
  const conferido = kConfereRegistro(registro, valores, opcoes)
  if (conferido.tipo !== 'errado') return conferido
  const valor = valores?.[conferido.indice] ?? 0
  const previsto = registro[conferido.indice]?.erros?.some((erro) => erro.valor === valor)
  const daLacuna = realces?.filter((item) => (item.lacuna ?? 0) === conferido.indice) ?? []
  const marca = previsto
    ? daLacuna.find((item) => item.valor === valor)?.marca
    : daLacuna.find((item) => item.valor === undefined)?.marca
  if (!marca) return conferido
  const avaliacao = conferido.avaliacao
  return {
    ...conferido,
    avaliacao: { ...avaliacao, marks: [...(avaliacao.marks ?? []), marca] },
  }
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

/** Os realces da solução são de lacunas que existem e de números previstos (ou sem número). */
function realceIssue(
  registro: readonly KitLacunaSolucao[],
  realces: readonly RealceItem[] | undefined,
): string | null {
  for (const item of realces ?? []) {
    const lacuna = registro[item.lacuna ?? 0]
    if (!lacuna) return 'Cada realce é de uma lacuna do registro.'
    if (item.valor !== undefined && !lacuna.erros?.some((erro) => erro.valor === item.valor))
      return 'Cada realce com número é de um erro previsto da lacuna.'
  }
  return null
}

// ── R03 · As vistas das colunas ───────────────────────────────────────────────────────────────

/** As vistas fixas do painel, na ordem dos botões. */
export const REA_VISTAS = ['3d', 'cima', 'frente'] as const
export type ReaVista = (typeof REA_VISTAS)[number]
/** O nome de cada vista, como no botão (“Ver de frente”). */
export const REA_VISTAS_NOME: Readonly<Record<ReaVista, string>> = {
  '3d': 'em 3D',
  cima: 'de cima',
  frente: 'de frente',
}
/** O que acende no material quando o total recebe um número errado. */
export const REA_VISTAS_REALCES = ['cima', 'alta', 'cheias'] as const

const vistasConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_vistas'),
    momento,
    /** A altura de cada uma das 3 colunas, da esquerda para a direita (de 1 a 6 cubinhos). */
    alturas: z.array(xint(1, 6)).length(3).readonly(),
    /**
     * Momento 1: o registro “? + ? + ? =” se preenche com as alturas das colunas contadas (de
     * frente); o total só abre com as 3. Sem `parcelas` (momento 2), o teclado já pede o total.
     */
    parcelas: z.boolean(),
    comeco: reaComeco.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const vistasPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_vistas'),
    /** A vista à mostra no painel. */
    vista: z.enum(REA_VISTAS),
    /** A vista de frente já foi vista (o 1º passo do plano). */
    viuFrente: z.boolean(),
    /** As colunas tocadas de frente (contadas), na ordem. */
    contadas: z.array(xint(0, 2)).max(3).refine(xunique).readonly(),
    /** O total de cubinhos. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const vistasSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_vistas'),
    registro: kregistroSolucao,
    /** O que acende no material quando o total recebe `valor` (sem `valor`: outro número). */
    realce: z
      .array(
        z
          .strictObject({
            valor: xint(0, 99).optional(),
            marca: z.enum(REA_VISTAS_REALCES),
          })
          .readonly(),
      )
      .max(6)
      .readonly()
      .optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type VistasBase = Readonly<{ alturas: readonly number[]; parcelas: boolean; comeco?: string }>

/** O total de cubinhos: a soma das alturas (público: a vista de frente mostra tudo). */
export const reaVistasTotal = (config: Readonly<{ alturas: readonly number[] }>) =>
  config.alturas.reduce((a, b) => a + b, 0)
/** Quantos algarismos cabem no total (o protótipo: 2). */
export const REA_VISTAS_MAXIMO = 2
/** A altura da coluna mais alta. */
export const reaVistasMaisAlta = (config: Readonly<{ alturas: readonly number[] }>) =>
  Math.max(...config.alturas)

/** As falas do protótipo que a tela também diz. */
export const reaVistasFala = {
  /** A 1ª fala do momento (depois da previsão). */
  comeco: (config: VistasBase) =>
    config.comeco ??
    (config.parcelas
      ? 'Três colunas de cubinhos, apoiadas na mesa. Quantos cubinhos há? Escolha uma vista.'
      : `Agora colunas de ${config.alturas.slice(0, -1).join(', ')} e ${config.alturas.at(-1) ?? 0}. Quantos cubinhos há ao todo? Use as vistas e o teclado.`),
  /** Tocou o botão de uma vista (`contadas`: as colunas já contadas). */
  vista: (config: VistasBase, vista: ReaVista, contadas: number) =>
    vista === '3d'
      ? 'Em 3D, cada cubinho mostra só algumas faces. Qual vista mostra a altura?'
      : vista === 'cima'
        ? 'De cima: 3 quadrados, um por coluna. A altura não aparece.'
        : config.parcelas && contadas < 3
          ? 'De frente aparece a altura. Toque em cada coluna para contar.'
          : 'De frente aparece a altura de cada coluna.',
  /** Tocou um topo, de cima. */
  topo: 'De cima, só o topo desta coluna. Olhe de frente para ver a altura.',
  /** Contou uma coluna de `altura` cubinhos (que não fecha as 3 do momento 1). */
  coluna: (config: VistasBase, altura: number) =>
    `Esta coluna tem ${altura} cubinhos.${config.parcelas ? ' E as outras?' : ''}`,
  /**
   * Momento 1: as 3 colunas contadas abrem o total. Sem a conta pronta (revisão do Faça você de
   * 22/12/2026): o registro na tela já mostra as parcelas, e a soma é de quem joga.
   */
  contadas: (_config: VistasBase) =>
    'As 3 colunas contadas. Complete o registro: quantos cubinhos ao todo?',
}

const vistas = defineExplorador(
  { config: vistasConfig, play: vistasPlay, solution: vistasSolution },
  {
    label: 'Realizador · Aula 3 · As vistas das colunas',
    guide: {
      skill:
        'Contar cubinhos de uma construção por vistas fixas: de cima só aparecem os topos; de frente, a altura de cada coluna; o total é a soma das alturas (2 + 3 + 4 = 9)',
      home: 'Empilhem 3 colunas de blocos com alturas diferentes. Olhem de cima: quantos quadrados aparecem? Depois de frente: contem cada coluna e somem. Pergunte: o que a vista de cima esconde?',
    },
    configIssue(config) {
      const alta = reaVistasMaisAlta(config)
      if (config.alturas.filter((h) => h === alta).length !== 1)
        return [['alturas'], 'A coluna mais alta é uma só.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return (
        registroIssue(solution.registro, [reaVistasTotal(config)]) ??
        realceIssue(solution.registro, solution.realce)
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_vistas',
      vista: '3d',
      viuFrente: false,
      contadas: [],
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if ((play.vista === 'frente' || play.contadas.length > 0) && !play.viuFrente)
        return 'Contar as colunas é de frente.'
      if (config.parcelas && temNumero(play.registro) && play.contadas.length < 3)
        return 'Primeiro conte as 3 colunas.'
      return registroPlayIssue(play.registro, [REA_VISTAS_MAXIMO])
    },
    answered: (_config, play) =>
      play.viuFrente || play.contadas.length > 0 || temNumero(play.registro),
    evaluate(config, solution, play) {
      const n = play.contadas.length
      const summary = `Vista ${play.vista}; colunas contadas ${n} de 3; total ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        const etapa = config.parcelas ? 'etapa-3' : play.viuFrente ? 'etapa-2' : 'etapa-1'
        if (config.parcelas && n < 3)
          return play.viuFrente
            ? xnotYet(reaVistasFala.vista(config, 'frente', n), summary, ['etapa-2'])
            : xnotYet(reaVistasFala.comeco(config), summary, ['etapa-1'])
        const lacuna = confere(solution.registro, play.registro, solution.realce, {
          extras: [etapa],
        })
        if (lacuna.tipo === 'falta') {
          if (config.parcelas) return xnotYet(reaVistasFala.contadas(config), summary, [etapa])
          return play.viuFrente
            ? xnotYet(reaVistasFala.vista(config, 'frente', n), summary, [etapa])
            : xnotYet(reaVistasFala.comeco(config), summary, [etapa])
        }
        if (lacuna.tipo === 'errado') return lacuna.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no teclado e a situação decidem; trocar a vista e contar as colunas a tela guia.
    decides: (_config, before, after) =>
      kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after),
  },
)

// ── R04 · O desenho da relação (as barras) ────────────────────────────────────────────────────

/** As peças iguais da relação (“duas peças iguais e mais …”). */
export const REA_BARRAS_PECAS = 2
/** As peças “?” no banco: uma a mais que a relação pede (a 3ª é recusada). */
export const REA_BARRAS_PECAS_NO_BANCO = 3
/** O que acende no material quando uma lacuna recebe um número errado: o total pisca. */
export const REA_BARRAS_REALCES = ['total'] as const

const barrasConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_barras'),
    momento,
    /** O total (a barra de cima, em quadradinhos). */
    total: xint(4, 12),
    /** As unidades somadas às duas peças iguais. */
    unidades: xint(1, 9),
    /** Os blocos de unidades no banco (um deles é o de `unidades`; o outro é recusado). */
    blocos: z.array(xint(1, 9)).min(1).max(2).refine(xunique).readonly(),
    /**
     * `partes` (momento 1): o registro “12 − 2 = ☐☐” e “10 ÷ 2 = ☐”. `direto` (momento 2, uma
     * etapa a menos): só “cada peça = ☐☐”.
     */
    registro: z.enum(['partes', 'direto']),
    comeco: reaComeco.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const bloco = xint(0, 4)
const barrasPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_barras'),
    /**
     * Os blocos no desenho, na ordem em que entraram: 0, 1, 2 são as peças “?” do banco; 3 e 4,
     * os blocos de unidades (`config.blocos`, na ordem).
     */
    desenho: z.array(bloco).max(3).refine(xunique).readonly(),
    /** O bloco que saiu do desenho (de trás para frente: o das unidades), ou ainda nenhum. */
    fora: bloco.nullable(),
    /** Momento 1: o que sobra e cada peça. Momento 2: cada peça. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const barrasSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_barras'),
    registro: kregistroSolucao,
    /** O que acende no material quando a lacuna recebe `valor` (sem `valor`: outro número). */
    realce: z
      .array(
        z
          .strictObject({
            lacuna: xint(0, 1),
            valor: xint(0, 99).optional(),
            marca: z.enum(REA_BARRAS_REALCES),
          })
          .readonly(),
      )
      .max(8)
      .readonly()
      .optional(),
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type BarrasBase = Readonly<{
  total: number
  unidades: number
  blocos: readonly number[]
  registro: 'partes' | 'direto'
  comeco?: string
}>

/** O bloco `id` do banco é uma peça “?”. */
export const reaBarrasPeca = (id: number) => id < REA_BARRAS_PECAS_NO_BANCO
/** As unidades do bloco `id` (0 numa peça). */
export const reaBarrasUnidades = (config: Readonly<{ blocos: readonly number[] }>, id: number) =>
  reaBarrasPeca(id) ? 0 : (config.blocos[id - REA_BARRAS_PECAS_NO_BANCO] ?? 0)
/** Quantos blocos há no banco. */
export const reaBarrasNoBanco = (config: Readonly<{ blocos: readonly number[] }>) =>
  REA_BARRAS_PECAS_NO_BANCO + config.blocos.length
/** O que sobra para as peças e o valor de cada uma (públicos: o desenho mostra tudo). */
export const reaBarrasConta = (config: Readonly<{ total: number; unidades: number }>) => {
  const sobra = config.total - config.unidades
  return { sobra, cada: sobra / REA_BARRAS_PECAS }
}
/** Os números certos do registro. */
export function reaBarrasCertos(config: BarrasBase): number[] {
  const { sobra, cada } = reaBarrasConta(config)
  return config.registro === 'partes' ? [sobra, cada] : [cada]
}
/** Quantos algarismos cabem em cada lacuna (o protótipo: 2 e 1; no momento 2, 2). */
export function reaBarrasMaximos(config: BarrasBase): number[] {
  const { cada } = reaBarrasConta(config)
  return config.registro === 'partes' ? [2, String(cada).length] : [2]
}
/** O desenho está completo: 2 peças e o bloco das unidades da pergunta. */
export const reaBarrasCompleto = (config: BarrasBase, desenho: readonly number[]) =>
  desenho.filter(reaBarrasPeca).length === REA_BARRAS_PECAS &&
  desenho.some((id) => !reaBarrasPeca(id) && reaBarrasUnidades(config, id) === config.unidades)

/** As falas do protótipo que a tela também diz. */
export const reaBarrasFala = {
  /** A 1ª fala do momento (depois da previsão). */
  comeco: (config: BarrasBase) =>
    config.comeco ??
    (config.registro === 'partes'
      ? `Monte o desenho de "2 peças iguais e mais ${config.unidades} somam ${config.total}": leve os blocos para baixo do total.`
      : `Agora 2 peças iguais e mais ${config.unidades} somam ${config.total}. Monte o desenho, tire as unidades e diga quanto vale cada peça.`),
  /** O enunciado embaixo do desenho. */
  enunciado: (config: BarrasBase) =>
    `Duas peças iguais e mais ${config.unidades} unidades somam ${config.total}.`,
  /** Tocou um bloco do banco (toque-toque). */
  escolheu: 'Agora toque na faixa do desenho.',
  /** Tocou a faixa do desenho sem bloco escolhido. */
  semBloco: 'Escolha um bloco embaixo e depois toque aqui.',
  /** Soltou o bloco longe do desenho. */
  foraDaFaixa: 'Solte o bloco na faixa do desenho, embaixo do total.',
  /** Tocou um bloco do desenho na montagem: ele volta. */
  voltou: 'O bloco voltou para baixo.',
  /** A 3ª peça é recusada. */
  terceira: 'A pergunta fala de duas peças iguais. Uma terceira muda a relação.',
  /** Um 2º bloco de unidades é recusado. */
  umBloco: 'As unidades a mais já estão no desenho. Um bloco basta.',
  /** O bloco com outro número de unidades é recusado. */
  outroBloco: (config: BarrasBase, k: number) =>
    `A pergunta diz ${config.unidades} unidades a mais, não ${k}. O desenho guarda os números da pergunta.`,
  /** Entrou um bloco e o desenho ainda não fecha. */
  entrou: (config: BarrasBase, id: number) =>
    reaBarrasPeca(id)
      ? 'Uma peça no desenho. Falta o resto da relação.'
      : `As ${config.unidades} unidades estão no desenho. E as peças?`,
  /** O desenho fechou com o total: agora tirar. */
  completo: (config: BarrasBase) =>
    `O desenho fecha com o total ${config.total}. Agora desfaça de trás para frente: toque no bloco que sai primeiro.`,
  /** Tocou a faixa na hora de tirar. */
  sai: 'Toque no bloco que sai primeiro.',
  /** Tocou um bloco do banco na hora de tirar. */
  naoEsta: 'Esse bloco não está no desenho. Toque num bloco do desenho.',
  /** Tentou tirar a peça antes das unidades. */
  pecaAntes: 'De trás para frente: as unidades foram somadas por último, então saem primeiro.',
  /** As unidades saíram: abre a 1ª lacuna. */
  tirou: (config: BarrasBase) =>
    config.registro === 'partes'
      ? `Saíram ${config.unidades} do desenho e do total. Registro: quanto sobra para as 2 peças?`
      : `Saíram as ${config.unidades}. Agora reparta o que sobrou: quanto vale cada peça?`,
  /**
   * Momento 1: o que sobra certo; abre “÷ 2”. Sem a conta pronta (revisão do Faça você de
   * 22/12/2026): o registro na tela já mostra a divisão, e o resultado é de quem joga.
   */
  sobra: (config: BarrasBase) => {
    const { sobra } = reaBarrasConta(config)
    return `Isso: as 2 peças juntas valem ${sobra}. Agora reparta em 2 partes iguais.`
  },
  /** Tocou um bloco com o teclado aberto. */
  teclado: (config: BarrasBase) =>
    config.registro === 'partes'
      ? 'O desenho está pronto. Complete o registro.'
      : 'Agora digite quanto vale cada peça.',
  /** A conferência do acerto, embaixo do total (“5 + 5 + 2 = 12”). */
  confere: (config: BarrasBase) => {
    const { cada } = reaBarrasConta(config)
    return `Cada peça vale ${cada}. Confira: ${cada} + ${cada} + ${config.unidades} = ${config.total}.`
  },
}

/**
 * Por que a tela recusa pôr o bloco `id` no desenho (a 3ª peça, um 2º bloco de unidades, o bloco
 * com outro número), ou `null` se ele pode entrar.
 */
export function reaBarrasRecusa(
  config: BarrasBase,
  desenho: readonly number[],
  id: number,
): string | null {
  if (reaBarrasPeca(id))
    return desenho.filter(reaBarrasPeca).length >= REA_BARRAS_PECAS ? reaBarrasFala.terceira : null
  if (desenho.some((outro) => !reaBarrasPeca(outro))) return reaBarrasFala.umBloco
  const k = reaBarrasUnidades(config, id)
  return k === config.unidades ? null : reaBarrasFala.outroBloco(config, k)
}

const barras = defineExplorador(
  { config: barrasConfig, play: barrasPlay, solution: barrasSolution },
  {
    label: 'Realizador · Aula 4 · O desenho da relação',
    guide: {
      skill:
        'Desenhar a relação com barras alinhadas ao total e resolver de trás para frente: duas peças iguais e mais 2 somam 12; tirar as 2 unidades primeiro e repartir 10 em 2 (5)',
      home: 'Desenhem numa tira de papel o total 12 e, embaixo, duas peças iguais e mais 2. Risquem as 2 unidades e dividam o resto em 2. Pergunte: por que tirar o 2 antes de dividir?',
    },
    configIssue(config) {
      if (!config.blocos.includes(config.unidades))
        return [['blocos'], 'O banco tem o bloco das unidades da pergunta.']
      const { sobra } = reaBarrasConta(config)
      if (sobra <= 0 || sobra % REA_BARRAS_PECAS !== 0)
        return [['unidades'], 'O que sobra precisa se repartir em 2 peças iguais.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return (
        registroIssue(solution.registro, reaBarrasCertos(config)) ??
        realceIssue(solution.registro, solution.realce)
      )
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_barras',
      desenho: [],
      fora: null,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const noBanco = reaBarrasNoBanco(config)
      if (play.desenho.some((id) => id >= noBanco) || (play.fora ?? 0) >= noBanco)
        return 'Bloco fora do banco.'
      for (const [i, id] of play.desenho.entries())
        if (reaBarrasRecusa(config, play.desenho.slice(0, i), id)) return 'Esse bloco não entra.'
      if (play.fora !== null) {
        if (!reaBarrasCompleto(config, play.desenho)) return 'Primeiro monte o desenho.'
        if (!play.desenho.includes(play.fora)) return 'Só sai um bloco do desenho.'
        if (reaBarrasPeca(play.fora)) return 'As unidades saem primeiro.'
      }
      if (temNumero(play.registro) && play.fora === null) return 'Primeiro tire as unidades.'
      return registroPlayIssue(play.registro, reaBarrasMaximos(config))
    },
    answered: (_config, play) =>
      play.desenho.length > 0 || play.fora !== null || temNumero(play.registro),
    evaluate(config, solution, play) {
      const summary = `Desenho ${play.desenho.join(',') || '-'}; fora ${play.fora ?? '-'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (!reaBarrasCompleto(config, play.desenho))
          return xnotYet(reaBarrasFala.comeco(config), summary, ['etapa-1'])
        if (play.fora === null) return xnotYet(reaBarrasFala.completo(config), summary, ['etapa-2'])
        const passos =
          config.registro === 'partes'
            ? [
                { etapa: 'etapa-2', fala: reaBarrasFala.tirou(config) },
                { etapa: 'etapa-3', fala: reaBarrasFala.sobra(config) },
              ]
            : [{ etapa: 'etapa-3', fala: reaBarrasFala.tirou(config) }]
        for (const [i, p] of passos.entries()) {
          const lacuna = confere(solution.registro, play.registro, solution.realce, {
            desde: i,
            ate: i + 1,
            extras: [p.etapa],
          })
          if (lacuna.tipo === 'falta') return xnotYet(p.fala, summary, [p.etapa])
          if (lacuna.tipo === 'errado') return lacuna.avaliacao
        }
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no teclado e a situação decidem; montar o desenho e tirar as unidades a tela guia.
    decides: (_config, before, after) =>
      kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after),
  },
)

// ── R05 · Os dois fios ────────────────────────────────────────────────────────────────────────

const fiosConfig = z
  .strictObject({
    mechanic: z.literal('aula_rea_fios'),
    momento,
    /** O fio A, em metros: um bloco de 1 m por metro. */
    metros: xint(1, 4),
    /** O fio B, em centímetros (passa do fio A por 1 a 99 cm). */
    centimetros: xint(101, 499),
    /**
     * Momento 1: o registro da troca “2 m = ☐☐☐ cm” antes de alinhar. Sem `troca` (momento 2, uma
     * etapa a menos), só a diferença.
     */
    troca: z.boolean(),
    comeco: reaComeco.optional(),
    card: z.never().optional(),
    ...KIT_CONFIG,
  })
  .readonly()
const fiosPlay = z
  .strictObject({
    mechanic: z.literal('aula_rea_fios'),
    /** Os blocos de 1 m do fio A já trocados por 100 cm, na ordem. */
    trocados: z.array(xint(0, 3)).max(4).refine(xunique).readonly(),
    /** O fio B foi levado ao começo (alinhado com o fio A). */
    alinhado: z.boolean(),
    /** Momento 1: os metros em cm e a diferença. Momento 2: a diferença. */
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const fiosSolution = z
  .strictObject({
    mechanic: z.literal('aula_rea_fios'),
    registro: kregistroSolucao,
    explanation: xexplanation,
    card: z.never().optional(),
    ...KIT_SOLUCAO,
  })
  .readonly()
type FiosBase = Readonly<{
  metros: number
  centimetros: number
  troca: boolean
  comeco?: string
}>

/** O fio A em centímetros e a diferença (públicos: os fios mostram tudo). */
export const reaFiosConta = (config: Readonly<{ metros: number; centimetros: number }>) => {
  const emCm = config.metros * 100
  return { emCm, diferenca: config.centimetros - emCm }
}
/** Os números certos do registro. */
export function reaFiosCertos(config: FiosBase): number[] {
  const { emCm, diferenca } = reaFiosConta(config)
  return config.troca ? [emCm, diferenca] : [diferenca]
}
/** Quantos algarismos cabem em cada lacuna (o protótipo: 3, para o erro 233 ou 435). */
export const reaFiosMaximos = (config: FiosBase) => (config.troca ? [3, 3] : [3])
/** A lacuna da diferença. */
export const reaFiosLacunaDiferenca = (config: FiosBase) => (config.troca ? 1 : 0)

/** As falas do protótipo que a tela também diz. */
export const reaFiosFala = {
  /** A 1ª fala do momento (depois da previsão). */
  comeco: (config: FiosBase) =>
    config.comeco ??
    (config.troca
      ? `Fio A: ${config.metros} m. Fio B: ${config.centimetros} cm. Qual é a diferença, em cm? Siga o plano: comece trocando os metros.`
      : `Agora ${config.metros} m e ${config.centimetros} cm. Troque os metros, alinhe os começos e diga a diferença em cm.`),
  /** O enunciado embaixo dos fios. */
  enunciado: (config: FiosBase) =>
    `Fio A: ${config.metros} m. Fio B: ${config.centimetros} cm. Qual é a diferença, em cm?`,
  /** Trocou um metro e falta outro. */
  outroMetro: '1 m = 100 cm. Agora o outro metro.',
  /** Tocou de novo um metro já trocado. */
  jaTrocado: 'Esse metro já virou 100 cm. Troque o outro.',
  /** Tocou um bloco depois de todos trocados. */
  jaCm: 'Esse bloco já é 100 cm.',
  /** Momento 1: todos os metros trocados abrem “2 m = ☐☐☐ cm”. */
  trocou: (config: FiosBase) =>
    `Os ${config.metros} metros viraram blocos de 100 cm. Registro: ${config.metros} m são quantos cm?`,
  /** Tudo em cm: agora alinhar (no momento 1, depois do registro certo). */
  alinhar: (config: FiosBase) =>
    config.troca
      ? `Isso: ${config.metros} m = ${config.metros * 100} cm. Agora alinhe os começos: leve o fio B até a linha do começo.`
      : 'Tudo em cm. Agora alinhe os começos: leve o fio B até a linha do começo.',
  /** Mexeu no fio B antes de trocar os metros. */
  fioAntes: 'O fio B já está em cm. Primeiro tudo em cm: troque os metros do fio A.',
  /** Tocou no fio B (toque-toque). */
  escolheuFio: 'Agora toque na linha do começo.',
  /** Tocou no começo antes da hora. */
  comecoAntes: 'Este é o começo dos fios. Primeiro troque os metros por cm.',
  /** Tocou no começo sem o fio escolhido. */
  semFio: 'Toque no fio B e depois aqui no começo.',
  /** Soltou o fio B longe do começo: ele volta. */
  soltouFora: 'Alinhe o começo do fio B com o começo do fio A: só assim a sobra é a diferença.',
  /** Alinhou: abre a diferença. */
  alinhou: (config: FiosBase) =>
    config.troca
      ? 'Começos alinhados. A sobra do fio B é a diferença. Registro: quantos cm ela mede?'
      : 'Começos alinhados. Quantos cm o fio B tem a mais?',
}

const fios = defineExplorador(
  { config: fiosConfig, play: fiosPlay, solution: fiosSolution },
  {
    label: 'Realizador · Aula 5 · Os dois fios',
    guide: {
      skill:
        'Comparar medidas na mesma unidade e com os começos alinhados: 2 m = 200 cm, e a diferença para 235 cm é a sobra, 35 cm',
      home: 'Meçam dois barbantes, um em metros e outro em centímetros. Passem tudo para cm, alinhem as pontas e meçam a sobra. Pergunte: 1 é menor que 76? E 1 m é menor que 76 cm?',
    },
    configIssue(config) {
      const { diferenca } = reaFiosConta(config)
      if (diferenca < 1 || diferenca > 99)
        return [['centimetros'], 'O fio B passa do fio A por 1 a 99 cm.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      return registroIssue(solution.registro, reaFiosCertos(config))
    },
    initialPlay: (config) => ({
      mechanic: 'aula_rea_fios',
      trocados: [],
      alinhado: false,
      registro: [],
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.trocados.some((i) => i >= config.metros)) return 'Bloco fora do fio A.'
      const tudoEmCm = play.trocados.length === config.metros
      if (config.troca && play.registro[0] != null && !tudoEmCm) return 'Primeiro troque os metros.'
      if (play.alinhado) {
        if (!tudoEmCm) return 'Primeiro troque os metros.'
        if (config.troca && play.registro[0] !== reaFiosConta(config).emCm)
          return 'Primeiro registre os metros em cm.'
      }
      if (play.registro[reaFiosLacunaDiferenca(config)] != null && !play.alinhado)
        return 'Primeiro alinhe os começos.'
      return registroPlayIssue(play.registro, reaFiosMaximos(config))
    },
    answered: (_config, play) =>
      play.trocados.length > 0 || play.alinhado || temNumero(play.registro),
    evaluate(config, solution, play) {
      const summary = `Metros trocados ${play.trocados.length} de ${config.metros}; ${play.alinhado ? 'alinhado' : 'sem alinhar'}; registro ${lista(play.registro)}.`
      const jogo = ((): FaiscaGameEvaluation => {
        if (play.trocados.length < config.metros)
          return xnotYet(reaFiosFala.comeco(config), summary, ['etapa-1'])
        if (config.troca) {
          const lacuna = confere(solution.registro, play.registro, undefined, {
            desde: 0,
            ate: 1,
            extras: ['etapa-1'],
          })
          if (lacuna.tipo === 'falta')
            return xnotYet(reaFiosFala.trocou(config), summary, ['etapa-1'])
          if (lacuna.tipo === 'errado') return lacuna.avaliacao
        }
        if (!play.alinhado) return xnotYet(reaFiosFala.alinhar(config), summary, ['etapa-2'])
        const i = reaFiosLacunaDiferenca(config)
        const lacuna = confere(solution.registro, play.registro, undefined, {
          desde: i,
          ate: i + 1,
          extras: ['etapa-3'],
        })
        if (lacuna.tipo === 'falta')
          return xnotYet(reaFiosFala.alinhou(config), summary, ['etapa-3'])
        if (lacuna.tipo === 'errado') return lacuna.avaliacao
        return xok(solution.explanation, summary)
      })()
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O número no teclado e a situação decidem; trocar os metros e alinhar a tela guia.
    decides: (_config, before, after) =>
      kDigitou(before.registro, after.registro) || kEscolheuPorque(before, after),
  },
)

export const Y1_MECHANICS = ['aula_rea_vistas', 'aula_rea_barras', 'aula_rea_fios'] as const
export const Y1_CONFIGS = [vistasConfig, barrasConfig, fiosConfig] as const
export const Y1_PLAYS = [vistasPlay, barrasPlay, fiosPlay] as const
export const Y1_SOLUTIONS = [vistasSolution, barrasSolution, fiosSolution] as const
export const Y1_LOGICA = {
  aula_rea_vistas: vistas,
  aula_rea_barras: barras,
  aula_rea_fios: fios,
} as const
