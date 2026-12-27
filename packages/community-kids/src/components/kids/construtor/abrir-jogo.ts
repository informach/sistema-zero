import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import { ActivityAttemptCardSchema } from '@sistemazero/core/activity-attempts/card'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import {
  enderecoDaAtividade,
  enderecoDaTentativa,
} from '@/components/kids/explorador/volta-ao-mapa'
import { financeGame, financeNumber, financeTier } from './financeira-progress'

type Item = ActivityCataloguePage['items'][number]

// O gesto de escolher uma missão inicia ou retoma a tentativa. Se a edição ou o acesso
// mudar, a ficha normal explica a situação antes de qualquer nova ação.
export async function openGame(
  library: string,
  item: Item,
  origin?: string,
  pedido?: { signal: AbortSignal; operationId: string },
) {
  const fallback = enderecoDaAtividade(library, item, origin)
  const [res, history] = await Promise.all([
    fetch(`/api/bibliotecas/fichas/${item.activityId}/${item.revisionId}`, {
      cache: 'no-store',
      signal: pedido?.signal,
    }),
    fetch(`/api/bibliotecas/tentativas?activityId=${item.activityId}`, {
      cache: 'no-store',
      signal: pedido?.signal,
    }),
  ])
  if (!res.ok || !history.ok) return fallback
  const sheet = (await res.json()) as {
    content: LearnerActivityContent
    libraryId: string
    activityId: string
    revisionId: string
    withdrawn: boolean
    variants: unknown[]
    libraryAccess?: { libraryLicenseId: string } | null
  }
  if (
    sheet.libraryId !== library ||
    sheet.activityId !== item.activityId ||
    sheet.revisionId !== item.revisionId ||
    sheet.withdrawn ||
    sheet.content.title !== item.title ||
    sheet.variants.length !== 1 ||
    financeGame(sheet.content) !== financeNumber(item.title)
  )
    return fallback
  const attempts = ActivityAttemptCardSchema.array().parse(await history.json())
  const open = attempts.find(
    (a) =>
      a.libraryId === library &&
      a.activityId === item.activityId &&
      a.activityTitle === item.title &&
      !a.sharedSessionId &&
      ['created', 'in_progress', 'ready_for_review', 'paused'].includes(a.state),
  )
  if (open) return enderecoDaTentativa(open.attemptId, origin)
  const edition = financeTier(item.title)
  if (
    edition?.startsWith('arquiteto') ||
    edition?.startsWith('realizador') ||
    edition === 'visionario-avancado'
  ) {
    const completed = attempts.find(
      (a) =>
        a.libraryId === library &&
        a.activityId === item.activityId &&
        a.activityTitle === item.title &&
        !a.sharedSessionId &&
        a.state === 'completed',
    )
    if (completed) return enderecoDaTentativa(completed.attemptId, origin)
  }
  if (!sheet.libraryAccess) return fallback
  const response = await fetch('/api/bibliotecas/tentativas', {
    method: 'POST',
    signal: pedido?.signal,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      operationId: pedido?.operationId ?? crypto.randomUUID(),
      revisionId: item.revisionId,
      variantId: sheet.content.variantId,
      origin: { kind: 'family_library', libraryLicenseId: sheet.libraryAccess.libraryLicenseId },
    }),
  })
  if (!response.ok) return fallback
  const body = await response.json()
  return body?.attempt?.id ? enderecoDaTentativa(body.attempt.id, origin) : fallback
}
