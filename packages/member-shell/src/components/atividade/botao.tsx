'use client'

import { Button } from '@sistemazero/ui/button'
import { Botao, usePecasDoKids } from '@sistemazero/ui/kids'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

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
