import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xnotYet, xstage } from './base'

/**
 * Explorador · acampamento 2: jogos E05–E08 (fitas e régua, robô, álbum e sorvetes, gráfico e tabela).
 *
 * Cada mecânica entra nas quatro listas do fim (o nome, a configuração, a jogada e a solução) e
 * na lógica. As listas ficam `as const` para os tipos das uniões em `../schemas` saírem certos.
 * A configuração de cada mecânica tem `card: card.optional()` (de `../comum`) e a solução,
 * `explanation` e `card: cardSolution.optional()`.
 *
 * ESBOÇO: as mecânicas abaixo só reservam o nome. Cada uma vira o brinquedo do protótipo do
 * canvas (variantes objeto, desenho e brinquedo do cartão).
 */

// ── E05 A fita e a régua ──
const fitasConfig = z
  .strictObject({ mechanic: z.literal('fitas'), stage: xstage, card: card.optional() })
  .readonly()
const fitasPlay = z.strictObject({ mechanic: z.literal('fitas') }).readonly()
const fitasSolution = z
  .strictObject({
    mechanic: z.literal('fitas'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const fitas = defineExplorador(
  { config: fitasConfig, play: fitasPlay, solution: fitasSolution },
  {
    label: 'A fita e a régua',
    guide: { skill: 'A fita e a régua', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'fitas' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E06 Para onde o robô vai? ──
const roboConfig = z
  .strictObject({ mechanic: z.literal('robo'), stage: xstage, card: card.optional() })
  .readonly()
const roboPlay = z.strictObject({ mechanic: z.literal('robo') }).readonly()
const roboSolution = z
  .strictObject({
    mechanic: z.literal('robo'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const robo = defineExplorador(
  { config: roboConfig, play: roboPlay, solution: roboSolution },
  {
    label: 'Para onde o robô vai?',
    guide: { skill: 'Para onde o robô vai?', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'robo' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E07 Sem esquecer, sem repetir ──
const albumConfig = z
  .strictObject({ mechanic: z.literal('album'), stage: xstage, card: card.optional() })
  .readonly()
const albumPlay = z.strictObject({ mechanic: z.literal('album') }).readonly()
const albumSolution = z
  .strictObject({
    mechanic: z.literal('album'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const album = defineExplorador(
  { config: albumConfig, play: albumPlay, solution: albumSolution },
  {
    label: 'Sem esquecer, sem repetir',
    guide: { skill: 'Sem esquecer, sem repetir', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'album' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

// ── E08 A tabela da turma ──
const graficoConfig = z
  .strictObject({ mechanic: z.literal('grafico'), stage: xstage, card: card.optional() })
  .readonly()
const graficoPlay = z.strictObject({ mechanic: z.literal('grafico') }).readonly()
const graficoSolution = z
  .strictObject({
    mechanic: z.literal('grafico'),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
const grafico = defineExplorador(
  { config: graficoConfig, play: graficoPlay, solution: graficoSolution },
  {
    label: 'A tabela da turma',
    guide: { skill: 'A tabela da turma', home: 'Em construção.' },
    initialPlay: () => ({ mechanic: 'grafico' }),
    answered: () => false,
    evaluate: () => xnotYet('Em construção.', 'Em construção.'),
    hasCheckButton: () => true,
  },
)

export const M2_MECHANICS = ['fitas', 'robo', 'album', 'grafico'] as const
export const M2_CONFIGS = [fitasConfig, roboConfig, albumConfig, graficoConfig] as const
export const M2_PLAYS = [fitasPlay, roboPlay, albumPlay, graficoPlay] as const
export const M2_SOLUTIONS = [fitasSolution, roboSolution, albumSolution, graficoSolution] as const
export const M2_LOGICA = { fitas, robo, album, grafico } as const
