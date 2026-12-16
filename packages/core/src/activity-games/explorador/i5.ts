import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Intermediário · acampamento 5 (Tempo e extremos): jogos I17–I18.
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`. Peças do Intermediário em `./base`: `xplaca`
 * (o Dedé ou a Debinha dá uma resposta), `xveredito` e `xconcordou` (conferir) e `xachados`
 * (achar todos ou dois jeitos, a lista na jogada).
 *
 * ESBOÇO: as mecânicas abaixo só reservam o nome. Cada uma vira o brinquedo do protótipo do
 * canvas do Explorador Intermediário (variantes objeto, desenho e brinquedo do cartão).
 */

// ── I17 Virar o mês, passar da hora ──
const viradaConfig = z
  .strictObject({ mechanic: z.literal('virada'), stage: xstage, card: card.optional() })
  .readonly()
const viradaPlay = z.strictObject({ mechanic: z.literal('virada') }).readonly()
const viradaSolution = z
  .strictObject({
    mechanic: z.literal('virada'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const virada = defineExplorador(
  { config: viradaConfig, play: viradaPlay, solution: viradaSolution },
  {
    label: 'Virar o mês, passar da hora',
    guide: { skill: 'Virar o mês, passar da hora', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'virada' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I18 Nenhum é melhor ──
const melhorConfig = z
  .strictObject({ mechanic: z.literal('melhor'), stage: xstage, card: card.optional() })
  .readonly()
const melhorPlay = z.strictObject({ mechanic: z.literal('melhor') }).readonly()
const melhorSolution = z
  .strictObject({
    mechanic: z.literal('melhor'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const melhor = defineExplorador(
  { config: melhorConfig, play: melhorPlay, solution: melhorSolution },
  {
    label: 'Nenhum é melhor',
    guide: { skill: 'Nenhum é melhor', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'melhor' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const I5_MECHANICS = ['virada', 'melhor'] as const
export const I5_CONFIGS = [viradaConfig, melhorConfig] as const
export const I5_PLAYS = [viradaPlay, melhorPlay] as const
export const I5_SOLUTIONS = [viradaSolution, melhorSolution] as const
export const I5_LOGICA = { virada, melhor } as const
