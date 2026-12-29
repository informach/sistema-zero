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
  explorador = false,
  stage = {},
}: {
  cena?: boolean
  observer?: boolean
  faisca?: boolean
  explorador?: boolean
  stage?: Record<string, unknown>
} = {}) {
  const stores = createStudioStores({ persistence: 'none' })
  const project = {
    ...createEmptyProject(ID, 'Meu palco'),
    blocksState: { ...BLOCKS, szCenaViva: { ...BLOCKS.szCenaViva, ...stage } },
    installedExtensions: cena ? [{ id: 'cena-viva', version: '0.2.0' }] : [],
  }
  stores.project.setState({
    project: project as never,
    isDirty: false,
    saveError: null,
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, faisca, explorador }}>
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

  it('o cartão permite descobrir um personagem coberto sem tirar o outro da cena', async () => {
    const casas = BLOCKS.szCenaViva.casas.map((m) => ({ ...m, coluna: 2 }))
    const stores = palco({ faisca: true, stage: { casas } })
    fireEvent.click(await screen.findByRole('button', { name: 'Pôr gato na frente' }))
    expect(stores.ui.getState().cenaArrumacao).toEqual([
      { projectId: ID, request: { acao: 'camada', quem: 'pronta:gato', destino: 'frente' } },
    ])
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

  it('o + dos Cenários abre o Pinta só com os fundos; o fundo que chega vira o começo (16/12/2026)', async () => {
    const stores = palco()
    const mais = await screen.findByRole('button', { name: 'Trazer um cenário' })
    expect(mais.className.includes('sz-cena-thumb--wide')).toBe(true)
    fireEvent.click(mais)
    expect(stores.ui.getState().libraryImportPending).toBe('pinta-cenario')
    expect(stores.ui.getState().showAssets).toBe(true)
    // A janela do Pinta traz um fundo: ele entra na fileira e vira o cenário do começo.
    const fundo = {
      id: 'fundo-1',
      name: 'meu-castelo',
      kind: 'image',
      mimeType: 'image/png',
      dataUrl: 'data:image/png;base64,AAAA',
      background: true,
    }
    act(() => {
      const project = stores.project.getState().project as never as { assets: unknown[] }
      stores.project.setState({ project: { ...project, assets: [fundo] } as never })
      stores.ui.setState({ showAssets: false, libraryImportPending: null })
    })
    expect(stores.ui.getState().cenaStageRequests).toEqual([
      { projectId: ID, request: { acao: 'inicio', cena: 'meu-castelo' } },
    ])
    expect(screen.getByRole('button', { name: 'meu-castelo' })).toBeTruthy()
    // O fundo é cenário, não personagem: a bandeja do + dos personagens não o oferece.
    fireEvent.click(screen.getByRole('button', { name: 'Pôr um personagem' }))
    const tray = screen.getByRole('group', { name: 'Quem vai entrar' })
    expect(tray.querySelector('[aria-label="meu-castelo"]') === null).toBe(true)
  })

  it('fechar a janela sem trazer cenário desiste: um desenho de depois não troca o começo', async () => {
    const stores = palco()
    fireEvent.click(await screen.findByRole('button', { name: 'Trazer um cenário' }))
    act(() => stores.ui.setState({ showAssets: false, libraryImportPending: null }))
    act(() => {
      const project = stores.project.getState().project as never as { assets: unknown[] }
      stores.project.setState({
        project: {
          ...project,
          assets: [
            {
              id: 'fundo-2',
              name: 'outro-fundo',
              kind: 'image',
              mimeType: 'image/png',
              dataUrl: 'data:image/png;base64,AAAA',
              background: true,
            },
          ],
        } as never,
      })
    })
    expect(stores.ui.getState().cenaStageRequests).toEqual([])
  })

  it('quem só assiste não tem o + dos Cenários', async () => {
    palco({ observer: true })
    await screen.findByRole('button', { name: 'gato' })
    expect(screen.queryByRole('button', { name: 'Trazer um cenário' }) === null).toBe(true)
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

  describe('tirar um cenário (17/12/2026)', () => {
    it('só o cenário do começo tem a lixeira; tirar passa o começo ao primeiro que sobrou', async () => {
      const stores = palco()
      expect(screen.queryByRole('button', { name: 'Tirar o cenário praia' })).toBeNull()
      fireEvent.click(await screen.findByRole('button', { name: 'praia' }))
      const lixeira = await screen.findByRole('button', { name: 'Tirar o cenário praia' })
      expect(screen.queryByRole('button', { name: 'Tirar o cenário floresta' }) === null).toBe(true)
      fireEvent.click(lixeira)
      expect(stores.ui.getState().cenaArrumacao).toEqual([
        {
          projectId: ID,
          request: { acao: 'tirarCenario', cena: 'pronta:praia', inicio: 'pronta:floresta' },
        },
      ])
    })

    it('no Explorador, quem tira o cenário é a ação ao lado do título, sem lixeira na miniatura', async () => {
      const stores = palco({ faisca: false, explorador: true })
      fireEvent.click(await screen.findByRole('button', { name: 'praia' }))
      const tirar = await screen.findByRole('button', { name: 'Tirar a praia' })
      expect(tirar.closest('.sz-jogo__linha')?.textContent).toContain('Cenários')
      expect(document.querySelector('.sz-cena-scene__out') === null).toBe(true)
      fireEvent.click(tirar)
      expect(stores.ui.getState().cenaArrumacao).toEqual([
        {
          projectId: ID,
          request: { acao: 'tirarCenario', cena: 'pronta:praia', inicio: 'pronta:floresta' },
        },
      ])
    })

    it('o tirado sai da fileira e o + abre a bandeja que o devolve', async () => {
      const stores = palco({ stage: { fora: ['pronta:noite'] } })
      await screen.findByRole('button', { name: 'praia' })
      const fileira = document.querySelector('.sz-cena-row--cenas') as HTMLElement
      expect(fileira.querySelector('[aria-label="noite"]') === null).toBe(true)
      expect(fileira.querySelector('[aria-label="floresta"]') !== null).toBe(true)
      const mais = screen.getByRole('button', { name: 'Trazer um cenário' })
      expect(mais.getAttribute('aria-expanded')).toBe('false')
      fireEvent.click(mais)
      const bandeja = screen.getByRole('group', { name: 'Qual cenário' })
      fireEvent.click(bandeja.querySelector('[aria-label="noite"]') as Element)
      expect(stores.ui.getState().cenaArrumacao).toEqual([
        { projectId: ID, request: { acao: 'porCenario', cena: 'pronta:noite' } },
      ])
      expect(screen.queryByRole('group', { name: 'Qual cenário' }) === null).toBe(true)
    })

    it('o último cenário à vista não tem lixeira', async () => {
      palco({ stage: { fora: ['pronta:floresta', 'pronta:noite', 'pronta:lagoa'] } })
      fireEvent.click(await screen.findByRole('button', { name: 'praia' }))
      expect(screen.queryByRole('button', { name: 'Tirar o cenário praia' }) === null).toBe(true)
    })

    it('quem só assiste não tira cenário', async () => {
      palco({ observer: true })
      await screen.findByRole('button', { name: 'praia' })
      expect(screen.queryByRole('button', { name: 'Tirar o cenário praia' }) === null).toBe(true)
    })
  })
})
