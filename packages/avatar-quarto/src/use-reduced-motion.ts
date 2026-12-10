'use client'

import { useEffect, useState } from 'react'

/**
 * Espelha o gate global de movimento (`prefers-reduced-motion: reduce`) para animações em
 * JS/3D (pet andando, ciclo de matiz da festa) — o CSS sozinho não alcança o `useFrame`.
 * Inicia já lendo o `matchMedia` (estes consumidores são todos `ssr:false` → sem hydration
 * mismatch) para a criança sensível NÃO ver nem o 1º quadro animado; reage a mudanças do sistema.
 */
function platformReducesMotion() {
  return (
    typeof document !== 'undefined' &&
    (document.documentElement.dataset.szReducedMotion === 'true' ||
      document.querySelector('[data-sz-reduced-motion="true"]') !== null)
  )
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches || platformReducesMotion()),
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(mq.matches || platformReducesMotion())
    update()
    mq.addEventListener('change', update)
    window.addEventListener('sz-platform-supports', update)
    return () => {
      mq.removeEventListener('change', update)
      window.removeEventListener('sz-platform-supports', update)
    }
  }, [])
  return reduced
}
