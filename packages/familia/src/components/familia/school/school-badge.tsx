import type { SchoolFamilyEnrollmentView } from '@sistemazero/core/institutions'
import { School } from 'lucide-react'
import { schoolBadgeText } from '@/lib/child-school'
import { cn } from '@/lib/cn'

/**
 * O selo da escola do filho (lote F, F4): a escola e a turma, sempre com o ícone e o texto. Sem
 * matrícula ativa, nada.
 *
 * Uma linha com reticências quando não cabe, mas SEM o `nowrap` do `truncate`: o texto sem quebra
 * vira a largura mínima do cartão, e numa grade sem colunas declaradas (a lista da Família no
 * celular) o cartão inteiro passava da tela a 390 px. Com a quebra liberada e o `line-clamp`, a
 * largura mínima é a de um caractere e o selo encolhe junto com o cartão.
 */
export function SchoolBadge({
  enrollment,
  className,
}: {
  enrollment: SchoolFamilyEnrollmentView | null | undefined
  className?: string
}) {
  if (!enrollment) return null
  return (
    <span className={cn('sz-chip sz-chip-acao max-w-full', className)}>
      <School aria-hidden="true" />
      <span className="line-clamp-1 whitespace-normal wrap-anywhere">
        {schoolBadgeText(enrollment)}
      </span>
    </span>
  )
}
