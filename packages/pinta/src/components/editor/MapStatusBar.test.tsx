import { afterEach, describe, expect, it } from 'bun:test'
import {
  creatorBandIsConstrutor,
  creatorPedagogicalPresentation,
} from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, cleanup, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import type { CellPos } from '../../tiles/cellGeometry'
import { casaLabels, MapCasaRulers } from './MapCasaRulers'
import { letraDaLinha, MapStatusBar } from './MapStatusBar'

afterEach(cleanup)

function barra(band: 'construtor' | 'inventor' | 'arquiteto') {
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

  it('no Inventor também, pelo jeito de projeto', () => {
    barra('inventor')
    expect(screen.getByText('Linha D, coluna 5')).toBeTruthy()
  })

  it('nas outras faixas continua "Coluna 5 · Linha 4"', () => {
    barra('arquiteto')
    expect(screen.getByText('Coluna 5 · Linha 4')).toBeTruthy()
  })
})

describe('as casas na borda da grade (Construtor)', () => {
  it('colunas em número e linhas em letra, no centro de cada casa, contando a origem e o anel', () => {
    expect(casaLabels('col', 3, 0, 32, 0)).toEqual([
      { pos: 16, label: '1' },
      { pos: 48, label: '2' },
      { pos: 80, label: '3' },
    ])
    expect(casaLabels('row', 2, 0, 32, 1).map((item) => [item.pos, item.label])).toEqual([
      [48, 'A'],
      [80, 'B'],
    ])
    expect(casaLabels('col', 1, 4, 32, 0)[0]?.label).toBe('5')
    expect(casaLabels('row', 1, 3, 32, 0)[0]?.label).toBe('D')
  })

  it('no zoom pequeno pula casas para os rótulos não se encavalarem', () => {
    const labels = casaLabels('col', 12, 0, 8, 0)
    expect(labels.map((item) => item.label)).toEqual(['1', '4', '7', '10'])
    expect(labels[1]?.pos).toBe(28)
  })

  function palco(band: 'construtor' | 'explorador') {
    function Palco() {
      const stageRef = useRef<HTMLDivElement>(null)
      const paperRef = useRef<HTMLDivElement>(null)
      return (
        <MapCasaRulers
          enabled={creatorBandIsConstrutor(band)}
          stageRef={stageRef}
          paperRef={paperRef}
          cols={12}
          rows={7}
          origin={{ col: 0, row: 0 }}
          cellPx={32}
          pad={0}
        >
          <div ref={stageRef} data-testid="palco">
            <div ref={paperRef} />
          </div>
        </MapCasaRulers>
      )
    }
    return render(<Palco />)
  }

  it('no Construtor as tiras mostram A a G e 1 a 12; nas outras faixas não aparecem', () => {
    const view = palco('construtor')
    const linhas = [...view.container.querySelectorAll('[data-map-casas="linhas"] text')]
    const colunas = [...view.container.querySelectorAll('[data-map-casas="colunas"] text')]
    expect(linhas.map((node) => node.textContent).join('')).toBe('ABCDEFG')
    expect(colunas.length).toBe(12)
    expect(colunas.at(-1)?.textContent).toBe('12')
    cleanup()
    const outra = palco('explorador')
    expect(outra.container.querySelector('[data-map-casas]') === null).toBe(true)
    expect(outra.getByTestId('palco') !== null).toBe(true)
  })
})
