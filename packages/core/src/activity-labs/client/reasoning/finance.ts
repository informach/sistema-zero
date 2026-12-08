// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { ensureMode } from './common'

const moneyValue = z.number().int().min(0).max(100000000)
export const financeSchema = z
  .object({
    principalCents: moneyValue,
    rateBps: z.number().int().min(-500).max(500),
    periods: z.number().int().min(1).max(36),
    contributionCents: moneyValue,
    timing: z.enum(['beginning', 'end']),
    inflationBps: z.number().int().min(-500).max(1000),
    feeCents: moneyValue,
    taxBps: z.number().int().min(0).max(5000),
    downCents: moneyValue,
    installmentCents: moneyValue,
    portfolioA: z.number().int().min(0).max(100),
    returnABps: z.number().int().min(-10000).max(10000),
    returnBBps: z.number().int().min(-10000).max(10000),
    priceCents: z.number().int().min(1).max(1000000),
    variableCostCents: moneyValue,
    fixedCostCents: moneyValue,
    liquidityMonths: z.number().int().min(0).max(36),
    deadlineMonths: z.number().int().min(0).max(36),
    flows: z
      .array(
        z
          .object({
            id: z.number().int().min(1).max(1000000),
            month: z.number().int().min(0).max(36),
            cents: z.number().int().min(-100000000).max(100000000),
          })
          .strict(),
      )
      .min(1)
      .max(12),
    assumptions: z.array(z.enum(['taxa', 'liquidez', 'custos', 'risco', 'inflacao'])).max(5),
  })
  .strict()
export type FinanceState = z.infer<typeof financeSchema>
export type FinanceMetric =
  | 'simple'
  | 'compound'
  | 'contributions'
  | 'credit'
  | 'present'
  | 'installments'
  | 'flows'
  | 'real'
  | 'basket'
  | 'net'
  | 'return'
  | 'portfolio'
  | 'average'
  | 'breakeven'
  | 'annual-rate'
  | 'liquidity'
  | 'open'
export type FinanceField =
  | 'principalCents'
  | 'rateBps'
  | 'periods'
  | 'contributionCents'
  | 'inflationBps'
  | 'feeCents'
  | 'taxBps'
  | 'downCents'
  | 'installmentCents'
  | 'portfolioA'
  | 'returnABps'
  | 'returnBBps'
  | 'priceCents'
  | 'variableCostCents'
  | 'fixedCostCents'
  | 'liquidityMonths'
  | 'deadlineMonths'
type FinanceDefinition = {
  title: string
  question: string
  metric: FinanceMetric
  fields: FinanceField[]
  display?: 'timeline' | 'portfolio' | 'basket' | 'risk' | 'business'
}
const growthFields: FinanceField[] = ['principalCents', 'rateBps', 'periods']
const riskFields: FinanceField[] = [
  'principalCents',
  'portfolioA',
  'returnABps',
  'returnBBps',
  'liquidityMonths',
  'deadlineMonths',
]
export const financeDefinitions: Record<string, FinanceDefinition> = {
  'juros-simples': {
    title: 'Juros sempre sobre o capital inicial',
    question:
      'Qual é o montante no final do prazo, com juros simples mensais? Observe que o acréscimo de cada mês é constante.',
    metric: 'simple',
    fields: growthFields,
  },
  'juros-compostos': {
    title: 'Juros sobre o saldo de cada mês',
    question:
      'Qual é o montante no final do prazo, com juros compostos mensais? Compare a base de cálculo de dois meses consecutivos.',
    metric: 'compound',
    fields: growthFields,
  },
  'entrada-e-parcelas': {
    title: 'O total pago inclui a entrada',
    question:
      'Qual é o total nominal pago pela compra, somando a entrada no mês zero e todas as parcelas mensais iguais? Compare-o com o preço à vista. O total nominal não desconta datas diferentes.',
    metric: 'credit',
    fields: ['principalCents', 'downCents', 'installmentCents', 'periods'],
  },
  'divida-versus-poupar': {
    title: 'Duas estratégias na mesma data',
    question:
      'Compare o custo do crédito com a estratégia de guardar o valor da parcela ao final de cada mês. Explique o efeito da data em que o bem fica disponível e do custo de esperar.',
    metric: 'open',
    fields: ['principalCents', 'rateBps', 'periods', 'downCents', 'installmentCents'],
  },
  'comparar-creditos': {
    title: 'Preço à vista e valor presente das parcelas',
    question:
      'Pela taxa mensal informada, qual é o valor presente da entrada e das parcelas? A entrada ocorre hoje e a primeira parcela no final do primeiro mês. Compare depois com o preço à vista.',
    metric: 'installments',
    fields: ['principalCents', 'rateBps', 'downCents', 'installmentCents', 'periods'],
  },
  'cesta-e-poder-compra': {
    title: 'A mesma cesta, novos preços',
    question:
      'A cesta inicial tem os pesos indicados para os grupos A e B. Qual é a variação percentual do custo da mesma cesta após os reajustes? As quantidades compradas permanecem iguais.',
    metric: 'basket',
    fields: ['principalCents', 'portfolioA', 'returnABps', 'returnBBps'],
    display: 'basket',
  },
  'nominal-real': {
    title: 'O saldo cresce mais que os preços?',
    question:
      'Qual é a variação real percentual do poder de compra no prazo? Use o fator do rendimento nominal dividido pelo fator da inflação acumulada; subtrair taxas é apenas aproximação.',
    metric: 'real',
    fields: [...growthFields, 'inflationBps'],
  },
  'indice-ponderado': {
    title: 'Itens diferentes têm pesos diferentes',
    question:
      'Calcule o índice percentual de reajuste da cesta de quantidades fixas. Use a participação inicial de cada grupo no custo total.',
    metric: 'basket',
    fields: ['principalCents', 'portfolioA', 'returnABps', 'returnBBps'],
    display: 'basket',
  },
  'valores-no-tempo': {
    title: 'Um gráfico em reais de hoje',
    question:
      'Qual é a variação real percentual no prazo? Compare a curva nominal com a curva corrigida pela inflação mensal informada.',
    metric: 'real',
    fields: [...growthFields, 'inflationBps'],
  },
  'analisar-afirmacoes': {
    title: 'Crescer em reais basta para enriquecer?',
    question:
      'Use as curvas nominal e real para avaliar a frase “se o saldo aumentou em reais, o poder de compra aumentou”. Declare em quais condições ela é verdadeira ou falsa.',
    metric: 'open',
    fields: [...growthFields, 'inflationBps'],
  },
  'rendimento-e-premissas': {
    title: 'Uma projeção depende das hipóteses',
    question:
      'Qual é o montante projetado sob taxa mensal constante e capitalização composta? Identifique a hipótese que permite prolongar a curva.',
    metric: 'compound',
    fields: growthFields,
  },
  'crescimento-e-aportes': {
    title: 'O momento do aporte muda o resultado',
    question:
      'Qual é o saldo após os meses indicados, com aportes mensais iguais? Compare aportar no início e no fim de cada mês.',
    metric: 'contributions',
    fields: [...growthFields, 'contributionCents'],
  },
  'risco-liquidez-prazo': {
    title: 'O dinheiro estará disponível a tempo?',
    question:
      'O recurso fica disponível no fim da carência indicada. Ele atende à data da necessidade? Esta comparação de datas não elimina o risco de perda.',
    metric: 'liquidity',
    fields: riskFields,
    display: 'risk',
  },
  diversificacao: {
    title: 'Distribuir sem prometer ausência de risco',
    question:
      'Compare carteiras com pesos diferentes nos dois ativos do cenário. Explique como perdas simultâneas podem atingir até uma carteira diversificada.',
    metric: 'open',
    fields: riskFields,
    display: 'portfolio',
  },
  'objetivos-custos-cenarios': {
    title: 'O objetivo muda a comparação',
    question:
      'Compare montante líquido, prazo de disponibilidade e cenários de retorno. Justifique uma escolha para o objetivo informado, indicando o que mudaria sua conclusão.',
    metric: 'open',
    fields: [...growthFields, 'feeCents', 'taxBps', 'liquidityMonths', 'deadlineMonths'],
    display: 'risk',
  },
  'linear-exponencial': {
    title: 'Acréscimo fixo ou crescimento proporcional',
    question:
      'Qual é o montante composto no final do prazo? Compare sua curva com os juros simples sobre o mesmo capital, taxa mensal e prazo.',
    metric: 'compound',
    fields: growthFields,
  },
  'parametros-graficos': {
    title: 'O que cada parâmetro muda na curva',
    question:
      'Mude capital, taxa ou prazo separadamente. Qual é o montante composto da configuração atual? Observe intercepto, crescimento e horizonte.',
    metric: 'compound',
    fields: growthFields,
  },
  'ponto-equilibrio': {
    title: 'Receita cobre o custo?',
    question:
      'Quantas unidades inteiras precisam ser vendidas para que a receita cubra custo fixo e custo variável? O preço e o custo por unidade são constantes. Se não houver equilíbrio, responda “não existe”.',
    metric: 'breakeven',
    fields: ['fixedCostCents', 'priceCents', 'variableCostCents'],
    display: 'business',
  },
  'taxas-equivalentes': {
    title: 'Uma taxa mensal vira uma taxa anual',
    question:
      'Qual é a taxa efetiva equivalente em 12 meses? Capitalização composta: não basta multiplicar a taxa mensal por 12.',
    metric: 'annual-rate',
    fields: ['rateBps'],
  },
  'modelar-premissas': {
    title: 'Escolha o modelo e declare seus limites',
    question:
      'Compare as curvas simples e composta. Diga que hipótese sobre a base de juros faz cada modelo adequado e quais dados faltariam para modelar uma situação real.',
    metric: 'open',
    fields: growthFields,
  },
  'presente-futuro': {
    title: 'Trazer um valor futuro para hoje',
    question:
      'O valor principal será recebido ao final do prazo. Qual é seu valor presente pela taxa composta mensal informada? Mantenha as datas explícitas.',
    metric: 'present',
    fields: growthFields,
  },
  'valor-presente-parcelas': {
    title: 'Cada parcela tem sua data',
    question:
      'Qual é o valor presente da entrada e das parcelas? A entrada é no mês 0; as parcelas iguais vencem nos meses 1 até o prazo informado.',
    metric: 'installments',
    fields: ['rateBps', 'periods', 'downCents', 'installmentCents'],
  },
  'antecipacao-atraso': {
    title: 'Mudar a data muda a comparação',
    question:
      'Um pagamento principal está previsto para o fim do prazo. Qual valor hoje é equivalente a ele pela taxa mensal indicada? Compare antecipar com capitalizar novamente até a data original.',
    metric: 'present',
    fields: growthFields,
  },
  'fluxos-em-datas': {
    title: 'Entradas e saídas em datas diferentes',
    question:
      'Qual é o valor presente líquido dos fluxos? Entradas são positivas; saídas são negativas. Traga cada fluxo ao mês 0 pela mesma taxa mensal.',
    metric: 'flows',
    fields: ['rateBps'],
    display: 'timeline',
  },
  'comparar-premissas': {
    title: 'A mesma sequência, outra taxa',
    question:
      'Mude a taxa de comparação e observe o valor presente dos fluxos. Explique por que uma escolha pode mudar e indique a hipótese que sustenta sua conclusão.',
    metric: 'open',
    fields: ['rateBps'],
    display: 'timeline',
  },
  'prefixado-posfixado-inflacao': {
    title: 'Taxa definida, indexada ou ligada à inflação',
    question:
      'O cenário A aplica a taxa mensal informada; o cenário B acompanha a inflação mais um adicional mensal de 0,5%, multiplicando os fatores. Compare-os e explique por que uma taxa futura indexada depende de hipótese.',
    metric: 'open',
    fields: [...growthFields, 'inflationBps'],
  },
  'prazo-carencia-liquidez': {
    title: 'Vencimento não é disponibilidade imediata',
    question:
      'Pela carência informada, será possível usar o dinheiro até o mês da necessidade? A disponibilidade acontece no fim do mês de carência.',
    metric: 'liquidity',
    fields: ['liquidityMonths', 'deadlineMonths'],
    display: 'risk',
  },
  'impostos-taxas-liquido': {
    title: 'Do valor bruto ao valor líquido',
    question:
      'Qual é o montante líquido no resgate? Neste modelo, a taxa de imposto didática incide só sobre rendimento positivo; a tarifa fixa é cobrada no resgate. Arredonde apenas o resultado final aos centavos.',
    metric: 'net',
    fields: [...growthFields, 'feeCents', 'taxBps'],
  },
  'credito-garantias': {
    title: 'Garantia exige condições',
    question:
      'Dois emissores podem ter a mesma projeção e riscos diferentes. Liste quais condições precisaria conhecer sobre emissor, cobertura, limite e prazo de ressarcimento antes de concluir que existe proteção adequada.',
    metric: 'open',
    fields: ['principalCents', 'liquidityMonths', 'deadlineMonths'],
    display: 'risk',
  },
  'comparar-objetivos': {
    title: 'Um bom cenário para qual objetivo?',
    question:
      'Compare o valor líquido e a data disponível com a necessidade. Justifique a adequação ao objetivo e diga quais custos ou riscos ainda precisam ser conhecidos.',
    metric: 'open',
    fields: [...growthFields, 'feeCents', 'taxBps', 'liquidityMonths', 'deadlineMonths'],
    display: 'risk',
  },
  'preco-retorno': {
    title: 'Variação do preço e retorno',
    question:
      'Qual é o retorno percentual entre o preço inicial e o preço final? Não há dividendos, impostos nem tarifas neste modo. Relacione o valor ganho ou perdido com o preço inicial.',
    metric: 'return',
    fields: ['principalCents', 'priceCents'],
    display: 'portfolio',
  },
  'oscilacao-perdas': {
    title: 'Subir depois de cair',
    question:
      'Aplique primeiro o retorno A e depois o retorno B ao saldo restante. Qual é o retorno percentual acumulado? Uma alta e uma queda do mesmo percentual não se anulam.',
    metric: 'average',
    fields: ['principalCents', 'returnABps', 'returnBBps'],
    display: 'portfolio',
  },
  'pesos-carteira': {
    title: 'O retorno de uma carteira',
    question:
      'Os dois retornos ocorrem no mesmo período. Qual é o retorno percentual da carteira, usando os pesos iniciais? Não há rebalanceamento, aportes nem custos neste modo.',
    metric: 'portfolio',
    fields: ['principalCents', 'portfolioA', 'returnABps', 'returnBBps'],
    display: 'portfolio',
  },
  'medias-e-passado': {
    title: 'A média aritmética não é o crescimento composto',
    question:
      'Aplique os retornos A e B em dois meses consecutivos. Qual é o retorno acumulado? Compare a média aritmética com a taxa constante equivalente; o histórico não garante o próximo retorno.',
    metric: 'average',
    fields: ['principalCents', 'returnABps', 'returnBBps'],
    display: 'portfolio',
  },
  'cenarios-carteira': {
    title: 'Pesos diante de cenários diferentes',
    question:
      'Varie pesos e retornos e compare os três cenários. Justifique qual perda sua conclusão admite e por que o cenário central não é uma promessa.',
    metric: 'open',
    fields: riskFields,
    display: 'portfolio',
  },
  'dados-premissas-faltantes': {
    title: 'O que sabemos e o que estamos supondo?',
    question:
      'Marque as informações que precisam ser confirmadas. Explique quais são dados do cenário, quais são hipóteses e quais informações faltam para uma decisão.',
    metric: 'open',
    fields: [...growthFields, 'feeCents', 'liquidityMonths', 'deadlineMonths'],
    display: 'risk',
  },
  sensibilidade: {
    title: 'Uma mudança de cada vez',
    question:
      'Mude apenas a taxa mensal e compare as curvas para taxa menor, central e maior. Qual é o montante do cenário central no prazo indicado? A diferença entre cenários mostra sensibilidade, não uma faixa garantida.',
    metric: 'compound',
    fields: growthFields,
  },
  'tres-cenarios': {
    title: 'Adverso, central e favorável',
    question:
      'Compare três trajetórias: taxa mensal 1 ponto percentual abaixo, igual e 1 ponto acima da hipótese central. Apresente uma conclusão que continue explícita sobre qual cenário está sendo usado.',
    metric: 'open',
    fields: growthFields,
  },
  'multiplos-criterios': {
    title: 'Não existe uma só coluna na decisão',
    question:
      'Compare retorno, custo e disponibilidade. Explique um compromisso entre os critérios e qual prioridade decorre da data da necessidade.',
    metric: 'open',
    fields: [...growthFields, 'feeCents', 'taxBps', 'liquidityMonths', 'deadlineMonths'],
    display: 'risk',
  },
  'conclusao-condicional': {
    title: 'Se as hipóteses mudarem…',
    question:
      'Escreva uma conclusão no formato “Se …, então …; caso …, a escolha muda”. Teste no controle pelo menos uma mudança que poderia alterar a conclusão.',
    metric: 'open',
    fields: [...growthFields, 'inflationBps', 'feeCents', 'liquidityMonths', 'deadlineMonths'],
    display: 'risk',
  },
}
export function financeDefinition(launch: ToolLaunch) {
  ensureMode(launch, 'L17', Object.keys(financeDefinitions))
  const definition = financeDefinitions[launch.mode]
  if (!definition) throw new Error('Cenário financeiro não publicado.')
  return definition
}
export function parseFinance(launch: ToolLaunch, raw: unknown) {
  financeDefinition(launch)
  const state = financeSchema.parse(raw)
  if (new Set(state.flows.map((flow) => flow.id)).size !== state.flows.length)
    throw new Error('Cada fluxo precisa ter uma identidade distinta.')
  if (new Set(state.assumptions).size !== state.assumptions.length)
    throw new Error('Uma premissa não deve aparecer repetida.')
  if (
    state.principalCents === 0 &&
    ['real', 'return', 'portfolio', 'average', 'basket'].includes(financeDefinition(launch).metric)
  )
    throw new Error('A base de comparação percentual deve ser maior que zero.')
  return state
}
/** No intermediate monetary rounding: this is an explicit mathematical projection. */
export function compoundCents(principalCents: number, rateBps: number, months: number) {
  return principalCents * (1 + rateBps / 10000) ** months
}
export function simpleCents(principalCents: number, rateBps: number, months: number) {
  return principalCents * (1 + (rateBps / 10000) * months)
}
export function contributionBalance(
  state: Pick<FinanceState, 'principalCents' | 'rateBps' | 'contributionCents' | 'timing'>,
  months: number,
) {
  let value = state.principalCents
  for (let month = 1; month <= months; month++)
    value =
      state.timing === 'beginning'
        ? (value + state.contributionCents) * (1 + state.rateBps / 10000)
        : value * (1 + state.rateBps / 10000) + state.contributionCents
  return value
}
export function presentValue(
  flows: readonly {
    month: number
    cents: number
  }[],
  rateBps: number,
) {
  return flows.reduce((sum, flow) => sum + flow.cents / (1 + rateBps / 10000) ** flow.month, 0)
}
export function financialMetrics(state: FinanceState) {
  const future = compoundCents(state.principalCents, state.rateBps, state.periods)
  const gain = future - state.principalCents
  const tax = (Math.max(0, gain) * state.taxBps) / 10000
  const rateA = state.returnABps / 10000
  const rateB = state.returnBBps / 10000
  const weightedReturn = (state.portfolioA / 100) * rateA + (1 - state.portfolioA / 100) * rateB
  const sequentialReturn = (1 + rateA) * (1 + rateB) - 1
  const installmentFlows = [
    { month: 0, cents: state.downCents },
    ...Array.from({ length: state.periods }, (_, index) => ({
      month: index + 1,
      cents: state.installmentCents,
    })),
  ]
  const margin = state.priceCents - state.variableCostCents
  return {
    simple: simpleCents(state.principalCents, state.rateBps, state.periods),
    future,
    contributionFuture: contributionBalance(state, state.periods),
    present: state.principalCents / (1 + state.rateBps / 10000) ** state.periods,
    installmentsPresent: presentValue(installmentFlows, state.rateBps),
    creditTotal: state.downCents + state.installmentCents * state.periods,
    flowsPresent: presentValue(state.flows, state.rateBps),
    net: future - tax - state.feeCents,
    tax,
    realPercent:
      ((1 + state.rateBps / 10000) ** state.periods /
        (1 + state.inflationBps / 10000) ** state.periods -
        1) *
      100,
    weightedPercent: weightedReturn * 100,
    priceReturnPercent: (state.priceCents / state.principalCents - 1) * 100,
    weightedFuture: state.principalCents * (1 + weightedReturn),
    sequentialPercent: sequentialReturn * 100,
    sequentialFuture: state.principalCents * (1 + sequentialReturn),
    arithmeticMeanPercent: ((rateA + rateB) / 2) * 100,
    geometricMeanPercent: (Math.sqrt((1 + rateA) * (1 + rateB)) - 1) * 100,
    breakEven:
      state.fixedCostCents === 0
        ? 0
        : margin <= 0
          ? null
          : Math.ceil(state.fixedCostCents / margin),
    annualPercent: ((1 + state.rateBps / 10000) ** 12 - 1) * 100,
    liquidInTime: state.liquidityMonths <= state.deadlineMonths,
  }
}
export function financeTimeline(state: FinanceState) {
  return Array.from({ length: state.periods + 1 }, (_, month) => ({
    month,
    simple: simpleCents(state.principalCents, state.rateBps, month),
    compound: compoundCents(state.principalCents, state.rateBps, month),
    contributions: contributionBalance(state, month),
    real:
      compoundCents(state.principalCents, state.rateBps, month) /
      (1 + state.inflationBps / 10000) ** month,
    lower: compoundCents(state.principalCents, state.rateBps - 100, month),
    higher: compoundCents(state.principalCents, state.rateBps + 100, month),
    indexed: state.principalCents * ((1 + state.inflationBps / 10000) * 1.005) ** month,
  }))
}
export const financeTool: ToolModule = {
  family: 'L17',
  modes: Object.keys(financeDefinitions),
  parse: parseFinance,
}
