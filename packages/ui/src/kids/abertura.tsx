'use client'

import { type ComponentPropsWithRef, useEffect, useId, useRef } from 'react'
import { Botao } from './botao'

type Props = Omit<ComponentPropsWithRef<'button'>, 'onClick' | 'type'> & {
  onAbrir: () => void
}

/**
 * Só para abrir uma janela ou consultar dados. Nunca para salvar ou enviar.
 * Enquanto a tela carrega, o navegador mantém o pedido aberto. Cancelar,
 * tocar fora ou sair da tela descarta o pedido sem reproduzir eventos.
 */
export function BotaoDeAbertura({ onAbrir, children, ...props }: Props) {
  const id = useId()
  const espera = useRef<HTMLSpanElement>(null)
  const bloqueado =
    props.disabled || props['aria-disabled'] === true || props['aria-disabled'] === 'true'
  useEffect(() => {
    const painel = espera.current
    if (typeof painel?.hidePopover !== 'function' || !painel.matches(':popover-open')) return
    painel.hidePopover()
    if (!bloqueado) onAbrir()
  }, [onAbrir, bloqueado])

  return (
    <>
      <button
        {...props}
        type="button"
        disabled={bloqueado}
        popoverTarget={id}
        popoverTargetAction="show"
        onClick={(evento) => {
          evento.preventDefault()
          espera.current?.hidePopover?.()
          onAbrir()
        }}
      >
        {children}
      </button>
      <span
        ref={espera}
        id={id}
        popover="auto"
        className="kz-janela hidden text-center [&:popover-open]:block"
      >
        <span aria-live="polite" className="mb-3 block">
          Abrindo…
        </span>
        <Botao papel="outro" popoverTarget={id} popoverTargetAction="hide">
          Cancelar
        </Botao>
      </span>
    </>
  )
}
