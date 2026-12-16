import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Intermediário · acampamento 3 (Igualdades e caminhos): jogos I09–I12.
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

// ── I09 A balança das trocas ──
const trocasConfig = z
  .strictObject({ mechanic: z.literal('trocas'), stage: xstage, card: card.optional() })
  .readonly()
const trocasPlay = z.strictObject({ mechanic: z.literal('trocas') }).readonly()
const trocasSolution = z
  .strictObject({
    mechanic: z.literal('trocas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const trocas = defineExplorador(
  { config: trocasConfig, play: trocasPlay, solution: trocasSolution },
  {
    label: 'A balança das trocas',
    guide: { skill: 'A balança das trocas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'trocas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I10 Contar pelas esquinas ──
const esquinasConfig = z
  .strictObject({ mechanic: z.literal('esquinas'), stage: xstage, card: card.optional() })
  .readonly()
const esquinasPlay = z.strictObject({ mechanic: z.literal('esquinas') }).readonly()
const esquinasSolution = z
  .strictObject({
    mechanic: z.literal('esquinas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const esquinas = defineExplorador(
  { config: esquinasConfig, play: esquinasPlay, solution: esquinasSolution },
  {
    label: 'Contar pelas esquinas',
    guide: { skill: 'Contar pelas esquinas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'esquinas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I11 Dobrar, cortar e abrir ──
const dobrarConfig = z
  .strictObject({ mechanic: z.literal('dobrar'), stage: xstage, card: card.optional() })
  .readonly()
const dobrarPlay = z.strictObject({ mechanic: z.literal('dobrar') }).readonly()
const dobrarSolution = z
  .strictObject({
    mechanic: z.literal('dobrar'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const dobrar = defineExplorador(
  { config: dobrarConfig, play: dobrarPlay, solution: dobrarSolution },
  {
    label: 'Dobrar, cortar e abrir',
    guide: { skill: 'Dobrar, cortar e abrir', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'dobrar' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I12 A figura lá na frente ──
const lanafrenteConfig = z
  .strictObject({ mechanic: z.literal('lanafrente'), stage: xstage, card: card.optional() })
  .readonly()
const lanafrentePlay = z.strictObject({ mechanic: z.literal('lanafrente') }).readonly()
const lanafrenteSolution = z
  .strictObject({
    mechanic: z.literal('lanafrente'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const lanafrente = defineExplorador(
  { config: lanafrenteConfig, play: lanafrentePlay, solution: lanafrenteSolution },
  {
    label: 'A figura lá na frente',
    guide: { skill: 'A figura lá na frente', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'lanafrente' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const I3_MECHANICS = ['trocas', 'esquinas', 'dobrar', 'lanafrente'] as const
export const I3_CONFIGS = [trocasConfig, esquinasConfig, dobrarConfig, lanafrenteConfig] as const
export const I3_PLAYS = [trocasPlay, esquinasPlay, dobrarPlay, lanafrentePlay] as const
export const I3_SOLUTIONS = [
  trocasSolution,
  esquinasSolution,
  dobrarSolution,
  lanafrenteSolution,
] as const
export const I3_LOGICA = { trocas, esquinas, dobrar, lanafrente } as const
