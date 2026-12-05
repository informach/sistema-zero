import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses, studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { BookOpen } from 'lucide-react'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { LearnCatalog } from '@/components/familia/learn/learn-catalog'
import { LearnTabs } from '@/components/familia/learn/learn-tabs'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  editorialShelves,
  learnCoursesOf,
  type SavedCourseRef,
  withParentCourses,
} from '@/lib/learn-shelves'
import {
  listCatalog,
  listMyCourses,
  listParentCatalog,
  listParentCourses,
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
 * trilhas editoriais (`GET /members/tracks?audience=adult`) também: sem leitura, só elas somem. Os cursos para pais
 * (catálogo Kids, proposta Família #32) entram na prateleira "Para pais".
 */
export default async function CatalogPage() {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const myCourses = requireStudyCourses(collection.body)
  const [catalog, savedRead, tracks, parentCatalog, parentCollection] = await Promise.all([
    listCatalog().catch(() => null),
    listSavedCoursesReadonly().catch(() => null),
    listPublishedTracksReadonly().catch(() => null),
    listParentCatalog().catch(() => null),
    listParentCourses().catch(() => null),
  ])
  const catalogAvailable = catalog?.status === 200 && Array.isArray(catalog.body?.courses)
  const adultCourses = learnCoursesOf(
    catalogAvailable ? (catalog.body?.courses ?? []) : [],
    myCourses,
  )
  // As duas vitrines têm disponibilidade independente. Falha parental não comprova catálogo vazio.
  const parentStudy =
    parentCollection?.status === 200 ? studyCoursesOf(parentCollection.body) : null
  const parentAvailable =
    parentCatalog?.status === 200 &&
    Array.isArray(parentCatalog.body?.courses) &&
    parentStudy !== null
  const parentCourses =
    parentAvailable && parentCatalog?.body && parentStudy
      ? learnCoursesOf(parentCatalog.body.courses, parentStudy, { forParents: true })
      : []
  const courses = withParentCourses(adultCourses, parentCourses)
  const empty = catalogAvailable && parentAvailable && courses.length === 0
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
        ) : null}
        {!parentAvailable ? (
          <section
            role="status"
            className="sz-card flex flex-col items-center gap-3 px-6 py-8 text-center"
          >
            <p className="text-muted-foreground">Cursos para pais indisponíveis agora.</p>
            <a href="/aprender" className="sz-btn-outline">
              Tentar novamente
            </a>
          </section>
        ) : null}
        {empty ? (
          <section className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center">
            <BookOpen className="size-9 text-muted-foreground" aria-hidden />
            <p className="text-muted-foreground">Nenhum curso publicado ainda.</p>
          </section>
        ) : null}
        {courses.length > 0 ? (
          <LearnCatalog
            courses={courses}
            saved={saved}
            editorial={editorialShelves(tracks ?? [], courses)}
          />
        ) : null}
      </PageBody>
    </>
  )
}
