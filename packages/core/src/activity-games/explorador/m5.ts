import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · acampamento 5: jogos E17–E18 (calendário e relógio, cartas D/U).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 *
 * ESBOÇO: as mecânicas abaixo só reservam o nome. Cada uma vira o brinquedo do protótipo do
 * canvas (variantes objeto, desenho e brinquedo do cartão).
 */

// ── E17 Semanas e relógios ──
const calendarioConfig = z
  .strictObject({ mechanic: z.literal('calendario'), stage: xstage, card: card.optional() })
  .readonly()
const calendarioPlay = z.strictObject({ mechanic: z.literal('calendario') }).readonly()
const calendarioSolution = z
  .strictObject({
    mechanic: z.literal('calendario'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const calendario = defineExplorador(
  { config: calendarioConfig, play: calendarioPlay, solution: calendarioSolution },
  {
    label: 'Semanas e relógios',
    guide: { skill: 'Semanas e relógios', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'calendario' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E18 O maior número possível ──
const algarismosConfig = z
  .strictObject({ mechanic: z.literal('algarismos'), stage: xstage, card: card.optional() })
  .readonly()
const algarismosPlay = z.strictObject({ mechanic: z.literal('algarismos') }).readonly()
const algarismosSolution = z
  .strictObject({
    mechanic: z.literal('algarismos'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const algarismos = defineExplorador(
  { config: algarismosConfig, play: algarismosPlay, solution: algarismosSolution },
  {
    label: 'O maior número possível',
    guide: { skill: 'O maior número possível', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'algarismos' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const M5_MECHANICS = ['calendario', 'algarismos'] as const
export const M5_CONFIGS = [calendarioConfig, algarismosConfig] as const
export const M5_PLAYS = [calendarioPlay, algarismosPlay] as const
export const M5_SOLUTIONS = [calendarioSolution, algarismosSolution] as const
export const M5_LOGICA = { calendario, algarismos } as const
