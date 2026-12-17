'use client'

import type {
  ActivityDraftView,
  ActivityLibraryView,
  ActivityMaterialRecord,
  ActivityPreviewView,
  ActivityPublicationIssue,
  ActivityRevisionView,
  EditorialReviewView,
} from '@sistemazero/core/activity-library'
import { Badge } from '@sistemazero/ui/badge'
import { Button, buttonVariants } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LoadError } from '@/components/admin/empty-state'
import { useConfirm } from '@/components/admin/use-confirm'
import {
  activityErrorIssues,
  activityErrorMessage,
  activityRequest,
  type EditableDraft,
  editableDraft,
  formatDateTime,
  pendingRequestIds,
} from '@/lib/activity-library'
import { ErrorNote, IssueList } from './activity-fields'
import { ActivityManifestExport } from './activity-manifest-export'
import { AssessmentResultsPanel } from './assessment-results-panel'
import { DraftContentEditor } from './draft-content-editor'
import { EditorialReviewPanel } from './editorial-review-panel'
import { MeasurementsPanel, measurementLabels } from './measurements-panel'
import { PageContinuation, type PageContinuationProps } from './page-continuation'
import { RevisionsPanel } from './revisions-panel'

type Loaded = {
  draft: ActivityDraftView
  previews: ActivityPreviewView[]
  revisions: ActivityRevisionView[]
}
type Failure = { message: string; issues: readonly ActivityPublicationIssue[] }

const failureOf = (error: unknown): Failure => ({
  message: activityErrorMessage(error),
  issues: activityErrorIssues(error),
})

const newestFirst = <T extends { createdAt: string }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

/**
 * O rascunho de uma atividade: editar e salvar (com a versão esperada), gerar a prévia, revisar por
 * critério, publicar a prévia aprovada e retirar revisões. O servidor confere tudo de novo.
 */
export function DraftWorkspace({
  draftId,
  library,
  materials,
  materialContinuation,
  canWrite,
  userId,
  onBack,
  onChanged,
}: {
  draftId: string
  library: ActivityLibraryView
  materialContinuation?: PageContinuationProps
  materials: readonly ActivityMaterialRecord[]
  canWrite: boolean
  userId: string
  onBack: () => void
  onChanged: () => void
}) {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [content, setContent] = useState<EditableDraft | null>(null)
  const [editorKey, setEditorKey] = useState(0)
  const [reviews, setReviews] = useState<EditorialReviewView[]>([])
  const [busy, setBusy] = useState<'save' | 'preview' | 'publish' | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const saveIds = useRef(pendingRequestIds())
  const previewIds = useRef(pendingRequestIds())
  const publishIds = useRef(pendingRequestIds())
  const { confirm, confirmDialog } = useConfirm()

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoadFailed(false)
      try {
        const draft = await activityRequest<ActivityDraftView>(
          `/drafts/${draftId}`,
          'GET',
          undefined,
          signal,
        )
        const [previews, revisions] = await Promise.all([
          activityRequest<ActivityPreviewView[]>(
            `/drafts/${draftId}/previews`,
            'GET',
            undefined,
            signal,
          ),
          activityRequest<ActivityRevisionView[]>(
            `/activities/${draft.activityId}/revisions`,
            'GET',
            undefined,
            signal,
          ),
        ])
        if (signal?.aborted) return
        setLoaded({ draft, previews: newestFirst(previews), revisions })
        setContent(editableDraft(draft.content))
        setEditorKey((key) => key + 1)
      } catch (error) {
        if (signal?.aborted) return
        setLoadFailed(true)
        setFailure(failureOf(error))
      }
    },
    [draftId],
  )

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  const latestPreview = loaded?.previews[0] ?? null
  const draftChanged =
    latestPreview !== null && latestPreview.draftVersion !== loaded?.draft.version
  // O Members também recusa (PREVIEW_STALE) a prévia de outra versão da biblioteca.
  const libraryChanged = latestPreview !== null && latestPreview.libraryVersion !== library.version
  const previewIsCurrent =
    latestPreview !== null && loaded !== null && !draftChanged && !libraryChanged

  useEffect(() => {
    if (!latestPreview) {
      setReviews([])
      return
    }
    const controller = new AbortController()
    activityRequest<EditorialReviewView[]>(
      `/previews/${latestPreview.id}/reviews`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((items) => setReviews(newestFirst(items)))
      .catch(() => {
        if (!controller.signal.aborted) setReviews([])
      })
    return () => controller.abort()
  }, [latestPreview])

  const dirty = useMemo(
    () =>
      loaded !== null &&
      content !== null &&
      JSON.stringify(content) !== JSON.stringify(loaded.draft.content),
    [content, loaded],
  )
  const currentRevisionId = loaded?.revisions.find((revision) => revision.current)?.id ?? null
  // Vale a revisão MAIS RECENTE da prévia atual: um pedido de mudanças depois de uma aprovação
  // segura a publicação até outra aprovação.
  const latestReview =
    previewIsCurrent && latestPreview?.ready
      ? (reviews.find((review) => review.contentSha256 === latestPreview.contentSha256) ?? null)
      : null
  const approval = latestReview?.decision === 'approved' ? latestReview : null

  async function save() {
    if (!loaded || !content) return
    const body = { draftId, expectedVersion: loaded.draft.version, content }
    const requestId = saveIds.current.idFor(JSON.stringify(body))
    setBusy('save')
    setFailure(null)
    setNotice(null)
    try {
      const draft = await activityRequest<ActivityDraftView>(`/drafts/${draftId}`, 'PUT', {
        requestId,
        ...body,
      })
      saveIds.current.settle()
      setLoaded({ ...loaded, draft })
      setContent(editableDraft(draft.content))
      setEditorKey((key) => key + 1)
      setNotice('Rascunho salvo.')
      onChanged()
    } catch (error) {
      setFailure(failureOf(error))
    } finally {
      setBusy(null)
    }
  }

  async function preview() {
    if (!loaded) return
    const body = { draftId, expectedVersion: loaded.draft.version }
    const requestId = previewIds.current.idFor(JSON.stringify(body))
    setBusy('preview')
    setFailure(null)
    setNotice(null)
    try {
      const created = await activityRequest<ActivityPreviewView>(
        `/drafts/${draftId}/previews`,
        'POST',
        { requestId, ...body },
      )
      previewIds.current.settle()
      setLoaded({
        ...loaded,
        previews: newestFirst([created, ...loaded.previews.filter((p) => p.id !== created.id)]),
      })
      setNotice(
        created.ready
          ? 'Prévia pronta. Agora outra pessoa da equipe revisa.'
          : 'A prévia encontrou faltas. Corrija e gere outra.',
      )
    } catch (error) {
      setFailure(failureOf(error))
    } finally {
      setBusy(null)
    }
  }

  function publish() {
    if (!loaded || !latestPreview || !approval) return
    const body = {
      draftId,
      expectedVersion: loaded.draft.version,
      expectedCurrentRevisionId: currentRevisionId,
      previewId: latestPreview.id,
      contentSha256: latestPreview.contentSha256,
      reviewId: approval.id,
    }
    confirm({
      title: 'Publicar esta atividade?',
      message: currentRevisionId
        ? 'A revisão nova passa a ser a vigente. Quem já está fazendo a atividade continua na revisão que abriu.'
        : 'A atividade passa a valer para quem tem acesso à biblioteca.',
      confirmText: 'Publicar',
      onConfirm: async () => {
        const requestId = publishIds.current.idFor(JSON.stringify(body))
        setBusy('publish')
        setFailure(null)
        setNotice(null)
        try {
          await activityRequest(`/drafts/${draftId}/publish`, 'POST', { requestId, ...body })
          publishIds.current.settle()
          setNotice('Atividade publicada.')
          onChanged()
          await load()
        } catch (error) {
          setFailure(failureOf(error))
        } finally {
          setBusy(null)
        }
      },
    })
  }

  if (loadFailed && !loaded)
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" /> Voltar à biblioteca
        </Button>
        <LoadError what="o rascunho" onRetry={() => void load()} />
      </div>
    )
  if (!loaded || !content)
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Carregando o rascunho…
      </div>
    )

  const disabled = !canWrite || busy !== null || loaded.draft.state !== 'active'

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" /> Voltar à biblioteca
        </Button>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>
            Versão {loaded.draft.version} · salva em {formatDateTime(loaded.draft.updatedAt)}
          </span>
          {dirty ? <Badge variant="warning">Mudanças não salvas</Badge> : null}
        </div>
      </div>

      {notice ? (
        <p role="status" className="rounded-xl bg-success/15 px-4 py-3 text-sm">
          {notice}
        </p>
      ) : null}
      <ErrorNote message={failure?.message ?? null} issues={failure?.issues} />

      <Link
        className={buttonVariants({ variant: 'outline' })}
        href={`/admin/bibliotecas/testar/${loaded.draft.id}`}
      >
        Testar atividade salva
      </Link>
      <ActivityManifestExport
        target={{ kind: 'activity', id: loaded.draft.activityId }}
        disabled={dirty || busy !== null}
        disabledReason="Salve o rascunho antes de exportar. O arquivo leva a versão salva, sem as alterações ainda abertas no editor."
      />

      {materialContinuation ? (
        <section aria-label="Materiais disponíveis para o rascunho" className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Os seletores usam os materiais já carregados. As referências escolhidas permanecem no
            rascunho.
          </p>
          <PageContinuation {...materialContinuation} />
        </section>
      ) : null}
      <DraftContentEditor
        key={editorKey}
        content={content}
        onChange={setContent}
        materials={materials}
        curriculumFramework={library.curriculumFramework}
        disabled={disabled}
      />

      <div className="sticky bottom-4 z-10 flex flex-wrap gap-2 rounded-2xl border border-border bg-background/95 p-3 shadow-sm">
        <Button disabled={disabled || !dirty} onClick={() => void save()}>
          {busy === 'save' ? <Spinner /> : null} Salvar o rascunho
        </Button>
        <Button
          variant="outline"
          disabled={disabled || dirty}
          title={dirty ? 'Salve antes de gerar a prévia.' : undefined}
          onClick={() => void preview()}
        >
          {busy === 'preview' ? <Spinner /> : null} Gerar a prévia
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Prévia</CardTitle>
          <CardDescription>
            A prévia congela o conteúdo salvo: a revisão e a publicação valem só para ela.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {latestPreview === null ? (
            <p className="text-muted-foreground">Nenhuma prévia gerada ainda.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={latestPreview.ready ? 'success' : 'destructive'}>
                  {latestPreview.ready ? 'Pronta para revisar' : 'Com faltas'}
                </Badge>
                {draftChanged ? (
                  <Badge variant="warning">Desatualizada: o rascunho mudou depois dela</Badge>
                ) : libraryChanged ? (
                  <Badge variant="warning">Desatualizada: a biblioteca mudou depois dela</Badge>
                ) : null}
                <span className="text-muted-foreground">
                  Gerada em {formatDateTime(latestPreview.createdAt)} sobre a versão{' '}
                  {latestPreview.draftVersion}
                </span>
              </div>
              <IssueList issues={latestPreview.issues} />
            </>
          )}
        </CardContent>
      </Card>

      {latestPreview && previewIsCurrent && latestPreview.ready ? (
        <EditorialReviewPanel
          preview={latestPreview}
          content={loaded.draft.content}
          reviews={reviews}
          canWrite={canWrite}
          userId={userId}
          onRecorded={(review) => setReviews((items) => newestFirst([review, ...items]))}
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Publicar</CardTitle>
          <CardDescription>
            Publica a prévia atual com a aprovação de outra pessoa da equipe sobre o mesmo conteúdo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            {approval
              ? 'Prévia aprovada. Pode publicar.'
              : !latestPreview || !previewIsCurrent
                ? 'Gere uma prévia do rascunho salvo.'
                : !latestPreview.ready
                  ? 'Corrija as faltas da prévia e gere outra.'
                  : latestReview?.decision === 'changes_requested'
                    ? 'A revisão mais recente pede mudanças.'
                    : 'Falta a aprovação de outra pessoa da equipe.'}
          </p>
          <Button disabled={!canWrite || busy !== null || !approval || dirty} onClick={publish}>
            {busy === 'publish' ? <Spinner /> : null} Publicar a atividade
          </Button>
        </CardContent>
      </Card>

      <RevisionsPanel
        revisions={loaded.revisions}
        canWrite={canWrite}
        onWithdrawn={() => {
          onChanged()
          void load()
        }}
      />

      {loaded.revisions.length > 0 ? (
        <MeasurementsPanel
          activityId={loaded.draft.activityId}
          labels={measurementLabels(loaded.draft.content.variants)}
        />
      ) : null}

      {loaded.revisions.length > 0 &&
      loaded.draft.content.variants.some(
        (variant) => variant.interactionPolicy?.mode === 'assessment',
      ) ? (
        <AssessmentResultsPanel activityId={loaded.draft.activityId} />
      ) : null}
    </div>
  )
}
