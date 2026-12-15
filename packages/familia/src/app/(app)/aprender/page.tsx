import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses, studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { BookOpen } from 'lucide-react'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { type BandGuide, ChildrenBandGuides } from '@/components/familia/learn/children-band-cards'
import { LearnCatalog } from '@/components/familia/learn/learn-catalog'
import { LearnTabs } from '@/components/familia/learn/learn-tabs'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  bandTrackCards,
  learnCoursesOf,
  type SavedCourseRef,
  withParentCourses,
} from '@/lib/learn-shelves'
import { readFamilyChildren } from '@/server/family-children'
import {
  listCatalog,
  listMyCourses,
  listParentCatalog,
  listParentCourses,
  listSavedCoursesReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * Aprender (proposta Família 1.8, tela "Aprender"): busca no alto, abas e prateleiras
 * ("Continue assistindo", "Minha lista", uma por trilha, "Todos os cursos"). Dá para seguir uma
 * trilha ou abrir direto qualquer curso. O catálogo traz o acesso; Meus cursos traz as aulas feitas;
 * a lista vem do Members (`GET /members/courses/saved`) e, se falhar, só a lista some (o resto da
 * página segue). As trilhas (trilhas por faixa, U2: a faixa Realizador e as livres, da leitura de
 * trilhas do members) também: sem leitura, só elas somem. Os cursos para pais
 * (catálogo Kids, proposta Família #32) entram na prateleira "Para pais".
 */
// O Aprender do adulto fala como o Realizador do Kids (Guia de Perfis Pedagógicos): começa pelo que
// a pessoa quer desenvolver.
const realizador = kidsPlatformPresentation('realizador')

export default async function CatalogPage() {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const myCourses = requireStudyCourses(collection.body)
  const [catalog, savedRead, tracks, parentCatalog, parentCollection, bandsCatalog, family] =
    await Promise.all([
      listCatalog().catch(() => null),
      listSavedCoursesReadonly().catch(() => null),
      shell.members.bandTracksReadonly().catch(() => null),
      listParentCatalog().catch(() => null),
      listParentCourses().catch(() => null),
      // As faixas (o curso guia de cada uma) e os filhos: "Guias das faixas dos seus filhos".
      shell.members.ageBandsReadonly().catch(() => null),
      // Melhor esforço como as outras leituras: sem a sessão ou os filhos, só os guias somem.
      getSession()
        .then((session) => readFamilyChildren(session, { photos: false }))
        .catch((error: unknown) => {
          console.warn(
            'Aprender: sem a sessão ou os filhos, os guias das faixas ficam de fora.',
            error,
          )
          return []
        }),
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
  // O guia de cada faixa é um curso para pais (marcado na autoria); sem curso no catálogo dos pais,
  // a faixa fica sem cartão.
  const parentById = new Map(
    (parentCatalog?.status === 200 ? (parentCatalog.body?.courses ?? []) : []).map((course) => [
      course.courseId,
      course,
    ]),
  )
  const guides: BandGuide[] = (bandsCatalog?.bands ?? []).flatMap((band) => {
    const course = band.guideCourseId ? parentById.get(band.guideCourseId) : undefined
    return course ? [{ band: band.band, slug: course.courseSlug, title: course.title }] : []
  })
  const saved: SavedCourseRef[] | null =
    savedRead?.status === 200 && savedRead.body ? [...savedRead.body.courses] : null

  return (
    <>
      <PageBand
        tone="aprender"
        icon={BookOpen}
        kicker="Aprender"
        title={realizador.startTitle}
        lead={`${realizador.startDescription} Cada pessoa no seu ritmo.`}
        ouvir={[realizador.startTitle, realizador.startDescription]}
        actions={
          <Link href={FAMILIA_ROUTES.certificados} prefetch={false} className="sz-btn-outline">
            Meus certificados
          </Link>
        }
      >
        <LearnTabs current="cursos" temCrianca={family.length > 0} />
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
            <p className="text-muted-foreground">Os cursos para você estão indisponíveis agora.</p>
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
          <LearnCatalog courses={courses} saved={saved} bandTracks={bandTrackCards(tracks)} />
        ) : null}
        <ChildrenBandGuides
          family={family.map((child) => ({ id: child.id, name: child.name }))}
          guides={guides}
        />
      </PageBody>
    </>
  )
}
