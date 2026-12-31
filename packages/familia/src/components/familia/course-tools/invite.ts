import type { Child } from '@sistemazero/core/course-tools'
import { cursoHref } from '@/lib/familia-routes'
export function skillInvitation(
  slug: string,
  outline: string[],
  collecting: string[],
  child: Child,
) {
  const source = child.source.exercitar
  const answered = source?.origin === 'activity' && !!child.answers.exercitar?.length
  const id = outline.find((x) => collecting.includes(x) && (!answered || source?.lessonId === x))
  if (!id) return null
  return { number: outline.indexOf(id) + 1, href: cursoHref(slug, id), answered }
}
