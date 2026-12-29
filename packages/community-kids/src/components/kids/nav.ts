import type { AgeBand } from '@sistemazero/core/age-bands'
import type { MyWallsView } from '@sistemazero/core/institutions'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import type { CorDeFuncao } from '@sistemazero/ui/kids'
import {
  Blocks,
  Box,
  CalendarDays,
  ChartColumn,
  CircleHelp,
  CircleUserRound,
  DoorOpen,
  Home,
  Image,
  Layers,
  Lightbulb,
  ListChecks,
  type LucideIcon,
  Mail,
  MessagesSquare,
  Monitor,
  Music,
  Palette,
  Route,
  Sparkles,
  TreePalm,
  UserRound,
  Users,
} from 'lucide-react'
import type { FerramentaDoCriar } from '@/lib/ferramentas-do-criar'

/** Um destino DENTRO de uma parte, aberto pelo menu sem passar pela página-hub. */
export interface NavChild {
  href: string
  label: string
  icon: LucideIcon
  /** A cor do quadrado na gaveta do celular. Sem ela, a cor da parte. */
  cor?: CorDeFuncao
  /**
   * Ferramenta de criação que este link abre. O menu só a oferece quando a criança
   * PODE abrir (posse + capacidades da política), pela mesma régua da página de destino
   * (`getCreativeTools`). Ausente = link incondicional. O Sonora e o Meu Computador abrem para todo
   * perfil com faixa: chegam sempre liberados.
   */
  tool?: FerramentaDoCriar
}

export interface NavItem {
  href: string
  label: string
  mobileLabel?: string
  icon: LucideIcon
  /** A cor do quadrado, a mesma da parte em toda a plataforma. */
  cor?: CorDeFuncao
  /**
   * Os destinos da parte. Com filhos, o item do menu ABRE a lista em vez de navegar
   * (a página-hub vira o primeiro filho) — foi o pedido das crianças, que faziam
   * dois cliques e uma página no meio para ir do Estúdio ao Pinta.
   */
  children?: NavChild[]
  /**
   * Rotas que VOLTAM para esta parte pela setinha, mas NÃO acendem o item no menu.
   * É o caso dos Recados: eles ganharam destaque próprio no rodapé do menu, então
   * acender "Comunidade" junto deixaria duas coisas azuis ao mesmo tempo.
   */
  inner?: string[]
  /** O texto do Voltar, quando ele não é o de `voltarPara` (o menu do tablet da escola). */
  backLabel?: string
}

/** Stable destinations across desktop and mobile, regardless of earned tools. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Início', icon: Home, cor: 'azul' },
  // Aprender reúne as trilhas, seus cursos e as atividades. O endereço das trilhas é preservado.
  {
    href: '/trilhas',
    label: 'Aprender',
    icon: Route,
    cor: 'verde',
  },
  // As Oficinas ao vivo vêm logo depois de Cursos (a regra da frente das Oficinas).
  {
    href: '/oficinas',
    label: 'Oficinas',
    icon: CalendarDays,
    cor: 'teal',
  },
  {
    href: '/arquipelago',
    label: 'Arquipélago',
    mobileLabel: 'Jogo',
    icon: TreePalm,
    cor: 'teal',
  },
  {
    href: '/criar',
    label: 'Criar',
    icon: Sparkles,
    cor: 'roxo',
    children: [
      { href: '/criar', label: 'Minhas criações', icon: Layers, cor: 'azul' },
      { href: '/estudio', label: 'Estúdio', icon: Blocks, tool: 'estudio-completo' },
      { href: '/pinta', label: 'Pinta', icon: Palette, tool: 'pinta' },
      { href: '/pensa', label: 'Pensa', icon: Lightbulb, tool: 'pensa' },
      { href: '/molda', label: 'Molda', icon: Box, tool: 'molda' },
      { href: '/sonora', label: 'Sonora', icon: Music, tool: 'sonora' },
      {
        href: '/meu-computador',
        label: 'Meu Computador',
        icon: Monitor,
        tool: 'meu-computador',
      },
    ],
  },
  {
    href: '/comunidade',
    label: 'Comunidade',
    icon: Users,
    cor: 'rosa',
    children: [
      { href: '/comunidade', label: 'Nossa turma', icon: Users },
      { href: '/mural-dos-criadores', label: 'Mural dos Criadores', icon: Image },
      { href: '/clube-dos-criadores', label: 'Clube dos Criadores', icon: MessagesSquare },
    ],
    // O perfil de OUTRA criança (`/crianca/<id>`) chega do Mural, do Clube e do Ranking.
    // Os Recados ficam fora dos filhos de propósito: já têm o sino no rodapé do menu.
    inner: ['/recados', '/crianca'],
  },
  // Fora do menu: chega-se por Meu espaço. Está aqui pela setinha de voltar.
  {
    href: '/ranking',
    label: 'Ranking',
    icon: ChartColumn,
    cor: 'amarelo',
  },
  {
    href: '/perfil',
    label: 'Meu espaço',
    icon: CircleUserRound,
    cor: 'laranja',
    children: [
      { href: '/perfil', label: 'Meu perfil', icon: UserRound },
      { href: '/meu-avatar', label: 'Meu personagem', icon: Sparkles },
      { href: '/quarto', label: 'Meu quarto', icon: Home },
    ],
  },
]

/**
 * O "Como fazer" (a biblioteca de ajuda, 26/09/2026) fica FORA de `NAV_ITEMS` de propósito:
 * decisão da dona, ele não é uma sexta seção nem uma sexta aba. Mora no rodapé do menu do
 * computador e como quadrado na barra de cima do celular (`AtalhoDaAjuda`). Está aqui, ao lado
 * do mapa, porque a setinha de voltar das páginas dele (`backToSection`) deriva deste
 * registro, e não de uma lista à parte.
 */
export const HELP_NAV: NavItem = {
  href: '/como-fazer',
  label: 'Como fazer',
  icon: CircleHelp,
  cor: 'amarelo',
}

/**
 * As rotas que acendem o item além do próprio `href`. É DERIVADA dos filhos, nunca
 * escrita à mão: o menu é a fonte única do mapa (ver `backToSection`), e uma segunda
 * lista de rotas envelheceria em silêncio assim que um filho novo entrasse.
 */
export function navMatch(item: NavItem): string[] {
  return [
    ...(item.children ?? []).map((child) => child.href).filter((href) => href !== item.href),
    // Os cursos e as bibliotecas de atividades (P1-11) abrem a partir das trilhas.
    ...(item.href === '/trilhas' ? ['/cursos', '/maestrias', '/bibliotecas', '/atividades'] : []),
  ]
}

/** O endereço do Mural dos Criadores no menu (sai só com `creators === 'not-in-plan'`). */
export const CREATORS_WALL_HREF = '/mural-dos-criadores'
export const FRASE_DO_MURAL = 'Jogue, comente e mostre o que você criou.'

/**
 * O Mural dos Criadores no menu (Famílias e Escolas, lote 17, regra adotada 70), lido uma vez por
 * requisição de `GET /hub/my-walls` no layout. `hideCreators`: a conta tem um degrau que não lê o
 * Mural dos Criadores, como o plano pelo código (`not-in-plan`), e ele sai da Comunidade. Fora
 * disso, fica como sempre. Leitura falha (`null`) = o menu de sempre.
 */
export interface NavWalls {
  hideCreators: boolean
}

export function navWallsOf(view: MyWallsView | null): NavWalls | null {
  return view ? { hideCreators: view.creators === 'not-in-plan' } : null
}

/** Os filhos da Comunidade, sem o Mural dos Criadores para quem não o lê. */
function withWalls(item: NavItem, walls: NavWalls | null): NavChild[] {
  const children = item.children ?? []
  if (item.href !== '/comunidade' || !walls?.hideCreators) return children
  return children.filter((child) => child.href !== CREATORS_WALL_HREF)
}

/**
 * Os destinos da parte que ESTA criança pode abrir. A régua de posse/capacidades é a mesma da
 * página de destino (`getCreativeTools`, resolvida no servidor): o menu não pode
 * oferecer uma porta trancada. `tools === null` (a consulta falhou) mostra TODOS — um
 * soluço de rede não encolhe o menu na cara dela.
 */
export function visibleChildren(
  item: NavItem,
  tools: FerramentaDoCriar[] | null,
  walls: NavWalls | null = null,
): NavChild[] {
  const visiveis = withWalls(item, walls).filter(
    (child) => !child.tool || tools === null || tools.includes(child.tool),
  )
  // ⚠️ Sobrou só a página da parte? Então não há lista a abrir: o item volta a ser um
  // LINK direto. Sem isto, a criança Faísca (que ainda não tem ferramenta nenhuma) abria
  // um accordion com um item só e pagava um clique a mais — e é justamente quem mais
  // precisa do caminho curto.
  return visiveis.length > 1 ? visiveis : []
}

function underPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

export function isNavActive(pathname: string, href: string, match?: string | string[]): boolean {
  // Raiz só acende em match exato (todo path começa com '/').
  if (href === '/') return pathname === '/'
  if (underPrefix(pathname, href)) return true
  const matches = typeof match === 'string' ? [match] : (match ?? [])
  return matches.some((prefix) => underPrefix(pathname, prefix))
}

/** O item do menu a que uma rota pertence (o que fica aceso), ou `null` fora deles. */
export function navSectionOf(pathname: string): NavItem | null {
  return NAV_ITEMS.find((item) => isNavActive(pathname, item.href, navMatch(item))) ?? null
}

/**
 * A indicação visual não altera o endereço de volta. No menu direto, a seção
 * continua acesa mesmo quando não há uma lista de filhos para abrir.
 */
export function menuPath(pathname: string, band: AgeBand | null): string {
  if (underPrefix(pathname, '/ranking') || underPrefix(pathname, '/certificados')) return '/perfil'
  if (!kidsPlatformPresentation(band).directNavigation) return pathname
  const section = navSectionOf(pathname)
  if (section?.href === '/comunidade') return CREATORS_WALL_HREF
  return section?.href ?? pathname
}

/**
 * Qual grupo fica aberto: o que a criança escolheu nesta página (`null`, se ela fechou o grupo), ou
 * o da PÁGINA em que ela está. É o que faz o Pinta ficar a um clique de quem está no Estúdio.
 */
export function openGroupFor(pathname: string, escolhido?: string | null): string | null {
  return escolhido === undefined ? (navSectionOf(pathname)?.href ?? null) : escolhido
}

/** Os lugares para onde um Voltar leva, com o nome que vem depois de "Voltar para". */
const NA_VOLTA: Readonly<Record<string, string>> = {
  '/': 'o Início',
  '/trilhas': 'Aprender',
  '/oficinas': 'Oficinas',
  '/arquipelago': 'o Arquipélago',
  '/criar': 'Criar',
  '/comunidade': 'Comunidade',
  [CREATORS_WALL_HREF]: 'o Mural',
  '/clube-dos-criadores': 'o Clube',
  '/ranking': 'Ranking e liga',
  '/perfil': 'Meu espaço',
  '/recados': 'Recados',
  '/como-fazer': 'Como fazer',
}

/** O Voltar de uma página: o endereço e a frase, igual em toda a plataforma. */
export function voltarPara(href: string, nome = NA_VOLTA[href]): { href: string; label: string } {
  return { href, label: nome ? `Voltar para ${nome}` : 'Voltar' }
}

/**
 * Para onde a setinha de uma página INTERNA volta: a página principal da parte a que
 * ela pertence (a do menu que fica acesa, ou a dona dela pelo `inner`). A régua é o
 * próprio mapa do menu, nunca uma lista paralela: uma rota nova que entra nos FILHOS
 * de uma parte ganha a volta certa sem ninguém lembrar de mais nada.
 *
 * `null` na página principal (ali não há para onde voltar) e fora de qualquer seção. As
 * galerias das ferramentas usam a mesma régua pelo contrato `hostChrome.back`.
 */
export function backToSection(pathname: string): { href: string; label: string } | null {
  for (const item of [...NAV_ITEMS, HELP_NAV]) {
    if (pathname === item.href) return null
    const inside =
      isNavActive(pathname, item.href, navMatch(item)) ||
      (item.inner ?? []).some((prefix) => underPrefix(pathname, prefix))
    if (inside) return voltarPara(item.href)
  }
  return null
}

// ── Lote K: o menu do tablet da escola (sessão do crachá) ──────────────────────────────────────

/** De onde vem a sessão que monta o menu: a criança em casa ou o aluno no tablet da escola. */
export type KidsSessionKind = 'student' | 'school'

/**
 * O menu do tablet da escola (K2): só o que a escola oferece no tablet. Sem Criar livre, Oficinas,
 * Arquipélago, Comunidade nem Meu espaço (a sessão do crachá não alcança nada disso na borda). As
 * aulas da Jornada abrem pela atividade, então Cursos também fica de fora.
 */
export const SCHOOL_TABLET_NAV_ITEMS: NavItem[] = [
  {
    href: '/escola',
    label: 'Início',
    icon: Home,
    cor: 'azul',
    backLabel: 'Voltar ao início',
  },
  {
    href: '/escola/atividades',
    label: 'Atividades',
    icon: ListChecks,
    cor: 'verde',
    backLabel: 'Voltar para as atividades',
  },
  {
    href: '/escola/mural',
    label: 'Mural da escola',
    mobileLabel: 'Mural',
    icon: Users,
    cor: 'rosa',
    backLabel: 'Voltar ao mural da escola',
  },
]

/** O rodapé do menu do tablet: os Recados com a professora e o Sair (K4 e K6). */
export const SCHOOL_TABLET_FOOTER_ITEMS: NavItem[] = [
  {
    href: '/escola/recados',
    label: 'Recados',
    icon: Mail,
    backLabel: 'Voltar aos recados',
  },
  { href: '/escola/sair', label: 'Sair', icon: DoorOpen, backLabel: 'Voltar' },
]

/**
 * Trilhas por faixa (U3, prancha GE-Tablet): o Ranking da turma no menu do tablet, só quando a escola
 * ligou o ranking da turma e o aluno aparece nele.
 */
export const SCHOOL_TABLET_RANKING_ITEM: NavItem = {
  href: '/escola/ranking',
  label: 'Ranking da turma',
  mobileLabel: 'Ranking',
  icon: ChartColumn,
  cor: 'amarelo',
  backLabel: 'Voltar ao ranking da turma',
}

/**
 * O menu de cada sessão: o da criança em casa (o de sempre) ou o reduzido do tablet da escola (com o
 * Ranking da turma quando `rankingShown`).
 */
export function navItemsForSession(
  kind: KidsSessionKind,
  options: { rankingShown?: boolean } = {},
): {
  items: NavItem[]
  footer: NavItem[]
} {
  return kind === 'school'
    ? {
        items: options.rankingShown
          ? [...SCHOOL_TABLET_NAV_ITEMS, SCHOOL_TABLET_RANKING_ITEM]
          : SCHOOL_TABLET_NAV_ITEMS,
        footer: SCHOOL_TABLET_FOOTER_ITEMS,
      }
    : { items: NAV_ITEMS, footer: [HELP_NAV] }
}

/** O item aceso no menu do tablet (o Início só no endereço exato). */
export function schoolTabletNavActive(pathname: string, href: string): boolean {
  if (href === '/escola') return pathname === '/escola'
  return (
    underPrefix(pathname, href) ||
    (href === '/escola/atividades' && underPrefix(pathname, '/escola/aula'))
  )
}

/**
 * O menu da faixa: os mesmos lugares no menu do lado, na barra e na gaveta do celular. A autorização
 * do destino continua sendo conferida no serviço.
 */
export function platformNavItems(band: AgeBand | null, walls: NavWalls | null = null): NavItem[] {
  const presentation = kidsPlatformPresentation(band)
  const order = [
    '/',
    '/trilhas',
    '/criar',
    ...(presentation.showWorkshops ? ['/oficinas'] : []),
    ...(presentation.showCommunity ? ['/comunidade'] : []),
    '/perfil',
  ]
  return order.flatMap<NavItem>((href) => {
    const item = NAV_ITEMS.find((entry) => entry.href === href)
    if (!item) return []
    if (href === '/comunidade' && presentation.directNavigation)
      return walls?.hideCreators
        ? []
        : [
            {
              ...item,
              href: CREATORS_WALL_HREF,
              label: presentation.communityLabel,
              icon: Image,
              children: undefined,
            },
          ]
    return [{ ...item, children: presentation.directNavigation ? undefined : item.children }]
  })
}

/** A barra do celular não tem espaço para as Oficinas: elas entram no grupo da Comunidade. */
export function barraNavItems(items: NavItem[]): NavItem[] {
  const oficinas = items.find((item) => item.href === '/oficinas')
  return items.flatMap((item) => {
    if (item === oficinas) return []
    if (!oficinas || item.href !== '/comunidade') return [item]
    const { href, label, icon, cor } = oficinas
    return [{ ...item, children: [...(item.children ?? []), { href, label, icon, cor }] }]
  })
}
