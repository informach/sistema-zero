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
  useSyncExternalStore,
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
  /**
   * A galeria de uma ferramenta na Faísca (18/12/2026, galeria do Estúdio da Faísca): o menu da
   * faixa fica (e o tablet em pé mantém a barra de baixo), como no Criar; só o jogo aberto recolhe.
   */
  galleryNav: boolean
}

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
  galleryNav: false,
}

/**
 * A faixa visual que o menu da plataforma marca na raiz (`data-sz-faixa-plataforma`, o
 * `FaixaNaRaiz` do Kids). No servidor e no primeiro quadro não há faixa: o menu da galeria segue
 * recolhido até o menu marcar a raiz (sem erro de hidratação).
 */
function assinarFaixaDaRaiz(avisar: () => void): () => void {
  const observador = new MutationObserver(avisar)
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-sz-faixa-plataforma'],
  })
  return () => observador.disconnect()
}
function faixaDaRaiz(): string | null {
  return document.documentElement.dataset.szFaixaPlataforma ?? null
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
 * Em aulas e ferramentas de criação, o menu esquerdo começa recolhido a cada
 * entrada. Na aula, a lista da direita também começa recolhida. Fora dessas
 * telas, como em Criar, o menu esquerdo permanece aberto.
 */
export function FocusModeProvider({
  viewerId,
  children,
}: {
  viewerId: string | null
  children: ReactNode
}) {
  const pathname = usePathname()
  const isTablet = useMinWidth(768) // md — barra esquerda (menu)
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
  // Na Faísca e no Explorador a galeria da ferramenta fica com o menu (só a criação aberta recolhe).
  const faixa = useSyncExternalStore(assinarFaixaDaRaiz, faixaDaRaiz, () => null)
  const galleryNav =
    (faixa === 'faisca' || faixa === 'explorador') && inCreationTool && !workspaceActive
  const navHidden =
    onFocus &&
    !galleryNav &&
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
    const navAvailable = onFocus && isTablet && !workspaceActive && !galleryNav
    // A lista de aulas é EXCLUSIVA da aula: nos apps embarcados ela nem existe.
    const outlineAvailable = onLesson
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
      galleryNav,
    }
  }, [
    galleryNav,
    isTablet,
    onFocus,
    onLesson,
    navHidden,
    outlineHidden,
    workspaceActive,
    toggleNav,
    toggleOutline,
    setWorkspaceActive,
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
 * senão piscaria a barra aberta antes da barra real montar. ⚠️ A largura acompanha a
 * do `AppSidebar` (16.75rem, as telas-modelo de 11/09/2026): diferente, a página pula
 * de lado quando o menu real chega. A cor também (a âncora escura do Pen): um esqueleto
 * claro piscaria branco antes de o menu escuro chegar.
 */
export function SidebarFallback() {
  const { navCollapsed } = useFocusMode()
  return (
    <aside
      id="kids-app-sidebar"
      inert={navCollapsed}
      aria-hidden={navCollapsed}
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 overflow-hidden border-(--menu-2) bg-(--menu) md:block',
        'kids-menu transition-[width,border,opacity] duration-300 ease-in-out motion-reduce:transition-none',
        navCollapsed ? 'w-0 border-r-0 opacity-0' : 'w-(--kids-menu-width) border-r opacity-100',
      )}
    />
  )
}
