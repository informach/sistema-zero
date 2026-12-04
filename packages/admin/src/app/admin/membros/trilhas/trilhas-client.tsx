'use client'

import type { EditorialTrackStats, EditorialTrackView } from '@sistemazero/core/editorial'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { usePlatform } from '@/components/admin/platform-provider'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { CursosTabs } from '@/components/admin/section-tabs'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { type TrackCourseOption, trackPreview, trackStatsLine } from '@/lib/editorial-tracks'
import { PLATFORM_LABELS } from '@/lib/platform'
import type { CourseView } from '@/lib/types'
import { canWriteRole } from '@/lib/types'

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

function message(error: unknown): string {
  return (error as ApiError | null)?.message ?? 'Algo deu errado.'
}

const STATUS_LABELS: Record<TrackCourseOption['status'], string> = {
  published: 'Publicado',
  draft: 'Rascunho',
  archived: 'Arquivado',
}

/** Todos os cursos do público, página por página (100 por vez), até o total do Members. */
async function coursesOf(
  audience: 'kids' | 'adult',
  signal: AbortSignal,
): Promise<TrackCourseOption[]> {
  const found: TrackCourseOption[] = []
  for (let page = 0; page < 20; page += 1) {
    const data = await apiGet<{ items: CourseView[]; total: number }>(
      `/api/members/courses?audience=${audience}&limit=100&offset=${page * 100}`,
      { signal },
    )
    found.push(
      // Oficina ao vivo e curso para pais não entram em trilha (as regras do catálogo).
      ...data.items
        .filter(
          (course) =>
            (course.modality ?? 'recorded') === 'recorded' &&
            (course.learner ?? 'child') === 'child',
        )
        .map((course) => ({
          courseId: course.id,
          title: course.title,
          status: (['published', 'draft', 'archived'].includes(course.status)
            ? course.status
            : 'draft') as TrackCourseOption['status'],
        })),
    )
    if (data.items.length < 100 || found.length >= data.total) break
  }
  return found.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
}

/**
 * Cursos e trilhas › Trilhas (proposta de melhoria do admin, Lote 9). Uma trilha é uma lista
 * ordenada de cursos que já existem: ela guarda só a referência, e a família vê só os cursos
 * publicados. A tela segue o filtro de público (Família ou Kids).
 */
export function TrilhasClient({ currentRole }: { currentRole: string }) {
  const platform = usePlatform()
  const canWrite = canWriteRole(currentRole)
  const [load, setLoad] = useState<Load<EditorialTrackView[]>>({ state: 'loading' })
  const [courses, setCourses] = useState<Load<TrackCourseOption[]>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  const [editing, setEditing] = useState<EditorialTrackView | 'new' | null>(null)
  const [busy, setBusy] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    apiGet<{ tracks: EditorialTrackView[] }>('/api/editorial/tracks', {
      signal: controller.signal,
    })
      .then((data) => setLoad({ state: 'ready', data: data.tracks }))
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [tick])

  useEffect(() => {
    const controller = new AbortController()
    setCourses({ state: 'loading' })
    coursesOf(platform, controller.signal)
      .then((data) => setCourses({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setCourses({ state: 'error' })
      })
    return () => controller.abort()
  }, [platform])

  const reload = useCallback(() => setTick((value) => value + 1), [])
  // A mesma ordem da vitrine: em destaque primeiro, depois a posição.
  const tracks =
    load.state === 'ready'
      ? load.data
          .filter((track) => track.audience === platform)
          .sort(
            (a, b) =>
              Number(b.featured) - Number(a.featured) ||
              a.sortOrder - b.sortOrder ||
              a.name.localeCompare(b.name, 'pt-BR'),
          )
      : []
  const active = tracks.filter((track) => !track.archived)
  const archived = tracks.filter((track) => track.archived)

  const patch = async (track: EditorialTrackView, body: Record<string, unknown>) =>
    apiSend<EditorialTrackView>(`/api/editorial/tracks/${track.id}`, 'PATCH', {
      version: track.version,
      ...body,
    })

  // Troca a posição com a vizinha mandando a ordem inteira do público numa operação só (o
  // servidor confere que a lista é a atual e grava tudo junto, sem troca pela metade).
  const move = async (index: number, direction: -1 | 1) => {
    const order = [...active]
    const [current] = order.splice(index, 1)
    if (!current) return
    order.splice(index + direction, 0, current)
    setBusy(true)
    try {
      await apiSend('/api/editorial/track-order', 'PUT', {
        audience: platform,
        trackIds: [...order, ...archived].map((track) => track.id),
      })
    } catch (err) {
      toast.error(message(err))
    } finally {
      setBusy(false)
      reload()
    }
  }

  const archive = async (track: EditorialTrackView, value: boolean) => {
    setBusy(true)
    try {
      await patch(track, { archived: value })
      toast.success(value ? 'Trilha arquivada: a família não vê mais.' : 'Trilha de volta.')
    } catch (err) {
      toast.error(message(err))
    } finally {
      setBusy(false)
      reload()
    }
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Trilhas"
        description={`Listas de cursos que já existem, na ordem em que a família segue. A trilha guarda só a referência: o curso continua sendo um só, e quem é de ${PLATFORM_LABELS[platform]} vê só os publicados.`}
        action={
          <Button onClick={() => setEditing('new')} disabled={!canWrite}>
            Nova trilha
          </Button>
        }
      />
      <CursosTabs />
      {canWrite ? null : <ReadOnlyNotice />}
      <p className="text-sm text-muted-foreground">
        As trilhas em destaque aparecem primeiro na vitrine; Subir e Descer trocam a ordem dentro de
        cada grupo.
      </p>
      {load.state === 'loading' ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Carregando as trilhas…
        </div>
      ) : load.state === 'error' ? (
        <LoadError what="as trilhas" onRetry={reload} />
      ) : active.length === 0 && archived.length === 0 ? (
        <EmptyState
          title="Nenhuma trilha ainda"
          description="Junte cursos que conversam entre si numa ordem que faça sentido para a família."
          action={
            <Button onClick={() => setEditing('new')} disabled={!canWrite}>
              Nova trilha
            </Button>
          }
        />
      ) : (
        <>
          <ol className="space-y-3">
            {active.map((track, index) => (
              <li key={track.id}>
                <TrackCard
                  track={track}
                  audience={platform}
                  canWrite={canWrite}
                  busy={busy}
                  // Só troca de lugar com a vizinha do mesmo grupo (em destaque fica sempre no topo).
                  first={index === 0 || active[index - 1]?.featured !== track.featured}
                  last={
                    index === active.length - 1 || active[index + 1]?.featured !== track.featured
                  }
                  onEdit={() => setEditing(track)}
                  onMove={(direction) => move(index, direction)}
                  onArchive={() => archive(track, true)}
                />
              </li>
            ))}
          </ol>
          {archived.length > 0 ? (
            <section className="space-y-2">
              <Button variant="outline" size="sm" onClick={() => setShowArchived((v) => !v)}>
                {showArchived ? 'Esconder' : 'Mostrar'} as arquivadas ({archived.length})
              </Button>
              {showArchived ? (
                <ul className="space-y-2">
                  {archived.map((track) => (
                    <li key={track.id} className="flex items-center gap-3 text-sm">
                      <span>{track.name}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!canWrite || busy}
                        onClick={() => archive(track, false)}
                      >
                        Trazer de volta
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
        </>
      )}
      {editing ? (
        <TrackDialog
          track={editing === 'new' ? null : editing}
          audience={platform}
          courses={courses}
          canWrite={canWrite}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      ) : null}
    </div>
  )
}

function TrackCard({
  track,
  audience,
  canWrite,
  busy,
  first,
  last,
  onEdit,
  onMove,
  onArchive,
}: {
  track: EditorialTrackView
  audience: 'kids' | 'adult'
  canWrite: boolean
  busy: boolean
  first: boolean
  last: boolean
  onEdit: () => void
  onMove: (direction: -1 | 1) => void
  onArchive: () => void
}) {
  const [stats, setStats] = useState<Load<EditorialTrackStats>>({ state: 'loading' })
  // biome-ignore lint/correctness/useExhaustiveDependencies: a versão muda quando a trilha muda
  useEffect(() => {
    const controller = new AbortController()
    setStats({ state: 'loading' })
    apiGet<EditorialTrackStats>(`/api/editorial/tracks/${track.id}/stats`, {
      signal: controller.signal,
    })
      .then((data) => setStats({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setStats({ state: 'error' })
      })
    return () => controller.abort()
  }, [track.id, track.version])
  const published = track.courses.filter((course) => course.status === 'published').length
  return (
    <Card className="space-y-2 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-semibold">
            {track.name} {track.featured ? <Badge variant="default">Em destaque</Badge> : null}
          </h2>
          <p className="text-sm text-muted-foreground">{track.objective}</p>
          <p className="text-sm">
            {track.courses.length} {track.courses.length === 1 ? 'curso' : 'cursos'} ({published}{' '}
            {published === 1 ? 'publicado' : 'publicados'})
          </p>
          <p className="text-xs text-muted-foreground">
            {stats.state === 'ready'
              ? trackStatsLine(stats.data, audience)
              : stats.state === 'error'
                ? 'Os números da trilha não carregaram.'
                : 'Carregando os números…'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!canWrite || busy || first}
            onClick={() => onMove(-1)}
          >
            Subir
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!canWrite || busy || last}
            onClick={() => onMove(1)}
          >
            Descer
          </Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={onEdit}>
            {canWrite ? 'Editar' : 'Ver'}
          </Button>
          <Button size="sm" variant="outline" disabled={!canWrite || busy} onClick={onArchive}>
            Arquivar
          </Button>
        </div>
      </div>
    </Card>
  )
}

function TrackDialog({
  track,
  audience,
  courses,
  canWrite,
  onClose,
  onSaved,
}: {
  track: EditorialTrackView | null
  audience: 'kids' | 'adult'
  courses: Load<TrackCourseOption[]>
  /** Quem só lê vê a trilha e a prévia, com tudo apagado. */
  canWrite: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(track?.name ?? '')
  const [objective, setObjective] = useState(track?.objective ?? '')
  const [featured, setFeatured] = useState(track?.featured ?? false)
  const [chosen, setChosen] = useState<TrackCourseOption[]>(
    track?.courses.map(({ courseId, title, status }) => ({ courseId, title, status })) ?? [],
  )
  const [adding, setAdding] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const options =
    courses.state === 'ready'
      ? courses.data.filter((course) => !chosen.some((item) => item.courseId === course.courseId))
      : []
  const preview = trackPreview(chosen)
  const problem =
    name.trim().length < 3
      ? 'Dê um nome com pelo menos 3 letras.'
      : objective.trim().length < 10
        ? 'Escreva o objetivo em uma frase.'
        : null

  const moveCourse = (index: number, direction: -1 | 1) => {
    const next = [...chosen]
    const [item] = next.splice(index, 1)
    if (!item) return
    next.splice(index + direction, 0, item)
    setChosen(next)
  }
  const save = async () => {
    setBusy(true)
    setError(null)
    const courseIds = chosen.map((course) => course.courseId)
    try {
      if (track)
        await apiSend(`/api/editorial/tracks/${track.id}`, 'PATCH', {
          version: track.version,
          name: name.trim(),
          objective: objective.trim(),
          featured,
          courseIds,
        })
      else
        await apiSend('/api/editorial/tracks', 'POST', {
          name: name.trim(),
          objective: objective.trim(),
          audience,
          featured,
          courseIds,
        })
      toast.success('Trilha salva.')
      onSaved()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={track ? track.name : 'Nova trilha'}
      description={`Público: ${PLATFORM_LABELS[audience]}. A trilha guarda só a referência de cada curso.`}
      className="max-w-4xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {canWrite ? 'Cancelar' : 'Fechar'}
          </Button>
          {canWrite ? (
            <Button onClick={save} disabled={busy || problem !== null}>
              Salvar
            </Button>
          ) : null}
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <Field
            label="Nome"
            htmlFor="trilha-nome"
            error={name ? (problem?.startsWith('Dê') ? problem : undefined) : undefined}
          >
            <Input
              id="trilha-nome"
              value={name}
              disabled={!canWrite}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field
            label="Objetivo"
            htmlFor="trilha-objetivo"
            hint="O que a família leva ao seguir a trilha."
          >
            <Textarea
              id="trilha-objetivo"
              value={objective}
              disabled={!canWrite}
              onChange={(e) => setObjective(e.target.value)}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={featured}
              disabled={!canWrite}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            Em destaque na vitrine
          </label>
          <section aria-labelledby="trilha-cursos" className="space-y-2">
            <h3 id="trilha-cursos" className="text-sm font-semibold">
              Cursos, na ordem
            </h3>
            {chosen.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum curso ainda.</p>
            ) : (
              <ol className="space-y-1 text-sm">
                {chosen.map((course, index) => (
                  <li key={course.courseId} className="flex items-center gap-2">
                    <span className="flex-1">
                      {index + 1}. {course.title}{' '}
                      <span className="text-muted-foreground">
                        ({STATUS_LABELS[course.status]})
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!canWrite || index === 0}
                      onClick={() => moveCourse(index, -1)}
                    >
                      Subir
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!canWrite || index === chosen.length - 1}
                      onClick={() => moveCourse(index, 1)}
                    >
                      Descer
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!canWrite}
                      onClick={() =>
                        setChosen(chosen.filter((item) => item.courseId !== course.courseId))
                      }
                    >
                      Tirar
                    </Button>
                  </li>
                ))}
              </ol>
            )}
            {courses.state === 'error' ? (
              <p role="alert" className="text-sm text-destructive">
                Não conseguimos carregar os cursos de {PLATFORM_LABELS[audience]}.
              </p>
            ) : (
              <div className="flex items-end gap-2">
                <Field label="Acrescentar curso" htmlFor="trilha-acrescentar">
                  <Select
                    id="trilha-acrescentar"
                    value={adding}
                    disabled={!canWrite}
                    onChange={(e) => setAdding(e.target.value)}
                  >
                    <option value="">
                      {courses.state === 'loading' ? 'Carregando…' : 'Escolha'}
                    </option>
                    {options.map((course) => (
                      <option key={course.courseId} value={course.courseId}>
                        {course.title} ({STATUS_LABELS[course.status]})
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button
                  size="sm"
                  disabled={!canWrite || !adding}
                  onClick={() => {
                    const course = options.find((item) => item.courseId === adding)
                    if (course) setChosen([...chosen, course])
                    setAdding('')
                  }}
                >
                  Acrescentar
                </Button>
              </div>
            )}
          </section>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </div>
        <section
          aria-labelledby="trilha-previa"
          className="space-y-3 rounded-lg border border-border p-4"
        >
          <h3 id="trilha-previa" className="text-sm font-semibold">
            Como a família vê
          </h3>
          {preview.visible.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Sem curso publicado, a trilha não aparece para a família.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="font-semibold">{name.trim() || 'Nome da trilha'}</p>
              <p className="text-sm text-muted-foreground">
                {objective.trim() || 'O objetivo aparece aqui.'}
              </p>
              <ol className="space-y-1 text-sm">
                {preview.visible.map((course, index) => (
                  <li key={course.courseId}>
                    {index + 1}. {course.title}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {preview.hidden > 0 ? (
            <p role="note" className="text-xs text-muted-foreground">
              {preview.hidden === 1
                ? '1 curso da lista ainda não está publicado e não aparece.'
                : `${preview.hidden} cursos da lista ainda não estão publicados e não aparecem.`}
            </p>
          ) : null}
        </section>
      </div>
    </Dialog>
  )
}
