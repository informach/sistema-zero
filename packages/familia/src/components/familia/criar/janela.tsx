'use client'

import { X } from 'lucide-react'
import { type ReactNode, useId, useRef, useState } from 'react'

/** Exemplos e listas montam sob demanda. Um roteiro curto pode vir no HTML e abrir
 * pelo navegador mesmo enquanto o JavaScript da página está chegando. */
export function Janela({
  titulo,
  rotulo,
  botao,
  classe,
  ampla = false,
  imediata = false,
  children,
}: {
  titulo: string
  rotulo?: string
  botao: ReactNode
  classe: string
  ampla?: boolean
  imediata?: boolean
  children: ReactNode
}) {
  const id = useId()
  const alvo = imediata ? id : undefined
  const ref = useRef<HTMLDialogElement>(null)
  const [aberta, mostrar] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={rotulo}
        className={classe}
        popoverTarget={alvo}
        popoverTargetAction={imediata ? 'show' : undefined}
        onClick={(event) => {
          // Depois da hidratação, o diálogo modal cuida do foco e da tecla Escape.
          event.preventDefault()
          const janela = ref.current
          if (!janela || janela.open) return
          if (
            imediata &&
            typeof janela.showPopover === 'function' &&
            janela.matches(':popover-open')
          )
            return
          if (!imediata) mostrar(true)
          janela.showModal()
          janela.scrollTo?.(0, 0)
        }}
      >
        {botao}
      </button>
      <dialog
        id={alvo}
        popover={imediata ? 'auto' : undefined}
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
            popoverTarget={alvo}
            popoverTargetAction={imediata ? 'hide' : undefined}
            onClick={(event) => {
              // Se já estava aberto antes de hidratar, o navegador continua cuidando do fechamento.
              if (imediata && !ref.current?.open) return
              event.preventDefault()
              ref.current?.close()
            }}
          >
            <X aria-hidden />
          </button>
        </div>
        {imediata || aberta ? children : null}
      </dialog>
    </>
  )
}
