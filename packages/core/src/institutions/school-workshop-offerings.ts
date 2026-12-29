/**
 * A escolha do conteúdo das oficinas da escola (proposta Família, oficinas da escola E-3; desenho em
 * `docs/familias-e-escolas/proposta-tecnica/08-oficinas-institucionais.md`, seções 3 e 8).
 *
 * A escola escolhe entre os cursos ao vivo que o Sistema Zero publicou e qualificou para o formato,
 * e guarda a OFERTA: o curso, o formato, um título, as orientações de logística e o recorte das aulas
 * na ordem do curso. Ela não envia blocos, partes novas nem regras: o conteúdo continua sendo o
 * publicado. Mudar a oferta sobe a versão; trocar de curso é outra oferta.
 */

import { SCHOOL_WORKSHOP_FORMATS, type SchoolWorkshopFormat } from './school'

/** Um curso que a escola pode escolher, como o Members o lê (só leitura). */
export interface SchoolWorkshopCourseView {
  courseId: string
  slug: string
  title: string
  description: string
  /** As aulas publicadas, na ordem do curso: cada uma vira um encontro. */
  lessons: { id: string; title: string }[]
  /** Os formatos em que o Sistema Zero deixa conduzir este curso. */
  formats: SchoolWorkshopFormat[]
  /** Por que o presencial não está disponível (a qualificação no tablet), ou `null`. */
  onsiteIssue: string | null
}

/** Uma oficina de escola tem de 1 a 24 encontros (o teto das turmas). */
export const SCHOOL_WORKSHOP_MAX_LESSONS = 24

/** Os formatos do curso: online sempre (o computador é a base); presencial só qualificado no tablet. */
export function schoolWorkshopCourseFormats(onsiteIssue: string | null): SchoolWorkshopFormat[] {
  return SCHOOL_WORKSHOP_FORMATS.filter((format) => format !== 'onsite' || onsiteIssue === null)
}

export const SCHOOL_WORKSHOP_OFFERING_TITLE_MIN = 3
export const SCHOOL_WORKSHOP_OFFERING_TITLE_MAX = 120
export const SCHOOL_WORKSHOP_OFFERING_LOGISTICS_MAX = 1000

export const SCHOOL_WORKSHOP_OFFERING_STATUSES = ['ativa', 'arquivada'] as const
export type SchoolWorkshopOfferingStatus = (typeof SCHOOL_WORKSHOP_OFFERING_STATUSES)[number]

/** O que a escola manda ao criar a oferta. */
export interface SchoolWorkshopOfferingInput {
  courseId: string
  format: SchoolWorkshopFormat
  title: string
  logistics: string
  lessonIds: string[]
}

/** A mudança da oferta (o curso não muda); `version` é a que a pessoa estava vendo. */
export interface SchoolWorkshopOfferingPatch {
  version: number
  format?: SchoolWorkshopFormat
  title?: string
  logistics?: string
  lessonIds?: string[]
}

export interface SchoolWorkshopOfferingView {
  id: string
  courseId: string
  courseTitle: string
  format: SchoolWorkshopFormat
  title: string
  logistics: string
  /** O recorte, na ordem do curso, com os títulos das aulas do momento em que foi escolhido. */
  lessons: { id: string; title: string }[]
  version: number
  status: SchoolWorkshopOfferingStatus
  createdAt: string
  updatedAt: string
}

/** A frase de quem tenta mandar conteúdo em vez de escolher o publicado. */
export const SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED =
  'A escola escolhe o conteúdo publicado pelo Sistema Zero: não envia blocos, partes nem regras.'

const OFFERING_KEYS = ['courseId', 'format', 'title', 'logistics', 'lessonIds'] as const
const PATCH_KEYS = ['version', 'format', 'title', 'logistics', 'lessonIds'] as const

function textIssue(value: unknown, field: 'title' | 'logistics'): string | null {
  if (typeof value !== 'string') return field === 'title' ? 'Dê um título à oficina.' : null
  const trimmed = value.trim()
  if (field === 'title') {
    if (
      trimmed.length < SCHOOL_WORKSHOP_OFFERING_TITLE_MIN ||
      trimmed.length > SCHOOL_WORKSHOP_OFFERING_TITLE_MAX
    )
      return `O título tem de ${SCHOOL_WORKSHOP_OFFERING_TITLE_MIN} a ${SCHOOL_WORKSHOP_OFFERING_TITLE_MAX} letras.`
    return null
  }
  return trimmed.length > SCHOOL_WORKSHOP_OFFERING_LOGISTICS_MAX
    ? `As orientações têm até ${SCHOOL_WORKSHOP_OFFERING_LOGISTICS_MAX} letras.`
    : null
}

function lessonsIssue(value: unknown, course: SchoolWorkshopCourseView): string | null {
  const order = course.lessons.map((lesson) => lesson.id)
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > SCHOOL_WORKSHOP_MAX_LESSONS ||
    new Set(value).size !== value.length ||
    value.some((id) => typeof id !== 'string' || !order.includes(id))
  )
    return 'Escolha as aulas do curso que entram na oficina.'
  const positions = (value as string[]).map((id) => order.indexOf(id))
  if (positions.some((position, i) => i > 0 && position < (positions[i - 1] ?? 0)))
    return 'As aulas seguem a ordem do curso.'
  return null
}

function formatIssue(
  value: unknown,
  course: SchoolWorkshopCourseView,
  contractFormats: readonly SchoolWorkshopFormat[],
): string | null {
  if (!SCHOOL_WORKSHOP_FORMATS.includes(value as SchoolWorkshopFormat))
    return 'Escolha o formato da oficina.'
  const format = value as SchoolWorkshopFormat
  if (!contractFormats.includes(format)) return 'O contrato da escola não tem este formato.'
  if (!course.formats.includes(format))
    return format === 'onsite' && course.onsiteIssue
      ? course.onsiteIssue
      : 'Este curso ainda não está disponível neste formato.'
  return null
}

/** O motivo da recusa da oferta nova, ou `null`. `course` é o do Members (`null` = não está apto). */
export function schoolWorkshopOfferingIssue(
  value: unknown,
  course: SchoolWorkshopCourseView | null,
  contractFormats: readonly SchoolWorkshopFormat[],
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Informe a oficina.'
  const input = value as Record<string, unknown>
  if (Object.keys(input).some((key) => !(OFFERING_KEYS as readonly string[]).includes(key)))
    return SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED
  if (!course) return 'Este curso não está disponível para as oficinas da escola.'
  return (
    formatIssue(input.format, course, contractFormats) ??
    textIssue(input.title, 'title') ??
    textIssue(input.logistics, 'logistics') ??
    lessonsIssue(input.lessonIds, course)
  )
}

/** O motivo da recusa da mudança, ou `null`. */
export function schoolWorkshopOfferingPatchIssue(
  value: unknown,
  course: SchoolWorkshopCourseView | null,
  contractFormats: readonly SchoolWorkshopFormat[],
): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Informe a mudança.'
  const patch = value as Record<string, unknown>
  if (Object.keys(patch).some((key) => !(PATCH_KEYS as readonly string[]).includes(key)))
    return SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED
  if (typeof patch.version !== 'number' || !Number.isInteger(patch.version) || patch.version < 1)
    return 'Abra a oficina de novo antes de mudar.'
  if (!course) return 'Este curso não está mais disponível para as oficinas da escola.'
  if (patch.format !== undefined) {
    const issue = formatIssue(patch.format, course, contractFormats)
    if (issue) return issue
  }
  if (patch.title !== undefined) {
    const issue = textIssue(patch.title, 'title')
    if (issue) return issue
  }
  if (patch.logistics !== undefined) {
    if (typeof patch.logistics !== 'string') return 'Confira as orientações.'
    const issue = textIssue(patch.logistics, 'logistics')
    if (issue) return issue
  }
  if (patch.lessonIds !== undefined) return lessonsIssue(patch.lessonIds, course)
  return null
}

/** O recorte com os títulos do curso de agora, na ordem do curso. */
export function schoolWorkshopLessonsOf(
  lessonIds: readonly string[],
  course: SchoolWorkshopCourseView,
): { id: string; title: string }[] {
  return course.lessons.filter((lesson) => lessonIds.includes(lesson.id))
}
