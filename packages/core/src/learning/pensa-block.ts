import { z } from 'zod'
import { PensaBoardDocumentSchema } from '../pensa/board'

/** Um quadro da atividade; apresentação e identidade são fornecidas pelo host. */
export const PensaLessonBlockSchema = z.strictObject({
  kind: z.literal('pensa'),
  initialBoard: PensaBoardDocumentSchema.nullable(),
  purpose: z.enum(['experiment', 'submission']).optional(),
})
export type PensaLessonBlock = z.infer<typeof PensaLessonBlockSchema>

export function pensaLessonBlockIssue(content: unknown): string | null {
  const parsed = PensaLessonBlockSchema.safeParse(content)
  return parsed.success ? null : 'Confira o quadro inicial e a finalidade da atividade do Pensa.'
}

export function isPensaLessonBlock(content: unknown): content is PensaLessonBlock {
  return PensaLessonBlockSchema.safeParse(content).success
}
