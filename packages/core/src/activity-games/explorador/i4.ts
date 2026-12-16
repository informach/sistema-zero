import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Intermediário · acampamento 4 (Garantir e operar): jogos I13–I16.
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

// ── I13 Certeza com azar ──
const certezaConfig = z
  .strictObject({ mechanic: z.literal('certeza'), stage: xstage, card: card.optional() })
  .readonly()
const certezaPlay = z.strictObject({ mechanic: z.literal('certeza') }).readonly()
const certezaSolution = z
  .strictObject({
    mechanic: z.literal('certeza'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const certeza = defineExplorador(
  { config: certezaConfig, play: certezaPlay, solution: certezaSolution },
  {
    label: 'Certeza com azar',
    guide: { skill: 'Certeza com azar', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'certeza' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I14 O cofre das pistas ──
const cofreConfig = z
  .strictObject({ mechanic: z.literal('cofre'), stage: xstage, card: card.optional() })
  .readonly()
const cofrePlay = z.strictObject({ mechanic: z.literal('cofre') }).readonly()
const cofreSolution = z
  .strictObject({
    mechanic: z.literal('cofre'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const cofre = defineExplorador(
  { config: cofreConfig, play: cofrePlay, solution: cofreSolution },
  {
    label: 'O cofre das pistas',
    guide: { skill: 'O cofre das pistas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'cofre' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I15 Agrupar e repartir ──
const agruparConfig = z
  .strictObject({ mechanic: z.literal('agrupar'), stage: xstage, card: card.optional() })
  .readonly()
const agruparPlay = z.strictObject({ mechanic: z.literal('agrupar') }).readonly()
const agruparSolution = z
  .strictObject({
    mechanic: z.literal('agrupar'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const agrupar = defineExplorador(
  { config: agruparConfig, play: agruparPlay, solution: agruparSolution },
  {
    label: 'Agrupar e repartir',
    guide: { skill: 'Agrupar e repartir', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'agrupar' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I16 Um quilo de muitos jeitos ──
const quiloConfig = z
  .strictObject({ mechanic: z.literal('quilo'), stage: xstage, card: card.optional() })
  .readonly()
const quiloPlay = z.strictObject({ mechanic: z.literal('quilo') }).readonly()
const quiloSolution = z
  .strictObject({
    mechanic: z.literal('quilo'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const quilo = defineExplorador(
  { config: quiloConfig, play: quiloPlay, solution: quiloSolution },
  {
    label: 'Um quilo de muitos jeitos',
    guide: { skill: 'Um quilo de muitos jeitos', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'quilo' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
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
