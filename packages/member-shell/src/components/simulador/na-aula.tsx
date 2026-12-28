'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { type ComponentProps, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Balao, usePecasDoKids } from '../kids'

/**
 * A missão do computador dentro da aula: o balão, o computador e, no pé da própria aula, a Dica, o
 * Recomeçar e o Conferir. No ensaio do Admin e no app da família o pé fica embaixo do computador.
 */
export function MissaoNaAula({
  faixa,
  fala,
  comandos,
  acao,
  children,
}: Readonly<{
  faixa: AgeBand
  fala: ComponentProps<typeof Balao>
  /** Dica e Recomeçar; depois de acertar a última, Fazer de novo. */
  comandos: ReactNode
  /** Conferir; depois de acertar, a próxima missão. Sem ela, o verde é o da aula. */
  acao: ReactNode
  children: ReactNode
}>) {
  const kids = usePecasDoKids()
  const tela = useRef<HTMLElement>(null)
  const [peDaAula, acharPe] = useState<Element | null>(null)
  useLayoutEffect(() => {
    if (!kids) return
    // Duas missões na mesma parte não dividem o pé: a segunda guarda os botões com ela.
    const pe = tela.current?.closest('.sz-lesson-sections')?.querySelector('.sz-lesson-nav-inner')
    acharPe(pe && !pe.querySelector('.kz-pe-da-missao') ? pe : null)
  }, [kids])
  const pe =
    acao || comandos ? (
      <div className="kz-pe-da-missao" data-solto={peDaAula ? undefined : ''}>
        {comandos ? <div>{comandos}</div> : null}
        {acao}
      </div>
    ) : null
  return (
    <section
      ref={tela}
      data-band={faixa}
      data-ouvir="sempre"
      className="kz-missao-na-aula"
      aria-label="Missão no computador"
    >
      <Balao largo {...fala} />
      {children}
      {peDaAula && pe ? createPortal(pe, peDaAula) : pe}
    </section>
  )
}
