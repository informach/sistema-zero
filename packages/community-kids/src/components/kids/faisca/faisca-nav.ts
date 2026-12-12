import type { AgeBand } from '@sistemazero/core/age-bands'
import { bandTheme, bandVisual } from '@/lib/band-visual'
import { isFocusRoutePath } from '@/lib/focus-route'
import { isLiveRoomPath } from '@/lib/lesson-path'

/**
 * Na Faísca, no Explorador, no Construtor e no Arquiteto o tablet em pé (768 a 1023px) usa a barra de baixo e a barra de cima
 * do celular, e o menu do computador começa em 1024px (propostas visuais de 11/12/2026, pranchas
 * "Tablet em pé"). Vale nas páginas da plataforma. As telas de foco (aula, editores, quarto,
 * avatar, oficina) e a sala ao vivo seguem a régua de sempre: lá o menu recolhe e a alça "Mostrar
 * menu" existe a partir de 768px, medida contra o menu lateral. O Visionário e o Realizador seguem a
 * régua de sempre (a proposta deles não desenhou o tablet em pé).
 */
export function bandTabletBar(band: AgeBand | null | undefined, pathname: string): boolean {
  return (
    (bandVisual(band) !== null || bandTheme(band) === 'arquiteto') &&
    !isFocusRoutePath(pathname) &&
    !isLiveRoomPath(pathname)
  )
}
