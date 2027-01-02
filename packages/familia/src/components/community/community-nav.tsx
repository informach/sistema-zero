'use client'

import { ArquipelagoNavLink } from '@sistemazero/member-shell/components/arquipelago-nav-link'
import { LessonMobileTopbar } from '@sistemazero/member-shell/components/lesson-ui/mobile-topbar'
import { StreakWidget } from '@sistemazero/member-shell/components/lesson-ui/streak-widget'
import { useLessonTabsHeight } from '@sistemazero/member-shell/lib/use-lesson-tabs-height'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { CircleHelp, Mail, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type CSSProperties, useEffect, useRef } from 'react'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { ChildAvatar } from '@/components/familia/child-tone'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { FrameChild } from '@/lib/frame-child'
import type { SessionUserWithAvatar } from '@/lib/types'
import { useAdultGamification } from './gamification-provider'
import {
  FOOTER_ITEMS,
  isNavItemActive,
  MOBILE_TABS,
  NAV_ITEMS,
  type NavItem,
  navParaPessoa,
} from './nav'
import { unreadLabel } from './recados-badge'
import { PersonAvatar, UserMenu } from './user-menu'

// `prefetch={false}` PROPOSITAL em todos os links (mesmo motivo do kids): rotas `force-dynamic` +
// ida ao gateway numa réplica ÚNICA. O prefetch automático de todos os links do menu a cada página
// vira tempestade de RSC/gateway; a navegação busca sob demanda.

/** O id do menu lateral (a alça aponta para ele) e a largura dele, que a alça acompanha. */
export const COMMUNITY_SIDEBAR_ID = 'community-sidebar'
// O trilho marinho de 248 px da Mesa da família (15/12/2026). Em px de propósito: a letra-base do
// Família (18 px) e a da aula (16 px) são diferentes, e o menu é o mesmo nas duas.
export const COMMUNITY_SIDEBAR_WIDTH = '248px'
export const communitySidebarWidth = (_lesson: boolean) => COMMUNITY_SIDEBAR_WIDTH

/**
 * O MENU LATERAL do Família (Mesa da família, 15/12/2026), do `lg` para cima: o trilho marinho com
 * a logo, os cinco destinos (Minha família só com perfil de criança, com o número de decisões em
 * amarelo), o bloco "Crianças" (cada criança na cor da faixa, com o link para a página dela) e, no
 * pé, Recados com os não lidos, Ajuda, Conta e o cartão da pessoa, que abre o menu do perfil. O
 * item da página atual é a pílula branca com a tinta marinho e o `aria-current`.
 *
 * `collapsed` (27/10/2026): nas telas de foco o menu recolhe (a alça mora no `CommunityFrame`). A
 * coluna encolhe até zero enquanto o conteúdo, de largura fixa, desliza junto para fora da tela:
 * sem `overflow-hidden`, porque o menu do perfil abre mais largo que a coluna.
 */
export function CommunitySidebar({
  user,
  unread,
  decisoes = 0,
  criancas = [],
  nickname = null,
  collapsed = false,
  lesson = false,
  arquipelagoLiberado = false,
  temCrianca = true,
}: {
  user: SessionUserWithAvatar
  unread: number
  /** As decisões que esperam pela pessoa: o número amarelo em Minha família. */
  decisoes?: number
  criancas?: readonly FrameChild[]
  /** O apelido público, embaixo do nome no cartão da pessoa. */
  nickname?: string | null
  collapsed?: boolean
  lesson?: boolean
  arquipelagoLiberado?: boolean
  temCrianca?: boolean
}) {
  const pathname = usePathname() ?? ''

  return (
    <aside
      id={COMMUNITY_SIDEBAR_ID}
      inert={collapsed}
      aria-hidden={collapsed || undefined}
      className={cn(
        'sticky top-0 z-30 hidden h-dvh shrink-0 transition-[width] duration-300 ease-in-out motion-reduce:transition-none',
        'sz-community-chrome sz-community-menu',
        lesson ? 'md:block' : 'lg:block',
        collapsed ? 'w-0' : 'w-(--sz-menu-width)',
      )}
      style={
        {
          '--sz-menu-width': communitySidebarWidth(lesson),
        } as CSSProperties
      }
    >
      <div
        className={cn(
          'sz-palco flex h-full w-(--sz-menu-width) flex-col gap-1 bg-(--topo) bg-none px-[14px] py-[22px] text-(--texto-claro) transition-[translate,opacity] duration-300 ease-in-out motion-reduce:transition-none',
          collapsed ? '-translate-x-full opacity-0' : 'translate-x-0 opacity-100',
        )}
      >
        <Link
          href="/"
          prefetch={false}
          aria-label="Início"
          className="mx-[10px] mt-[-7px] mb-[11px] flex min-h-[44px] items-center self-start rounded-[0.6rem]"
        >
          <SystemLogo system="familia" surface="escuro" priority className="h-[22px] w-auto" />
        </Link>
        {/* Só a lista rola numa janela baixa: Recados, Ajuda, Conta e o cartão ficam no pé. */}
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          <nav aria-label="Principal" className="flex flex-col gap-1">
            {navParaPessoa(NAV_ITEMS, temCrianca).map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={isNavItemActive(item, pathname)}
                badge={item.href === FAMILIA_ROUTES.minhaFamilia ? decisoes : 0}
                badgeLabel={decisionsLabel}
              />
            ))}
          </nav>
          {temCrianca && criancas.length > 0 ? (
            <nav
              aria-label="Crianças"
              className="mx-1 mt-[10px] flex flex-col gap-1 rounded-[14px] bg-(--carta) p-3"
            >
              <span className="sz-kicker px-2 pb-1 text-(--texto-claro-2)">Crianças</span>
              {criancas.map((child) => {
                const href = childHref(child.id)
                const active = pathname === href || pathname.startsWith(`${href}/`)
                return (
                  <ArquipelagoNavLink
                    key={child.id}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(sidebarItemClass(active), 'gap-2.5 px-2 py-1.5')}
                  >
                    <ChildAvatar name={child.name} band={child.band} size="sm" />
                    <span className="min-w-0 flex-1 truncate">{child.name}</span>
                  </ArquipelagoNavLink>
                )
              })}
            </nav>
          ) : null}
        </div>
        <nav aria-label="Recados, ajuda e conta" className="flex shrink-0 flex-col gap-1 pt-3">
          {FOOTER_ITEMS.map((item) => (
            <SidebarLink
              key={item.href}
              item={item}
              active={isNavItemActive(item, pathname)}
              badge={item.href === '/recados' ? unread : 0}
              badgeLabel={unreadLabel}
            />
          ))}
        </nav>
        <div className="shrink-0 pt-2">
          <UserMenu
            user={user}
            variant="card"
            unread={unread}
            nickname={nickname}
            arquipelagoLiberado={arquipelagoLiberado}
          />
        </div>
      </div>
    </aside>
  )
}

/** O que o leitor de tela ouve no item Minha família com decisões esperando. */
function decisionsLabel(count: number): string {
  return count === 1
    ? 'Minha família, 1 decisão esperando por você'
    : `Minha família, ${count} decisões esperando por você`
}

function sidebarItemClass(active: boolean) {
  return cn(
    'flex min-h-[2.45rem] items-center gap-3 rounded-[12px] px-3 py-[0.6rem] font-bold text-[0.85rem] no-underline transition-colors',
    active
      ? 'bg-(--menu-ativo) text-(--menu-ativo-tinta)'
      : 'text-(--texto-claro) hover:bg-(--carta) hover:text-(--menu-ativo)',
  )
}

/** O número amarelo: decisões em Minha família, não lidos em Recados. */
function StarCount({ count, className }: { count: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid min-w-[1.2rem] place-items-center rounded-full bg-(--estrela) px-[0.45rem] font-extrabold text-(--parte-conta) text-[0.7rem] leading-[1.35]',
        className,
      )}
    >
      {count > 9 ? '9+' : count}
    </span>
  )
}

function SidebarLink({
  item,
  active,
  badge = 0,
  badgeLabel,
}: {
  item: NavItem
  active: boolean
  /** O número ao lado do nome (decisões ou recados não lidos). */
  badge?: number
  badgeLabel?: (count: number) => string
}) {
  const Icon = item.icon
  return (
    <ArquipelagoNavLink
      href={item.href}
      aria-current={active ? 'page' : undefined}
      aria-label={badge > 0 && badgeLabel ? badgeLabel(badge) : undefined}
      className={sidebarItemClass(active)}
    >
      <Icon className="size-[1.3rem] shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{item.label}</span>
      {badge > 0 ? <StarCount count={badge} className="ml-auto" /> : null}
    </ArquipelagoNavLink>
  )
}

/**
 * A barra do topo do celular e do tablet (abaixo do `lg`): a logo, Recados (ícone com o selo) e a
 * foto que abre o menu do perfil, onde ficam também Conta e Ajuda. A navegação mora nas abas de
 * baixo. `compact` é a sala ao vivo:
 * a mesma barra em toda largura, sem menu lateral nem abas, porque a sala desenha a própria barra
 * fixa embaixo.
 */
export function CommunityTopBar({
  user,
  unread,
  compact = false,
  lesson = false,
  arquipelagoLiberado = false,
}: {
  user: SessionUserWithAvatar
  unread: number
  compact?: boolean
  lesson?: boolean
  arquipelagoLiberado?: boolean
}) {
  const pathname = usePathname() ?? ''
  const recadosActive = pathname === '/recados' || pathname.startsWith('/recados/')
  const maisActive = pathname === FAMILIA_ROUTES.mais
  // Só volte no histórico se esta barra abriu a página na mesma aba. Uma entrada
  // direta ou um recarregamento continua oferecendo uma saída segura para o Início.
  const router = useRouter()
  const abriuAqui = useRef(false)
  useEffect(() => {
    if (!maisActive) abriuAqui.current = false
  }, [maisActive])
  const gamification = useAdultGamification()
  if (lesson)
    return (
      <LessonMobileTopbar
        brand={
          <Link
            href="/"
            prefetch={false}
            aria-label="Início"
            className="flex min-h-[44px] shrink-0 items-center"
          >
            <SystemLogo
              system="familia"
              surface="claro"
              priority
              className="w-[150px] max-[440px]:w-[112px]"
            />
          </Link>
        }
      >
        {gamification?.progress ? (
          <div className="hidden min-[440px]:contents">
            <StreakWidget gamification={gamification.progress} compact />
          </div>
        ) : null}
        <Link
          href="/ajuda"
          prefetch={false}
          aria-label="Ajuda"
          className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-(--menu-vidro) text-(--menu-texto) transition-colors hover:bg-muted hover:text-foreground"
        >
          <CircleHelp className="size-4" aria-hidden />
        </Link>
        <Link
          href="/recados"
          prefetch={false}
          aria-label={unreadLabel(unread)}
          className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-(--menu-vidro) text-(--menu-texto) transition-colors hover:bg-muted hover:text-foreground"
        >
          <Mail className="size-5" aria-hidden />
          {unread > 0 ? (
            <span className="absolute top-0 right-0 rounded-full bg-primary px-1 text-primary-foreground text-xs">
              {unread > 9 ? '9+' : unread}
            </span>
          ) : null}
        </Link>
        <UserMenu user={user} unread={unread} arquipelagoLiberado={arquipelagoLiberado} />
      </LessonMobileTopbar>
    )
  return (
    <header
      className={cn('sticky top-0 z-40 bg-(--topo) text-(--texto-claro)', !compact && 'lg:hidden')}
    >
      <div className="flex min-h-[3.9rem] items-center justify-between gap-3 px-4 py-2.5">
        {maisActive && !compact ? (
          // Em "Você" a barra vira o título da página com o fechar (prancha MaisCelular).
          <>
            <span aria-hidden className="font-black text-(--menu-ativo) text-[1.2rem]">
              Você
            </span>
            <Link
              href="/"
              prefetch={false}
              aria-label="Fechar"
              replace
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.altKey ||
                  event.shiftKey ||
                  event.button !== 0
                )
                  return
                if (abriuAqui.current) {
                  event.preventDefault()
                  router.back()
                }
              }}
              className="grid size-[2.45rem] place-items-center rounded-[12px] bg-(--carta) text-(--menu-ativo)"
            >
              <X className="size-[1.3rem]" aria-hidden />
            </Link>
          </>
        ) : (
          <>
            <Link
              href="/"
              prefetch={false}
              aria-label="Início"
              className="flex min-h-[44px] min-w-0 items-center"
            >
              <SystemLogo
                system="familia"
                surface="escuro"
                priority
                className="h-[18px] w-auto max-w-full object-contain"
              />
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/recados"
                prefetch={false}
                aria-current={recadosActive ? 'page' : undefined}
                aria-label={unreadLabel(unread)}
                className={cn(
                  'relative grid size-[2.45rem] place-items-center rounded-[12px] bg-(--carta) text-(--menu-ativo)',
                  recadosActive && 'shadow-[inset_0_0_0_2px_var(--menu-ativo)]',
                )}
              >
                <Mail className="size-[1.3rem]" aria-hidden />
                {unread > 0 ? (
                  <StarCount
                    count={unread}
                    className="absolute top-[0.2rem] right-[0.2rem] min-w-[1rem] px-1 text-[0.62rem]"
                  />
                ) : null}
              </Link>
              {compact ? (
                <UserMenu user={user} unread={unread} arquipelagoLiberado={arquipelagoLiberado} />
              ) : (
                <Link
                  href={FAMILIA_ROUTES.mais}
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.altKey ||
                      event.shiftKey ||
                      event.button !== 0
                    )
                      return
                    event.preventDefault()
                    abriuAqui.current = true
                    router.push(FAMILIA_ROUTES.mais)
                  }}
                  prefetch={false}
                  aria-label="Você: conta, ajuda e mais"
                  className="grid size-[2.45rem] place-items-center rounded-full"
                >
                  <PersonAvatar
                    user={user}
                    tone="estrela"
                    className="size-[1.8rem] text-[0.72rem]"
                  />
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  )
}

/**
 * As ABAS de baixo do celular (abaixo do `lg`, Mesa da família): claras, com os cinco destinos do
 * menu lateral (Família só com perfil de criança) e a aba atual numa pílula azul-clara com a tinta
 * marinho. A aba "Mais" saiu: o avatar da barra do topo abre "Você".
 */
export function CommunityTabs({
  lesson = false,
  temCrianca = true,
}: {
  lesson?: boolean
  temCrianca?: boolean
}) {
  const pathname = usePathname() ?? ''
  const navigation = useRef<HTMLElement>(null)

  // Só a aula posiciona o rodapé pela altura das abas. Nas outras páginas a barra
  // pode alternar entre visível e oculta ao surgir a rolagem no limite de 1024 px.
  useLessonTabsHeight(lesson ? navigation : null)

  const tabs = navParaPessoa(MOBILE_TABS, temCrianca)
  const tabClass = (active: boolean) =>
    cn(
      'flex min-h-[2.9rem] min-w-0 flex-col items-center justify-center gap-[3px] rounded-[12px] font-extrabold text-[0.667rem] leading-tight no-underline transition-colors',
      active
        ? 'bg-(--parte-aprender-suave) text-(--parte-conta)'
        : 'text-muted-foreground hover:text-foreground',
    )

  return (
    <nav
      ref={navigation}
      aria-label="Principal"
      style={{
        gridTemplateColumns: `repeat(${tabs.length - 1}, minmax(0, 1fr)) minmax(max-content, 1fr)`,
      }}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 grid border-border border-t bg-card px-1 pt-1.5 pb-[calc(0.55rem+env(safe-area-inset-bottom))]',
        lesson ? 'md:hidden' : 'lg:hidden',
      )}
    >
      {tabs.map((item) => {
        const Icon = item.icon
        const current = isNavItemActive(item, pathname)
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            aria-current={current ? 'page' : undefined}
            aria-label={item.shortLabel ? item.label : undefined}
            className={tabClass(current)}
          >
            <Icon className="size-[1.3rem]" aria-hidden />
            <span className="max-w-full truncate">{item.shortLabel ?? item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
