import type { AgeBand } from '@sistemazero/core/age-bands'
import { courseState } from './course-state'
import type { MyCourseView } from './types'

/** Quantos cursos os "Últimos lançamentos" do Início mostram. */
export const ULTIMOS_LANCAMENTOS = 3

const time = (value: string | null | undefined) => {
  const parsed = value ? Date.parse(value) : Number.NaN
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Os cursos mais recentemente publicados da faixa da criança (14/12/2026, pedido da dona: o
 * Início mostra os lançamentos; a lista completa fica nas trilhas do Aprender).
 *
 * - Da faixa: o curso "para todas as idades" ou o da faixa dela. O curso sem faixa fica de fora;
 *   sem a faixa da criança (ou com um members antigo, sem o campo), não há filtro.
 * - Fora o curso que já está no destaque "Continuar" (`excluirSlug`) e o curso sem aulas.
 * - Do mais novo para o mais antigo pela primeira ida ao ar; sem data, vai para o fim.
 */
export function ultimosLancamentos<T extends MyCourseView>(
  courses: readonly T[],
  { band, excluirSlug }: { band: AgeBand | null; excluirSlug: string | null },
): T[] {
  return courses
    .filter((course) => course.courseSlug !== excluirSlug)
    .filter((course) => courseState(course) !== 'content-unavailable')
    .filter(
      (course) =>
        !band || course.ageBand === undefined || course.allAges === true || course.ageBand === band,
    )
    .map((course, index) => ({ course, index, at: time(course.publishedAt) }))
    .sort((a, b) => {
      if (a.at !== b.at) {
        if (a.at === null) return 1
        if (b.at === null) return -1
        return b.at - a.at
      }
      return a.index - b.index
    })
    .slice(0, ULTIMOS_LANCAMENTOS)
    .map(({ course }) => course)
}

/** O botão do cartão: a mesma régua do cartão de curso de sempre. */
export function acaoDoLancamento(course: MyCourseView): string {
  const state = courseState(course)
  if (state === 'review') return 'Revisar curso'
  return state === 'continue' ? 'Continuar' : 'Começar agora'
}

/** O curso do destaque do Início, pelo link dele (`/cursos/<slug>...`). */
export function cursoDoDestaque(primary: { kind: string; href: string } | null): string | null {
  if (primary?.kind !== 'course') return null
  const match = /^\/cursos\/([^/?#]+)/.exec(primary.href)
  if (!match?.[1]) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    return null
  }
}
