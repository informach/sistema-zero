import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · acampamento 3: jogos E09–E12 (balança, ruas, cobrir e área, torres e palitos).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 *
 * ESBOÇO: as mecânicas abaixo só reservam o nome. Cada uma vira o brinquedo do protótipo do
 * canvas (variantes objeto, desenho e brinquedo do cartão).
 */

// ── E09 A balança dos pesos escondidos ──
const pesosConfig = z
  .strictObject({ mechanic: z.literal('pesos'), stage: xstage, card: card.optional() })
  .readonly()
const pesosPlay = z.strictObject({ mechanic: z.literal('pesos') }).readonly()
const pesosSolution = z
  .strictObject({
    mechanic: z.literal('pesos'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const pesos = defineExplorador(
  { config: pesosConfig, play: pesosPlay, solution: pesosSolution },
  {
    label: 'A balança dos pesos escondidos',
    guide: { skill: 'A balança dos pesos escondidos', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'pesos' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E10 Caminhos na cidade ──
const ruasConfig = z
  .strictObject({ mechanic: z.literal('ruas'), stage: xstage, card: card.optional() })
  .readonly()
const ruasPlay = z.strictObject({ mechanic: z.literal('ruas') }).readonly()
const ruasSolution = z
  .strictObject({
    mechanic: z.literal('ruas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const ruas = defineExplorador(
  { config: ruasConfig, play: ruasPlay, solution: ruasSolution },
  {
    label: 'Caminhos na cidade',
    guide: { skill: 'Caminhos na cidade', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'ruas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E11 Cobrir sem buraco ──
const cobrirConfig = z
  .strictObject({ mechanic: z.literal('cobrir'), stage: xstage, card: card.optional() })
  .readonly()
const cobrirPlay = z.strictObject({ mechanic: z.literal('cobrir') }).readonly()
const cobrirSolution = z
  .strictObject({
    mechanic: z.literal('cobrir'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const cobrir = defineExplorador(
  { config: cobrirConfig, play: cobrirPlay, solution: cobrirSolution },
  {
    label: 'Cobrir sem buraco',
    guide: { skill: 'Cobrir sem buraco', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'cobrir' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E12 Padrões que crescem ──
const torresConfig = z
  .strictObject({ mechanic: z.literal('torres'), stage: xstage, card: card.optional() })
  .readonly()
const torresPlay = z.strictObject({ mechanic: z.literal('torres') }).readonly()
const torresSolution = z
  .strictObject({
    mechanic: z.literal('torres'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const torres = defineExplorador(
  { config: torresConfig, play: torresPlay, solution: torresSolution },
  {
    label: 'Padrões que crescem',
    guide: { skill: 'Padrões que crescem', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'torres' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const M3_MECHANICS = ['pesos', 'ruas', 'cobrir', 'torres'] as const
export const M3_CONFIGS = [pesosConfig, ruasConfig, cobrirConfig, torresConfig] as const
export const M3_PLAYS = [pesosPlay, ruasPlay, cobrirPlay, torresPlay] as const
export const M3_SOLUTIONS = [pesosSolution, ruasSolution, cobrirSolution, torresSolution] as const
export const M3_LOGICA = { pesos, ruas, cobrir, torres } as const
