'use client'
import {
  ActivityAuthoringActivitiesPageSchema,
  ActivityAuthoringLibrariesPageSchema,
  ActivityAuthoringMaterialsPageSchema,
  type ActivityLibraryActivitySummary,
  ActivityLibraryActivitySummarySchema,
  type ActivityLibraryView,
  ActivityLibraryViewSchema,
  type ActivityMaterialRecord,
} from '@sistemazero/core/activity-library'
import type {
  ActivityManifest,
  ActivityManifestApplyView,
} from '@sistemazero/core/activity-manifests'
import { Spinner } from '@sistemazero/ui/spinner'
import { Tabs } from '@sistemazero/ui/tabs'
import { useLayoutEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { activityRequest } from '@/lib/activity-library'
import { DraftWorkspace } from './draft-workspace'
import { LibrariesList } from './libraries-list'
import { LibraryDetail } from './library-detail'
import { MaterialsPanel } from './materials-panel'
import { PageContinuation } from './page-continuation'
import { useAuthoringPage } from './use-authoring-page'

type Tab = 'bibliotecas' | 'materiais'
type View =
  | { kind: 'list' }
  | { kind: 'library'; libraryId: string; draftId: string | null; activityId?: string }
const libraryKey = (item: ActivityLibraryView) => item.id
const materialKey = (item: ActivityMaterialRecord) => item.id
const activityKey = (item: ActivityLibraryActivitySummary) => item.activityId
const latestLibrary = (before: ActivityLibraryView, after: ActivityLibraryView) =>
  after.version < before.version ? before : after
const latestActivity = (
  before: ActivityLibraryActivitySummary,
  after: ActivityLibraryActivitySummary,
) => (after.draftVersion < before.draftVersion ? before : after)
const latestMaterial = (before: ActivityMaterialRecord, after: ActivityMaterialRecord) =>
  before.state === 'confirmed' && after.state === 'reserved' ? before : after

/** Paginated authoring; loaded rows/cursors and selected references survive point refreshes. */
export function ActivityLibrariesClient({
  canWrite,
  userId,
}: {
  canWrite: boolean
  userId: string
}) {
  const sessionScope = `${userId}:${canWrite ? 'write' : 'read'}`
  const [tab, setTab] = useState<Tab>('bibliotecas'),
    [view, setView] = useState<View>({ kind: 'list' })
  const libraryId = view.kind === 'library' ? view.libraryId : null
  const libraries = useAuthoringPage(
    sessionScope,
    '/libraries',
    ActivityAuthoringLibrariesPageSchema,
    libraryKey,
    latestLibrary,
  )
  const materials = useAuthoringPage(
    sessionScope,
    '/materials',
    ActivityAuthoringMaterialsPageSchema,
    materialKey,
    latestMaterial,
  )
  const activities = useAuthoringPage(
    `${sessionScope}:${libraryId ?? 'none'}`,
    libraryId ? `/libraries/${libraryId}/activities` : null,
    ActivityAuthoringActivitiesPageSchema,
    activityKey,
    latestActivity,
  )
  const selection = `${sessionScope}:${tab}:${libraryId ?? 'list'}:${view.kind === 'library' ? (view.draftId ?? 'detail') : ''}`
  const liveSelection = useRef({ selection, epoch: 0 })
  if (liveSelection.current.selection !== selection) {
    liveSelection.current.selection = selection
    liveSelection.current.epoch++
  }
  const selectionEpoch = liveSelection.current.epoch
  const active = () =>
    libraries.isCurrent() &&
    liveSelection.current.selection === selection &&
    liveSelection.current.epoch === selectionEpoch
  const visibleSession = useRef(sessionScope)
  useLayoutEffect(() => {
    if (visibleSession.current === sessionScope) return
    visibleSession.current = sessionScope
    setTab('bibliotecas')
    setView({ kind: 'list' })
  }, [sessionScope])
  const library = libraries.page?.items.find((item) => item.id === libraryId) ?? null
  const refreshLibrary = () => {
    if (!active() || !libraryId) return
    void libraries.refreshItem(`/libraries/${libraryId}`, ActivityLibraryViewSchema)
    if (view.kind === 'library' && view.activityId)
      void activities.refreshItem(
        `/libraries/${libraryId}/activities/${view.activityId}`,
        ActivityLibraryActivitySummarySchema,
      )
  }
  async function imported(result: ActivityManifestApplyView, kind: ActivityManifest['kind']) {
    if (!active()) return
    const updated = ActivityLibraryViewSchema.parse(
      await activityRequest<unknown>(`/libraries/${result.libraryId}`),
    )
    if (!active()) return
    libraries.upsert(updated)
    // Keep loaded pages and cursors. Imported points are bounded by the manifest's 50-item cap.
    if (libraryId === result.libraryId) {
      for (let offset = 0; offset < result.items.length; offset += 5) {
        const summaries = await Promise.all(
          result.items
            .slice(offset, offset + 5)
            .map(async (item) =>
              ActivityLibraryActivitySummarySchema.parse(
                await activityRequest<unknown>(
                  `/libraries/${result.libraryId}/activities/${item.activityId}`,
                ),
              ),
            ),
        )
        if (!active()) return
        for (const summary of summaries) activities.upsert(summary)
      }
    }
    if (!active()) return
    const first = kind === 'activity' ? result.items[0] : undefined
    setView({
      kind: 'library',
      libraryId: result.libraryId,
      draftId: first?.draftId ?? null,
      ...(first ? { activityId: first.activityId } : {}),
    })
  }
  const materialContinuation = {
    hasMore: materials.page?.hasMore ?? false,
    loading: materials.loading,
    error: materials.error,
    onMore: () => void materials.more(),
    label: 'Ver mais materiais',
  }
  function content() {
    if (tab === 'materiais') {
      if (materials.error && !materials.page)
        return <LoadError what="os materiais" onRetry={() => void materials.reload()} />
      if (!materials.page) return <Loading what="os materiais" />
      return (
        <>
          <MaterialsPanel
            key={sessionScope}
            materials={materials.page.items}
            hasMore={materials.page.hasMore}
            canWrite={canWrite}
            onChanged={materials.upsert}
          />
          <PageContinuation {...materialContinuation} />
        </>
      )
    }
    if (libraries.error && !libraries.page)
      return <LoadError what="as bibliotecas" onRetry={() => void libraries.reload()} />
    if (!libraries.page) return <Loading what="as bibliotecas" />
    if (view.kind === 'list' || !library)
      return (
        <>
          <LibrariesList
            key={sessionScope}
            libraries={libraries.page.items}
            hasMore={libraries.page.hasMore}
            canWrite={canWrite}
            onOpen={(id) => {
              if (active()) setView({ kind: 'library', libraryId: id, draftId: null })
            }}
            onCreated={(created) => {
              if (active()) {
                libraries.upsert(created)
                setView({ kind: 'library', libraryId: created.id, draftId: null })
              }
            }}
            onImported={imported}
          />
          <PageContinuation
            hasMore={libraries.page.hasMore}
            loading={libraries.loading}
            error={libraries.error}
            onMore={() => void libraries.more()}
            label="Ver mais bibliotecas"
          />
        </>
      )
    if (view.draftId) {
      if (materials.error && !materials.page)
        return <LoadError what="os materiais" onRetry={() => void materials.reload()} />
      if (!materials.page) return <Loading what="os materiais" />
      return (
        <DraftWorkspace
          key={`${sessionScope}:${library.id}:${view.draftId}`}
          draftId={view.draftId}
          library={library}
          materials={materials.page.items}
          materialContinuation={materialContinuation}
          canWrite={canWrite}
          userId={userId}
          onBack={() => {
            if (active()) setView({ ...view, draftId: null })
          }}
          onChanged={refreshLibrary}
        />
      )
    }
    if (activities.error && !activities.page)
      return <LoadError what="as atividades" onRetry={() => void activities.reload()} />
    return (
      <>
        <LibraryDetail
          key={`${sessionScope}:${library.id}`}
          library={library}
          activities={activities.page?.items ?? null}
          hasMore={activities.page?.hasMore ?? false}
          canWrite={canWrite}
          onBack={() => {
            if (active()) setView({ kind: 'list' })
          }}
          onOpenDraft={(draftId, activityId) => {
            if (active()) {
              setView({ ...view, draftId, activityId })
              void activities.refreshItem(
                `/libraries/${library.id}/activities/${activityId}`,
                ActivityLibraryActivitySummarySchema,
              )
            }
          }}
          onLibraryChanged={(updated) => {
            if (active()) libraries.upsert(updated)
          }}
          onImported={imported}
        />
        <PageContinuation
          hasMore={activities.page?.hasMore ?? false}
          loading={activities.loading}
          error={activities.error}
          onMore={() => void activities.more()}
          label="Ver mais atividades"
        />
      </>
    )
  }
  return (
    <div className="space-y-6">
      <AdminHeader
        title={library && view.kind === 'library' ? library.title : 'Bibliotecas de atividades'}
        description="Projetos e desafios interativos, com orientações e revisão de outra pessoa da equipe."
        community={false}
      />
      {canWrite ? null : <ReadOnlyNotice />}
      <Tabs
        value={tab}
        onChange={(value) => setTab(value as Tab)}
        items={[
          { value: 'bibliotecas', label: 'Bibliotecas' },
          { value: 'materiais', label: 'Materiais' },
        ]}
      />
      {content()}
    </div>
  )
}
function Loading({ what }: { what: string }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Spinner /> Carregando {what}…
    </p>
  )
}
