'use client'

import { useSyncExternalStore } from 'react'

/**
 * "Menos movimento" num lugar só (12/12/2026): vale a escolha do perfil (o atributo
 * `data-sz-reduced-motion="true"` que o `PlatformSupports` põe no <html>, também fora do Shell, e as
 * ferramentas no próprio contêiner) OU a preferência do sistema (`prefers-reduced-motion`). As
 * cenas, o mascote animado e o confete perguntam aqui, e a mudança no menu Apoios vale na hora.
 */
const CONSULTA = '(prefers-reduced-motion: reduce)'

/** A leitura de agora, para quem decide dentro de um efeito (o intervalo de uma animação). */
export function menosMovimentoAgora(): boolean {
  if (typeof window === 'undefined') return false
  return (
    document.documentElement.dataset.szReducedMotion === 'true' ||
    document.querySelector('[data-sz-reduced-motion="true"]') !== null ||
    window.matchMedia?.(CONSULTA).matches === true
  )
}

function assinar(aviso: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const consulta = window.matchMedia?.(CONSULTA)
  consulta?.addEventListener?.('change', aviso)
  // O `PlatformSupports` avisa quando troca os apoios; o observador pega quem muda o atributo direto.
  window.addEventListener('sz-platform-supports', aviso)
  const observador = typeof MutationObserver === 'undefined' ? null : new MutationObserver(aviso)
  observador?.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-sz-reduced-motion'],
  })
  return () => {
    consulta?.removeEventListener?.('change', aviso)
    window.removeEventListener('sz-platform-supports', aviso)
    observador?.disconnect()
  }
}

/** `true` quando a pessoa pediu menos movimento. No servidor (e no primeiro quadro), `false`. */
export function useMenosMovimento(): boolean {
  return useSyncExternalStore(assinar, menosMovimentoAgora, () => false)
}
