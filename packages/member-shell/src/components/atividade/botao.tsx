'use client'

import { Button } from '@sistemazero/ui/button'
import { Botao, BotaoDePainel, usePecasDoKids } from '@sistemazero/ui/kids'
import type { LucideIcon } from 'lucide-react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

/** Um botão da atividade: o `Botao` do design system no Kids e o da casa no Família e na Escola. */
export function BotaoDaAtividade({
  papel,
  icone,
  parado = false,
  onClick,
  children,
}: {
  papel: 'seguir' | 'denovo' | 'outro'
  icone?: LucideIcon
  parado?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return usePecasDoKids() ? (
    <Botao papel={papel} icone={icone} disabled={parado} onClick={onClick}>
      {children}
    </Botao>
  ) : (
    <Button
      size="sm"
      variant={papel === 'seguir' ? 'default' : 'outline'}
      disabled={parado}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

/** Um botão da barra do alto da atividade (Expandir, Jogar de novo): desenho e palavra. */
export function BotaoDaBarra({
  icone: Icone,
  pequeno = false,
  children,
  ...resto
}: ComponentPropsWithoutRef<'button'> & {
  icone: LucideIcon
  /** No Família e na Escola, a altura menor das barras das ferramentas. */
  pequeno?: boolean
}) {
  return usePecasDoKids() ? (
    <BotaoDePainel icone={Icone} emPeNoCelular {...resto}>
      {children}
    </BotaoDePainel>
  ) : (
    <Button
      type="button"
      variant="outline"
      size={pequeno ? 'sm' : 'default'}
      className={pequeno ? undefined : 'min-h-11 whitespace-normal'}
      {...resto}
    >
      <Icone className="size-4" aria-hidden />
      {children}
    </Button>
  )
}
