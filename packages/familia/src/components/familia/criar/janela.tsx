'use client'

import { X } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'

/** A galeria monta sob demanda. O restante pode vir no HTML e abrir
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
  const alvo = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const [aberta, mostrar] = useState(false)
  useEffect(() => {
    const janela = ref.current
    if (imediata || !janela || typeof janela.showPopover !== 'function') return
    const sincronizar = () => mostrar(janela.matches(':popover-open') || janela.open)
    sincronizar()
    janela.addEventListener('toggle', sincronizar)
    return () => janela.removeEventListener('toggle', sincronizar)
  }, [imediata])
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={rotulo}
        className={classe}
        popoverTarget={alvo}
        popoverTargetAction="show"
        onClick={(event) => {
          // Depois da hidratação, o diálogo modal cuida do foco e da tecla Escape.
          event.preventDefault()
          const janela = ref.current
          if (!janela || janela.open) return
          if (typeof janela.showPopover === 'function' && janela.matches(':popover-open')) return
          if (!imediata) mostrar(true)
          janela.showModal()
          janela.scrollTo?.(0, 0)
        }}
      >
        {botao}
      </button>
      <dialog
        id={alvo}
        popover="auto"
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
            popoverTargetAction="hide"
            onClick={(event) => {
              // Se já estava aberto antes de hidratar, o navegador continua cuidando do fechamento.
              if (!ref.current?.open) return
              event.preventDefault()
              ref.current?.close()
            }}
          >
            <X aria-hidden />
          </button>
        </div>
        {imediata || aberta ? children : <p role="status">Carregando suas criações…</p>}
      </dialog>
    </>
  )
}
