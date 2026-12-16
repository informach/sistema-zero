import { z } from 'zod'

/**
 * Quem apresenta o curso (Mesa da família, lote 4, 16/12/2026): o nome que as capas mostram
 * ("com Helena"), e a foto que o cabeçalho do curso mostra ao lado do nome. Os dois são opcionais
 * e são do CURSO (a área da família lê). Não confundir com a assinatura do certificado
 * (`course/certificate`), que é de quem assina o documento.
 *
 * Fonte única para o members (validação da autoria), o Admin (formulário) e o member-shell (as
 * leituras). Puro: sem IO.
 */

/** O nome cabe na linha da capa ("com <nome>"). */
export const MAX_COURSE_PRESENTER_NAME_LENGTH = 80
/** A foto segue a régua da capa do curso: endereço http(s) de até 2.000 caracteres. */
export const MAX_COURSE_PRESENTER_PHOTO_URL_LENGTH = 2000
const HTTP_URL = /^https?:\/\//i

/** Apara e junta os espaços. Vazio (ou só espaços) = sem quem apresenta (`null`). */
export function normalizeCoursePresenterName(value: string | null | undefined): string | null {
  const name = (value ?? '').replace(/\s+/g, ' ').trim()
  return name ? name : null
}

/** Motivo da recusa do nome, ou `null` quando ele serve (vazio serve: limpa o campo). */
export function coursePresenterNameIssue(value: string | null | undefined): string | null {
  const name = normalizeCoursePresenterName(value)
  if (name && name.length > MAX_COURSE_PRESENTER_NAME_LENGTH)
    return `O nome de quem apresenta cabe em ${MAX_COURSE_PRESENTER_NAME_LENGTH} caracteres.`
  return null
}

/** Apara a URL da foto. Vazio = sem foto (`null`). */
export function normalizeCoursePresenterPhotoUrl(value: string | null | undefined): string | null {
  const url = (value ?? '').trim()
  return url ? url : null
}

/** A foto é um endereço http(s) de até 2.000 caracteres (a mesma régua da capa do curso). */
export function isCoursePresenterPhotoUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_COURSE_PRESENTER_PHOTO_URL_LENGTH &&
    HTTP_URL.test(value)
  )
}

export const CoursePresenterNameSchema = z.string().min(1).max(MAX_COURSE_PRESENTER_NAME_LENGTH)
export const CoursePresenterPhotoUrlSchema = z
  .string()
  .max(MAX_COURSE_PRESENTER_PHOTO_URL_LENGTH)
  .regex(HTTP_URL)

/**
 * Os campos nas leituras (catálogo, detalhe do curso, trilha, certificados): OPCIONAIS, porque o
 * members anterior não manda, e anuláveis (`null` = o curso não tem quem apresenta).
 */
export const CoursePresenterViewFieldsSchema = z.object({
  presenterName: CoursePresenterNameSchema.nullable().optional(),
  presenterPhotoUrl: CoursePresenterPhotoUrlSchema.nullable().optional(),
})
export type CoursePresenterViewFields = z.infer<typeof CoursePresenterViewFieldsSchema>
