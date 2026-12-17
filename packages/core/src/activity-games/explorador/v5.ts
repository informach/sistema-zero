import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Avançado · acampamento 5 (Tempo e extremos): jogos V17–V18.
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

// ── Dias e datas ──
const diasdatasConfig = z
  .strictObject({ mechanic: z.literal('diasdatas'), stage: xstage, card: card.optional() })
  .readonly()
const diasdatasPlay = z.strictObject({ mechanic: z.literal('diasdatas') }).readonly()
const diasdatasSolution = z
  .strictObject({
    mechanic: z.literal('diasdatas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const diasdatas = defineExplorador(
  { config: diasdatasConfig, play: diasdatasPlay, solution: diasdatasSolution },
  {
    label: 'Dias e datas',
    guide: { skill: 'Dias e datas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'diasdatas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── Ninguém tem contorno menor ──
const perimetroConfig = z
  .strictObject({ mechanic: z.literal('perimetro'), stage: xstage, card: card.optional() })
  .readonly()
const perimetroPlay = z.strictObject({ mechanic: z.literal('perimetro') }).readonly()
const perimetroSolution = z
  .strictObject({
    mechanic: z.literal('perimetro'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const perimetro = defineExplorador(
  { config: perimetroConfig, play: perimetroPlay, solution: perimetroSolution },
  {
    label: 'Ninguém tem contorno menor',
    guide: { skill: 'Ninguém tem contorno menor', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'perimetro' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const V5_MECHANICS = ['diasdatas', 'perimetro'] as const
export const V5_CONFIGS = [diasdatasConfig, perimetroConfig] as const
export const V5_PLAYS = [diasdatasPlay, perimetroPlay] as const
export const V5_SOLUTIONS = [diasdatasSolution, perimetroSolution] as const
export const V5_LOGICA = { diasdatas, perimetro } as const
