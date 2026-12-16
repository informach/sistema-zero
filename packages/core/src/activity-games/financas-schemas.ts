import { z } from 'zod'

/**
 * Educação financeira · Faísca · Básico (proposta do canvas de 16/12/2026): quatro brinquedos de
 * dinheiro, com moedinhas que valem 1 e quantidades até 8. A configuração é pública (vai à
 * criança); a solução fica na revisão fixada. Este arquivo só importa o zod: o `schemas.ts` junta
 * estas peças às uniões de todos os jogos.
 *
 * - mercado: a criança paga com moedinhas (contar, o pedido, o que cabe, a barraca mais barata).
 * - mochila: escolher o que precisa agora (às vezes com moedinhas contadas).
 * - cofrinho: as moedinhas chegam dia a dia; guardar ou gastar até comprar o que quer.
 * - potes: dividir as moedinhas entre lanche, brincar e guardar.
 */
export const FAISCA_FIN_MECHANICS = ['mercado', 'mochila', 'cofrinho', 'potes'] as const
export type FaiscaFinMechanic = (typeof FAISCA_FIN_MECHANICS)[number]

export const FAISCA_FIN_PRODUCTS = [
  'banana',
  'bola',
  'bolo',
  'bota',
  'capa',
  'carrinho',
  'guardachuva',
  'maca',
  'pao',
  'pipa',
  'pirulito',
  'sorvete',
  'suco',
] as const
export type FaiscaFinProduct = (typeof FAISCA_FIN_PRODUCTS)[number]

/** O nome falado de cada produto: com artigo, para o Zappy (“a maçã”, “o suco”). */
export const FAISCA_FIN_PRODUCT_NAMES: Readonly<
  Record<FaiscaFinProduct, Readonly<{ name: string; feminine: boolean; plural: string }>>
> = {
  banana: { name: 'banana', feminine: true, plural: 'bananas' },
  bola: { name: 'bola', feminine: true, plural: 'bolas' },
  bolo: { name: 'bolo', feminine: false, plural: 'bolos' },
  bota: { name: 'bota', feminine: true, plural: 'botas' },
  capa: { name: 'capa de chuva', feminine: true, plural: 'capas de chuva' },
  carrinho: { name: 'carrinho', feminine: false, plural: 'carrinhos' },
  guardachuva: { name: 'guarda-chuva', feminine: false, plural: 'guarda-chuvas' },
  maca: { name: 'maçã', feminine: true, plural: 'maçãs' },
  pao: { name: 'pão', feminine: false, plural: 'pães' },
  pipa: { name: 'pipa', feminine: true, plural: 'pipas' },
  pirulito: { name: 'pirulito', feminine: false, plural: 'pirulitos' },
  sorvete: { name: 'sorvete', feminine: false, plural: 'sorvetes' },
  suco: { name: 'suco', feminine: false, plural: 'sucos' },
}

/** “a maçã”, “o suco”. */
export function faiscaFinProductWithArticle(product: FaiscaFinProduct): string {
  const item = FAISCA_FIN_PRODUCT_NAMES[product]
  return `${item.feminine ? 'a' : 'o'} ${item.name}`
}

export const FAISCA_FIN_STALLS = ['sol', 'lua'] as const
export const FAISCA_FIN_STALL_NAMES = { sol: 'barraca do Sol', lua: 'barraca da Lua' } as const
export const FAISCA_FIN_JAR_KINDS = ['lanche', 'brincar', 'guardar'] as const
export const FAISCA_FIN_JAR_NAMES = {
  lanche: 'pote do lanche',
  brincar: 'pote do brincar',
  guardar: 'cofrinho',
} as const
export const FAISCA_FIN_SCENES = ['chuva', 'lanche', 'passeio'] as const
/** O máximo de moedinhas de uma rodada (o contar da Faísca vai até 8). */
export const FAISCA_FIN_COINS_MAX = 8

const id = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/)
const int = (min: number, max: number) => z.number().int().min(min).max(max)
const unique = (values: readonly unknown[]) =>
  new Set(values.map((value) => JSON.stringify(value))).size === values.length
const options = z.array(int(0, 12)).min(2).max(4).refine(unique).readonly()
const explanation = z.string().trim().min(1).max(800)
const product = z.enum(FAISCA_FIN_PRODUCTS)
/** Os jogos de dinheiro não têm cartão de desafio (o desafio é o baú, com as mesmas mecânicas). */
const noCard = z.undefined().optional()
const answer = int(0, 12).nullable()

const shopItem = z
  .strictObject({
    id,
    product,
    price: int(1, FAISCA_FIN_COINS_MAX),
    /** Duas barracas: o mesmo produto com preços diferentes. */
    stall: z.enum(FAISCA_FIN_STALLS).optional(),
  })
  .readonly()
const shopItems = z
  .array(shopItem)
  .min(1)
  .max(8)
  .refine((items) => unique(items.map((item) => item.id)))
  .readonly()

/** O porquê de uma carta errada (valor → fala do Zappy). */
const whys = z
  .array(z.strictObject({ value: int(0, 12), text: z.string().trim().min(1).max(300) }).readonly())
  .max(6)
  .refine((items) => unique(items.map((item) => item.value)))
  .readonly()
  .optional()
/** O porquê de um item que não serve agora (id → fala do Zappy). */
const notes = z
  .array(z.strictObject({ id, text: z.string().trim().min(1).max(300) }).readonly())
  .max(8)
  .refine((items) => unique(items.map((item) => item.id)))
  .readonly()
  .optional()

export const faiscaMercadoConfig = z
  .strictObject({
    mechanic: z.literal('mercado'),
    coins: int(1, FAISCA_FIN_COINS_MAX),
    items: shopItems,
    /**
     * contar: trocar todas as moedinhas (cada coisa custa 1) e dizer quantas levou. pedido: comprar
     * exatamente a lista. caber: escolher `pick` coisas diferentes que caibam nas moedinhas.
     * sobrar: comprar a lista na barraca que deixa sobrar mais.
     */
    goal: z.enum(['contar', 'pedido', 'caber', 'sobrar']),
    /** A lista (pedido e sobrar); um produto pode vir mais de uma vez. */
    order: z.array(product).min(1).max(4).readonly().optional(),
    pick: int(1, 4).optional(),
    /** Depois de pagar: quantas moedinhas sobraram, ou quantas coisas levou (só no contar). */
    ask: z.enum(['sobra', 'quantos']).optional(),
    options: options.optional(),
    /** Só o desenho: a feira, a lista do lanche, a loja do presente. */
    theme: z.enum(['feira', 'lista', 'presente']).optional(),
    card: noCard,
  })
  .readonly()

const bagItem = z
  .strictObject({ id, product, price: int(1, FAISCA_FIN_COINS_MAX).optional() })
  .readonly()
export const faiscaMochilaConfig = z
  .strictObject({
    mechanic: z.literal('mochila'),
    /** O que vai acontecer: chove, é hora do lanche, um passeio. */
    scene: z.enum(FAISCA_FIN_SCENES),
    items: z
      .array(bagItem)
      .min(3)
      .max(8)
      .refine((items) => unique(items.map((item) => item.id)))
      .readonly(),
    /** Quantas coisas cabem na mochila. */
    slots: int(1, 4),
    /** Com moedinhas: cada item tem preço e a mochila precisa caber nelas. */
    coins: int(1, FAISCA_FIN_COINS_MAX).optional(),
    card: noCard,
  })
  .readonly()

export const faiscaCofrinhoConfig = z
  .strictObject({
    mechanic: z.literal('cofrinho'),
    /** Moedinhas que chegam em cada dia (o primeiro é hoje). */
    income: z.array(int(0, 4)).min(1).max(6).readonly(),
    /** O que quer comprar (`target`) e as tentações do caminho. */
    items: shopItems,
    target: id,
    /** Prever com as cartas: em quantos dias dá para comprar. */
    ask: z.literal('dias').optional(),
    options: options.optional(),
    card: noCard,
  })
  .readonly()

const jar = z
  .strictObject({
    kind: z.enum(FAISCA_FIN_JAR_KINDS),
    /** O que o pote quer comprar (o desenho na tampa) e quanto custa. */
    product: product.optional(),
    need: int(1, FAISCA_FIN_COINS_MAX).optional(),
  })
  .readonly()
export const faiscaPotesConfig = z
  .strictObject({
    mechanic: z.literal('potes'),
    coins: int(1, FAISCA_FIN_COINS_MAX),
    jars: z.tuple([jar, jar, jar]).readonly(),
    card: noCard,
  })
  .readonly()

export type FaiscaMercadoConfig = z.infer<typeof faiscaMercadoConfig>
export type FaiscaMochilaConfig = z.infer<typeof faiscaMochilaConfig>
export type FaiscaCofrinhoConfig = z.infer<typeof faiscaCofrinhoConfig>
export type FaiscaPotesConfig = z.infer<typeof faiscaPotesConfig>
export type FaiscaFinConfig =
  | FaiscaMercadoConfig
  | FaiscaMochilaConfig
  | FaiscaCofrinhoConfig
  | FaiscaPotesConfig

const jarCounts = z
  .tuple([int(0, FAISCA_FIN_COINS_MAX), int(0, FAISCA_FIN_COINS_MAX), int(0, FAISCA_FIN_COINS_MAX)])
  .readonly()

export const FAISCA_FIN_SOLUTIONS = [
  z
    .strictObject({ mechanic: z.literal('mercado'), whys, notes, explanation, card: noCard })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('mochila'),
      /** O que serve agora; a rodada passa com a mochila cheia só disso (e nas moedinhas). */
      needs: z.array(id).min(1).max(8).refine(unique).readonly(),
      notes,
      explanation,
      card: noCard,
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('cofrinho'),
      /** Só com `ask: 'dias'`: em quantos dias dá para comprar. */
      answer: int(1, 6).optional(),
      whys,
      explanation,
      card: noCard,
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('potes'),
      /** As divisões que servem (lanche, brincar, cofrinho). */
      accept: z.array(jarCounts).min(1).max(20).refine(unique).readonly(),
      explanation,
      card: noCard,
    })
    .readonly(),
] as const

export const FAISCA_FIN_PLAYS = [
  z
    .strictObject({
      mechanic: z.literal('mercado'),
      /** O que está na sacola (ids da prateleira; a mesma coisa pode vir mais de uma vez). */
      cart: z.array(id).max(8).readonly(),
      answer,
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('mochila'),
      bag: z.array(id).max(4).refine(unique).readonly(),
    })
    .readonly(),
  z
    .strictObject({
      mechanic: z.literal('cofrinho'),
      /** O que fez em cada dia que passou: comprou um item (id) ou guardou tudo (`null`). */
      days: z.array(id.nullable()).max(6).readonly(),
      answer,
    })
    .readonly(),
  z.strictObject({ mechanic: z.literal('potes'), jars: jarCounts }).readonly(),
] as const

type Solutions = z.infer<(typeof FAISCA_FIN_SOLUTIONS)[number]>
type Plays = z.infer<(typeof FAISCA_FIN_PLAYS)[number]>
export type FaiscaFinSolutionOf<M extends FaiscaFinMechanic> = Extract<Solutions, { mechanic: M }>
export type FaiscaFinPlayOf<M extends FaiscaFinMechanic> = Extract<Plays, { mechanic: M }>

// ── Contas públicas (a tela usa as mesmas) ───────────────────────────────────────────────

type Priced = Readonly<{ id: string; price?: number }>

/** Quanto custa a sacola (ids desconhecidos não contam). */
export function faiscaFinSpent(items: readonly Priced[], cart: readonly string[]): number {
  return cart.reduce((sum, item) => sum + (items.find((entry) => entry.id === item)?.price ?? 0), 0)
}

/** Quantas vezes cada produto aparece. */
export function faiscaFinCount(products: readonly string[]): Map<string, number> {
  const count = new Map<string, number>()
  for (const item of products) count.set(item, (count.get(item) ?? 0) + 1)
  return count
}

/** O menor preço da lista, escolhendo a barraca mais barata de cada coisa (`null` se falta). */
export function faiscaFinBestCost(config: FaiscaMercadoConfig): number | null {
  if (!config.order) return null
  let total = 0
  for (const wanted of config.order) {
    const prices = config.items.filter((item) => item.product === wanted).map((item) => item.price)
    if (!prices.length) return null
    total += Math.min(...prices)
  }
  return total
}

/** Todos os jeitos de escolher `size` itens diferentes (índices), em ordem. */
function choose(count: number, size: number): number[][] {
  if (size === 0) return [[]]
  const result: number[][] = []
  for (let first = 0; first <= count - size; first++)
    for (const rest of choose(count - first - 1, size - 1))
      result.push([first, ...rest.map((value) => value + first + 1)])
  return result
}

/** No caber: as escolhas de `pick` coisas diferentes que cabem nas moedinhas. */
export function faiscaFinFittingPicks(config: FaiscaMercadoConfig): string[][] {
  const pick = config.pick ?? 0
  return choose(config.items.length, pick)
    .map((indexes) => indexes.map((index) => config.items[index] as (typeof config.items)[number]))
    .filter((picked) => picked.reduce((sum, item) => sum + item.price, 0) <= config.coins)
    .map((picked) => picked.map((item) => item.id))
}

/** O cofrinho dia a dia: o saldo, se comprou o que queria e em que dia faltou moedinha. */
export function faiscaFinCofrinhoRun(
  config: FaiscaCofrinhoConfig,
  days: readonly (string | null)[],
): Readonly<{ balance: number; bought: number | null; short: number | null; tempted: string[] }> {
  let balance = 0
  let bought: number | null = null
  const tempted: string[] = []
  for (const [index, choice] of days.entries()) {
    balance += config.income[index] ?? 0
    if (choice === null) continue
    const price = config.items.find((item) => item.id === choice)?.price ?? 0
    if (price > balance) return { balance, bought, short: index, tempted }
    balance -= price
    if (choice === config.target) bought ??= index
    else tempted.push(choice)
  }
  return { balance, bought, short: null, tempted }
}

/** Guardando tudo, em que dia (1, 2, 3…) dá para comprar o que quer; `null` se não dá. */
export function faiscaFinDaysToSave(config: FaiscaCofrinhoConfig): number | null {
  const price = config.items.find((item) => item.id === config.target)?.price
  if (price === undefined) return null
  let saved = 0
  for (const [index, coins] of config.income.entries()) {
    saved += coins
    if (saved >= price) return index + 1
  }
  return null
}

// ── Validações (equipe) ──────────────────────────────────────────────────────────────────

/** Erro editorial na configuração de um jogo de dinheiro, ou `null`. */
export function faiscaFinConfigIssue(config: FaiscaFinConfig): [string[], string] | null {
  switch (config.mechanic) {
    case 'mercado':
      return mercadoIssue(config)
    case 'mochila':
      if (config.slots >= config.items.length)
        return [['slots'], 'Deixe coisas de fora: a mochila é menor que a prateleira.']
      if (config.coins !== undefined && config.items.some((item) => item.price === undefined))
        return [['items'], 'Com moedinhas, cada coisa tem preço.']
      if (config.coins === undefined && config.items.some((item) => item.price !== undefined))
        return [['coins'], 'Preço só com moedinhas.']
      return null
    case 'cofrinho': {
      const target = config.items.find((item) => item.id === config.target)
      if (!target) return [['target'], 'O que se quer comprar está na prateleira.']
      if (config.items.some((item) => item.stall))
        return [['items'], 'O cofrinho não tem barracas.']
      if (target.price <= (config.income[0] ?? 0))
        return [['target'], 'O que se quer comprar custa mais do que chega no primeiro dia.']
      const days = faiscaFinDaysToSave(config)
      if (days === null) return [['income'], 'Guardando tudo, a criança consegue comprar.']
      if (config.ask) {
        const first = config.income[0] ?? 0
        if (!first || config.income.some((coins) => coins !== first))
          return [['income'], 'Para prever, chega o mesmo tanto todo dia.']
        if (!config.options?.includes(days))
          return [['options'], 'As cartas precisam incluir em quantos dias.']
      } else if (config.options) return [['options'], 'Cartas só para prever os dias.']
      return null
    }
    case 'potes': {
      const kinds = config.jars.map((item) => item.kind).join(',')
      if (kinds !== FAISCA_FIN_JAR_KINDS.join(','))
        return [['jars'], 'Os potes são lanche, brincar e cofrinho, nessa ordem.']
      if (config.jars.some((item) => (item.need === undefined) !== (item.product === undefined)))
        return [['jars'], 'O pote que quer comprar mostra o que e quanto custa.']
      if (config.jars[2].need !== undefined) return [['jars'], 'O cofrinho não tem preço.']
      return null
    }
  }
}

function mercadoIssue(config: FaiscaMercadoConfig): [string[], string] | null {
  const stalls = config.items.filter((item) => item.stall).length
  if (stalls && stalls !== config.items.length)
    return [['items'], 'Com barracas, tudo fica em alguma barraca.']
  if (stalls && config.goal !== 'sobrar') return [['goal'], 'Barracas só para deixar sobrar mais.']
  if (config.goal === 'sobrar' && !stalls) return [['items'], 'Para comparar, use as barracas.']
  if (config.options && !config.ask) return [['options'], 'Cartas só com pergunta depois de pagar.']
  if (config.ask && !config.options) return [['options'], 'A pergunta vem com cartas.']
  if (config.goal === 'contar') {
    if (config.items.some((item) => item.price !== 1))
      return [['items'], 'No troca-troca, cada coisa custa uma moedinha.']
    if (config.order || config.pick) return [['goal'], 'O troca-troca não tem lista.']
    if (config.ask !== 'quantos') return [['ask'], 'Depois de trocar, conte quantas levou.']
    if (!config.options?.includes(config.coins))
      return [['options'], 'As cartas precisam incluir quantas coisas.']
    return null
  }
  if (config.ask === 'quantos') return [['ask'], '“Quantas levou” é do troca-troca.']
  if (config.goal === 'caber') {
    const pick = config.pick
    if (!pick || config.order) return [['pick'], 'No caber, diga quantas coisas escolher.']
    if (pick > config.items.length) return [['pick'], 'Tem que ter coisas para escolher.']
    if (!faiscaFinFittingPicks(config).length) return [['coins'], 'Alguma escolha cabe.']
    if (config.ask) return [['ask'], 'No caber, a sobra muda com a escolha: sem cartas.']
    return null
  }
  if (!config.order || config.pick) return [['order'], 'O pedido vem com a lista.']
  const best = faiscaFinBestCost(config)
  if (best === null) return [['order'], 'Tudo da lista está na prateleira.']
  if (best > config.coins) return [['coins'], 'As moedinhas pagam a lista.']
  if (config.goal === 'pedido') {
    const repeated = config.items.map((item) => item.product)
    if (new Set(repeated).size !== repeated.length)
      return [['items'], 'No pedido, cada coisa tem um preço só.']
  }
  if (config.goal === 'sobrar') {
    const worst = config.order.reduce(
      (sum, wanted) =>
        sum +
        Math.max(
          ...config.items.filter((item) => item.product === wanted).map((item) => item.price),
        ),
      0,
    )
    if (worst === best) return [['items'], 'As barracas precisam ter preços diferentes.']
  }
  if (config.ask === 'sobra' && !config.options?.includes(config.coins - best))
    return [['options'], 'As cartas precisam incluir a sobra.']
  return null
}

/** Erro editorial entre configuração e solução de um jogo de dinheiro, ou `null`. */
export function faiscaFinSolutionIssue(
  config: FaiscaFinConfig,
  solution: Solutions,
): string | null {
  if (config.mechanic === 'mochila' && solution.mechanic === 'mochila') {
    const ids = new Set(config.items.map((item) => item.id))
    if (solution.needs.some((item) => !ids.has(item))) return 'O que serve está na prateleira.'
    if (solution.needs.length < config.slots) return 'O que serve enche a mochila.'
    if (solution.notes?.some((note) => !ids.has(note.id) || solution.needs.includes(note.id)))
      return 'Os porquês são das coisas que não servem agora.'
    if (config.coins !== undefined) {
      const prices = solution.needs
        .map((item) => config.items.find((entry) => entry.id === item)?.price ?? 0)
        .sort((a, b) => a - b)
      const cheapest = prices.slice(0, config.slots).reduce((sum, price) => sum + price, 0)
      if (cheapest > config.coins) return 'A mochila certa cabe nas moedinhas.'
    }
    return null
  }
  if (config.mechanic === 'cofrinho' && solution.mechanic === 'cofrinho') {
    if (!config.ask !== (solution.answer === undefined))
      return 'A resposta dos dias vai só na rodada de prever.'
    if (solution.answer !== undefined && solution.answer !== faiscaFinDaysToSave(config))
      return 'A resposta não corresponde aos dias.'
    return null
  }
  if (config.mechanic === 'potes' && solution.mechanic === 'potes') {
    if (solution.accept.some((counts) => counts[0] + counts[1] + counts[2] !== config.coins))
      return 'Cada divisão usa todas as moedinhas.'
    return null
  }
  if (config.mechanic === 'mercado' && solution.mechanic === 'mercado') {
    const ids = new Set(config.items.map((item) => item.id))
    if (solution.notes?.some((note) => !ids.has(note.id)))
      return 'O porquê é de algo da prateleira.'
    return null
  }
  return 'A solução pertence a outra mecânica.'
}

// ── Estado (a jogada da criança) ─────────────────────────────────────────────────────────

export function createFaiscaFinPlay(config: FaiscaFinConfig): Plays {
  switch (config.mechanic) {
    case 'mercado':
      return { mechanic: 'mercado', cart: [], answer: null }
    case 'mochila':
      return { mechanic: 'mochila', bag: [] }
    case 'cofrinho':
      return { mechanic: 'cofrinho', days: [], answer: null }
    case 'potes':
      return { mechanic: 'potes', jars: [0, 0, 0] }
  }
}

/** A jogada não cabe no jogo: a mensagem; senão `null`. */
export function faiscaFinPlayIssue(config: FaiscaFinConfig, play: Plays): string | null {
  if (config.mechanic === 'mercado' && play.mechanic === 'mercado') {
    const ids = new Set(config.items.map((item) => item.id))
    if (play.cart.some((item) => !ids.has(item))) return 'Coisa desconhecida na sacola.'
    if (play.answer !== null && !config.options?.includes(play.answer)) return 'Carta desconhecida.'
    return null
  }
  if (config.mechanic === 'mochila' && play.mechanic === 'mochila') {
    const ids = new Set(config.items.map((item) => item.id))
    if (play.bag.some((item) => !ids.has(item))) return 'Coisa desconhecida na mochila.'
    if (play.bag.length > config.slots) return 'A mochila não cabe tanto.'
    return null
  }
  if (config.mechanic === 'cofrinho' && play.mechanic === 'cofrinho') {
    const ids = new Set(config.items.map((item) => item.id))
    if (play.days.length > config.income.length) return 'Dia fora da semana do cofrinho.'
    if (play.days.some((item) => item !== null && !ids.has(item))) return 'Compra desconhecida.'
    if (play.answer !== null && !config.options?.includes(play.answer)) return 'Carta desconhecida.'
    return null
  }
  if (config.mechanic === 'potes' && play.mechanic === 'potes') {
    if (play.jars[0] + play.jars[1] + play.jars[2] > config.coins)
      return 'Moedinhas demais nos potes.'
    return null
  }
  return 'A resposta pertence a outro jogo.'
}

/** Distingue uma jogada de dinheiro pronta para conferir de um começo vazio. */
export function faiscaFinAnswered(play: Plays): boolean {
  switch (play.mechanic) {
    case 'mercado':
      return play.cart.length > 0 || play.answer !== null
    case 'mochila':
      return play.bag.length > 0
    case 'cofrinho':
      return play.days.length > 0 || play.answer !== null
    case 'potes':
      return play.jars[0] + play.jars[1] + play.jars[2] > 0
  }
}
