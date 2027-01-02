'use client'

import { Children, type ReactNode, useRef, useState } from 'react'

const POR_PAGINA = 4

export function ListaCriacoes({
  titulo,
  className,
  children,
}: {
  titulo: string
  className: string
  children: ReactNode
}) {
  const itens = Children.toArray(children)
  const [pagina, setPagina] = useState(1)
  const topo = useRef<HTMLUListElement>(null)
  const total = Math.ceil(itens.length / POR_PAGINA)
  const atual = Math.min(pagina, total)
  const inicio = (atual - 1) * POR_PAGINA
  function mudar(n: number) {
    setPagina(n)
    topo.current?.focus({ preventScroll: true })
    topo.current?.scrollIntoView({ block: 'start' })
  }
  return (
    <>
      <ul ref={topo} tabIndex={-1} aria-label={titulo} className={`${className} scroll-mt-24`}>
        {itens.slice(inicio, inicio + POR_PAGINA)}
      </ul>
      {total > 1 && (
        <nav aria-label={titulo} className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="sz-btn-quiet min-h-11"
            disabled={atual === 1}
            onClick={() => mudar(atual - 1)}
          >
            Anterior
          </button>
          <span aria-live="polite">
            Página {atual} de {total}
          </span>
          <button
            type="button"
            className="sz-btn-quiet min-h-11"
            disabled={atual === total}
            onClick={() => mudar(atual + 1)}
          >
            Próxima
          </button>
        </nav>
      )}
    </>
  )
}
