/**
 * Os endereços da área dos pais que ficou no Kids, num lugar só: a barra, os atalhos e os testes
 * leem daqui. `/responsavel` e `/responsavel/ajuda` continuam existindo só como redirecionamento,
 * porque e-mails antigos (o aviso de resposta do atendimento) apontam para eles.
 */
export type ParentSectionId = 'familia' | 'cursos' | 'conta' | 'ajuda'

/** O responsável recebe dúvidas de aula e recados gerais enviados pela equipe à sua conta. */
export function isParentHelpContext(context: string): boolean {
  return context === 'lesson_section' || context === 'general'
}

/**
 * O menu da área dos pais que ficou no Kids (proposta Família, 1.6): os filhos, os aparelhos, os
 * responsáveis e as oficinas moram no Sistema Zero Família. "Minha família" passa por `/pais`,
 * que leva ao endereço de lá (`lib/familia-handoff.ts`).
 */
export const PARENT_SECTIONS: readonly { id: ParentSectionId; label: string; href: string }[] = [
  { id: 'familia', label: 'Minha família', href: '/pais' },
  { id: 'cursos', label: 'Cursos para pais', href: '/pais/cursos' },
  { id: 'conta', label: 'Conta', href: '/pais/conta' },
  { id: 'ajuda', label: 'Ajuda', href: '/pais/ajuda' },
]

/** Os cursos para pais e a conversa de uma dúvida mandada de dentro de uma aula deles. */
export const PARENT_COURSES_HREF = '/pais/cursos'
export function parentCourseHref(slug: string, lessonId?: string | null): string {
  const base = `${PARENT_COURSES_HREF}/${encodeURIComponent(slug)}`
  return lessonId ? `${base}/aulas/${encodeURIComponent(lessonId)}` : base
}
export function parentDoubtHref(threadId: string): string {
  return `/pais/ajuda/duvidas/${encodeURIComponent(threadId)}`
}
/** A parte da Ajuda com as dúvidas dos cursos para pais (título da lista e o aviso da aula). */
export const PARENT_DOUBTS_TITLE = 'Suas dúvidas sobre os cursos'
/** Onde a resposta aparece, no aviso do "Preciso de ajuda" dentro da aula. */
export const PARENT_DOUBTS_LABEL = `em Ajuda, na parte ${PARENT_DOUBTS_TITLE}`

/** A conversa com a equipe (era `/responsavel/ajuda`). */
export const PARENT_SUPPORT_HREF = '/pais/ajuda/atendimento'
