import {
  Award,
  BookOpen,
  CircleHelp,
  Home,
  LayoutGrid,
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
  /** Só aparece para quem tem perfil de criança (redesenho do Realizador, 12/12/2026). */
  comCrianca?: boolean
}

/**
 * Os destinos do Sistema Zero Família no redesenho pelo perfil Realizador (12/12/2026): Início,
 * Minha família, Aprender, Criar e Comunidade. Sem perfil de criança, o Família é todo da pessoa e
 * Minha família some (`navParaPessoa`).
 * - Aprender acende também no detalhe do curso e nas aulas (`/cursos/<curso>`) e nas oficinas.
 * - Criar é a página das ferramentas e acende dentro de cada ferramenta e no progresso.
 * - Comunidade reúne as conversas, o Mural, o Tema do mês e o ranking, e acende no perfil público
 *   de quem cria.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: FAMILIA_ROUTES.inicio, label: 'Início', icon: Home },
  {
    href: FAMILIA_ROUTES.minhaFamilia,
    label: 'Minha família',
    shortLabel: 'Família',
    icon: UsersRound,
    comCrianca: true,
  },
  {
    href: FAMILIA_ROUTES.aprender,
    label: 'Aprender',
    icon: BookOpen,
    match: ['/cursos', '/oficinas'],
  },
  {
    href: FAMILIA_ROUTES.criar,
    label: 'Criar',
    icon: Puzzle,
    match: ['/estudio', '/pinta', '/molda', '/pensa', '/progresso'],
  },
  {
    href: FAMILIA_ROUTES.comunidade,
    label: 'Comunidade',
    icon: Users,
    match: ['/desafios', '/criador', '/ranking'],
  },
]

/** O pé do menu lateral: Recados (com os não lidos), Ajuda e Conta. */
export const FOOTER_ITEMS: readonly NavItem[] = [
  { href: FAMILIA_ROUTES.recados, label: 'Recados', icon: Mail },
  { href: FAMILIA_ROUTES.ajuda, label: 'Ajuda', icon: CircleHelp, match: ['/como-fazer'] },
  { href: FAMILIA_ROUTES.conta, label: 'Conta', icon: UserRound },
]

/**
 * As abas de baixo do celular: Início, Família (só com criança), Aprender, Criar e Mais. A página
 * Mais junta Recados, Comunidade, progresso, oficinas, certificados, compras, Conta e Ajuda, e
 * acende em todas elas.
 */
export const MOBILE_TABS: readonly NavItem[] = [
  NAV_ITEMS[0] as NavItem,
  NAV_ITEMS[1] as NavItem,
  NAV_ITEMS[2] as NavItem,
  NAV_ITEMS[3] as NavItem,
  {
    href: FAMILIA_ROUTES.mais,
    label: 'Mais',
    icon: LayoutGrid,
    match: [
      FAMILIA_ROUTES.recados,
      FAMILIA_ROUTES.comunidade,
      '/desafios',
      '/criador',
      '/ranking',
      FAMILIA_ROUTES.conta,
      FAMILIA_ROUTES.ajuda,
      '/como-fazer',
      '/meu-avatar',
      '/quarto',
      '/arquipelago',
    ],
  },
]

/**
 * O que mora no menu do perfil (o cartão da pessoa no computador, a foto no celular): os lugares
 * pessoais. Recados saiu daqui e virou item fixo do menu (redesenho de 12/12/2026); o Arquipélago
 * só aparece com o jogo liberado (`visibleCommunityNav`).
 */
export const PROFILE_LINKS: readonly NavItem[] = [
  { href: '/oficinas', label: 'Oficinas ao vivo', icon: Radio },
  { href: '/arquipelago', label: 'Arquipélago', icon: TreePalm },
  { href: FAMILIA_ROUTES.certificados, label: 'Meus certificados', icon: Award },
  { href: '/meu-avatar', label: 'Meu avatar 3D', icon: PersonStanding },
  { href: '/quarto', label: 'Meu espaço 3D', icon: Sofa },
  { href: FAMILIA_ROUTES.compras, label: 'Compras e assinatura', icon: Receipt },
]

/** Tira o que só vale com perfil de criança quando a pessoa não tem nenhum. */
export function navParaPessoa(items: readonly NavItem[], temCrianca: boolean): readonly NavItem[] {
  return temCrianca ? items : items.filter((item) => !item.comCrianca)
}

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
