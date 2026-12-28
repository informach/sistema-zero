'use client'

import { usePathname } from 'next/navigation'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { cn } from '../../lib/cn'
import { isFocusRoutePath } from '../../lib/focus-route'
import { isLessonPath } from '../../lib/lesson-path'

interface LessonChromeContextValue {
  /** Estado atual: esconder o MENU (barra esquerda global). */
  navHidden: boolean
  /** Estado atual: esconder a LISTA DE AULAS (barra direita da aula). */
  outlineHidden: boolean
  /**
   * Oferecer o botão do MENU: página de aula OU galeria de criação embarcada
   * (Estúdio/Pensa/Pinta/Molda) + tela ≥768px (a barra esquerda aparece a partir do
   * `md` do Tailwind, então dá p/ ganhar espaço já aqui — cobre notebook com
   * zoom/telas menores).
   */
  navAvailable: boolean
  /**
   * Oferecer o botão da LISTA DE AULAS em toda página de aula, inclusive no
   * celular, onde a lista também começa recolhida.
   */
  outlineAvailable: boolean
  /** A barra ESQUERDA deve colapsar agora; na aula já no primeiro quadro. */
  navCollapsed: boolean
  /** A barra DIREITA deve colapsar agora. */
  outlineCollapsed: boolean
  toggleNav: () => void
  toggleOutline: () => void
  /** Um editor aberto toma toda a largura; a galeria preserva a escolha do menu. */
  setWorkspaceActive: (active: boolean) => void
  /** No Kids, a preparação e a revisão da oficina usam a navegação do desktop. */
  setLiveOverview: (active: boolean) => void
  /**
   * Na galeria de uma ferramenta o menu fica (e o tablet em pé mantém a barra de baixo), como no
   * Criar; só a criação aberta recolhe.
   */
  galleryNav: boolean
  /** Os dois valores que o servidor escreveu no HTML: quem chega depois hidrata com eles. */
  noHtml: { galleryNav: boolean; navCollapsed: boolean }
}

const SEM_MENU = { galleryNav: false, navCollapsed: false }

const INERT: LessonChromeContextValue = {
  navHidden: false,
  outlineHidden: false,
  navAvailable: false,
  outlineAvailable: false,
  navCollapsed: false,
  outlineCollapsed: false,
  toggleNav: () => {},
  toggleOutline: () => {},
  setWorkspaceActive: () => {},
  setLiveOverview: () => {},
  galleryNav: false,
  noHtml: SEM_MENU,
}

/**
 * `true` quando a viewport tem ao menos `minWidthPx`. Espelha o `useIsDesktop` do
 * member-shell. Só o menu global precisa deste limiar de 768 px; a lista de
 * aulas pode ser aberta também no celular.
 *
 * ⚠️ Começa `false` TAMBÉM no cliente, de propósito. Ler o `matchMedia` no
 * inicializador não quebra o SSR, mas quebra a HIDRATAÇÃO: o servidor renderiza
 * com `false` e o 1º render do cliente (o que o React compara) já vinha `true`
 * num desktop — e o `FocusModeToggle` faz `if (!available) return null`, então o
 * HTML do servidor saía SEM os botões e o do cliente COM eles. Isso é o React
 * #418 ("the server rendered HTML didn't match the client") que aparecia no
 * console de toda página de aula. O efeito abaixo aplica o valor real logo após
 * a montagem. O recolhimento inicial independe desta medição.
 */
function useMinWidth(minWidthPx: number): boolean {
  const query = `(min-width: ${minWidthPx}px)`
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

const LessonChromeContext = createContext<LessonChromeContextValue>(INERT)

/**
 * Em aulas e criações abertas, o menu esquerdo começa recolhido a cada entrada.
 * Na aula, a lista da direita também começa recolhida. Fora dessas telas, como em
 * Criar e nas galerias das ferramentas, o menu esquerdo permanece aberto.
 */
export function FocusModeProvider({
  viewerId,
  collapseGallery = false,
  children,
}: {
  viewerId: string | null
  /** Galerias da Faísca no desktop também têm alça. O editor continua sem menu. */
  collapseGallery?: boolean
  children: ReactNode
}) {
  const pathname = usePathname()
  const onLesson = isLessonPath(pathname)
  // A régua do foco é UMA (`isFocusRoutePath`): aula + apps embarcados + telas de foco de
  // altura livre (o Quarto). Somar as listas aqui foi o que fez a distinção entre "recolhe o
  // menu" e "trava a altura" existir — ver o comentário do `lib/focus-route.ts`.
  const onFocus = isFocusRoutePath(pathname)
  const [focusChrome, setFocusChrome] = useState<{
    path: string
    navOpen: boolean
    outlineOpen: boolean
  } | null>(null)
  const [workspace, setWorkspace] = useState<{
    path: string
    viewerId: string | null
  } | null>(null)
  const inCreationTool = ['/estudio', '/pensa', '/pinta', '/molda'].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
  const studioProOpen = pathname.startsWith('/estudio/pro/')
  const workspaceActive =
    inCreationTool &&
    (studioProOpen || (workspace?.path === pathname && workspace.viewerId === viewerId))
  const galleryNav = inCreationTool && !workspaceActive
  const collapsibleGallery = galleryNav && collapseGallery
  const hasSideMenu = useMinWidth(galleryNav ? 1024 : 768)
  const [overviewPath, setOverviewPath] = useState<string | null>(null)
  const setLiveOverview = useCallback(
    (active: boolean) => {
      setOverviewPath((previous) => (active ? pathname : previous === pathname ? null : previous))
    },
    [pathname],
  )
  const liveOverview = overviewPath !== null && overviewPath === pathname
  const navHidden =
    onFocus &&
    !liveOverview &&
    (!galleryNav || collapsibleGallery) &&
    (workspaceActive || !(focusChrome?.path === pathname && focusChrome.navOpen))
  const outlineHidden = onLesson
    ? !(focusChrome?.path === pathname && focusChrome.outlineOpen)
    : false

  // biome-ignore lint/correctness/useExhaustiveDependencies: trocar o perfil reinicia o chrome mesmo na mesma rota
  useEffect(() => {
    setFocusChrome(null)
  }, [viewerId])

  useEffect(() => {
    if (!onFocus) setFocusChrome(null)
  }, [onFocus])

  const toggleNav = useCallback(() => {
    if (!onFocus) return
    setFocusChrome((previous) => ({
      path: pathname,
      navOpen: !(previous?.path === pathname && previous.navOpen),
      outlineOpen: previous?.path === pathname ? previous.outlineOpen : false,
    }))
  }, [onFocus, pathname])

  const toggleOutline = useCallback(() => {
    if (!onLesson) return
    setFocusChrome((previous) => ({
      path: pathname,
      navOpen: previous?.path === pathname ? previous.navOpen : false,
      outlineOpen: !(previous?.path === pathname && previous.outlineOpen),
    }))
  }, [onLesson, pathname])

  const setWorkspaceActive = useCallback(
    (active: boolean) => {
      setWorkspace((previous) =>
        active
          ? { path: pathname, viewerId }
          : previous?.path === pathname && previous.viewerId === viewerId
            ? null
            : previous,
      )
    },
    [pathname, viewerId],
  )

  const value = useMemo<LessonChromeContextValue>(() => {
    const navAvailable =
      onFocus &&
      hasSideMenu &&
      !workspaceActive &&
      (!galleryNav || collapsibleGallery) &&
      !liveOverview
    // A lista de aulas é EXCLUSIVA da aula: nos apps embarcados ela nem existe.
    const outlineAvailable = onLesson
    const galeriaNoHtml = inCreationTool && !studioProOpen
    return {
      navHidden,
      outlineHidden,
      navAvailable,
      outlineAvailable,
      // Recolhe já no HTML inicial; esperar `matchMedia` faria o menu aparecer
      // por um quadro antes de o efeito medir a viewport.
      navCollapsed: navHidden,
      outlineCollapsed: outlineHidden && outlineAvailable,
      toggleNav,
      toggleOutline,
      setWorkspaceActive,
      setLiveOverview,
      galleryNav,
      noHtml: {
        galleryNav: galeriaNoHtml,
        navCollapsed: onFocus && (!galeriaNoHtml || collapsibleGallery),
      },
    }
  }, [
    galleryNav,
    inCreationTool,
    studioProOpen,
    hasSideMenu,
    collapsibleGallery,
    onFocus,
    onLesson,
    navHidden,
    outlineHidden,
    workspaceActive,
    toggleNav,
    toggleOutline,
    setWorkspaceActive,
    setLiveOverview,
    liveOverview,
  ])

  return <LessonChromeContext.Provider value={value}>{children}</LessonChromeContext.Provider>
}

export function useFocusMode(): LessonChromeContextValue {
  return useContext(LessonChromeContext)
}

/**
 * Fallback do `<Suspense>` da sidebar no layout `(app)` (a chrome carrega avatar +
 * gamificação por trás). Espelha o esqueleto antigo, mas REAGE a `navCollapsed` para
 * já vir recolhido no 1º paint quando a aula começa —
 * senão piscaria a barra aberta antes da barra real montar. A largura e a cor são as do
 * menu (`--fx-menu`): diferentes, a página pularia de lado ou piscaria quando ele chegasse.
 */
export function SidebarFallback() {
  const { navCollapsed } = useFocusMode()
  return (
    <aside
      id="kids-app-sidebar"
      inert={navCollapsed}
      aria-hidden={navCollapsed}
      className={cn(
        'kids-menu sticky top-0 hidden h-dvh shrink-0 overflow-hidden bg-(--menu)',
        navCollapsed ? 'w-0 opacity-0 md:block' : 'w-(--fx-menu) opacity-100 lg:block',
      )}
    />
  )
}
