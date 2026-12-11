/**
 * Rodapé do editor de mapa: tamanho atual (colunas × linhas) e a célula sob o
 * cursor. O hover chega por callback-ref (o pai chama `register(setHover)` e
 * dispara no pointermove SEM re-renderizar o editor inteiro — senão os até 64
 * thumbs do picker repintariam a 60fps).
 */
import { creatorBandIsConstrutor } from '@sistemazero/core/creator-tools'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type { JSX } from 'react'
import { useEffect, useState } from 'react'
import { COPY } from '../../core/copy'
import type { CellPos } from '../../tiles/cellGeometry'

/** A letra da linha da grade (0 → A, 25 → Z, 26 → AA), como numa tabela. */
export function letraDaLinha(row: number): string {
  let n = Math.max(0, Math.floor(row))
  let letra = ''
  do {
    letra = String.fromCharCode(65 + (n % 26)) + letra
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return letra
}

export function MapStatusBar({
  cols,
  rows,
  register,
}: {
  cols: number
  rows: number
  register: (fn: (cell: CellPos | null) => void) => void
}): JSX.Element {
  const [hover, setHover] = useState<CellPos | null>(null)
  // O Construtor (proposta visual de 11/12/2026, prancha F2): a casa em letra e número, o jeito das
  // linhas e colunas que o guia pede nesta faixa.
  const casa = creatorBandIsConstrutor(useCreatorPresentation()?.band)
  useEffect(() => {
    register(setHover)
    return () => register(() => {})
  }, [register])
  return (
    <span className="text-sm font-bold text-pin-muted tabular-nums">
      {COPY.tiles.statusSize(cols, rows)}
      {hover ? (
        <span className="ml-3">
          {casa
            ? COPY.tiles.statusCasa(letraDaLinha(hover.row), hover.col + 1)
            : COPY.tiles.statusCell(hover.col + 1, hover.row + 1)}
        </span>
      ) : null}
    </span>
  )
}
