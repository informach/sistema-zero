'use client'

import { type ReactNode, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/**
 * A `FaixaDeResposta` no lugar do pé da aula: a verificação do projeto e a previsão do quiz respondem
 * no mesmo canto da tela. O estilo (`.kz-aula-resposta`) mora no `aula.css` do Kids.
 */
export function RespostaNoPe({
  dentroDoBloco = false,
  children,
}: {
  /** Quem chama está no meio da aula: a faixa sai de lá e vai para o pé. */
  dentroDoBloco?: boolean
  children: ReactNode
}) {
  const lugar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    lugar.current?.focus({ preventScroll: true })
  }, [])
  const faixa = (
    <div ref={lugar} tabIndex={-1} className="kz-aula-resposta">
      {children}
    </div>
  )
  return dentroDoBloco
    ? createPortal(faixa, document.querySelector('.kids-aula') ?? document.body)
    : faixa
}
