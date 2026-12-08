// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { ensureMode } from './common'
import { consumerTool } from './consumer'

const cents = z.number().int().min(0).max(1000000)
const offerSchema = z
  .object({
    priceCents: cents,
    amount: z.number().int().min(1).max(10000),
    freightCents: cents,
    lossPercent: z.number().int().min(0).max(90),
  })
  .strict()
export const budgetSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('shop'),
      offerA: offerSchema,
      offerB: offerSchema,
      needed: z.number().int().min(1).max(10000),
      packsA: z.number().int().min(0).max(10000),
      packsB: z.number().int().min(0).max(10000),
      purchases: z.number().int().min(1).max(12),
    })
    .strict(),
  z
    .object({
      kind: z.literal('budget'),
      incomeCents: cents,
      fixedCents: cents,
      weeklyCents: cents,
      annualCents: cents,
      leisureCents: cents,
      includeLeisure: z.boolean(),
      emergencyCents: cents,
      goalCents: cents,
      alreadySavedCents: cents,
      months: z.number().int().min(1).max(24),
      contributionCents: cents,
    })
    .strict(),
  z
    .object({
      kind: z.literal('coins'),
      counts: z.array(z.number().int().min(0).max(20)).length(5),
    })
    .strict(),
])
export type BudgetState = z.infer<typeof budgetSchema>
export type LedgerState = Extract<
  BudgetState,
  {
    kind: 'budget'
  }
>
type BudgetDefinition = {
  title: string
  kind: BudgetState['kind']
  question: string
  target:
    | 'unit'
    | 'packs'
    | 'compare'
    | 'useful'
    | 'balance'
    | 'opportunity'
    | 'goal'
    | 'margin'
    | 'open'
    | 'change'
}
export const budgetDefinitions: Record<string, BudgetDefinition> = {
  'preco-unitario': {
    title: 'Compare a mesma unidade',
    kind: 'shop',
    target: 'unit',
    question:
      'As quantidades dos pacotes são dadas em gramas. Qual é o preço de 1 kg na oferta A, antes de frete e perdas? O pacote mais barato nem sempre tem o menor preço por kg.',
  },
  'pacotes-sobras-e-total': {
    title: 'Só vendem pacotes inteiros',
    kind: 'shop',
    target: 'packs',
    question:
      'Ajuste a quantidade de pacotes A para atender à necessidade com o menor número de pacotes. Qual é o custo total dessa compra, incluindo o frete uma única vez?',
  },
  'unidade-comum': {
    title: 'Gramas e quilogramas na mesma base',
    kind: 'shop',
    target: 'compare',
    question:
      'Compare o preço por kg das ofertas A e B, sem frete e perdas. Qual tem o menor preço unitário? A quantidade mostrada em kg representa exatamente os mesmos gramas do campo.',
  },
  'frete-perdas-e-condicoes': {
    title: 'O que chega e o que você paga',
    kind: 'shop',
    target: 'compare',
    question:
      'Compre só de uma oferta, em pacotes inteiros, para atender à quantidade útil necessária. Qual custa menos após considerar perdas e frete por pedido?',
  },
  'quantidade-util-e-frequencia': {
    title: 'Uma compra recorrente',
    kind: 'shop',
    target: 'useful',
    question:
      'Cada compra precisa atender à mesma quantidade útil. Qual é o custo total de usar a oferta A no número de compras indicado? Cada pedido paga seu próprio frete; sobras não passam ao pedido seguinte neste cenário.',
  },
  ofertas: {
    title: 'O menor percentual pode não ganhar',
    kind: 'shop',
    target: 'compare',
    question:
      'Compare os preços finais informados nas duas ofertas e as quantidades que realmente serão usadas. Qual compra atende à necessidade pelo menor total com frete e perdas?',
  },
  'entradas-e-saidas': {
    title: 'Quanto entra, quanto sai',
    kind: 'budget',
    target: 'balance',
    question:
      'Organize as entradas e saídas do mês. Qual é o saldo mensal depois de despesas e contribuição para a meta? Valores negativos indicam que o plano precisa mudar.',
  },
  'periodos-e-condicoes': {
    title: 'Compare o mesmo período',
    kind: 'budget',
    target: 'balance',
    question:
      'Converta as despesas para um mês deste cenário: 4 semanas de gastos semanais e 1/12 da despesa anual. Qual é o saldo mensal depois de todas as reservas?',
  },
  'categorias-sem-duplicar': {
    title: 'Cada saída aparece uma vez',
    kind: 'budget',
    target: 'balance',
    question:
      'As linhas representam gastos distintos. A reserva anual é um valor separado dos gastos fixos: não some novamente um subtotal. Qual é o saldo deste orçamento?',
  },
  'meta-prazo-contribuicao': {
    title: 'Uma meta com data',
    kind: 'budget',
    target: 'goal',
    question:
      'Sem rendimentos, qual é a menor contribuição mensal em reais para alcançar a meta no prazo, considerando o que já está guardado? Arredonde para cima ao centavo para não faltar dinheiro.',
  },
  'imprevistos-e-margem': {
    title: 'Quanto imprevisto cabe?',
    kind: 'budget',
    target: 'margin',
    question:
      'Qual é o maior imprevisto que cabe no orçamento sem ficar negativo, mantendo as despesas e a contribuição? A margem é calculada antes do imprevisto atual. Se o plano já estiver negativo, responda “não existe”.',
  },
  'receitas-despesas-saldo': {
    title: 'Um orçamento que fecha',
    kind: 'budget',
    target: 'balance',
    question:
      'Mude uma entrada ou uma despesa e observe o fluxo. Qual é o saldo mensal depois da contribuição para a meta?',
  },
  'custo-oportunidade': {
    title: 'Escolher uma coisa adia outra',
    kind: 'budget',
    target: 'opportunity',
    question:
      'Se o gasto mensal com lazer for direcionado à meta, quanto dinheiro adicional seria guardado ao longo do prazo? O cenário considera esse mesmo gasto em cada mês, sem rendimentos.',
  },
  'limites-e-prioridades': {
    title: 'Prioridades dentro do limite',
    kind: 'budget',
    target: 'open',
    question:
      'Ajuste lazer, contribuição e imprevisto para montar um plano que caiba na renda. Justifique quais despesas manteve e qual efeito sua decisão tem na meta.',
  },
  'metas-e-imprevistos': {
    title: 'Uma meta que resiste a mudanças',
    kind: 'budget',
    target: 'goal',
    question:
      'Calcule a contribuição mensal necessária para a meta. Depois confira se ela cabe no orçamento com o imprevisto; precisar de um valor não significa poder guardá-lo.',
  },
  'justificar-replanejamento': {
    title: 'Replanejar com critérios',
    kind: 'budget',
    target: 'open',
    question:
      'Compare o orçamento e a meta. Replaneje prazo, contribuição ou gasto opcional e explique o benefício e o custo de cada mudança.',
  },
  'moedas-preco-troco': {
    title: 'Pague e confira o troco',
    kind: 'coins',
    target: 'change',
    question:
      'Escolha moedas suficientes para pagar o preço indicado. Quanto deve voltar de troco, em reais? A montagem pode ter moedas diferentes e continuar correta.',
  },
}
export const coinCents = [10, 25, 50, 100, 200]
export function budgetDefinition(launch: ToolLaunch) {
  ensureMode(launch, 'L16', Object.keys(budgetDefinitions))
  const definition = budgetDefinitions[launch.mode]
  if (!definition) throw new Error('Roteiro de orçamento não publicado.')
  return definition
}
export function parseBudget(launch: ToolLaunch, raw: unknown) {
  const definition = budgetDefinition(launch)
  const state = budgetSchema.parse(raw)
  if (state.kind !== definition.kind) throw new Error('Representação financeira incompatível.')
  if (
    state.kind === 'shop' &&
    (Math.floor((state.offerA.amount * (100 - state.offerA.lossPercent)) / 100) < 1 ||
      Math.floor((state.offerB.amount * (100 - state.offerB.lossPercent)) / 100) < 1)
  )
    throw new Error('Cada pacote deve fornecer ao menos 1 g útil.')
  if (state.kind === 'budget' && state.alreadySavedCents > state.goalCents)
    throw new Error(
      'O valor já guardado não pode superar a meta deste roteiro; aumente a meta primeiro.',
    )
  return state
}
export function offerMetrics(offer: z.infer<typeof offerSchema>, needed: number, packs: number) {
  const usefulPerPack = Math.floor((offer.amount * (100 - offer.lossPercent)) / 100)
  const minimumPacks = Math.ceil(needed / usefulPerPack)
  return {
    unitCentsPerKg: (offer.priceCents * 1000) / offer.amount,
    usefulPerPack,
    minimumPacks,
    minimumTotalCents: minimumPacks * offer.priceCents + offer.freightCents,
    chosenUseful: packs * usefulPerPack,
    chosenTotalCents: packs * offer.priceCents + (packs > 0 ? offer.freightCents : 0),
    surplus: packs * usefulPerPack - needed,
  }
}
export function ledgerMetrics(state: LedgerState) {
  const annualReserveCents = Math.ceil(state.annualCents / 12)
  const expensesCents =
    state.fixedCents +
    state.weeklyCents * 4 +
    annualReserveCents +
    (state.includeLeisure ? state.leisureCents : 0)
  const beforeEmergencyCents = state.incomeCents - expensesCents - state.contributionCents
  const contributionNeededCents = Math.ceil(
    (state.goalCents - state.alreadySavedCents) / state.months,
  )
  return {
    annualReserveCents,
    expensesCents,
    beforeEmergencyCents,
    balanceCents: beforeEmergencyCents - state.emergencyCents,
    contributionNeededCents,
    projectedSavedCents: state.alreadySavedCents + state.contributionCents * state.months,
    affordableContributionCents: state.incomeCents - expensesCents - state.emergencyCents,
  }
}
export function coinPrice(launch: ToolLaunch) {
  return launch.grade <= 3 ? 150 + launch.variant * 75 : launch.variant === 0 ? 375 : 625
}
export function coinTotal(
  state: Extract<
    BudgetState,
    {
      kind: 'coins'
    }
  >,
) {
  return state.counts.reduce((sum, count, index) => sum + count * (coinCents[index] ?? 0), 0)
}
const shoppingTool: ToolModule = {
  family: 'L16',
  modes: Object.keys(budgetDefinitions),
  parse: parseBudget,
}
export const budgetTool: ToolModule = {
  family: 'L16',
  modes: [...shoppingTool.modes, ...consumerTool.modes],
  parse: (launch, raw) =>
    (consumerTool.modes.includes(launch.mode) ? consumerTool : shoppingTool).parse(launch, raw),
}
