import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioLayoutProvider } from '../../studio/layoutContext'
import { ClassicStage } from './ClassicStage'
import { chaveDaConferencia } from './ConstrutorConferencia'

const ID = '01J0000000000000000000CONF'

function palco(construtor: boolean, extensions = false) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({
    project: createEmptyProject(ID, 'Coleta na floresta'),
    isDirty: false,
    saveError: null,
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, construtor, extensions }}>
        <StudioLayoutProvider value={{ width: 1440, isNarrow: false, isCompact: false }}>
          <ClassicStage subject="game" phone={false} cards="error">
            <div />
          </ClassicStage>
        </StudioLayoutProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
}

describe('a lista de conferência do Construtor', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('marca os casos testados e guarda por projeto neste aparelho', () => {
    palco(true)
    expect(screen.getByText('0 de 5 testados')).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Começo' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Vitória' }))
    expect(screen.getByText('2 de 5 testados')).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem(chaveDaConferencia(ID)) ?? '[]')).toEqual([
      'start',
      'win',
    ])
    cleanup()
    palco(true)
    expect((screen.getByRole('checkbox', { name: 'Vitória' }) as HTMLInputElement).checked).toBe(
      true,
    )
  })

  it('o Guardar como versão só aparece no Estúdio livre', () => {
    palco(true)
    expect(screen.queryByRole('button', { name: 'Guardar como versão' }) === null).toBe(true)
    cleanup()
    palco(true, true)
    expect(screen.getByRole('button', { name: 'Guardar como versão' })).toBeTruthy()
  })

  it('fora do Construtor o palco segue sem a faixa', () => {
    palco(false)
    expect(screen.queryByText(/testados/) === null).toBe(true)
  })
})
