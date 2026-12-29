import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { LearningSubjectSchema } from './learning-subject'

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const at = InstantSchema.nullable()
const state = z.enum(['known', 'classification_pending', 'unavailable'])
/** Administrative projection only. Missing/unclassified facts never become invented zero usage. */
export const SubjectToolUsageSchema = z
  .strictObject({
    subject: LearningSubjectSchema,
    pensa: z
      .strictObject({ projects: count, projectsCompleted: count, lastActivityAt: at })
      .nullable(),
    pinta: z.strictObject({ drawings: count, deliveries: count, lastActivityAt: at }).nullable(),
    estudio: z.strictObject({ creations: count, deliveries: count, lastActivityAt: at }).nullable(),
    molda: z.strictObject({ creations: count, deliveries: count, lastActivityAt: at }).nullable(),
    clube: z.strictObject({ posts: count, comments: count, lastActivityAt: at }).nullable(),
    mural: z.strictObject({ published: count, plays: count, lastPublishedAt: at }).nullable(),
    states: z.strictObject({
      pensa: state,
      pinta: state,
      estudio: state,
      molda: state,
      clube: state,
      mural: state,
    }),
  })
  .superRefine((view, ctx) => {
    for (const key of ['pensa', 'pinta', 'estudio', 'molda', 'clube', 'mural'] as const)
      if ((view.states[key] === 'known') !== (view[key] !== null))
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'Ausência e estado do dado divergentes.',
        })
  })
  .readonly()
export type SubjectToolUsage = z.infer<typeof SubjectToolUsageSchema>
