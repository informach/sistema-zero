import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioLayoutProvider } from '../../studio/layoutContext'
import { ClassicStage } from './ClassicStage'
import { chaveDasPartes, lerPartes, proximoEstado } from './InventorPartes'

const ID = '01J0000000000000000000PART'

function palco(inventor: boolean) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({
    project: createEmptyProject(ID, 'Estação Órbita'),
    isDirty: false,
    saveError: null,
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, construtor: inventor, inventor }}>
        <StudioLayoutProvider value={{ width: 1440, isNarrow: false, isCompact: false }}>
          <ClassicStage subject="game" phone={false} cards="error">
            <div />
          </ClassicStage>
        </StudioLayoutProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
}

describe('as partes do projeto do Inventor', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('põe partes, avança o estado ao tocar e guarda por projeto neste aparelho', () => {
    palco(true)
    fireEvent.change(screen.getByLabelText('Nova parte do projeto'), {
      target: { value: 'Drones' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Pôr parte' }))
    const drones = screen.getByRole('button', { name: /Drones, A fazer/ })
    fireEvent.click(drones)
    expect(screen.getByRole('button', { name: /Drones, Testando/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Drones, Testando/ }))
    expect(screen.getByText('1 de 1 feitas')).toBeTruthy()
    expect(lerPartes(window.localStorage.getItem(chaveDasPartes(ID)))).toEqual([
      { nome: 'Drones', estado: 'done' },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Tirar a parte Drones' }))
    expect(lerPartes(window.localStorage.getItem(chaveDasPartes(ID)))).toEqual([])
  })

  it('o Construtor não vê as partes', () => {
    palco(false)
    expect(screen.queryByText('Partes do projeto:') === null).toBe(true)
  })

  it('o estado dá a volta e a leitura descarta o que não tem o formato', () => {
    expect(proximoEstado('todo')).toBe('testing')
    expect(proximoEstado('done')).toBe('todo')
    expect(lerPartes('[{"nome":"Placar","estado":"done"},{"nome":"","estado":"todo"},1]')).toEqual([
      { nome: 'Placar', estado: 'done' },
    ])
    expect(lerPartes('não é json')).toEqual([])
  })
})
