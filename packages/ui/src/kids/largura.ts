'use client'

import { useEffect, useRef, useState } from 'react'

/** Abaixo disto, em px, a ferramenta tem a tela do celular (os 34rem do `kz-ferramenta`). */
export const LARGURA_DO_CELULAR = 544

/** Abaixo disto, em px, a barra só leva o que se usa toda hora; o resto vai para "Mais opções". */
export const LARGURA_APERTADA = 640

/**
 * A largura que um pedaço da tela tem de verdade: a ferramenta também abre dentro da aula, onde a
 * largura da janela não diz nada. Até medir, vale a tela inteira.
 */
export function useLargura<E extends HTMLElement = HTMLDivElement>() {
  const caixa = useRef<E>(null)
  const [largura, setLargura] = useState(Number.POSITIVE_INFINITY)
  useEffect(() => {
    const esta = caixa.current
    if (!esta || typeof ResizeObserver === 'undefined') return
    const vigia = new ResizeObserver(() => {
      if (esta.clientWidth) setLargura(esta.clientWidth)
    })
    vigia.observe(esta)
    return () => vigia.disconnect()
  }, [])
  return [caixa, largura] as const
}
