'use client'

import { defaultCourseDestination } from '@sistemazero/core/course/distribution'
import {
  type CreatorJourneyCurriculum,
  CreatorJourneyCurriculumSchema,
} from '@sistemazero/core/journey'
import { Card } from '@sistemazero/ui/card'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { JornadaTabs } from '@/components/admin/section-tabs'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import { type CreatorJourneyTab, creatorJourneyPath } from '@/lib/creator-journey-path'
import { loadAllPages } from '@/lib/load-all-pages'
import type { CourseView, Paginated } from '@/lib/types'
import { AdultJourneyEditor } from '../jornada-adulta/journey-editor'
import { KidsJourneyEditor } from '../jornada-kids/journey-editor'

const TABS: { id: CreatorJourneyTab; label: string }[] = [
  { id: 'editar', label: 'Editar e publicar' },
  { id: 'familia', label: 'Regras do Família' },
  { id: 'previas', label: 'Prévias' },
]

/** Os três apps que leem a mesma revisão da Jornada. */
const DESTINATIONS = [
  { id: 'kids', name: 'Kids', who: 'As crianças estudam no app Kids.' },
  { id: 'familia', name: 'Família', who: 'Os adultos estudam no app Família.' },
  {
    id: 'escola',
    name: 'Escola',
    who: 'Em preparação: o app Escola e a licença escolar ainda não estão disponíveis.',
  },
] as const
type Destination = (typeof DESTINATIONS)[number]['id']

/**
 * Jornada única (J6): o editor único da Jornada do Criador, independente da lente Kids/Família.
 * Uma edição e uma publicação; as prévias mostram a mesma revisão em cada app, sem gravar
 * progresso, XP, certificado nem direito de ninguém.
 */
export function CreatorJourneyWorkspace({
  initialTab,
  initialPreparation,
}: {
  initialTab: CreatorJourneyTab
  initialPreparation?: unknown
}) {
  const router = useRouter()
  const [tab, setTab] = useState<CreatorJourneyTab>(initialTab)
  // As prévias carregam na primeira visita e depois ficam montadas.
  const [visited, setVisited] = useState<Record<CreatorJourneyTab, boolean>>({
    editar: true,
    familia: true,
    previas: initialTab === 'previas',
  })
  const choose = (next: CreatorJourneyTab) => {
    setTab(next)
    setVisited((current) => ({ ...current, [next]: true }))
    // A preparação aberta segue no endereço; a aba entra nele para voltar ao mesmo lugar.
    const params = new URLSearchParams(window.location.search)
    router.replace(
      creatorJourneyPath(
        {
          preparacao: params.get('preparacao') ?? undefined,
          posto: params.get('posto') ?? undefined,
        },
        next,
      ),
      { scroll: false },
    )
  }
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Jornada do Criador"
        description="Uma só Jornada para o Kids, o Família e o Escola. Você edita e publica uma vez; cada app mostra a mesma revisão do seu jeito, e cada pessoa tem o seu progresso."
      />
      <JornadaTabs />
      <section aria-labelledby="jornada-destinos" className="space-y-2">
        <h2 id="jornada-destinos" className="text-sm font-semibold">
          Quem recebe esta revisão
        </h2>
        <ul className="grid gap-2 sm:grid-cols-3">
          {DESTINATIONS.map((destination) => (
            <li key={destination.id} className="rounded-2xl border px-4 py-3 text-sm">
              <p className="font-semibold">{destination.name}</p>
              <p className="text-muted-foreground">{destination.who}</p>
            </li>
          ))}
        </ul>
      </section>
      <div role="tablist" aria-label="Jornada do Criador" className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`jornada-aba-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`jornada-painel-${item.id}`}
            onClick={() => choose(item.id)}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm font-medium',
              tab === item.id
                ? 'border-primary bg-primary/10 text-foreground'
                : 'text-muted-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {/* As abas ficam montadas: trocar de aba não perde o rascunho, o motivo nem a comparação. */}
      <div
        role="tabpanel"
        id="jornada-painel-editar"
        aria-labelledby="jornada-aba-editar"
        hidden={tab !== 'editar'}
      >
        <KidsJourneyEditor embedded initialPreparation={initialPreparation} />
      </div>
      <div
        role="tabpanel"
        id="jornada-painel-familia"
        aria-labelledby="jornada-aba-familia"
        hidden={tab !== 'familia'}
      >
        <AdultJourneyEditor embedded />
      </div>
      <div
        role="tabpanel"
        id="jornada-painel-previas"
        aria-labelledby="jornada-aba-previas"
        hidden={tab !== 'previas'}
      >
        {visited.previas ? <CreatorJourneyPreviews /> : null}
      </div>
    </div>
  )
}

interface PreviewCourse {
  id: string
  title: string
  status: string
  audience?: CourseView['audience']
  learner?: CourseView['learner']
  origin?: CourseView['origin']
  destination?: CourseView['destination']
}

/** O curso aparece neste app? A regra do servidor (`courseServesSession`) para quem estuda nele. */
function servedIn(course: PreviewCourse | undefined, destination: Destination): boolean {
  if (!course) return false
  // Curso sem distribuição conhecida (Members antigo): o servidor não restringe.
  if (!course.origin || course.origin === 'shared_journey') return true
  if (course.origin === 'journey_copy') return destination === 'familia'
  const target =
    course.destination ??
    defaultCourseDestination({
      audience: course.audience === 'kids' ? 'kids' : 'adult',
      learner: course.learner,
    })
  return target === destination
}

function CreatorJourneyPreviews() {
  const [destination, setDestination] = useState<Destination>('kids')
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error' }
    | { status: 'empty' }
    | {
        status: 'ready'
        curriculum: CreatorJourneyCurriculum
        courses: Map<string, PreviewCourse>
      }
  >({ status: 'loading' })
  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const [record, courses] = await Promise.all([
        apiGet<{ policy?: { curriculum?: unknown } }>('/api/members/journey/kids'),
        loadAllPages((offset, limit) =>
          apiGet<Paginated<CourseView>>(`/api/members/courses?limit=${limit}&offset=${offset}`),
        ),
      ])
      const parsed = CreatorJourneyCurriculumSchema.safeParse(record.policy?.curriculum)
      if (!parsed.success) {
        setState({ status: 'empty' })
        return
      }
      setState({
        status: 'ready',
        curriculum: parsed.data,
        courses: new Map(courses.map((course) => [course.id.toLowerCase(), course])),
      })
    } catch {
      setState({ status: 'error' })
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  const current = DESTINATIONS.find((item) => item.id === destination)!
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Prévia do app" className="flex flex-wrap gap-2">
        {DESTINATIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={destination === item.id}
            onClick={() => setDestination(item.id)}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm font-medium',
              destination === item.id
                ? 'border-primary bg-primary/10 text-foreground'
                : 'text-muted-foreground',
            )}
          >
            Prévia {item.name}
          </button>
        ))}
      </div>
      <Card className="space-y-1 p-4 text-sm">
        <p className="font-semibold">Como a versão publicada aparece no {current.name}</p>
        <p className="text-muted-foreground">
          {destination === 'escola'
            ? 'Em preparação: é assim que a Jornada do professor vai aparecer. O app Escola e a licença escolar ainda não estão disponíveis.'
            : current.who}{' '}
          A prévia não grava progresso, XP, certificado nem direito de ninguém.
        </p>
      </Card>
      {state.status === 'loading' ? (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando a prévia…
        </p>
      ) : state.status === 'error' ? (
        <LoadError what="a prévia da Jornada" onRetry={() => void load()} />
      ) : state.status === 'empty' ? (
        <Card className="p-4 text-sm">
          A Jornada publicada ainda não tem currículo. Publique o currículo na aba Editar e publicar
          para ver as prévias.
        </Card>
      ) : (
        <CurriculumPreview
          curriculum={state.curriculum}
          courses={state.courses}
          destination={destination}
        />
      )}
    </div>
  )
}

function CoursePreviewItem({
  label,
  courseId,
  courses,
  destination,
}: {
  label: string
  courseId: string
  courses: Map<string, PreviewCourse>
  destination: Destination
}) {
  const course = courses.get(courseId.toLowerCase())
  const served = servedIn(course, destination)
  const state = !course
    ? 'Curso não encontrado'
    : !served
      ? 'Fora deste app'
      : course.status !== 'published'
        ? 'Ainda não publicado'
        : 'Aparece'
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-2 py-1.5 text-sm">
      <span>
        <span className="text-muted-foreground">{label}: </span>
        {course?.title ?? 'Curso fora da lista'}
      </span>
      <span
        className={cn(
          'rounded-full px-2 py-0.5 text-xs font-medium',
          state === 'Aparece'
            ? 'bg-success/15 text-success-foreground'
            : 'bg-muted text-foreground',
        )}
      >
        {state}
      </span>
    </li>
  )
}

function CurriculumPreview({
  curriculum,
  courses,
  destination,
}: {
  curriculum: CreatorJourneyCurriculum
  courses: Map<string, PreviewCourse>
  destination: Destination
}) {
  const item = (label: string, courseId: string) => (
    <CoursePreviewItem
      key={`${label}:${courseId}`}
      label={label}
      courseId={courseId}
      courses={courses}
      destination={destination}
    />
  )
  return (
    <div className="space-y-4">
      {curriculum.stages.map((stage) => (
        <Card key={stage.level} className="space-y-2 p-4">
          <h3 className="font-semibold">{stage.title}</h3>
          <ul className="divide-y">
            {item('Base 2D', stage.base2dCourseId)}
            {item('Base 3D', stage.base3dCourseId)}
            {item('Missão', stage.missionCourseId)}
            {stage.powers.flatMap((power) =>
              power.courseIds.map((courseId) => item(`Poder: ${power.title}`, courseId)),
            )}
            {stage.extras.map((extra) => item(`Extra: ${extra.title}`, extra.courseId))}
          </ul>
        </Card>
      ))}
      {curriculum.masteries.map((mastery) => (
        <Card key={mastery.id} className="space-y-2 p-4">
          <h3 className="font-semibold">Maestria: {mastery.title}</h3>
          <ul className="divide-y">
            {mastery.levels.flatMap((level) => [
              ...level.nucleusCourseIds.map((courseId) => item(`${level.title}, núcleo`, courseId)),
              ...(level.projectCourseId
                ? [item(`${level.title}, projeto`, level.projectCourseId)]
                : []),
              ...level.workshops.flatMap((workshop) =>
                workshop.courseIds.map((courseId) =>
                  item(`${level.title}, ${workshop.title}`, courseId),
                ),
              ),
            ])}
          </ul>
        </Card>
      ))}
    </div>
  )
}
