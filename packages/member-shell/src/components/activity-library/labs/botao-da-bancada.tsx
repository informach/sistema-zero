'use client'

import { Button } from '@sistemazero/ui/button'
import { Botao, usePecasDoKids } from '@sistemazero/ui/kids'
import type { ComponentPropsWithoutRef } from 'react'

/** Ações e seletores da ferramenta. Segmentos de frações e células do desenho
 * conservam sua geometria própria, independente do tamanho de um comando. */
export function BotaoDaBancada({
  variant,
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<'button'> & { variant?: 'default' | 'outline' | 'ghost' }) {
  if (!usePecasDoKids())
    return (
      <Button variant={variant} className={className} {...props}>
        {children}
      </Button>
    )
  return (
    <Botao
      papel={variant === 'outline' || variant === 'ghost' ? 'outro' : 'seguir'}
      icone={null}
      className={`kz-bancada-acao ${className ?? ''}`}
      {...props}
    >
      {children}
    </Botao>
  )
}
