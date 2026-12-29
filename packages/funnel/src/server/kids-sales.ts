import { type FunnelDef, getFunnel } from '../funnels/registry'

/** A compra nova do Kids vai para o pacote, inclusive pelo antigo funil da Comunidade.
 * Os cursos do Família mantêm as ofertas individuais, e recibos, termos e presentes seguem acessíveis. */
export function usesFamilyPackage(funnel: FunnelDef) {
  return funnel.audience === 'kids' && !funnel.parentsCourseSlug
}

export function familySalesDestination(path: string) {
  if (path === '/kids' || path === '/kids/') return '/kids/familia'
  const match =
    /^\/kids\/([^/]+)(?:\/(?:quiz|resultado|oferta(?:\/[^/]+)?|checkout|upsell|downsell))?\/?$/.exec(
      path,
    )
  if (!match) return null
  const f = getFunnel('kids', match[1])
  return f && usesFamilyPackage(f) ? '/kids/familia' : null
}
