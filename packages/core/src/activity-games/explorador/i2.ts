import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · Intermediário · acampamento 2 (Medir e organizar): jogos I05–I08.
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

// ── I05 A fita do metro e o troco ──
const metroConfig = z
  .strictObject({ mechanic: z.literal('metro'), stage: xstage, card: card.optional() })
  .readonly()
const metroPlay = z.strictObject({ mechanic: z.literal('metro') }).readonly()
const metroSolution = z
  .strictObject({
    mechanic: z.literal('metro'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const metro = defineExplorador(
  { config: metroConfig, play: metroPlay, solution: metroSolution },
  {
    label: 'A fita do metro e o troco',
    guide: { skill: 'A fita do metro e o troco', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'metro' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I06 O robô e as voltas ──
const voltasConfig = z
  .strictObject({ mechanic: z.literal('voltas'), stage: xstage, card: card.optional() })
  .readonly()
const voltasPlay = z.strictObject({ mechanic: z.literal('voltas') }).readonly()
const voltasSolution = z
  .strictObject({
    mechanic: z.literal('voltas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const voltas = defineExplorador(
  { config: voltasConfig, play: voltasPlay, solution: voltasSolution },
  {
    label: 'O robô e as voltas',
    guide: { skill: 'O robô e as voltas', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'voltas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I07 Todas as combinações ──
const combinarConfig = z
  .strictObject({ mechanic: z.literal('combinar'), stage: xstage, card: card.optional() })
  .readonly()
const combinarPlay = z.strictObject({ mechanic: z.literal('combinar') }).readonly()
const combinarSolution = z
  .strictObject({
    mechanic: z.literal('combinar'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const combinar = defineExplorador(
  { config: combinarConfig, play: combinarPlay, solution: combinarSolution },
  {
    label: 'Todas as combinações',
    guide: { skill: 'Todas as combinações', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'combinar' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── I08 A pesquisa da escola ──
const pesquisaConfig = z
  .strictObject({ mechanic: z.literal('pesquisa'), stage: xstage, card: card.optional() })
  .readonly()
const pesquisaPlay = z.strictObject({ mechanic: z.literal('pesquisa') }).readonly()
const pesquisaSolution = z
  .strictObject({
    mechanic: z.literal('pesquisa'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const pesquisa = defineExplorador(
  { config: pesquisaConfig, play: pesquisaPlay, solution: pesquisaSolution },
  {
    label: 'A pesquisa da escola',
    guide: { skill: 'A pesquisa da escola', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'pesquisa' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const I2_MECHANICS = ['metro', 'voltas', 'combinar', 'pesquisa'] as const
export const I2_CONFIGS = [metroConfig, voltasConfig, combinarConfig, pesquisaConfig] as const
export const I2_PLAYS = [metroPlay, voltasPlay, combinarPlay, pesquisaPlay] as const
export const I2_SOLUTIONS = [
  metroSolution,
  voltasSolution,
  combinarSolution,
  pesquisaSolution,
] as const
export const I2_LOGICA = { metro, voltas, combinar, pesquisa } as const
