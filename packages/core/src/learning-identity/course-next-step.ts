import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * O próximo passo do adulto num curso (redesenho do Família pelo perfil Realizador, 12/12/2026):
 * uma frase curta que a própria pessoa anota ao parar a aula ("Parar e anotar onde parei") ou no
 * fim dela ("Leve uma ideia para casa"), para retomar depois de uma pausa. Guia de Perfis
 * Pedagógicos, Realizador: pausas, repetição e retomada, com o próximo passo registrado.
 * É privado: só a conta que escreveu lê. Uma frase por curso; anotar de novo troca a anterior.
 */
export const COURSE_NEXT_STEP_MAX = 280

/** Espaços colapsados e aparados; vazio vira `null` (apagar a frase). */
const NextStepText = z
  .string()
  .max(COURSE_NEXT_STEP_MAX * 2)
  .transform((value) => value.replace(/\s+/g, ' ').trim())
  .pipe(z.string().max(COURSE_NEXT_STEP_MAX))
  .transform((value) => value || null)

export const CourseNextStepViewSchema = z
  .strictObject({
    text: z.string().min(1).max(COURSE_NEXT_STEP_MAX),
    /** A aula em que a frase foi anotada (para voltar a ela). */
    lessonId: IdentityUuidSchema.nullable(),
    /** Veio falada (falar em vez de escrever). */
    spoken: z.boolean(),
    updatedAt: InstantSchema,
  })
  .readonly()
export type CourseNextStepView = z.infer<typeof CourseNextStepViewSchema>

export const CourseNextStepResponseSchema = z
  .strictObject({ nextStep: CourseNextStepViewSchema.nullable() })
  .readonly()
export type CourseNextStepResponse = z.infer<typeof CourseNextStepResponseSchema>

/** `PUT …/next-step`: grava (ou troca) a frase do curso. `text` vazio apaga. */
export const PutCourseNextStepBodySchema = z.strictObject({
  text: NextStepText,
  lessonId: IdentityUuidSchema.nullable(),
  spoken: z.boolean().default(false),
})
export type PutCourseNextStepBody = z.infer<typeof PutCourseNextStepBodySchema>
