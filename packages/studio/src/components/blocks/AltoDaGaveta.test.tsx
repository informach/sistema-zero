import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import * as Blockly from 'blockly/core'
import { TitledVerticalFlyout } from '../../blockly/titledFlyout'
import { AltoDaGaveta } from './AltoDaGaveta'

afterEach(cleanup)

/** A gaveta do Blockly sem o SVG: só o que o título lê dela. */
function mesaDeTeste() {
  let aberta = false
  let avisar: (() => void) | undefined
  const reserveTop = mock((_px: number) => {})
  const flyout = Object.assign(Object.create(TitledVerticalFlyout.prototype), {
    isVisible: () => aberta,
    getX: () => 240,
    getWidth: () => 380,
    reserveTop,
    watch: (ouvinte: () => void) => {
      avisar = ouvinte
      return () => {
        avisar = undefined
      }
    },
  })
  const toolbox = Object.assign(Object.create(Blockly.Toolbox.prototype), {
    getSelectedItem: () => ({ getName: () => '🧩 Variáveis' }),
  })
  const mudar = (agora: boolean) =>
    act(() => {
      aberta = agora
      avisar?.()
    })
  const hideChaff = mock(() => mudar(false))
  const workspace = { getFlyout: () => flyout, getToolbox: () => toolbox, hideChaff }
  return { workspace: workspace as unknown as Blockly.WorkspaceSvg, mudar, hideChaff, reserveTop }
}

test('o título aparece com a gaveta, sem o emoji, e o Fechar fecha a gaveta', () => {
  const { workspace, mudar, hideChaff, reserveTop } = mesaDeTeste()
  render(<AltoDaGaveta workspace={workspace} />)
  expect(screen.queryByText('Variáveis') === null).toBe(true)

  mudar(true)
  expect(screen.getByText('Variáveis').textContent).toBe('Variáveis')
  expect(reserveTop).toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: 'Fechar a gaveta' }))
  expect(hideChaff).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Variáveis') === null).toBe(true)
})

test('ao sair da tela, a gaveta devolve o lugar do título', () => {
  const { workspace, mudar, reserveTop } = mesaDeTeste()
  const { unmount } = render(<AltoDaGaveta workspace={workspace} />)
  mudar(true)
  unmount()
  expect(reserveTop).toHaveBeenLastCalledWith(0)
})
