/**
 * A4 (Sistema Zero Escola): a professora estuda com a própria conta no app Escola. Os cursos e as
 * aulas moram dentro das duas áreas do menu que levam até eles: as Trilhas (os cursos das trilhas das
 * faixas, os canônicos das crianças, que a professora faz com a própria conta) e a Formação (os
 * cursos específicos do Escola). Puro: as páginas, a casca, as telas e os testes leem daqui.
 */

export const COURSE_SECTIONS = ['trilhas', 'formacao'] as const
export type CourseSection = (typeof COURSE_SECTIONS)[number]

/** `/trilhas/cursos/<slug>` ou `/formacao/cursos/<slug>`. */
export function escolaCourseHref(section: CourseSection, slug: string): string {
  return `/${section}/cursos/${encodeURIComponent(slug)}`
}

/** A aula dentro do curso: `/<área>/cursos/<slug>/aulas/<aula>`. */
export function escolaLessonHref(section: CourseSection, slug: string, lessonId: string): string {
  return `${escolaCourseHref(section, slug)}/aulas/${encodeURIComponent(lessonId)}`
}

const LESSON_PATH = /^\/(?:trilhas|formacao)\/cursos\/[^/]+\/aulas\/[^/]+\/?$/

/**
 * A página da aula (a casca do Escola troca o menu lateral pela barra da aula e veste a aula com o
 * tema das aulas do Kids e do Família, `sz-lesson-ui`). O curso, sozinho, segue com o menu.
 */
export function isEscolaLessonPath(pathname: string | null | undefined): boolean {
  return LESSON_PATH.test(pathname ?? '')
}

/** A área da aula aberta, pelo endereço (`null` fora de uma aula). */
export function lessonSectionOf(pathname: string | null | undefined): CourseSection | null {
  if (!isEscolaLessonPath(pathname)) return null
  return (pathname ?? '').startsWith('/formacao/') ? 'formacao' : 'trilhas'
}

/**
 * Revisão da A4: a área do curso pelo que o Members diz dele. O curso canônico das crianças (o das
 * trilhas) mora nas Trilhas; o curso específico do Escola (destino `escola`), na Formação.
 * Outro curso não é de nenhuma das duas (`null`, a página dá 404). Sem a distribuição na leitura
 * (Members anterior ou a prévia da equipe), `undefined`: vale a área do endereço.
 */
export function courseSectionOf(course: {
  origin?: string | null
  destination?: string | null
}): CourseSection | null | undefined {
  if (course.origin === undefined) return undefined
  if (course.origin === 'shared_journey') return 'trilhas'
  if (course.origin === 'app_specific' && course.destination === 'escola') return 'formacao'
  return null
}

/**
 * Revisão da A4: as aulas do curso lido que abrem para a conta agora (a trava sequencial do Members
 * vem em `locked`). Só o curso de estudo conta: a prévia da equipe não diz a trava, e a aula sem o
 * `locked` não entra. Quem não entra leva ao curso, e não à aula travada (o 423 do Members).
 */
export function openLessonIds(course: {
  viewMode?: string
  modules: readonly { lessons: readonly { id: string; locked?: boolean }[] }[]
}): string[] {
  if (course.viewMode !== 'study') return []
  return course.modules.flatMap((module) =>
    module.lessons.filter((lesson) => lesson.locked === false).map((lesson) => lesson.id),
  )
}

/** O nome da área no alto do recado da aula. */
export function sectionKicker(section: CourseSection): string {
  return section === 'formacao' ? 'Formação' : 'Trilhas'
}

/** O caminho de volta para a área: "Voltar para as Trilhas" ou "Voltar para a Formação". */
export function sectionBack(section: CourseSection): { href: string; label: string } {
  return section === 'formacao'
    ? { href: '/formacao', label: 'Voltar para a Formação' }
    : { href: '/trilhas', label: 'Voltar para as Trilhas' }
}
