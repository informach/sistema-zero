import type { SchoolLearnerHomeActivityView } from '@sistemazero/core/institutions'
import type {
  ParaFazerContinueItem,
  ParaFazerFamilyItem,
} from '@sistemazero/member-shell/lib/para-fazer'

/** Para onde a atividade da escola abre em casa (só a que a professora deixou continuar). */
export function schoolHomeHref(
  activity: SchoolLearnerHomeActivityView,
  courseSlugs: ReadonlyMap<string, string>,
): string | null {
  if (!activity.mayContinueAtHome) return null
  if (activity.kind === 'biblioteca_atividade') {
    const query = new URLSearchParams({
      revisao: activity.contentRevisionId,
      biblioteca: activity.parentId,
    })
    return `/bibliotecas/atividade/${encodeURIComponent(activity.contentId)}?${query}`
  }
  const slug = courseSlugs.get(activity.parentId)
  return slug
    ? `/cursos/${encodeURIComponent(slug)}/aulas/${encodeURIComponent(activity.contentId)}`
    : null
}

/** Para onde a sugestão da família leva: a tentativa aberta ou a ficha da revisão sugerida. */
export function familyHref(item: ParaFazerFamilyItem): string {
  const { suggestion } = item
  if (suggestion.attempt && item.state !== 'nao-comecou')
    return `/bibliotecas/tentativa/${encodeURIComponent(suggestion.attempt.attemptId)}`
  const query = new URLSearchParams({
    revisao: suggestion.revisionId,
    biblioteca: suggestion.libraryId,
  })
  if (suggestion.variantId) query.set('variante', suggestion.variantId)
  return `/bibliotecas/atividade/${encodeURIComponent(suggestion.activityId)}?${query}`
}

export function continueHref(item: ParaFazerContinueItem): string {
  return `/bibliotecas/tentativa/${encodeURIComponent(item.attempt.attemptId)}`
}

const DIA_DA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' })

/** O dia do prazo, curto, para o selo da Faísca ("sexta"). */
export function diaDoPrazo(dueOn: string): string | null {
  const date = new Date(`${dueOn}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return DIA_DA_SEMANA.format(date).replace('-feira', '')
}
