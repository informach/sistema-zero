import 'server-only'
import type { SchoolClassView } from '@sistemazero/core/institutions'
import type { EscolaLink } from '@/lib/escola-session'
import { currentYear, readClasses, readMyClasses, readYears, type SchoolRead } from './school-reads'

/**
 * As turmas que cada função alcança nas telas do professor (A3): o professor, as dele
 * (`/my-classes`, pelas linhas de `class_teachers`); a gestão e a coordenação, as do ano letivo em
 * andamento (elas atribuem em qualquer turma). Só as turmas ativas.
 */
export async function readTeachingClasses(
  link: EscolaLink,
): Promise<SchoolRead<SchoolClassView[]>> {
  if (link.role === 'professor') {
    const mine = await readMyClasses(link.institutionId)
    return mine.ok ? { ok: true, data: mine.data.classes } : mine
  }
  const years = await readYears(link.institutionId)
  if (!years.ok) return years
  const year = currentYear(years.data.years)
  if (!year) return { ok: true, data: [] }
  const classes = await readClasses(link.institutionId, year.id)
  return classes.ok
    ? { ok: true, data: classes.data.classes.filter((klass) => klass.status === 'ativa') }
    : classes
}

/**
 * Uma turma pelo id: o professor só acha as dele (a de outra pessoa é como não existir, 404); a
 * gestão e a coordenação acham qualquer turma da escola, também de outros anos.
 */
export async function readTeachingClass(
  link: EscolaLink,
  classId: string,
): Promise<SchoolRead<SchoolClassView>> {
  const list =
    link.role === 'professor'
      ? await readMyClasses(link.institutionId).then((r) =>
          r.ok ? { ok: true as const, data: r.data.classes as SchoolClassView[] } : r,
        )
      : await readClasses(link.institutionId).then((r) =>
          r.ok ? { ok: true as const, data: r.data.classes } : r,
        )
  if (!list.ok) return list
  const found = list.data.find((klass) => klass.id === classId)
  return found ? { ok: true, data: found } : { ok: false, status: 404 }
}
