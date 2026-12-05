import type { LessonBlockView } from '@sistemazero/member-shell/lib/types'

/** Lote K (K3): a aula da Jornada no tablet, já em partes (a leitura do Members, conferida). */
export interface SchoolLessonRead {
  id: string
  title: string
  courseSlug: string
  positionSeconds: number | null
  completed: boolean
  completionAvailable: boolean
  parts: { id: string; title: string; blocks: LessonBlockView[] }[]
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/**
 * A resposta de `GET /members/school-student/lessons/:id` em partes: cada parte com os blocos dela,
 * na ordem; a aula sem partes vira uma parte só com o título da aula. Fora da forma, `null`.
 * `completionAvailable` ausente vale `false` (nunca promete concluir no tablet sem o Members dizer).
 */
export function schoolLessonRead(raw: unknown): SchoolLessonRead | null {
  const body = record(raw)
  if (!body || typeof body.id !== 'string' || typeof body.title !== 'string') return null
  const blocks = (Array.isArray(body.blocks) ? body.blocks : [])
    .map(record)
    .filter((block): block is Record<string, unknown> => Boolean(block))
    .filter((block) => typeof block.id === 'string' && typeof block.kind === 'string')
    .sort(
      (a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0),
    ) as unknown as LessonBlockView[]
  const byId = new Map(blocks.map((block) => [block.id, block]))
  const sections = (Array.isArray(body.sections) ? body.sections : [])
    .map(record)
    .filter((section): section is Record<string, unknown> => Boolean(section))
    .filter((section) => typeof section.id === 'string' && typeof section.title === 'string')
  const parts = sections.length
    ? sections.map((section) => ({
        id: section.id as string,
        title: section.title as string,
        blocks: (Array.isArray(section.blockIds) ? section.blockIds : [])
          .map((id) => (typeof id === 'string' ? byId.get(id) : undefined))
          .filter((block): block is LessonBlockView => Boolean(block)),
      }))
    : [{ id: body.id, title: body.title, blocks }]
  const school = record(body.school)
  return {
    id: body.id,
    title: body.title,
    courseSlug: typeof body.courseSlug === 'string' ? body.courseSlug : '',
    positionSeconds: typeof body.positionSeconds === 'number' ? body.positionSeconds : null,
    completed: body.completed === true || typeof school?.completedAt === 'string',
    completionAvailable: school?.completionAvailable === true,
    parts,
  }
}
