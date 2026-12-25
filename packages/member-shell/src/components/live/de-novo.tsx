'use client'

import { Button } from '@sistemazero/ui'
import { Botao, usePecasDoKids } from '../kids'

/** O botão de repetir o que não veio, na peça de cada comunidade. */
export function DeNovo({ onClick, className }: { onClick(): void; className?: string }) {
  if (usePecasDoKids())
    return (
      <Botao papel="denovo" className={className} onClick={onClick}>
        Tentar de novo
      </Botao>
    )
  return (
    <Button className={className} variant="outline" onClick={onClick}>
      Tentar de novo
    </Button>
  )
}
