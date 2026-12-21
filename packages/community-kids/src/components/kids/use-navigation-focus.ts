'use client'

import { useSyncExternalStore } from 'react'
import { useFocusMode } from './focus-mode'

// O contexto já agenda a nova renderização quando a galeria muda.
const subscribe = () => () => {}

/** A faixa pode chegar antes de a barra sair do Suspense. Cada barra hidrata
 * com a mesma navegação recolhida que veio no HTML e só então abre a galeria. */
export function useNavigationFocus() {
  const focus = useFocusMode()
  const galleryNav = useHydratedGalleryNav(focus.galleryNav)
  return {
    galleryNav,
    navCollapsed: focus.navCollapsed || (focus.galleryNav && !galleryNav),
  }
}

export function useHydratedGalleryNav(active: boolean) {
  return useSyncExternalStore(
    subscribe,
    () => active,
    () => false,
  )
}
