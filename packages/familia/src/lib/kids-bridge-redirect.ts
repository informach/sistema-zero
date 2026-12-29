import { FAMILIA_ROUTES } from '@/lib/familia-routes'

const SLUG = /^[A-Za-z0-9_-]{1,160}$/

/**
 * A ponte antiga para a área dos pais do Kids (`/kids/pais/...`) saiu com o #32: tudo mora no
 * Família. Links salvos levam ao lugar novo; o resto vai ao Início.
 */
export function bridgeTarget(segments: readonly string[]): string {
  const [area, section, slug, aulas, lesson, ...rest] = segments
  if (area !== 'pais' || rest.length) return FAMILIA_ROUTES.inicio
  if (section === 'cursos') {
    if (!slug) return FAMILIA_ROUTES.aprender
    if (!SLUG.test(slug)) return FAMILIA_ROUTES.aprender
    if (!aulas) return `/cursos/${slug}`
    if (aulas === 'aulas' && lesson && SLUG.test(lesson)) return `/cursos/${slug}/aulas/${lesson}`
    return FAMILIA_ROUTES.aprender
  }
  if (section === 'conta') return slug === 'planos' ? FAMILIA_ROUTES.compras : FAMILIA_ROUTES.conta
  return FAMILIA_ROUTES.inicio
}
