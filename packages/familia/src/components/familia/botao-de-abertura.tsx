'use client'

import { type ComponentPropsWithoutRef, useEffect, useId, useRef } from 'react'

type Props = Omit<ComponentPropsWithoutRef<'button'>, 'onClick' | 'type'> & {
  aviso: string
  onAbrir: () => void
}

/**
 * Para abrir uma tela ou formulário, nunca para confirmar, salvar ou enviar.
 * Sem JS o próprio navegador mostra um aviso cancelável. Só se ainda estiver
 * visível na hidratação abrimos o painel correspondente, sem repetir cliques.
 */
export function BotaoDeAbertura({ aviso, onAbrir, children, ...props }: Props) {
  const id = useId()
  const espera = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const painel = espera.current
    if (typeof painel?.hidePopover !== 'function' || !painel.matches(':popover-open')) return
    painel.hidePopover()
    if (!props.disabled) onAbrir()
  }, [onAbrir, props.disabled])

  return (
    <>
      <button
        {...props}
        type="button"
        popoverTarget={id}
        popoverTargetAction="show"
        onClick={(event) => {
          event.preventDefault()
          onAbrir()
        }}
      >
        {children}
      </button>
      <span
        ref={espera}
        id={id}
        popover="auto"
        className="m-auto hidden max-w-[90vw] rounded-2xl bg-card p-5 text-center text-foreground shadow-xl backdrop:bg-black/30 [&:popover-open]:block"
      >
        <span aria-live="polite" aria-atomic="true" className="block font-bold">
          {aviso}
        </span>
        <button
          type="button"
          className="sz-btn-outline mt-3 min-h-11"
          popoverTarget={id}
          popoverTargetAction="hide"
        >
          Cancelar abertura
        </button>
      </span>
    </>
  )
}
