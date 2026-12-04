import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { BookOpen } from 'lucide-react'
import Link from 'next/link'
import { CourseCatalogClient } from '@/components/community/course-catalog-client'
import { TrackCard } from '@/components/community/courses/track-card'
import { PageBand, PageBody } from '@/components/community/page'
import { summarizeTrack, TRACKS } from '@/lib/course-levels'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { CourseProgress } from '@/lib/types'
import { listCatalog, listMyCourses } from '@/server/members'

export const dynamic = 'force-dynamic'

/**
 * Aprender (proposta Família, 03/12/2026): as trilhas que têm curso publicado e "Todos os cursos".
 * Dá para seguir uma trilha ou abrir direto qualquer curso. A Jornada do Criador mora em Criar jogos.
 * O catálogo traz o acesso, o nível, o eixo e os marcos; Meus cursos traz as aulas feitas da
 * barra. Sem acesso → a página de vendas (`metadata.salesPageUrl`, senão a oferta de continuidade
 * da Comunidade, `lockedCourseLink`).
 */
export default async function CatalogPage() {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const nativeCourses = requireStudyCourses(collection.body)
  const catalog = await listCatalog()
  const courses = catalog.status === 200 ? (catalog.body?.courses ?? []) : []
  const myCourses = nativeCourses
  const progressBySlug: Record<string, CourseProgress> = Object.fromEntries(
    myCourses.map((course) => [course.courseSlug, course.progress]),
  )
  const withProgress = courses.map((course) => ({
    ...course,
    progress: progressBySlug[course.courseSlug] ?? null,
  }))
  const tracks = TRACKS.map((track) => summarizeTrack(withProgress, track)).filter(
    (summary) => summary.courses.length > 0,
  )

  // O botão amarelo vai para a trilha em que a pessoa está (a primeira com nível em andamento).
  const primaryTrack = tracks.find((summary) =>
    summary.levels.some((level) => level.state === 'current'),
  )?.track

  return (
    <>
      <PageBand
        title="Aprender"
        lead="Siga uma trilha ou abra direto o curso que interessa. Cada pessoa avança no próprio ritmo."
        actions={
          <Link href={FAMILIA_ROUTES.certificados} prefetch={false} className="sz-btn-outline">
            Meus certificados
          </Link>
        }
      >
        {tracks.length > 0 ? (
          <section aria-labelledby="trilhas" className="mt-6 flex flex-col gap-5">
            <h2 id="trilhas" className="sz-h3">
              Trilhas
            </h2>
            <div className="grid gap-5 md:grid-cols-2">
              {tracks.map((summary) => (
                <TrackCard
                  key={summary.track}
                  summary={summary}
                  primary={summary.track === primaryTrack}
                />
              ))}
            </div>
          </section>
        ) : null}
      </PageBand>
      <PageBody>
        {courses.length === 0 ? (
          <section className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <BookOpen className="size-9 text-muted-foreground" aria-hidden />
            <p className="text-muted-foreground">Nenhum curso publicado ainda.</p>
          </section>
        ) : (
          <>
            {/* Busca/filtros client-side persistidos na URL (?q=&acesso=&ordem=). */}
            <CourseCatalogClient courses={courses} progressBySlug={progressBySlug} />
          </>
        )}
      </PageBody>
    </>
  )
}
