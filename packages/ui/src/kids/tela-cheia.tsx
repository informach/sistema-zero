'use client'

import { clsx } from 'clsx'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { useModalA11y } from '../components/ui/use-modal-a11y'

/**
 * Cobre a página inteira, com o conteúdo no meio e as ações presas no pé: o fim da aula. O conteúdo
 * rola; o pé fica à vista. Para comemorar com um botão só, use a `Festa`.
 *
 * Não é `<dialog>` porque abre outras telas por cima ("Ver meu jogo", a festa do curso), e as que
 * nascem no `body` ficariam atrás dele.
 */
export function TelaCheia({
  pe,
  emCartao = false,
  parada = false,
  onFechar,
  className,
  children,
  ...resto
}: {
  /** Os botões do pé. O que leva adiante vem por último, à direita. */
  pe: ReactNode
  /** O conteúdo dentro de um cartão: do Arquiteto em diante. */
  emCartao?: boolean
  /** Há outra tela por cima, e o Esc é dela. */
  parada?: boolean
  onFechar: () => void
} & Pick<ComponentPropsWithoutRef<'div'>, 'aria-labelledby' | 'className' | 'children'> & {
    'data-band'?: string
  }) {
  const ref = useModalA11y({ open: true, onClose: () => (parada ? undefined : onFechar()) })
  return (
    <div
      {...resto}
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      className={clsx('kz-cheia', className)}
    >
      <div className={clsx('kz-cheia__miolo', emCartao && 'kz-carta kz-carta--cheia')}>
        {children}
      </div>
      <footer className="kz-cheia__pe">{pe}</footer>
    </div>
  )
}
