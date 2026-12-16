import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · acampamento 4: jogos E13–E16 (saco e meias, símbolos, bandejas, jarras).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 *
 * ESBOÇO: as mecânicas abaixo só reservam o nome. Cada uma vira o brinquedo do protótipo do
 * canvas (variantes objeto, desenho e brinquedo do cartão).
 */

// ── E13 Tirar sem olhar ──
const semolharConfig = z
  .strictObject({ mechanic: z.literal('semolhar'), stage: xstage, card: card.optional() })
  .readonly()
const semolharPlay = z.strictObject({ mechanic: z.literal('semolhar') }).readonly()
const semolharSolution = z
  .strictObject({
    mechanic: z.literal('semolhar'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const semolhar = defineExplorador(
  { config: semolharConfig, play: semolharPlay, solution: semolharSolution },
  {
    label: 'Tirar sem olhar',
    guide: { skill: 'Tirar sem olhar', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'semolhar' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E14 O código dos símbolos ──
const codigoConfig = z
  .strictObject({ mechanic: z.literal('codigo'), stage: xstage, card: card.optional() })
  .readonly()
const codigoPlay = z.strictObject({ mechanic: z.literal('codigo') }).readonly()
const codigoSolution = z
  .strictObject({
    mechanic: z.literal('codigo'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const codigo = defineExplorador(
  { config: codigoConfig, play: codigoPlay, solution: codigoSolution },
  {
    label: 'O código dos símbolos',
    guide: { skill: 'O código dos símbolos', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'codigo' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E15 As caixas da fábrica ──
const bandejasConfig = z
  .strictObject({ mechanic: z.literal('bandejas'), stage: xstage, card: card.optional() })
  .readonly()
const bandejasPlay = z.strictObject({ mechanic: z.literal('bandejas') }).readonly()
const bandejasSolution = z
  .strictObject({
    mechanic: z.literal('bandejas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const bandejas = defineExplorador(
  { config: bandejasConfig, play: bandejasPlay, solution: bandejasSolution },
  {
    label: 'As caixas da fábrica',
    guide: { skill: 'As caixas da fábrica', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'bandejas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E16 A unidade importa ──
const jarrasConfig = z
  .strictObject({ mechanic: z.literal('jarras'), stage: xstage, card: card.optional() })
  .readonly()
const jarrasPlay = z.strictObject({ mechanic: z.literal('jarras') }).readonly()
const jarrasSolution = z
  .strictObject({
    mechanic: z.literal('jarras'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const jarras = defineExplorador(
  { config: jarrasConfig, play: jarrasPlay, solution: jarrasSolution },
  {
    label: 'A unidade importa',
    guide: { skill: 'A unidade importa', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'jarras' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const M4_MECHANICS = ['semolhar', 'codigo', 'bandejas', 'jarras'] as const
export const M4_CONFIGS = [semolharConfig, codigoConfig, bandejasConfig, jarrasConfig] as const
export const M4_PLAYS = [semolharPlay, codigoPlay, bandejasPlay, jarrasPlay] as const
export const M4_SOLUTIONS = [
  semolharSolution,
  codigoSolution,
  bandejasSolution,
  jarrasSolution,
] as const
export const M4_LOGICA = { semolhar, codigo, bandejas, jarras } as const
