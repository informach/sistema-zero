import {
  Award,
  BookOpen,
  CircleHelp,
  Home,
  Mail,
  PersonStanding,
  Puzzle,
  Radio,
  Receipt,
  Sofa,
  TreePalm,
  UserRound,
  Users,
  UsersRound,
} from 'lucide-react'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export interface NavItem {
  href: string
  label: string
  /** O nome curto da aba do celular (cinco abas lado a lado). Sem ele, o `label`. */
  shortLabel?: string
  icon: typeof Home
  /** Prefixos extras que também marcam o item como ativo. */
  match?: readonly string[]
}

/**
 * Os cinco destinos do Sistema Zero Família (proposta de 03/12/2026: "Cinco destinos no sistema
 * Família, no computador e no celular. Conta e Ajuda ficam sempre à mão."). No computador formam o
 * menu lateral; no celular, as cinco abas de baixo (`community-nav.tsx`), sem "Mais".
 * - Aprender acende também no detalhe do curso e nas aulas (`/cursos/<curso>`) e nas oficinas.
 * - Criar (trilhas por faixa, U2: era "Criar jogos") é a página das ferramentas e acende dentro de
 *   cada ferramenta e no progresso.
 * - Comunidade reúne as conversas e o Mural (`/comunidade/mural`) e acende nos desafios e no perfil
 *   público de quem cria.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: FAMILIA_ROUTES.inicio, label: 'Início', icon: Home },
  {
    href: FAMILIA_ROUTES.aprender,
    label: 'Aprender',
    icon: BookOpen,
    match: ['/cursos', '/oficinas'],
  },
  {
    href: FAMILIA_ROUTES.comunidade,
    label: 'Comunidade',
    icon: Users,
    match: ['/desafios', '/criador'],
  },
  {
    href: FAMILIA_ROUTES.criar,
    label: 'Criar',
    icon: Puzzle,
    match: ['/estudio', '/pinta', '/molda', '/pensa', '/progresso'],
  },
  {
    href: FAMILIA_ROUTES.minhaFamilia,
    label: 'Minha família',
    shortLabel: 'Minha',
    icon: UsersRound,
  },
]

/** Conta e Ajuda: no pé do menu lateral e, no celular, dentro do menu do perfil. */
export const FOOTER_ITEMS: readonly NavItem[] = [
  { href: FAMILIA_ROUTES.conta, label: 'Conta', icon: UserRound },
  { href: FAMILIA_ROUTES.ajuda, label: 'Ajuda', icon: CircleHelp, match: ['/como-fazer'] },
]

/**
 * O que mora no menu do perfil (o cartão da pessoa no computador, a foto no celular): os lugares
 * pessoais e os que não são destino da proposta. Nenhuma rota saiu, só mudou de lugar.
 * Recados mostra os não lidos; o Arquipélago só com o jogo liberado (`visibleCommunityNav`).
 */
export const PROFILE_LINKS: readonly NavItem[] = [
  { href: '/recados', label: 'Recados', icon: Mail },
  { href: '/oficinas', label: 'Oficinas ao vivo', icon: Radio },
  { href: '/arquipelago', label: 'Arquipélago', icon: TreePalm },
  { href: FAMILIA_ROUTES.certificados, label: 'Meus certificados', icon: Award },
  { href: '/meu-avatar', label: 'Meu avatar 3D', icon: PersonStanding },
  { href: '/quarto', label: 'Meu espaço 3D', icon: Sofa },
  { href: FAMILIA_ROUTES.compras, label: 'Compras e assinatura', icon: Receipt },
]

/** O item acende na própria rota, nas sub-rotas e nos prefixos extras. A raiz, só exata. */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.href === '/') return pathname === '/'
  return [item.href, ...(item.match ?? [])].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

/** Só apresenta o jogo quando o serviço liberou o público. */
export function visibleCommunityNav(
  items: readonly NavItem[],
  arquipelagoLiberado: boolean,
): readonly NavItem[] {
  return items.filter((item) => item.href !== '/arquipelago' || arquipelagoLiberado)
}
