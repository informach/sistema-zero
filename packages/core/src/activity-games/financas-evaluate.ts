import type { FaiscaGameEvaluation } from './evaluate'
import {
  FAISCA_FIN_JAR_NAMES,
  FAISCA_FIN_PRODUCT_NAMES,
  FAISCA_FIN_STALL_NAMES,
  type FaiscaCofrinhoConfig,
  type FaiscaFinConfig,
  type FaiscaFinPlayOf,
  type FaiscaFinProduct,
  type FaiscaFinSolutionOf,
  type FaiscaMercadoConfig,
  type FaiscaMochilaConfig,
  type FaiscaPotesConfig,
  faiscaFinBestCost,
  faiscaFinCofrinhoRun,
  faiscaFinCount,
  faiscaFinProductWithArticle,
  faiscaFinSpent,
} from './financas-schemas'
import type { ActivityFaiscaGameState, FaiscaGameSolution } from './schemas'
import { faiscaCapitalize, faiscaNumberWord } from './speech'

/**
 * A conferência dos jogos de dinheiro (Educação financeira · Faísca · Básico), só no servidor.
 * Nunca diz “errado”: a fala aponta o que olhar (a moedinha que faltou, o pote que ainda não paga).
 */
const ok = (feedback: string, summary: string): FaiscaGameEvaluation => ({
  result: 'passed',
  feedback,
  summary,
})
const notYet = (
  feedback: string,
  summary: string,
  marks?: readonly string[],
): FaiscaGameEvaluation => ({
  result: 'not_yet',
  feedback,
  summary,
  ...(marks?.length ? { marks: marks.slice(0, 60) } : {}),
})

const coins = (value: number) =>
  value === 1 ? 'uma moedinha' : `${faiscaNumberWord(value, true)} moedinhas`

function whyOf(
  solution: Readonly<{ whys?: readonly Readonly<{ value: number; text: string }>[] }>,
  answer: number,
  fallback: string,
): string {
  return solution.whys?.find((item) => item.value === answer)?.text ?? fallback
}

function noteOf(
  solution: Readonly<{ notes?: readonly Readonly<{ id: string; text: string }>[] }>,
  id: string,
): string | null {
  return solution.notes?.find((item) => item.id === id)?.text ?? null
}

/** A conferência de um jogo de dinheiro; `null` quando o jogo é de outra biblioteca. */
export function evaluateFaiscaFinancas(
  config: FaiscaFinConfig | { mechanic: string },
  solution: FaiscaGameSolution,
  state: ActivityFaiscaGameState,
): FaiscaGameEvaluation | null {
  const play = state.play
  if (
    config.mechanic === 'mercado' &&
    play.mechanic === 'mercado' &&
    solution.mechanic === 'mercado'
  )
    return mercado(config as FaiscaMercadoConfig, solution, play)
  if (
    config.mechanic === 'mochila' &&
    play.mechanic === 'mochila' &&
    solution.mechanic === 'mochila'
  )
    return mochila(config as FaiscaMochilaConfig, solution, play)
  if (
    config.mechanic === 'cofrinho' &&
    play.mechanic === 'cofrinho' &&
    solution.mechanic === 'cofrinho'
  )
    return cofrinho(config as FaiscaCofrinhoConfig, solution, play)
  if (config.mechanic === 'potes' && play.mechanic === 'potes' && solution.mechanic === 'potes')
    return potes(config as FaiscaPotesConfig, solution, play)
  return null
}

function mercado(
  config: FaiscaMercadoConfig,
  solution: FaiscaFinSolutionOf<'mercado'>,
  play: FaiscaFinPlayOf<'mercado'>,
): FaiscaGameEvaluation {
  const done = solution.explanation
  const spent = faiscaFinSpent(config.items, play.cart)
  const summary = `Sacola de ${spent}, com ${config.coins} moedinhas.`
  const productOf = (itemId: string) =>
    config.items.find((item) => item.id === itemId)?.product as FaiscaFinProduct
  if (!play.cart.length)
    return notYet(
      config.goal === 'contar'
        ? 'Toque numa fruta para trocar uma moedinha por ela.'
        : 'Ponha na sacola o que você quer levar.',
      'Sacola vazia.',
    )
  if (spent > config.coins)
    return notYet(
      `Faltou moedinha! A sacola custa ${coins(spent)} e você tem ${coins(config.coins)}. Tire alguma coisa.`,
      summary,
      [...new Set(play.cart)],
    )
  const answerSummary = play.answer === null ? summary : `${summary} Carta ${play.answer}.`

  if (config.goal === 'contar') {
    if (spent < config.coins)
      return notYet(`Ainda tem ${coins(config.coins - spent)} na sua mão. Troque todas!`, summary)
    if (play.answer === null) return notYet('Agora conte: quantas frutas você levou?', summary)
    if (play.answer !== play.cart.length)
      return notYet(
        whyOf(solution, play.answer, 'Conte as frutas da cesta, uma de cada vez.'),
        answerSummary,
        [`carta-${play.answer}`],
      )
    return ok(done, `${play.cart.length} frutas por ${coins(spent)}.`)
  }

  if (config.goal === 'caber') {
    const pick = config.pick ?? 1
    if (new Set(play.cart).size !== play.cart.length)
      return notYet('Escolha coisas diferentes, uma de cada.', summary, play.cart)
    if (play.cart.length < pick)
      return notYet(`Escolha ${faiscaNumberWord(pick, true)} coisas. Ainda cabe mais uma!`, summary)
    if (play.cart.length > pick)
      return notYet(`São só ${faiscaNumberWord(pick, true)} coisas. Tire uma.`, summary, play.cart)
    return ok(done, `${play.cart.length} coisas por ${coins(spent)}.`)
  }

  // pedido e sobrar: a lista.
  const want = faiscaFinCount(config.order ?? [])
  const have = faiscaFinCount(play.cart.map(productOf))
  for (const [wanted, count] of want) {
    if ((have.get(wanted) ?? 0) < count)
      return notYet(
        `Falta ${faiscaFinProductWithArticle(wanted as FaiscaFinProduct)} na sacola. Olhe a lista.`,
        summary,
      )
  }
  for (const [product, count] of have) {
    if (count > (want.get(product) ?? 0)) {
      const name = FAISCA_FIN_PRODUCT_NAMES[product as FaiscaFinProduct]
      const extra = play.cart.filter((itemId) => productOf(itemId) === product)
      return notYet(
        want.has(product)
          ? `Tem ${name.plural} demais. Confira a lista.`
          : `${faiscaCapitalize(faiscaFinProductWithArticle(product as FaiscaFinProduct))} não está na lista.`,
        summary,
        [...new Set(extra)],
      )
    }
  }
  if (config.goal === 'sobrar') {
    const best = faiscaFinBestCost(config) ?? spent
    if (spent > best) {
      const pricey = play.cart.filter((itemId) => {
        const item = config.items.find((entry) => entry.id === itemId)
        return config.items.some(
          (other) => other.product === item?.product && other.price < (item?.price ?? 0),
        )
      })
      const first = config.items.find((item) => item.id === pricey[0])
      const where = first?.stall ? ` Na ${FAISCA_FIN_STALL_NAMES[first.stall]} custa mais.` : ''
      return notYet(
        `Dá para sobrar mais moedinha!${where} Compare o preço nas duas barracas.`,
        summary,
        [...new Set(pricey)],
      )
    }
  }
  if (config.ask === 'sobra') {
    const left = config.coins - spent
    if (play.answer === null)
      return notYet('Pagou! Agora conte: quantas moedinhas sobraram?', summary)
    if (play.answer !== left)
      return notYet(
        whyOf(solution, play.answer, 'Conte as moedinhas que ficaram na sua mão.'),
        answerSummary,
        [`carta-${play.answer}`],
      )
    return ok(done, `Pagou ${spent}, sobraram ${left}.`)
  }
  return ok(done, `Pagou ${spent}.`)
}

function mochila(
  config: FaiscaMochilaConfig,
  solution: FaiscaFinSolutionOf<'mochila'>,
  play: FaiscaFinPlayOf<'mochila'>,
): FaiscaGameEvaluation {
  const summary = `${play.bag.length} de ${config.slots} na mochila.`
  const outside = play.bag.filter((itemId) => !solution.needs.includes(itemId))
  const first = outside[0]
  if (first) {
    const item = config.items.find((entry) => entry.id === first)
    const name = item ? faiscaFinProductWithArticle(item.product) : 'isso'
    return notYet(
      noteOf(solution, first) ?? `Agora ${name} não ajuda. Pense no que vai acontecer.`,
      summary,
      outside,
    )
  }
  if (play.bag.length < config.slots)
    return notYet(
      config.slots - play.bag.length === 1
        ? 'Ainda cabe uma coisa na mochila.'
        : `Ainda cabem ${faiscaNumberWord(config.slots - play.bag.length, true)} coisas na mochila.`,
      summary,
    )
  if (config.coins !== undefined) {
    const spent = faiscaFinSpent(config.items, play.bag)
    if (spent > config.coins)
      return notYet(
        `Faltou moedinha! Isso custa ${coins(spent)} e você tem ${coins(config.coins)}. Troque uma coisa por outra mais barata.`,
        `${summary} Custa ${spent}.`,
        [...play.bag],
      )
  }
  return ok(solution.explanation, `Mochila pronta: ${play.bag.length} coisas.`)
}

function cofrinho(
  config: FaiscaCofrinhoConfig,
  solution: FaiscaFinSolutionOf<'cofrinho'>,
  play: FaiscaFinPlayOf<'cofrinho'>,
): FaiscaGameEvaluation {
  const target = config.items.find((item) => item.id === config.target)
  const wanted = target ? faiscaFinProductWithArticle(target.product) : 'o que você quer'
  if (config.ask) {
    const days = solution.answer ?? 0
    if (play.answer === null) return notYet('Toque numa carta: em quantos dias?', 'Sem carta.')
    if (play.answer !== days)
      return notYet(
        whyOf(
          solution,
          play.answer,
          'Conte as moedinhas que entram a cada dia, até pagar o preço.',
        ),
        `Carta ${play.answer}.`,
        [`carta-${play.answer}`],
      )
    return ok(solution.explanation, `${days} dias.`)
  }
  const run = faiscaFinCofrinhoRun(config, play.days)
  const summary = `${play.days.length} dias, ${run.balance} no cofrinho.`
  if (run.short !== null)
    return notYet('Faltou moedinha nesse dia. Guarde mais um pouco antes de comprar.', summary, [
      `dia-${run.short}`,
    ])
  if (run.bought !== null) return ok(solution.explanation, `Comprou no dia ${run.bought + 1}.`)
  const tempted = run.tempted[0]
  if (tempted) {
    const item = config.items.find((entry) => entry.id === tempted)
    const name = item ? faiscaFinProductWithArticle(item.product) : 'a outra compra'
    return notYet(
      `${faiscaCapitalize(name)} gastou as moedinhas que eram para ${wanted}. Tente de novo guardando tudo.`,
      summary,
      [...new Set(run.tempted)],
    )
  }
  if (play.days.length < config.income.length)
    return notYet(`Siga guardando: ainda não deu para comprar ${wanted}.`, summary)
  return notYet(`Você juntou! Toque em ${wanted} para comprar.`, summary)
}

function potes(
  config: FaiscaPotesConfig,
  solution: FaiscaFinSolutionOf<'potes'>,
  play: FaiscaFinPlayOf<'potes'>,
): FaiscaGameEvaluation {
  const [lanche, brincar, guardar] = play.jars
  const placed = lanche + brincar + guardar
  const summary = `Lanche ${lanche}, brincar ${brincar}, cofrinho ${guardar}.`
  if (placed < config.coins)
    return notYet(
      `Ainda tem ${coins(config.coins - placed)} fora dos potes. Cada moedinha vai para um lugar.`,
      summary,
    )
  if (solution.accept.some((counts) => counts.every((count, index) => count === play.jars[index])))
    return ok(solution.explanation, summary)
  for (const [index, jar] of config.jars.entries()) {
    const count = play.jars[index] ?? 0
    if (jar.need === undefined || !jar.product) continue
    const name = faiscaFinProductWithArticle(jar.product)
    if (count < jar.need && solution.accept.every((counts) => (counts[index] ?? 0) >= jar.need!))
      return notYet(
        `O ${FAISCA_FIN_JAR_NAMES[jar.kind]} ainda não paga ${name}: custa ${coins(jar.need)}.`,
        summary,
        [`pote-${index}`],
      )
    if (count > jar.need)
      return notYet(
        `O ${FAISCA_FIN_JAR_NAMES[jar.kind]} tem mais do que ${name} custa. O que sobra pode ir para o cofrinho.`,
        summary,
        [`pote-${index}`],
      )
  }
  return notYet('Olhe de novo o preço que está em cada pote.', summary)
}
