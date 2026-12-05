/**
 * A4 (Sistema Zero Escola): a professora estuda com a própria conta no app Escola. Os cursos e as
 * aulas moram dentro das duas áreas do menu que levam até eles: a Jornada (a Jornada do professor,
 * nos cursos canônicos da Jornada compartilhada) e a Formação (as trilhas, cursos específicos do
 * Escola). Puro: as páginas, a casca, as telas e os testes leem daqui.
 */

export const COURSE_SECTIONS = ['jornada', 'formacao'] as const
export type CourseSection = (typeof COURSE_SECTIONS)[number]

/** `/jornada/cursos/<slug>` ou `/formacao/cursos/<slug>`. */
export function escolaCourseHref(section: CourseSection, slug: string): string {
  return `/${section}/cursos/${encodeURIComponent(slug)}`
}

/** A aula dentro do curso: `/<área>/cursos/<slug>/aulas/<aula>`. */
export function escolaLessonHref(section: CourseSection, slug: string, lessonId: string): string {
  return `${escolaCourseHref(section, slug)}/aulas/${encodeURIComponent(lessonId)}`
}

const LESSON_PATH = /^\/(?:jornada|formacao)\/cursos\/[^/]+\/aulas\/[^/]+\/?$/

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
  return (pathname ?? '').startsWith('/formacao/') ? 'formacao' : 'jornada'
}

/** O caminho de volta para a área: "Voltar para a Jornada" ou "Voltar para a Formação". */
export function sectionBack(section: CourseSection): { href: string; label: string } {
  return section === 'formacao'
    ? { href: '/formacao', label: 'Voltar para a Formação' }
    : { href: '/jornada', label: 'Voltar para a Jornada' }
}
