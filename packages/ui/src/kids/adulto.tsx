'use client'

import { clsx } from 'clsx'
import { type ReactNode, useId, useRef } from 'react'
import { useDialogoAberto } from './dialogo'

/**
 * Vira a tela da criança em um recado grande, que o adulto lê de longe. Não avisa ninguém nem
 * guarda nada. Até o Inventor; na Faísca é uma `Janela`. Quem chama só monta enquanto está aberta.
 */
export function TelaDoAdulto({
  titulo,
  children,
  figura,
  ouvir,
  acoes,
  onFechar,
  className,
}: {
  titulo: ReactNode
  /** O que o adulto precisa fazer. */
  children: ReactNode
  figura?: ReactNode
  ouvir?: ReactNode
  acoes: ReactNode | ((fechar: () => void) => ReactNode)
  onFechar: () => void
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useDialogoAberto(ref)
  const fechar = () => ref.current?.close()
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={(evento) => {
        if (!evento.currentTarget.open) onFechar()
      }}
      className={clsx('kz-adulto', className)}
    >
      <div className="kz-adulto__miolo">
        {figura ? <span className="kz-adulto__figura">{figura}</span> : null}
        <div className="kz-adulto__texto">
          <h2 id={id} className="kz-titulo">
            {titulo}
          </h2>
          <p>{children}</p>
          <div className="kz-acoes">
            {typeof acoes === 'function' ? acoes(fechar) : acoes}
            {ouvir}
          </div>
        </div>
      </div>
    </dialog>
  )
}
