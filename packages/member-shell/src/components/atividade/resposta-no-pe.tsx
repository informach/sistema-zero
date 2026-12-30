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
    const resposta = lugar.current
    if (!resposta) return
    resposta.focus({ preventScroll: true })
    const aula = resposta.closest<HTMLElement>('.kids-aula')
    if (!aula) return
    const medir = () => {
      aula.style.setProperty('--kz-altura-resposta', `${resposta.offsetHeight}px`)
    }
    medir()
    const tamanho = new ResizeObserver(medir)
    tamanho.observe(resposta)
    return () => {
      tamanho.disconnect()
      aula.style.removeProperty('--kz-altura-resposta')
    }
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
