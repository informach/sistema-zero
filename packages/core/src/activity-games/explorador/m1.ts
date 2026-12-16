import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · acampamento 1: jogos E01–E04 (dezenas, trem e reta, formas e sólidos, barras).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 *
 * ESBOÇO: as mecânicas abaixo só reservam o nome. Cada uma vira o brinquedo do protótipo do
 * canvas (variantes objeto, desenho e brinquedo do cartão).
 */

// ── E01 A loja de figurinhas ──
const figurinhasConfig = z
  .strictObject({ mechanic: z.literal('figurinhas'), stage: xstage, card: card.optional() })
  .readonly()
const figurinhasPlay = z.strictObject({ mechanic: z.literal('figurinhas') }).readonly()
const figurinhasSolution = z
  .strictObject({
    mechanic: z.literal('figurinhas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const figurinhas = defineExplorador(
  { config: figurinhasConfig, play: figurinhasPlay, solution: figurinhasSolution },
  {
    label: 'A loja de figurinhas',
    guide: { skill: 'A loja de figurinhas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'figurinhas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E02 O trem que se repete ──
const tremConfig = z
  .strictObject({ mechanic: z.literal('trem'), stage: xstage, card: card.optional() })
  .readonly()
const tremPlay = z.strictObject({ mechanic: z.literal('trem') }).readonly()
const tremSolution = z
  .strictObject({
    mechanic: z.literal('trem'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const trem = defineExplorador(
  { config: tremConfig, play: tremPlay, solution: tremSolution },
  {
    label: 'O trem que se repete',
    guide: { skill: 'O trem que se repete', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'trem' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E03 Gira, olha e reconhece ──
const formasConfig = z
  .strictObject({ mechanic: z.literal('formas'), stage: xstage, card: card.optional() })
  .readonly()
const formasPlay = z.strictObject({ mechanic: z.literal('formas') }).readonly()
const formasSolution = z
  .strictObject({
    mechanic: z.literal('formas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const formas = defineExplorador(
  { config: formasConfig, play: formasPlay, solution: formasSolution },
  {
    label: 'Gira, olha e reconhece',
    guide: { skill: 'Gira, olha e reconhece', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'formas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E04 Desenhe a história ──
const historiaConfig = z
  .strictObject({ mechanic: z.literal('historia'), stage: xstage, card: card.optional() })
  .readonly()
const historiaPlay = z.strictObject({ mechanic: z.literal('historia') }).readonly()
const historiaSolution = z
  .strictObject({
    mechanic: z.literal('historia'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const historia = defineExplorador(
  { config: historiaConfig, play: historiaPlay, solution: historiaSolution },
  {
    label: 'Desenhe a história',
    guide: { skill: 'Desenhe a história', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'historia' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const M1_MECHANICS = ['figurinhas', 'trem', 'formas', 'historia'] as const
export const M1_CONFIGS = [figurinhasConfig, tremConfig, formasConfig, historiaConfig] as const
export const M1_PLAYS = [figurinhasPlay, tremPlay, formasPlay, historiaPlay] as const
export const M1_SOLUTIONS = [
  figurinhasSolution,
  tremSolution,
  formasSolution,
  historiaSolution,
] as const
export const M1_LOGICA = { figurinhas, trem, formas, historia } as const
