import type { SchoolFamilyEnrollmentView } from '@sistemazero/core/institutions'
import { School } from 'lucide-react'
import { schoolBadgeText } from '@/lib/child-school'
import { cn } from '@/lib/cn'

/**
 * O selo da escola do filho (lote F, F4): a escola e a turma, sempre com o ícone e o texto. Sem
 * matrícula ativa, nada.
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
      <span className="truncate">{schoolBadgeText(enrollment)}</span>
    </span>
  )
}
