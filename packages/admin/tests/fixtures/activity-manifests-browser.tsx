import type { ActivityDraftView, ActivityLibraryView } from '@sistemazero/core/activity-library'
import {
  ApplyActivityManifestCommandSchema,
  materializeActivityManifestContent,
  PreviewActivityManifestCommandSchema,
} from '@sistemazero/core/activity-manifests'
import { createRoot } from 'react-dom/client'
import { ActivityLibrariesClient } from '../../src/app/admin/bibliotecas/activity-libraries-client'
import {
  activityManifestFixture,
  libraryManifestFixture,
  MANIFEST_ACTIVITY_ID,
  MANIFEST_DRAFT_ID,
  MANIFEST_LIBRARY_ID,
  manifestPreviewFixture,
} from './activity-manifests'

// Production Admin UI with a bounded HTTP double. SQL, access and idempotency are proved separately.
const at = '2026-12-08T15:00:00.000Z'
const nodeIds = new Map<string, string>()
const resolveId = (node: unknown) => {
  const key = JSON.stringify(node),
    id = nodeIds.get(key) ?? crypto.randomUUID()
  nodeIds.set(key, id)
  return id
}
let content = { ...activityManifestFixture.content, title: 'Uma sequência criada em família' }
let library: ActivityLibraryView = {
  id: MANIFEST_LIBRARY_ID,
  ...libraryManifestFixture.library,
  title: 'Explorador: descobertas em família',
  state: 'published',
  version: 2,
  publishedAt: at,
  publishedActivityCount: 1,
  activityCount: 1,
  updatedAt: at,
}
let draft: ActivityDraftView = {
  id: MANIFEST_DRAFT_ID,
  activityId: MANIFEST_ACTIVITY_ID,
  libraryId: library.id,
  version: 3,
  state: 'active',
  updatedAt: at,
  content: materializeActivityManifestContent(content, resolveId),
}
const page = <T,>(items: T[]) => ({ items, hasMore: false, nextCursor: null })
const summary = () => ({
  activityId: draft.activityId,
  libraryId: library.id,
  draftId: draft.id,
  draftVersion: draft.version,
  title: draft.content.title,
  currentRevisionId: null,
  currentRevisionNumber: null,
  updatedAt: at,
})
const originalFetch = globalThis.fetch
const requests: { path: string; method: string; body: unknown }[] = []
Object.assign(globalThis, {
  __activityManifestExample: libraryManifestFixture,
  __activityManifestRequests: requests,
})
globalThis.fetch = Object.assign(
  async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), location.origin)
    if (!url.pathname.startsWith('/api/activity-library')) return originalFetch(input, init)
    const path = url.pathname.replace('/api/activity-library', ''),
      method = init?.method ?? 'GET'
    const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : null
    requests.push({ path, method, body })
    if (path === '/libraries') return Response.json(page([library]))
    if (path === '/materials') return Response.json(page([]))
    if (path === `/libraries/${library.id}`) return Response.json(library)
    if (path === `/libraries/${library.id}/activities`) return Response.json(page([summary()]))
    if (path === `/libraries/${library.id}/activities/${draft.activityId}`)
      return Response.json(summary())
    if (path === `/drafts/${draft.id}`) return Response.json(draft)
    if (
      path === `/drafts/${draft.id}/previews` ||
      path === `/activities/${draft.activityId}/revisions`
    )
      return Response.json([])
    if (path === '/manifests/preview') {
      const command = PreviewActivityManifestCommandSchema.parse(body)
      const view = manifestPreviewFixture(command.manifest, command.targetLibraryId, {
        status: 'conflict',
        libraryStatus: command.manifest.kind === 'library' ? 'conflict' : 'unchanged',
        libraryReason:
          'Esta biblioteca já está publicada. Se usar os dados do arquivo, o nome e a descrição mudarão no catálogo. As revisões das atividades continuam iguais.',
      })
      return Response.json({
        ...view,
        library: {
          ...view.library,
          current: {
            slug: library.slug,
            title: library.title,
            description: library.description,
            curriculumFramework: library.curriculumFramework,
          },
        },
        items: view.items.map((item) => ({ ...item, currentContent: content })),
      })
    }
    if (path === '/manifests/apply') {
      const command = ApplyActivityManifestCommandSchema.parse(body)
      const entry =
        command.manifest.kind === 'library' ? command.manifest.activities[0]! : command.manifest
      if (
        command.resolutions.some((item) => item.kind === 'activity' && item.action === 'replace')
      ) {
        content = entry.content
        draft = {
          ...draft,
          version: draft.version + 1,
          content: materializeActivityManifestContent(content, resolveId),
        }
      }
      if (
        command.manifest.kind === 'library' &&
        command.resolutions.some((item) => item.kind === 'library' && item.action === 'replace')
      )
        library = { ...library, ...command.manifest.library, version: library.version + 1 }
      return Response.json({
        operationId: command.operationId,
        libraryId: library.id,
        libraryStatus: 'kept',
        items: [
          {
            sourceNamespace: entry.sourceNamespace,
            key: entry.key,
            activityId: draft.activityId,
            draftId: draft.id,
            status: 'updated',
          },
        ],
      })
    }
    if (path === `/libraries/${library.id}/manifest`)
      return Response.json({
        ...libraryManifestFixture,
        activities: [{ ...libraryManifestFixture.activities[0], content }],
      })
    if (path === `/activities/${draft.activityId}/manifest`)
      return Response.json({ ...activityManifestFixture, content })
    return Response.json(
      { error: { code: 'TEST_ROUTE_MISSING', message: `Rota não simulada: ${path}` } },
      { status: 404 },
    )
  },
  { preconnect: originalFetch.preconnect },
)

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente')
createRoot(root).render(
  <main className="mx-auto max-w-6xl p-4 md:p-8">
    <ActivityLibrariesClient canWrite userId="a0000000-0000-4000-8000-000000000001" />
  </main>,
)
