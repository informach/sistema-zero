'use client'

import { Escolha, type OpcaoDaEscolha } from './band-controls'
import type { CreatorGalleryOrder } from './creator-gallery-band'
import { useCreatorPresentation } from './creator-presentation'

/*
 * O "Ordenar" das galerias, fora do `creator-gallery-band` de propósito: ele traz o
 * `band-controls`, e a folha da galeria entra na primeira tela das ferramentas (ver o ⚠️ lá).
 */
const ORDER_OPTIONS: readonly OpcaoDaEscolha<CreatorGalleryOrder>[] = [
  { valor: 'recentes', rotulo: 'Recentes' },
  { valor: 'nome', rotulo: 'Nome (A–Z)' },
  { valor: 'antigos', rotulo: 'Mais antigos' },
]

/**
 * O "Ordenar" das galerias: a `Escolha` da faixa (três botões lado a lado, o marcado em relevo),
 * no lugar da lista nativa (C3, 12/12/2026).
 */
export function CreatorGalleryOrderChoice({
  value,
  onChange,
}: {
  value: CreatorGalleryOrder
  onChange: (order: CreatorGalleryOrder) => void
}) {
  const band = useCreatorPresentation()?.band
  return (
    <Escolha
      className="sz-tool-order"
      rotulo="Ordenar"
      opcoes={ORDER_OPTIONS}
      valor={value}
      onMudar={onChange}
      faixa={band}
    />
  )
}
