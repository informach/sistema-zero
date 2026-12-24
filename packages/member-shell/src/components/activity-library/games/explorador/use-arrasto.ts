'use client'

import {
  type PointerEvent as ReactPointerEvent,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  type Caixa,
  deslizarAte,
  escalaNaTela,
  FaiscaEscala,
  useToqueAposArrasto,
} from '../arraste'

export { useToqueAposArrasto } from '../arraste'

/**
 * Arrastar no desenho, em pixels do protótipo: a peça acompanha o dedo (`arrasto.dx/dy`); `onAnda`
 * recebe cada passo do dedo (o lápis que anda de ponto em ponto) e `onSolta` o deslocamento final.
 * Tocar sem arrastar é outro gesto (o `onClick` do botão); o clique que o navegador manda depois de
 * um arraste não conta (`toque`).
 *
 * A conta de onde a peça cai é uma função só do jogo (`alvoDe`): o soltar a usa, e `previa` a usa
 * enquanto a peça está na mão, para o lugar acender antes (`data-fg-alvo`).
 * `onSolta` devolve `true` quando a peça foi entregue e a que está no lugar já é outra (um monte).
 */
export function useArrasto(
  onSolta: (item: string, dx: number, dy: number) => unknown,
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
  const pouso = useRef<{ peca: HTMLElement; de: Caixa; escala: number } | null>(null)
  // A peça solta desliza da mão até onde o jogo a pôs, sem voltar antes para a casa antiga.
  useLayoutEffect(() => {
    const solto = pouso.current
    pouso.current = null
    if (solto?.peca.isConnected && !arrasto) deslizarAte([solto.peca], solto.de, solto.escala)
  }, [arrasto])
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
        const solto = {
          peca: event.currentTarget,
          de: event.currentTarget.getBoundingClientRect(),
          escala: o.escala,
        }
        const entregue = solta.current(
          item,
          (event.clientX - o.x) / o.escala,
          (event.clientY - o.y) / o.escala,
        )
        pouso.current = entregue === true ? null : solto
      },
      onPointerCancel() {
        origem.current = null
        setArrasto(null)
      },
    }
  }
  function previa<T>(alvoDe: (item: string, dx: number, dy: number) => T | null): T | null {
    return arrasto ? alvoDe(arrasto.item, arrasto.dx, arrasto.dy) : null
  }
  return { bind, toque, arrasto, previa }
}
