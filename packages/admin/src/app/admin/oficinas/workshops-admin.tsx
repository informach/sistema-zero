'use client'

import {
  LIVE_CAPACITY_LIMITS,
  LIVE_DELIVERY_MODE_LABELS,
  LIVE_DELIVERY_MODES,
  LIVE_RECORDING_PURPOSE_LABELS,
  LIVE_RECORDING_RETENTION_DAYS_MAX,
  LIVE_RECORDING_RETENTION_DAYS_MIN,
  type LiveCatalogView,
  type LiveCohort,
  type LiveCourseSummary,
  type LiveCreateCohort,
  type LiveDeliveryMode,
  type LiveEducatorScope,
  type LiveEnrollment,
  type LiveRecordingPolicy,
  liveDeliveryModeOf,
  liveRecordingPolicyIssue,
  liveRecordingPolicyOf,
} from '@sistemazero/core/live'
import { liveDate, liveRequest } from '@sistemazero/member-shell/lib/live/client'
import { Badge, Button, Dialog, Input } from '@sistemazero/ui'
import { Plus, Radio, SquarePen } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { usePlatform } from '@/components/admin/platform-provider'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { useConfirm } from '@/components/admin/use-confirm'
import { roomHref } from '@/lib/live-agenda'
import {
  buildSchedule,
  cohortsByCourse,
  LIVE_TIME_ZONES,
  mergeById,
  timeZoneOptions,
} from '@/lib/live-schedule'
import {
  COHORT_STATUS_LABEL,
  cohortPatch,
  type FamilyAccount,
  familyLabel,
  teacherDisplayName,
  teacherSelectionPayload,
} from '@/lib/live-teachers'
import { COMMUNITY_NAMES, type Platform } from '@/lib/platform'
import type { CourseView } from '@/lib/types'
import { CourseFormDialog } from '../membros/cursos/course-form-dialog'
import { ContentPlanDialog } from './content-plan-dialog'
import { EducatorScopesFields } from './educator-scopes-fields'
import { EnrollmentPicker } from './enrollment-picker'
import { GroupSlotsPanel } from './group-slots'
import {
  DEFAULT_OCCURRENCE_PRICE,
  formationStatusText,
  priceText,
  SaleFields,
  saleOf,
} from './sale-fields'
import { type StaffDirectory, TeacherPicker, useStaffUsers } from './teacher-picker'

const field = 'flex flex-col gap-1.5 text-sm font-medium'

const errorMessage = (cause: unknown, fallback: string) =>
  cause instanceof Error && cause.message ? cause.message : fallback

const courseEditorHref = (courseId: string) => `/admin/membros/cursos/${courseId}`

/**
 * Quem se inscreve, em cada lente: na Comunidade dos Criadores são as famílias, pela área dos
 * pais; na Comunidade Sistema Zero, os próprios alunos, pela área do aluno.
 */
const SIGN_UP_WORDS: Record<
  Platform,
  { people: string; People: string; area: string; learners: string; account: string }
> = {
  kids: {
    people: 'as famílias',
    People: 'As famílias',
    area: 'na área dos pais',
    learners: 'crianças',
    account: 'da família',
  },
  adult: {
    people: 'os alunos',
    People: 'Os alunos',
    area: 'na área do aluno',
    learners: 'alunos',
    account: 'da conta',
  },
}

/**
 * Oficinas ao vivo (14/10/2026): a gestão das TURMAS dos cursos ao vivo da plataforma ativa.
 * O conteúdo de cada encontro é uma aula do curso, montada no editor de cursos e aulas de sempre
 * (o roteiro próprio das oficinas saiu). Aqui: criar a turma (curso, datas por aula publicada,
 * quem conduz, vagas, prazo), editar, inscrições e abrir as inscrições.
 *
 * Sala da equipe (23/10/2026): quem é Equipe vê tudo com os botões apagados e a faixa de só
 * leitura; a turma nova sai do formulário já como rascunho OU com as inscrições abertas (o mesmo
 * PATCH do "Abrir inscrições" de sempre, encadeado depois da criação).
 */
export function LiveAdmin({
  teacherId,
  teacherName,
  canWrite,
}: {
  teacherId: string
  teacherName: string
  canWrite: boolean
}) {
  const platform = usePlatform()
  const words = SIGN_UP_WORDS[platform]
  const platformRef = useRef(platform)
  platformRef.current = platform
  const [catalog, setCatalog] = useState<LiveCatalogView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [createdCourse, setCreatedCourse] = useState<CourseView | null>(null)
  const [mutating, setBusy] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const busy = mutating || loadingMore
  const catalogScope = useRef<{ controller: AbortController; cursor: string | null } | null>(null)
  const pagination = useRef<AbortController | null>(null)
  const [creatingFor, setCreatingFor] = useState<LiveCourseSummary | null>(null)
  const [settingsFor, setSettingsFor] = useState<LiveCohort | null>(null)
  const [enrollmentsFor, setEnrollmentsFor] = useState<LiveCohort | null>(null)
  const [planFor, setPlanFor] = useState<{ sessionId: string; title: string } | null>(null)
  const [courseFormOpen, setCourseFormOpen] = useState(false)
  const [revision, setRevision] = useState(0)
  const staff = useStaffUsers(canWrite)

  // Trocar de plataforma troca a lista: diálogos e recados abertos eram da outra.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reinicia ao trocar de plataforma.
  useEffect(() => {
    setCatalog(null)
    setCreatingFor(null)
    setSettingsFor(null)
    setEnrollmentsFor(null)
    setCourseFormOpen(false)
    setNotice(null)
    setCreatedCourse(null)
  }, [platform])
  // ⚠️ Estável: o formulário do curso reinicia sempre que o `prefill` muda de identidade, e um
  // objeto novo a cada render apagaria o que a autora digita.
  const livePrefill = useMemo(() => ({ audience: platform, modality: 'live' as const }), [platform])

  // biome-ignore lint/correctness/useExhaustiveDependencies: uma mutação invalida o catálogo.
  useEffect(() => {
    const controller = new AbortController()
    const owner = { controller, cursor: null as string | null }
    catalogScope.current = owner
    pagination.current?.abort()
    pagination.current = null
    setLoadingMore(false)
    setError(null)
    liveRequest<LiveCatalogView>(
      `/api/admin/live/catalog?audience=${platform}`,
      undefined,
      'GET',
      controller.signal,
    )
      .then((next) => {
        if (controller.signal.aborted || catalogScope.current !== owner) return
        owner.cursor = next.nextCursor ?? null
        setCatalog((previous) =>
          controller.signal.aborted || catalogScope.current !== owner ? previous : next,
        )
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(errorMessage(cause, 'Não conseguimos carregar as oficinas.'))
      })
    return () => {
      controller.abort()
      if (catalogScope.current === owner) {
        catalogScope.current = null
        pagination.current?.abort()
        pagination.current = null
      }
    }
  }, [revision, platform])

  async function loadMore() {
    const owner = catalogScope.current
    const cursor = owner?.cursor
    if (!owner || owner.controller.signal.aborted || !cursor || busy || pagination.current) return
    const controller = new AbortController()
    pagination.current = controller
    const cancel = () => controller.abort()
    owner.controller.signal.addEventListener('abort', cancel, { once: true })
    setLoadingMore(true)
    const requested = platform
    const current = () =>
      catalogScope.current === owner &&
      !owner.controller.signal.aborted &&
      platformRef.current === requested
    try {
      const next = await liveRequest<LiveCatalogView>(
        `/api/admin/live/catalog?audience=${requested}&cursor=${encodeURIComponent(cursor)}`,
        undefined,
        'GET',
        controller.signal,
      )
      // A página que chegou depois de trocar a plataforma é da OUTRA lista.
      if (!current() || controller.signal.aborted) return
      owner.cursor = next.nextCursor ?? null
      setCatalog((previous) =>
        current() && previous?.nextCursor === cursor
          ? {
              ...next,
              courses: mergeById(previous.courses ?? [], next.courses ?? []),
              cohorts: mergeById(previous.cohorts, next.cohorts),
              sessions: mergeById(previous.sessions, next.sessions),
              enrollments: mergeById(previous.enrollments, next.enrollments),
            }
          : previous,
      )
    } catch (cause) {
      if (current() && !controller.signal.aborted)
        setError(errorMessage(cause, 'Não conseguimos carregar as turmas mais antigas.'))
    } finally {
      owner.controller.signal.removeEventListener('abort', cancel)
      if (pagination.current === controller) {
        pagination.current = null
        if (current()) setLoadingMore(false)
      }
    }
  }

  async function listAction(callback: () => Promise<unknown>, success: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    setCreatedCourse(null)
    try {
      await callback()
      setNotice(success)
      setRevision((value) => value + 1)
    } catch (cause) {
      setError(errorMessage(cause, 'Não deu para salvar. Tente de novo.'))
    } finally {
      setBusy(false)
    }
  }

  const teacherNames = (cohort: LiveCohort) =>
    cohort.teacherIds
      .map((id) => {
        if (id === teacherId) return 'você'
        const known = cohort.teacherNames?.[id]
        if (known) return known
        const user = staff.users.find((item) => item.id === id)
        return user ? teacherDisplayName(user) : null
      })
      .filter(Boolean)
      .join(', ')

  const courses = catalog?.courses ?? []
  const { byCourse, others } = cohortsByCourse(courses, catalog?.cohorts ?? [])

  function cohortCard(item: LiveCohort) {
    const names = teacherNames(item)
    return (
      <div key={item.id} className="rounded-lg bg-muted/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h3 className="flex flex-wrap items-center gap-2 font-medium">
              {item.title}
              <Badge
                variant={
                  item.status === 'open' ? 'success' : item.status === 'draft' ? 'warning' : 'muted'
                }
              >
                {COHORT_STATUS_LABEL[item.status]}
              </Badge>
            </h3>
            <p className="text-xs text-muted-foreground">
              {LIVE_DELIVERY_MODE_LABELS[liveDeliveryModeOf(item)]} · Até {item.capacity} vagas ·{' '}
              {item.accessDays} dias de acesso por encontro ·{' '}
              {names
                ? `Quem conduz: ${names}`
                : item.teacherIds.length === 1
                  ? '1 pessoa conduz a turma'
                  : `${item.teacherIds.length} pessoas conduzem a turma`}
            </p>
            {item.status === 'draft' ? (
              <p className="text-xs text-muted-foreground">
                Rascunho: {words.people} só conseguem se inscrever depois de Abrir inscrições.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setEnrollmentsFor(item)}>
              Inscrições
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy || !canWrite}
              onClick={() => setSettingsFor(item)}
            >
              Editar turma
            </Button>
            {item.status !== 'archived' ? (
              <Button
                size="sm"
                variant="outline"
                disabled={busy || !canWrite}
                onClick={() =>
                  void listAction(
                    () =>
                      liveRequest(
                        `/api/admin/live/cohorts/${item.id}`,
                        { status: item.status === 'open' ? 'closed' : 'open' },
                        'PATCH',
                      ),
                    item.status === 'open'
                      ? 'Inscrições encerradas.'
                      : `Inscrições abertas. ${words.People} já podem se inscrever.`,
                  )
                }
              >
                {item.status === 'open' ? 'Encerrar inscrições' : 'Abrir inscrições'}
              </Button>
            ) : null}
          </div>
        </div>
        <ul className="mt-3 space-y-2">
          {(catalog?.sessions ?? [])
            .filter((session) => session.cohortId === item.id)
            .sort((a, b) => a.order - b.order)
            .map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <span>
                  {session.title} ·{' '}
                  {liveDate(session.occurrenceStartsAt ?? session.startsAt, item.timeZone)}
                </span>
                <span className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPlanFor({ sessionId: session.id, title: session.title })}
                  >
                    Plano do encontro
                  </Button>
                  {/* ⚠️ `<a href>`, nunca `<Link>`: a sala precisa de navegação completa para
                      receber os cabeçalhos dela (ver `roomHref`). */}
                  <a
                    className="inline-flex min-h-10 items-center font-medium text-primary underline"
                    href={roomHref(session.id)}
                  >
                    Preparar encontro
                  </a>
                </span>
              </li>
            ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <AdminHeader
        title="Oficinas"
        description="As turmas dos cursos ao vivo. Cada aula publicada do curso vira um encontro da turma. O conteúdo das aulas se monta em Cursos."
        action={
          <Button onClick={() => setCourseFormOpen(true)} disabled={!canWrite}>
            <Radio className="size-4" aria-hidden />
            Criar curso ao vivo
          </Button>
        }
      />
      {canWrite ? null : <ReadOnlyNotice />}
      {error && catalog ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-xl bg-success/15 p-4 text-sm text-success-foreground">
          {notice}{' '}
          {createdCourse ? (
            <Link
              className="font-medium underline underline-offset-2"
              href={courseEditorHref(createdCourse.id)}
            >
              Montar as aulas de {createdCourse.title}
            </Link>
          ) : null}
        </p>
      ) : null}
      {catalog?.nextCursor && (
        <Button variant="outline" disabled={busy} onClick={() => void loadMore()}>
          Carregar mais turmas e as mais antigas
        </Button>
      )}
      {!catalog ? (
        error ? (
          <div role="alert" className="rounded-xl border bg-card">
            <LoadError what="as oficinas" onRetry={() => setRevision((value) => value + 1)} />
            <p className="px-4 pb-6 text-center text-sm text-muted-foreground">{error}</p>
          </div>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            Carregando as oficinas…
          </p>
        )
      ) : (
        <section className="space-y-3" aria-label="Cursos ao vivo">
          {courses.length === 0 ? (
            <div className="rounded-xl border bg-card">
              <EmptyState
                zappy="happy"
                title={`Ainda não há curso ao vivo na ${COMMUNITY_NAMES[platform]}`}
                description={`Um curso ao vivo se monta como qualquer curso, em Cursos. Cada aula publicada vira um encontro das turmas, e o curso só aparece para ${words.people} em Oficinas.`}
                action={
                  canWrite ? (
                    <Button onClick={() => setCourseFormOpen(true)}>
                      <Radio className="size-4" aria-hidden />
                      Criar curso ao vivo
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            courses.map((course) => (
              <article key={course.id} className="space-y-4 rounded-xl border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{course.title}</h2>
                    <p className="text-sm text-muted-foreground">
                      {course.cohortSource === 'recorded'
                        ? course.lessons.length === 0
                          ? 'Curso gravado, sem aula publicada ainda'
                          : `Curso gravado com ${course.lessons.length} ${course.lessons.length === 1 ? 'aula publicada' : 'aulas publicadas'}: cada turma escolhe as aulas dos encontros`
                        : course.lessons.length === 0
                          ? 'Nenhuma aula publicada ainda'
                          : course.lessons.length === 1
                            ? '1 aula publicada: 1 encontro por turma'
                            : `${course.lessons.length} aulas publicadas: ${course.lessons.length} encontros por turma`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={courseEditorHref(course.id)}
                      className="inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium"
                    >
                      <SquarePen className="size-4" aria-hidden />
                      Editar aulas
                    </Link>
                    <Button
                      size="sm"
                      disabled={busy || !canWrite}
                      onClick={() => setCreatingFor(course)}
                    >
                      <Plus className="size-4" aria-hidden />
                      Nova turma
                    </Button>
                  </div>
                </div>
                {(byCourse.get(course.id) ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Este curso ainda não tem turma.</p>
                ) : (
                  (byCourse.get(course.id) ?? []).map(cohortCard)
                )}
              </article>
            ))
          )}
          {others.length > 0 ? (
            <article className="space-y-4 rounded-xl border bg-card p-5">
              <div>
                <h2 className="text-lg font-semibold">Outras turmas</h2>
                <p className="text-sm text-muted-foreground">
                  Turmas que não são de um dos cursos ao vivo desta lista, como as do roteiro
                  antigo.
                </p>
              </div>
              {others.map(cohortCard)}
            </article>
          ) : null}
        </section>
      )}
      {canWrite ? (
        <CourseFormDialog
          open={courseFormOpen}
          onClose={() => setCourseFormOpen(false)}
          editing={null}
          prefill={livePrefill}
          onSaved={(saved) => {
            setError(null)
            setNotice(
              'Curso ao vivo criado. Monte as aulas em Cursos: cada aula publicada vira um encontro da turma.',
            )
            setCreatedCourse(saved ?? null)
            setRevision((value) => value + 1)
          }}
        />
      ) : null}
      {creatingFor ? (
        <CohortCreateDialog
          key={creatingFor.id}
          course={creatingFor}
          currentUser={{ id: teacherId, name: teacherName }}
          staff={staff}
          onClose={() => setCreatingFor(null)}
          onChanged={() => setRevision((value) => value + 1)}
          onDone={(message) => {
            setCreatingFor(null)
            setError(null)
            setNotice(message)
            setCreatedCourse(null)
          }}
        />
      ) : null}
      {settingsFor ? (
        <CohortSettingsDialog
          key={settingsFor.id}
          cohort={settingsFor}
          currentUser={{ id: teacherId, name: teacherName }}
          staff={staff}
          onClose={() => setSettingsFor(null)}
          onSaved={(message) => {
            setSettingsFor(null)
            setNotice(message)
            setCreatedCourse(null)
            setRevision((value) => value + 1)
          }}
        />
      ) : null}
      {planFor ? (
        <ContentPlanDialog
          key={planFor.sessionId}
          sessionId={planFor.sessionId}
          title={planFor.title}
          canWrite={canWrite}
          onClose={() => setPlanFor(null)}
          onSaved={(message) => {
            setPlanFor(null)
            setNotice(message)
            setCreatedCourse(null)
            setRevision((value) => value + 1)
          }}
        />
      ) : null}
      {enrollmentsFor ? (
        <EnrollmentDialog
          cohort={enrollmentsFor}
          canWrite={canWrite}
          onClose={() => setEnrollmentsFor(null)}
        />
      ) : null}
    </div>
  )
}

/**
 * Turma nova de um curso ao vivo: um par início/fim por AULA PUBLICADA, no fuso da turma. Curso
 * sem aula publicada não tem encontro para marcar: o diálogo diz o que falta e leva ao editor.
 */
function CohortCreateDialog({
  course,
  currentUser,
  staff,
  onClose,
  onChanged,
  onDone,
}: {
  course: LiveCourseSummary
  currentUser: { id: string; name: string }
  staff: StaffDirectory
  onClose(): void
  onChanged(): void
  /** A turma saiu como o autor pediu: fecha o diálogo e mostra o recado na página. */
  onDone(message: string): void
}) {
  const words = SIGN_UP_WORDS[usePlatform()]
  const [zones] = useState(() => timeZoneOptions(Intl.DateTimeFormat().resolvedOptions().timeZone))
  // O fuso do computador só vira o padrão quando é um do Brasil: a turma é de crianças daqui,
  // e um computador em outro fuso marcaria os encontros fora de hora sem ninguém perceber.
  const [timeZone, setTimeZone] = useState(() => {
    const browser = Intl.DateTimeFormat().resolvedOptions().timeZone
    return LIVE_TIME_ZONES.some((zone) => zone.value === browser) ? browser : 'America/Sao_Paulo'
  })
  const formId = useId()
  const [teacherIds, setTeacherIds] = useState<string[]>(() =>
    currentUser.id ? [currentUser.id] : [],
  )
  const [deliveryMode, setDeliveryMode] = useState<LiveDeliveryMode>('online_live')
  const [recording, setRecording] = useState(false)
  const [retentionDays, setRetentionDays] = useState(String(DEFAULT_RETENTION_DAYS))
  const [selling, setSelling] = useState(false)
  const [price, setPrice] = useState(DEFAULT_OCCURRENCE_PRICE)
  const [groupPrice, setGroupPrice] = useState('')
  const [minimum, setMinimum] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<LiveCohort | null>(null)
  // Curso gravado marcado "pode ser usado em turma ao vivo": a equipe escolhe as aulas dos
  // encontros (a família recebe só essas). No curso ao vivo, cada aula publicada é um encontro.
  const recordedSource = course.cohortSource === 'recorded'
  const [pickedLessons, setPickedLessons] = useState<string[]>([])
  const encounterLessons = recordedSource
    ? course.lessons.filter((lesson) => pickedLessons.includes(lesson.id))
    : course.lessons
  // Qual dos dois botões do formulário mandou: o clique marca antes de o `submit` disparar.
  const openAfterCreate = useRef(false)

  if (course.lessons.length === 0)
    return (
      <Dialog
        open
        onClose={onClose}
        title={`Nova turma de ${course.title}`}
        className="max-w-lg"
        footer={
          <>
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
            <Link
              href={courseEditorHref(course.id)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
            >
              Abrir o curso no editor
            </Link>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <p role="status">Este curso ainda não tem aula publicada.</p>
          <p className="text-muted-foreground">
            Cada aula publicada vira um encontro da turma, com a data e a hora que você marca aqui.
            Monte e publique as aulas no editor do curso e volte para criar a turma.
          </p>
        </div>
      </Dialog>
    )

  async function submit(data: FormData) {
    const selection = teacherSelectionPayload(teacherIds, staff.users, {
      [currentUser.id]: currentUser.name,
    })
    if (!selection.ok) {
      setError(selection.error)
      return
    }
    if (encounterLessons.length === 0) {
      setError('Escolha ao menos uma aula para os encontros da turma.')
      return
    }
    if (encounterLessons.length > MAX_COHORT_ENCOUNTERS) {
      setError(`Uma turma tem até ${MAX_COHORT_ENCOUNTERS} encontros.`)
      return
    }
    const schedule = buildSchedule(
      encounterLessons.map((_, index) => ({
        start: String(data.get(`start-${index}`) ?? ''),
        end: String(data.get(`end-${index}`) ?? ''),
      })),
      timeZone,
    )
    if (!schedule.ok) {
      setError(schedule.error)
      return
    }
    const recordingPolicy =
      recording && deliveryMode !== 'onsite' ? recordingPolicyOf(retentionDays) : null
    if (recordingPolicy && !recordingPolicy.ok) {
      setError(recordingPolicy.error)
      return
    }
    const sale = saleOf(selling, price, groupPrice, minimum)
    if (!sale.ok) {
      setError(sale.error)
      return
    }
    // Corpo `LiveCreateCohort` SEM `courseId`: o curso vai na rota.
    const body: Omit<LiveCreateCohort, 'courseId'> = {
      title: String(data.get('title')),
      timeZone,
      deliveryMode,
      capacity: Number(data.get('capacity')),
      accessDays: Number(data.get('days')),
      teacherIds: selection.teacherIds,
      teacherNames: selection.teacherNames,
      // No curso gravado, cada encontro diz a aula (na ordem do curso).
      schedule: recordedSource
        ? schedule.schedule.map((item, index) => ({
            ...item,
            lessonId: encounterLessons[index]!.id,
          }))
        : schedule.schedule,
      ...(recordingPolicy ? { recordingPolicy: recordingPolicy.policy } : {}),
      ...(sale.sale ? { sale: sale.sale } : {}),
    }
    setBusy(true)
    setError(null)
    let cohort: LiveCohort
    try {
      const result = await liveRequest<{ cohort: LiveCohort }>(
        `/api/admin/live/courses/${course.id}/cohorts`,
        body,
      )
      cohort = result.cohort
      onChanged()
    } catch (cause) {
      setError(errorMessage(cause, 'Não foi possível criar a turma. Tente de novo.'))
      setBusy(false)
      return
    }
    setBusy(false)
    if (openAfterCreate.current) await openEnrollments(cohort)
    else
      onDone(
        `Turma ${cohort.title} salva como rascunho. ${words.People} só se inscrevem depois de Abrir inscrições.`,
      )
  }
  /** O MESMO PATCH do "Abrir inscrições" da turma, encadeado depois da criação. */
  async function openEnrollments(cohort: LiveCohort) {
    setBusy(true)
    setError(null)
    try {
      await liveRequest(`/api/admin/live/cohorts/${cohort.id}`, { status: 'open' }, 'PATCH')
      onChanged()
      onDone(
        `Inscrições abertas na turma ${cohort.title}. ${words.People} encontram a oficina ${words.area}.`,
      )
    } catch (cause) {
      // A turma JÁ existe: o diálogo passa a falar dela, com a chance de tentar abrir de novo.
      setCreated(cohort)
      setError(errorMessage(cause, 'Não foi possível abrir as inscrições.'))
    } finally {
      setBusy(false)
    }
  }
  if (created)
    return (
      <Dialog
        open
        onClose={onClose}
        title="Turma salva como rascunho"
        className="max-w-lg"
        footer={
          <>
            <Button variant="outline" disabled={busy} onClick={onClose}>
              Deixar como rascunho
            </Button>
            <Button disabled={busy} onClick={() => void openEnrollments(created)}>
              {busy ? 'Abrindo…' : 'Tentar abrir as inscrições de novo'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm">
          <p role="status">
            A turma {created.title} foi criada com um encontro para cada aula publicada do curso,
            mas as inscrições não abriram e ela ficou como rascunho.
          </p>
          {error ? (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          ) : null}
          <p className="text-muted-foreground">
            Você pode tentar de novo agora ou depois, pelo botão Abrir inscrições da turma.
          </p>
        </div>
      </Dialog>
    )
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Nova turma de ${course.title}`}
      description="Uma data e hora para cada aula publicada, no fuso da turma. O prazo de acesso conta a partir de cada encontro."
      className="max-w-2xl"
      footer={
        <>
          <Button variant="outline" type="button" disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="outline"
            disabled={busy}
            onClick={() => {
              openAfterCreate.current = false
            }}
          >
            Salvar como rascunho
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={busy}
            onClick={() => {
              openAfterCreate.current = true
            }}
          >
            {busy ? 'Salvando…' : 'Salvar e abrir inscrições'}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void submit(new FormData(event.currentTarget))
        }}
      >
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
          >
            {error}
          </p>
        ) : null}
        <label className={field}>
          Nome da turma
          <Input name="title" required maxLength={160} />
        </label>
        <label className={field}>
          Fuso da turma
          <select
            name="timeZone"
            className="min-h-10 rounded-lg border bg-background p-2"
            value={timeZone}
            disabled={busy}
            onChange={(event) => setTimeZone(event.target.value)}
          >
            {zones.map((zone) => (
              <option key={zone.value} value={zone.value}>
                {zone.label}
              </option>
            ))}
          </select>
          <span className="text-xs font-normal text-muted-foreground">
            As datas abaixo são lidas neste fuso.
          </span>
        </label>
        <label className={field}>
          Formato
          <select
            name="deliveryMode"
            className="min-h-10 rounded-lg border bg-background p-2"
            value={deliveryMode}
            disabled={busy}
            onChange={(event) => setDeliveryMode(event.target.value as LiveDeliveryMode)}
          >
            {LIVE_DELIVERY_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {LIVE_DELIVERY_MODE_LABELS[mode]}
              </option>
            ))}
          </select>
          <span className="text-xs font-normal text-muted-foreground">
            {deliveryMode === 'onsite'
              ? 'Presencial não tem transmissão, câmera, microfone nem gravação. O encontro começa sem a verificação da transmissão.'
              : 'Online ao vivo usa a transmissão da sala da oficina.'}
          </span>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={field}>
            Vagas (até {LIVE_CAPACITY_LIMITS[deliveryMode]})
            <Input
              key={deliveryMode}
              name="capacity"
              type="number"
              min={1}
              max={LIVE_CAPACITY_LIMITS[deliveryMode]}
              defaultValue={LIVE_CAPACITY_LIMITS[deliveryMode]}
              required
            />
          </label>
          <label className={field}>
            Dias de acesso por encontro
            <Input name="days" type="number" min={1} max={366} defaultValue={30} required />
          </label>
        </div>
        <TeacherPicker
          value={teacherIds}
          onChange={setTeacherIds}
          staff={staff}
          currentUserId={currentUser.id}
          disabled={busy}
        />
        {deliveryMode === 'onsite' ? null : (
          <RecordingPolicyFields
            enabled={recording}
            days={retentionDays}
            disabled={busy}
            onEnabled={setRecording}
            onDays={setRetentionDays}
          />
        )}
        <SaleFields
          enabled={selling}
          price={price}
          disabled={busy}
          onEnabled={setSelling}
          onPrice={setPrice}
          groupPrice={groupPrice}
          onGroupPrice={setGroupPrice}
          minimum={minimum}
          onMinimum={setMinimum}
        />
        {recordedSource ? (
          <fieldset className="space-y-2 rounded-lg border p-3" disabled={busy}>
            <legend className="px-2 text-sm font-medium">Aulas dos encontros</legend>
            <p className="text-xs text-muted-foreground">
              Este curso é gravado. Escolha as aulas que viram encontros, até{' '}
              {MAX_COHORT_ENCOUNTERS}. A família da turma recebe só essas aulas, não o curso
              inteiro.
            </p>
            {course.lessons.map((lesson) => (
              <label key={lesson.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="encounter-lesson"
                  data-encounter-lesson
                  value={lesson.id}
                  checked={pickedLessons.includes(lesson.id)}
                  onChange={(event) =>
                    setPickedLessons((current) =>
                      event.target.checked
                        ? [...current, lesson.id]
                        : current.filter((id) => id !== lesson.id),
                    )
                  }
                  className="size-4"
                />
                {lesson.title}
              </label>
            ))}
          </fieldset>
        ) : null}
        {encounterLessons.map((lesson, index) => (
          <fieldset
            key={lesson.id}
            className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2"
            disabled={busy}
          >
            <legend className="px-2 text-sm font-medium">
              Encontro {index + 1}: {lesson.title}
            </legend>
            <label className={field}>
              Início
              <Input name={`start-${index}`} type="datetime-local" required />
            </label>
            <label className={field}>
              Fim da chamada
              <Input name={`end-${index}`} type="datetime-local" required />
            </label>
          </fieldset>
        ))}
      </form>
    </Dialog>
  )
}

const DEFAULT_RETENTION_DAYS = 30
/** O teto de encontros de uma turma (o members confere de novo). */
const MAX_COHORT_ENCOUNTERS = 24

/** A política que a tela manda, conferida pela régua do Core antes de sair. */
function recordingPolicyOf(
  days: string,
): { ok: true; policy: LiveRecordingPolicy } | { ok: false; error: string } {
  const policy = { purpose: 'cohort_replay', retentionDays: Number(days) } as const
  const issue = liveRecordingPolicyIssue(policy)
  return issue ? { ok: false, error: issue } : { ok: true, policy }
}

/**
 * Gravação dos encontros online (proposta Família, Etapa 4): desligada por padrão. Ligada, a turma
 * só grava com a autorização de cada família, no prazo escolhido aqui; quem confere é o members.
 */
function RecordingPolicyFields({
  enabled,
  days,
  disabled,
  onEnabled,
  onDays,
  note,
}: {
  enabled: boolean
  days: string
  disabled: boolean
  onEnabled(value: boolean): void
  onDays(value: string): void
  note?: string
}) {
  return (
    <fieldset className="min-w-0 space-y-3 rounded-lg border p-3" disabled={disabled}>
      <legend className="px-2 text-sm font-medium">Gravação dos encontros</legend>
      <label className="flex min-h-10 items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={enabled}
          data-recording-toggle
          onChange={(event) => onEnabled(event.target.checked)}
        />
        Gravar os encontros
      </label>
      {enabled ? (
        <>
          <p className="text-sm">Finalidade: {LIVE_RECORDING_PURPOSE_LABELS.cohort_replay}</p>
          <label className={field}>
            Dias que a gravação fica guardada
            <Input
              name="recordingDays"
              type="number"
              min={LIVE_RECORDING_RETENTION_DAYS_MIN}
              max={LIVE_RECORDING_RETENTION_DAYS_MAX}
              value={days}
              onChange={(event) => onDays(event.target.value)}
              required
            />
          </label>
          <p className="text-xs text-muted-foreground">
            Cada família autoriza no Família. Enquanto faltar uma autorização, os encontros não são
            gravados.
          </p>
        </>
      ) : (
        <p className="text-xs text-muted-foreground">Sem gravação: ninguém revê os encontros.</p>
      )}
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </fieldset>
  )
}

function CohortSettingsDialog({
  cohort,
  currentUser,
  staff,
  onClose,
  onSaved,
}: {
  cohort: LiveCohort
  currentUser: { id: string; name: string }
  staff: StaffDirectory
  onClose(): void
  onSaved(message: string): void
}) {
  const words = SIGN_UP_WORDS[usePlatform()]
  const formId = useId()
  const [status, setStatus] = useState<LiveCohort['status']>(cohort.status)
  const [teacherIds, setTeacherIds] = useState<string[]>(() => [...cohort.teacherIds])
  const [scopes, setScopes] = useState<Record<string, LiveEducatorScope>>(() => ({
    ...(cohort.educatorScopes ?? {}),
  }))
  const onsite = liveDeliveryModeOf(cohort) === 'onsite'
  const currentPolicy = liveRecordingPolicyOf(cohort)
  const [recording, setRecording] = useState(currentPolicy !== null)
  const [selling, setSelling] = useState(Boolean(cohort.sale))
  const [price, setPrice] = useState(
    cohort.sale ? priceText(cohort.sale.occurrencePriceCents) : DEFAULT_OCCURRENCE_PRICE,
  )
  const [groupPrice, setGroupPrice] = useState(
    cohort.sale?.groupOccurrencePriceCents ? priceText(cohort.sale.groupOccurrencePriceCents) : '',
  )
  const [minimum, setMinimum] = useState(
    cohort.sale?.minimumPaidSeats ? String(cohort.sale.minimumPaidSeats) : '',
  )
  const [retentionDays, setRetentionDays] = useState(
    String(currentPolicy?.retentionDays ?? DEFAULT_RETENTION_DAYS),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  const archived = cohort.status === 'archived'
  async function save() {
    const selection = teacherSelectionPayload(teacherIds, staff.users, {
      [currentUser.id]: currentUser.name,
      ...cohort.teacherNames,
    })
    if (!selection.ok) {
      setError(selection.error)
      return
    }
    // Presencial não grava: a tela nem mexe no campo (o members recusaria a política).
    let recordingPolicy: LiveRecordingPolicy | null | undefined
    if (!onsite) {
      const policy = recording ? recordingPolicyOf(retentionDays) : null
      if (policy && !policy.ok) {
        setError(policy.error)
        return
      }
      recordingPolicy = policy ? policy.policy : null
    }
    const sale = saleOf(selling, price, groupPrice, minimum)
    if (!sale.ok) {
      setError(sale.error)
      return
    }
    const body = cohortPatch(cohort, {
      status,
      selection,
      recordingPolicy,
      educatorScopes: scopes,
      sale: sale.sale,
    })
    if (!body) {
      onClose()
      return
    }
    const send = async () => {
      setBusy(true)
      setError(null)
      try {
        await liveRequest(`/api/admin/live/cohorts/${cohort.id}`, body, 'PATCH')
        onSaved('Turma atualizada.')
      } catch (cause) {
        setError(errorMessage(cause, 'Não foi possível salvar a turma. Tente de novo.'))
      } finally {
        setBusy(false)
      }
    }
    if (body.status === 'archived')
      confirm({
        title: 'Arquivar esta turma?',
        message:
          'A turma vira histórico e não pode ser reaberta. Para outra rodada, crie uma turma nova.',
        confirmText: 'Arquivar turma',
        confirmVariant: 'destructive',
        onConfirm: send,
      })
    else await send()
  }
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Editar turma ${cohort.title}`}
      className="max-w-xl"
      footer={
        <>
          <Button variant="outline" type="button" disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar turma'}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
          >
            {error}
          </p>
        ) : null}
        <label className={field}>
          Situação
          <select
            className="min-h-10 rounded-lg border bg-background p-2"
            value={status}
            disabled={archived || busy}
            onChange={(event) => setStatus(event.target.value as LiveCohort['status'])}
          >
            <option value="draft">Rascunho ({words.people} ainda não veem)</option>
            <option value="open">Inscrições abertas</option>
            <option value="closed">Inscrições encerradas</option>
            <option value="archived">Histórico (arquivada)</option>
          </select>
          {archived ? (
            <span className="text-xs font-normal text-muted-foreground">
              Turma arquivada: o histórico não pode ser reaberto.
            </span>
          ) : null}
        </label>
        <TeacherPicker
          value={teacherIds}
          onChange={setTeacherIds}
          staff={staff}
          currentUserId={currentUser.id}
          disabled={busy}
        />
        <EducatorScopesFields
          teacherIds={teacherIds}
          names={{
            ...cohort.teacherNames,
            [currentUser.id]: currentUser.name,
            ...Object.fromEntries(staff.users.map((user) => [user.id, teacherDisplayName(user)])),
          }}
          value={scopes}
          onChange={setScopes}
          disabled={busy || archived}
        />
        {onsite ? null : (
          <RecordingPolicyFields
            enabled={recording}
            days={retentionDays}
            disabled={busy || archived}
            onEnabled={setRecording}
            onDays={setRetentionDays}
            note="Mudar o prazo ou ligar a gravação pede de novo a autorização de todas as famílias: até elas autorizarem, os encontros não são gravados."
          />
        )}
        <SaleFields
          enabled={selling}
          price={price}
          disabled={busy || archived}
          onEnabled={setSelling}
          onPrice={setPrice}
          groupPrice={groupPrice}
          onGroupPrice={setGroupPrice}
          minimum={minimum}
          onMinimum={setMinimum}
        />
        <GroupSlotsPanel cohort={cohort} disabled={busy || archived} onDone={onSaved} />
        {formationStatusText(cohort) ? (
          <p className="text-sm font-medium" data-formation-status>
            {formationStatusText(cohort)}
          </p>
        ) : null}
      </form>
      {confirmDialog}
    </Dialog>
  )
}

function EnrollmentDialog({
  cohort,
  canWrite,
  onClose,
}: {
  cohort: LiveCohort
  canWrite: boolean
  onClose(): void
}) {
  const words = SIGN_UP_WORDS[usePlatform()]
  const [enrollments, setEnrollments] = useState<LiveEnrollment[]>([])
  const [families, setFamilies] = useState<Record<string, FamilyAccount>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [version, setVersion] = useState(0)
  const [assigning, setAssigning] = useState<LiveEnrollment | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  // biome-ignore lint/correctness/useExhaustiveDependencies: Enrollment mutations invalidate the participant list.
  useEffect(() => {
    const controller = new AbortController()
    liveRequest<LiveEnrollment[] | { enrollments: LiveEnrollment[] }>(
      `/api/admin/live/cohorts/${cohort.id}/enrollments`,
      undefined,
      'GET',
      controller.signal,
    )
      .then(async (result) => {
        const list = Array.isArray(result) ? result : result.enrollments
        setEnrollments(list)
        setLoaded(true)
        const ids = [...new Set(list.map((item) => item.accountId))].slice(0, 100)
        if (!ids.length) return
        // A família é complemento: sem ela, a lista continua com o nome da criança.
        const accounts = await liveRequest<{ accounts: FamilyAccount[] }>(
          '/api/admin/accounts/batch',
          { ids },
          'POST',
          controller.signal,
        ).catch(() => null)
        if (accounts && !controller.signal.aborted)
          setFamilies(Object.fromEntries(accounts.accounts.map((account) => [account.id, account])))
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.message)
      })
    return () => controller.abort()
  }, [cohort.id, version])
  async function mutate(path: string, body: unknown) {
    setBusy(true)
    setError(null)
    try {
      await liveRequest(path, body)
      setVersion((value) => value + 1)
      return true
    } catch (cause) {
      setError(errorMessage(cause, 'Não deu para salvar. Tente de novo.'))
      return false
    } finally {
      setBusy(false)
    }
  }
  const active = enrollments.filter((item) => item.status === 'active').length
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Inscrições · ${cohort.title}`}
      description={`${active} de ${cohort.capacity} vagas ocupadas · ${COHORT_STATUS_LABEL[cohort.status]}`}
      className="max-w-3xl"
    >
      <div className="space-y-4">
        {cohort.status === 'draft' ? (
          <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
            A turma ainda é um rascunho: {words.people} só conseguem se inscrever depois de Abrir
            inscrições. A equipe pode inscrever {words.learners} por aqui desde já.
          </p>
        ) : null}
        {canWrite ? null : <ReadOnlyNotice />}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {!loaded && !error ? (
          <p role="status" className="text-sm text-muted-foreground">
            Carregando as inscrições…
          </p>
        ) : null}
        {loaded && enrollments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Esta turma ainda não tem inscrição.</p>
        ) : null}
        <ul className="space-y-2">
          {enrollments.map((item) => {
            const family = familyLabel(families[item.accountId])
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium">
                    {item.learnerName || 'Aguardando perfil'}{' '}
                    <span className="font-normal text-muted-foreground">
                      ·{' '}
                      {item.status === 'revoked'
                        ? 'Inscrição tirada'
                        : item.status === 'held'
                          ? 'Reservada na compra, aguardando o pagamento'
                          : item.status === 'released'
                            ? 'Reserva da compra não concluída'
                            : item.learnerId
                              ? 'Inscrição ativa'
                              : 'Vaga reservada'}
                    </span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Família: {family ?? 'responsável não encontrado agora'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.status === 'active' && !item.learnerId ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy || !canWrite}
                      onClick={() => setAssigning(item)}
                    >
                      Vincular criança
                    </Button>
                  ) : null}
                  {item.status === 'active' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy || !canWrite}
                      onClick={() =>
                        confirm({
                          title: item.learnerName
                            ? `Tirar a inscrição de ${item.learnerName}?`
                            : 'Tirar esta vaga reservada?',
                          message: item.learnerName
                            ? `${item.learnerName} perde o acesso a esta turma. Os outros acessos ${words.account} continuam.`
                            : `A vaga reservada volta a ficar livre. Os outros acessos ${words.account} continuam.`,
                          confirmText: 'Tirar a inscrição',
                          confirmVariant: 'destructive',
                          onConfirm: async () => {
                            await mutate(`/api/admin/live/enrollments/${item.id}/revoke`, {})
                          },
                        })
                      }
                    >
                      Tirar a inscrição
                    </Button>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
        {canWrite ? (
          assigning ? (
            <div className="space-y-3 rounded-lg border p-3">
              <p className="font-medium">Vincular a vaga de {assigning.learnerName}</p>
              {families[assigning.accountId] ? (
                <p className="text-sm text-muted-foreground">
                  Família: {familyLabel(families[assigning.accountId])}
                </p>
              ) : null}
              <EnrollmentPicker
                audience={cohort.course?.audience}
                key={`${assigning.id}:${families[assigning.accountId]?.email ?? ''}`}
                busy={busy}
                accountId={assigning.accountId}
                accountEmail={families[assigning.accountId]?.email}
                onEnroll={async (value) => {
                  if (!value.learnerId) {
                    setError('Escolha um perfil de criança para vincular a reserva.')
                    return false
                  }
                  const success = await mutate(
                    `/api/admin/live/enrollments/${assigning.id}/assign`,
                    { learnerId: value.learnerId },
                  )
                  if (success) setAssigning(null)
                  return success
                }}
              />
              <Button variant="outline" onClick={() => setAssigning(null)}>
                Cancelar vínculo
              </Button>
            </div>
          ) : (
            <EnrollmentPicker
              audience={cohort.course?.audience}
              busy={busy}
              onEnroll={(value) =>
                mutate(`/api/admin/live/cohorts/${cohort.id}/enrollments`, value)
              }
            />
          )
        ) : null}
      </div>
      {confirmDialog}
    </Dialog>
  )
}
