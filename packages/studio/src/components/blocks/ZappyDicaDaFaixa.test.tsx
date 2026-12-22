import { afterEach, expect, it } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { ZappyDicaDaFaixa } from './ZappyDicaDaFaixa'

afterEach(cleanup)

function dica(explorador: boolean, root = document.createElement('div'), horizontalLayout = false) {
  render(
    <StudioConfigProvider value={{ ...STANDALONE_CONFIG, explorador }}>
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'explorador')}>
        <ZappyDicaDaFaixa workspace={{ horizontalLayout, getInjectionDiv: () => root }} />
      </CreatorPresentationProvider>
    </StudioConfigProvider>,
  )
}

it('no Explorador o Zappy dá a dica da faixa, que a criança pode esconder', () => {
  dica(true)
  const balao = screen.getByRole('complementary', { name: 'Dica do Zappy' })
  expect(balao.textContent?.length).toBeGreaterThan(10)
  fireEvent.click(screen.getByRole('button', { name: 'Esconder' }))
  expect(screen.queryByRole('complementary', { name: 'Dica do Zappy' }) === null).toBe(true)
})

it('fora do jeito do Explorador não há dica fixa', () => {
  dica(false)
  expect(screen.queryByRole('complementary', { name: 'Dica do Zappy' }) === null).toBe(true)
})

it('reserva a largura da paleta lateral sem recuar quando a paleta está no topo', () => {
  const root = document.createElement('div')
  const paleta = root.appendChild(document.createElement('div'))
  paleta.className = 'blocklyToolbox'
  Object.defineProperty(paleta, 'offsetWidth', { value: 190 })
  for (const [layout, width] of [
    ['vertical', 190],
    ['horizontal', 0],
  ] as const) {
    dica(true, root, layout === 'horizontal')
    expect(screen.getByRole('complementary').style.left).toBe(`calc(${width}px + 1rem)`)
    cleanup()
  }
})
