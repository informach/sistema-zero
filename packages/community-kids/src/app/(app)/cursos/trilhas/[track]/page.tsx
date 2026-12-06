import { notFound } from 'next/navigation'
import { CatalogCourseCard } from '@/components/kids/catalog-course-card'
import { KidsBand } from '@/components/kids/kids-band'
import { kidsTrackShelves } from '@/lib/editorial-tracks'
import { listCatalog, listPublishedTracksReadonly } from '@/server/members'

export const dynamic = 'force-dynamic'

/**
 * Uma trilha editorial no Kids (proposta Família, Etapa 3): o objetivo e as aventuras na ordem da
 * autoria, com o mesmo cartão do catálogo (o acesso de cada uma é do Members). Trilha que não
 * existe, ou sem aventura que esta criança vê, é 404. `/cursos/trilha/<nível>` é outra página (o
 * mapa da Jornada).
 */
export default async function KidsTrackPage({ params }: { params: Promise<{ track: string }> }) {
  const { track } = await params
  const [tracks, catalog] = await Promise.all([listPublishedTracksReadonly(), listCatalog()])
  if (!tracks || catalog.status !== 200)
    throw new Error('Não foi possível abrir a trilha agora. Tente novamente.')
  const shelf = kidsTrackShelves(tracks, catalog.body?.courses ?? []).find(
    (item) => item.id === track,
  )
  if (!shelf) notFound()
  return (
    <KidsBand tone="lilas">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="font-extrabold text-sm uppercase">Trilha</span>
          <h1 className="sz-display text-3xl">{shelf.name}</h1>
          <p className="max-w-2xl">{shelf.objective}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {shelf.courses.map((course) => (
            <CatalogCourseCard
              key={course.courseId}
              course={course}
              salesUrl={course.salesPageUrl}
            />
          ))}
        </div>
      </div>
    </KidsBand>
  )
}
