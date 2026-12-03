import type { PintaLessonDelivery } from '@sistemazero/core/learning'
import { loadPintaLessonDelivery } from '@sistemazero/member-shell/lib/pinta-lesson-document'
import { workshopAssetBundleToJson } from '@sistemazero/pinta/assets/lesson'
import { apiGet } from './api'

export type PintaReviewScope =
  | { kind: 'submission'; userId: string; blockId: string; version?: 'current' | 'previous' }
  | { kind: 'conversation_evidence'; userId: string; conversationId: string; evidenceId: string }
  | {
      kind: 'conversation_submission'
      userId: string
      conversationId: string
      version?: 'current' | 'previous'
    }
  | { kind: 'mastery'; userId: string; submissionId: string }
  | { kind: 'evidence'; userId: string; accountId: string; lessonId: string; evidenceId: string }

/** Each URL identifies an authorized record. Neither the URL nor query contains storage keys. */
export function pintaReviewURL(scope: PintaReviewScope, snapshot: PintaLessonDelivery) {
  const query = new URLSearchParams({
    requestId: snapshot.requestId,
    copyGeneration: snapshot.copyGeneration,
  })
  let path: string
  if (scope.kind === 'conversation_evidence') {
    path =
      '/api/members/teacher-threads/' +
      encodeURIComponent(scope.conversationId) +
      '/learning-evidence/' +
      encodeURIComponent(scope.evidenceId) +
      '/pinta-document'
  } else if (scope.kind === 'conversation_submission') {
    path =
      '/api/members/teacher-threads/' +
      encodeURIComponent(scope.conversationId) +
      '/submission/pinta-document'
    query.set('version', scope.version ?? 'current')
  } else if (scope.kind === 'submission') {
    path =
      '/api/members/blocks/' +
      encodeURIComponent(scope.blockId) +
      '/studio-submissions/' +
      encodeURIComponent(scope.userId) +
      '/pinta-document'
    query.set('version', scope.version ?? 'current')
  } else if (scope.kind === 'mastery') {
    path =
      '/api/members/journey/masteries/submissions/' +
      encodeURIComponent(scope.submissionId) +
      '/pinta-document'
  } else {
    path =
      '/api/members/lessons/' +
      encodeURIComponent(scope.lessonId) +
      '/learning-evidence/' +
      encodeURIComponent(scope.evidenceId) +
      '/pinta-document'
    query.set('userId', scope.userId)
    query.set('accountId', scope.accountId)
  }
  return `${path}?${query}`
}

export async function loadPintaReviewDocument(
  scope: PintaReviewScope,
  snapshot: PintaLessonDelivery,
  signal?: AbortSignal,
) {
  return loadPintaReviewDocumentURL(
    pintaReviewURL(scope, snapshot),
    { userId: scope.userId, blockId: snapshot.source.itemId },
    signal,
  )
}
export async function loadPintaReviewDocumentURL(
  url: string,
  owner: { userId: string; blockId: string },
  signal?: AbortSignal,
) {
  const view = await apiGet<unknown>(url, { signal })
  return loadPintaLessonDelivery(view, owner, { signal })
}

/** Download the authorized original, independent of experiments in the embedded editor. */
export async function downloadPintaReviewDocument(
  scope: PintaReviewScope,
  snapshot: PintaLessonDelivery,
) {
  const source = await loadPintaReviewDocument(scope, snapshot)
  const file = await workshopAssetBundleToJson(source.root, source.assets)
  if (!file.ok) throw Error('Não consegui conferir todas as peças do desenho.')
  const url = URL.createObjectURL(new Blob([file.json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${source.root.name || 'desenho'}.pinta.json`
  link.click()
  URL.revokeObjectURL(url)
}
