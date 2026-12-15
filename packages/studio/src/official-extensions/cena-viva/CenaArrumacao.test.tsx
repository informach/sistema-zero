import { afterEach, describe, expect, it } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { CENA_STAGE_BAR_PX, ClassicStage } from '../../components/preview/ClassicStage'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioLayoutProvider } from '../../studio/layoutContext'
import { StudioExecutionProvider } from '../../studio/observation'
import { CENA_STAGE_BAR_PX as RUNTIME_BAR_PX } from './runtimeStage'

const ID = '01J0000000000000000000CENA'

const BLOCKS = {
  blocks: {
    languageVersion: 0,
    blocks: [
      { type: 'sz_frame_cv_comecar', fields: { QUEM: 'pronta:gato' } },
      { type: 'sz_frame_cv_tocar', fields: { QUEM: 'pronta:gato' } },
    ],
  },
  szCenaViva: {
    palco: '2d',
    inicio: 'pronta:praia',
    casas: [
      { quem: 'pronta:gato', coluna: 2, linha: 3 },
      { quem: 'pronta:peixe', coluna: 3, linha: 3 },
    ],
    escolhido: 'pronta:gato',
  },
}

function palco({
  cena = true,
  observer = false,
  faisca = true,
}: {
  cena?: boolean
  observer?: boolean
  faisca?: boolean
} = {}) {
  const stores = createStudioStores({ persistence: 'none' })
  const project = {
    ...createEmptyProject(ID, 'Meu palco'),
    blocksState: BLOCKS,
    installedExtensions: cena ? [{ id: 'cena-viva', version: '0.2.0' }] : [],
  }
  stores.project.setState({
    project: project as never,
    isDirty: false,
    saveError: null,
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, faisca }}>
        <StudioExecutionProvider
          value={{
            editingAccess: observer ? 'observer' : 'author',
            autoRun: true,
            requireIsolatedPreview: false,
            muted: false,
          }}
        >
          <StudioLayoutProvider value={{ width: 1440, isNarrow: false, isCompact: false }}>
            <ClassicStage subject="game" phone={false} cards="error">
              <div />
            </ClassicStage>
          </StudioLayoutProvider>
        </StudioExecutionProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
  return stores
}

describe('a arrumação da Cena Viva no Estúdio (L2)', () => {
  afterEach(cleanup)

  it('o palco do Estúdio reserva a mesma barra que o motor desenha', () => {
    expect(CENA_STAGE_BAR_PX).toBe(RUNTIME_BAR_PX)
  })

  it('só aparece num projeto com a Cena Viva', async () => {
    palco({ cena: false })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(document.querySelector('[data-sz-cena-arrumacao]') === null).toBe(true)
  })

  it('a fileira mostra quem está em cena e o escolhido; tocar escolhe pelo editor', async () => {
    const stores = palco()
    const peixe = await screen.findByRole('button', { name: 'peixe' })
    expect(screen.getByRole('button', { name: 'gato' }).getAttribute('aria-pressed')).toBe('true')
    expect(peixe.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(peixe)
    expect(stores.ui.getState().cenaStageRequests).toEqual([
      { projectId: ID, request: { acao: 'escolhido', quem: 'pronta:peixe' } },
    ])
    // O cenário do começo também se escolhe aqui.
    const cenarios = screen.getAllByRole('button', { pressed: true })
    expect(cenarios.length).toBeGreaterThanOrEqual(2)
  })

  it('o + abre os prontos que não estão em cena; tocar põe o personagem', async () => {
    const stores = palco()
    fireEvent.click(await screen.findByRole('button', { name: 'Pôr um personagem' }))
    const tray = screen.getByRole('group', { name: 'Quem vai entrar' })
    expect(tray.querySelector('[aria-label="gato"]') === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Desenhar no Pinta' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'sapo' }))
    expect(stores.ui.getState().cenaArrumacao).toEqual([
      { projectId: ID, request: { acao: 'colocar', quem: 'pronta:sapo' } },
    ])
  })

  it('"Tirar da cena" com programas pergunta; "Tirar tudo" pede ao editor', async () => {
    const stores = palco()
    fireEvent.click(await screen.findByRole('button', { name: 'Tirar gato da cena' }))
    expect(stores.ui.getState().cenaArrumacao).toEqual([])
    expect(screen.getByText('Gato tem 2 programas.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ver os blocos' }))
    expect(stores.ui.getState().cenaVerBlocos?.quem).toBe('pronta:gato')
    fireEvent.click(screen.getByRole('button', { name: 'Tirar gato da cena' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tirar tudo' }))
    expect(stores.ui.getState().cenaArrumacao).toEqual([
      { projectId: ID, request: { acao: 'tirar', quem: 'pronta:gato' } },
    ])
  })

  it('preserva o personagem citado por outro programa mesmo sem programa próprio', async () => {
    const stores = palco()
    await screen.findByRole('button', { name: 'gato' })
    act(() => {
      stores.project.setState({
        project: {
          ...stores.project.getState().project,
          blocksState: {
            ...BLOCKS,
            blocks: {
              languageVersion: 0,
              blocks: [
                {
                  type: 'sz_frame_cv_encostar',
                  fields: { QUEM: 'pronta:peixe', EM: 'pronta:gato' },
                },
              ],
            },
          },
        } as never,
      })
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tirar gato da cena' }))
    expect(stores.ui.getState().cenaArrumacao).toEqual([])
    expect(screen.queryByRole('button', { name: 'Tirar tudo' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ver os blocos' }))
    expect(stores.ui.getState().cenaVerBlocos?.quem).toBe('pronta:gato')
  })

  it('quem só assiste vê a fileira, sem pôr nem tirar', async () => {
    const stores = palco({ observer: true })
    fireEvent.click(await screen.findByRole('button', { name: 'peixe' }))
    expect(stores.ui.getState().cenaStageRequests).toEqual([])
    await screen.findByRole('button', { name: 'gato' })
    expect(screen.queryByRole('button', { name: 'Pôr um personagem' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Tirar gato da cena' }) === null).toBe(true)
  })

  it('Faísca: figura sem palavra; Explorador: a palavra ao lado da figura', async () => {
    palco({ faisca: false })
    const gato = await screen.findByRole('button', { name: 'gato' })
    expect(gato.querySelector('.sz-cena-thumb__word')?.textContent).toBe('gato')
    cleanup()
    palco({ faisca: true })
    const gato2 = await screen.findByRole('button', { name: 'gato' })
    expect(gato2.querySelector('.sz-cena-thumb__word') === null).toBe(true)
  })
})
