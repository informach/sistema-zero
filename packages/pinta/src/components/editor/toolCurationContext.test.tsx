/**
 * Trilhas por faixa (T8): a curadoria da caixa (o bloco de aula ou o Pinta essencial da faixa)
 * tem contexto próprio. Os editores de cenário grande e de mapa projetado não montam o contexto do
 * editor; antes a curadoria morava nele e lá chegava vazia, com todas as ferramentas à mostra.
 */
import { describe, expect, it } from 'bun:test'
import { render } from '@testing-library/react'
import { PINTA_TOOL_PRESETS } from '../../core/toolCuration'
import { PintaToolCurationProvider, useToolCuration } from './editorContext'

function Curadoria(): JSX.Element {
  const allowTools = useToolCuration()
  return <output>{allowTools ? allowTools.join(',') : 'tudo'}</output>
}

describe('a curadoria da caixa fora do contexto do editor', () => {
  it('chega a quem lê sem o contexto do editor (cenário grande e mapa projetado)', () => {
    const { container } = render(
      <PintaToolCurationProvider value={PINTA_TOOL_PRESETS.essencial}>
        <Curadoria />
      </PintaToolCurationProvider>,
    )
    expect(container.textContent).toBe(PINTA_TOOL_PRESETS.essencial.join(','))
  })

  it('sem curadoria do host, nada é escondido', () => {
    const { container } = render(<Curadoria />)
    expect(container.textContent).toBe('tudo')
  })
})
