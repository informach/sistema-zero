import { afterEach, describe, expect, it } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { InventorVocabulario, VOCABULARIO_DA_PONTE } from './InventorVocabulario'

describe('o vocabulário da Ponte do Inventor', () => {
  afterEach(cleanup)

  it('mostra cada sinal com o que ele quer dizer, só no Inventor', () => {
    render(
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, inventor: true }}>
        <InventorVocabulario />
      </StudioConfigProvider>,
    )
    expect(screen.getByText('O que o texto quer dizer')).toBeTruthy()
    expect(screen.getByText('if ( … )')).toBeTruthy()
    expect(screen.getByText(/é o bloco “se”/)).toBeTruthy()
    expect(document.querySelectorAll('dt')).toHaveLength(VOCABULARIO_DA_PONTE.length)
  })

  it('as outras faixas não veem o vocabulário', () => {
    render(
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, construtor: true }}>
        <InventorVocabulario />
      </StudioConfigProvider>,
    )
    expect(screen.queryByText('O que o texto quer dizer') === null).toBe(true)
  })
})
