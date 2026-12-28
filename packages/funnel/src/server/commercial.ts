import { sanitizeReferralCode } from '@sistemazero/core/referrals'
import { assinarHref } from '../content/familia-portas'
import { DEFAULT_FUNNEL, getFunnel, getFunnelByKey } from '../funnels/registry'
import { getEnv } from '../lib/env'
import { funnelLinkWithAttribution } from '../lib/lead-attribution'
import { originFromRequest } from '../lib/lead-origin'

// Não usar o Host da requisição para habilitar a revisão.
export function commercialEnabled() {
  return (
    (process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ||
      process.env.RAILWAY_ENVIRONMENT_NAME === 'production') &&
    getEnv().FAMILY_COMMERCE_ENABLED
  )
}

export const courses = {
  helena: 'vilao-em-aliado',
  vivi: 'como-ajudar-seu-filho-autista-nas-frustracoes',
} as const
export const commercialPaths = {
  index: '/',
  familia: '/familia',
  kids: '/kids/familia',
  helena: '/familia/cursos/' + courses.helena,
  vivi: '/familia/cursos/' + courses.vivi,
} as const

// O cookie identifica a indicação na compra. A URL também precisa funcionar se
// a pessoa copiar a página do curso ou o checkout para outro dispositivo.
export function commercialLink(path: string, url: URL) {
  const link = funnelLinkWithAttribution(path, url)
  const code = referral(url)
  if (!code) return link
  const target = new URL(link, url)
  if (
    target.pathname !== commercialPaths.index &&
    target.pathname !== commercialPaths.familia &&
    target.pathname !== commercialPaths.kids &&
    !Object.values(courses).some(
      (slug) =>
        target.pathname === '/familia/cursos/' + slug ||
        target.pathname === '/kids/' + slug + '/checkout',
    )
  )
    return link
  target.searchParams.set('indicacao', code)
  return target.pathname + target.search + target.hash
}
function referral(url: URL) {
  const codes = url.searchParams.getAll('indicacao')
  return codes.length === 1 ? sanitizeReferralCode(codes[0]) : null
}

export function commercialLinks(
  url: URL,
  page: keyof typeof commercialPaths | 'links',
  request?: Request,
) {
  if (request && !url.searchParams.has('indicacao') && !url.searchParams.has('lugar')) {
    const saved = originFromRequest(request)?.code
    if (saved) {
      url = new URL(url)
      url.searchParams.set('indicacao', saved)
    }
  }
  const code = referral(url)
  const subscribe = (plano: 'mensal' | 'anual') => {
    const href = assinarHref({ communityUrl, porta, plano })
    if (!code) return href
    const target = new URL(href)
    target.searchParams.set('indicacao', code)
    return target.href
  }
  const communityUrl = getEnv().COMMUNITY_URL
  const porta = page === 'kids' ? 'kids' : 'pais'
  const link = (path: string) => commercialLink(path, url)
  return {
    index: link('/'),
    familia: link(commercialPaths.familia),
    kids: link(commercialPaths.kids),
    helena: link(commercialPaths.helena),
    vivi: link(commercialPaths.vivi),
    entrar: '/entrar',
    mensal: subscribe('mensal'),
    anual: subscribe('anual'),
    checkout:
      page === 'helena' || page === 'vivi'
        ? link('/kids/' + courses[page] + '/checkout')
        : undefined,
  }
}

const aliases = new Map([
  ['/kids', commercialPaths.kids],
  ['/pro', '/entrar#alunos-pro'],
  ['/kids/embaixadores', '/embaixadores'],
  ['/familia/cursos', '/familia#cursos'],
  ['/checkout', '/entrar#compras'],
  ['/quiz', '/'],
  ['/resultado', '/'],
  ['/oferta', '/'],
  ['/obrigado', '/entrar#compras'],
  ['/kids/privacidade', '/privacidade'],
  ['/pro/privacidade', '/privacidade'],
  ['/kids/termos', '/termos'],
  ['/pro/termos', '/termos'],
])
const closedCampaign = commercialPaths.helena + '?campanha=encerrada'
const offerSlug = /^(?=.{1,80}$)[a-z0-9]+(?:-[a-z0-9]+)*$/

// Só rotas de aquisição conhecidas. Recibos, termos, APIs e o painel do embaixador continuam intactos.
export function commercialDestination(url: URL): string | null {
  const path = url.pathname.replace(/\/+$/, '')
  const alias = aliases.get(path)
  if (alias) return alias
  if (/^\/(i|bolsa)\/vilao-em-aliado$/i.test(path)) return closedCampaign
  const old =
    /^\/(kids|pro)\/([^/]+)(?:\/(quiz|resultado|checkout|upsell|downsell|oferta)(?:\/([^/]+))?)?$/.exec(
      path,
    )
  const current = Object.values(commercialPaths).some(
    (p) => p === path && p.startsWith('/familia/cursos/'),
  )
  const funnel = old && getFunnel(old[1], old[2])
  if (!current && !funnel) return null
  const step = old?.[3]
  const variant = old?.[4]
  if (variant && step !== 'oferta') return null

  // O resgate identifica o curso pela oferta do código, sem depender da venda pública.
  const gift = url.searchParams.get('presente')?.trim().toLowerCase() ?? ''
  if ((!step || step === 'oferta') && /^[a-z0-9-]{4,32}$/.test(gift)) {
    if (gift === 'vilao-em-aliado') return closedCampaign
    const selected = url.searchParams.get('oferta-presente') ?? ''
    return '/bolsa/' + gift + (offerSlug.test(selected) ? '?oferta=' + selected : '')
  }
  if (!funnel) return null
  if (variant === 'continuar') return '/entrar#compras'
  if (funnel.audience === 'pro')
    return step === 'checkout' ? '/entrar#alunos-pro' : '/familia#ferramentas'
  if (funnel.parentsCourseSlug) {
    const course = old?.[2]
    if (course !== courses.helena && course !== courses.vivi) return '/familia#cursos'
    if (step === 'checkout') return null
    // Uma condição específica de um link de indicação passa pela validação do catálogo.
    const offer = url.searchParams.get('oferta') ?? ''
    if (offerSlug.test(offer)) return funnel.basePath + '/checkout?oferta=' + offer
    return '/familia/cursos/' + course
  }
  if (step === 'checkout' || step === 'upsell' || step === 'downsell') return commercialPaths.kids
  if (variant === 'tempo-de-tela') return commercialPaths.helena
  if (variant === 'criar-junto') return '/familia#ferramentas'
  return commercialPaths.kids + (old?.[2] === 'comunidade-dos-criadores' ? '#idades' : '#como')
}

// Somente um pedido já iniciado na sessão identifica uma confirmação.
// A tela de destino consulta o pagamento para distinguir pendente de aprovado.
export function existingOrderDestination(
  lead: { funnel: string | null; paymentId: string | null; paidAt: Date | null } | null,
) {
  if (!lead || (!lead.paymentId && !lead.paidAt)) return '/entrar#compras'
  const funnel = lead.funnel ? getFunnelByKey(lead.funnel) : DEFAULT_FUNNEL
  return funnel ? funnel.basePath + '/obrigado' : '/entrar#compras'
}
