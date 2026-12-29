import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'

export const PEDAGOGICAL_TASK_DEMANDS = [
  'reading',
  'writing',
  'math',
  'communication',
  'deviceOperation',
] as const
export const PEDAGOGICAL_TASK_DEMAND_LABELS: Record<
  (typeof PEDAGOGICAL_TASK_DEMANDS)[number],
  string
> = {
  reading: 'Leitura',
  writing: 'Escrita',
  math: 'Matemática',
  communication: 'Comunicação',
  deviceOperation: 'Operação do aparelho',
}
export const GuideReferenceIdSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}:p\d{1,6}$/)
const edition = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const text = z.string().trim().max(2000)
export const GuidePlanningSchema = z
  .strictObject({
    version: z.literal(1),
    ageBand: AgeBandSchema,
    guideEdition: edition,
    sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
    status: z.enum(['draft', 'reviewed']),
    objectiveRefs: z
      .array(GuideReferenceIdSchema)
      .max(4)
      .refine((refs) => new Set(refs).size === refs.length),
    demands: z.strictObject({
      reading: text,
      writing: text,
      math: text,
      communication: text,
      deviceOperation: text,
    }),
    objective: text,
    supports: text,
    teachFirst: text,
    observableAction: text,
    deepenChallenge: text,
  })
  .superRefine((planning, ctx) => {
    if (planning.objectiveRefs.some((ref) => !ref.startsWith(`${planning.guideEdition}:`)))
      ctx.addIssue({
        code: 'custom',
        path: ['objectiveRefs'],
        message: 'As referências precisam pertencer à edição indicada.',
      })
    if (planning.status !== 'reviewed') return
    if (!planning.objectiveRefs.length)
      ctx.addIssue({
        code: 'custom',
        path: ['objectiveRefs'],
        message: 'Escolha ao menos uma referência do guia.',
      })
    for (const demand of PEDAGOGICAL_TASK_DEMANDS)
      if (planning.demands[demand].length < 3)
        ctx.addIssue({
          code: 'custom',
          path: ['demands', demand],
          message: `Descreva a demanda de ${PEDAGOGICAL_TASK_DEMAND_LABELS[demand].toLocaleLowerCase('pt-BR')}, inclusive quando não é exigida.`,
        })
    for (const key of [
      'objective',
      'supports',
      'teachFirst',
      'observableAction',
      'deepenChallenge',
    ] as const)
      if (planning[key].length < 10)
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message:
            'Complete a orientação com pelo menos 10 caracteres antes de marcar como revisada.',
        })
  })
  .readonly()
export const GuidePlanningRevisionSchema = z.strictObject({
  revision: z.number().int().positive(),
  plan: GuidePlanningSchema,
  instructionVersion: z.number().int().nonnegative(),
  createdBy: z.string().uuid(),
  createdAt: z.string().datetime(),
})
export const GuidePlanningHistorySchema = z.strictObject({
  history: z.array(GuidePlanningRevisionSchema).max(20),
})
export const GuidePlanningSaveSchema = z.strictObject({
  plan: GuidePlanningSchema,
  expectedRevision: z.number().int().nonnegative(),
})
export type GuidePlanningRevision = z.infer<typeof GuidePlanningRevisionSchema>
export type GuidePlanning = z.infer<typeof GuidePlanningSchema>

const GuideReferenceSchema = z.strictObject({
  id: GuideReferenceIdSchema,
  sectionId: GuideReferenceIdSchema,
  sectionTitle: z.string(),
  text: z.string(),
})
export const GuideReferenceCatalogSchema = z.strictObject({
  ageBand: AgeBandSchema,
  guideEdition: edition,
  sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
  sections: z.array(z.strictObject({ id: GuideReferenceIdSchema, title: z.string() })),
  items: z.array(GuideReferenceSchema).max(20),
  selected: z.array(GuideReferenceSchema).max(4),
  total: z.number().int().nonnegative(),
})
export type GuideReferenceCatalog = z.infer<typeof GuideReferenceCatalogSchema>

export function draftGuidePlanning(
  metadata: Pick<GuideReferenceCatalog, 'ageBand' | 'guideEdition' | 'sourceSha256'>,
): GuidePlanning {
  return {
    version: 1,
    ageBand: metadata.ageBand,
    guideEdition: metadata.guideEdition,
    sourceSha256: metadata.sourceSha256,
    status: 'draft',
    objectiveRefs: [],
    demands: { reading: '', writing: '', math: '', communication: '', deviceOperation: '' },
    objective: '',
    supports: '',
    teachFirst: '',
    observableAction: '',
    deepenChallenge: '',
  }
}
