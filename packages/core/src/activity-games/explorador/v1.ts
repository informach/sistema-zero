import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Avançado · acampamento 1 (Contar, comparar e transformar): jogos V01–V04.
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

// ── Nenhum número fica de fora ──
const naofaltaConfig = z
  .strictObject({ mechanic: z.literal('naofalta'), stage: xstage, card: card.optional() })
  .readonly()
const naofaltaPlay = z.strictObject({ mechanic: z.literal('naofalta') }).readonly()
const naofaltaSolution = z
  .strictObject({
    mechanic: z.literal('naofalta'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const naofalta = defineExplorador(
  { config: naofaltaConfig, play: naofaltaPlay, solution: naofaltaSolution },
  {
    label: 'Nenhum número fica de fora',
    guide: { skill: 'Nenhum número fica de fora', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'naofalta' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── O colar que eu invento ──
const meucolarConfig = z
  .strictObject({ mechanic: z.literal('meucolar'), stage: xstage, card: card.optional() })
  .readonly()
const meucolarPlay = z.strictObject({ mechanic: z.literal('meucolar') }).readonly()
const meucolarSolution = z
  .strictObject({
    mechanic: z.literal('meucolar'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const meucolar = defineExplorador(
  { config: meucolarConfig, play: meucolarPlay, solution: meucolarSolution },
  {
    label: 'O colar que eu invento',
    guide: { skill: 'O colar que eu invento', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'meucolar' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Menos cubos, mesma vista ──
const menoscubosConfig = z
  .strictObject({ mechanic: z.literal('menoscubos'), stage: xstage, card: card.optional() })
  .readonly()
const menoscubosPlay = z.strictObject({ mechanic: z.literal('menoscubos') }).readonly()
const menoscubosSolution = z
  .strictObject({
    mechanic: z.literal('menoscubos'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const menoscubos = defineExplorador(
  { config: menoscubosConfig, play: menoscubosPlay, solution: menoscubosSolution },
  {
    label: 'Menos cubos, mesma vista',
    guide: { skill: 'Menos cubos, mesma vista', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'menoscubos' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Contado duas vezes ──
const duasvezesConfig = z
  .strictObject({ mechanic: z.literal('duasvezes'), stage: xstage, card: card.optional() })
  .readonly()
const duasvezesPlay = z.strictObject({ mechanic: z.literal('duasvezes') }).readonly()
const duasvezesSolution = z
  .strictObject({
    mechanic: z.literal('duasvezes'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const duasvezes = defineExplorador(
  { config: duasvezesConfig, play: duasvezesPlay, solution: duasvezesSolution },
  {
    label: 'Contado duas vezes',
    guide: { skill: 'Contado duas vezes', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'duasvezes' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const V1_MECHANICS = ['naofalta', 'meucolar', 'menoscubos', 'duasvezes'] as const
export const V1_CONFIGS = [
  naofaltaConfig,
  meucolarConfig,
  menoscubosConfig,
  duasvezesConfig,
] as const
export const V1_PLAYS = [naofaltaPlay, meucolarPlay, menoscubosPlay, duasvezesPlay] as const
export const V1_SOLUTIONS = [
  naofaltaSolution,
  meucolarSolution,
  menoscubosSolution,
  duasvezesSolution,
] as const
export const V1_LOGICA = { naofalta, meucolar, menoscubos, duasvezes } as const
