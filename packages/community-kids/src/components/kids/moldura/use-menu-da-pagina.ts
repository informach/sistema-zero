'use client'

import { usePathname } from 'next/navigation'
import { type RefObject, useEffect, useSyncExternalStore } from 'react'
import { isFocusRoutePath } from '@/lib/focus-route'
import { isLiveRoomPath } from '@/lib/lesson-path'
import { useFocusMode } from '../focus-mode'

/**
 * De que largura em diante o menu fica do lado. Nas páginas e nas galerias das ferramentas, de
 * 1024px: no tablet em pé valem o alto e a barra do celular. Onde ele nasce recolhido (aula,
 * ferramenta aberta, personagem, quarto e sala ao vivo), de 768px.
 */
export function menuDoLadoDesde(pathname: string, galeria: boolean): 'md' | 'lg' {
  return galeria || !(isFocusRoutePath(pathname) || isLiveRoomPath(pathname)) ? 'lg' : 'md'
}

const semAssinatura = () => () => {}

/**
 * O menu na página de agora. O servidor manda o menu dentro de um `<Suspense>`, e uma criação pode
 * abrir antes de ele chegar: a primeira leitura repete a do HTML e só depois vale a de agora.
 */
export function useMenuDaPagina(recolherGaleriaNoHtml = false) {
  const pathname = usePathname() ?? ''
  const { galleryNav, navCollapsed, noHtml } = useFocusMode()
  const chegou = useSyncExternalStore(
    semAssinatura,
    () => true,
    () => false,
  )
  const agora = chegou ? { galleryNav, navCollapsed } : noHtml
  return {
    pathname,
    // O menu pode chegar depois da faixa da página. O primeiro render usa a faixa
    // da própria conta tanto no servidor quanto durante a hidratação do Suspense.
    recolhido: !chegou && noHtml.galleryNav ? recolherGaleriaNoHtml : agora.navCollapsed,
    doLadoDesde: menuDoLadoDesde(pathname, agora.galleryNav),
  }
}

/**
 * O tablet girou e o menu que abriu a janela saiu da tela: ela fecha, para a página não ficar presa
 * atrás de uma janela que ninguém vê.
 */
export function useFechaAoSumir(
  lugar: RefObject<HTMLElement | null>,
  aberta: boolean,
  fechar: () => void,
) {
  useEffect(() => {
    const alvo = lugar.current
    if (!aberta || !alvo || typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(() => {
      if (alvo.getClientRects().length === 0) fechar()
    })
    observador.observe(alvo)
    return () => observador.disconnect()
  }, [lugar, aberta, fechar])
}
