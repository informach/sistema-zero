/**
 * A marca de cada área do Sistema Zero (proposta Família, 03/12/2026): Família, Kids e Escola.
 *
 * Os arquivos oficiais moram em `packages/ui/assets/marca/` (a cópia canônica, igual à entrega da
 * marca) e cada app serve só a sua área em `public/marca/` (cópias conferidas byte a byte por
 * `tests/system-brand.test.ts`). As cores são as da marca: não seguem paleta nem tema.
 *
 * Puro (sem React): o gerador de ícones e os testes também leem daqui.
 */

export const BRAND_SYSTEMS = ['familia', 'kids', 'escola'] as const
export type BrandSystem = (typeof BRAND_SYSTEMS)[number]

export const BRAND_LAYOUTS = ['horizontal', 'vertical'] as const
export type BrandLayout = (typeof BRAND_LAYOUTS)[number]

/** Onde a logo pousa: fundo claro, fundo escuro ou impressão de uma cor só. */
export const BRAND_SURFACES = ['claro', 'escuro', 'mono'] as const
export type BrandSurface = (typeof BRAND_SURFACES)[number]

/** O nome falado de cada área (texto alternativo da logo e título do ícone). */
export const BRAND_NAMES: Record<BrandSystem, string> = {
  familia: 'Sistema Zero Família',
  kids: 'Sistema Zero Kids',
  escola: 'Sistema Zero Escola',
}

/** A cor de fundo do ícone de cada área (a do `rect#fundo` do arquivo oficial). */
export const BRAND_ICON_BACKGROUND: Record<BrandSystem, string> = {
  familia: '#0074FD',
  kids: '#FDB002',
  escola: '#0B7A3E',
}

/** A caixa (viewBox) de cada arquivo: largura e altura para reservar o espaço antes de carregar. */
const HORIZONTAL_WIDTH: Record<BrandSystem, number> = { familia: 1764, kids: 1640, escola: 1735 }
export const BRAND_ICON_SIZE = 64

export function brandLogoSize(
  system: BrandSystem,
  layout: BrandLayout,
): { width: number; height: number } {
  return layout === 'horizontal'
    ? { width: HORIZONTAL_WIDTH[system], height: 153 }
    : { width: 936, height: 660 }
}

const SURFACE_FILE: Record<BrandSurface, string> = {
  claro: 'fundo-claro',
  escuro: 'fundo-escuro',
  mono: 'monocromatica',
}

/** Nome do arquivo oficial da assinatura. */
export function brandLogoFile(
  system: BrandSystem,
  layout: BrandLayout,
  surface: BrandSurface,
): string {
  return `sistema-zero-${system}-${layout}-${SURFACE_FILE[surface]}.svg`
}

/** Nome do arquivo oficial do ícone (a base dos favicons). */
export function brandIconFile(system: BrandSystem): string {
  return `icon-${system}.svg`
}

/** Pasta pública onde cada app serve a marca da sua área. */
export const BRAND_PUBLIC_DIR = '/marca'

/** Todos os arquivos de uma área (o que o app daquela área precisa ter em `public/marca/`). */
export function brandFilesOf(system: BrandSystem): string[] {
  const files = [brandIconFile(system)]
  for (const layout of BRAND_LAYOUTS)
    for (const surface of BRAND_SURFACES) files.push(brandLogoFile(system, layout, surface))
  return files
}
