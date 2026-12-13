'use client'

import { ArquipelagoNavLink } from '@sistemazero/member-shell/components/arquipelago-nav-link'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { LessonMobileTopbar } from '@sistemazero/member-shell/components/lesson-ui/mobile-topbar'
import { StreakWidget } from '@sistemazero/member-shell/components/lesson-ui/streak-widget'
import { useLessonTabsHeight } from '@sistemazero/member-shell/lib/use-lesson-tabs-height'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { CircleHelp, Mail } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { type CSSProperties, useRef } from 'react'
import { cn } from '@/lib/cn'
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
import { UserMenu } from './user-menu'

// `prefetch={false}` PROPOSITAL em todos os links (mesmo motivo do kids): rotas `force-dynamic` +
// ida ao gateway numa réplica ÚNICA. O prefetch automático de todos os links do menu a cada página
// vira tempestade de RSC/gateway; a navegação busca sob demanda.

/** O id do menu lateral (a alça aponta para ele) e a largura dele, que a alça acompanha. */
export const COMMUNITY_SIDEBAR_ID = 'community-sidebar'
// O menu claro de 240 px do Realizador (redesenho de 12/12/2026). Em px de propósito: a letra-base
// do Família (18 px) e a da aula (16 px) são diferentes, e o menu é o mesmo nas duas.
export const COMMUNITY_SIDEBAR_WIDTH = '240px'
export const communitySidebarWidth = (_lesson: boolean) => COMMUNITY_SIDEBAR_WIDTH

/**
 * O MENU LATERAL do Família (redesenho pelo perfil Realizador, 12/12/2026), do `lg` para cima: o
 * menu claro de 240 px com a logo, os destinos com ícone E texto (Minha família só com perfil de
 * criança) e, no pé, Recados com os não lidos, Ajuda, Conta e o cartão da pessoa, que abre o menu
 * do perfil. O item da página atual ganha o fundo suave da cor da paleta e o `aria-current`.
 *
 * `collapsed` (27/10/2026): nas telas de foco o menu recolhe (a alça mora no `CommunityFrame`). A
 * coluna encolhe até zero enquanto o conteúdo, de largura fixa, desliza junto para fora da tela:
 * sem `overflow-hidden`, porque o menu do perfil abre mais largo que a coluna.
 */
export function CommunitySidebar({
  user,
  unread,
  collapsed = false,
  lesson = false,
  arquipelagoLiberado = false,
  temCrianca = true,
}: {
  user: SessionUserWithAvatar
  unread: number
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
          'sz-palco flex h-full w-(--sz-menu-width) flex-col gap-1 border-(--linha-escura) border-r bg-(--topo) bg-none px-3 py-5 transition-[translate,opacity] duration-300 ease-in-out motion-reduce:transition-none',
          collapsed ? '-translate-x-full opacity-0' : 'translate-x-0 opacity-100',
        )}
      >
        <Link
          href="/"
          prefetch={false}
          aria-label="Início"
          className="mb-4 flex items-center rounded-[calc(0.6*var(--sz-community-rem,1rem))] px-3 py-1"
        >
          <SystemLogo
            system="familia"
            surface="claro"
            priority
            className="w-[calc(11*var(--sz-community-rem,1rem))]"
          />
        </Link>
        {/* Só a lista rola numa janela baixa: Conta, Ajuda e o cartão da pessoa ficam no pé. */}
        <nav aria-label="Principal" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          {navParaPessoa(NAV_ITEMS, temCrianca).map((item) => (
            <SidebarLink key={item.href} item={item} active={isNavItemActive(item, pathname)} />
          ))}
        </nav>
        <nav aria-label="Recados, ajuda e conta" className="flex shrink-0 flex-col gap-1 pt-3">
          {FOOTER_ITEMS.map((item) => (
            <SidebarLink
              key={item.href}
              item={item}
              active={isNavItemActive(item, pathname)}
              badge={item.href === '/recados' ? unread : 0}
            />
          ))}
        </nav>
        <div className="shrink-0 pt-3">
          <UserMenu
            user={user}
            variant="card"
            unread={unread}
            arquipelagoLiberado={arquipelagoLiberado}
          />
        </div>
      </div>
    </aside>
  )
}

function sidebarItemClass(active: boolean) {
  return cn(
    'flex min-h-[calc(2.8*var(--sz-community-rem,1rem))] items-center gap-3.5 rounded-[calc(0.7*var(--sz-community-rem,1rem))] px-3.5 font-bold text-[calc(0.95*var(--sz-community-rem,1rem))] no-underline transition-colors',
    active
      ? 'bg-(--menu-ativo) text-(--menu-ativo-tinta)'
      : 'text-(--texto-claro-2) hover:bg-(--carta) hover:text-(--texto-claro)',
  )
}

function SidebarLink({
  item,
  active,
  badge = 0,
}: {
  item: NavItem
  active: boolean
  /** Os não lidos de Recados: o número ao lado do nome. */
  badge?: number
}) {
  const Icon = item.icon
  return (
    <ArquipelagoNavLink
      href={item.href}
      aria-current={active ? 'page' : undefined}
      aria-label={badge > 0 ? unreadLabel(badge) : undefined}
      className={sidebarItemClass(active)}
    >
      <Icon className="size-6 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{item.label}</span>
      {badge > 0 ? (
        <span
          aria-hidden
          className="inline-grid h-[calc(1.3*var(--sz-community-rem,1rem))] min-w-[calc(1.3*var(--sz-community-rem,1rem))] place-items-center rounded-full bg-(--cta) px-1 font-bold text-(--cta-tinta) text-[calc(0.8*var(--sz-community-rem,1rem))]"
        >
          {badge > 9 ? '9+' : badge}
        </span>
      ) : null}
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
  const gamification = useAdultGamification()
  if (lesson)
    return (
      <LessonMobileTopbar
        brand={
          <Link
            href="/"
            prefetch={false}
            aria-label="Início"
            className="flex shrink-0 items-center"
          >
            <SystemLogo system="familia" surface="claro" priority className="w-[150px]" />
          </Link>
        }
      >
        {gamification?.progress ? (
          <StreakWidget gamification={gamification.progress} compact />
        ) : null}
        <Link
          href="/ajuda"
          prefetch={false}
          aria-label="Como fazer"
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
      className={cn('sticky top-0 z-40 bg-background text-foreground', !compact && 'lg:hidden')}
    >
      <div className="flex min-h-[calc(3.4*var(--sz-community-rem,1rem))] items-center justify-between gap-3 px-4">
        <Link href="/" prefetch={false} aria-label="Início" className="flex shrink-0 items-center">
          <SystemLogo
            system="familia"
            surface="claro"
            priority
            className="w-[calc(8.5*var(--sz-community-rem,1rem))]"
          />
        </Link>
        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            href="/recados"
            prefetch={false}
            aria-current={recadosActive ? 'page' : undefined}
            aria-label={unreadLabel(unread)}
            className={cn(
              'relative inline-flex h-[calc(2.4*var(--sz-community-rem,1rem))] items-center gap-2 rounded-[calc(0.6*var(--sz-community-rem,1rem))] border border-border bg-card px-3 font-bold text-foreground text-[calc(0.9*var(--sz-community-rem,1rem))]',
              recadosActive && 'shadow-[inset_0_0_0_2px_var(--menu-ativo)]',
            )}
          >
            <Mail className="size-5" aria-hidden />
            <span className={compact ? 'hidden sm:inline' : 'sr-only'}>Recados</span>
            {unread > 0 ? (
              <span
                aria-hidden
                className="inline-grid h-[calc(1.3*var(--sz-community-rem,1rem))] min-w-[calc(1.3*var(--sz-community-rem,1rem))] place-items-center rounded-full bg-(--cta) px-1 font-bold text-(--cta-tinta) text-[calc(0.85*var(--sz-community-rem,1rem))]"
              >
                {unread > 9 ? '9+' : unread}
              </span>
            ) : null}
          </Link>
          <UserMenu user={user} unread={unread} arquipelagoLiberado={arquipelagoLiberado} />
        </div>
      </div>
    </header>
  )
}

/**
 * As ABAS de baixo do celular (abaixo do `lg`), claras como no Realizador: Início, Família (só com
 * perfil de criança), Aprender, Criar e Mais, com ícone E texto. A página Mais junta Recados,
 * Comunidade, progresso, oficinas, certificados, compras, Conta e Ajuda.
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

  // O rodapé fixo da aula fica logo acima destas abas: elas publicam a altura medida (a mesma régua
  // da barra do Kids, no member-shell).
  useLessonTabsHeight(navigation)

  const tabClass = (active: boolean) =>
    cn(
      lesson
        ? 'flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 py-1.5 font-bold text-[calc(0.68*var(--sz-community-rem,1rem))] tracking-tight transition-colors'
        : 'flex min-h-[var(--sz-community-tab-min-height,calc(3.2*var(--sz-community-rem,1rem)))] min-w-0 flex-auto flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-2 font-semibold text-[calc(0.74*var(--sz-community-rem,1rem))] leading-tight no-underline',
      active ? 'text-(--cta)' : 'text-(--legenda-clara) hover:text-(--texto-claro)',
    )

  return (
    <nav
      ref={navigation}
      aria-label="Principal"
      className={cn(
        // Larguras pelo nome ("Comunidade" é a mais longa), como nas telas da proposta.
        'sz-palco fixed inset-x-0 bottom-0 z-40 flex justify-around border-(--linha-escura) border-t bg-(--topo) bg-none px-1 pb-[env(safe-area-inset-bottom)]',
        lesson ? 'md:hidden' : 'lg:hidden',
      )}
    >
      {navParaPessoa(MOBILE_TABS, temCrianca).map((item) => {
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
            <Icon className="size-6" aria-hidden />
            <span className="max-w-full truncate px-0.5">{item.shortLabel ?? item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
