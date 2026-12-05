import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses } from '@sistemazero/member-shell/lib/course-view'
import { BookOpen } from 'lucide-react'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { LearnCatalog } from '@/components/familia/learn/learn-catalog'
import { LearnTabs } from '@/components/familia/learn/learn-tabs'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { editorialShelves, type LearnCourse, type SavedCourseRef } from '@/lib/learn-shelves'
import type { CourseProgress } from '@/lib/types'
import {
  listCatalog,
  listMyCourses,
  listPublishedTracksReadonly,
  listSavedCoursesReadonly,
} from '@/server/members'

export const dynamic = 'force-dynamic'

/**
 * Aprender (proposta Família 1.8, tela "Aprender"): busca no alto, abas e prateleiras
 * ("Continue assistindo", "Minha lista", uma por trilha, "Todos os cursos"). Dá para seguir uma
 * trilha ou abrir direto qualquer curso. A Jornada do Criador mora em Criar jogos. O catálogo traz o
 * acesso, o nível, o eixo e os marcos; Meus cursos traz as aulas feitas; a lista vem do Members
 * (`GET /members/courses/saved`) e, se falhar, só a lista some (o resto da página segue). As
 * trilhas editoriais (`GET /members/tracks?audience=adult`) também: sem leitura, só elas somem.
 */
export default async function CatalogPage() {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const myCourses = requireStudyCourses(collection.body)
  const [catalog, savedRead, tracks] = await Promise.all([
    listCatalog().catch(() => null),
    listSavedCoursesReadonly().catch(() => null),
    listPublishedTracksReadonly().catch(() => null),
  ])
  const progressBySlug: Record<string, CourseProgress> = Object.fromEntries(
    myCourses.map((course) => [course.courseSlug, course.progress]),
  )
  const catalogAvailable = catalog?.status === 200 && catalog.body !== null
  const courses: LearnCourse[] = (catalogAvailable ? (catalog.body?.courses ?? []) : []).map(
    (course) => ({
      ...course,
      progress: progressBySlug[course.courseSlug] ?? null,
      continueLessonId:
        myCourses.find((mine) => mine.courseId === course.courseId)?.continueLessonId ?? null,
    }),
  )
  const saved: SavedCourseRef[] | null =
    savedRead?.status === 200 && savedRead.body ? [...savedRead.body.courses] : null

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
        <LearnTabs current="cursos" />
      </PageBand>
      <PageBody>
        {!catalogAvailable ? (
          <section
            role="status"
            className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center"
          >
            <p className="text-muted-foreground">Catálogo indisponível agora.</p>
            <a href="/aprender" className="sz-btn-outline">
              Tentar novamente
            </a>
          </section>
        ) : courses.length === 0 ? (
          <section className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <BookOpen className="size-9 text-muted-foreground" aria-hidden />
            <p className="text-muted-foreground">Nenhum curso publicado ainda.</p>
          </section>
        ) : (
          <LearnCatalog
            courses={courses}
            saved={saved}
            editorial={editorialShelves(tracks ?? [], courses)}
          />
        )}
      </PageBody>
    </>
  )
}
