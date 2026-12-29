import { cn } from '../../lib/cn'
import {
  BRAND_NAMES,
  BRAND_PUBLIC_DIR,
  type BrandLayout,
  type BrandSurface,
  type BrandSystem,
  brandLogoFile,
  brandLogoSize,
} from '../../lib/system-brand'

/**
 * A assinatura oficial de uma área (Família, Kids, Escola), servida pelo próprio app em
 * `public/marca/`. É `<img>` de propósito: as cores são as da marca e não seguem o tema, então
 * o desenho fica idêntico ao arquivo entregue (nada de caminhos copiados para o código).
 * Largura e altura reservam o espaço antes de o arquivo chegar; o tamanho na tela vem da
 * `className` (ex.: `w-40`), com a altura acompanhando.
 */
export function SystemLogo({
  system,
  layout = 'horizontal',
  surface,
  className,
  label,
  priority = false,
}: {
  system: BrandSystem
  layout?: BrandLayout
  /** Onde a logo pousa: `claro`, `escuro` ou `mono` (uma cor só). */
  surface: BrandSurface
  className?: string
  /** Texto alternativo; padrão, o nome da área. Use `''` quando o nome já está escrito ao lado. */
  label?: string
  /** Logo acima da dobra (menu, login): carrega sem esperar. */
  priority?: boolean
}) {
  const { width, height } = brandLogoSize(system, layout)
  return (
    <img
      src={`${BRAND_PUBLIC_DIR}/${brandLogoFile(system, layout, surface)}`}
      alt={label ?? BRAND_NAMES[system]}
      width={width}
      height={height}
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      draggable={false}
      className={cn('block h-auto max-w-full shrink-0 select-none', className)}
    />
  )
}
