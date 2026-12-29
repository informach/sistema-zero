import { z } from 'zod'
import { card, cardSolution, type FaiscaCardOption } from '../comum'
import {
  defineExplorador,
  xachados,
  xexplanation,
  xint,
  xnotYet,
  xok,
  xoptions,
  xplaca,
  xshortText,
  xstage,
  xunique,
  xveredito,
} from './base'

/**
 * Explorador · Intermediário · acampamento 4 (Garantir e operar): jogos I13–I16, como nos
 * protótipos do canvas (`I13-Certeza`, `I14-Cofre`, `I15-Agrupar`, `I16-Quilo`).
 *
 * - `certeza` (I13): o pior caso pedindo mais de uma coisa. R1 o saco (quantas tirar para ter
 *   DUAS azuis; o Zappy tira “com azar”); R2 as caixas (pôr o máximo sem nenhuma ficar com 4 e
 *   escolher a próxima); o brinquedo do cartão espalha com azar e põe mais uma.
 * - `cofre` (I14): R1 dois saquinhos e duas pistas (soma e diferença) que acendem ao vivo; R2 a
 *   regra “todo cartão triangular é listrado” (separar e conferir a Debinha); o brinquedo do
 *   cartão muda os valores de 10 em 10 até as duas pistas acenderem.
 * - `agrupar` (I15): R1 abrir as caixas e contar (etapa 1), encher pratos de 6 e escolher quantos
 *   ficam cheios; R2 o auditório (contar de 8 em 8, “sobram/faltam” e quantas); o brinquedo do
 *   cartão enche vans de 10.
 * - `quilo` (I16): R1 a balança (dois jeitos de fazer 1000 g, a lista na jogada); R2 o medidor
 *   (de 650 até 1000, passando pelo 700); o brinquedo do cartão despeja copos de 250 mL.
 *
 * A primeira etapa de cada rodada de “2 etapas” é conferida na tela com os dados públicos (o
 * contador de 29, o 700 que acende, as pistas). As listas do fim ficam `as const` para os tipos
 * das uniões em `../schemas` saírem certos.
 */

type Issue = [string[], string] | null
type Stage = z.infer<typeof xstage>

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

/** O que acende no material quando a carta errada tem um porquê próprio. */
const xmarca = z.enum(['caixas', 'parcial', 'contador', 'cheios', 'fila', 'comparar'])
/** O porquê das cartas erradas (a fala do protótipo) e o que ele mostra no material. */
const iwhys = z
  .array(
    z
      .strictObject({
        value: xint(0, 999),
        text: z.string().trim().min(1).max(300),
        marca: xmarca.optional(),
      })
      .readonly(),
  )
  .max(6)
  .refine((items) => xunique(items.map((item) => item.value)))
  .readonly()
  .optional()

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
  marcaPadrao?: string,
) {
  const why = whys?.find((item) => item.value === value)
  const marca = why?.marca ?? marcaPadrao
  return xnotYet(why?.text ?? fallback, summary, [...(marca ? [marca] : []), `carta-${value}`])
}

const soma = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
const FEMININO = ['nenhuma', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito']

// ── I13 Certeza com azar ─────────────────────────────────────────────────────────────────────

export const CERTEZA_CORES = ['vermelha', 'azul', 'verde', 'amarela'] as const
export type CertezaCor = (typeof CERTEZA_CORES)[number]
export const CERTEZA_PLURAL: Readonly<Record<CertezaCor, string>> = {
  vermelha: 'vermelhas',
  azul: 'azuis',
  verde: 'verdes',
  amarela: 'amarelas',
}

const certezaConfig = z
  .strictObject({
    mechanic: z.literal('certeza'),
    stage: xstage,
    /** R1: o que há no saco, por cor (na ordem do desenho). */
    saco: z
      .array(z.strictObject({ cor: z.enum(CERTEZA_CORES), n: xint(1, 9) }).readonly())
      .min(2)
      .max(4)
      .refine((items) => xunique(items.map((item) => item.cor)))
      .readonly()
      .optional(),
    /** R1: o pedido (ter com certeza `n` bolas desta cor). */
    quer: z
      .strictObject({ cor: z.enum(CERTEZA_CORES), n: xint(1, 9) })
      .readonly()
      .optional(),
    /** R2 e o brinquedo: quantas caixas, e quantas na mesma caixa a pergunta pede. */
    caixas: xint(2, 6).optional(),
    limite: xint(2, 5).optional(),
    /** R2: as cartas da “próxima bola”. */
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const certezaPlay = z
  .strictObject({
    mechanic: z.literal('certeza'),
    /** R1: o contador “Quantas tirar?”. */
    n: xint(1, 36),
    /** R1: já tocou em “Tirar com azar” (o que saiu fica à vista e acompanha o contador). */
    azar: z.boolean(),
    /** R2 e o brinquedo: as bolas em cada caixa. */
    caixas: z.array(xint(0, 5)).max(6).readonly(),
    /** R2: a carta escolhida. */
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const certezaSolution = z
  .strictObject({
    mechanic: z.literal('certeza'),
    /** Quantas tirar (R1) ou quantas bolas garantem (R2). */
    resposta: xint(0, 999),
    whys: iwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CertezaConfig = z.infer<typeof certezaConfig>

/** R1: a ordem do azar (público; a tela mostra): todas as outras cores primeiro, depois a pedida. */
export function certezaAzar(config: CertezaConfig): CertezaCor[] {
  const saco = config.saco ?? []
  const quer = config.quer?.cor
  const out: CertezaCor[] = []
  for (const item of saco)
    if (item.cor !== quer) out.push(...Array<CertezaCor>(item.n).fill(item.cor))
  const pedida = saco.find((item) => item.cor === quer)
  if (pedida) out.push(...Array<CertezaCor>(pedida.n).fill(pedida.cor))
  return out
}

/** Quantas bolas há no saco (o contador vai até aqui). */
export const certezaTotal = (config: CertezaConfig) =>
  soma((config.saco ?? []).map((item) => item.n))

/** Quantas cabem sem nenhuma caixa chegar ao limite (o azar espalha igual). */
export const certezaEspalha = (config: CertezaConfig) =>
  (config.caixas ?? 0) * ((config.limite ?? 1) - 1)

/** A resposta que o pior caso garante. */
function certezaCerta(config: CertezaConfig): number {
  if (config.stage === 'objeto') {
    const fora = (config.saco ?? [])
      .filter((item) => item.cor !== config.quer?.cor)
      .map((item) => item.n)
    return soma(fora) + (config.quer?.n ?? 0)
  }
  return certezaEspalha(config) + 1
}

const certeza = defineExplorador(
  { config: certezaConfig, play: certezaPlay, solution: certezaSolution },
  {
    label: 'Certeza com azar',
    guide: {
      skill: 'Garantir no pior caso',
      home: 'Meias no escuro: quantas tirar para ter certeza de um par? E de duas da mesma cor?',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      if (config.stage === 'objeto') {
        if (!config.saco || !config.quer) return [['saco'], 'O R1 tem o saco e o pedido.']
        if (config.caixas || config.limite || config.options)
          return [['caixas'], 'O R1 só tem o saco.']
        const pedida = config.saco.find((item) => item.cor === config.quer?.cor)
        if (!pedida || pedida.n < config.quer.n)
          return [['quer'], 'O saco precisa ter as bolas pedidas.']
        return null
      }
      if (config.saco || config.quer) return [['saco'], 'O saco é só do R1.']
      if (!config.caixas || !config.limite) return [['caixas'], 'Diga as caixas e o limite.']
      if (config.stage === 'desenho' && !config.options) return [['options'], 'Faltam as cartas.']
      if (config.stage === 'brinquedo' && config.options)
        return [['options'], 'No brinquedo quem responde é o cartão.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.resposta !== certezaCerta(config)) return 'A resposta não é a do pior caso.'
      if (config.options && !config.options.includes(solution.resposta))
        return 'A resposta precisa estar nas cartas.'
      return whysIssue(solution.whys, config.options, solution.resposta)
    },
    cardExpected: (config, options) => numberAt(options, certezaCerta(config)),
    initialPlay: (config) => ({
      mechanic: 'certeza',
      n: 1,
      azar: false,
      caixas: config.stage === 'objeto' ? [] : Array.from({ length: config.caixas ?? 0 }, () => 0),
      resposta: null,
    }),
    playIssue(config, play) {
      if (config.stage === 'objeto')
        return play.n > certezaTotal(config) ? 'Tirou mais bolas do que há no saco.' : null
      if (play.caixas.length !== (config.caixas ?? 0)) return 'Uma conta para cada caixa.'
      const teto = (config.limite ?? 1) - (config.stage === 'brinquedo' ? 0 : 1)
      if (play.caixas.some((n) => n > teto)) return 'Bolas demais numa caixa.'
      if (play.resposta !== null && !config.options?.includes(play.resposta))
        return 'Essa carta não está na mesa.'
      return null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.azar || play.n > 1
        : play.resposta !== null || play.caixas.some((n) => n > 0),
    evaluate(config, solution, play) {
      if (config.stage === 'objeto') {
        const summary = `Tirou ${play.n}.`
        if (play.n === solution.resposta) return xok(solution.explanation, summary)
        if (play.n > solution.resposta)
          return xnotYet('Deu certo, mas dá com menos.', summary, ['extra'])
        const quer = config.quer
        const n = quer?.n ?? 1
        const cor = quer ? (n === 1 ? quer.cor : CERTEZA_PLURAL[quer.cor]) : ''
        return xnotYet(
          `Com azar, ainda não ${n === 1 ? 'veio' : 'vieram'} ${FEMININO[n] ?? n} ${cor}.`,
          summary,
          ['azuis'],
        )
      }
      const total = soma(play.caixas)
      const summary = `Caixas ${play.caixas.join(', ')}${play.resposta === null ? '' : `; carta ${play.resposta}`}.`
      if (config.stage === 'brinquedo')
        return play.caixas.some((n) => n >= (config.limite ?? 0))
          ? xok(solution.explanation, summary)
          : xnotYet('Espalhe com azar. Depois toque em Mais uma bola.', summary)
      if (play.resposta === null)
        return xnotYet(
          total < certezaEspalha(config)
            ? `Toque nas caixas para pôr bolas. Nenhuma pode ficar com ${config.limite}.`
            : 'Escolha nas cartas: com quantas bolas é certo?',
          summary,
        )
      if (play.resposta === solution.resposta) return xok(solution.explanation, summary)
      return cartaErrada(
        solution.whys,
        play.resposta,
        'Espalhe igual e ponha mais uma.',
        summary,
        'caixas',
      )
    },
    hasCheckButton: (config) => config.stage === 'objeto',
    decides: (config, before, after) =>
      config.stage === 'desenho' && after.resposta !== null && after.resposta !== before.resposta,
  },
)

// ── I14 O cofre das pistas ───────────────────────────────────────────────────────────────────

export const COFRE_SIMBOLOS = ['estrela', 'lua', 'triangulo', 'bola'] as const
export type CofreSimbolo = (typeof COFRE_SIMBOLOS)[number]
export const COFRE_FORMAS = ['triangulo', 'circulo', 'quadrado'] as const
export type CofreForma = (typeof COFRE_FORMAS)[number]
/** Os nomes que o Zappy fala (o cartão lê “triângulo” e “bola”). */
export const COFRE_NOME: Readonly<Record<CofreSimbolo, Readonly<{ um: string; f: boolean }>>> = {
  estrela: { um: 'estrela', f: true },
  lua: { um: 'lua', f: true },
  triangulo: { um: 'triângulo', f: false },
  bola: { um: 'bola', f: true },
}
export const COFRE_FORMA_NOME: Readonly<Record<CofreForma, string>> = {
  triangulo: 'triângulo',
  circulo: 'círculo',
  quadrado: 'quadrado',
}

const cofrePista = z
  .strictObject({
    /** soma: termos[0] × A + termos[1] × B = total. diferenca: A tem `total` a mais que B. */
    tipo: z.enum(['soma', 'diferenca']),
    termos: z.tuple([xint(0, 3), xint(0, 3)]).readonly(),
    total: xint(0, 999),
  })
  .readonly()
const cofreConfig = z
  .strictObject({
    mechanic: z.literal('cofre'),
    stage: xstage,
    /** R1 e o brinquedo: os dois símbolos (saquinhos ou controles) e as pistas. */
    simbolos: z
      .tuple([z.enum(COFRE_SIMBOLOS), z.enum(COFRE_SIMBOLOS)])
      .readonly()
      .optional(),
    pistas: z.array(cofrePista).min(1).max(2).readonly().optional(),
    /** R1: os cubos do monte. */
    cubos: xint(2, 30).optional(),
    /** O brinquedo: o valor do começo, o passo do − e do + e o máximo. */
    inicio: xint(0, 999).optional(),
    passo: xint(1, 100).optional(),
    maximo: xint(1, 999).optional(),
    /** O cartão: o símbolo da pergunta (índice em `simbolos`). */
    ask: xint(0, 1).optional(),
    /** R2: a regra “todo cartão <forma> é listrado” e os cartões para separar. */
    regra: z.enum(COFRE_FORMAS).optional(),
    cartoes: z
      .array(z.strictObject({ forma: z.enum(COFRE_FORMAS), listrado: z.boolean() }).readonly())
      .min(2)
      .max(6)
      .readonly()
      .optional(),
    /** R2: a Debinha (ou o Dedé) pega um cartão da caixa (`foco`) e diz uma coisa sobre ele. */
    placa: xplaca.optional(),
    foco: xint(0, 5).optional(),
    card: card.optional(),
  })
  .readonly()
const cofrePlay = z
  .strictObject({
    mechanic: z.literal('cofre'),
    /** R1: os cubos em cada saquinho; o brinquedo: o valor de cada símbolo. */
    valores: z.tuple([xint(0, 999), xint(0, 999)]).readonly(),
    /** R2: onde está cada cartão (`null` = ainda na fileira). */
    onde: z
      .array(z.enum(['pode', 'nao']).nullable())
      .max(6)
      .readonly(),
    /** R2: a resposta à placa. */
    veredito: xveredito,
  })
  .readonly()
const cofreSolution = z
  .strictObject({
    mechanic: z.literal('cofre'),
    /** R1 e o brinquedo: o valor de cada símbolo. */
    valores: z
      .tuple([xint(0, 999), xint(0, 999)])
      .readonly()
      .optional(),
    /** R2: o porquê de cada cartão na caixa errada (na ordem dos cartões). */
    porques: z.array(z.string().trim().min(1).max(300)).max(6).readonly().optional(),
    /** R2: a fala quando a criança concorda com a placa (o erro típico). */
    seConcordar: xshortText.optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type CofreConfig = z.infer<typeof cofreConfig>
type CofrePista = z.infer<typeof cofrePista>

/** O valor de uma pista com estes valores (público: a tela escreve a conta e acende). */
export function cofreConta(pista: CofrePista, valores: readonly number[]): number {
  const [a = 0, b = 0] = valores
  return pista.tipo === 'diferenca' ? a - b : pista.termos[0] * a + pista.termos[1] * b
}

/** Cada pista acende? */
export function cofrePistas(config: CofreConfig, valores: readonly number[]): boolean[] {
  return (config.pistas ?? []).map((pista) => cofreConta(pista, valores) === pista.total)
}

/** R2: este cartão pode estar na caixa? (só a forma da regra precisa ser listrada) */
export function cofrePode(config: CofreConfig, index: number): boolean {
  const cartao = config.cartoes?.[index]
  return !cartao || cartao.forma !== config.regra || cartao.listrado
}

/** Os valores que a tela deixa escolher (R1: os cubos; brinquedo: de passo em passo). */
function cofreGrade(config: CofreConfig): number[] {
  if (config.stage === 'objeto') return Array.from({ length: (config.cubos ?? 0) + 1 }, (_, i) => i)
  const passo = config.passo ?? 1
  const out: number[] = []
  for (let v = (config.inicio ?? 0) % passo; v <= (config.maximo ?? 0); v += passo) out.push(v)
  return out
}

/** As soluções das pistas na grade (para no segundo achado). */
function cofreSolucoes(config: CofreConfig): (readonly [number, number])[] {
  const out: (readonly [number, number])[] = []
  const grade = cofreGrade(config)
  for (const a of grade)
    for (const b of grade) {
      if (config.stage === 'objeto' && a + b > (config.cubos ?? 0)) continue
      if (cofrePistas(config, [a, b]).every(Boolean)) out.push([a, b])
      if (out.length > 1) return out
    }
  return out
}

const cofre = defineExplorador(
  { config: cofreConfig, play: cofrePlay, solution: cofreSolution },
  {
    label: 'O cofre das pistas',
    guide: {
      skill: 'Pistas com soma, diferença e “todo”',
      home: 'A criança inventa uma regra para a caixa e separa o que pode entrar do que deve ficar de fora.',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      if (config.stage === 'desenho') {
        if (!config.regra || !config.cartoes || !config.placa || config.foco === undefined)
          return [['regra'], 'O R2 tem a regra, os cartões e a placa.']
        if (config.simbolos || config.pistas) return [['pistas'], 'Pistas só no R1 e no brinquedo.']
        if (config.foco >= config.cartoes.length || !cofrePode(config, config.foco))
          return [['foco'], 'A placa fala de um cartão que pode estar na caixa.']
        if (config.cartoes.every((_, index) => cofrePode(config, index)))
          return [['cartoes'], 'Algum cartão precisa ficar de fora.']
        return null
      }
      if (config.regra || config.cartoes || config.placa) return [['regra'], 'A regra é só do R2.']
      if (!config.simbolos || !config.pistas) return [['pistas'], 'Faltam os símbolos e as pistas.']
      if (config.pistas.some((p) => p.tipo === 'diferenca' && p.termos.join() !== '1,1'))
        return [['pistas'], 'A pista de diferença compara um de cada.']
      if (config.stage === 'objeto') {
        if (!config.cubos) return [['cubos'], 'O R1 tem o monte de cubos.']
        if (config.inicio !== undefined || config.passo || config.maximo)
          return [['passo'], 'O passo é só do brinquedo.']
      } else {
        if (config.cubos) return [['cubos'], 'Os cubos são só do R1.']
        if (config.inicio === undefined || !config.passo || !config.maximo)
          return [['passo'], 'O brinquedo tem o começo, o passo e o máximo.']
        if (config.ask === undefined) return [['ask'], 'O cartão pergunta o valor de um símbolo.']
      }
      if (cofreSolucoes(config).length !== 1)
        return [['pistas'], 'As pistas precisam de uma solução só.']
      return null
    },
    solutionIssue(config, solution) {
      if (config.stage === 'desenho') {
        if (solution.valores) return 'O R2 não tem valores.'
        if (solution.porques?.length !== config.cartoes?.length)
          return 'Um porquê para cada cartão.'
        return solution.seConcordar ? null : 'Falta a fala de quando a criança concorda.'
      }
      if (solution.porques || solution.seConcordar) return 'Porquês e placa só no R2.'
      const [only] = cofreSolucoes(config)
      return only && only.join() === solution.valores?.join()
        ? null
        : 'Os valores não fecham as pistas.'
    },
    cardExpected(config, options) {
      const [only] = cofreSolucoes(config)
      if (!only || config.ask === undefined) return null
      return numberAt(options, only[config.ask] ?? -1)
    },
    initialPlay: (config) => ({
      mechanic: 'cofre',
      valores: config.stage === 'brinquedo' ? [config.inicio ?? 0, config.inicio ?? 0] : [0, 0],
      onde: (config.cartoes ?? []).map(() => null),
      veredito: null,
    }),
    playIssue(config, play) {
      if (config.stage === 'desenho')
        return play.onde.length === config.cartoes?.length ? null : 'Um lugar para cada cartão.'
      if (config.stage === 'objeto')
        return play.valores[0] + play.valores[1] > (config.cubos ?? 0)
          ? 'Mais cubos do que há no monte.'
          : null
      const grade = cofreGrade(config)
      return play.valores.every((v) => grade.includes(v)) ? null : 'Valor fora do controle.'
    },
    answered: (config, play) =>
      config.stage === 'desenho'
        ? play.onde.some((item) => item !== null)
        : config.stage === 'objeto'
          ? play.valores[0] + play.valores[1] > 0
          : play.valores.some((v) => v !== config.inicio),
    evaluate(config, solution, play) {
      if (config.stage === 'desenho') {
        const cartoes = config.cartoes ?? []
        const summary = `Separou ${play.onde.map((item) => item ?? '-').join(', ')}${play.veredito ? `; ${play.veredito}` : ''}.`
        if (play.onde.some((item) => item === null))
          return xnotYet('Ponha todos os cartões numa caixa.', summary)
        const ruins = play.onde.flatMap((item, index) =>
          (item === 'pode') === cofrePode(config, index) ? [] : [index],
        )
        if (ruins.length) {
          // Primeiro o erro típico: um listrado de outra forma posto em “Não pode” (a recíproca).
          const tipico = ruins.find((index) => {
            const cartao = cartoes[index]
            return cartao?.listrado && cartao.forma !== config.regra
          })
          const index = tipico ?? ruins[0] ?? 0
          return xnotYet(
            solution.porques?.[index] ?? 'Confira esse cartão com a regra.',
            summary,
            ruins.map((i) => `cartao-${i}`),
          )
        }
        const foco = `cartao-${config.foco ?? 0}`
        if (play.veredito === 'errado') return xok(solution.explanation, summary)
        if (play.veredito === 'certo')
          return xnotYet(solution.seConcordar ?? 'Olhe a caixa de novo.', summary, [foco, 'placa'])
        const quem = config.placa?.quem === 'dede' ? 'O Dedé' : 'A Debinha'
        return xnotYet(
          `Separou certo! ${quem} pegou um cartão da caixa e diz: ${config.placa?.texto ?? ''} Está certo?`,
          summary,
          ['placa', foco],
        )
      }
      const [a, b] = play.valores
      const summary = `Valores ${a} e ${b}.`
      const acesas = cofrePistas(config, play.valores)
      if (acesas.every(Boolean)) return xok(solution.explanation, summary)
      const marks = acesas.flatMap((ok, index) => (ok ? [] : [`pista-${index}`]))
      const pistas = config.pistas ?? []
      const dif = pistas.findIndex((p) => p.tipo === 'diferenca')
      const somaOk = pistas.some((p, index) => p.tipo === 'soma' && acesas[index])
      const primeiro = COFRE_NOME[config.simbolos?.[0] ?? 'estrela']
      if (config.stage === 'objeto' && dif >= 0 && !acesas[dif] && somaOk && a === b)
        return xnotYet(
          `A primeira pista acende, a segunda não: ${primeiro.f ? 'a' : 'o'} ${primeiro.um} precisa de ${pistas[dif]?.total} a mais.`,
          summary,
          marks,
        )
      return xnotYet('Uma pista está vermelha: confira essa.', summary, marks)
    },
    hasCheckButton: (config) => config.stage !== 'brinquedo',
    decides: (config, before, after) =>
      config.stage === 'desenho' && after.veredito !== null && after.veredito !== before.veredito,
  },
)

// ── I15 Agrupar e repartir ───────────────────────────────────────────────────────────────────

const agruparConfig = z
  .strictObject({
    mechanic: z.literal('agrupar'),
    stage: xstage,
    /** R1: as caixas fechadas (e quantos em cada), os soltos, o tamanho do prato e os pratos. */
    caixas: xint(1, 6).optional(),
    porCaixa: xint(1, 12).optional(),
    soltos: xint(0, 9).optional(),
    prato: xint(2, 9).optional(),
    pratos: xint(1, 8).optional(),
    /** R2: o auditório (fileiras de cadeiras) e quantas crianças vêm. */
    fileiras: xint(1, 8).optional(),
    porFileira: xint(1, 10).optional(),
    criancas: xint(1, 999).optional(),
    /** O brinquedo: as turmas, os alunos de cada uma e quantos cabem numa van. */
    turmas: xint(1, 6).optional(),
    porTurma: xint(1, 40).optional(),
    van: xint(2, 20).optional(),
    options: xoptions.optional(),
    card: card.optional(),
  })
  .readonly()
const agruparPlay = z
  .strictObject({
    mechanic: z.literal('agrupar'),
    /** R1: as caixas abertas (os biscoitos vão para a mesa) e os soltos postos na mesa. */
    abertas: z.array(xint(0, 5)).max(6).refine(xunique).readonly(),
    soltos: z.boolean(),
    /** R1: quantos biscoitos em cada prato. */
    pratos: z.array(xint(0, 9)).max(8).readonly(),
    /** R2: as fileiras contadas, na ordem do toque. */
    contadas: z.array(xint(0, 7)).max(8).refine(xunique).readonly(),
    /** R2: “Sobram” ou “Faltam”. */
    palavra: z.enum(['sobram', 'faltam']).nullable(),
    /** O brinquedo: as vans já cheias. */
    vans: xint(0, 30),
    /** R1 e R2: a carta escolhida. */
    resposta: xint(0, 999).nullable(),
  })
  .readonly()
const agruparSolution = z
  .strictObject({
    mechanic: z.literal('agrupar'),
    resposta: xint(0, 999),
    /** R2: a palavra certa e a fala quando o número está certo e a palavra não. */
    palavra: z.enum(['sobram', 'faltam']).optional(),
    palavraErrada: xshortText.optional(),
    whys: iwhys,
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type AgruparConfig = z.infer<typeof agruparConfig>
type AgruparPlay = z.infer<typeof agruparPlay>

/** R1: quantos biscoitos há ao todo (a etapa 1, pública: o contador acende ao chegar). */
export const agruparTotal = (config: AgruparConfig) =>
  (config.caixas ?? 0) * (config.porCaixa ?? 0) + (config.soltos ?? 0)
/** R1: quantos já saíram das caixas (mesa + pratos). */
export const agruparContei = (config: AgruparConfig, play: AgruparPlay) =>
  play.abertas.length * (config.porCaixa ?? 0) + (play.soltos ? (config.soltos ?? 0) : 0)
/** O brinquedo: quantos alunos ao todo. */
export const agruparAlunos = (config: AgruparConfig) =>
  (config.turmas ?? 0) * (config.porTurma ?? 0)

function agruparCerta(config: AgruparConfig): number {
  if (config.stage === 'objeto') return Math.floor(agruparTotal(config) / (config.prato ?? 1))
  if (config.stage === 'desenho')
    return Math.abs((config.criancas ?? 0) - (config.fileiras ?? 0) * (config.porFileira ?? 0))
  return Math.ceil(agruparAlunos(config) / (config.van ?? 1))
}
const agruparPalavra = (config: AgruparConfig) =>
  (config.criancas ?? 0) > (config.fileiras ?? 0) * (config.porFileira ?? 0) ? 'faltam' : 'sobram'

const agrupar = defineExplorador(
  { config: agruparConfig, play: agruparPlay, solution: agruparSolution },
  {
    label: 'Agrupar e repartir',
    guide: {
      skill: 'Grupos iguais, resto e comparar',
      home: 'Na cozinha: quantos potes de 6 ovos para 29 ovos? E quantos sobram?',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      const r1 = [config.caixas, config.porCaixa, config.soltos, config.prato, config.pratos]
      const r2 = [config.fileiras, config.porFileira, config.criancas]
      const r3 = [config.turmas, config.porTurma, config.van]
      const tem = (list: readonly (number | undefined)[]) => list.every((v) => v !== undefined)
      const algum = (list: readonly (number | undefined)[]) => list.some((v) => v !== undefined)
      const [mine, others] =
        config.stage === 'objeto'
          ? [r1, [...r2, ...r3]]
          : config.stage === 'desenho'
            ? [r2, [...r1, ...r3]]
            : [r3, [...r1, ...r2]]
      if (!tem(mine)) return [['stage'], 'Faltam os números desta rodada.']
      if (algum(others)) return [['stage'], 'Números de outra rodada.']
      if (config.stage === 'brinquedo')
        return config.options ? [['options'], 'No brinquedo quem responde é o cartão.'] : null
      if (!config.options) return [['options'], 'Faltam as cartas.']
      if (
        config.stage === 'objeto' &&
        (config.pratos ?? 0) * (config.prato ?? 0) < agruparTotal(config)
      )
        return [['pratos'], 'Os pratos não levam todos os biscoitos.']
      return null
    },
    solutionIssue(config, solution) {
      if (solution.resposta !== agruparCerta(config)) return 'A resposta não confere com a conta.'
      if (config.options && !config.options.includes(solution.resposta))
        return 'A resposta precisa estar nas cartas.'
      if (config.stage === 'desenho') {
        if (solution.palavra !== agruparPalavra(config)) return 'Sobram ou faltam não confere.'
        if (!solution.palavraErrada) return 'Falta a fala da palavra errada.'
      } else if (solution.palavra || solution.palavraErrada) return 'Sobram/faltam só no R2.'
      return whysIssue(solution.whys, config.options, solution.resposta)
    },
    cardExpected: (config, options) => numberAt(options, agruparCerta(config)),
    initialPlay: (config) => ({
      mechanic: 'agrupar',
      abertas: [],
      soltos: false,
      pratos: Array.from({ length: config.stage === 'objeto' ? (config.pratos ?? 0) : 0 }, () => 0),
      contadas: [],
      palavra: null,
      vans: 0,
      resposta: null,
    }),
    playIssue(config, play) {
      if (play.resposta !== null && !config.options?.includes(play.resposta))
        return 'Essa carta não está na mesa.'
      if (config.stage === 'objeto') {
        if (play.abertas.some((i) => i >= (config.caixas ?? 0))) return 'Caixa desconhecida.'
        if (play.pratos.length !== (config.pratos ?? 0)) return 'Um número para cada prato.'
        if (play.pratos.some((n) => n > (config.prato ?? 0))) return 'O prato não leva tantos.'
        if (soma(play.pratos) > agruparContei(config, play)) return 'Mais biscoitos do que na mesa.'
        return null
      }
      if (config.stage === 'desenho')
        return play.contadas.some((i) => i >= (config.fileiras ?? 0))
          ? 'Fileira desconhecida.'
          : null
      return play.vans > Math.ceil(agruparAlunos(config) / (config.van ?? 1))
        ? 'Vans demais.'
        : null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.resposta !== null || play.abertas.length > 0 || play.soltos
        : config.stage === 'desenho'
          ? play.resposta !== null || play.palavra !== null || play.contadas.length > 0
          : play.vans > 0,
    evaluate(config, solution, play) {
      if (config.stage === 'brinquedo') {
        const summary = `${play.vans} vans.`
        return play.vans * (config.van ?? 0) >= agruparAlunos(config)
          ? xok(solution.explanation, summary)
          : xnotYet('Ainda há alunos esperando: encha mais uma van.', summary)
      }
      if (config.stage === 'objeto') {
        const summary = `Pratos ${play.pratos.join(', ')}${play.resposta === null ? '' : `; carta ${play.resposta}`}.`
        if (play.resposta === null)
          return xnotYet(
            agruparContei(config, play) < agruparTotal(config)
              ? 'Primeiro abra as caixas e conte tudo.'
              : 'Escolha nas cartas: quantos pratos ficam cheios?',
            summary,
          )
        if (play.resposta === solution.resposta) return xok(solution.explanation, summary)
        return cartaErrada(
          solution.whys,
          play.resposta,
          `Conte os pratos com ${config.prato}.`,
          summary,
        )
      }
      const summary = `${play.palavra ?? '-'} ${play.resposta ?? '-'}.`
      if (play.palavra === null) return xnotYet('Escolha também: sobram ou faltam?', summary)
      if (play.resposta === null) return xnotYet('Agora escolha quantas nas cartas.', summary)
      if (play.resposta !== solution.resposta)
        return cartaErrada(
          solution.whys,
          play.resposta,
          'Compare as cadeiras com as crianças.',
          summary,
          'comparar',
        )
      if (play.palavra !== solution.palavra)
        return xnotYet(solution.palavraErrada ?? 'Compare de novo.', summary, [
          'comparar',
          'palavra',
        ])
      return xok(solution.explanation, summary)
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      if (config.stage === 'objeto')
        return after.resposta !== null && after.resposta !== before.resposta
      if (config.stage === 'desenho')
        return (
          after.resposta !== null &&
          after.palavra !== null &&
          (after.resposta !== before.resposta || after.palavra !== before.palavra)
        )
      return false
    },
  },
)

// ── I16 Um quilo de muitos jeitos ────────────────────────────────────────────────────────────

const quiloConfig = z
  .strictObject({
    mechanic: z.literal('quilo'),
    stage: xstage,
    /** R1 e R2: o alvo em gramas (o pacote de 1 kg; o que a sacola aguenta). */
    alvo: xint(1, 1000).optional(),
    /** R1: os pesos da mesa (gramas) e quantos jeitos achar. */
    pesos: z.array(xint(1, 1000)).min(2).max(10).readonly().optional(),
    jeitos: xint(2, 3).optional(),
    /** R2: o que a sacola já tem, os pesinhos e a marca do meio (a etapa 1). */
    tem: xint(0, 1000).optional(),
    pesinhos: z.array(xint(1, 500)).min(1).max(4).refine(xunique).readonly().optional(),
    marca: xint(1, 1000).optional(),
    /** O brinquedo: a garrafa e o copo, em mililitros. */
    garrafa: xint(1, 1000).optional(),
    copo: xint(1, 1000).optional(),
    card: card.optional(),
  })
  .readonly()
const quiloPlay = z
  .strictObject({
    mechanic: z.literal('quilo'),
    /** R1: os pesos no prato da direita (índices em `pesos`). */
    prato: z.array(xint(0, 9)).max(10).refine(xunique).readonly(),
    /** R1: os jeitos achados (“500 + 500”). */
    achados: xachados,
    /** R2: os pesinhos empilhados no medidor, de baixo para cima. */
    pilha: z.array(xint(1, 500)).max(24).readonly(),
    /** O brinquedo: os copos despejados. */
    copos: xint(0, 20),
  })
  .readonly()
const quiloSolution = z
  .strictObject({
    mechanic: z.literal('quilo'),
    explanation: xexplanation,
    /** R2: a fala de quando a criança chega ao alvo sem parar na marca do meio. */
    outroCaminho: xexplanation.optional(),
    card: cardSolution.optional(),
  })
  .readonly()
type QuiloConfig = z.infer<typeof quiloConfig>
type QuiloPlay = z.infer<typeof quiloPlay>

/** R1: o nome de um jeito (os pesos do maior para o menor): “500 + 200 + 200 + 100”. */
export const quiloChave = (gramas: readonly number[]) =>
  [...gramas].sort((a, b) => b - a).join(' + ')
/** R1: os pesos no prato agora (em gramas). */
export const quiloPrato = (config: QuiloConfig, play: QuiloPlay) =>
  play.prato.map((index) => config.pesos?.[index] ?? 0)
/** R2: quanto marca o medidor. */
export const quiloMedidor = (config: QuiloConfig, play: QuiloPlay) =>
  (config.tem ?? 0) + soma(play.pilha)

/** R1: os jeitos possíveis com os pesos da mesa (as chaves, sem repetir). */
export function quiloJeitos(config: QuiloConfig): Set<string> {
  const pesos = config.pesos ?? []
  const out = new Set<string>()
  for (let mask = 1; mask < 1 << pesos.length; mask++) {
    const escolha = pesos.filter((_, index) => mask & (1 << index))
    if (soma(escolha) === config.alvo) out.add(quiloChave(escolha))
  }
  return out
}

const quilo = defineExplorador(
  { config: quiloConfig, play: quiloPlay, solution: quiloSolution },
  {
    label: 'Um quilo de muitos jeitos',
    guide: {
      skill: 'Quilo, grama, litro e mililitro',
      home: 'Leiam rótulos no mercado: 500 g, 1 kg, 250 mL. Quantos de 500 g fazem um quilo?',
    },
    configIssue(config) {
      const issue = cardIssue(config.stage, config.card)
      if (issue) return issue
      if (config.stage === 'objeto') {
        if (!config.alvo || !config.pesos || !config.jeitos)
          return [['pesos'], 'O R1 tem o alvo, os pesos e quantos jeitos.']
        if (config.tem !== undefined || config.pesinhos || config.garrafa)
          return [['pesos'], 'O R1 só tem a balança.']
        if (quiloJeitos(config).size < config.jeitos)
          return [['pesos'], 'Os pesos não dão jeitos suficientes.']
        return null
      }
      if (config.stage === 'desenho') {
        if (!config.alvo || config.tem === undefined || !config.pesinhos || !config.marca)
          return [['pesinhos'], 'O R2 tem o alvo, a sacola, os pesinhos e a marca.']
        if (config.pesos || config.garrafa) return [['pesinhos'], 'O R2 só tem o medidor.']
        if (!(config.tem < config.marca && config.marca < config.alvo))
          return [['marca'], 'A marca fica entre a sacola e o alvo.']
        return null
      }
      if (!config.garrafa || !config.copo) return [['garrafa'], 'O brinquedo tem garrafa e copo.']
      if (config.alvo || config.pesos || config.pesinhos)
        return [['garrafa'], 'O brinquedo só tem a garrafa.']
      if (config.garrafa % config.copo) return [['copo'], 'Os copos enchem a garrafa certinho.']
      return null
    },
    solutionIssue: (config, solution) =>
      solution.outroCaminho && config.stage !== 'desenho' ? 'Outro caminho só no R2.' : null,
    cardExpected: (config, options) =>
      config.garrafa && config.copo ? numberAt(options, config.garrafa / config.copo) : null,
    initialPlay: () => ({ mechanic: 'quilo', prato: [], achados: [], pilha: [], copos: 0 }),
    playIssue(config, play) {
      if (config.stage === 'objeto') {
        if (play.prato.some((index) => index >= (config.pesos?.length ?? 0)))
          return 'Peso desconhecido.'
        const jeitos = quiloJeitos(config)
        return play.achados.every((key) => jeitos.has(key)) ? null : 'Jeito desconhecido.'
      }
      if (config.stage === 'desenho') {
        if (play.pilha.some((g) => !config.pesinhos?.includes(g))) return 'Pesinho desconhecido.'
        let total = config.tem ?? 0
        for (const g of play.pilha) {
          if (total > (config.alvo ?? 0)) return 'Passou e continuou pondo.'
          total += g
        }
        return null
      }
      return play.copos * (config.copo ?? 1) > (config.garrafa ?? 0)
        ? 'A garrafa transborda.'
        : null
    },
    answered: (config, play) =>
      config.stage === 'objeto'
        ? play.prato.length > 0 || play.achados.length > 0
        : config.stage === 'desenho'
          ? play.pilha.length > 0
          : play.copos > 0,
    evaluate(config, solution, play) {
      if (config.stage === 'objeto') {
        const jeitos = quiloJeitos(config)
        const validos = play.achados.filter((key) => jeitos.has(key))
        const summary = `Achou ${validos.length}: ${validos.join('; ') || '-'}.`
        if (new Set(validos).size >= (config.jeitos ?? 2)) return xok(solution.explanation, summary)
        const agora = quiloPrato(config, play)
        const peso = soma(agora)
        if (!agora.length)
          return xnotYet(
            validos.length ? 'Ache outro jeito.' : 'Toque nos pesos para pôr no prato da direita.',
            summary,
          )
        if (peso < (config.alvo ?? 0))
          return xnotYet('Falta peso: o quilo ainda desce.', summary, ['falta'])
        if (peso > (config.alvo ?? 0)) return xnotYet('Passou de 1000 gramas.', summary, ['passou'])
        const key = quiloChave(agora)
        const repetido = validos.indexOf(key)
        if (repetido >= 0)
          return xnotYet('Esse jeito você já achou. Ache outro jeito.', summary, [
            `achado-${repetido}`,
          ])
        return xnotYet(`${key} faz 1000 gramas! Ache outro jeito.`, summary)
      }
      if (config.stage === 'desenho') {
        const total = quiloMedidor(config, play)
        const summary = `Medidor ${total} g.`
        if (total > (config.alvo ?? 0))
          return xnotYet('Passou de 1 quilo: a sacola rasga!', summary, ['rasga'])
        if (total < (config.alvo ?? 0)) return xnotYet('Ainda cabe: complete até o 1000.', summary)
        let acc = config.tem ?? 0
        let parou = false
        for (const g of play.pilha) {
          acc += g
          if (acc === config.marca) parou = true
        }
        return xok(
          parou ? solution.explanation : (solution.outroCaminho ?? solution.explanation),
          summary,
        )
      }
      const summary = `${play.copos} copos.`
      return play.copos * (config.copo ?? 0) >= (config.garrafa ?? 0)
        ? xok(solution.explanation, summary)
        : xnotYet('Ainda não encheu: despeje mais um copo.', summary)
    },
    hasCheckButton: () => false,
    decides(config, before, after) {
      const jeitos = config.jeitos ?? 2
      if (config.stage === 'objeto')
        return before.achados.length < jeitos && after.achados.length >= jeitos
      if (config.stage === 'desenho') {
        const alvo = config.alvo ?? 0
        return quiloMedidor(config, before) < alvo && quiloMedidor(config, after) >= alvo
      }
      return false
    },
  },
)

export const I4_MECHANICS = ['certeza', 'cofre', 'agrupar', 'quilo'] as const
export const I4_CONFIGS = [certezaConfig, cofreConfig, agruparConfig, quiloConfig] as const
export const I4_PLAYS = [certezaPlay, cofrePlay, agruparPlay, quiloPlay] as const
export const I4_SOLUTIONS = [
  certezaSolution,
  cofreSolution,
  agruparSolution,
  quiloSolution,
] as const
export const I4_LOGICA = { certeza, cofre, agrupar, quilo } as const
