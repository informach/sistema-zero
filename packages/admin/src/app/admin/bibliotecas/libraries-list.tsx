'use client'

import type { ActivityLibraryView } from '@sistemazero/core/activity-library'
import type {
  ActivityManifest,
  ActivityManifestApplyView,
} from '@sistemazero/core/activity-manifests'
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
import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { EmptyState } from '@/components/admin/empty-state'
import { TrailBadgeField } from '@/components/media/trail-badge-field'
import {
  activityErrorIssues,
  activityErrorMessage,
  activityRequest,
  curriculumFrameworkProblem,
  formatDateTime,
  LIBRARY_STATE_LABELS,
  pendingRequestIds,
  suggestLibrarySlug,
} from '@/lib/activity-library'
import { ErrorNote } from './activity-fields'
import { ActivityManifestImport } from './activity-manifest-import'
import {
  LearnerNameFields,
  learnerNameDraft,
  learnerNameOf,
  learnerNameProblem,
} from './learner-name-fields'

const SLUG = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/

export const stateVariant = (state: ActivityLibraryView['state']) =>
  state === 'published' ? 'success' : state === 'archived' ? 'muted' : 'warning'

/** As bibliotecas da plataforma (catálogo aberto: qualquer tema) e a criação de uma nova. */
export function LibrariesList({
  libraries,
  hasMore,
  canWrite,
  onOpen,
  onCreated,
  onImported,
}: {
  libraries: readonly ActivityLibraryView[]
  hasMore: boolean
  canWrite: boolean
  onOpen: (libraryId: string) => void
  onCreated: (library: ActivityLibraryView) => void
  onImported: (
    result: ActivityManifestApplyView,
    kind: ActivityManifest['kind'],
  ) => void | Promise<void>
}) {
  const [creating, setCreating] = useState(false)
  return (
    <div className="space-y-6">
      {canWrite ? (
        creating ? (
          <NewLibraryForm
            onCancel={() => setCreating(false)}
            onCreated={(library) => {
              setCreating(false)
              onCreated(library)
            }}
          />
        ) : (
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Nova biblioteca
          </Button>
        )
      ) : null}
      <ActivityManifestImport targetLibraryId={null} canWrite={canWrite} onImported={onImported} />
      {libraries.length === 0 && hasMore ? (
        <p role="status" className="text-sm text-muted-foreground">
          Ainda há bibliotecas para consultar.
        </p>
      ) : libraries.length === 0 ? (
        <EmptyState
          zappy="happy"
          title="Nenhuma biblioteca ainda"
          description="Uma biblioteca junta atividades de um tema e é o que a venda entrega."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Biblioteca</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead>Atividades publicadas</TableHead>
              <TableHead>Atualizada</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {libraries.map((library) => (
              <TableRow key={library.id}>
                <TableCell>
                  <button
                    type="button"
                    className="text-left font-medium text-primary hover:underline"
                    onClick={() => onOpen(library.id)}
                  >
                    {library.title}
                  </button>
                  {library.learner ? (
                    <span className="block text-sm">{library.learner.title}</span>
                  ) : null}
                  <span className="block text-xs text-muted-foreground">{library.slug}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={stateVariant(library.state)}>
                    {LIBRARY_STATE_LABELS[library.state]}
                  </Badge>
                </TableCell>
                <TableCell>
                  {library.publishedActivityCount} de {library.activityCount}
                </TableCell>
                <TableCell>{formatDateTime(library.updatedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

function NewLibraryForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: (library: ActivityLibraryView) => void
}) {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [trailBadge, setTrailBadge] = useState<string | null>(null)
  const [description, setDescription] = useState('')
  const [curriculumFramework, setFramework] = useState('')
  const [learner, setLearner] = useState(learnerNameDraft(null))
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<{
    message: string
    issues: ReturnType<typeof activityErrorIssues>
  } | null>(null)
  const ids = useRef(pendingRequestIds())

  const effectiveSlug = slugTouched ? slug : suggestLibrarySlug(title)
  const slugProblem =
    effectiveSlug.length > 0 && (!SLUG.test(effectiveSlug) || effectiveSlug.length < 2)
      ? 'Letras minúsculas, números e hífen, de 2 a 60.'
      : undefined
  const frameworkProblem = curriculumFrameworkProblem(curriculumFramework)
  const ready =
    title.trim().length >= 3 &&
    effectiveSlug.length >= 2 &&
    slugProblem === undefined &&
    frameworkProblem === undefined &&
    learnerNameProblem(learner) === undefined

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const body = {
      slug: effectiveSlug,
      title: title.trim(),
      trailBadge,
      description: description.trim(),
      curriculumFramework: curriculumFramework.trim() || null,
      learner: learnerNameOf(learner),
    }
    setBusy(true)
    setFailure(null)
    try {
      const library = await activityRequest<ActivityLibraryView>('/libraries', 'POST', {
        requestId: ids.current.idFor(JSON.stringify(body)),
        ...body,
      })
      ids.current.settle()
      onCreated(library)
    } catch (error) {
      setFailure({ message: activityErrorMessage(error), issues: activityErrorIssues(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nova biblioteca</CardTitle>
        <CardDescription>
          O endereço não muda depois de criado: ofertas e compras guardam esse nome.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <Field label="Nome" htmlFor="library-title">
            <Input
              id="library-title"
              value={title}
              maxLength={120}
              disabled={busy}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <Field label="Endereço" htmlFor="library-slug" error={slugProblem}>
            <Input
              id="library-slug"
              value={effectiveSlug}
              maxLength={60}
              disabled={busy}
              onChange={(event) => {
                setSlugTouched(true)
                setSlug(event.target.value)
              }}
            />
          </Field>
          <LearnerNameFields id="library" value={learner} onChange={setLearner} disabled={busy} />
          <Field label="Descrição" htmlFor="library-description" className="sm:col-span-2">
            <Textarea
              id="library-description"
              rows={2}
              maxLength={2000}
              value={description}
              disabled={busy}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>
          <TrailBadgeField
            kind="library"
            title={title}
            value={trailBadge}
            onChange={setTrailBadge}
            disabled={busy}
          />
          <Field
            label="Currículo de referência"
            htmlFor="library-framework"
            hint="Opcional. Com ele (por exemplo, BNCC), toda atividade precisa citar uma referência."
            error={frameworkProblem}
          >
            <Input
              id="library-framework"
              value={curriculumFramework}
              maxLength={200}
              disabled={busy}
              onChange={(event) => setFramework(event.target.value)}
            />
          </Field>
          <div className="space-y-3 sm:col-span-2">
            <ErrorNote message={failure?.message ?? null} issues={failure?.issues} />
            <div className="flex gap-2">
              <Button type="submit" disabled={!ready || busy}>
                {busy ? <Spinner /> : null} Criar a biblioteca
              </Button>
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancelar
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
