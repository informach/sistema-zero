import { z } from 'zod'
import { card, cardSolution, type FaiscaCardOption } from '../comum'
import {
  defineExplorador,
  exploradorPrimeiroAPlaca,
  xconcordaCom,
  xconcordou,
  xescolheuPorque,
  xexplanation,
  xfalaCerta,
  xint,
  xnotYet,
  xok,
  xoptions,
  xplaca,
  xporque,
  xporqueAvalia,
  xporqueEscolha,
  xporqueIssue,
  xporqueSolucao,
  xshortText,
  xstage,
  xunique,
  xveredito,
} from './base'

/**
 * Explorador · Avançado · acampamento 4 (Garantir e operar): jogos V13–V16, como nos protótipos
 * do canvas “Matemática · Explorador · Avançado” (`V13-PiorCaso`, `V14-Pistas`, `V15-Resto`,
 * `V16-Unidade`). A ideia vale sempre: o contraexemplo (a placa com “Vale sempre” / “Não vale”), a
 * prova e o porquê em três cartões.
 *
 * - `piorcaso` (V13): R1 a criança faz o Azar e espalha 10 bolinhas em 5 caixas sem deixar 3
 *   juntas (derruba a frase do Dedé); a 11ª faz 3 e sobe o porquê. R2 “Encher o pior caso” e as
 *   cartas (19; depois 16, com 3 caixas). O brinquedo do cartão: 2 caixas, o Azar até a 9ª.
 * - `provar` (V14): R1 o quintal (5 animais, 14 patas; tocar troca galinha e cachorro) e, com as
 *   patas certas, a tabela de 0 a 5 cachorros, que prova que só um dá 14; o porquê. R2 os cartões
 *   virados e a frase da Debinha (“todo cartão triangular é listrado”): virar o triângulo liso
 *   derruba; o porquê. O brinquedo do cartão: as idades (o mais velho sempre com 4 a mais).
 * - `resto` (V15): R1 a conta do Dedé (“4 pratos de 3 e sobram 3. Pronto, terminei.”): as 3
 *   soltas viram o 5º prato, a carta “5 pratos, sobram 0” e o porquê. R2 grupos de 5: − e +
 *   mudam o total, “Guardar o resto” enche o álbum (0 a 4; o 5 riscado) e o porquê. O brinquedo do
 *   cartão: tocar num resto tenta formar um grupo de 6.
 * - `unidade` (V16): R1 a fita medida com pequenos (12) e com grandes (6): um grande vale 2
 *   pequenos (1ª etapa) e a outra fita de 10 grandes mede 20 pequenos. R2 as jarras e a frase da
 *   Debinha (“a jarra que leva mais medidas é sempre a maior”): despejar as 5 canecas em copinhos
 *   (15 contra 8) e o porquê. O brinquedo do cartão: a balança com pesos de 200 g.
 *
 * A 1ª etapa de uma rodada de duas etapas é conferida na tela com os dados públicos (as cartas e o
 * porquê delas ficam na config, em `primeira`); só a resposta final é privada. As listas do fim
 * ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 */

type Issue = [string[], string] | null
type Stage = z.infer<typeof xstage>

const soma = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

const numberAt = (options: readonly FaiscaCardOption[], value: number) => {
  const index = options.findIndex((option) => option.kind === 'numero' && option.value === value)
  return index < 0 ? null : index
}

/** O cartão só vai no brinquedo (R3), o brinquedo só existe com o cartão e as cartas são números. */
function cardIssue(
  stage: Stage,
  cartao: Readonly<{ options: readonly FaiscaCardOption[] }> | undefined,
): Issue {
  if (stage === 'brinquedo' && !cartao)
    return [['card'], 'O brinquedo do cartão precisa do cartão.']
  if (stage !== 'brinquedo' && cartao) return [['card'], 'O cartão só vai na rodada do brinquedo.']
  if (cartao?.options.some((option) => option.kind !== 'numero'))
    return [['card', 'options'], 'As alternativas deste jogo são números.']
  return null
}

/** O texto do porquê de uma carta errada (a fala do protótipo). */
const whyText = z.string().trim().min(1).max(300)
const whysUnicos = (items: readonly Readonly<{ value: number }>[]) =>
  xunique(items.map((item) => item.value))

function whysIssue(
  whys: readonly Readonly<{ value: number }>[] | undefined,
  options: readonly number[] | undefined,
  answer: number,
): string | null {
  if (!whys?.length) return null
  if (whys.some((item) => item.value === answer)) return 'A carta certa não leva porquê.'
  if (options && whys.some((item) => !options.includes(item.value)))
    return 'O porquê fala de uma carta que não está na mesa.'
  return null
}

/** A carta errada: o porquê e o que acende (`carta-N` sempre). */
function cartaErrada(
  whys: readonly Readonly<{ value: number; text: string; marca?: string }>[] | undefined,
  value: number,
  fallback: string,
  summary: string,
) {
  const why = whys?.find((item) => item.value === value)
  return xnotYet(why?.text ?? fallback, summary, [
    ...(why?.marca ? [why.marca] : []),
    `carta-${value}`,
  ])
}

const picked = (before: number | null | undefined, after: number | null | undefined) =>
  after != null && after !== before

// ── V13 O pior caso das caixas ───────────────────────────────────────────────────────────────

/** O que a carta errada do R2 acende: as bolinhas piscam (o pior caso) ou a fantasma em cada caixa. */
const PIORCASO_MARCAS = ['pisca', 'fantasma'] as const
const piorcasoWhys = z
  .array(
    z
      .strictObject({
        value: xint(0, 999),
        text: whyText,
        marca: z.enum(PIORCASO_MARCAS).optional(),
      })
      .readonly(),
  )
  .max(6)
  .refine(whysUnicos)
  .readonly()

const piorcasoConfig = z
  .strictObject({
    mechanic: z.literal('piorcaso'),
    stage: xstage,
    /** Quantas caixas (no R2, as da etapa final). */
    caixas: xint(2, 6),
    /** Garantir quantas numa mesma caixa (no R2, a etapa final). */
    quer: xint(2, 6),
    /** R1: a frase do Dedé (com o pior caso, que NÃO garante). */
    placa: xplaca.optional(),
    /** R1: o porquê depois da bolinha que garante. */
    porque: xporque.optional(),
    /** R2: a 1ª etapa (pública, conferida na tela): as caixas, o pedido, as cartas e os porquês. */
    primeira: z
      .strictObject({
        caixas: xint(2, 6),
        quer: xint(2, 6),
        options: xoptions,
        erros: piorcasoWhys,
      })
      .readonly()
      .optional(),
    /** R2: as cartas da etapa final. */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const piorcasoPlay = z
  .strictObject({
    mechanic: z.literal('piorcaso'),
    /** R1 e o brinquedo: as bolinhas em cada caixa. */
    caixas: z.array(xint(0, 9)).max(6).readonly(),
    /** R1: o que a criança disse da placa. */
    veredito: xveredito.optional(),
    /** R1: o porquê escolhido. */
    porque: xporqueEscolha.optional(),
    /** R2: quantas caixas já foram enchidas com o pior caso (a 1ª etapa). */
    cheias: xint(0, 6).optional(),
    /** R2: a carta da 1ª etapa. */
    primeira: xint(0, 999).nullable().optional(),
    /** R2: a carta da etapa final. */
    resposta: xint(0, 999).nullable().optional(),
  })
  .readonly()
const piorcasoSolution = z
  .strictObject({
    mechanic: z.literal('piorcaso'),
    /** R1: o porquê de “Vale sempre” (o Dedé errou). */
    agree: xshortText.optional(),
    porque: xporqueSolucao.optional(),
    /** R2: a resposta da etapa final e o porquê das cartas erradas. */
    resposta: xint(0, 999).optional(),
    whys: piorcasoWhys.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type PiorcasoConfig = z.infer<typeof piorcasoConfig>
type PiorcasoPlay = z.infer<typeof piorcasoPlay>

/** O pior caso: todas as caixas com uma a menos do que o pedido (nenhuma chega lá). */
export const piorcasoEspalha = (caixas: number, quer: number) => caixas * (quer - 1)
/** O pior caso mais um: a quantidade que garante. */
export const piorcasoGarante = (caixas: number, quer: number) => piorcasoEspalha(caixas, quer) + 1

/** R2: a carta certa da 1ª etapa (pública: a tela confere). */
export function piorcasoPrimeiraCerta(config: PiorcasoConfig): number | null {
  const primeira = config.primeira
  return primeira ? piorcasoGarante(primeira.caixas, primeira.quer) : null
}

/** R2: o porquê da carta da 1ª etapa (`null` = a certa ou ainda nada). */
export function piorcasoPrimeiraErro(
  config: PiorcasoConfig,
  carta: number | null | undefined,
): Readonly<{ text: string; marca?: (typeof PIORCASO_MARCAS)[number] }> | null {
  if (carta == null || carta === piorcasoPrimeiraCerta(config)) return null
  return (
    config.primeira?.erros.find((item) => item.value === carta) ?? {
      text: 'Encha cada caixa com uma a menos do que você quer.',
    }
  )
}

/** As caixas como o Azar deixa: até o pior caso, nenhuma chega ao pedido; depois, só uma. */
function piorcasoCaixasIssue(config: PiorcasoConfig, play: PiorcasoPlay): string | null {
  const caixas = play.caixas
  if (caixas.length !== config.caixas) return 'Uma conta para cada caixa.'
  const total = soma(caixas)
  const espalha = piorcasoEspalha(config.caixas, config.quer)
  if (config.stage === 'objeto' && total > espalha + 1) return 'Bolinhas demais.'
  if (caixas.some((n) => n > config.quer)) return 'Bolinhas demais numa caixa.'
  const cheias = caixas.filter((n) => n >= config.quer).length
  if (total <= espalha && cheias > 0) return `O Azar espalha: nenhuma caixa com ${config.quer}.`
  if (cheias > 1) return `Só uma caixa chega a ${config.quer}.`
  return null
}

const piorcaso = defineExplorador(
  { config: piorcasoConfig, play: piorcasoPlay, solution: piorcasoSolution },
  {
    label: 'O pior caso das caixas',
    guide: {
      skill: 'Gavetas: o pior caso mais um',
      home: 'Com meias de cores ou tampinhas em potes: quantas pôr para garantir 3 no mesmo pote?',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      if (config.stage === 'objeto') {
        if (!config.placa || !config.porque) return [['placa'], 'O R1 tem a placa e o porquê.']
        if (config.primeira || config.options) return [['options'], 'O R1 não tem cartas.']
        return null
      }
      if (config.placa || config.porque) return [['placa'], 'A placa e o porquê são do R1.']
      if (config.stage === 'desenho') {
        if (!config.primeira || !config.options)
          return [['primeira'], 'O R2 tem as duas etapas, com as cartas.']
        const certa = piorcasoPrimeiraCerta(config) ?? -1
        if (!config.primeira.options.includes(certa))
          return [['primeira', 'options'], 'A carta certa da 1ª etapa precisa estar na mesa.']
        const erro = whysIssue(config.primeira.erros, config.primeira.options, certa)
        return erro ? [['primeira', 'erros'], erro] : null
      }
      if (config.primeira || config.options)
        return [['options'], 'No brinquedo quem responde é o cartão.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'objeto')
        return solution.agree ? null : 'Falta o porquê de “Vale sempre”.'
      if (config.stage === 'brinquedo') return null
      const certa = piorcasoGarante(config.caixas, config.quer)
      if (solution.resposta !== certa) return 'A resposta não é a do pior caso mais um.'
      if (!config.options?.includes(certa)) return 'A resposta precisa estar nas cartas.'
      return whysIssue(solution.whys, config.options, certa)
    },
    cardExpected: (config, options) =>
      numberAt(options, piorcasoGarante(config.caixas, config.quer)),
    initialPlay(config) {
      if (config.stage === 'desenho')
        return { mechanic: 'piorcaso', caixas: [], cheias: 0, primeira: null, resposta: null }
      const caixas = Array.from({ length: config.caixas }, () => 0)
      if (config.stage === 'brinquedo') return { mechanic: 'piorcaso', caixas }
      return { mechanic: 'piorcaso', caixas, veredito: null, porque: null }
    },
    playIssue(config, play) {
      if (config.stage === 'desenho') {
        if (play.caixas.length) return 'O R2 não põe bolinhas.'
        if ((play.cheias ?? 0) > (config.primeira?.caixas ?? 0)) return 'Caixas demais.'
        if (play.primeira != null && !config.primeira?.options.includes(play.primeira))
          return 'Essa carta não está na mesa.'
        if (play.resposta != null && !config.options?.includes(play.resposta))
          return 'Essa carta não está na mesa.'
        return null
      }
      const issue = piorcasoCaixasIssue(config, play)
      if (issue) return issue
      if (config.stage === 'objeto' && play.veredito == null && soma(play.caixas) > 0)
        return 'Primeiro a placa.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return play.veredito != null
      if (config.stage === 'desenho') return (play.cheias ?? 0) > 0 || play.primeira != null
      return soma(play.caixas) > 0
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return play.caixas.some((n) => n >= config.quer)
          ? xok(solution.explanation, `Caixas ${play.caixas.join(', ')}.`)
          : xnotYet('Toque nas caixas: uma bolinha por vez.', `Caixas ${play.caixas.join(', ')}.`)
      if (config.stage === 'objeto') {
        const total = soma(play.caixas)
        const espalha = piorcasoEspalha(config.caixas, config.quer)
        const summary = `Caixas ${play.caixas.join(', ')}.`
        if (play.veredito == null)
          return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
        if (total < espalha)
          return play.veredito === 'certo'
            ? xnotYet(solution.agree ?? 'Será? Teste no material.', 'Concordou com a placa.')
            : xnotYet(
                `Use as ${espalha} bolinhas do monte, sem deixar ${config.quer} numa caixa.`,
                summary,
              )
        if (total === espalha)
          return xnotYet(`Ponha a ${espalha + 1}ª em qualquer caixa.`, summary, ['monte'])
        return xporqueAvalia(
          config,
          solution,
          play.porque,
          xok(solution.explanation, `${summary} O pior caso mais um.`),
        )
      }
      const primeira = config.primeira
      const cheias = play.cheias ?? 0
      if (primeira && cheias < primeira.caixas)
        return xnotYet('Toque em Encher o pior caso.', `Encheu ${cheias}.`)
      if (play.primeira == null) return xnotYet('Escolha nas cartas.', 'Sem carta.')
      const erro = piorcasoPrimeiraErro(config, play.primeira)
      if (erro)
        return xnotYet(erro.text, `1ª etapa: carta ${play.primeira}.`, [
          ...(erro.marca ? [erro.marca] : []),
          `carta-${play.primeira}`,
        ])
      const resposta = play.resposta ?? null
      if (resposta === null) return xnotYet('Escolha nas cartas.', '1ª etapa certa; sem carta.')
      if (resposta === solution.resposta) return xok(solution.explanation, `Carta ${resposta}.`)
      return cartaErrada(
        solution.whys,
        resposta,
        'Encha cada caixa com uma a menos do que você quer.',
        `Carta ${resposta}.`,
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto') {
        const espalha = piorcasoEspalha(config.caixas, config.quer)
        return (
          xconcordou(before, after) ||
          (soma(before.caixas) === espalha && soma(after.caixas) === espalha + 1) ||
          xescolheuPorque(before, after)
        )
      }
      return config.stage === 'desenho' && picked(before.resposta, after.resposta)
    },
  },
)

// ── V14 Pistas que se provam ─────────────────────────────────────────────────────────────────

export const PROVAR_FORMAS = ['triangulo', 'circulo'] as const
export type ProvarForma = (typeof PROVAR_FORMAS)[number]
/** Os nomes que o Zappy fala. */
export const PROVAR_FORMA_NOME: Readonly<Record<ProvarForma, Readonly<{ um: string; v: string }>>> =
  {
    triangulo: { um: 'triângulo', v: 'triângulos' },
    circulo: { um: 'círculo', v: 'círculos' },
  }

const provarCartao = z
  .strictObject({ forma: z.enum(PROVAR_FORMAS), listrado: z.boolean() })
  .readonly()
const provarConfig = z
  .strictObject({
    mechanic: z.literal('provar'),
    stage: xstage,
    /** R1: quantos animais no quintal e quantas patas ao todo. */
    animais: xint(2, 8).optional(),
    patas: xint(4, 40).optional(),
    /** R2: a frase geral (“todo cartão triangular é listrado”) e os cartões virados. */
    placa: xplaca.optional(),
    regra: provarCartao.optional(),
    cartoes: z.array(provarCartao).min(4).max(8).readonly().optional(),
    /** R1 e R2: o porquê depois do acerto. */
    porque: xporque.optional(),
    /** O brinquedo das idades: juntos e quanto o mais velho tem a mais. */
    total: xint(2, 40).optional(),
    diferenca: xint(1, 20).optional(),
    card: card.optional(),
  })
  .readonly()
const provarPlay = z
  .strictObject({
    mechanic: z.literal('provar'),
    /** R1: cada lugar do quintal é cachorro (`true`) ou galinha. */
    caes: z.array(z.boolean()).max(8).readonly().optional(),
    /** R1: as linhas da tabela (0, 1, 2… cachorros) que a criança já abriu. */
    visto: z.array(z.boolean()).max(9).readonly().optional(),
    /** R2: o que a criança disse da placa e os cartões que virou (na ordem). */
    veredito: xveredito.optional(),
    virados: z.array(xint(0, 7)).max(8).refine(xunique).readonly().optional(),
    /** R1 e R2: o porquê escolhido. */
    porque: xporqueEscolha.optional(),
    /** O brinquedo: a idade do mais novo. */
    novo: xint(0, 40).optional(),
  })
  .readonly()
const provarSolution = z
  .strictObject({
    mechanic: z.literal('provar'),
    /** R2: o porquê de “Vale sempre” (a Debinha errou). */
    agree: xshortText.optional(),
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type ProvarConfig = z.infer<typeof provarConfig>
type ProvarPlay = z.infer<typeof provarPlay>

/** R1: as patas do quintal (cachorro 4, galinha 2). */
export const provarPatas = (caes: readonly boolean[]) =>
  caes.reduce((total, cao) => total + (cao ? 4 : 2), 0)
/** R1: quantos cachorros dão as patas pedidas (público: está no enunciado). */
export const provarCachorros = (config: ProvarConfig) =>
  ((config.patas ?? 0) - 2 * (config.animais ?? 0)) / 2
/** R2: o cartão derruba a frase (tem a forma da regra, mas não o listrado dela). */
export const provarDerruba = (config: ProvarConfig, indice: number) => {
  const cartao = config.cartoes?.[indice]
  const regra = config.regra
  return Boolean(
    cartao && regra && cartao.forma === regra.forma && cartao.listrado !== regra.listrado,
  )
}
const provarAchou = (config: ProvarConfig, play: ProvarPlay) =>
  (play.virados ?? []).some((indice) => provarDerruba(config, indice))
/** O brinquedo: a idade do mais novo que fecha as duas pistas. */
export const provarNovo = (config: ProvarConfig) =>
  ((config.total ?? 0) - (config.diferenca ?? 0)) / 2
/** O brinquedo: até onde vai o mais novo (a barra dos dois juntos cabe). */
export const provarNovoMax = (config: ProvarConfig) => Math.floor((config.total ?? 0) / 2)

const tabelaCheia = (config: ProvarConfig, play: ProvarPlay) => {
  const visto = play.visto ?? []
  return visto.length === (config.animais ?? 0) + 1 && visto.every(Boolean)
}

const provar = defineExplorador(
  { config: provarConfig, play: provarPlay, solution: provarSolution },
  {
    label: 'Pistas que se provam',
    guide: {
      skill: 'Tentar com organização e negar o “todo”',
      home: 'Desenhe três pessoas, uma sem óculos. Isso basta para refutar a frase “todas usam óculos”?',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      if (config.stage === 'objeto') {
        const { animais, patas } = config
        if (!animais || !patas || !config.porque)
          return [['animais'], 'O quintal precisa dos animais, das patas e do porquê.']
        if (patas % 2 || patas <= 2 * animais || patas >= 4 * animais)
          return [['patas'], 'As patas precisam dar galinhas e cachorros.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.placa || !config.regra || !config.cartoes || !config.porque)
          return [['cartoes'], 'A mesa precisa da placa, da regra, dos cartões e do porquê.']
        if (!config.cartoes.some((_, i) => provarDerruba(config, i)))
          return [['cartoes'], 'Algum cartão precisa derrubar a frase.']
        return null
      }
      if (!config.total || !config.diferenca)
        return [['total'], 'O brinquedo precisa do total e da diferença.']
      if (config.total <= config.diferenca || (config.total - config.diferenca) % 2)
        return [['diferenca'], 'As idades precisam fechar.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'desenho' && !solution.agree) return 'Falta o porquê de “Vale sempre”.'
      return null
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo' ? numberAt(options, provarNovo(config)) : null,
    initialPlay(config) {
      if (config.stage === 'objeto') {
        const n = config.animais ?? 0
        return {
          mechanic: 'provar',
          caes: Array.from({ length: n }, () => false),
          visto: Array.from({ length: n + 1 }, () => false),
          porque: null,
        }
      }
      if (config.stage === 'desenho')
        return { mechanic: 'provar', veredito: null, virados: [], porque: null }
      return { mechanic: 'provar', novo: 1 }
    },
    playIssue(config, play) {
      if (config.stage === 'objeto') {
        const n = config.animais ?? 0
        if ((play.caes ?? []).length !== n || (play.visto ?? []).length !== n + 1)
          return 'Um lugar para cada animal e uma linha para cada quantidade.'
        if ((play.visto ?? []).some(Boolean) && provarPatas(play.caes ?? []) !== config.patas)
          return 'A tabela só abre com as patas certas.'
        return null
      }
      if (config.stage === 'desenho') {
        const virados = play.virados ?? []
        if (virados.some((i) => i >= (config.cartoes?.length ?? 0))) return 'Cartão desconhecido.'
        if (play.veredito == null && virados.length) return 'Primeiro a placa.'
        return null
      }
      return (play.novo ?? 0) > provarNovoMax(config) ? 'O mais novo passou do limite.' : null
    },
    answered(config, play) {
      if (config.stage === 'objeto')
        return (play.caes ?? []).some(Boolean) || (play.visto ?? []).some(Boolean)
      if (config.stage === 'desenho') return play.veredito != null
      return (play.novo ?? 1) !== 1
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo') {
        const novo = play.novo ?? 0
        const juntos = 2 * novo + (config.diferenca ?? 0)
        return juntos === config.total
          ? xok(solution.explanation, `Mais novo ${novo}.`)
          : xnotYet(`Juntos dão ${juntos}. Precisa dar ${config.total}.`, `Mais novo ${novo}.`)
      }
      if (config.stage === 'objeto') {
        const p = provarPatas(play.caes ?? [])
        const alvo = config.patas ?? 0
        const summary = `${p} patas.`
        if (p < alvo)
          return xnotYet(
            `Assim são ${p} patas. Troque uma galinha por cachorro: +2 patas.`,
            summary,
            ['patas'],
          )
        if (p > alvo)
          return xnotYet(
            `Assim são ${p} patas. Troque um cachorro por galinha: −2 patas.`,
            summary,
            ['patas'],
          )
        if (!tabelaCheia(config, play)) {
          if ((play.visto ?? []).some(Boolean))
            return xnotYet('Toque em cada número de patas da tabela.', summary, ['tabela'])
          const c = provarCachorros(config)
          const g = (config.animais ?? 0) - c
          return xnotYet(
            `Isso: ${c} ${c === 1 ? 'cachorro' : 'cachorros'} e ${g} ${g === 1 ? 'galinha' : 'galinhas'} dão ${alvo}. Só esse dá ${alvo}? Toque em cada número de patas.`,
            summary,
            ['tabela'],
          )
        }
        return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary))
      }
      if (play.veredito == null)
        return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
      if (!provarAchou(config, play)) {
        if (play.veredito === 'certo' && !(play.virados ?? []).length)
          return xnotYet(solution.agree ?? 'Será? Teste no material.', 'Concordou com a placa.')
        const forma = PROVAR_FORMA_NOME[config.regra?.forma ?? 'triangulo']
        return xnotYet(
          `Vire os cartões. Procure um ${forma.um} que não é ${config.regra?.listrado === false ? 'liso' : 'listrado'}.`,
          'Ainda não achou o caso.',
        )
      }
      return xporqueAvalia(
        config,
        solution,
        play.porque,
        xok(solution.explanation, 'Achou o caso que derruba.'),
      )
    },
    hasCheckButton: (config) => config.stage === 'objeto',
    decides(config, before, after) {
      if (xescolheuPorque(before, after)) return true
      if (config.stage === 'objeto')
        return !tabelaCheia(config, before) && tabelaCheia(config, after)
      if (config.stage === 'desenho')
        return (
          xconcordou(before, after) || (!provarAchou(config, before) && provarAchou(config, after))
        )
      return false
    },
  },
)

// ── V15 O resto que não pode ─────────────────────────────────────────────────────────────────

/** O que a carta errada do R1 acende: o prato que a criança acabou de fazer. */
const RESTO_MARCAS = ['prato'] as const
const restoWhys = z
  .array(
    z
      .strictObject({ value: xint(0, 999), text: whyText, marca: z.enum(RESTO_MARCAS).optional() })
      .readonly(),
  )
  .max(6)
  .refine(whysUnicos)
  .readonly()
const restoOpcao = z.strictObject({ pratos: xint(0, 20), sobram: xint(0, 20) }).readonly()

const restoConfig = z
  .strictObject({
    mechanic: z.literal('resto'),
    stage: xstage,
    /** O tamanho do grupo (o pratinho, o grupo de 5, o grupo de 6). */
    grupo: xint(2, 10),
    /** R1: as balas, a frase do Dedé (que parou com `grupo` soltas) e as cartas. */
    total: xint(4, 60).optional(),
    placa: xplaca.optional(),
    opcoes: z.array(restoOpcao).min(2).max(4).refine(xunique).readonly().optional(),
    /** R2: de quanto a quanto vai o total de balas e por onde começa. */
    min: xint(1, 60).optional(),
    max: xint(2, 60).optional(),
    inicio: xint(1, 60).optional(),
    /** R1 e R2: o porquê. */
    porque: xporque.optional(),
    card: card.optional(),
  })
  .readonly()
const restoPlay = z
  .strictObject({
    mechanic: z.literal('resto'),
    /** R1: o que a criança disse da placa, se já fez mais um prato e a carta. */
    veredito: xveredito.optional(),
    quinto: z.boolean().optional(),
    escolha: xint(0, 3).nullable().optional(),
    /** R1 e R2: o porquê escolhido. */
    porque: xporqueEscolha.optional(),
    /** R2: o total de balas agora, os restos guardados no álbum e os toques em “Achei todos”. */
    total: xint(1, 60).optional(),
    album: z.array(xint(0, 9)).max(10).refine(xunique).readonly().optional(),
    acheiTodos: xint(0, 999).optional(),
    /** O brinquedo: o resto tocado. */
    toque: xint(0, 99).nullable().optional(),
  })
  .readonly()
const restoSolution = z
  .strictObject({
    mechanic: z.literal('resto'),
    /** R1: o porquê de “Vale sempre”, a carta certa (índice) e o porquê das outras. */
    agree: xshortText.optional(),
    resposta: xint(0, 3).optional(),
    whys: restoWhys.optional(),
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type RestoConfig = z.infer<typeof restoConfig>

/** R1: os pratos cheios e as soltas de verdade (o que a carta certa diz). */
export const restoConta = (config: RestoConfig) => ({
  pratos: Math.floor((config.total ?? 0) / config.grupo),
  sobram: (config.total ?? 0) % config.grupo,
})
/** O brinquedo: a carta que pode ser resto (menor que o grupo). */
const restoPode = (config: RestoConfig, options: readonly FaiscaCardOption[]) =>
  options.flatMap((option, index) =>
    option.kind === 'numero' && option.value < config.grupo ? [index] : [],
  )

const resto = defineExplorador(
  { config: restoConfig, play: restoPlay, solution: restoSolution },
  {
    label: 'O resto que não pode',
    guide: {
      skill: 'O resto é sempre menor que o grupo',
      home: 'Repartam balas em saquinhos de 4 e vejam quais sobras aparecem. Sobrar 4 pode?',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      if (config.stage === 'objeto') {
        if (!config.total || !config.placa || !config.opcoes || !config.porque)
          return [['total'], 'O R1 precisa das balas, da placa, das cartas e do porquê.']
        const { pratos } = restoConta(config)
        if (pratos < 2 || pratos > 5) return [['total'], 'De 2 a 5 pratos cheios.']
        return null
      }
      if (config.stage === 'desenho') {
        const { min, max, inicio } = config
        if (!min || !max || !inicio || !config.porque)
          return [['min'], 'O R2 precisa do total (mínimo, máximo e começo) e do porquê.']
        if (inicio < min || inicio > max) return [['inicio'], 'O começo fica entre os limites.']
        if (max - min + 1 < config.grupo)
          return [['max'], 'O total precisa passar por todos os restos.']
        if (Math.floor(max / config.grupo) > 4) return [['max'], 'Até 4 grupos na tela.']
        return null
      }
      if (config.card && restoPode(config, config.card.options).length !== 1)
        return [['card', 'options'], 'Só uma carta pode ser resto.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage !== 'objeto') return null
      if (!solution.agree) return 'Falta o porquê de “Vale sempre”.'
      const certa = restoConta(config)
      const opcoes = config.opcoes ?? []
      const resposta = solution.resposta ?? -1
      const escolhida = opcoes[resposta]
      if (!escolhida || escolhida.pratos !== certa.pratos || escolhida.sobram !== certa.sobram)
        return 'A carta certa não é a conta das balas.'
      return whysIssue(
        solution.whys,
        opcoes.map((_, i) => i),
        resposta,
      )
    },
    cardExpected: (config, options) => {
      const pode = restoPode(config, options)
      return pode.length === 1 ? (pode[0] ?? null) : null
    },
    initialPlay(config) {
      if (config.stage === 'objeto')
        return { mechanic: 'resto', veredito: null, quinto: false, escolha: null, porque: null }
      if (config.stage === 'desenho')
        return {
          mechanic: 'resto',
          total: config.inicio ?? 1,
          album: [],
          acheiTodos: 0,
          porque: null,
        }
      return { mechanic: 'resto', toque: null }
    },
    playIssue(config, play) {
      if (config.stage === 'objeto') {
        if (play.veredito == null && play.quinto) return 'Primeiro a placa.'
        if (play.escolha != null && !play.quinto) return 'As cartas vêm depois do prato.'
        if (play.escolha != null && play.escolha >= (config.opcoes?.length ?? 0))
          return 'Essa carta não está na mesa.'
        return null
      }
      if (config.stage === 'desenho') {
        const total = play.total ?? 0
        if (total < (config.min ?? 0) || total > (config.max ?? 0)) return 'Total fora dos limites.'
        if ((play.album ?? []).some((r) => r >= config.grupo)) return 'Esse resto não pode sobrar.'
        return null
      }
      if (
        play.toque != null &&
        !config.card?.options.some((o) => o.kind === 'numero' && o.value === play.toque)
      )
        return 'Esse resto não está no cartão.'
      return null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return play.veredito != null
      if (config.stage === 'desenho')
        return (
          (play.album ?? []).length > 0 ||
          (play.acheiTodos ?? 0) > 0 ||
          play.total !== config.inicio
        )
      return play.toque != null
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo')
        return play.toque != null && play.toque < config.grupo
          ? xok(solution.explanation, `Resto ${play.toque}.`)
          : xnotYet('Toque num resto.', `Resto ${play.toque ?? '-'}.`)
      if (config.stage === 'desenho') {
        const album = play.album ?? []
        const summary = `Restos ${album.join(', ')}.`
        if (album.length < config.grupo)
          return xnotYet('Ainda falta resto: mude o total de um em um.', summary, ['faltam'])
        return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary))
      }
      if (play.veredito == null)
        return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
      if (!play.quinto)
        return play.veredito === 'certo'
          ? xnotYet(solution.agree ?? 'Será? Teste no material.', 'Concordou com a placa.', [
              'soltas',
            ])
          : xnotYet('As balas soltas dão para mais um prato?', 'Ainda não fez o prato.', ['soltas'])
      const escolha = play.escolha ?? null
      if (escolha === null)
        return xnotYet('Quantos pratos e quantas sobram?', 'Fez o prato; sem carta.')
      const summary = `Carta ${escolha + 1}.`
      if (escolha !== solution.resposta)
        return cartaErrada(solution.whys, escolha, 'Olhe os pratos e as soltas.', summary)
      return xporqueAvalia(config, solution, play.porque, xok(solution.explanation, summary))
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (xescolheuPorque(before, after)) return true
      if (config.stage === 'objeto')
        return xconcordou(before, after) || picked(before.escolha, after.escolha)
      if (config.stage === 'desenho')
        return (
          (after.acheiTodos ?? 0) > (before.acheiTodos ?? 0) ||
          ((before.album ?? []).length < config.grupo &&
            (after.album ?? []).length === config.grupo)
        )
      return false
    },
  },
)

// ── V16 Unidade grande, número pequeno ───────────────────────────────────────────────────────

/** O que a carta errada da 1ª etapa do R1 acende: a régua dos pequenos, a dos grandes ou as duas. */
const UNIDADE_MARCAS = ['pequenos', 'grandes', 'ambos'] as const
const unidadeWhys = z
  .array(
    z
      .strictObject({
        value: xint(0, 999),
        text: whyText,
        marca: z.enum(UNIDADE_MARCAS).optional(),
      })
      .readonly(),
  )
  .max(6)
  .refine(whysUnicos)
  .readonly()

const unidadeConfig = z
  .strictObject({
    mechanic: z.literal('unidade'),
    stage: xstage,
    /** R1: a fita em blocos pequenos e quantos pequenos cabem num grande. */
    pequenos: xint(2, 30).optional(),
    razao: xint(2, 5).optional(),
    /** R1: a 1ª etapa (pública, conferida na tela): as cartas e o porquê das erradas. */
    primeira: z.strictObject({ options: xoptions, erros: unidadeWhys }).readonly().optional(),
    /** R1: a outra fita, em blocos grandes, e as cartas da etapa final. */
    longe: xint(2, 15).optional(),
    options: xoptions.optional(),
    /** R2: a jarra A em copinhos, a jarra B em canecas e quantos copinhos cabem numa caneca. */
    copinhos: xint(2, 12).optional(),
    canecas: xint(2, 6).optional(),
    porCaneca: xint(2, 5).optional(),
    placa: xplaca.optional(),
    porque: xporque.optional(),
    /** O brinquedo: o pacote equilibra `quantos` pesos de `pesoAntes` gramas; os novos pesam `peso`. */
    quantos: xint(2, 10).optional(),
    pesoAntes: xint(10, 1000).optional(),
    peso: xint(10, 1000).optional(),
    card: card.optional(),
  })
  .readonly()
const unidadePlay = z
  .strictObject({
    mechanic: z.literal('unidade'),
    /** R1: já mediu com os pequenos e com os grandes; as cartas das duas etapas. */
    medP: z.boolean().optional(),
    medG: z.boolean().optional(),
    primeira: xint(0, 999).nullable().optional(),
    resposta: xint(0, 999).nullable().optional(),
    /** R2: o que a criança disse da placa, as canecas já despejadas e o porquê. */
    veredito: xveredito.optional(),
    despejadas: z.array(xint(0, 5)).max(6).refine(xunique).readonly().optional(),
    porque: xporqueEscolha.optional(),
    /** O brinquedo: os pesos no prato. */
    n: xint(0, 9).optional(),
  })
  .readonly()
const unidadeSolution = z
  .strictObject({
    mechanic: z.literal('unidade'),
    /** R1: a etapa final e o porquê das cartas erradas. */
    resposta: xint(0, 999).optional(),
    whys: unidadeWhys.optional(),
    /** R2: o porquê de “Vale sempre” (a Debinha errou). */
    agree: xshortText.optional(),
    /** A fala da placa é verdadeira. */
    falaCerta: xfalaCerta,
    porque: xporqueSolucao.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type UnidadeConfig = z.infer<typeof unidadeConfig>

/** R1: o porquê da carta da 1ª etapa (`null` = a certa, que é a razão, ou ainda nada). */
export function unidadePrimeiraErro(
  config: UnidadeConfig,
  carta: number | null | undefined,
): Readonly<{ text: string; marca?: (typeof UNIDADE_MARCAS)[number] }> | null {
  if (carta == null || carta === config.razao) return null
  return (
    config.primeira?.erros.find((item) => item.value === carta) ?? {
      text: 'Ponha um bloco grande sobre os pequenos.',
    }
  )
}
/** R1: a outra fita em pequenos (a etapa final; o desenho enche quando a carta é essa). */
export const unidadeLonge = (config: UnidadeConfig) => (config.longe ?? 0) * (config.razao ?? 0)
/** O brinquedo: o pacote em gramas, quantos pesos novos o equilibram e o limite do prato. */
export const unidadePacote = (config: UnidadeConfig) =>
  (config.quantos ?? 0) * (config.pesoAntes ?? 0)
export const unidadeEquilibra = (config: UnidadeConfig) =>
  unidadePacote(config) / (config.peso ?? 1)
export const unidadeMax = (config: UnidadeConfig) => Math.min(9, unidadeEquilibra(config) + 2)

const unidade = defineExplorador(
  { config: unidadeConfig, play: unidadePlay, solution: unidadeSolution },
  {
    label: 'Unidade grande, número pequeno',
    guide: {
      skill: 'Trocar de unidade',
      home: 'Encham uma garrafa com copinhos e depois com canecas. Qual número é maior? Por quê?',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      if (config.stage === 'objeto') {
        const { pequenos, razao, primeira, longe, options } = config
        if (!pequenos || !razao || !primeira || !longe || !options)
          return [['pequenos'], 'A fita precisa dos blocos, das duas etapas e das cartas.']
        if (pequenos % razao) return [['razao'], 'Os grandes precisam cobrir a fita inteira.']
        if (!primeira.options.includes(razao))
          return [['primeira', 'options'], 'A carta certa da 1ª etapa precisa estar na mesa.']
        const erro = whysIssue(primeira.erros, primeira.options, razao)
        return erro ? [['primeira', 'erros'], erro] : null
      }
      if (config.stage === 'desenho') {
        const { copinhos, canecas, porCaneca } = config
        if (!copinhos || !canecas || !porCaneca || !config.placa || !config.porque)
          return [['copinhos'], 'As jarras precisam das medidas, da placa e do porquê.']
        if (canecas >= copinhos || canecas * porCaneca <= copinhos)
          return [['canecas'], 'A jarra B leva menos medidas e é maior.']
        return null
      }
      if (!config.quantos || !config.pesoAntes || !config.peso)
        return [['peso'], 'A balança precisa do pacote e dos pesos.']
      if (!Number.isInteger(unidadeEquilibra(config)) || config.peso <= config.pesoAntes)
        return [['peso'], 'Os pesos novos, maiores, precisam equilibrar o pacote.']
      return null
    },
    solutionIssue(config, solution) {
      const porque = xporqueIssue(config, solution)
      if (porque) return porque
      if (config.stage === 'desenho')
        return solution.agree ? null : 'Falta o porquê de “Vale sempre”.'
      if (config.stage === 'brinquedo') return null
      const certa = unidadeLonge(config)
      if (solution.resposta !== certa) return 'A resposta não é a outra fita em pequenos.'
      if (!config.options?.includes(certa)) return 'A resposta precisa estar nas cartas.'
      return whysIssue(solution.whys, config.options, certa)
    },
    cardExpected: (config, options) =>
      config.stage === 'brinquedo' ? numberAt(options, unidadeEquilibra(config)) : null,
    initialPlay(config) {
      if (config.stage === 'objeto')
        return { mechanic: 'unidade', medP: false, medG: false, primeira: null, resposta: null }
      if (config.stage === 'desenho')
        return { mechanic: 'unidade', veredito: null, despejadas: [], porque: null }
      return { mechanic: 'unidade', n: 0 }
    },
    playIssue(config, play) {
      if (config.stage === 'objeto') {
        if (play.primeira != null && !(play.medP && play.medG)) return 'Primeiro meça a fita.'
        if (play.primeira != null && !config.primeira?.options.includes(play.primeira))
          return 'Essa carta não está na mesa.'
        if (play.resposta != null && !config.options?.includes(play.resposta))
          return 'Essa carta não está na mesa.'
        return null
      }
      if (config.stage === 'desenho') {
        const despejadas = play.despejadas ?? []
        if (despejadas.some((i) => i >= (config.canecas ?? 0))) return 'Caneca desconhecida.'
        if (play.veredito == null && despejadas.length) return 'Primeiro a placa.'
        return null
      }
      return (play.n ?? 0) > unidadeMax(config) ? 'Pesos demais.' : null
    },
    answered(config, play) {
      if (config.stage === 'objeto') return Boolean(play.medP || play.medG)
      if (config.stage === 'desenho') return play.veredito != null
      return (play.n ?? 0) > 0
    },
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo') {
        const n = play.n ?? 0
        return n * (config.peso ?? 0) === unidadePacote(config)
          ? xok(solution.explanation, `${n} pesos.`)
          : xnotYet('Ponha pesos até a balança ficar reta.', `${n} pesos.`)
      }
      if (config.stage === 'desenho') {
        const despejadas = play.despejadas ?? []
        if (play.veredito == null)
          return xnotYet(exploradorPrimeiroAPlaca(config.placa), 'Sem resposta à placa.')
        if (despejadas.length < (config.canecas ?? 0)) {
          if (play.veredito === 'certo' && !despejadas.length)
            return xconcordaCom(
              solution,
              solution.agree ?? 'Será? Teste no material.',
              'Concordou com a placa.',
            )
          return xnotYet(
            'Para comparar, meça as duas com o mesmo copinho.',
            `Despejou ${despejadas.length}.`,
            ['canecas'],
          )
        }
        return xporqueAvalia(
          config,
          solution,
          play.porque,
          xok(solution.explanation, 'Despejou todas.'),
        )
      }
      if (!play.medP || !play.medG)
        return xnotYet('Toque em Medir com pequenos e em Medir com grandes.', 'Sem medir.')
      if (play.primeira == null)
        return xnotYet('Um bloco grande vale quantos pequenos?', 'Mediu; sem carta.')
      const erro = unidadePrimeiraErro(config, play.primeira)
      if (erro)
        return xnotYet(erro.text, `1ª etapa: carta ${play.primeira}.`, [
          ...(erro.marca ? [erro.marca] : []),
          `carta-${play.primeira}`,
        ])
      const resposta = play.resposta ?? null
      if (resposta === null) return xnotYet('Quantos pequenos?', '1ª etapa certa; sem carta.')
      if (resposta === solution.resposta) return xok(solution.explanation, `Carta ${resposta}.`)
      return cartaErrada(
        solution.whys,
        resposta,
        'Um grande vale dois pequenos.',
        `Carta ${resposta}.`,
      )
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto') return picked(before.resposta, after.resposta)
      if (config.stage === 'desenho') {
        const total = config.canecas ?? 0
        return (
          xconcordou(before, after) ||
          xescolheuPorque(before, after) ||
          ((before.despejadas ?? []).length < total && (after.despejadas ?? []).length === total)
        )
      }
      return false
    },
  },
)

export const V4_MECHANICS = ['piorcaso', 'provar', 'resto', 'unidade'] as const
export const V4_CONFIGS = [piorcasoConfig, provarConfig, restoConfig, unidadeConfig] as const
export const V4_PLAYS = [piorcasoPlay, provarPlay, restoPlay, unidadePlay] as const
export const V4_SOLUTIONS = [
  piorcasoSolution,
  provarSolution,
  restoSolution,
  unidadeSolution,
] as const
export const V4_LOGICA = { piorcaso, provar, resto, unidade } as const
