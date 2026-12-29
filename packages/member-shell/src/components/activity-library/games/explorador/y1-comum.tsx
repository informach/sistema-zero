'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Peças comuns das experiências novas das aulas do Realizador, grupo y1 (R03 vistas, R04 barras,
 * R05 fios; protótipos `gen-aulas-rea/r03.py` … `r05.py`). As coordenadas são as do quadro
 * (1152 × 552): as do protótipo menos 24 e 112. O quadro, o plano, a previsão, a situação nova, o
 * teclado e as lacunas são do kit comum (`./kit-aulas`) e das peças do Inventor (`./n1-comum`); o
 * “já acertou” e a lacuna aberta são os do Arquiteto (`./q1-comum`); o arrastar com toque-toque, o
 * do Explorador (`./x2-comum`). Aqui ficam as animações dos protótipos e o tremor curto.
 */

/** As animações dos protótipos (aparecer, pulsar, brilhar). */
export function Y1Estilos() {
  return (
    <style>{`@keyframes y1-aparece{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes y1-pula{0%{transform:scale(.6)}70%{transform:scale(1.12)}100%{transform:scale(1)}}
@keyframes y1-pulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
@keyframes y1-brilha{0%,100%{filter:brightness(1)}50%{filter:brightness(1.25) drop-shadow(0 0 10px rgba(255,192,46,.85))}}
@media (prefers-reduced-motion: reduce){.y1-anima,.y1-anima *{animation:none !important;transition:none !important}}`}</style>
  )
}
export const Y1_APARECE = 'y1-aparece .35s ease both'
export const Y1_PULA = 'y1-pula .3s ease-out both'
export const Y1_PULSA = 'y1-pulsa .6s ease-in-out 2'
export const Y1_BRILHA = 'y1-brilha 1.2s ease-in-out 3'

/** O cinza do registro que ainda não vale (o passo não chegou). */
export const Y1_CINZA = '#9aa6bb'

/**
 * O que treme por um instante quando a tela recusa um toque (o bloco errado, a peça que não sai, o
 * fio solto fora do começo), com a duração do protótipo (`ms`).
 */
export function useTremeY1(ms = 450) {
  const [treme, setTreme] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const tremer = (item: string) => {
    if (timer.current) clearTimeout(timer.current)
    setTreme(item)
    timer.current = setTimeout(() => setTreme(null), ms)
  }
  return [treme, tremer] as const
}
