import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Avançado · acampamento 2 (Medir e organizar): jogos V05–V08.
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

// ── Medidas que não brigam ──
const medidasConfig = z
  .strictObject({ mechanic: z.literal('medidas'), stage: xstage, card: card.optional() })
  .readonly()
const medidasPlay = z.strictObject({ mechanic: z.literal('medidas') }).readonly()
const medidasSolution = z
  .strictObject({
    mechanic: z.literal('medidas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const medidas = defineExplorador(
  { config: medidasConfig, play: medidasPlay, solution: medidasSolution },
  {
    label: 'Medidas que não brigam',
    guide: { skill: 'Medidas que não brigam', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'medidas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── A ordem dos giros ──
const girosConfig = z
  .strictObject({ mechanic: z.literal('giros'), stage: xstage, card: card.optional() })
  .readonly()
const girosPlay = z.strictObject({ mechanic: z.literal('giros') }).readonly()
const girosSolution = z
  .strictObject({
    mechanic: z.literal('giros'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const giros = defineExplorador(
  { config: girosConfig, play: girosPlay, solution: girosSolution },
  {
    label: 'A ordem dos giros',
    guide: { skill: 'A ordem dos giros', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'giros' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Códigos sem repetir ──
const codigosConfig = z
  .strictObject({ mechanic: z.literal('codigos'), stage: xstage, card: card.optional() })
  .readonly()
const codigosPlay = z.strictObject({ mechanic: z.literal('codigos') }).readonly()
const codigosSolution = z
  .strictObject({
    mechanic: z.literal('codigos'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const codigos = defineExplorador(
  { config: codigosConfig, play: codigosPlay, solution: codigosSolution },
  {
    label: 'Códigos sem repetir',
    guide: { skill: 'Códigos sem repetir', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'codigos' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Nivelar ou pegar a do meio ──
const nivelarConfig = z
  .strictObject({ mechanic: z.literal('nivelar'), stage: xstage, card: card.optional() })
  .readonly()
const nivelarPlay = z.strictObject({ mechanic: z.literal('nivelar') }).readonly()
const nivelarSolution = z
  .strictObject({
    mechanic: z.literal('nivelar'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const nivelar = defineExplorador(
  { config: nivelarConfig, play: nivelarPlay, solution: nivelarSolution },
  {
    label: 'Nivelar ou pegar a do meio',
    guide: { skill: 'Nivelar ou pegar a do meio', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'nivelar' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const V2_MECHANICS = ['medidas', 'giros', 'codigos', 'nivelar'] as const
export const V2_CONFIGS = [medidasConfig, girosConfig, codigosConfig, nivelarConfig] as const
export const V2_PLAYS = [medidasPlay, girosPlay, codigosPlay, nivelarPlay] as const
export const V2_SOLUTIONS = [
  medidasSolution,
  girosSolution,
  codigosSolution,
  nivelarSolution,
] as const
export const V2_LOGICA = { medidas, giros, codigos, nivelar } as const
