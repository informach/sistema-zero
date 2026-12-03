'use client'

import type {
  ActivityLibraryView,
  ActivityMaterialRecord,
} from '@sistemazero/core/activity-library'
import { Spinner } from '@sistemazero/ui/spinner'
import { Tabs } from '@sistemazero/ui/tabs'
import { useCallback, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { activityRequest, type LibraryActivitySummary } from '@/lib/activity-library'
import { DraftWorkspace } from './draft-workspace'
import { LibrariesList } from './libraries-list'
import { LibraryDetail } from './library-detail'
import { MaterialsPanel } from './materials-panel'

type Tab = 'bibliotecas' | 'materiais'
type View = { kind: 'list' } | { kind: 'library'; libraryId: string; draftId: string | null }

/**
 * Bibliotecas de atividades (P1-10): a autoria monta bibliotecas livres, escreve os rascunhos,
 * gera a prévia, revisa por critério e publica. A equipe lê; a administração muda.
 */
export function ActivityLibrariesClient({
  canWrite,
  userId,
}: {
  canWrite: boolean
  userId: string
}) {
  const [tab, setTab] = useState<Tab>('bibliotecas')
  const [view, setView] = useState<View>({ kind: 'list' })
  const [libraries, setLibraries] = useState<ActivityLibraryView[] | null>(null)
  const [librariesFailed, setLibrariesFailed] = useState(false)
  const [materials, setMaterials] = useState<ActivityMaterialRecord[] | null>(null)
  const [materialsFailed, setMaterialsFailed] = useState(false)
  const [activities, setActivities] = useState<LibraryActivitySummary[] | null>(null)
  const [activitiesFailed, setActivitiesFailed] = useState(false)

  const loadLibraries = useCallback(async (signal?: AbortSignal) => {
    setLibrariesFailed(false)
    try {
      const items = await activityRequest<ActivityLibraryView[]>(
        '/libraries',
        'GET',
        undefined,
        signal,
      )
      if (!signal?.aborted) setLibraries(items)
    } catch {
      if (!signal?.aborted) setLibrariesFailed(true)
    }
  }, [])

  const loadMaterials = useCallback(async (signal?: AbortSignal) => {
    setMaterialsFailed(false)
    try {
      const items = await activityRequest<ActivityMaterialRecord[]>(
        '/materials',
        'GET',
        undefined,
        signal,
      )
      if (!signal?.aborted) setMaterials(items)
    } catch {
      if (!signal?.aborted) setMaterialsFailed(true)
    }
  }, [])

  const libraryId = view.kind === 'library' ? view.libraryId : null
  const loadActivities = useCallback(
    async (signal?: AbortSignal) => {
      if (!libraryId) return
      setActivitiesFailed(false)
      try {
        const items = await activityRequest<LibraryActivitySummary[]>(
          `/libraries/${libraryId}/activities`,
          'GET',
          undefined,
          signal,
        )
        if (!signal?.aborted) setActivities(items)
      } catch {
        if (!signal?.aborted) setActivitiesFailed(true)
      }
    },
    [libraryId],
  )

  useEffect(() => {
    const controller = new AbortController()
    void loadLibraries(controller.signal)
    void loadMaterials(controller.signal)
    return () => controller.abort()
  }, [loadLibraries, loadMaterials])

  useEffect(() => {
    setActivities(null)
    const controller = new AbortController()
    void loadActivities(controller.signal)
    return () => controller.abort()
  }, [loadActivities])

  const library = libraries?.find((item) => item.id === libraryId) ?? null
  const replaceLibrary = (updated: ActivityLibraryView) =>
    setLibraries((items) =>
      items ? [updated, ...items.filter((item) => item.id !== updated.id)] : [updated],
    )
  const refreshLibrary = () => {
    void loadLibraries()
    void loadActivities()
  }

  function content() {
    if (tab === 'materiais') {
      if (materialsFailed)
        return <LoadError what="os materiais" onRetry={() => void loadMaterials()} />
      if (!materials) return <Loading what="os materiais" />
      return (
        <MaterialsPanel
          materials={materials}
          canWrite={canWrite}
          onChanged={() => void loadMaterials()}
        />
      )
    }
    if (librariesFailed)
      return <LoadError what="as bibliotecas" onRetry={() => void loadLibraries()} />
    if (!libraries) return <Loading what="as bibliotecas" />
    if (view.kind === 'list' || !library)
      return (
        <LibrariesList
          libraries={libraries}
          canWrite={canWrite}
          onOpen={(id) => setView({ kind: 'library', libraryId: id, draftId: null })}
          onCreated={(created) => {
            replaceLibrary(created)
            setView({ kind: 'library', libraryId: created.id, draftId: null })
          }}
        />
      )
    if (view.draftId) {
      if (materialsFailed)
        return <LoadError what="os materiais" onRetry={() => void loadMaterials()} />
      if (!materials) return <Loading what="os materiais" />
      return (
        <DraftWorkspace
          key={view.draftId}
          draftId={view.draftId}
          library={library}
          materials={materials}
          canWrite={canWrite}
          userId={userId}
          onBack={() => setView({ ...view, draftId: null })}
          onChanged={refreshLibrary}
        />
      )
    }
    if (activitiesFailed)
      return <LoadError what="as atividades" onRetry={() => void loadActivities()} />
    return (
      <LibraryDetail
        key={library.id}
        library={library}
        activities={activities}
        canWrite={canWrite}
        onBack={() => setView({ kind: 'list' })}
        onOpenDraft={(draftId) => {
          setView({ ...view, draftId })
          void loadActivities()
        }}
        onLibraryChanged={replaceLibrary}
      />
    )
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title={library && view.kind === 'library' ? library.title : 'Bibliotecas de atividades'}
        description="Atividades com projeto base, solução e revisão de outra pessoa da equipe."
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
