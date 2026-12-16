import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Intermediário · acampamento 1 (Contar, comparar e transformar): jogos I01–I04.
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

// ── I01 A fábrica das centenas ──
const centenasConfig = z
  .strictObject({ mechanic: z.literal('centenas'), stage: xstage, card: card.optional() })
  .readonly()
const centenasPlay = z.strictObject({ mechanic: z.literal('centenas') }).readonly()
const centenasSolution = z
  .strictObject({
    mechanic: z.literal('centenas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const centenas = defineExplorador(
  { config: centenasConfig, play: centenasPlay, solution: centenasSolution },
  {
    label: 'A fábrica das centenas',
    guide: { skill: 'A fábrica das centenas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'centenas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I02 O trem que entra no túnel ──
const tunelConfig = z
  .strictObject({ mechanic: z.literal('tunel'), stage: xstage, card: card.optional() })
  .readonly()
const tunelPlay = z.strictObject({ mechanic: z.literal('tunel') }).readonly()
const tunelSolution = z
  .strictObject({
    mechanic: z.literal('tunel'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const tunel = defineExplorador(
  { config: tunelConfig, play: tunelPlay, solution: tunelSolution },
  {
    label: 'O trem que entra no túnel',
    guide: { skill: 'O trem que entra no túnel', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'tunel' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I03 Olhe de frente, olhe de cima ──
const vistasConfig = z
  .strictObject({ mechanic: z.literal('vistas'), stage: xstage, card: card.optional() })
  .readonly()
const vistasPlay = z.strictObject({ mechanic: z.literal('vistas') }).readonly()
const vistasSolution = z
  .strictObject({
    mechanic: z.literal('vistas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const vistas = defineExplorador(
  { config: vistasConfig, play: vistasPlay, solution: vistasSolution },
  {
    label: 'Olhe de frente, olhe de cima',
    guide: { skill: 'Olhe de frente, olhe de cima', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'vistas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I04 Histórias em dois passos ──
const doispassosConfig = z
  .strictObject({ mechanic: z.literal('doispassos'), stage: xstage, card: card.optional() })
  .readonly()
const doispassosPlay = z.strictObject({ mechanic: z.literal('doispassos') }).readonly()
const doispassosSolution = z
  .strictObject({
    mechanic: z.literal('doispassos'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const doispassos = defineExplorador(
  { config: doispassosConfig, play: doispassosPlay, solution: doispassosSolution },
  {
    label: 'Histórias em dois passos',
    guide: { skill: 'Histórias em dois passos', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'doispassos' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const I1_MECHANICS = ['centenas', 'tunel', 'vistas', 'doispassos'] as const
export const I1_CONFIGS = [centenasConfig, tunelConfig, vistasConfig, doispassosConfig] as const
export const I1_PLAYS = [centenasPlay, tunelPlay, vistasPlay, doispassosPlay] as const
export const I1_SOLUTIONS = [
  centenasSolution,
  tunelSolution,
  vistasSolution,
  doispassosSolution,
] as const
export const I1_LOGICA = { centenas, tunel, vistas, doispassos } as const
