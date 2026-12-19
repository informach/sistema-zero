'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { ArquipelagoNavLink } from '@sistemazero/member-shell/components/arquipelago-nav-link'
import { BrandLogo } from '@sistemazero/ui/brand-logo'
import { ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { bandTheme, bandVisual, jeitoDeProjeto, tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { rankingShownFor } from '@/lib/gamification-label'
import type { GamificationMeView, SessionUserWithAvatar } from '@/lib/types'
import { ArqStats, ArqTile, arqCor } from './arquiteto/arquiteto-parts'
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
  openGroupFor,
  platformNavItems,
  visibleChildren,
  visibleNavItems,
} from './nav'
import { RecadosBell } from './recados-bell'
import { StreakWidget } from './streak-widget'
import { useNavigationFocus } from './use-navigation-focus'
import { UserMenu } from './user-menu'

// A régua de "que item acende" mora no `nav.ts`, junto do mapa; fica exportada daqui
// também porque outras telas já a importavam deste arquivo.
export { isNavActive }

/** Medidas do modelo (1440px): item de 46px, canto de 12px, rótulo de 16px. */
const ITEM_BASE =
  'flex h-[2.875rem] shrink-0 items-center gap-3.5 rounded-[0.75rem] px-3.5 font-semibold text-base transition-colors'

/**
 * O item do menu da Faísca e do Explorador (propostas visuais de 11/12/2026): o ladrilho colorido
 * atrás do ícone. Faísca: item de 68px e rótulo de 20px; Explorador: um passo menor (60px e 19px),
 * porque o menu tem cinco itens e os Recados no rodapé. As outras faixas seguem o traço puro das
 * telas-modelo.
 */
export function FaiscaNavLink({
  item,
  active,
  tamanho,
}: {
  item: NavItem
  active: boolean
  /** O tamanho do Explorador (`ex`), do Construtor (`co`) ou do Inventor (`in`); sem ele, o da Faísca. */
  tamanho?: 'ex' | 'co' | 'in'
}) {
  const Icon = item.icon
  return (
    <ArquipelagoNavLink
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={cn('fx-menu-item', tamanho && `fx-menu-item--${tamanho}`)}
    >
      <span
        className={cn('fx-ladrilho', tamanho && `fx-ladrilho--${tamanho}`)}
        style={corDa(FAISCA_PARTE_DO_MENU[item.href] ?? 'inicio')}
      >
        <Icon
          className={
            tamanho === 'co' || tamanho === 'in' ? 'size-5' : tamanho ? 'size-6' : 'size-7'
          }
          strokeWidth={2.25}
          aria-hidden
        />
      </span>
      {item.label}
    </ArquipelagoNavLink>
  )
}

/**
 * O traço do menu das faixas mais velhas (proposta de 12/12/2026): no Visionário, o ícone de traço
 * com um marcador pequeno na cor da parte; no Realizador, só o traço (menu claro).
 */
export type MenuTraco = 'visionario' | 'realizador'

/** O ícone do item: no Arquiteto, dentro do ladrilho pequeno na cor da parte. */
function ItemIcon({
  item,
  apagado,
  tile,
  traco = null,
}: {
  item: NavItem
  apagado: boolean
  tile: boolean
  traco?: MenuTraco | null
}) {
  const Icon = item.icon
  if (tile)
    return (
      <ArqTile href={item.href}>
        <Icon className="size-[1.125rem]" strokeWidth={2} aria-hidden />
      </ArqTile>
    )
  if (traco === 'visionario')
    return (
      <span className="vi-icone" style={arqCor(item.href)} aria-hidden>
        <Icon className="size-5" strokeWidth={1.9} aria-hidden />
        <i className="vi-marcador" />
      </span>
    )
  return (
    <Icon
      className={cn('size-5 shrink-0', apagado && 'text-(--menu-icone)')}
      strokeWidth={1.75}
      aria-hidden
    />
  )
}

const ARQUIPELAGO_ITEM = NAV_ITEMS.find((item) => item.href === '/arquipelago')

function NavLink({
  item,
  active,
  tile = false,
  traco = null,
}: {
  item: NavItem
  active: boolean
  tile?: boolean
  traco?: MenuTraco | null
}) {
  return (
    <ArquipelagoNavLink
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={cn(ITEM_BASE, active ? 'kids-marca' : 'hover:bg-(--menu-vidro) hover:text-white')}
    >
      <ItemIcon item={item} apagado={!active} tile={tile} traco={traco} />
      {item.label}
    </ArquipelagoNavLink>
  )
}

/**
 * Seção com destinos por dentro. O `<details>` é NATIVO (o mesmo padrão do "Minhas
 * ferramentas" do perfil): dá teclado e leitor de tela sem uma linha de JS. Aqui ele é
 * CONTROLADO, porque só um grupo fica aberto por vez e o aberto segue a página.
 *
 * ⚠️ O clique no nome ABRE em vez de navegar (decisão da dona): a página da parte é o
 * primeiro filho ("Minhas criações", "Nossa turma", "Meu perfil"). Foi o que devolveu o
 * atalho que as crianças perderam quando o menu virou cinco páginas-hub.
 */
export function NavGroup({
  item,
  filhos,
  pathname,
  aberto,
  onToggle,
  tile = false,
  traco = null,
  ladrilho = false,
  tamanho = 'co',
}: {
  item: NavItem
  filhos: NavChild[]
  pathname: string
  aberto: boolean
  onToggle: (open: boolean) => void
  /** O ladrilho colorido do Arquiteto. */
  tile?: boolean
  /** O ícone de traço do Visionário (com o marcador de cor) e do Realizador. */
  traco?: MenuTraco | null
  /**
   * O Construtor (proposta visual de 11/12/2026): o ladrilho colorido atrás do ícone, como nos
   * itens sem filhos, e os filhos alinhados ao nome.
   */
  ladrilho?: boolean
  /** O tamanho do ladrilho: o do Construtor (`co`) ou o do Inventor (`in`, um passo mais denso). */
  tamanho?: 'co' | 'in'
}) {
  const Icon = item.icon
  const dentro = isNavActive(pathname, item.href, navMatch(item))
  if (ladrilho)
    return (
      <details
        open={aberto}
        onToggle={(event) => {
          const open = (event.currentTarget as HTMLDetailsElement).open
          if (open !== aberto) onToggle(open)
        }}
        className="group shrink-0"
      >
        <summary
          data-dentro={dentro ? 'true' : undefined}
          className={`fx-menu-item fx-menu-item--${tamanho} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
        >
          <span
            className={`fx-ladrilho fx-ladrilho--${tamanho}`}
            style={corDa(FAISCA_PARTE_DO_MENU[item.href] ?? 'inicio')}
          >
            <Icon className="size-5" strokeWidth={2.25} aria-hidden />
          </span>
          {item.label}
          <ChevronDown
            className="ml-auto size-4 shrink-0 text-(--menu-icone) transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <ul className="mt-0.5 mb-1 flex flex-col gap-0.5 pl-[3.25rem]">
          {filhos.map((child) => {
            const active = isNavActive(pathname, child.href)
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  prefetch={false}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-10 items-center rounded-[0.75rem] px-3 font-bold text-[0.9375rem] transition-colors',
                    active
                      ? 'bg-(--menu-2) text-white shadow-[inset_0_0_0_2px_var(--sz-action-light)]'
                      : 'text-(--menu-texto) hover:bg-(--menu-vidro) hover:text-white',
                  )}
                >
                  {child.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </details>
    )
  return (
    <details
      open={aberto}
      // `onToggle` é o evento do PRÓPRIO elemento: sem ele o `open` controlado e o DOM
      // saem de sincronia no primeiro clique.
      // ⚠️⚠️ O navegador dispara `toggle` TAMBÉM quando quem mudou o atributo foi o React
      // (é o caso do grupo que FECHA quando outro abre). Sem descartar esse eco, abrir o
      // segundo grupo fazia o fechamento do primeiro voltar como "a criança fechou" e
      // zerava a escolha na mesma volta: o clique não abria nada.
      onToggle={(event) => {
        const open = (event.currentTarget as HTMLDetailsElement).open
        if (open !== aberto) onToggle(open)
      }}
      className="group shrink-0"
    >
      <summary
        className={cn(
          ITEM_BASE,
          'cursor-pointer list-none [&::-webkit-details-marker]:hidden',
          // A parte que contém a página atual fica marcada, mas SEM a pílula cheia: a
          // pílula é do filho ativo, e duas coisas acesas disputariam a atenção.
          dentro ? 'text-white' : 'hover:bg-(--menu-vidro) hover:text-white',
        )}
      >
        <ItemIcon item={item} apagado={!dentro} tile={tile} traco={traco} />
        {item.label}
        <ChevronDown
          className="ml-auto size-4 shrink-0 text-(--menu-icone) transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <ul className="mt-1 flex flex-col gap-1 pl-3.5">
        {filhos.map((child) => {
          const ChildIcon = child.icon
          const active = isNavActive(pathname, child.href)
          return (
            <li key={child.href}>
              <Link
                href={child.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-10 items-center gap-3 rounded-[0.75rem] px-3 font-semibold text-[0.9375rem] transition-colors',
                  active ? 'kids-marca' : 'hover:bg-(--menu-vidro) hover:text-white',
                )}
              >
                <ChildIcon
                  className={cn('size-4 shrink-0', !active && 'text-(--menu-icone)')}
                  strokeWidth={1.75}
                  aria-hidden
                />
                {child.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </details>
  )
}

/**
 * Menu fixo do desktop, no desenho das telas-modelo (11/09/2026): 268px, o logo no topo,
 * cinco seções com ícone de TRAÇO e a atual numa pílula cheia na cor de ação. No rodapé, de
 * cima para baixo: o atalho dos Recados, os chips de sequência e XP, e o cartão do perfil,
 * que é o botão do menu da conta. `gamification` é best-effort (`null` esconde os chips).
 *
 * Desde 09/2026 as partes com destinos por dentro ABREM a lista em vez de navegar (ver
 * `NavGroup`); as demais seguem links simples.
 *
 * Desde a paleta do Pen (11/09/2026) o menu é a ÂNCORA ESCURA da página (`--menu`, com o
 * rótulo em `--menu-texto` e o ícone em `--menu-icone`), nos dois temas: navy no Padrão,
 * ameixa no Pink. O rodapé é branco a 8% (`--menu-vidro`), como no Pen.
 *
 * ⚠️ Os ladrilhos coloridos atrás dos ícones SAÍRAM de propósito (a imagem mostra o
 * traço puro). Eles eram uma decisão de 10/09/2026; a imagem-modelo manda.
 */
export function AppSidebar({
  user,
  gamification,
  avatarPhotoUrl = null,
  tools = null,
  arquipelagoLiberado = false,
  walls = null,
  parentAreaHref,
  bandLabel = null,
  presentationBand = gamification?.platform?.presentationBand ?? null,
}: {
  user: SessionUserWithAvatar
  gamification: GamificationMeView | null
  /** Foto (snapshot) do avatar 3D do perfil ativo — `null` mostra a inicial. */
  avatarPhotoUrl?: string | null
  /** Ferramentas que a criança PODE abrir. `null` (dado indisponível) mostra todas. */
  tools?: CreativeToolId[] | null
  arquipelagoLiberado?: boolean
  /** Os murais da criança (lote 17); `null` (leitura falha ou sem perfil) = o menu de hoje. */
  walls?: NavWalls | null
  /** A "Área dos pais" do menu do avatar: o login do Sistema Zero Família. */
  parentAreaHref?: string
  /** O nome da faixa da criança (no cartão do menu). */
  bandLabel?: string | null
  presentationBand?: AgeBand | null
}) {
  const pathname = usePathname()
  // Modo foco da aula: o aluno pode esconder o menu p/ ganhar área útil (só em
  // página de aula + desktop; ver focus-mode.tsx). Colapsa a barra no lugar.
  const { navCollapsed, galleryNav } = useNavigationFocus()
  // Qual grupo está aberto. `null` = segue a PÁGINA (decisão da dona): entrar no Estúdio
  // já deixa o Criar aberto, e o Pinta a um clique. Um clique em outro grupo o abre só
  // até a próxima navegação, quando o menu volta a refletir onde a criança está.
  const [aberto, setAberto] = useState<string | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: só o pathname reseta a escolha
  useEffect(() => setAberto(null), [pathname])
  // Os grupos que a criança do Construtor fechou nesta página.
  const [fechados, setFechados] = useState<string[]>([])
  // biome-ignore lint/correctness/useExhaustiveDependencies: só o pathname reabre os grupos
  useEffect(() => setFechados([]), [pathname])
  const abertoAgora = openGroupFor(pathname, aberto)
  const visual = bandVisual(presentationBand)
  const tema = bandTheme(presentationBand)
  const tile = tema === 'arquiteto'
  const traco = tema === 'visionario' || tema === 'realizador' ? tema : null
  // Na Faísca e no Explorador o menu do computador começa em 1024px nas páginas: no tablet em pé
  // fica a barra de baixo.
  const tabletBar = bandTabletBar(presentationBand, pathname, galleryNav)

  return (
    <aside
      id="kids-app-sidebar"
      data-band={presentationBand ?? undefined}
      // Colapsada ela fica INERTE: `opacity-0 pointer-events-none` não tira os links do
      // tab order nem do leitor de tela — sem isto o Tab passeava por 9 itens invisíveis.
      inert={navCollapsed}
      aria-hidden={navCollapsed}
      className={cn(
        'kids-menu sticky top-0 hidden h-screen min-h-0 shrink-0 flex-col border-(--menu-2) bg-(--menu) text-(--menu-texto)',
        tabletBar ? 'lg:flex' : 'md:flex',
        'overflow-hidden transition-[width,padding,border,opacity] duration-300 ease-in-out motion-reduce:transition-none',
        navCollapsed
          ? 'w-0 border-r-0 px-0 opacity-0 pointer-events-none'
          : 'w-(--kids-menu-width) border-r px-5 opacity-100',
      )}
    >
      <Link
        href="/"
        aria-label="Início"
        className="mt-6 flex h-10 shrink-0 items-center px-2"
        prefetch={false}
      >
        {/* O Realizador tem o menu claro e a assinatura sem o selo "kids" (proposta de 12/12/2026). */}
        {traco === 'realizador' ? (
          <BrandLogo fundo="claro" className="h-auto w-[10.625rem]" />
        ) : (
          <KidsLogo fundo="escuro" />
        )}
      </Link>

      {/* ⚠️ `prefetch={false}` é PROPOSITAL: todos os itens da sidebar ficam SEMPRE na viewport e
          TODA rota é `force-dynamic` + faz ida ao gateway (members/hub). O prefetch automático do
          Next disparava ~7 requisições RSC pesadas (incl. /estudio e /quarto) a CADA página numa
          réplica ÚNICA → tempestade de 502/ERR_HTTP2 e navegação lenta. Navegar passa a buscar sob
          demanda; o `loading.tsx` do grupo dá o esqueleto instantâneo no clique. */}
      <nav
        aria-label="Navegação principal"
        className="mt-6 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain"
      >
        {visibleNavItems(platformNavItems(presentationBand), {
          arquipelagoLiberado,
          rankingShown: rankingShownFor(gamification),
          walls,
        }).map((item) => {
          const filhos = visibleChildren(item, tools, walls)
          const active = isNavActive(pathname, item.href, navMatch(item))
          if (visual && !filhos.length)
            return (
              <FaiscaNavLink
                key={item.href}
                item={item}
                active={active}
                tamanho={tamanhoFx(visual) ?? undefined}
              />
            )
          if (!filhos.length)
            return <NavLink key={item.href} item={item} active={active} tile={tile} traco={traco} />
          return (
            <NavGroup
              key={item.href}
              item={item}
              filhos={filhos}
              pathname={pathname}
              // No Construtor os grupos ficam abertos (a criança vê Estúdio, Pinta, Molda e
              // Pensa sem procurar); fechar um continua possível até a próxima página. O Inventor
              // tem também Oficinas e Ranking no menu: só o grupo da página atual abre, como na
              // proposta dele (prancha P8), para o menu caber sem rolar.
              aberto={
                visual === 'construtor' ? !fechados.includes(item.href) : abertoAgora === item.href
              }
              onToggle={(open) =>
                visual === 'construtor'
                  ? setFechados((antes) =>
                      open ? antes.filter((href) => href !== item.href) : [...antes, item.href],
                    )
                  : setAberto(open ? item.href : null)
              }
              ladrilho={jeitoDeProjeto(visual)}
              tamanho={visual === 'inventor' ? 'in' : 'co'}
              tile={tile}
              traco={traco}
            />
          )
        })}
      </nav>

      <div className={cn('flex flex-col gap-3.5 pt-4 pb-7', 'shrink-0')}>
        {/* O Arquipélago fica no rodapé (só a equipe o vê hoje), com a mesma cara dos itens do
            menu: ícone, ladrilho da faixa e o estado da página atual. O `ArquipelagoNavLink` faz a
            navegação completa que o jogo pede (a resposta dele traz o COEP). */}
        {arquipelagoLiberado && ARQUIPELAGO_ITEM ? (
          visual ? (
            <FaiscaNavLink
              item={ARQUIPELAGO_ITEM}
              active={isNavActive(pathname, ARQUIPELAGO_ITEM.href)}
              tamanho={tamanhoFx(visual) ?? undefined}
            />
          ) : (
            <NavLink
              item={ARQUIPELAGO_ITEM}
              active={isNavActive(pathname, ARQUIPELAGO_ITEM.href)}
              tile={tile}
              traco={traco}
            />
          )
        ) : null}
        {/* O "Como fazer" acima dos Recados (decisão da dona, 26/09/2026): atalho, não seção. */}
        <HelpShortcut
          variant={tile ? 'arquiteto' : (visual ?? 'pill')}
          label={kidsPlatformPresentation(presentationBand).helpLabel}
        />
        <RecadosBell variant={tile ? 'arquiteto' : (visual ?? 'pill')} />
        {gamification && tile ? (
          <ArqStats gamification={gamification} menu />
        ) : gamification ? (
          <StreakWidget gamification={gamification} />
        ) : null}
        <UserMenu
          user={user}
          gamification={gamification}
          avatarPhotoUrl={avatarPhotoUrl}
          direction="up"
          variant="card"
          parentAreaHref={parentAreaHref}
          bandLabel={bandLabel}
        />
      </div>
    </aside>
  )
}
