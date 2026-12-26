import {
  createEmptyProject,
  loadProjectSnapshotForCloud,
  replaceLocalProject,
  setStudioStorageNamespace,
} from '@sistemazero/studio'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { lessonStudioProjectId } from '../../core/src/studio/lesson-project-id'
import { LessonCopyProvider } from '../../member-shell/src/components/lesson-copy-context'
import { LessonPlayerProvider } from '../../member-shell/src/components/lesson-player-context'
import { StudioBlockView } from '../../member-shell/src/components/studio/studio-block'
import { KIDS_LESSON_COPY } from '../../member-shell/src/lib/lesson-copy-kids'
import type { StudioBlock } from '../../member-shell/src/lib/types'

const setup: {
  owner: string
  lessonId: string
  blockId: string
  sourceId: string
  content: StudioBlock
} = await (await fetch('/setup' + location.search)).json()
const request = globalThis.fetch.bind(globalThis)
globalThis.fetch = Object.assign(
  (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.href)
    if (url.origin === 'https://ct03-storage.test')
      return request(new URL(url.pathname, location.origin), init)
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/'))
      return request(input, init)
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    )
    headers.set('x-ct03-owner', setup.owner)
    return request(input, { ...init, headers })
  },
  globalThis.fetch,
)
const projectId = lessonStudioProjectId(setup.blockId, setup.owner)
const namespace = 'lesson-' + setup.owner
const sentinelNamespace = 'ct03-unrelated'
const sentinelId = 'ct03-unrelated-project'
if (new URLSearchParams(location.search).has('legacy')) {
  await replaceLocalProject(
    { ...setup.content.initialProject, id: projectId, name: 'Meu trabalho antigo' },
    { namespace: '' },
  )
}
if (!(await loadProjectSnapshotForCloud(sentinelId, { namespace: sentinelNamespace }))) {
  await replaceLocalProject(createEmptyProject(sentinelId, 'Outra criança preservada'), {
    namespace: sentinelNamespace,
  })
}
setStudioStorageNamespace(sentinelNamespace)
// Read-only inspection uses the same public native reader as the cloud producer.
globalThis.ct03LessonHost = {
  setup: { owner: setup.owner, projectId, namespace, sourceId: setup.sourceId },
  read: () => loadProjectSnapshotForCloud(projectId, { namespace }),
  readLegacy: () => loadProjectSnapshotForCloud(projectId, { namespace: '' }),
  readSentinel: () => loadProjectSnapshotForCloud(sentinelId, { namespace: sentinelNamespace }),
}
const root = document.getElementById('root')
if (!root) throw Error('Missing root')
createRoot(root).render(
  <PecasDoKids>
    <StrictMode>
      <main className="kids-aula mx-auto max-w-[1400px] p-4">
        <LessonCopyProvider value={KIDS_LESSON_COPY}>
          <LessonPlayerProvider
            value={{
              lessonId: setup.lessonId,
              viewerId: setup.owner,
              courseSlug: 'ct03-controlled',
              viewerWatermark: null,
              initialPositionSeconds: null,
            }}
          >
            <StudioBlockView blockId={setup.blockId} content={setup.content} studioState={null} />
          </LessonPlayerProvider>
        </LessonCopyProvider>
      </main>
    </StrictMode>
  </PecasDoKids>,
)

declare global {
  var ct03LessonHost: {
    setup: { owner: string; projectId: string; namespace: string; sourceId: string }
    read(): ReturnType<typeof loadProjectSnapshotForCloud>
    readLegacy(): ReturnType<typeof loadProjectSnapshotForCloud>
    readSentinel(): ReturnType<typeof loadProjectSnapshotForCloud>
  }
}
