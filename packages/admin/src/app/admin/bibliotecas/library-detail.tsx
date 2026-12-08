'use client'

import type {
  ActivityDraftView,
  ActivityLibraryActivitySummary,
  ActivityLibraryView,
} from '@sistemazero/core/activity-library'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Textarea } from '@sistemazero/ui/textarea'
import { ArrowLeft, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { EmptyState } from '@/components/admin/empty-state'
import { useConfirm } from '@/components/admin/use-confirm'
import {
  activityErrorIssues,
  activityErrorMessage,
  activityRequest,
  curriculumFrameworkProblem,
  formatDateTime,
  LIBRARY_STATE_LABELS,
  pendingRequestIds,
} from '@/lib/activity-library'
import { ErrorNote } from './activity-fields'
import { stateVariant } from './libraries-list'
import { MissaoSaberImport } from './missao-saber-import'

type Failure = { message: string; issues: ReturnType<typeof activityErrorIssues> }
const failureOf = (error: unknown): Failure => ({
  message: activityErrorMessage(error),
  issues: activityErrorIssues(error),
})

/** Uma biblioteca: dados, publicar ou arquivar, as atividades e o rascunho novo. */
export function LibraryDetail({
  library,
  activities,
  hasMore,
  canWrite,
  onBack,
  onOpenDraft,
  onLibraryChanged,
}: {
  library: ActivityLibraryView
  activities: readonly ActivityLibraryActivitySummary[] | null
  hasMore: boolean
  canWrite: boolean
  onBack: () => void
  onOpenDraft: (draftId: string, activityId: string) => void
  onLibraryChanged: (library: ActivityLibraryView) => void
}) {
  const [title, setTitle] = useState(library.title)
  const [description, setDescription] = useState(library.description)
  const [framework, setFramework] = useState(library.curriculumFramework ?? '')
  const [newTitle, setNewTitle] = useState('')
  const [busy, setBusy] = useState<'save' | 'draft' | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const saveIds = useRef(pendingRequestIds())
  const stateIds = useRef(pendingRequestIds())
  const draftIds = useRef(pendingRequestIds())
  const { confirm, confirmDialog } = useConfirm()

  // Versão nova do servidor (salvar, publicar, arquivar): o formulário volta aos dados de lá.
  useEffect(() => {
    setTitle(library.title)
    setDescription(library.description)
    setFramework(library.curriculumFramework ?? '')
  }, [library])

  const frameworkProblem = curriculumFrameworkProblem(framework)
  const changed =
    title.trim() !== library.title ||
    description.trim() !== library.description ||
    (framework.trim() || null) !== library.curriculumFramework

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const body = {
      libraryId: library.id,
      expectedVersion: library.version,
      title: title.trim(),
      description: description.trim(),
      curriculumFramework: framework.trim() || null,
    }
    setBusy('save')
    setFailure(null)
    setNotice(null)
    try {
      const updated = await activityRequest<ActivityLibraryView>(
        `/libraries/${library.id}`,
        'PATCH',
        { requestId: saveIds.current.idFor(JSON.stringify(body)), ...body },
      )
      saveIds.current.settle()
      setNotice('Biblioteca salva.')
      onLibraryChanged(updated)
    } catch (error) {
      setFailure(failureOf(error))
    } finally {
      setBusy(null)
    }
  }

  function changeState(action: 'publish' | 'archive') {
    const body = { libraryId: library.id, expectedVersion: library.version, action }
    confirm({
      title: action === 'publish' ? 'Publicar a biblioteca?' : 'Arquivar a biblioteca?',
      message:
        action === 'publish'
          ? 'Ela passa a poder ser vendida. Precisa de pelo menos uma atividade publicada e vigente.'
          : 'Ela deixa de ser oferecida em vendas novas. Quem já tem acesso continua com ele.',
      confirmText: action === 'publish' ? 'Publicar' : 'Arquivar',
      confirmVariant: action === 'archive' ? 'destructive' : 'default',
      onConfirm: async () => {
        setFailure(null)
        setNotice(null)
        try {
          const updated = await activityRequest<ActivityLibraryView>(
            `/libraries/${library.id}/state`,
            'POST',
            { requestId: stateIds.current.idFor(JSON.stringify(body)), ...body },
          )
          stateIds.current.settle()
          setNotice(action === 'publish' ? 'Biblioteca publicada.' : 'Biblioteca arquivada.')
          onLibraryChanged(updated)
        } catch (error) {
          setFailure(failureOf(error))
        }
      },
    })
  }

  async function createDraft(event: React.FormEvent) {
    event.preventDefault()
    const body = { libraryId: library.id, title: newTitle.trim() }
    setBusy('draft')
    setFailure(null)
    try {
      const draft = await activityRequest<ActivityDraftView>('/drafts', 'POST', {
        requestId: draftIds.current.idFor(JSON.stringify(body)),
        ...body,
      })
      draftIds.current.settle()
      onOpenDraft(draft.id, draft.activityId)
    } catch (error) {
      setFailure(failureOf(error))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" /> Todas as bibliotecas
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={stateVariant(library.state)}>{LIBRARY_STATE_LABELS[library.state]}</Badge>
          <span className="text-sm text-muted-foreground">
            {library.publishedActivityCount} de {library.activityCount} atividades publicadas
          </span>
          {canWrite && library.state !== 'published' ? (
            <Button size="sm" onClick={() => changeState('publish')}>
              Publicar a biblioteca
            </Button>
          ) : null}
          {canWrite && library.state !== 'archived' ? (
            <Button size="sm" variant="outline" onClick={() => changeState('archive')}>
              Arquivar
            </Button>
          ) : null}
        </div>
      </div>

      {notice ? (
        <p role="status" className="rounded-xl bg-success/15 px-4 py-3 text-sm">
          {notice}
        </p>
      ) : null}
      <ErrorNote message={failure?.message ?? null} issues={failure?.issues} />

      {canWrite ? (
        <MissaoSaberImport
          key={library.id}
          libraryId={library.id}
          curriculumFramework={library.curriculumFramework}
          onOpenDraft={onOpenDraft}
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Dados da biblioteca</CardTitle>
          <CardDescription>Endereço: {library.slug} (não muda).</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
            <Field label="Nome" htmlFor="library-edit-title">
              <Input
                id="library-edit-title"
                value={title}
                maxLength={120}
                disabled={!canWrite || busy !== null}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field
              label="Currículo de referência"
              htmlFor="library-edit-framework"
              hint="Opcional. Com ele, toda atividade precisa citar uma referência dele."
              error={frameworkProblem}
            >
              <Input
                id="library-edit-framework"
                value={framework}
                maxLength={200}
                disabled={!canWrite || busy !== null}
                onChange={(event) => setFramework(event.target.value)}
              />
            </Field>
            <Field label="Descrição" htmlFor="library-edit-description" className="sm:col-span-2">
              <Textarea
                id="library-edit-description"
                rows={2}
                maxLength={2000}
                value={description}
                disabled={!canWrite || busy !== null}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>
            {canWrite ? (
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={
                    !changed ||
                    title.trim().length < 3 ||
                    frameworkProblem !== undefined ||
                    busy !== null
                  }
                >
                  {busy === 'save' ? <Spinner /> : null} Salvar os dados
                </Button>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Atividades</CardTitle>
          <CardDescription>
            Cada atividade tem um rascunho e as revisões publicadas a partir dele.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canWrite ? (
            <form className="flex flex-wrap items-end gap-2" onSubmit={createDraft}>
              <Field
                label="Nova atividade"
                htmlFor="activity-new-title"
                className="min-w-64 flex-1"
              >
                <Input
                  id="activity-new-title"
                  value={newTitle}
                  maxLength={160}
                  placeholder="Título da atividade"
                  disabled={busy !== null}
                  onChange={(event) => setNewTitle(event.target.value)}
                />
              </Field>
              <Button type="submit" disabled={newTitle.trim().length === 0 || busy !== null}>
                {busy === 'draft' ? <Spinner /> : <Plus className="size-4" />} Criar o rascunho
              </Button>
            </form>
          ) : null}
          {activities === null ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> Carregando as atividades…
            </p>
          ) : activities.length === 0 && hasMore ? (
            <p role="status" className="text-sm text-muted-foreground">
              Ainda há atividades para consultar.
            </p>
          ) : activities.length === 0 ? (
            <EmptyState title="Nenhuma atividade ainda" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Atividade</TableHead>
                  <TableHead>Publicada</TableHead>
                  <TableHead>Rascunho</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.map((activity) => (
                  <TableRow key={activity.activityId}>
                    <TableCell>
                      <button
                        type="button"
                        className="text-left font-medium text-primary hover:underline"
                        onClick={() => onOpenDraft(activity.draftId, activity.activityId)}
                      >
                        {activity.title || 'Sem título'}
                      </button>
                    </TableCell>
                    <TableCell>
                      {activity.currentRevisionNumber === null ? (
                        <span className="text-muted-foreground">Ainda não</span>
                      ) : (
                        `Revisão ${activity.currentRevisionNumber}`
                      )}
                    </TableCell>
                    <TableCell>
                      Versão {activity.draftVersion} · {formatDateTime(activity.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
