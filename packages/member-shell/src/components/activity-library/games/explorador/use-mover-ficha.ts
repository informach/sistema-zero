'use client'
import { useCallback, useLayoutEffect, useRef } from 'react'

// Anima a peça entre as bandejas reais, inclusive durante a demonstração.
export function useMoverFicha() {
  const quadro = useRef<HTMLDivElement>(null)
  const origem = useRef<{ id: number; box: DOMRect } | null>(null)
  const lembrar = useCallback((id: number) => {
    const e = quadro.current?.querySelector(`[data-ficha="${id}"]`)
    if (e) origem.current = { id, box: e.getBoundingClientRect() }
  }, [])
  useLayoutEffect(() => {
    const anterior = origem.current
    if (!anterior) return
    origem.current = null
    const atual = quadro.current?.querySelector(`[data-ficha="${anterior.id}"]`)
    if (!atual || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const box = atual.getBoundingClientRect()
    atual.animate?.(
      [
        { transform: `translate(${anterior.box.x - box.x}px,${anterior.box.y - box.y}px)` },
        { transform: 'none' },
      ],
      { duration: 390, easing: 'ease-out' },
    )
  })
  return { quadro, lembrar }
}
