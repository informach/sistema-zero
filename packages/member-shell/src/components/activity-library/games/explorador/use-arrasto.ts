'use client'

import {
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useRef,
  useState,
} from 'react'
import { FaiscaEscala } from '../faisca-game-kit'

/**
 * O click do próprio arrasto pode chegar depois de um temporizador, ou nunca chegar.
 * Um novo pointerdown inicia outro gesto. Teclado e ativação assistiva (detail 0)
 * continuam disponíveis mesmo que o navegador não tenha enviado o click do arrasto.
 */
export function useToqueAposArrasto() {
  const alvo = useRef<HTMLElement | null>(null)
  const toque = (action: () => void) => (event: MouseEvent<HTMLElement>) => {
    const doArrasto = event.detail > 0 && alvo.current === event.currentTarget
    alvo.current = null
    if (!doArrasto) action()
  }
  return { alvo, toque }
}

/**
 * Quanto o desenho encolheu (ou cresceu) na tela, medido na caixa em que a peça está. O contexto não
 * basta: o jogo chama o arraste antes de abrir a prancha, e a escala dela só existe lá dentro. Sem
 * essa conta a peça andava menos que o dedo e caía antes do lugar.
 */
export function escalaNaTela(peca: HTMLElement, doContexto: number): number {
  const caixa = peca.offsetParent
  if (caixa instanceof HTMLElement && caixa.offsetWidth > 0) {
    const medida = caixa.getBoundingClientRect().width / caixa.offsetWidth
    if (Number.isFinite(medida) && medida > 0) return medida
  }
  return doContexto || 1
}

/**
 * Arrastar no desenho, em pixels do protótipo: a peça acompanha o dedo (`arrasto.dx/dy`); `onAnda`
 * recebe cada passo do dedo (o lápis que anda de ponto em ponto) e `onSolta` o deslocamento final.
 * Tocar sem arrastar é outro gesto (o `onClick` do botão); o clique que o navegador manda depois de
 * um arraste não conta (`toque`).
 */
export function useArrasto(
  onSolta: (item: string, dx: number, dy: number) => void,
  onAnda?: (item: string, dx: number, dy: number) => void,
) {
  const escala = useContext(FaiscaEscala)
  const [arrasto, setArrasto] = useState<{ item: string; dx: number; dy: number } | null>(null)
  const origem = useRef<{
    item: string
    x: number
    y: number
    escala: number
    moved: boolean
  } | null>(null)
  const { alvo, toque } = useToqueAposArrasto()
  const solta = useRef(onSolta)
  solta.current = onSolta
  const anda = useRef(onAnda)
  anda.current = onAnda
  function bind(item: string, disabled: boolean) {
    return {
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (disabled || event.button !== 0) return
        alvo.current = null
        origem.current = {
          item,
          x: event.clientX,
          y: event.clientY,
          escala: escalaNaTela(event.currentTarget, escala),
          moved: false,
        }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement>) {
        const o = origem.current
        if (!o) return
        const dx = (event.clientX - o.x) / o.escala
        const dy = (event.clientY - o.y) / o.escala
        if (!o.moved && Math.hypot(dx, dy) < 8) return
        o.moved = true
        setArrasto({ item, dx, dy })
        anda.current?.(item, dx, dy)
      },
      onPointerUp(event: ReactPointerEvent<HTMLElement>) {
        const o = origem.current
        origem.current = null
        setArrasto(null)
        if (!o?.moved) return
        alvo.current = event.currentTarget
        solta.current(item, (event.clientX - o.x) / o.escala, (event.clientY - o.y) / o.escala)
      },
      onPointerCancel() {
        origem.current = null
        setArrasto(null)
      },
    }
  }
  return { bind, toque, arrasto }
}
