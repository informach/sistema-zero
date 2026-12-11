import { afterEach, expect, it } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { ZappyDicaDaFaixa } from './ZappyDicaDaFaixa'

afterEach(cleanup)

function dica(explorador: boolean) {
  render(
    <StudioConfigProvider value={{ ...STANDALONE_CONFIG, explorador }}>
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('studio', 'explorador')}>
        <ZappyDicaDaFaixa />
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
