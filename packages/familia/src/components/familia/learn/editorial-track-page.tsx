import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { MapIcon } from 'lucide-react'
import { notFound } from 'next/navigation'
import { CatalogCourseCard } from '@/components/community/catalog-course-card'
import { BackLink, PageBand, PageBody } from '@/components/community/page'
import { lockedCourseLink } from '@/lib/continuity'
import { isCourseDone } from '@/lib/course-levels'
import { editorialShelves, type LearnCourse } from '@/lib/learn-shelves'
import { listCatalog, listMyCourses, listPublishedTracksReadonly } from '@/server/members'

/**
 * Uma trilha editorial por dentro (proposta Família, "Uma trilha por dentro": "Objetivo, público,
 * autoria, sequência sugerida e cursos do acervo que também fazem parte dela. Sem laudo para
 * entrar. Dá para começar pela unidade que interessa."). Os cursos são os MESMOS do catálogo, com
 * o acesso e o progresso de cada um; a ordem é só sugestão. Trilha arquivada, inexistente ou sem
 * curso que esta pessoa possa ver = 404.
 */
export async function EditorialTrackPage({ trackId }: { trackId: string }) {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  const [catalog, tracks] = await Promise.all([
    listCatalog().catch(() => null),
    listPublishedTracksReadonly().catch(() => null),
  ])
  if (catalog?.status !== 200 || tracks === null)
    return (
      <>
        <PageBand back={{ href: '/aprender', label: 'Voltar para Aprender' }} title="Trilha" />
        <PageBody>
          <p role="status" className="sz-card p-6 text-muted-foreground">
            Trilha indisponível agora. Tente novamente mais tarde.
          </p>
        </PageBody>
      </>
    )
  const track = tracks.find((item) => item.id === trackId)
  if (!track) notFound()
  if (collection.body?.viewMode === 'content_preview') {
    const ids = new Set(track.courses.map((course) => course.courseId))
    return (
      <CourseCollectionPreview
        courses={collection.body.courses.filter((course) => ids.has(course.courseId))}
        skin="adult"
      />
    )
  }
  const mine = requireStudyCourses(collection.body)
  const progressBySlug = new Map(mine.map((course) => [course.courseSlug, course.progress]))
  const courses: LearnCourse[] = (catalog.body?.courses ?? []).map((course) => ({
    ...course,
    progress: progressBySlug.get(course.courseSlug) ?? null,
    continueLessonId:
      mine.find((item) => item.courseId === course.courseId)?.continueLessonId ?? null,
  }))
  const [shelf] = editorialShelves([track], courses)
  if (!shelf) notFound()
  const done = shelf.courses.filter((course) => course.hasAccess && isCourseDone(course)).length
  const total = shelf.courses.length

  return (
    <>
      <section className="sz-band">
        <div className="sz-page flex flex-col gap-4 pt-7 pb-9 md:pb-11">
          <BackLink href="/aprender" label="Voltar para Aprender" />
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div className="flex min-w-0 flex-[1_1_28rem] flex-col gap-2.5">
              <span className="sz-chip sz-chip-escuro self-start">
                <MapIcon aria-hidden />
                Trilha
              </span>
              <h1 className="sz-h1">{shelf.name}</h1>
              <p className="sz-lead">{shelf.objective}</p>
            </div>
            <div className="sz-card-sm flex w-full flex-col gap-1.5 p-5 md:w-[19rem] md:flex-none">
              <strong>Cursos concluídos</strong>
              <span className="text-muted-foreground">
                {done} de {total}
              </span>
            </div>
          </div>
        </div>
      </section>
      <PageBody>
        <section aria-labelledby="sequencia" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="sequencia" className="sz-h2">
              Sequência sugerida
            </h2>
            <p className="text-muted-foreground">
              Dá para começar pelo curso que interessa. A ordem é uma sugestão, sem calendário.
            </p>
          </div>
          <ol className="grid gap-6 lg:grid-cols-2">
            {shelf.courses.map((course, index) => (
              <li key={course.courseId} className="flex flex-col gap-2">
                <span className="sz-kicker">Curso {index + 1}</span>
                <CatalogCourseCard
                  course={course}
                  progress={course.progress}
                  locked={lockedCourseLink(course)}
                />
              </li>
            ))}
          </ol>
        </section>
      </PageBody>
    </>
  )
}
