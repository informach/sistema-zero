'use client'

import { X } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'

/** Uma única superfície para exemplos, passo a passo e listas. Só monta o conteúdo ao abrir. */
export function Janela({
  titulo,
  rotulo,
  botao,
  classe,
  ampla = false,
  children,
}: {
  titulo: string
  rotulo?: string
  botao: ReactNode
  classe: string
  ampla?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [aberta, mostrar] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={rotulo}
        className={classe}
        onClick={() => {
          mostrar(true)
          ref.current?.showModal()
          ref.current?.scrollTo?.(0, 0)
        }}
      >
        {botao}
      </button>
      <dialog
        aria-label={titulo}
        ref={ref}
        onClose={() => mostrar(false)}
        className={`m-auto max-h-[90dvh] w-[94vw] overflow-y-auto overscroll-contain rounded-3xl bg-card p-4 text-foreground shadow-xl backdrop:bg-black/55 sm:p-6 [overflow-wrap:anywhere] ${ampla ? 'max-w-4xl' : 'max-w-xl'}`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="sz-h2">{titulo}</h2>
          <button
            type="button"
            aria-label="Fechar"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-muted hover:text-(--link)"
            onClick={() => ref.current?.close()}
          >
            <X aria-hidden />
          </button>
        </div>
        {aberta ? children : null}
      </dialog>
    </>
  )
}
