import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Avançado · acampamento 4 (Garantir e operar): jogos V13–V16.
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`. Peças do Avançado em `./base`: `xplaca` com
 * `sim`/`nao` (“Vale sempre” / “Não vale”: o contraexemplo), `xveredito` e `xconcordou`,
 * `xachados` (prova e inventar com dois jeitos) e o porquê (`xporque` na config,
 * `xporqueSolucao` na solução, `xporqueEscolha` na jogada, `xporqueAvalia` na conferência).
 *
 * ESBOÇO: as mecânicas abaixo só reservam o nome. Cada uma vira o brinquedo do protótipo do
 * canvas “Matemática · Explorador · Avançado” (variantes objeto, desenho e brinquedo do cartão).
 */

// ── O pior caso das caixas ──
const piorcasoConfig = z
  .strictObject({ mechanic: z.literal('piorcaso'), stage: xstage, card: card.optional() })
  .readonly()
const piorcasoPlay = z.strictObject({ mechanic: z.literal('piorcaso') }).readonly()
const piorcasoSolution = z
  .strictObject({
    mechanic: z.literal('piorcaso'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const piorcaso = defineExplorador(
  { config: piorcasoConfig, play: piorcasoPlay, solution: piorcasoSolution },
  {
    label: 'O pior caso das caixas',
    guide: { skill: 'O pior caso das caixas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'piorcaso' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Pistas que se provam ──
const provarConfig = z
  .strictObject({ mechanic: z.literal('provar'), stage: xstage, card: card.optional() })
  .readonly()
const provarPlay = z.strictObject({ mechanic: z.literal('provar') }).readonly()
const provarSolution = z
  .strictObject({
    mechanic: z.literal('provar'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const provar = defineExplorador(
  { config: provarConfig, play: provarPlay, solution: provarSolution },
  {
    label: 'Pistas que se provam',
    guide: { skill: 'Pistas que se provam', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'provar' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── O resto que não pode ──
const restoConfig = z
  .strictObject({ mechanic: z.literal('resto'), stage: xstage, card: card.optional() })
  .readonly()
const restoPlay = z.strictObject({ mechanic: z.literal('resto') }).readonly()
const restoSolution = z
  .strictObject({
    mechanic: z.literal('resto'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const resto = defineExplorador(
  { config: restoConfig, play: restoPlay, solution: restoSolution },
  {
    label: 'O resto que não pode',
    guide: { skill: 'O resto que não pode', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'resto' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Unidade grande, número pequeno ──
const unidadeConfig = z
  .strictObject({ mechanic: z.literal('unidade'), stage: xstage, card: card.optional() })
  .readonly()
const unidadePlay = z.strictObject({ mechanic: z.literal('unidade') }).readonly()
const unidadeSolution = z
  .strictObject({
    mechanic: z.literal('unidade'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const unidade = defineExplorador(
  { config: unidadeConfig, play: unidadePlay, solution: unidadeSolution },
  {
    label: 'Unidade grande, número pequeno',
    guide: { skill: 'Unidade grande, número pequeno', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'unidade' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const V4_MECHANICS = ['piorcaso', 'provar', 'resto', 'unidade'] as const
export const V4_CONFIGS = [piorcasoConfig, provarConfig, restoConfig, unidadeConfig] as const
export const V4_PLAYS = [piorcasoPlay, provarPlay, restoPlay, unidadePlay] as const
export const V4_SOLUTIONS = [
  piorcasoSolution,
  provarSolution,
  restoSolution,
  unidadeSolution,
] as const
export const V4_LOGICA = { piorcaso, provar, resto, unidade } as const
