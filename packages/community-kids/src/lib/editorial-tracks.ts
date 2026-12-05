import type { PublishedTrack } from '@sistemazero/core/editorial'
import type { CatalogCourseView } from '@/lib/types'

/** Uma trilha editorial pronta para mostrar: os cursos já casados com o catálogo da criança. */
export type KidsTrackShelf = {
  id: string
  name: string
  objective: string
  featured: boolean
  courses: CatalogCourseView[]
}

/**
 * As trilhas editoriais no Kids (proposta Família, Etapa 3: "Trilhas referenciam cursos"), a mesma
 * régua do Aprender do Família: cada curso da trilha é o MESMO do catálogo, casado pelo
 * `courseId` e na ordem da autoria; curso que o catálogo desta criança não mostra fica de fora, e
 * trilha sem curso não aparece. Destacadas primeiro.
 */
export function kidsTrackShelves(
  tracks: readonly PublishedTrack[],
  courses: readonly CatalogCourseView[],
): KidsTrackShelf[] {
  const byId = new Map(courses.map((course) => [course.courseId, course]))
  const shelves = tracks.flatMap((track) => {
    const matched = track.courses.flatMap((ref) => {
      const course = byId.get(ref.courseId)
      return course ? [course] : []
    })
    return matched.length
      ? [
          {
            id: track.id,
            name: track.name,
            objective: track.objective,
            featured: track.featured,
            courses: matched,
          },
        ]
      : []
  })
  return [
    ...shelves.filter((shelf) => shelf.featured),
    ...shelves.filter((shelf) => !shelf.featured),
  ]
}

/** A página de uma trilha (`/cursos/trilhas/<id>`; `/cursos/trilha/<nível>` é o mapa da Jornada). */
export const kidsTrackHref = (id: string) => `/cursos/trilhas/${encodeURIComponent(id)}`
