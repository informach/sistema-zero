import { TEAM_ROLES } from '@sistemazero/core/identity'
import {
  BookOpen,
  Bot,
  CalendarCheck,
  CalendarDays,
  ChartColumn,
  ChartColumnBig,
  ClipboardCheck,
  Compass,
  CreditCard,
  Gamepad2,
  History,
  Inbox,
  Joystick,
  Library,
  LifeBuoy,
  Lightbulb,
  type LucideIcon,
  MessageSquareText,
  Package,
  School,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  UsersRound,
} from 'lucide-react'
import type { Platform } from '@/lib/platform'

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  /** Prefixo p/ marcar ativo e resolver a seção (default = href). */
  match?: string
  /**
   * Outros prefixos que também pertencem ao item: as telas que viraram abas dele (o Tema do mês
   * acende a Comunidade).
   */
  alsoMatch?: readonly string[]
  /** Destino por comunidade: o item leva à tela da comunidade escolhida no filtro. */
  platformHref?: Readonly<Record<Platform, string>>
  /** Quando definido, limita a visibilidade/acesso a estes papéis. */
  roles?: readonly string[]
  /**
   * Destino de quem não abre o `href`: o item junta abas e a primeira é só da administração
   * (Origem das vendas → Campanhas; Transição → Direitos).
   */
  fallbackHref?: string
  /**
   * Chip de CONTAGEM na sidebar (o que espera a equipe): dado puro; quem resolve
   * o número é o `professor-counts-store` (a sidebar só liga chave → count).
   */
  badgeKey?: 'caixa' | 'moderacao' | 'multiplayer'
  /**
   * O item aparece no menu reduzido do professor (melhoria do admin, Lote 16), com outro destino
   * quando a tela dele é outra (a Caixa dele são as dúvidas das aulas; os cursos são os dele).
   */
  teaching?: { href?: string }
}

export interface NavGroup {
  id: 'dia' | 'pessoas' | 'conteudo' | 'negocio' | 'configuracao'
  label: string
  /** O grupo do dia a dia abre o menu sem título visível (o rótulo fica para leitor de tela). */
  hideLabel?: boolean
  /** Quando definido, limita o GRUPO inteiro a estes papéis. */
  roles?: readonly string[]
  items: NavItem[]
}

/** Quem decide e configura: telas e abas que a equipe comum não abre. */
export const ADMINISTRACAO = ['superadmin', 'admin'] as const

/**
 * Fonte única da navegação do painel (proposta de melhoria do admin, 03/12/2026): o menu
 * responde quatro perguntas (o que precisa de mim hoje, quem é esta família, o conteúdo está
 * pronto, estamos indo bem) em cinco partes. As telas que saíram do menu continuam no mesmo
 * endereço e viraram abas de um item (ver as `*_TABS` abaixo); o `alsoMatch` liga cada uma ao
 * item dono. A ambiguidade /admin/membros (Famílias) × /admin/membros/cursos (Cursos)
 * resolve por longest-prefix (`activeHref`/`sectionForPath`).
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'dia',
    label: 'Dia a dia',
    hideLabel: true,
    items: [
      // 1º item do grupo = destino do `homeForRole` e a entrada de todo mundo (Hoje).
      {
        label: 'Hoje',
        href: '/admin/hoje',
        teaching: {},
        icon: Sun,
        alsoMatch: ['/admin/professor/ao-vivo'],
      },
      {
        // As filas que esperam a equipe numa caixa só, com dono e prazo. As telas de cada fila
        // (onde se responde) continuam e acendem a Caixa.
        label: 'Caixa',
        href: '/admin/caixa',
        teaching: { href: '/admin/duvidas' },
        icon: Inbox,
        alsoMatch: [
          '/admin/professor/entregas',
          '/admin/professor/lenda',
          '/admin/professor/recados',
          '/admin/atendimento',
          '/admin/duvidas',
        ],
        badgeKey: 'caixa',
      },
      {
        // Os sinais da semana, o que mudou, os combinados e os aprendizados.
        label: 'Revisão da semana',
        href: '/admin/revisao',
        icon: CalendarCheck,
      },
      {
        // Estamos indo bem? Negócio, Aprendizagem e Operação, cada cartão uma pergunta.
        label: 'Indicadores',
        href: '/admin/indicadores',
        teaching: {},
        icon: ChartColumn,
      },
    ],
  },
  {
    id: 'pessoas',
    label: 'Pessoas',
    items: [
      {
        // A busca única e a ficha da família; as listas de alunos, pais, contas e bolsas são
        // abas dela.
        label: 'Famílias',
        href: '/admin/familias',
        icon: Users,
        alsoMatch: ['/admin/membros', '/admin/usuarios', '/admin/bolsas'],
      },
      {
        // Sistema Zero Escola (lote G): a equipe cria a escola, o contrato, as bibliotecas, as
        // cobranças e a implantação, e convida a gestão. A equipe lê; Admin muda (a borda confere).
        label: 'Escolas',
        href: '/admin/escolas',
        icon: School,
        roles: TEAM_ROLES,
      },
    ],
  },
  {
    id: 'conteudo',
    label: 'Conteúdo',
    items: [
      // Melhoria do admin, Lote 8: a esteira de cada conteúdo, da pauta à publicação.
      { label: 'Publicação', href: '/admin/publicacao', icon: ClipboardCheck, teaching: {} },
      // Trilhas por faixa (U4): as sete faixas, as áreas, a matriz de trilhas, os recursos das
      // ferramentas e a cobertura da BNCC. Uma organização só para o Kids, o Família e o Escola:
      // não segue o filtro de público. A equipe lê; a administração muda (o Members confere).
      {
        label: 'Faixas e trilhas',
        href: '/admin/faixas',
        icon: ChartColumnBig,
        teaching: { href: '/admin/faixas/guia' },
      },
      {
        label: 'Cursos',
        teaching: { href: '/admin/meus-cursos' },
        href: '/admin/membros/cursos',
        icon: BookOpen,
        // Conjuntos ficam guardados para o Escola: fora do menu, a tela ainda acende aqui.
        alsoMatch: ['/admin/membros/analises', '/admin/mapa-de-habilidades', '/admin/conjuntos'],
      },
      // P1-10: bibliotecas de atividades (autoria, revisão editorial e publicação).
      { label: 'Bibliotecas', href: '/admin/bibliotecas', icon: Library },
      { label: 'Oficinas', href: '/admin/oficinas', icon: CalendarDays },
      {
        label: 'Comunidade',
        href: '/admin/comunidade/servidores',
        icon: MessageSquareText,
        match: '/admin/comunidade',
        // Trilhas por faixa (U4): o Tema do mês (o desafio do Mural) mora nas abas da Comunidade.
        alsoMatch: ['/admin/professor/desafio'],
        badgeKey: 'moderacao',
      },
      // MP-48: as salas de jogo abertas, as denúncias das crianças e o uso. A equipe lê; encerrar
      // e decidir pedem a moderação (a borda e o serviço conferem). O chip: denúncias abertas.
      {
        label: 'Multiplayer',
        href: '/admin/conteudo/multiplayer',
        icon: Joystick,
        match: '/admin/conteudo/multiplayer',
        badgeKey: 'multiplayer',
      },
      {
        label: 'Ideias para experimentar',
        href: '/admin/ideias',
        icon: Lightbulb,
        roles: ADMINISTRACAO,
      },
      { label: 'Como fazer', href: '/admin/como-fazer', icon: LifeBuoy },
      { label: 'Jogo', href: '/admin/jogo', icon: Gamepad2 },
    ],
  },
  {
    id: 'negocio',
    label: 'Negócio',
    items: [
      {
        label: 'Vendas',
        href: '/admin/pagamentos/resumo',
        icon: CreditCard,
        match: '/admin/pagamentos',
        alsoMatch: ['/admin/notas-fiscais'],
      },
      {
        label: 'Ofertas e preços',
        href: '/admin/catalogo/ofertas',
        icon: Package,
        match: '/admin/catalogo',
      },
      {
        // Origem tem e-mails e faturamento: a aba é só da administração (25/11/2026); a equipe
        // abre o item direto em Campanhas.
        label: 'Origem das vendas',
        href: '/admin/origem-das-vendas',
        icon: Compass,
        alsoMatch: ['/admin/embaixadores'],
        fallbackHref: '/admin/embaixadores',
      },
      { label: 'Custos de uso', href: '/admin/ia', icon: Sparkles },
    ],
  },
  {
    id: 'configuracao',
    label: 'Configuração',
    items: [
      // Dono, substituto e prazo de cada fila, ausências e horas planejadas. A equipe vê e
      // registra a própria ausência; o resto é da administração (o Helpdesk confere).
      { label: 'Equipe e filas', href: '/admin/equipe', icon: UsersRound },
      // Fornecedores, ordem, modelo por uso e teto de gasto da IA (serviço de IA, 05/12/2026).
      // A equipe vê o que vale; só a administração salva (o gateway confere o papel).
      { label: 'Fornecedores de IA', href: '/admin/ia-fornecedores', icon: Bot },
      {
        label: 'Políticas',
        href: '/admin/autorizacoes',
        icon: ShieldCheck,
        alsoMatch: ['/admin/verificacao-de-idade', '/admin/responsabilidade-inicial'],
        roles: ADMINISTRACAO,
      },
      {
        label: 'Auditoria',
        href: '/admin/auditoria',
        icon: ScrollText,
        roles: ADMINISTRACAO,
      },
      {
        // A troca para o registro novo: o histórico de aprendizagem antigo (administração), a
        // sombra e o inventário dos direitos antigos e a virada das criações (administração).
        label: 'Transição',
        href: '/admin/historico-aprendizagem',
        icon: History,
        alsoMatch: ['/admin/membros/direitos', '/admin/virada-das-criacoes'],
        fallbackHref: '/admin/membros/direitos',
      },
    ],
  },
]

/**
 * Endereços que só a administração abre, mesmo quando o item dono é da equipe inteira (a aba
 * restrita de um item aberto). O gate do proxy e o `canAccessSection` somam esta lista aos
 * `roles` do grupo e do item.
 */
export const RESTRICTED_PATHS: readonly { prefix: string; roles: readonly string[] }[] = [
  { prefix: '/admin/ideias', roles: ADMINISTRACAO },
  { prefix: '/admin/origem-das-vendas', roles: ADMINISTRACAO },
  { prefix: '/admin/historico-aprendizagem', roles: ADMINISTRACAO },
  { prefix: '/admin/virada-das-criacoes', roles: ADMINISTRACAO },
]

/** Destino do item para a comunidade do filtro (o item com `platformHref` muda de tela). */
export function hrefForPlatform(item: NavItem, platform: Platform): string {
  return item.platformHref?.[platform] ?? item.href
}

/**
 * Destino do item para o papel e a comunidade: quem não abre o `href` (aba só da
 * administração) vai para o `fallbackHref`.
 */
export function hrefFor(item: NavItem, role: string, platform: Platform): string {
  const href = hrefForPlatform(item, platform)
  if (item.fallbackHref && !canAccessSection(role, href)) return item.fallbackHref
  return href
}

export interface SectionTab {
  label: string
  href: string
  /** Só estes papéis veem a aba. */
  roles?: readonly string[]
  /** Só aparece com esta comunidade no filtro. */
  platform?: Platform
}

/** A Caixa e as telas de cada fila, onde se responde (abas umas das outras). */
export const CAIXA_TABS: readonly SectionTab[] = [
  { label: 'Caixa', href: '/admin/caixa' },
  { label: 'Projetos', href: '/admin/professor/entregas' },
  { label: 'Projetos da Lenda', href: '/admin/professor/lenda' },
  { label: 'Recados', href: '/admin/professor/recados' },
  // Lote 10: a triagem das dúvidas das aulas (grupos por minuto e assunto).
  { label: 'Dúvidas das aulas', href: '/admin/duvidas' },
  { label: 'Atendimento', href: '/admin/atendimento' },
]

/** Pessoas: as listas que formam Famílias. */
export const FAMILIAS_TABS: readonly SectionTab[] = [
  { label: 'Famílias', href: '/admin/familias' },
  { label: 'Alunos', href: '/admin/membros' },
  { label: 'Pais', href: '/admin/membros/pais', platform: 'kids' },
  { label: 'Contas', href: '/admin/usuarios' },
  { label: 'XP e liga', href: '/admin/membros/ranking' },
  { label: 'Bolsas', href: '/admin/bolsas' },
]

export const CURSOS_TABS: readonly SectionTab[] = [
  { label: 'Cursos', href: '/admin/membros/cursos' },
  { label: 'Mapa de habilidades', href: '/admin/mapa-de-habilidades' },
  { label: 'Cenários 3D', href: '/molda/cenarios', roles: ADMINISTRACAO },
]

/** Faixas e trilhas (trilhas por faixa, U4). A edição de uma trilha abre fora das abas. */
export const FAIXAS_TABS: readonly SectionTab[] = [
  { label: 'Faixas', href: '/admin/faixas' },
  { label: 'Referencial pedagógico', href: '/admin/faixas/guia' },
  { label: 'Matriz de trilhas', href: '/admin/faixas/matriz' },
  { label: 'Atividades fora de trilha', href: '/admin/faixas/fora-de-trilha' },
  { label: 'Recursos das ferramentas', href: '/admin/faixas/recursos' },
  { label: 'Cobertura da BNCC', href: '/admin/faixas/cobertura' },
]

export const COMUNIDADE_TABS: readonly SectionTab[] = [
  { label: 'Clube e espaços', href: '/admin/comunidade/servidores' },
  { label: 'Moderação', href: '/admin/comunidade/moderacao' },
  { label: 'Tema do mês', href: '/admin/professor/desafio' },
]

export const VENDAS_TABS: readonly SectionTab[] = [
  { label: 'Resumo', href: '/admin/pagamentos/resumo' },
  { label: 'Vendas', href: '/admin/pagamentos/transacoes' },
  { label: 'Assinaturas', href: '/admin/pagamentos/assinaturas' },
  { label: 'Regularização', href: '/admin/pagamentos/regularizacao' },
  { label: 'Mensalidade da família', href: '/admin/pagamentos/mensalidade-familia' },
  { label: 'Saúde dos pagamentos', href: '/admin/pagamentos/operacoes' },
  { label: 'Notas fiscais', href: '/admin/notas-fiscais' },
]

export const OFERTAS_TABS: readonly SectionTab[] = [
  { label: 'Ofertas', href: '/admin/catalogo/ofertas' },
  { label: 'Produtos', href: '/admin/catalogo/produtos' },
  { label: 'Cupons', href: '/admin/catalogo/cupons' },
  // A tela mostra à equipe o próprio aviso de "área da gestão comercial": a aba fica para todos.
  { label: 'Preços familiares', href: '/admin/catalogo/familias', platform: 'kids' },
]

export const ORIGEM_TABS: readonly SectionTab[] = [
  { label: 'Origem', href: '/admin/origem-das-vendas', roles: ADMINISTRACAO },
  { label: 'Campanhas', href: '/admin/embaixadores' },
]

export const POLITICAS_TABS: readonly SectionTab[] = [
  { label: 'Autorizações', href: '/admin/autorizacoes' },
  { label: 'Verificação de idade', href: '/admin/verificacao-de-idade' },
  { label: 'Responsabilidade inicial', href: '/admin/responsabilidade-inicial' },
]

export const TRANSICAO_TABS: readonly SectionTab[] = [
  {
    label: 'Histórico de aprendizagem',
    href: '/admin/historico-aprendizagem',
    roles: ADMINISTRACAO,
  },
  // Os direitos são da Comunidade dos Criadores: a tela não segue o filtro de público.
  { label: 'Direitos', href: '/admin/membros/direitos' },
  // Lote V7b-admin: os passos da virada das criações (só a administração).
  { label: 'Virada das criações', href: '/admin/virada-das-criacoes', roles: ADMINISTRACAO },
]

/** As abas que o papel e a comunidade do filtro veem, na ordem da lista. */
export function visibleTabs(
  tabs: readonly SectionTab[],
  role: string,
  platform: Platform,
): SectionTab[] {
  return tabs.filter(
    (tab) =>
      (!tab.roles || tab.roles.includes(role)) && (!tab.platform || tab.platform === platform),
  )
}

/**
 * As telas que o professor abre (Lote 16). Todo o resto do painel é da equipe: para ele, o gate
 * é por lista de permitidos, não por lista de proibidos.
 */
export const TEACHING_PATHS = [
  '/admin/faixas/guia',
  '/admin/hoje',
  '/admin/duvidas',
  '/admin/indicadores',
  '/admin/publicacao',
  '/admin/meus-cursos',
] as const

const PROFESSOR = 'professor'

// Somente a sala individual. A agenda geral e as filas continuam restritas à equipe.
const TEACHING_ROOM =
  /^\/admin\/professor\/ao-vivo\/[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$/

/** O professor pode abrir este endereço? */
export function teachingMayOpen(pathname: string): boolean {
  return (
    TEACHING_ROOM.test(pathname) || TEACHING_PATHS.some((prefix) => prefixMatches(pathname, prefix))
  )
}

/** Grupos visíveis p/ o papel (filtra grupo E itens; grupo sem item visível some). */
export function visibleGroups(role: string): NavGroup[] {
  if (role === PROFESSOR)
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => item.teaching)
        .map((item) => ({ ...item, href: item.teaching?.href ?? item.href })),
    })).filter((group) => group.items.length > 0)
  return NAV_GROUPS.filter((group) => !group.roles || group.roles.includes(role))
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
    }))
    .filter((group) => group.items.length > 0)
}

function matchPrefixes(item: NavItem): readonly string[] {
  return [item.match ?? item.href, ...(item.alsoMatch ?? [])]
}

/** `/admin` só casa exato (é prefixo de tudo); os demais casam por segmento. */
function prefixMatches(pathname: string, prefix: string): boolean {
  if (prefix === '/admin') return pathname === '/admin'
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

interface ResolvedNav {
  group: NavGroup
  item: NavItem
}

/**
 * Item dono do path por LONGEST-PREFIX: /admin/membros/cursos/x pertence a
 * "Cursos" (conteudo), não a "Famílias" (pessoas): o prefixo mais longo vence.
 */
function resolveNav(pathname: string): ResolvedNav | null {
  let best: ResolvedNav | null = null
  let bestLength = -1
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      for (const prefix of matchPrefixes(item)) {
        if (prefixMatches(pathname, prefix) && prefix.length > bestLength) {
          best = { group, item }
          bestLength = prefix.length
        }
      }
    }
  }
  return best
}

/** href do item ativo p/ o path atual (null = nenhum item da nav é dono do path). */
export function activeHref(pathname: string): string | null {
  return resolveNav(pathname)?.item.href ?? null
}

/** Seção (grupo) dona do path atual: base do gate por área. */
export function sectionForPath(pathname: string): NavGroup['id'] | null {
  return resolveNav(pathname)?.group.id ?? null
}

function restrictionsFor(pathname: string): readonly (readonly string[])[] {
  return RESTRICTED_PATHS.filter((entry) => prefixMatches(pathname, entry.prefix)).map(
    (entry) => entry.roles,
  )
}

/**
 * O papel pode acessar o path? Combina `roles` do grupo e do item donos do path com as
 * restrições por endereço (`RESTRICTED_PATHS`); path fora da nav e sem restrição é liberado
 * (o gate binário do layout continua valendo).
 */
export function canAccessSection(role: string, pathname: string): boolean {
  if (role === PROFESSOR) return teachingMayOpen(pathname)
  for (const roles of restrictionsFor(pathname)) {
    if (!roles.includes(role)) return false
  }
  const resolved = resolveNav(pathname)
  if (!resolved) return true
  if (resolved.group.roles && !resolved.group.roles.includes(role)) return false
  if (resolved.item.roles && !resolved.item.roles.includes(role)) return false
  return true
}

/**
 * O path exige papel específico (grupo, item ou endereço com `roles`)? O gate do proxy só
 * paga a verificação de JWT quando true.
 */
export function pathIsRoleRestricted(pathname: string): boolean {
  if (restrictionsFor(pathname).length > 0) return true
  const resolved = resolveNav(pathname)
  return Boolean(resolved && (resolved.group.roles || resolved.item.roles))
}

/** Home do papel (1º item visível) — destino do redirect quando a seção é negada. */
export function homeForRole(role: string): string {
  return visibleGroups(role)[0]?.items[0]?.href ?? '/login'
}

/**
 * Rotas ESCOPADAS pelo filtro de público (Família × Kids): telas de ensino, comunidade e
 * negócio filtram pela comunidade escolhida. `/admin/membros` cobre alunos, ficha, criança,
 * análises e cursos (autoria). Infraestrutura compartilhada e auditoria conservam a indicação
 * explícita de visão compartilhada. Mesma régua de prefixo por segmento do `prefixMatches`.
 */
const PLATFORM_SCOPED_PREFIXES = [
  // Fora desta lista de propósito: o Hoje e a Caixa mostram as duas comunidades (a Caixa tem o
  // próprio filtro de público). As telas de cada fila seguem o filtro (`/admin/professor`).
  // A cobertura das seis habilidades é lida por comunidade (`audience=`).
  '/admin/mapa-de-habilidades',
  '/admin/verificacao-de-idade',
  '/admin/responsabilidade-inicial',
  '/admin/autorizacoes',
  '/admin/catalogo',
  '/admin/embaixadores',
  // Origem das vendas: as aquisições da comunidade do filtro (25/11/2026).
  '/admin/origem-das-vendas',
  '/admin/pagamentos/resumo',
  '/admin/pagamentos/transacoes',
  '/admin/pagamentos/assinaturas',
  '/admin/professor',
  '/admin/comunidade/moderacao',
  '/admin/membros',
  // Oficinas ao vivo: as turmas dos cursos ao vivo DA comunidade ativa (14/10/2026).
  '/admin/oficinas',
  // Como fazer: cada comunidade tem a sua biblioteca (`audience=` na API).
  '/admin/como-fazer',
] as const

/**
 * Dentro de um prefixo escopado, as telas que mostram as DUAS comunidades: a agenda de
 * Encontros (e as salas) lê os encontros sem filtro de comunidade, então o selo diz
 * "Família e Kids juntos" e o filtro some (23/10/2026).
 */
const BOTH_COMMUNITIES_PREFIXES = ['/admin/professor/ao-vivo'] as const

/**
 * Telas compartilhadas que mesmo assim têm um pedaço por comunidade: em Custos de uso, o
 * progresso do Pensa segue a comunidade; uso, custos e cotas são das duas.
 */
const MIXED_PREFIXES = ['/admin/ia'] as const

/** Dentro de um prefixo escopado, telas de uma comunidade fixa (o selo diz qual). */
const FIXED_COMMUNITY_PREFIXES = ['/admin/membros/direitos'] as const

export function pathIsPlatformScoped(pathname: string): boolean {
  // O editor aponta para um curso FIXO: trocar o filtro não troca a entidade.
  // A tela mostra a audiência canônica do próprio curso.
  if (pathname.startsWith('/admin/membros/cursos/')) return false
  if (FIXED_COMMUNITY_PREFIXES.some((prefix) => prefixMatches(pathname, prefix))) return false
  if (BOTH_COMMUNITIES_PREFIXES.some((prefix) => prefixMatches(pathname, prefix))) return false
  return PLATFORM_SCOPED_PREFIXES.some((prefix) => prefixMatches(pathname, prefix))
}

/** A tela compartilhada que ainda tem um pedaço por comunidade (o filtro aparece com aviso). */
export function pathIsPlatformMixed(pathname: string): boolean {
  return MIXED_PREFIXES.some((prefix) => prefixMatches(pathname, prefix))
}
