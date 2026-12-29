import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject, type Project } from '#core'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import {
  type ResolvedStudioConfig,
  STANDALONE_CONFIG,
  StudioConfigProvider,
} from '../../studio/config'
import { StudioOpenProjectProvider } from '../../studio/open-project'
import {
  BotaoDasVersoes,
  chaveDasVersoesDoExplorador,
  JanelaDasVersoes,
  lerVersoes,
} from './VersoesDoProjeto'

const ID = '01J0000000000000000000VERS'
const blocos = (id: string) => ({
  szBehaviorAreasVersion: 7,
  blocks: {
    languageVersion: 0,
    blocks: [{ type: 'sz_frame_events', id: `area-${id}`, x: 40, y: 40 }],
  },
})

function barra(config: Partial<ResolvedStudioConfig>, opened: string[] = []) {
  const stores = createStudioStores({ persistence: 'none' })
  const project = { ...createEmptyProject(ID, 'Pega estrela'), blocksState: blocos('agora') }
  let copias = 0
  stores.project.setState({
    project,
    isDirty: false,
    saveError: null,
    // As versões NÃO são mais cópias: duplicar seria um erro.
    duplicateProject: async () => {
      copias += 1
      return null
    },
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, ...config }}>
        <StudioOpenProjectProvider value={(id) => opened.push(id)}>
          <BotaoDasVersoes />
          <JanelaDasVersoes />
        </StudioOpenProjectProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
  return { stores, copias: () => copias }
}

const projeto = (stores: ReturnType<typeof createStudioStores>) =>
  stores.project.getState().project as Project

describe('as Versões dentro do projeto de blocos', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('"Guardar esta versão" guarda os blocos no próprio projeto, com o nome, sem cópia', async () => {
    const { stores, copias } = barra({ explorador: true, extensions: true })
    act(() => screen.getByRole('button', { name: 'Versões' }).click())
    expect(screen.getByText('Nenhuma versão guardada ainda.')).toBeTruthy()
    const nome = screen.getByRole('textbox', { name: 'Nome da versão' }) as HTMLInputElement
    expect(nome.value).toBe('Versão 1')
    fireEvent.change(nome, { target: { value: 'Pulo funcionando' } })
    act(() => screen.getByRole('button', { name: 'Guardar esta versão' }).click())
    await waitFor(() => {
      if (!screen.queryByText('Versão guardada no projeto.')) throw new Error('sem aviso')
    })
    expect(copias()).toBe(0)
    expect(projeto(stores).blockVersions?.map((v) => v.name)).toEqual(['Pulo funcionando'])
    expect(screen.getByText('Pulo funcionando')).toBeTruthy()
    expect(
      (screen.getByRole('textbox', { name: 'Nome da versão' }) as HTMLInputElement).value,
    ).toBe('Versão 2')
  })

  it('"Voltar a esta versão" pede confirmação, troca os blocos e guarda os de agora', async () => {
    const { stores } = barra({ construtor: true, extensions: true })
    stores.project.getState().saveBlockVersion('Funcionava', 1000)
    stores.project.setState({ project: { ...projeto(stores), blocksState: blocos('quebrado') } })
    act(() => stores.ui.setState({ versoesAbertas: true }))
    act(() => screen.getByRole('button', { name: 'Voltar a Funcionava' }).click())
    expect(screen.getByText('Os blocos de agora ficam guardados.')).toBeTruthy()
    act(() => screen.getByRole('button', { name: 'Voltar agora' }).click())
    await waitFor(() => {
      if (!screen.queryByText(/Os blocos voltaram para "Funcionava"/)) throw new Error('sem aviso')
    })
    expect(projeto(stores).blocksState).toEqual(blocos('agora'))
    expect(projeto(stores).blockVersions?.map((v) => v.name)).toEqual([
      'Funcionava',
      'Antes de voltar a Funcionava',
    ])
  })

  it('as cópias guardadas antes continuam com "Abrir"', () => {
    window.localStorage.setItem(
      chaveDasVersoesDoExplorador(ID),
      JSON.stringify([{ id: 'v1', nome: 'Pega estrela · versão 1', em: 1 }]),
    )
    const opened: string[] = []
    const { stores } = barra({ explorador: true, extensions: true }, opened)
    act(() => stores.ui.setState({ versoesAbertas: true }))
    act(() => screen.getByRole('button', { name: 'Abrir Pega estrela · versão 1' }).click())
    expect(opened).toEqual(['v1'])
    expect(stores.ui.getState().versoesAbertas).toBe(false)
  })

  it('no Explorador e no Construtor do Estúdio livre; a aula, a Faísca e as outras faixas seguem sem', () => {
    for (const config of [
      { explorador: true, extensions: false },
      { construtor: true, extensions: false },
      { faisca: true, extensions: true },
      { extensions: true },
    ]) {
      barra(config)
      expect(screen.queryByRole('button', { name: 'Versões' }) === null).toBe(true)
      cleanup()
    }
    barra({ construtor: true, extensions: true })
    expect(screen.getByRole('button', { name: 'Versões' })).toBeTruthy()
  })

  it('a lista das cópias de antes ignora o que não tem o formato', () => {
    window.localStorage.setItem(
      chaveDasVersoesDoExplorador(ID),
      JSON.stringify([{ id: 'v1', nome: 'ok', em: 1 }, { id: 2 }, 'x', null]),
    )
    expect(lerVersoes(ID)).toEqual([{ id: 'v1', nome: 'ok', em: 1 }])
    window.localStorage.setItem(chaveDasVersoesDoExplorador(ID), '{quebrado')
    expect(lerVersoes(ID)).toEqual([])
  })
})
