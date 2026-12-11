import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject, type Project } from '#core'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import {
  type ResolvedStudioConfig,
  STANDALONE_CONFIG,
  StudioConfigProvider,
} from '../../studio/config'
import { StudioOpenProjectProvider } from '../../studio/open-project'
import { chaveDasVersoesDoExplorador, ExploradorVersoes, lerVersoes } from './ExploradorVersoes'

const ID = '01J0000000000000000000VERS'

function barra(config: Partial<ResolvedStudioConfig>, opened: string[] = []) {
  const stores = createStudioStores({ persistence: 'none' })
  const project = createEmptyProject(ID, 'Pega estrela')
  const copias: Project[] = []
  const nomes: Record<string, string> = {}
  stores.project.setState({
    project,
    isDirty: false,
    saveError: null,
    // A cópia de verdade passa pelo IndexedDB; aqui basta saber que foi pedida e com que nome.
    duplicateProject: async (id: string) => {
      const copia = { ...project, id: `${id}-copia-${copias.length + 1}` }
      copias.push(copia)
      return copia
    },
    renameProject: async (id: string, name: string) => {
      nomes[id] = name
    },
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, ...config }}>
        <StudioOpenProjectProvider value={(id) => opened.push(id)}>
          <ExploradorVersoes />
        </StudioOpenProjectProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
  return { stores, copias, nomes }
}

describe('as Versões do Explorador (L8)', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('"Guardar esta versão" guarda uma cópia numerada e a lista dela neste aparelho', async () => {
    const { copias, nomes } = barra({ explorador: true, extensions: true })
    act(() => screen.getByRole('button', { name: 'Versões' }).click())
    expect(screen.getByText('Nenhuma versão guardada ainda.')).toBeTruthy()
    act(() => screen.getByRole('button', { name: 'Guardar esta versão' }).click())
    await waitFor(() => expect(screen.getByText('Guardada em Meus projetos.')).toBeTruthy())
    expect(copias.length).toBe(1)
    const copia = copias[0]?.id ?? ''
    expect(nomes[copia]).toBe('Pega estrela · versão 1')
    expect(lerVersoes(ID).map((v) => v.nome)).toEqual(['Pega estrela · versão 1'])
    expect(screen.getByText('Pega estrela · versão 1')).toBeTruthy()
  })

  it('"Abrir" leva à versão guardada pelo host', () => {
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

  it('só no Explorador e no Estúdio livre (a aula, a Faísca e as outras faixas seguem sem)', () => {
    for (const config of [
      { explorador: true, extensions: false },
      { faisca: true, extensions: true },
      { construtor: true, extensions: true },
      { extensions: true },
    ]) {
      barra(config)
      expect(screen.queryByRole('button', { name: 'Versões' }) === null).toBe(true)
      cleanup()
    }
  })

  it('a lista lida do aparelho ignora o que não tem o formato', () => {
    window.localStorage.setItem(
      chaveDasVersoesDoExplorador(ID),
      JSON.stringify([{ id: 'v1', nome: 'ok', em: 1 }, { id: 2 }, 'x', null]),
    )
    expect(lerVersoes(ID)).toEqual([{ id: 'v1', nome: 'ok', em: 1 }])
    window.localStorage.setItem(chaveDasVersoesDoExplorador(ID), '{quebrado')
    expect(lerVersoes(ID)).toEqual([])
  })
})
