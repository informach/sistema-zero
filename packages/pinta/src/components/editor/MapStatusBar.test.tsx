import { afterEach, describe, expect, it } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { CellPos } from '../../tiles/cellGeometry'
import { letraDaLinha, MapStatusBar } from './MapStatusBar'

afterEach(cleanup)

function barra(band: 'construtor' | 'inventor') {
  let mostrar: (cell: CellPos | null) => void = () => {}
  render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('pinta', band)}>
      <MapStatusBar cols={10} rows={8} register={(fn) => (mostrar = fn)} />
    </CreatorPresentationProvider>,
  )
  act(() => mostrar({ col: 4, row: 3 } as CellPos))
}

describe('a casa do mapa', () => {
  it('as linhas viram letras, como numa tabela', () => {
    expect(letraDaLinha(0)).toBe('A')
    expect(letraDaLinha(3)).toBe('D')
    expect(letraDaLinha(25)).toBe('Z')
    expect(letraDaLinha(26)).toBe('AA')
  })

  it('no Construtor a casa é "Linha D, coluna 5"', () => {
    barra('construtor')
    expect(screen.getByText('Linha D, coluna 5')).toBeTruthy()
  })

  it('nas outras faixas continua "Coluna 5 · Linha 4"', () => {
    barra('inventor')
    expect(screen.getByText('Coluna 5 · Linha 4')).toBeTruthy()
  })
})
