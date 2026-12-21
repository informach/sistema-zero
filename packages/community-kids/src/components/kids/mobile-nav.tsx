'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { ArquipelagoNavLink } from '@sistemazero/member-shell/components/arquipelago-nav-link'
import { LessonMobileTopbar } from '@sistemazero/member-shell/components/lesson-ui/mobile-topbar'
import { useLessonTabsHeight } from '@sistemazero/member-shell/lib/use-lesson-tabs-height'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { bandVisual } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import type { GamificationMeView, SessionUserWithAvatar } from '@/lib/types'
import { bandTabletBar } from './faisca/faisca-nav'
import { corDa, FAISCA_PARTE_DO_MENU } from './faisca/faisca-parts'
import { HelpShortcut } from './help-shortcut'
import { KidsLogo } from './kids-logo'
import {
  isNavActive,
  NAV_ITEMS,
  type NavChild,
  type NavItem,
  type NavWalls,
  navMatch,
  platformNavItems,
  visibleChildren,
  visibleNavItems,
} from './nav'
import { RecadosBell } from './recados-bell'
import { StreakWidget } from './streak-widget'
import { useNavigationFocus } from './use-navigation-focus'
import { UserMenu } from './user-menu'

/**
 * Top bar do mobile: logo + streak/XP compactos + menu do avatar (tema/sair
 * acessíveis fora do desktop). `gamification` é best-effort (`null` esconde).
 * Escura como o menu do desktop (a âncora do Pen, 11/09/2026): no celular é ela que faz
 * o papel do menu, então a página continua com um fundo só e a âncora em cima.
 */
export function MobileTopbar({
  user,
  gamification,
  avatarPhotoUrl = null,
  parentAreaHref,
  bandLabel = null,
  presentationBand = gamification?.platform?.presentationBand ?? null,
}: {
  user: SessionUserWithAvatar
  gamification: GamificationMeView | null
  /** Foto (snapshot) do avatar 3D do perfil ativo — `null` mostra o personagem padrão. */
  avatarPhotoUrl?: string | null
  /** A "Área dos pais" do menu do avatar: o login do Sistema Zero Família. */
  parentAreaHref?: string
  /** O nome da faixa da criança (no menu do avatar). */
  bandLabel?: string | null
  presentationBand?: AgeBand | null
}) {
  const pathname = usePathname()
  const { galleryNav } = useNavigationFocus()
  return (
    <LessonMobileTopbar
      until={bandTabletBar(presentationBand, pathname, galleryNav) ? 'lg' : 'md'}
      brand={
        <Link
          href="/"
          aria-label="Início"
          className="flex min-w-0 flex-1 items-center"
          prefetch={false}
        >
          <KidsLogo fundo="escuro" />
        </Link>
      }
    >
      {gamification ? <StreakWidget gamification={gamification} compact /> : null}
      <HelpShortcut variant="icon" label={kidsPlatformPresentation(presentationBand).helpLabel} />
      <RecadosBell />
      <UserMenu
        user={user}
        gamification={gamification}
        avatarPhotoUrl={avatarPhotoUrl}
        parentAreaHref={parentAreaHref}
        bandLabel={bandLabel}
      />
    </LessonMobileTopbar>
  )
}

/**
 * A gaveta da aba: os mesmos destinos do accordion do desktop, no gesto que o celular
 * já usa. `useModalA11y` dá o foco preso, o Esc, a devolução do foco para a aba e o
 * lock de rolagem refcontado (o mesmo das celebrações).
 */
function NavDrawer({
  item,
  filhos,
  pathname,
  onClose,
  tabletBar,
}: {
  item: NavItem
  filhos: NavChild[]
  pathname: string
  onClose: () => void
  /** A barra de baixo vale até 1023px (Construtor no tablet em pé): a gaveta acompanha. */
  tabletBar: boolean
}) {
  const cardRef = useModalA11y<HTMLDivElement>({ open: true, onClose })
  return (
    <div className={cn('fixed inset-0 z-40', tabletBar ? 'lg:hidden' : 'md:hidden')}>
      {/* O véu fecha no toque fora, como nas modais da casa. */}
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label={item.label}
        tabIndex={-1}
        // Acima da barra de abas (que é `fixed` e tem a área segura do aparelho): a altura MEDIDA
        // dela, porque a aba com o ladrilho é mais alta que a de sempre.
        className="kids-menu absolute inset-x-0 bottom-0 mb-[var(--sz-lesson-tabs-height,calc(3.5rem+env(safe-area-inset-bottom)))] rounded-t-[1.25rem] bg-(--menu) px-3 pt-3 pb-4 outline-none"
      >
        <p className="px-3 pb-2 font-extrabold text-(--menu-texto) text-xs uppercase tracking-[0.12em]">
          {item.label}
        </p>
        <ul className="flex flex-col gap-1">
          {filhos.map((child) => {
            const ChildIcon = child.icon
            const active = isNavActive(pathname, child.href)
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  prefetch={false}
                  onClick={onClose}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-12 items-center gap-3 rounded-[0.75rem] px-3 font-semibold text-base transition-colors',
                    active ? 'kids-marca' : 'text-(--menu-texto)',
                  )}
                >
                  <ChildIcon
                    className={cn('size-5 shrink-0', !active && 'text-(--menu-icone)')}
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  {child.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/**
 * Tab bar inferior do mobile (estilo Duolingo): 5 abas grandes ícone + label
 * (07/2026 — eram os 9 itens da sidebar, alvos minúsculos p/ mãos pequenas;
 * o resto vive no hub "Criar"). Mesmo desenho do menu do desktop (telas-modelo de
 * 11/09/2026): escura, ícone de TRAÇO, e a aba ativa numa pílula na cor de ação atrás
 * do ícone, com o rótulo na ação clara (a de sobre o escuro: a cor de ação crua dava
 * 3,2:1 no navy).
 */
export function MobileTabbar({
  tools = null,
  arquipelagoLiberado = false,
  rankingShown = true,
  presentationBand = null,
  walls = null,
}: {
  tools?: CreativeToolId[] | null
  arquipelagoLiberado?: boolean
  /** O ranking está ligado para a criança (`rankingShownFor`); desligado, a aba some. */
  rankingShown?: boolean
  presentationBand?: AgeBand | null
  /** Os murais da criança (lote 17); `null` (leitura falha ou sem perfil) = o menu de hoje. */
  walls?: NavWalls | null
}) {
  const pathname = usePathname()
  // A gaveta aberta (a aba com destinos por dentro). Fecha ao navegar: no celular a
  // página nova já é a resposta do toque.
  const [gaveta, setGaveta] = useState<string | null>(null)
  // O rodapé fixo da aula fica logo acima desta barra: ela publica a altura MEDIDA (~65px com o
  // ícone, o rótulo e a borda; o `3.5rem` de reserva do tema deixava o rodapé 9px por baixo dela).
  const barra = useRef<HTMLElement>(null)
  useLessonTabsHeight(barra)
  // biome-ignore lint/correctness/useExhaustiveDependencies: navegar fecha a gaveta
  useEffect(() => setGaveta(null), [pathname])
  // ⚠️ A barra é `md:hidden` (ou `lg:hidden` com a barra do tablet das faixas da proposta
  // visual), então a partir desse limite a gaveta SOME da tela — mas o
  // `useModalA11y` continuaria com o foco preso e a rolagem travada, e a criança ficaria
  // com a página morta sem ver o que a prendeu. Não é caso de laboratório: tablet de
  // 768x1024 cruza esse limiar só de girar.
  const { galleryNav } = useNavigationFocus()
  const tabletBar = bandTabletBar(presentationBand, pathname, galleryNav)
  useEffect(() => {
    const mq = window.matchMedia(tabletBar ? '(min-width: 1024px)' : '(min-width: 768px)')
    const fechar = () => {
      if (mq.matches) setGaveta(null)
    }
    fechar()
    mq.addEventListener('change', fechar)
    return () => mq.removeEventListener('change', fechar)
  }, [tabletBar])
  const destinations = platformNavItems(presentationBand)
  const game = NAV_ITEMS.find((item) => item.href === '/arquipelago')
  // Preserve the existing licensed/staff game shortcut independently of the age presentation.
  if (arquipelagoLiberado && game) destinations.splice(2, 0, game)
  const itens = visibleNavItems(destinations, {
    arquipelagoLiberado,
    rankingShown,
    walls,
  })
  const aberta = itens.find((item) => item.href === gaveta) ?? null
  const filhosAbertos = aberta ? visibleChildren(aberta, tools, walls) : []
  const faisca = bandVisual(presentationBand) !== null

  return (
    <>
      {aberta && filhosAbertos.length ? (
        <NavDrawer
          item={aberta}
          filhos={filhosAbertos}
          pathname={pathname}
          onClose={() => setGaveta(null)}
          tabletBar={tabletBar}
        />
      ) : null}
      <nav
        ref={barra}
        aria-label="Navegação principal"
        className={cn(
          'fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-(--menu-2) border-t bg-(--menu) pb-[env(safe-area-inset-bottom)]',
          tabletBar ? 'lg:hidden' : 'md:hidden',
        )}
      >
        {/* `prefetch={false}`: mesmo motivo da sidebar — rotas `force-dynamic` + gateway numa réplica
          única não aguentam o prefetch de todos os itens a cada página (tempestade de 502/ERR_HTTP2). */}
        {itens.map((item) => {
          const filhos = visibleChildren(item, tools, walls)
          const active = isNavActive(pathname, item.href, navMatch(item))
          const Icon = item.icon
          const conteudo = faisca ? (
            <>
              {/* Faísca, Explorador e Construtor: o ladrilho colorido da parte, como no menu do computador. */}
              <span
                aria-hidden="true"
                className={cn(
                  'fx-ladrilho size-12 rounded-[0.9rem]',
                  active && 'outline-3 outline-(--pen-acao-clara) outline-offset-2',
                )}
                style={corDa(FAISCA_PARTE_DO_MENU[item.href] ?? 'inicio')}
              >
                <Icon className="size-6" strokeWidth={2.25} />
              </span>
              <span className="max-w-full truncate font-extrabold text-sm">
                {item.mobileLabel ?? item.label}
              </span>
            </>
          ) : (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  'grid h-8 w-12 place-items-center rounded-full transition-colors',
                  active && 'kids-marca',
                )}
              >
                <Icon className="size-5" />
              </span>
              {/* Com o jogo liberado são seis abas: o rótulo corta em vez de encostar no vizinho. */}
              <span className="max-w-full truncate font-bold text-[0.68rem] tracking-tight">
                {item.mobileLabel ?? item.label}
              </span>
            </>
          )
          const classe = cn(
            'flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 py-1.5 transition-colors',
            active ? 'text-(--pen-acao-clara)' : 'text-(--menu-texto)',
          )
          // Aba com destinos por dentro abre a GAVETA, como o accordion do desktop: a
          // criança alcança o Pinta sem passar pela página do Criar.
          if (filhos.length)
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => setGaveta(gaveta === item.href ? null : item.href)}
                aria-expanded={gaveta === item.href}
                aria-current={active ? 'page' : undefined}
                className={classe}
              >
                {conteudo}
              </button>
            )
          return (
            <ArquipelagoNavLink
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={classe}
            >
              {conteudo}
            </ArquipelagoNavLink>
          )
        })}
      </nav>
      {/* Na Faísca, no Explorador e no Construtor, entre 768 e 1023px a barra fixa fica por cima do fim da página: este vão
          (no fluxo, abaixo do conteúdo) devolve o espaço que o `md:pb-0` da página tira. */}
      {tabletBar ? <div aria-hidden className="hidden h-24 shrink-0 md:block lg:hidden" /> : null}
    </>
  )
}
