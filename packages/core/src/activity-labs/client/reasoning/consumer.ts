// Superfície pública extraída do motor e26917c: geometria, controles e leitura de estado; sem avaliação.
// Adaptado de informach/informach-apps, Missão Saber, e26917c48774e10cd3587b060056de831790f597.
import { z } from 'zod'
import type { ToolLaunch, ToolModule } from '../types'
import { ensureMode } from './common'
export const consumerSchema = z
  .object({
    unitCents: z.number().int().min(0).max(100000),
    take: z.number().int().min(2).max(10),
    pay: z.number().int().min(1).max(10),
    needed: z.number().int().min(1).max(100),
    fixedCents: z.number().int().min(0).max(100000),
    uses: z.number().int().min(1).max(100),
    alternateCents: z.number().int().min(0).max(100000),
  })
  .strict()
export type ConsumerState = z.infer<typeof consumerSchema>
export const consumerDefinitions: Record<
  string,
  {
    title: string
    question: string
  }
> = {
  'leve-pague': {
    title: 'Levar mais e pagar menos unidades',
    question:
      'A promoção vale somente para grupos completos: leve L e pague P. Qual é o preço efetivo de cada unidade levada em um grupo? Compare preço da etiqueta, total pago e unidades recebidas.',
  },
  'custo-por-uso': {
    title: 'O preço de cada utilização',
    question:
      'Um passe tem o preço fixo indicado e é usado a quantidade informada. Qual é o custo médio por uso? O custo por uso depende de quantas vezes o passe realmente é utilizado.',
  },
  'passe-ou-avulso': {
    title: 'Pagar cada uso ou comprar um passe',
    question:
      'Para a quantidade de usos indicada, o passe de preço fixo ou os bilhetes avulsos custam menos? Compare totais para a mesma necessidade.',
  },
  'economia-por-quantidade': {
    title: 'Economia de uma unidade e economia total',
    question:
      'O preço original e o preço alternativo são por unidade. Quanto se economiza na quantidade necessária? Se a alternativa for mais cara, use um número negativo.',
  },
}
function definition(launch: ToolLaunch) {
  ensureMode(launch, 'L16', Object.keys(consumerDefinitions))
  const result = consumerDefinitions[launch.mode]
  if (!result) throw new Error('Roteiro de consumo ausente.')
  return result
}
export function parseConsumer(launch: ToolLaunch, raw: unknown) {
  definition(launch)
  const state = consumerSchema.parse(raw)
  if (state.pay > state.take)
    throw new Error('Nesta promoção, as unidades pagas não superam as recebidas.')
  return state
}
export function consumerMetrics(state: ConsumerState) {
  return {
    promotionTotal: state.unitCents * state.pay,
    unitEffective: (state.unitCents * state.pay) / state.take,
    packs: Math.ceil(state.needed / state.take),
    perUse: state.fixedCents / state.uses,
    ticketsTotal: state.unitCents * state.uses,
    saving: (state.unitCents - state.alternateCents) * state.needed,
  }
}
export const consumerTool: ToolModule = {
  family: 'L16',
  modes: Object.keys(consumerDefinitions),
  parse: parseConsumer,
}
