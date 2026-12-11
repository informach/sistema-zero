import type { AgeBand } from '@sistemazero/core/age-bands'
import { isEmbeddedAppPath } from '@/lib/embedded-app-path'
import { isLessonPath, isLiveRoomPath } from '@/lib/lesson-path'

/**
 * Na Faísca o tablet em pé (768 a 1023px) usa a barra de baixo e a barra de cima do celular, e o
 * menu do computador começa em 1024px (proposta visual de 11/12/2026, prancha "Tablet em pé").
 * Vale nas páginas da plataforma. A aula, a sala ao vivo e os editores seguem a régua de sempre:
 * a altura deles é medida contra o menu lateral a partir de 768px.
 */
export function faiscaTabletBar(band: AgeBand | null | undefined, pathname: string): boolean {
  return (
    band === 'faisca' &&
    !isEmbeddedAppPath(pathname) &&
    !isLessonPath(pathname) &&
    !isLiveRoomPath(pathname)
  )
}
