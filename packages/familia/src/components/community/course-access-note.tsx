import type { CatalogCourseView } from '@sistemazero/member-shell/lib/types'

/**
 * Por que o curso está liberado, quando isso pede uma frase (o curso avulso, o presente ou o acesso
 * já conquistado). A Jornada do Criador saiu (trilhas por faixa): nada aqui fala de posto ou trilha.
 */
export function courseAccessNote(reason: CatalogCourseView['accessReason']): string | null {
  if (reason === 'direct-purchase') return 'Seu curso avulso está liberado.'
  if (reason === 'gift') return 'Este curso foi liberado como presente.'
  if (reason === 'retained') return 'Acesso já conquistado: o curso continua liberado para você.'
  return null
}

export function CourseAccessNote({
  reason,
  className = 'text-muted-foreground text-sm',
}: {
  reason: CatalogCourseView['accessReason']
  className?: string
}) {
  const note = courseAccessNote(reason)
  return note ? <p className={className}>{note}</p> : null
}
