import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { generateProjectFilesWithMap } from '#generators'
import type { SZIRV2 } from '#ir'
import { scriptDoTeste } from '../../preview/trialRun'
import { blockGenerationInput } from '../../state/blockGenerationInput'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioLayoutProvider } from '../../studio/layoutContext'
import { ClassicStage } from './ClassicStage'
import { chaveDasPartes, lerPartes, proximoEstado } from './InventorPartes'

const ID = '01J0000000000000000000PART'

function palco(
  inventor: boolean,
  project: ReturnType<typeof createEmptyProject> = createEmptyProject(ID, 'Estação Órbita'),
) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({
    project,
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
  return stores
}

/** Um projeto de blocos cujo script salvo é o que os blocos geram (o teste da parte confere). */
function projetoComPilhas() {
  const ir = {
    version: 2,
    html: [],
    css: [],
    behavior: {
      start: [],
      events: [
        { type: 'event', target: 'drone', event: 'click', body: [], __id: 'pilha-drone' },
        { type: 'event', target: 'robo', event: 'click', body: [], __id: 'pilha-robo' },
      ],
      loops: [],
    },
    extensions: [],
  } as unknown as SZIRV2
  const base = createEmptyProject(ID, 'Estação Órbita')
  const files = generateProjectFilesWithMap(
    blockGenerationInput(ir, { ...base, ir } as never, false),
  ).files
  return { ...base, ir, files: { ...base.files, ...files } } as typeof base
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
      { nome: 'Drones', estado: 'done', pilhas: [] },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Tirar a parte Drones' }))
    expect(lerPartes(window.localStorage.getItem(chaveDasPartes(ID)))).toEqual([])
  })

  it('a parte com pilhas testa sozinha na prévia e volta ao jogo inteiro', async () => {
    window.localStorage.setItem(
      chaveDasPartes(ID),
      JSON.stringify([{ nome: 'Drones', estado: 'todo', pilhas: ['pilha-drone'] }]),
    )
    const stores = palco(true, projetoComPilhas())
    // O painel de blocos registra as peças do teste (aqui, sem bancada: nenhum bloco escolhido).
    act(() =>
      stores.ui.setState({
        testeDaParte: { script: scriptDoTeste, pilhaEscolhida: () => null, acender: () => {} },
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Testar só Drones' }))
    await waitFor(() => expect(stores.ui.getState().trialRun !== null).toBe(true))
    expect(stores.ui.getState().trialRun).toEqual({
      projectId: ID,
      parte: 'Drones',
      rootIds: ['pilha-drone'],
    })
    expect(await screen.findByText(/Testando só: Drones/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo inteiro' }))
    expect(stores.ui.getState().trialRun).toBe(null)
    // Sem bloco escolhido na bancada, o + explica o que fazer.
    fireEvent.click(screen.getByRole('button', { name: 'Pôr a pilha escolhida na parte Drones' }))
    expect(await screen.findByText(/Escolha um bloco de uma pilha/)).toBeTruthy()
  })

  it('o Construtor não vê as partes', () => {
    palco(false)
    expect(screen.queryByText('Partes do projeto:') === null).toBe(true)
  })

  it('o estado dá a volta e a leitura descarta o que não tem o formato', () => {
    expect(proximoEstado('todo')).toBe('testing')
    expect(proximoEstado('done')).toBe('todo')
    expect(lerPartes('[{"nome":"Placar","estado":"done"},{"nome":"","estado":"todo"},1]')).toEqual([
      { nome: 'Placar', estado: 'done', pilhas: [] },
    ])
    // As pilhas guardadas voltam, sem repetição e sem o que não é id.
    expect(
      lerPartes('[{"nome":"Drones","estado":"todo","pilhas":["a","a",3,"b"]}]')[0]?.pilhas,
    ).toEqual(['a', 'b'])
    expect(lerPartes('não é json')).toEqual([])
  })
})
