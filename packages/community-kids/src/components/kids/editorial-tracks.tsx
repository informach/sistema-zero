import type { PublishedTrack } from '@sistemazero/core/editorial'
import { Route } from 'lucide-react'
import Link from 'next/link'
import { KidsBand } from '@/components/kids/kids-band'
import { kidsTrackHref, kidsTrackShelves } from '@/lib/editorial-tracks'
import type { CatalogCourseView } from '@/lib/types'

/**
 * A prateleira "Trilhas" em Cursos (proposta Família, Etapa 3): as trilhas editoriais publicadas
 * para o Kids, cada uma com o objetivo e quantas aventuras ela junta. Leitura que falha só esconde
 * a prateleira; trilha sem aventura que esta criança vê não aparece.
 */
export function KidsEditorialTracks({
  tracks,
  courses,
}: {
  /** As trilhas lidas pela página (`null` = a leitura falhou: a prateleira some). */
  tracks: readonly PublishedTrack[] | null
  courses: readonly CatalogCourseView[]
}) {
  const shelves = tracks ? kidsTrackShelves(tracks, courses) : []
  if (!shelves.length) return null
  return (
    <KidsBand tone="lilas">
      <section aria-labelledby="kids-trilhas" className="flex flex-col gap-4">
        <h2 id="kids-trilhas" className="sz-display text-2xl">
          Trilhas
        </h2>
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
          {shelves.map((shelf) => (
            <li key={shelf.id}>
              <Link
                href={kidsTrackHref(shelf.id)}
                className="kids-carta flex min-h-11 items-start gap-3 p-5"
              >
                <Route aria-hidden className="mt-0.5 size-6 shrink-0" />
                <span className="flex flex-col gap-1">
                  <span className="font-extrabold">{shelf.name}</span>
                  <span className="text-sm">{shelf.objective}</span>
                  <span className="text-muted-foreground text-sm">
                    {shelf.courses.length} {shelf.courses.length === 1 ? 'aventura' : 'aventuras'}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </KidsBand>
  )
}
