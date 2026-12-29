import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * "Minha lista" (proposta Família 1.8): o curso que o próprio sujeito de estudo guardou. É um
 * marcador privado: não concede acesso, não matricula, não mexe em progresso e não aparece para
 * mais ninguém. A lista devolve no máximo `SAVED_COURSES_LIMIT`, do mais novo para o mais antigo.
 */
export const SAVED_COURSES_LIMIT = 200

export const SavedCourseViewSchema = z
  .strictObject({
    courseId: IdentityUuidSchema,
    courseSlug: z.string().min(1).max(200),
    savedAt: InstantSchema,
  })
  .readonly()
export type SavedCourseView = z.infer<typeof SavedCourseViewSchema>

export const SavedCoursesResponseSchema = z
  .strictObject({ courses: z.array(SavedCourseViewSchema).max(SAVED_COURSES_LIMIT).readonly() })
  .readonly()
export type SavedCoursesResponse = z.infer<typeof SavedCoursesResponseSchema>

/** `PUT …/saved`: idempotente; guardar de novo conserva o primeiro `savedAt`. */
export const SaveCourseResponseSchema = z
  .strictObject({ saved: z.literal(true), savedAt: InstantSchema })
  .readonly()
export type SaveCourseResponse = z.infer<typeof SaveCourseResponseSchema>

/** `DELETE …/saved`: idempotente; tirar o que não estava guardado também responde assim. */
export const UnsaveCourseResponseSchema = z.strictObject({ saved: z.literal(false) }).readonly()
export type UnsaveCourseResponse = z.infer<typeof UnsaveCourseResponseSchema>
