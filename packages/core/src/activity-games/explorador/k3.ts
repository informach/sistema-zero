import { z } from 'zod'
import { card, cardSolution } from '../comum'
import type { FaiscaGameEvaluation } from '../evaluate'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xoptions, xshortText } from './base'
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
  klacunaSolucao,
  kRegistroPlayIssue,
  kregistro,
  kregistroSolucao,
} from './kit-aulas'

/**
 * Construtor · experiências das AULAS do curso de matemática (9–10 anos), grupo 3: aulas 11–15
 * (canvas de 18/12/2026: a medida do meio, pistas e contraexemplo, por cento de quê, a escala do
 * mapa, o pior caso nas caixas). Arquivo do agente deste grupo: só ele mexe aqui.
 *
 * Cada aula tem a seção "Faça você" com dois momentos (1 · como no vídeo, com o plano e o registro
 * parcial; 2 · a verificação do roteiro, com uma etapa de apoio a menos), e cada momento é uma
 * configuração de uma destas mecânicas (`aula_con_*`, `momento: 1 | 2`). As falas, os números e
 * os porquês vêm dos protótipos `C11-Mediana` … `C15-Caixas`. Todas usam o kit comum
 * (`./kit-aulas`): plano e tema na config, registro parcial pelo teclado de toque, e o passo do
 * Inventor (previsão e porquê), desligado no Construtor.
 *
 * Os momentos andam por PASSOS (`K3Passo`): ações no material (pôr a régua, tirar um quarto, a
 * peça que garante) e lacunas do registro, na ordem. Nenhum tem botão Conferir: o toque que
 * termina um passo decide; o avaliador devolve `not_yet` com a fala do passo seguinte
 * (`falas[k]`, da solução privada) e a marca `etapa-<k+1>`; errar devolve o porquê e as marcas do
 * material (a lacuna, a barra, a carta, a caixa). A tela tira o valor errado no toque seguinte e
 * mantém o que estava certo; o passo atual ela calcula pela jogada (`k3PassoAtual`).
 */

const momento = z.union([z.literal(1), z.literal(2)])

/** As experiências das aulas não têm cartão A–E. */
function semCartao(config: Readonly<{ card?: unknown }>): [string[], string] | null {
  return config.card ? [['card'], 'A experiência da aula não tem cartão.'] : null
}

/** Quantos algarismos cabem em cada lacuna do registro (público: nunca o número certo). */
const lacunasConfig = z.array(xint(1, 5)).min(1).max(8).readonly()
/** A fala de cada passo, na ordem: o que o Zappy diz quando aquele passo é o que falta. */
const falasPassos = z.array(xshortText).min(1).max(8).readonly()

// ── Os passos de um momento ─────────────────────────────────────────────────────────────────
/** Um passo do momento: uma ação no material (feita ou não) ou uma lacuna do registro. */
export type K3Passo =
  | Readonly<{ tipo: 'acao'; feito: boolean }>
  | Readonly<{ tipo: 'lacuna'; indice: number }>

const passoFeito = (passo: K3Passo, registro: readonly (number | null)[] | undefined) =>
  passo.tipo === 'acao' ? passo.feito : (registro?.[passo.indice] ?? null) !== null

/**
 * O passo em que a criança está: o primeiro que falta (`passos.length` = todos feitos). A tela
 * chama com a jogada já sem os valores que o servidor marcou errados.
 */
export function k3PassoAtual(
  passos: readonly K3Passo[],
  registro: readonly (number | null)[] | undefined,
): number {
  const k = passos.findIndex((passo) => !passoFeito(passo, registro))
  return k < 0 ? passos.length : k
}

/** Nada feito depois de um passo que falta (a jogada segue a ordem do plano). */
function k3OrdemIssue(
  passos: readonly K3Passo[],
  registro: readonly (number | null)[] | undefined,
): string | null {
  const atual = k3PassoAtual(passos, registro)
  return passos.slice(atual + 1).some((passo) => passoFeito(passo, registro))
    ? 'Um passo foi feito antes do anterior.'
    : null
}

/**
 * Confere os passos na ordem: o primeiro que falta devolve `not_yet` com a fala dele e a marca
 * `etapa-<k+1>`; a lacuna errada devolve o porquê dela (marcas `lacuna`, `lacuna-<i>` e a etapa).
 * Tudo feito: `null` (quem chama comemora).
 */
function k3Confere(
  passos: readonly K3Passo[],
  falas: readonly string[],
  solucao: readonly KitLacunaSolucao[],
  registro: readonly (number | null)[] | undefined,
  resumo: string,
): FaiscaGameEvaluation | null {
  for (const [k, passo] of passos.entries()) {
    const etapa = `etapa-${k + 1}`
    if (passo.tipo === 'acao') {
      if (!passo.feito) return xnotYet(falas[k] ?? 'Continue.', resumo, [etapa])
      continue
    }
    const conferido = kConfereRegistro(solucao, registro, {
      desde: passo.indice,
      ate: passo.indice + 1,
      extras: [etapa],
    })
    if (conferido.tipo === 'falta')
      return xnotYet(falas[k] ?? 'Complete o registro.', resumo, [etapa])
    if (conferido.tipo === 'errado') return conferido.avaliacao
  }
  return null
}

/** As falas da solução: uma por passo. */
const falasIssue = (falas: readonly string[], passos: number) =>
  falas.length === passos ? null : `São ${passos} passos: uma fala para cada.`

/** Os números certos do registro são os que a conta do material dá. */
function certosIssue(
  solucao: readonly KitLacunaSolucao[],
  certos: readonly number[],
): string | null {
  if (solucao.length !== certos.length) return 'Uma lacuna da solução para cada lacuna da config.'
  return solucao.some((lacuna, i) => lacuna.certo !== certos[i])
    ? 'O número certo do registro não fecha com o material.'
    : null
}

/** Cada número da jogada cabe na sua lacuna (os algarismos da config). */
function algarismosIssue(
  registro: readonly (number | null)[],
  lacunas: readonly number[],
): string | null {
  const issue = kRegistroPlayIssue(registro, lacunas.length, 5)
  if (issue) return issue
  return registro.some((valor, i) => valor !== null && String(valor).length > (lacunas[i] ?? 0))
    ? 'Algarismos demais numa lacuna.'
    : null
}

/** O número certo cabe na lacuna da config. */
const cabeIssue = (certos: readonly number[], lacunas: readonly number[]) =>
  certos.some((certo, i) => String(certo).length > (lacunas[i] ?? 0))

const mudou = <T>(antes: T | null | undefined, depois: T | null | undefined) =>
  depois !== null && depois !== undefined && depois !== antes
const resumoRegistro = (registro: readonly (number | null)[]) =>
  `registro ${registro.map((valor) => valor ?? '_').join(', ')}`

// ── C11 · A medida do meio ──────────────────────────────────────────────────────────────────
/**
 * Três barras com as `medidas`, embaralhadas, e três lugares “menor · meio · maior”. Arrastar a
 * barra (ou tocar nela e no lugar) troca as barras de lugar. Momento 1: cada barra é conferida
 * (a que vai para um lugar errado não sai do seu: a jogada leva `recusada`, o servidor diz “Essa é
 * maior que a do lado” e a barra treme, `barra-<i>`); em ordem, o registro “em ordem: 2, ☐, 9” e
 * “a do meio: ☐”. Momento 2: troca livre, sem conferir cada barra; o teclado já vem aberto para a
 * mediana (digitar o número do meio da fila fora de ordem dá a fala `desordem`).
 *
 * Uma medida que muda, do Inventor (I20): com `muda` (desligado por padrão, o Construtor não o
 * usa), as barras já começam em ordem e ficam paradas; o primeiro passo é tocar em “O 13 virou
 * 31” (a jogada leva `mudou`), e a barra cresce sem sair do lugar. Depois, “a mediana: ☐” e,
 * com a lacuna `media`, “(6 + 8 + 31) ÷ 3 = ☐☐” (a média dos valores de agora). Os valores vêm
 * de `aulaConMedianaValores` (com a jogada, já trocados) e os passos de `aulaConMedianaPassos`.
 */
const lacunaMediana = z.enum(['ordem', 'mediana', 'media'])
const medianaConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_mediana'),
    momento,
    /** As medidas das barras, na ordem em que começam (da esquerda para a direita). */
    medidas: z
      .array(xint(1, 15))
      .length(3)
      .refine((itens) => new Set(itens).size === itens.length)
      .readonly(),
    /**
     * As lacunas do registro, na ordem em que o teclado as abre: `ordem` = “em ordem: 2, ☐, 9” (a do
     * meio da fila, com as pontas escritas); `mediana` = “a do meio: ☐” (a resposta); `media` (só
     * com `muda`, depois da mediana) = “(6 + 8 + 31) ÷ 3 = ☐☐”. Cada uma tem até 2 algarismos.
     */
    lacunas: z
      .array(lacunaMediana)
      .min(1)
      .max(3)
      .refine(
        (itens) =>
          new Set(itens).size === itens.length &&
          (itens.includes('media')
            ? itens.at(-1) === 'media' && itens.at(-2) === 'mediana'
            : itens.at(-1) === 'mediana'),
      )
      .readonly(),
    /** Inventor: a medida da barra `barra` vira `para` (desligado por padrão). */
    muda: z
      .strictObject({ barra: xint(0, 2), para: xint(1, 40) })
      .readonly()
      .optional(),
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const medianaPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_mediana'),
    /** Que barra está em cada lugar (menor, meio, maior): os índices de `medidas`. */
    lugar: z
      .array(xint(0, 2))
      .length(3)
      .refine((itens) => new Set(itens).size === 3)
      .readonly(),
    /**
     * Momento 1: a barra que a criança tentou pôr num lugar errado. Ela não sai do seu lugar; o
     * servidor diz o porquê e a tela limpa este campo no toque seguinte.
     */
    recusada: z
      .strictObject({ barra: xint(0, 2), lugar: xint(0, 2) })
      .readonly()
      .nullable(),
    registro: kregistro,
    /** Inventor (`muda`): tocou em “O 13 virou 31”. */
    mudou: z.boolean().optional(),
    ...KIT_JOGADA,
  })
  .readonly()
const medianaSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_mediana'),
    registro: kregistroSolucao,
    /** As falas dos passos: pôr em ordem e cada lacuna, na ordem em que abrem. */
    falas: falasPassos,
    /** Momento 1: a barra posta à esquerda do seu lugar (é maior que a do lado). */
    maior: xshortText.optional(),
    /** Momento 1: a barra posta à direita do seu lugar (é menor que a do lado). */
    menor: xshortText.optional(),
    /** Momento 2: digitou o número do meio da fila ainda fora de ordem (`{n}` = o número). */
    desordem: xshortText.optional(),
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()
type MedianaConfig = z.infer<typeof medianaConfig>
type MedianaPlay = z.infer<typeof medianaPlay>

/** Os algarismos de cada lacuna da mediana (o teclado; o protótipo abre com 2). */
export const AULA_CON_MEDIANA_ALGARISMOS = 2
/** As medidas depois da mudança (`muda`): a barra trocada com o seu valor novo. */
export function aulaConMedianaFinais(config: MedianaConfig): readonly number[] {
  const muda = config.muda
  return muda
    ? config.medidas.map((valor, barra) => (barra === muda.barra ? muda.para : valor))
    : config.medidas
}
/** As medidas que valem agora: as do começo, ou, com `muda` e a jogada `mudou`, as trocadas. */
export const aulaConMedianaValores = (
  config: MedianaConfig,
  play?: Readonly<{ mudou?: boolean }>,
): readonly number[] => (play?.mudou ? aulaConMedianaFinais(config) : config.medidas)
/** A média das medidas depois da mudança (a lacuna `media`). */
export const aulaConMedianaMedia = (config: MedianaConfig) =>
  aulaConMedianaFinais(config).reduce((soma, valor) => soma + valor, 0) / 3
/** O lugar certo da barra (0 = menor): quantas medidas são menores que a dela. */
export function aulaConMedianaRank(config: MedianaConfig, barra: number): number {
  const valores = aulaConMedianaValores(config)
  const valor = valores[barra] ?? 0
  return valores.filter((outro) => outro < valor).length
}
/** As barras estão em ordem (a menor à esquerda). */
export function aulaConMedianaEmOrdem(config: MedianaConfig, lugar: readonly number[]): boolean {
  return lugar.every((barra, k) => aulaConMedianaRank(config, barra) === k)
}
/** A mediana: a medida do meio, em ordem (com `muda`, depois da mudança). */
export function aulaConMedianaMediana(config: MedianaConfig): number {
  const ordem = [...aulaConMedianaFinais(config)].sort((a, b) => a - b)
  return ordem[Math.floor(ordem.length / 2)] ?? 0
}
/** Momento 1 confere cada barra; o 2 troca livre. */
export const aulaConMedianaConfereCada = (config: MedianaConfig) => config.momento === 1
/**
 * Os passos: pôr em ordem (com `muda`, mudar a medida: as barras já estão em ordem) e cada lacuna
 * do registro.
 */
export function aulaConMedianaPassos(
  config: MedianaConfig,
  play: Pick<MedianaPlay, 'lugar' | 'mudou'>,
): K3Passo[] {
  return [
    config.muda
      ? { tipo: 'acao', feito: play.mudou === true }
      : { tipo: 'acao', feito: aulaConMedianaEmOrdem(config, play.lugar) },
    ...config.lacunas.map((_, indice) => ({ tipo: 'lacuna' as const, indice })),
  ]
}

function medianaJogo(
  config: MedianaConfig,
  solution: z.infer<typeof medianaSolution>,
  play: MedianaPlay,
): FaiscaGameEvaluation {
  const valores = aulaConMedianaValores(config, play)
  const fila = play.lugar.map((barra) => valores[barra])
  const resumo = `Fila ${fila.join(', ')}; ${resumoRegistro(play.registro)}.`
  if (play.recusada) {
    const { barra, lugar } = play.recusada
    const maior = aulaConMedianaRank(config, barra) > lugar
    return xnotYet(
      (maior ? solution.maior : solution.menor) ?? 'Esse não é o lugar dela.',
      resumo,
      [`barra-${barra}`, `lugar-${lugar}`],
    )
  }
  const emOrdem = aulaConMedianaEmOrdem(config, play.lugar)
  const i = config.lacunas.indexOf('mediana')
  const valor = play.registro[i] ?? null
  const certa = solution.registro[i]
  // Momento 2: a mediana pode ser digitada antes de ordenar (como no protótipo, a certa vale).
  if (!emOrdem && valor !== null && certa) {
    if (valor === certa.certo) return xok(solution.explanation, resumo)
    if (solution.desordem && valor === valores[play.lugar[1] ?? 0])
      return xnotYet(solution.desordem.replace('{n}', String(valor)), resumo, [
        'lacuna',
        `lacuna-${i}`,
        'desordem',
      ])
    const conferido = kConfereRegistro(solution.registro, play.registro, { desde: i, ate: i + 1 })
    if (conferido.tipo === 'errado') return conferido.avaliacao
  }
  return (
    k3Confere(
      aulaConMedianaPassos(config, play),
      solution.falas,
      solution.registro,
      play.registro,
      resumo,
    ) ?? xok(solution.explanation, resumo)
  )
}

const mediana = defineExplorador(
  { config: medianaConfig, play: medianaPlay, solution: medianaSolution },
  {
    label: 'Aula 11 · A medida do meio',
    guide: {
      skill: 'Pôr medidas em ordem e achar a mediana (o valor do meio)',
      home: 'Meçam três coisas da casa (em palmos) e escrevam os números. Ponham em ordem, do menor ao maior: a mediana é o do meio. Comparem com a média, a conta dividida.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.muda) {
        const finais = aulaConMedianaFinais(config)
        if (finais[config.muda.barra] === config.medidas[config.muda.barra])
          return [['muda'], 'A medida muda de valor.']
        if (
          !aulaConMedianaEmOrdem(config, [0, 1, 2]) ||
          finais.some((v, i) => i > 0 && v <= (finais[i - 1] ?? 0))
        )
          return [['muda'], 'Com a medida que muda, as barras ficam em ordem, antes e depois.']
        if (config.lacunas.includes('ordem'))
          return [['lacunas'], 'Com a medida que muda, a fila já está em ordem.']
        if (config.lacunas.includes('media') && !Number.isInteger(aulaConMedianaMedia(config)))
          return [['lacunas'], 'A média precisa dar um número inteiro.']
        return null
      }
      if (config.lacunas.includes('media')) return [['lacunas'], 'A média é da medida que muda.']
      if (aulaConMedianaEmOrdem(config, [0, 1, 2]))
        return [['medidas'], 'As barras começam fora de ordem.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const certa = aulaConMedianaMediana(config)
      const certos = certosIssue(
        solution.registro,
        config.lacunas.map((tipo) => (tipo === 'media' ? aulaConMedianaMedia(config) : certa)),
      )
      if (certos) return certos
      const falas = falasIssue(solution.falas, config.lacunas.length + 1)
      if (falas) return falas
      if (aulaConMedianaConfereCada(config) && (!solution.maior || !solution.menor))
        return 'Falta o porquê da barra no lugar errado.'
      if (solution.desordem && !solution.desordem.includes('{n}'))
        return 'A fala da fila fora de ordem diz o número: {n}.'
      return null
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_mediana',
      lugar: [0, 1, 2],
      recusada: null,
      registro: config.lacunas.map(() => null),
      ...(config.muda ? { mudou: false } : {}),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      const registro = kRegistroPlayIssue(
        play.registro,
        config.lacunas.length,
        AULA_CON_MEDIANA_ALGARISMOS,
      )
      if (registro) return registro
      if (!config.muda && play.mudou != null) return 'Aqui nenhuma medida muda.'
      if (config.muda && play.lugar.some((barra, k) => barra !== k))
        return 'Com a medida que muda, as barras ficam paradas.'
      const emOrdem = aulaConMedianaEmOrdem(config, play.lugar)
      if (play.recusada) {
        if (!aulaConMedianaConfereCada(config)) return 'Aqui a troca é livre.'
        if (emOrdem) return 'Em ordem, as barras ficam paradas.'
        if (play.lugar[play.recusada.lugar] === play.recusada.barra) return 'A barra já está aí.'
        if (aulaConMedianaRank(config, play.recusada.barra) === play.recusada.lugar)
          return 'Esse é o lugar certo dela: não é recusa.'
      }
      if (aulaConMedianaConfereCada(config) || config.muda)
        return k3OrdemIssue(aulaConMedianaPassos(config, play), play.registro)
      return null
    },
    answered: (_config, play) =>
      play.mudou === true ||
      play.recusada !== null ||
      play.registro.some((valor) => valor !== null) ||
      play.lugar.some((barra, k) => barra !== k),
    evaluate: (config, solution, play) =>
      kAvalia(config, solution, play, medianaJogo(config, solution, play)),
    hasCheckButton: () => false,
    // A barra recusada, a fila que fica em ordem, a medida que muda e o número digitado decidem.
    decides(config, before, after) {
      if (kEscolheuPorque(before, after) || kDigitou(before.registro, after.registro)) return true
      if (after.mudou && !before.mudou) return true
      if (after.recusada && !before.recusada) return true
      return (
        aulaConMedianaEmOrdem(config, after.lugar) && !aulaConMedianaEmOrdem(config, before.lugar)
      )
    },
  },
)

// ── C12 · Pistas e contraexemplo ────────────────────────────────────────────────────────────
/**
 * A regra “Todo <forma> é <pintura>” (a placa). Sem teclado.
 *
 * Momento 1: ler a regra (tocar na placa), olhar o cartão virado (só o contorno da `cartao`),
 * concluir “Como ele é por dentro?” (listrado, liso, “não dá para saber”) e completar o registro
 * “É triângulo, então é ☐” levando o desenho certo à lacuna (arrastar ou tocar e tocar).
 *
 * Momento 2: “Um cartão é listrado. Ele precisa ser triângulo?”. A fábrica monta cartões (forma ×
 * pintura) que vão para a tabela de tentativas com ✓ (respeita a regra) ou ✗ (quebra) e o porquê
 * de cada um (`aulaConPistasPorque`, que a tela também usa). Com um contraexemplo (outra forma,
 * com a pintura da regra) aparece “Precisa ser triângulo?” Sim / Não.
 *
 * A resposta por razão do Inventor (I17): com `respostaPorRazao: true` (só no momento 2;
 * desligado por padrão, o Construtor não o usa), não há Sim / Não. O primeiro contraexemplo fecha
 * o brinquedo e a resposta vem pelos cartões de razão do kit (o “Por quê?”: `porque` na config e
 * na solução, obrigatório aqui; a jogada leva a razão escolhida). A solução não tem `resposta` e
 * tem uma fala só (montar cartões). Tudo passa por `pistasResposta`, sem mexer na fábrica nem na
 * tabela. No Arquiteto (A21), a revisão do colega (`revisao`) toma o lugar dos cartões do porquê.
 *
 * O cartão de outra forma (Realizador R46, 22/12/2026; `aulaConPistasFora`): no momento 1, com
 * `cartao` diferente da forma da regra, a regra não fala do cartão. A conclusão certa é “não dá
 * para saber”, a solução não tem `desenho` e tem 3 falas, e o acerto da conclusão fecha o
 * brinquedo (sem o registro). Com o cartão da forma da regra, tudo como antes.
 */
export const AULA_CON_FORMAS = ['triangulo', 'quadrado', 'circulo'] as const
export const AULA_CON_PINTURAS = ['listrado', 'liso'] as const
const formaPistas = z.enum(AULA_CON_FORMAS)
const pinturaPistas = z.enum(AULA_CON_PINTURAS)
type FormaPistas = z.infer<typeof formaPistas>
/** As conclusões do momento 1: uma pintura, ou “não dá para saber”. */
const conclusaoPistas = z.enum(['listrado', 'liso', 'nao'])
const respostaPistas = z.enum(['sim', 'nao'])
const regraPistas = z.strictObject({ forma: formaPistas, pintura: pinturaPistas }).readonly()
const cartaoPistas = z.strictObject({ forma: formaPistas, pintura: pinturaPistas }).readonly()
type RegraPistas = z.infer<typeof regraPistas>
type CartaoPistas = z.infer<typeof cartaoPistas>

/** Uma escolha na solução: a certa e o porquê de cada errada. */
function escolhaSolucao<T extends z.ZodType<string>>(valor: T) {
  return z
    .strictObject({
      certa: valor,
      erros: z
        .array(z.strictObject({ valor, fala: z.string().trim().min(1).max(300) }).readonly())
        .max(3)
        .readonly(),
    })
    .readonly()
}

const pistasConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_pistas'),
    momento,
    /** A regra da placa: todo cartão desta forma tem esta pintura. */
    regra: regraPistas,
    /** Momento 1: a forma do cartão virado (só o contorno aparece). */
    cartao: formaPistas.optional(),
    /** Inventor, momento 2: a resposta vem pelos cartões de razão, sem Sim / Não. */
    respostaPorRazao: z.literal(true).optional(),
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const pistasPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_pistas'),
    /** Momento 1: tocou na placa (leu a regra). */
    leu: z.boolean(),
    /** Momento 1: tocou no cartão virado (olhou o contorno). */
    olhou: z.boolean(),
    /** Momento 1: “Como ele é por dentro?”. */
    conclusao: conclusaoPistas.nullable(),
    /** Momento 1: o desenho levado à lacuna do registro. */
    desenho: pinturaPistas.nullable(),
    /** Momento 2: os cartões montados na fábrica, na ordem (a tabela de tentativas). */
    cartoes: z
      .array(cartaoPistas)
      .max(6)
      .refine((itens) => new Set(itens.map((c) => `${c.forma}-${c.pintura}`)).size === itens.length)
      .readonly(),
    /** Momento 2: “Precisa ser …?” (Sim / Não). */
    resposta: respostaPistas.nullable(),
    ...KIT_JOGADA,
  })
  .readonly()
const pistasSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_pistas'),
    /**
     * As falas dos passos. Momento 1: ler a regra, olhar o cartão, concluir, o registro. Momento
     * 2: montar cartões e a pergunta que vem com o primeiro contraexemplo.
     */
    falas: falasPassos,
    /** Momento 1: a conclusão certa e o porquê das outras. */
    conclusao: escolhaSolucao(conclusaoPistas).optional(),
    /** Momento 1: o desenho certo da lacuna e o porquê do outro. */
    desenho: escolhaSolucao(pinturaPistas).optional(),
    /** Momento 2: a resposta certa da pergunta e o porquê da outra. */
    resposta: escolhaSolucao(respostaPistas).optional(),
    /** Momento 2: a dica quando já há 3 cartões e nenhum contraexemplo. */
    dica: xshortText.optional(),
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()
type PistasConfig = z.infer<typeof pistasConfig>
type PistasPlay = z.infer<typeof pistasPlay>
type PistasSolution = z.infer<typeof pistasSolution>

export const AULA_CON_FORMA_NOME: Readonly<Record<FormaPistas, string>> = {
  triangulo: 'triângulo',
  quadrado: 'quadrado',
  circulo: 'círculo',
}
const FORMA_PLURAL: Readonly<Record<FormaPistas, string>> = {
  triangulo: 'triângulos',
  quadrado: 'quadrados',
  circulo: 'círculos',
}
/** O cartão quebra a regra: tem a forma dela e outra pintura. */
export const aulaConPistasQuebra = (regra: RegraPistas, cartao: CartaoPistas) =>
  cartao.forma === regra.forma && cartao.pintura !== regra.pintura
/** O contraexemplo da volta: outra forma, com a pintura da regra. */
export const aulaConPistasContra = (regra: RegraPistas, cartao: CartaoPistas) =>
  cartao.forma !== regra.forma && cartao.pintura === regra.pintura
/**
 * Momento 1 com o cartão de OUTRA forma que a da regra (o Realizador 46, revisão de 22/12/2026): a
 * regra não fala dele, e a conclusão certa é “não dá para saber”; não há registro (“É …, então é
 * ☐”). Só por acréscimo: com o cartão da forma da regra (todas as outras faixas), nada muda.
 */
export const aulaConPistasFora = (config: Readonly<{ regra: RegraPistas; cartao?: FormaPistas }>) =>
  config.cartao !== undefined && config.cartao !== config.regra.forma
/** O porquê de cada linha da tabela (✓ respeita, ✗ quebra), como no protótipo. */
export function aulaConPistasPorque(regra: RegraPistas, cartao: CartaoPistas): string {
  const forma = AULA_CON_FORMA_NOME[regra.forma]
  if (aulaConPistasQuebra(regra, cartao)) return `Quebra a regra: todo ${forma} é ${regra.pintura}.`
  if (cartao.forma === regra.forma) return `Respeita a regra: é ${forma} e ${regra.pintura}.`
  if (cartao.pintura === regra.pintura)
    return `Respeita a regra, é ${regra.pintura} e não é ${forma}.`
  return `Respeita a regra: ela só fala de ${FORMA_PLURAL[regra.forma]}.`
}
/** O passo do plano no momento 2: montar, conferir a regra (sem contraexemplo), responder. */
export function aulaConPistasPassoM2(config: PistasConfig, play: PistasPlay): number {
  if (!play.cartoes.length) return 0
  return play.cartoes.some((c) => aulaConPistasContra(config.regra, c)) ? 2 : 1
}

/** A escolha certa, ou o porquê da errada (com as marcas). */
function confereEscolha(
  escolha: Readonly<{ certa: string; erros: readonly Readonly<{ valor: string; fala: string }>[] }>,
  valor: string,
  resumo: string,
  marcas: readonly string[],
): FaiscaGameEvaluation | null {
  if (valor === escolha.certa) return null
  const fala = escolha.erros.find((erro) => erro.valor === valor)?.fala ?? 'Olhe a regra de novo.'
  return xnotYet(fala, resumo, marcas)
}

/**
 * A resposta final do momento 2, com um contraexemplo na tabela: o porquê do Sim / Não errado, ou,
 * com a resposta por razão do Inventor, o brinquedo pronto (os cartões de razão vêm do kit).
 */
function pistasResposta(
  config: PistasConfig,
  solution: PistasSolution,
  play: PistasPlay,
  resumo: string,
): FaiscaGameEvaluation | null {
  if (config.respostaPorRazao) return xok(solution.explanation, resumo)
  if (!solution.resposta || play.resposta === null) return null
  return confereEscolha(solution.resposta, play.resposta, resumo, [
    'etapa-3',
    `resposta-${play.resposta}`,
    'contraexemplo',
  ])
}

function pistasJogo(
  config: PistasConfig,
  solution: PistasSolution,
  play: PistasPlay,
): FaiscaGameEvaluation {
  const falas = solution.falas
  if (config.momento === 1) {
    const resumo = `Conclusão ${play.conclusao ?? '_'}; desenho ${play.desenho ?? '_'}.`
    if (!play.leu) return xnotYet(falas[0] ?? 'Leia a regra.', resumo, ['etapa-1'])
    if (!play.olhou) return xnotYet(falas[1] ?? 'Olhe o cartão.', resumo, ['etapa-2'])
    if (play.conclusao === null) return xnotYet(falas[2] ?? 'Como ele é?', resumo, ['etapa-3'])
    const conclusao =
      solution.conclusao &&
      confereEscolha(solution.conclusao, play.conclusao, resumo, [
        'etapa-3',
        `conclusao-${play.conclusao}`,
      ])
    if (conclusao) return conclusao
    if (aulaConPistasFora(config)) return xok(solution.explanation, resumo)
    if (play.desenho === null)
      return xnotYet(falas[3] ?? 'Complete o registro.', resumo, ['etapa-4'])
    const desenho =
      solution.desenho &&
      confereEscolha(solution.desenho, play.desenho, resumo, [
        'etapa-4',
        'lacuna',
        `desenho-${play.desenho}`,
      ])
    return desenho || xok(solution.explanation, resumo)
  }
  const resumo = `${play.cartoes.length} cartões; resposta ${play.resposta ?? '_'}.`
  const ultimo = play.cartoes.at(-1)
  if (!ultimo) return xnotYet(falas[0] ?? 'Monte cartões.', resumo, ['etapa-1'])
  const contras = play.cartoes.filter((c) => aulaConPistasContra(config.regra, c))
  const porque = aulaConPistasPorque(config.regra, ultimo)
  const linha = `cartao-${play.cartoes.length - 1}`
  if (!contras.length) {
    const fala = play.cartoes.length >= 3 && solution.dica ? `${porque} ${solution.dica}` : porque
    return xnotYet(fala, resumo, ['etapa-2', linha])
  }
  const resposta = pistasResposta(config, solution, play, resumo)
  if (resposta) return resposta
  if (play.resposta === null) {
    const primeiro = contras.length === 1 && contras[0] === ultimo
    return xnotYet(primeiro ? `${porque} ${falas[1] ?? ''}`.trim() : porque, resumo, [
      'etapa-3',
      linha,
    ])
  }
  return xok(solution.explanation, resumo)
}

const pistas = defineExplorador(
  { config: pistasConfig, play: pistasPlay, solution: pistasSolution },
  {
    label: 'Aula 12 · Pistas e contraexemplo',
    guide: {
      skill: 'Tirar uma conclusão certa de uma regra e achar um contraexemplo para a volta',
      home: 'Combinem uma regra, como “todo dia de chuva levo guarda-chuva”. Se chove, o que dá para concluir? E se levo guarda-chuva, choveu com certeza? Procurem um caso que mostre que não.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.momento === 1 && !config.cartao) return [['cartao'], 'O momento 1 tem o cartão.']
      if (config.momento === 2 && config.cartao) return [['cartao'], 'O momento 2 é a fábrica.']
      if (config.respostaPorRazao && config.momento !== 2)
        return [['respostaPorRazao'], 'A resposta por razão é do momento 2.']
      if (
        config.respostaPorRazao &&
        !config.porque &&
        !config.revisao &&
        !config.fronteira &&
        !config.situacao
      )
        return [
          ['respostaPorRazao'],
          'A resposta por razão vem com os cartões do porquê, a revisão, a fronteira ou a situação.',
        ]
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (config.momento === 1 && aulaConPistasFora(config)) {
        if (!solution.conclusao || solution.desenho || solution.resposta || solution.dica)
          return 'Com o cartão de outra forma, o momento 1 confere só a conclusão.'
        if (solution.conclusao.certa !== 'nao')
          return 'A regra não fala do cartão de outra forma: não dá para saber a pintura.'
        return falasIssue(solution.falas, 3)
      }
      if (config.momento === 1) {
        if (!solution.conclusao || !solution.desenho || solution.resposta || solution.dica)
          return 'O momento 1 confere a conclusão e o desenho.'
        if (
          solution.conclusao.certa !== config.regra.pintura ||
          solution.desenho.certa !== config.regra.pintura
        )
          return 'A regra garante a pintura do cartão.'
        return falasIssue(solution.falas, 4)
      }
      if (solution.conclusao || solution.desenho) return 'O momento 2 confere a resposta.'
      if (config.respostaPorRazao) {
        if (solution.resposta) return 'Com a resposta por razão, não há Sim / Não.'
        return falasIssue(solution.falas, 1)
      }
      if (!solution.resposta) return 'O momento 2 confere a resposta.'
      if (solution.resposta.certa !== 'nao') return 'A volta da regra não vale: a resposta é não.'
      return falasIssue(solution.falas, 2)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_pistas',
      leu: false,
      olhou: false,
      conclusao: null,
      desenho: null,
      cartoes: [],
      resposta: null,
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (config.momento === 1) {
        if (play.cartoes.length || play.resposta !== null) return 'O momento 1 não tem a fábrica.'
        if (play.olhou && !play.leu) return 'Primeiro a regra.'
        if (play.conclusao !== null && !play.olhou) return 'Primeiro olhe o cartão.'
        if (play.desenho !== null && play.conclusao === null) return 'Primeiro conclua.'
        if (play.desenho !== null && aulaConPistasFora(config))
          return 'Com o cartão de outra forma, não há registro.'
        return null
      }
      if (play.leu || play.olhou || play.conclusao !== null || play.desenho !== null)
        return 'O momento 2 é a fábrica.'
      if (play.resposta !== null && config.respostaPorRazao)
        return 'A resposta vem pelos cartões de razão.'
      if (play.resposta !== null && !play.cartoes.some((c) => aulaConPistasContra(config.regra, c)))
        return 'Primeiro um cartão que responda.'
      return null
    },
    answered: (_config, play) =>
      play.leu || play.cartoes.length > 0 || play.conclusao !== null || play.resposta !== null,
    evaluate: (config, solution, play) =>
      kAvalia(config, solution, play, pistasJogo(config, solution, play)),
    hasCheckButton: () => false,
    // Cada passo do momento 1, cada cartão novo e a resposta decidem.
    decides(_config, before, after) {
      if (kEscolheuPorque(before, after)) return true
      if ((after.leu && !before.leu) || (after.olhou && !before.olhou)) return true
      if (mudou(before.conclusao, after.conclusao) || mudou(before.desenho, after.desenho))
        return true
      if (after.cartoes.length > before.cartoes.length) return true
      return mudou(before.resposta, after.resposta)
    },
  },
)

// ── C13 · Por cento de quê? ─────────────────────────────────────────────────────────────────
/**
 * Uma barra de 100 partes (10 colunas de 10%) com “100% = `base`” e 3 lugares de coluna nova à
 * direita. Aumentar `aumento`%: tocar nas colunas novas (tocar de novo tira). “Nova barra”: a
 * barra se redesenha inteira como os 100% do novo valor, em quartos; tocar num quarto o tira
 * (25%, `desconto`). Momento 1 (4 lacunas): “20% de 200 = ☐☐”, “200 + 40 = ☐☐☐” antes da nova
 * barra, “25% de 240 = ☐☐” e “240 − 60 = ☐☐☐” depois. Momento 2 (1 lacuna): só o resultado.
 */
const porcentoConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_porcento'),
    momento,
    /** O total: os 100% da barra. */
    base: xint(10, 990),
    /** Quanto aumenta, em %: cada coluna nova é 10%. */
    aumento: z.union([z.literal(10), z.literal(20), z.literal(30)]),
    /** Quanto tira do novo valor, em %: um quarto da barra. */
    desconto: z.literal(25),
    /** As lacunas: 4 (as contas do meio e o resultado) ou 1 (só o resultado). */
    lacunas: lacunasConfig,
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const porcentoPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_porcento'),
    /** Quantas colunas novas (cada uma, 10%). */
    novas: xint(0, 3),
    /** Tocou em “Nova barra”: os 100% agora são o novo valor. */
    nova: z.boolean(),
    /** O quarto tirado da barra nova (0 a 3), ou ainda nenhum. */
    tirado: xint(0, 3).nullable(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const porcentoSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_porcento'),
    registro: kregistroSolucao,
    /** As falas dos passos (aumentar, cada lacuna, a nova barra, tirar um quarto), na ordem. */
    falas: falasPassos,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()
type PorcentoConfig = z.infer<typeof porcentoConfig>
type PorcentoPlay = z.infer<typeof porcentoPlay>

/** O valor depois do aumento (os 100% da barra nova). */
export const aulaConPorcentoNovo = (config: PorcentoConfig) =>
  (config.base * (100 + config.aumento)) / 100
/** O resultado: o novo valor menos o quarto. */
export const aulaConPorcentoFim = (config: PorcentoConfig) =>
  (aulaConPorcentoNovo(config) * (100 - config.desconto)) / 100
/** As contas do registro completo, na ordem das 4 lacunas (ou só o resultado). */
function porcentoCertos(config: PorcentoConfig): number[] {
  const novo = aulaConPorcentoNovo(config)
  const fim = aulaConPorcentoFim(config)
  if (config.lacunas.length === 1) return [fim]
  return [(config.base * config.aumento) / 100, novo, novo - fim, fim]
}
/** Onde fica o passo “Nova barra” (o 2º do plano). */
const porcentoNova = (config: PorcentoConfig) => (config.lacunas.length === 1 ? 1 : 3)
/** Os passos: aumentar, (as 2 contas), nova barra, tirar um quarto, (as 2 contas | o resultado). */
export function aulaConPorcentoPassos(config: PorcentoConfig, play: PorcentoPlay): K3Passo[] {
  const lacuna = (indice: number): K3Passo => ({ tipo: 'lacuna', indice })
  const aumentou: K3Passo = { tipo: 'acao', feito: play.novas * 10 >= config.aumento }
  const nova: K3Passo = { tipo: 'acao', feito: play.nova }
  const tirou: K3Passo = { tipo: 'acao', feito: play.tirado !== null }
  if (config.lacunas.length === 1) return [aumentou, nova, tirou, lacuna(0)]
  return [aumentou, lacuna(0), lacuna(1), nova, tirou, lacuna(2), lacuna(3)]
}
/** O passo do plano (aumentar · nova base · tirar 25%) pelo passo atual do momento. */
export function aulaConPorcentoPlano(config: PorcentoConfig, atual: number): number {
  const nova = porcentoNova(config)
  if (atual < nova) return 0
  return atual === nova ? 1 : 2
}

const porcento = defineExplorador(
  { config: porcentoConfig, play: porcentoPlay, solution: porcentoSolution },
  {
    label: 'Aula 13 · Por cento de quê?',
    guide: {
      skill: 'Calcular porcentagens sucessivas, cada uma sobre a sua base',
      home: 'Desenhem uma barra de 10 quadradinhos para 200 reais: cada um vale 20. Aumentem 20% (2 quadradinhos) e redesenhem a barra para o novo valor. Tirem um quarto dela: quanto sobra?',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (config.lacunas.length !== 1 && config.lacunas.length !== 4)
        return [['lacunas'], 'O registro tem as 4 contas ou só o resultado.']
      const novo = aulaConPorcentoNovo(config)
      if (!Number.isInteger((config.base * config.aumento) / 100) || !Number.isInteger(novo / 4))
        return [['base'], 'As contas dão números inteiros.']
      if (cabeIssue(porcentoCertos(config), config.lacunas))
        return [['lacunas'], 'O número certo cabe na lacuna.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const certos = certosIssue(solution.registro, porcentoCertos(config))
      if (certos) return certos
      return falasIssue(solution.falas, config.lacunas.length === 1 ? 4 : 7)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_porcento',
      novas: 0,
      nova: false,
      tirado: null,
      registro: config.lacunas.map(() => null),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.novas * 10 > config.aumento) return 'Colunas novas demais.'
      return (
        algarismosIssue(play.registro, config.lacunas) ??
        k3OrdemIssue(aulaConPorcentoPassos(config, play), play.registro)
      )
    },
    answered: (_config, play) =>
      play.novas > 0 || play.nova || play.registro.some((valor) => valor !== null),
    evaluate(config, solution, play) {
      const resumo = `+${play.novas * 10}%; ${play.nova ? 'barra nova' : 'barra antiga'}; ${resumoRegistro(play.registro)}.`
      const jogo =
        k3Confere(
          aulaConPorcentoPassos(config, play),
          solution.falas,
          solution.registro,
          play.registro,
          resumo,
        ) ?? xok(solution.explanation, resumo)
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // O aumento completo, a nova barra, o quarto tirado e o número digitado decidem.
    decides(config, before, after) {
      if (kEscolheuPorque(before, after) || kDigitou(before.registro, after.registro)) return true
      if (after.novas * 10 >= config.aumento && before.novas * 10 < config.aumento) return true
      if (after.nova && !before.nova) return true
      return mudou(before.tirado, after.tirado)
    },
  },
)

// ── C14 · A escala do mapa ──────────────────────────────────────────────────────────────────
/**
 * Um mapa (praça, rua, escola) com um segmento de `cm` cm e uma régua. Arrastar a régua (ou tocar
 * nela) até o começo do segmento; “Quanto mede no mapa?” nas `cartas`; tocar em cada cm do
 * segmento (cada um vira “2000 cm”, o contador soma); o registro. Momento 1 (2 lacunas):
 * “3 × 2000 = ☐☐☐☐ cm” e “6000 cm = ☐☐ m”. Momento 2 (1 lacuna): só os metros.
 */
const escalaConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_escala'),
    momento,
    /** 1 : `escala` (1 cm no mapa = `escala` cm de verdade). */
    escala: xint(100, 10_000),
    /** O segmento do mapa, em cm (a régua vai de 0 a 5). */
    cm: xint(1, 5),
    /** As cartas de “Quanto mede no mapa?”. */
    cartas: xoptions,
    /** As lacunas: 2 (os centímetros e os metros) ou 1 (só os metros). */
    lacunas: lacunasConfig,
    /** Os números de mil em diante com o ponto (“2.000 cm”), como as 45 aulas do Construtor escrevem. */
    ponto: z.literal(true).optional(),
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const escalaPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_escala'),
    /** A régua está encaixada no começo do segmento. */
    regua: z.boolean(),
    /** A carta de “Quanto mede no mapa?”. */
    medida: xint(0, 999).nullable(),
    /** Os cm do segmento já tocados (cada um vale `escala` cm de verdade). */
    tocados: z
      .array(xint(0, 4))
      .max(5)
      .refine((itens) => new Set(itens).size === itens.length)
      .readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const escalaSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_escala'),
    /** A carta certa e o porquê das erradas. */
    medida: klacunaSolucao,
    registro: kregistroSolucao,
    /** As falas dos passos (a régua, a carta, tocar os cm, cada lacuna), na ordem. */
    falas: falasPassos,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()
type EscalaConfig = z.infer<typeof escalaConfig>
type EscalaPlay = z.infer<typeof escalaPlay>

/** Quantos cm de verdade o segmento representa. */
export const aulaConEscalaCm = (config: EscalaConfig) => config.cm * config.escala
function escalaCertos(config: EscalaConfig): number[] {
  const cm = aulaConEscalaCm(config)
  return config.lacunas.length === 1 ? [cm / 100] : [cm, cm / 100]
}
/** Os passos: a régua, a medida, tocar os cm e as lacunas. */
export function aulaConEscalaPassos(config: EscalaConfig, play: EscalaPlay): K3Passo[] {
  return [
    { tipo: 'acao', feito: play.regua },
    { tipo: 'acao', feito: play.medida !== null },
    { tipo: 'acao', feito: play.tocados.length >= config.cm },
    ...config.lacunas.map((_, indice) => ({ tipo: 'lacuna' as const, indice })),
  ]
}
/** O passo do plano: medir (régua e carta), cada cm vale…, passar a metros (a última lacuna). */
export function aulaConEscalaPlano(config: EscalaConfig, atual: number): number {
  if (atual < 2) return 0
  return atual >= 2 + config.lacunas.length ? 2 : 1
}

const escala = defineExplorador(
  { config: escalaConfig, play: escalaPlay, solution: escalaSolution },
  {
    label: 'Aula 14 · A escala do mapa',
    guide: {
      skill: 'Usar a escala de um mapa e passar de centímetros a metros',
      home: 'Num mapa com escala 1 : 2000, meçam com a régua um caminho de 3 cm. Cada cm vale 2000 cm de verdade: 6000 cm. Como 100 cm são 1 m, são 60 m.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      if (!config.cartas.includes(config.cm))
        return [['cartas'], 'A medida do segmento precisa estar nas cartas.']
      if (config.escala % 100) return [['escala'], 'A escala dá metros inteiros.']
      if (config.lacunas.length !== 1 && config.lacunas.length !== 2)
        return [['lacunas'], 'O registro tem os centímetros e os metros, ou só os metros.']
      if (cabeIssue(escalaCertos(config), config.lacunas))
        return [['lacunas'], 'O número certo cabe na lacuna.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      if (solution.medida.certo !== config.cm) return 'A carta certa é a medida do segmento.'
      if (solution.medida.erros?.some((erro) => !config.cartas.includes(erro.valor)))
        return 'Os porquês são das cartas erradas.'
      const certos = certosIssue(solution.registro, escalaCertos(config))
      if (certos) return certos
      return falasIssue(solution.falas, 3 + config.lacunas.length)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_escala',
      regua: false,
      medida: null,
      tocados: [],
      registro: config.lacunas.map(() => null),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.medida !== null && !config.cartas.includes(play.medida)) return 'Carta desconhecida.'
      if (play.tocados.some((k) => k >= config.cm)) return 'Esse cm não é do segmento.'
      if (play.tocados.length && play.medida === null) return 'Primeiro meça.'
      return (
        algarismosIssue(play.registro, config.lacunas) ??
        k3OrdemIssue(aulaConEscalaPassos(config, play), play.registro)
      )
    },
    answered: (_config, play) => play.regua || play.medida !== null,
    evaluate(config, solution, play) {
      const resumo = `Régua ${play.regua ? 'no começo' : 'guardada'}; carta ${play.medida ?? '_'}; ${play.tocados.length} cm; ${resumoRegistro(play.registro)}.`
      let jogo: FaiscaGameEvaluation | null = null
      if (play.regua && play.medida !== null && play.medida !== solution.medida.certo) {
        const fala =
          solution.medida.erros?.find((erro) => erro.valor === play.medida)?.fala ??
          solution.medida.outro ??
          'Olhe na régua onde o segmento termina.'
        jogo = xnotYet(fala, resumo, ['etapa-2', 'carta', `carta-${play.medida}`])
      }
      jogo ??=
        k3Confere(
          aulaConEscalaPassos(config, play),
          solution.falas,
          solution.registro,
          play.registro,
          resumo,
        ) ?? xok(solution.explanation, resumo)
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A régua encaixada, a carta, o último cm e o número digitado decidem.
    decides(config, before, after) {
      if (kEscolheuPorque(before, after) || kDigitou(before.registro, after.registro)) return true
      if (after.regua && !before.regua) return true
      if (mudou(before.medida, after.medida)) return true
      return after.tocados.length >= config.cm && before.tocados.length < config.cm
    },
  },
)

// ── C15 · O pior caso ───────────────────────────────────────────────────────────────────────
/**
 * Base: o E13 do Explorador, momento 2 (`aula_exp_caixas`). `caixas` caixas abertas e um montinho
 * de `pecas` peças. O pior caso: pôr peças sem deixar mais que `limite` numa caixa; pôr a mais
 * numa caixa enquanto outra tem menos confere na hora (`caixa-N` treme, `espalhar` acende as que
 * têm menos). Com todas no limite, a próxima peça garante. Arrastar a peça, tocar na peça e na
 * caixa, ou só tocar na caixa (põe a primeira do montinho). Momento 1 (2 lacunas): “3 + 3 = ☐” no
 * pior caso e “6 + 1 = ☐” depois da peça que garante. Momento 2 (1 lacuna): só a quantidade.
 */
const caixasConfig = z
  .strictObject({
    mechanic: z.literal('aula_con_caixas'),
    momento,
    caixas: xint(2, 6),
    /** No pior caso, até quantas peças cada caixa fica sem garantir. */
    limite: xint(1, 4),
    /** Quantas peças há no montinho. */
    pecas: xint(3, 16),
    /** As lacunas: 2 (o pior caso e mais uma) ou 1 (só a quantidade que garante). */
    lacunas: lacunasConfig,
    ...KIT_CONFIG,
    card: card.optional(),
  })
  .readonly()
const caixasPlay = z
  .strictObject({
    mechanic: z.literal('aula_con_caixas'),
    /** As peças postas, na ordem: qual peça e em que caixa. */
    postas: z
      .array(z.strictObject({ peca: xint(0, 15), caixa: xint(0, 5) }).readonly())
      .max(16)
      .refine((itens) => new Set(itens.map((item) => item.peca)).size === itens.length)
      .readonly(),
    registro: kregistro,
    ...KIT_JOGADA,
  })
  .readonly()
const caixasSolution = z
  .strictObject({
    mechanic: z.literal('aula_con_caixas'),
    /** A fala do erro: pôs a mais numa caixa enquanto outra tinha menos. */
    espalhar: xshortText,
    registro: kregistroSolucao,
    /** As falas dos passos (o pior caso, a peça a mais, cada lacuna), na ordem. */
    falas: falasPassos,
    explanation: xexplanation,
    ...KIT_SOLUCAO,
    card: cardSolution.optional(),
  })
  .readonly()
type CaixasConfig = z.infer<typeof caixasConfig>
type CaixasPostas = z.infer<typeof caixasPlay>['postas']
type CaixasPlay = z.infer<typeof caixasPlay>

/** Quantas peças há em cada caixa. */
export function aulaConCaixasConta(config: CaixasConfig, postas: CaixasPostas): number[] {
  const conta = Array<number>(config.caixas).fill(0)
  for (const { caixa } of postas) conta[caixa] = (conta[caixa] ?? 0) + 1
  return conta
}
/** As caixas que passaram do limite enquanto outra ainda tem menos (o erro de não espalhar). */
export function aulaConCaixasCheias(config: CaixasConfig, postas: CaixasPostas): number[] {
  const conta = aulaConCaixasConta(config, postas)
  if (!conta.some((n) => n < config.limite)) return []
  return conta.flatMap((n, caixa) => (n > config.limite ? [caixa] : []))
}
/** O pior caso: todas as caixas no limite. */
export const aulaConCaixasPior = (config: CaixasConfig) => config.caixas * config.limite
function caixasCertos(config: CaixasConfig): number[] {
  const pior = aulaConCaixasPior(config)
  return config.lacunas.length === 1 ? [pior + 1] : [pior, pior + 1]
}
/** Os passos: o pior caso, (o registro dele), a peça que garante, a quantidade. */
export function aulaConCaixasPassos(config: CaixasConfig, play: CaixasPlay): K3Passo[] {
  const pior = aulaConCaixasPior(config)
  const total = play.postas.length
  const noPior: K3Passo = { tipo: 'acao', feito: total >= pior }
  const garantiu: K3Passo = { tipo: 'acao', feito: total > pior }
  if (config.lacunas.length === 1) return [noPior, garantiu, { tipo: 'lacuna', indice: 0 }]
  return [noPior, { tipo: 'lacuna', indice: 0 }, garantiu, { tipo: 'lacuna', indice: 1 }]
}

const caixas = defineExplorador(
  { config: caixasConfig, play: caixasPlay, solution: caixasSolution },
  {
    label: 'Aula 15 · O pior caso',
    guide: {
      skill: 'Garantir pelo pior caso (o princípio das gavetas) e registrar a conta',
      home: 'Com 2 potes e tampinhas: quantas garantem 4 num mesmo pote? Espalhem o máximo sem chegar a 4 (3 em cada, 6); a próxima faz 4. Depois tentem com 4 potes.',
    },
    configIssue(config) {
      const cartao = semCartao(config)
      if (cartao) return cartao
      const garante = aulaConCaixasPior(config) + 1
      if (garante > 16) return [['limite'], 'O pior caso cabe até 16 peças.']
      if (config.pecas < garante) return [['pecas'], 'O montinho tem peças para garantir.']
      if (config.lacunas.length !== 1 && config.lacunas.length !== 2)
        return [['lacunas'], 'O registro tem o pior caso e mais uma, ou só a quantidade.']
      if (cabeIssue(caixasCertos(config), config.lacunas))
        return [['lacunas'], 'O número certo cabe na lacuna.']
      return null
    },
    solutionIssue(config, solution) {
      const kit = kitIssue(config, solution)
      if (kit) return kit
      const certos = certosIssue(solution.registro, caixasCertos(config))
      if (certos) return certos
      return falasIssue(solution.falas, config.lacunas.length + 2)
    },
    initialPlay: (config) => ({
      mechanic: 'aula_con_caixas',
      postas: [],
      registro: config.lacunas.map(() => null),
      ...kitJogadaInicial(config),
    }),
    playIssue(config, play) {
      const kit = kitPlayIssue(config, play)
      if (kit) return kit
      if (play.postas.some(({ peca, caixa }) => peca >= config.pecas || caixa >= config.caixas))
        return 'Peça ou caixa desconhecida.'
      if (play.postas.length > aulaConCaixasPior(config) + 1)
        return 'Depois da peça que garante, não se põe mais.'
      if (aulaConCaixasCheias(config, play.postas.slice(0, -1)).length)
        return 'Só a última peça pode passar do limite.'
      return (
        algarismosIssue(play.registro, config.lacunas) ??
        k3OrdemIssue(aulaConCaixasPassos(config, play), play.registro)
      )
    },
    answered: (_config, play) => play.postas.length > 0,
    evaluate(config, solution, play) {
      const conta = aulaConCaixasConta(config, play.postas)
      const resumo = `${play.postas.length} peças: ${conta.join(', ')}; ${resumoRegistro(play.registro)}.`
      const cheias = aulaConCaixasCheias(config, play.postas)
      const jogo = cheias.length
        ? xnotYet(solution.espalhar, resumo, [
            ...cheias.map((caixa) => `caixa-${caixa}`),
            'espalhar',
          ])
        : (k3Confere(
            aulaConCaixasPassos(config, play),
            solution.falas,
            solution.registro,
            play.registro,
            resumo,
          ) ?? xok(solution.explanation, resumo))
      return kAvalia(config, solution, play, jogo)
    },
    hasCheckButton: () => false,
    // A peça que passa do limite cedo (o erro), a do pior caso, a que garante e o número decidem.
    decides(config, before, after) {
      if (kEscolheuPorque(before, after) || kDigitou(before.registro, after.registro)) return true
      if (after.postas.length <= before.postas.length) return false
      const pior = aulaConCaixasPior(config)
      return (
        aulaConCaixasCheias(config, after.postas).length > 0 ||
        after.postas.length === pior ||
        after.postas.length === pior + 1
      )
    },
  },
)

export const K3_MECHANICS = [
  'aula_con_mediana',
  'aula_con_pistas',
  'aula_con_porcento',
  'aula_con_escala',
  'aula_con_caixas',
] as const
export const K3_CONFIGS = [
  medianaConfig,
  pistasConfig,
  porcentoConfig,
  escalaConfig,
  caixasConfig,
] as const
export const K3_PLAYS = [medianaPlay, pistasPlay, porcentoPlay, escalaPlay, caixasPlay] as const
export const K3_SOLUTIONS = [
  medianaSolution,
  pistasSolution,
  porcentoSolution,
  escalaSolution,
  caixasSolution,
] as const
export const K3_LOGICA = {
  aula_con_mediana: mediana,
  aula_con_pistas: pistas,
  aula_con_porcento: porcento,
  aula_con_escala: escala,
  aula_con_caixas: caixas,
} as const
