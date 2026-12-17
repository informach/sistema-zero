import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Avançado · acampamento 3 (Igualdades e caminhos): jogos V09–V12.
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

// ── O triplo e a troca ──
const triploConfig = z
  .strictObject({ mechanic: z.literal('triplo'), stage: xstage, card: card.optional() })
  .readonly()
const triploPlay = z.strictObject({ mechanic: z.literal('triplo') }).readonly()
const triploSolution = z
  .strictObject({
    mechanic: z.literal('triplo'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const triplo = defineExplorador(
  { config: triploConfig, play: triploPlay, solution: triploSolution },
  {
    label: 'O triplo e a troca',
    guide: { skill: 'O triplo e a troca', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'triplo' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Caminhos que passam pela praça ──
const pracaConfig = z
  .strictObject({ mechanic: z.literal('praca'), stage: xstage, card: card.optional() })
  .readonly()
const pracaPlay = z.strictObject({ mechanic: z.literal('praca') }).readonly()
const pracaSolution = z
  .strictObject({
    mechanic: z.literal('praca'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const praca = defineExplorador(
  { config: pracaConfig, play: pracaPlay, solution: pracaSolution },
  {
    label: 'Caminhos que passam pela praça',
    guide: { skill: 'Caminhos que passam pela praça', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'praca' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Metade do retângulo ──
const metadeConfig = z
  .strictObject({ mechanic: z.literal('metade'), stage: xstage, card: card.optional() })
  .readonly()
const metadePlay = z.strictObject({ mechanic: z.literal('metade') }).readonly()
const metadeSolution = z
  .strictObject({
    mechanic: z.literal('metade'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const metade = defineExplorador(
  { config: metadeConfig, play: metadePlay, solution: metadeSolution },
  {
    label: 'Metade do retângulo',
    guide: { skill: 'Metade do retângulo', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'metade' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Toques e intervalos ──
const toquesConfig = z
  .strictObject({ mechanic: z.literal('toques'), stage: xstage, card: card.optional() })
  .readonly()
const toquesPlay = z.strictObject({ mechanic: z.literal('toques') }).readonly()
const toquesSolution = z
  .strictObject({
    mechanic: z.literal('toques'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const toques = defineExplorador(
  { config: toquesConfig, play: toquesPlay, solution: toquesSolution },
  {
    label: 'Toques e intervalos',
    guide: { skill: 'Toques e intervalos', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'toques' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const V3_MECHANICS = ['triplo', 'praca', 'metade', 'toques'] as const
export const V3_CONFIGS = [triploConfig, pracaConfig, metadeConfig, toquesConfig] as const
export const V3_PLAYS = [triploPlay, pracaPlay, metadePlay, toquesPlay] as const
export const V3_SOLUTIONS = [triploSolution, pracaSolution, metadeSolution, toquesSolution] as const
export const V3_LOGICA = { triplo, praca, metade, toques } as const
