'use client'

import type {
  ActivityLibraryActivitySummary,
  ActivityLibraryView,
} from '@sistemazero/core/activity-library'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView, CourseBandMarkingsView } from '@sistemazero/core/band-authoring'
import type { BandTrackAudience } from '@sistemazero/core/band-tracks'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { ChevronDown, LibraryBig, Plus, SquareArrowOutUpRight, Video } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { activityErrorMessage, activityRequest } from '@/lib/activity-library'
import { apiGet } from '@/lib/api'
import { courseBandIssue, type TrackFormItem } from '@/lib/band-tracks-admin'
import { loadTrackCourseOptions, type TrackCourseOption } from '@/lib/track-course-options'
import type { CourseView } from '@/lib/types'
import { errorMessage, type Load } from '../faixas-shared'

/**
 * Os seletores do "Acrescentar curso" e do "Acrescentar atividade" da trilha. Os cursos vêm do
 * mesmo acervo das trilhas editoriais (gravados, do aplicativo da trilha); as atividades, das
 * bibliotecas (só as que têm revisão publicada). O servidor confere tudo de novo ao salvar.
 */

type CoursePage = { items: CourseView[]; total: number }

function readCourses(audience: BandTrackAudience, signal: AbortSignal) {
  return loadTrackCourseOptions(audience, ({ audience: source, learner, limit, offset }) => {
    const query = new URLSearchParams({
      audience: source,
      limit: String(limit),
      offset: String(offset),
    })
    if (learner) query.set('learner', learner)
    return apiGet<CoursePage>(`/api/members/courses?${query}`, { signal })
  })
}

const STATUS: Record<TrackCourseOption['status'], string> = {
  published: 'publicado',
  draft: 'rascunho',
  archived: 'arquivado',
}

export function CoursePickerDialog({
  audience,
  trackBand,
  bands,
  exclude,
  onClose,
  onPick,
}: {
  audience: BandTrackAudience
  trackBand: AgeBand | null
  bands: readonly AgeBandSettingsView[] | null
  /** Os ids dos cursos que já estão na trilha. */
  exclude: ReadonlySet<string>
  onClose: () => void
  onPick: (item: TrackFormItem) => void
}) {
  const [courses, setCourses] = useState<Load<TrackCourseOption[]>>({ state: 'loading' })
  const [query, setQuery] = useState('')
  const [checking, setChecking] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    readCourses(audience, controller.signal)
      .then((data) => setCourses({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setCourses({ state: 'error' })
      })
    return () => controller.abort()
  }, [audience])

  const term = query.trim().toLocaleLowerCase('pt-BR')
  const options =
    courses.state === 'ready'
      ? courses.data.filter(
          (course) =>
            course.status !== 'archived' &&
            !exclude.has(course.courseId) &&
            (term === '' || course.title.toLocaleLowerCase('pt-BR').includes(term)),
        )
      : []

  // A faixa do curso vem das marcações dele (a lista de cursos não traz a faixa).
  const pick = async (course: TrackCourseOption) => {
    setChecking(course.courseId)
    setError(null)
    try {
      const markings = await apiGet<CourseBandMarkingsView>(
        `/api/members/courses/${course.courseId}/band-markings`,
      )
      const issue = courseBandIssue(trackBand, audience, markings, bands)
      if (issue) {
        setError(`${course.title}: ${issue}`)
        return
      }
      onPick({
        kind: 'course',
        id: course.courseId,
        title: course.title,
        state: course.status === 'published' ? 'live' : 'draft',
        ageBand: markings.ageBand,
        allAges: markings.allAges,
        challenge: false,
      })
    } catch (err) {
      setError(`Não conseguimos conferir a faixa de ${course.title}. ${errorMessage(err)}`)
    } finally {
      setChecking(null)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Acrescentar curso"
      description={
        audience === 'kids'
          ? 'Cursos gravados do Kids, feitos para a criança. Numa trilha com faixa, entra o curso da faixa ou "para todas as idades".'
          : 'Cursos gravados do Família: os cursos para adultos e os cursos para pais.'
      }
      className="max-w-2xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label="Procurar" htmlFor="acrescentar-curso-busca">
          <Input
            id="acrescentar-curso-busca"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nome do curso"
          />
        </Field>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {courses.state === 'loading' ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Carregando os cursos…
          </p>
        ) : courses.state === 'error' ? (
          <p role="alert" className="text-sm text-destructive">
            Não conseguimos carregar os cursos. Feche e abra de novo.
          </p>
        ) : options.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum curso para acrescentar.</p>
        ) : (
          <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto">
            {options.map((course) => (
              <li key={course.courseId} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1">
                  {course.title}{' '}
                  <span className="text-sm text-muted-foreground">({STATUS[course.status]})</span>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={checking !== null}
                  onClick={() => void pick(course)}
                >
                  {checking === course.courseId ? 'Conferindo…' : 'Acrescentar'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}

type CursorPage<T> = { items: T[]; nextCursor: unknown; hasMore: boolean }

/** Todas as páginas de uma lista das bibliotecas (cursor opaco devolvido pelo servidor). */
async function loadAllCursorPages<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const items: T[] = []
  let after: string | null = null
  do {
    const query = new URLSearchParams({ limit: '20' })
    if (after) query.set('after', after)
    const page: CursorPage<T> = await activityRequest<CursorPage<T>>(
      `${path}?${query}`,
      'GET',
      undefined,
      signal,
    )
    items.push(...page.items)
    after = page.hasMore && page.nextCursor ? JSON.stringify(page.nextCursor) : null
  } while (after)
  return items
}

export function ActivityPickerDialog({
  exclude,
  onClose,
  onPick,
}: {
  /** Os ids das atividades que já estão na trilha. */
  exclude: ReadonlySet<string>
  onClose: () => void
  onPick: (item: TrackFormItem) => void
}) {
  const [libraries, setLibraries] = useState<Load<ActivityLibraryView[]>>({ state: 'loading' })
  const [libraryId, setLibraryId] = useState('')
  const [activities, setActivities] = useState<Load<ActivityLibraryActivitySummary[]> | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    loadAllCursorPages<ActivityLibraryView>('/libraries', controller.signal)
      .then((data) =>
        setLibraries({
          state: 'ready',
          data: data
            .filter((library) => library.state !== 'archived')
            .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
        }),
      )
      .catch((err) => {
        if (controller.signal.aborted) return
        setError(activityErrorMessage(err))
        setLibraries({ state: 'error' })
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!libraryId) {
      setActivities(null)
      return
    }
    const controller = new AbortController()
    setActivities({ state: 'loading' })
    loadAllCursorPages<ActivityLibraryActivitySummary>(
      `/libraries/${libraryId}/activities`,
      controller.signal,
    )
      .then((data) =>
        setActivities({
          state: 'ready',
          data: [...data].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
        }),
      )
      .catch((err) => {
        if (controller.signal.aborted) return
        setError(activityErrorMessage(err))
        setActivities({ state: 'error' })
      })
    return () => controller.abort()
  }, [libraryId])

  const library =
    libraries.state === 'ready' ? libraries.data.find((item) => item.id === libraryId) : undefined

  return (
    <Dialog
      open
      onClose={onClose}
      title="Acrescentar atividade"
      description="Atividades das bibliotecas com revisão publicada. Numa trilha com faixa, a faixa da atividade (a da revisão no ar) precisa ser a da trilha: o servidor confere ao salvar."
      className="max-w-2xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      <div className="space-y-4">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Field label="Biblioteca" htmlFor="acrescentar-atividade-biblioteca">
          <Select
            id="acrescentar-atividade-biblioteca"
            value={libraryId}
            disabled={libraries.state !== 'ready'}
            onChange={(event) => setLibraryId(event.target.value)}
          >
            <option value="">
              {libraries.state === 'loading'
                ? 'Carregando…'
                : libraries.state === 'error'
                  ? 'As bibliotecas não carregaram'
                  : 'Escolha'}
            </option>
            {libraries.state === 'ready'
              ? libraries.data.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                    {item.state === 'published' ? '' : ' (rascunho)'}
                  </option>
                ))
              : null}
          </Select>
        </Field>
        {activities === null ? null : activities.state === 'loading' ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Carregando as atividades…
          </p>
        ) : activities.state === 'error' ? null : activities.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">Esta biblioteca não tem atividades.</p>
        ) : (
          <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto">
            {activities.data.map((activity) => {
              const inTrack = exclude.has(activity.activityId)
              const live = activity.currentRevisionId !== null
              return (
                <li key={activity.activityId} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    {activity.title}
                    {live ? null : (
                      <span className="block text-sm text-muted-foreground">
                        Ainda sem revisão publicada.
                      </span>
                    )}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={inTrack || !live}
                    onClick={() =>
                      onPick({
                        kind: 'activity',
                        id: activity.activityId,
                        title: activity.title,
                        state: library?.state === 'published' ? 'live' : 'draft',
                        ageBand: null,
                        allAges: false,
                        challenge: false,
                        bandUnknown: true,
                      })
                    }
                  >
                    {inTrack ? 'Já está na trilha' : 'Acrescentar'}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Dialog>
  )
}

const STEP_OPTIONS = [
  {
    kind: 'course',
    title: 'Curso',
    description: 'Um curso com aulas. Entra como uma etapa.',
    Icon: Video,
    tone: 'bg-[#1b5cf3]',
  },
  {
    kind: 'activity',
    title: 'Atividade',
    description: 'Uma atividade de uma biblioteca, com revisão publicada.',
    Icon: SquareArrowOutUpRight,
    tone: 'bg-[#0b7a3e]',
  },
  {
    kind: 'library',
    title: 'Biblioteca inteira',
    description:
      'Todas as atividades de uma biblioteca, numa etapa só. A criança abre a etapa e vê as atividades em ordem.',
    Icon: LibraryBig,
    tone: 'bg-[#6b3fd1]',
  },
] as const

/**
 * "Adicionar etapa" (Marco B, prancha ADM-1): Curso, Atividade e Biblioteca inteira num menu só.
 * Atividade e biblioteca são só das trilhas do Kids (o servidor também confere).
 */
export function AddStepMenu({
  disabled,
  withActivities,
  onChoose,
}: {
  disabled: boolean
  withActivities: boolean
  onChoose: (kind: 'course' | 'activity' | 'library') => void
}) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const options = STEP_OPTIONS.filter((option) => withActivities || option.kind === 'course')
  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false)
      }}
    >
      <Button
        variant="outline"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <Plus aria-hidden />
        Adicionar etapa
        <ChevronDown aria-hidden />
      </Button>
      {open ? (
        <ul
          id={menuId}
          aria-label="Tipo de etapa"
          className="absolute right-0 z-20 mt-2 w-[22rem] space-y-1 rounded-2xl border border-border bg-card p-2 shadow-lg"
        >
          {options.map(({ kind, title, description, Icon, tone }) => (
            <li key={kind}>
              <button
                type="button"
                className="flex w-full items-start gap-3 rounded-xl p-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
                onClick={() => {
                  setOpen(false)
                  onChoose(kind)
                }}
              >
                <span
                  aria-hidden
                  className={`grid size-9 shrink-0 place-items-center rounded-lg text-white ${tone}`}
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">{title}</span>
                  <span className="block text-sm text-muted-foreground">{description}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/**
 * "Biblioteca inteira" (Marco B): a biblioteca entra como uma etapa só. Ao escolher, contamos as
 * atividades com revisão no ar; numa trilha com faixa, o servidor confere ao salvar se alguma é
 * da faixa da trilha (a criança vê só essas).
 */
export function LibraryPickerDialog({
  trackBand,
  exclude,
  onClose,
  onPick,
}: {
  trackBand: AgeBand | null
  /** Os ids das bibliotecas que já são etapa da trilha. */
  exclude: ReadonlySet<string>
  onClose: () => void
  onPick: (item: TrackFormItem) => void
}) {
  const [libraries, setLibraries] = useState<Load<ActivityLibraryView[]>>({ state: 'loading' })
  const [checking, setChecking] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    loadAllCursorPages<ActivityLibraryView>('/libraries', controller.signal)
      .then((data) =>
        setLibraries({
          state: 'ready',
          data: data
            .filter((library) => library.state !== 'archived')
            .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
        }),
      )
      .catch((err) => {
        if (controller.signal.aborted) return
        setError(activityErrorMessage(err))
        setLibraries({ state: 'error' })
      })
    return () => controller.abort()
  }, [])

  const pick = async (library: ActivityLibraryView) => {
    setChecking(library.id)
    setError(null)
    try {
      const activities = await loadAllCursorPages<ActivityLibraryActivitySummary>(
        `/libraries/${library.id}/activities`,
        new AbortController().signal,
      )
      const live = activities.filter((activity) => activity.currentRevisionId !== null).length
      if (live === 0) {
        setError(`${library.title}: ainda não tem atividade com revisão publicada.`)
        return
      }
      onPick({
        kind: 'library',
        id: library.id,
        title: library.title,
        state: library.state === 'published' ? 'live' : 'draft',
        ageBand: null,
        allAges: false,
        challenge: false,
        bandUnknown: trackBand !== null,
        libraryActivities: live,
      })
    } catch (err) {
      setError(
        `Não conseguimos contar as atividades de ${library.title}. ${activityErrorMessage(err)}`,
      )
    } finally {
      setChecking(null)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Adicionar biblioteca inteira"
      description="A biblioteca entra como uma etapa só, com as atividades no ar na ordem dela. Numa trilha com faixa, a criança vê as atividades da faixa da trilha."
      className="max-w-2xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      <div className="space-y-4">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {libraries.state === 'loading' ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Carregando as bibliotecas…
          </p>
        ) : libraries.state === 'error' ? null : libraries.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma biblioteca para acrescentar.</p>
        ) : (
          <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto">
            {libraries.data.map((library) => {
              const inTrack = exclude.has(library.id)
              return (
                <li key={library.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    {library.title}
                    {library.state === 'published' ? null : (
                      <span className="block text-sm text-muted-foreground">
                        Rascunho: a criança só vê depois de publicada.
                      </span>
                    )}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={inTrack || checking !== null}
                    onClick={() => void pick(library)}
                  >
                    {inTrack
                      ? 'Já está na trilha'
                      : checking === library.id
                        ? 'Contando…'
                        : 'Acrescentar'}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
