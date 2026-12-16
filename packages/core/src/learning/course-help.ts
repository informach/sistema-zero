import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * A dúvida sobre o CURSO inteiro (Mesa da família, lote 4, 16/12/2026): o "Travou em algum ponto?"
 * da prancha Curso. É o mesmo caminho da dúvida da aula (`section-help`: a conversa da pessoa com
 * a equipe, que chega em Recados), só que sem aula e sem parte: a conversa nasce com o curso
 * (`courseId`) e o título do curso. Rota: `POST /members/courses/:slug/course-help`.
 *
 * A dúvida da aula continua no formato de sempre (`POST /members/lessons/:id/section-help` com
 * `sectionId`); esta rota é nova e não muda aquela.
 */

/** O mesmo teto da dúvida da aula. */
export const COURSE_HELP_BODY_MAX = 8_000

export const CourseHelpRequestSchema = z.strictObject({
  body: z.string().trim().min(1).max(COURSE_HELP_BODY_MAX),
  /** Id do pedido gerado na tela: tentar de novo com o mesmo id não duplica a mensagem. */
  requestId: IdentityUuidSchema.optional(),
  /** O texto veio da fala transcrita (botão "Falar"): a equipe vê o selo "falado". */
  spoken: z.boolean().optional(),
})
export type CourseHelpRequest = z.infer<typeof CourseHelpRequestSchema>

/** A conversa em Recados onde a resposta da equipe vai aparecer. */
export const CourseHelpReceiptSchema = z.strictObject({ threadId: IdentityUuidSchema })
export type CourseHelpReceipt = z.infer<typeof CourseHelpReceiptSchema>
