import type { AgeBand } from '@sistemazero/core/age-bands'
import { isFocusRoutePath } from '@/lib/focus-route'
import { isLiveRoomPath } from '@/lib/lesson-path'

/**
 * Na Faísca o tablet em pé (768 a 1023px) usa a barra de baixo e a barra de cima do celular, e o
 * menu do computador começa em 1024px (proposta visual de 11/12/2026, prancha "Tablet em pé").
 * Vale nas páginas da plataforma. As telas de foco (aula, editores, quarto, avatar, oficina) e a
 * sala ao vivo seguem a régua de sempre: lá o menu recolhe e a alça "Mostrar menu" existe a partir
 * de 768px, medida contra o menu lateral.
 */
export function faiscaTabletBar(band: AgeBand | null | undefined, pathname: string): boolean {
  return band === 'faisca' && !isFocusRoutePath(pathname) && !isLiveRoomPath(pathname)
}
