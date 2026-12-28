import { courseAccessPeriodText } from '@sistemazero/member-shell/lib/course-view'
import type { StudyCourseDetailView } from '@sistemazero/member-shell/lib/types'

const date = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
})
/** A cobertura complementar só informa o prazo. O Members sempre decide o acesso. */
export function coberturaCurso({
  accessPeriod,
  familyCatalogEndsAt,
  accessReason,
}: Pick<StudyCourseDetailView, 'accessPeriod' | 'familyCatalogEndsAt' | 'accessReason'>) {
  const original = courseAccessPeriodText(accessPeriod)
  if (!familyCatalogEndsAt || !Number.isFinite(Date.parse(familyCatalogEndsAt))) return original
  const family =
    'Incluído na assinatura da família até ' +
    date.format(new Date(familyCatalogEndsAt)) +
    ' (horário de Brasília).'
  if (!original || !accessPeriod) return family
  if (!accessPeriod.endsAt || Date.parse(accessPeriod.endsAt) >= Date.parse(familyCatalogEndsAt))
    return original
  const label = accessReason === 'direct-purchase' ? 'Sua compra avulsa' : 'Seu acesso anterior'
  return (
    family +
    ' ' +
    label +
    ' também garante este curso até ' +
    date.format(new Date(accessPeriod.endsAt)) +
    '.'
  )
}
