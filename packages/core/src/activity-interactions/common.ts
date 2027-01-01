import { z } from 'zod'
import { ActivityInteractionFigureSchema } from './figures'
export const ACTIVITY_INTERACTION_VERSION = 1
export const common = {
  version: z.literal(ACTIVITY_INTERACTION_VERSION),
  prompt: z.string().trim().min(1).max(1_600),
  hints: z.array(z.string().trim().min(1).max(500)).max(4).readonly(),
  // Sem default: as revisões publicadas antes deste campo mantêm seus bytes.
  figure: ActivityInteractionFigureSchema.optional(),
  /** Apoio autoral opcional, sem gabarito e sem avaliação automática da representação. */
  representationTools: z.literal('math-board').optional(),
}
