'use client'

import { Botao } from '@sistemazero/member-shell/components/kids'
import { ChevronDown } from 'lucide-react'

/** O fim de uma lista longa: busca mais e fica no lugar. Some quando não há o que buscar. */
export function FimDaLista({
  ha,
  buscando,
  onMais,
}: {
  ha: boolean
  buscando: boolean
  onMais: () => void
}) {
  if (!ha) return null
  return (
    <Botao
      papel="outro"
      icone={ChevronDown}
      ocupado={buscando && 'Buscando'}
      onClick={onMais}
      className="self-center"
    >
      Ver mais
    </Botao>
  )
}
