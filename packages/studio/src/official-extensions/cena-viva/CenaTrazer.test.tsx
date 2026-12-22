import { afterEach, describe, expect, it } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { ClassicStage } from '../../components/preview/ClassicStage'
import {
  captureProjectStorageScope,
  setProjectStorageNamespace,
} from '../../state/projectStorageRuntime'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioLayoutProvider } from '../../studio/layoutContext'
import {
  type StudioMoldaCreationSummary,
  type StudioMoldaLibraryAdapter,
  StudioMoldaLibraryProvider,
} from '../../studio/molda-library'
import { StudioExecutionProvider } from '../../studio/observation'
import {
  type StudioPintaDrawingSummary,
  type StudioPintaLibraryAdapter,
  StudioPintaLibraryProvider,
} from '../../studio/pinta-library'
import { nomeFalado } from './CenaTrazer'

/**
 * A gaveta "Trazer do Pinta / do Molda" (canvas de 16/12/2026), montada pelo painel de arrumação de
 * verdade dentro do palco, com a galeria do host de mentira.
 */

const ID = '01J0000000000000000000CENA'
const PNG = 'data:image/png;base64,AAAA'
const GLB = `data:model/gltf-binary;base64,${btoa(
  String.fromCharCode(0x67, 0x6c, 0x54, 0x46, 0x02, 0x00, 0x00, 0x00, 0x0c, 0x00, 0x00, 0x00),
)}`

const DRAWINGS: StudioPintaDrawingSummary[] = [
  { id: 'd1', name: 'dragao-verde', role: 'sprite', updatedAt: 3, thumbDataUrl: PNG },
  { id: 'd2', name: 'gato-laranja', role: 'sprite', updatedAt: 2, thumbDataUrl: PNG },
  { id: 'b1', name: 'por-do-sol', role: 'background', updatedAt: 2, thumbDataUrl: PNG },
  { id: 't1', name: 'grama', role: 'tileset', updatedAt: 1, thumbDataUrl: PNG },
]

function respostaPendente() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function fakePinta(drawings = DRAWINGS) {
  const imports: string[] = []
  let editorOpened = 0
  const adapter: StudioPintaLibraryAdapter = {
    list: async () => drawings,
    import: async (id) => {
      imports.push(id)
      const drawing = drawings.find((d) => d.id === id)
      if (!drawing) return { ok: false, error: 'Não achei.', code: 'not-found' }
      return {
        ok: true,
        asset: { id, name: drawing.name, dataUrl: PNG, width: 8, height: 8 },
      }
    },
    openEditor: () => {
      editorOpened += 1
    },
  }
  return { adapter, imports, opened: () => editorOpened }
}

function stage({
  jeito = 'faisca',
  palco = '2d',
  pinta,
  molda,
  casas = [{ quem: 'zappy', coluna: 2, linha: 3 }],
  assets = [],
}: {
  jeito?: 'faisca' | 'explorador'
  palco?: '2d' | '3d'
  pinta?: StudioPintaLibraryAdapter
  molda?: StudioMoldaLibraryAdapter
  casas?: { quem: string; coluna: number; linha: number }[]
  assets?: unknown[]
} = {}) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({
    project: {
      ...createEmptyProject(ID, 'Meu palco'),
      assets,
      blocksState: {
        blocks: { languageVersion: 0, blocks: [] },
        szCenaViva: { palco, inicio: 'pronta:praia', casas, escolhido: casas[0]?.quem },
      },
      installedExtensions: [{ id: 'cena-viva', version: '0.2.0' }],
    } as never,
    isDirty: false,
    saveError: null,
  })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider
        value={{
          ...STANDALONE_CONFIG,
          faisca: jeito === 'faisca',
          explorador: jeito === 'explorador',
        }}
      >
        <StudioExecutionProvider
          value={{
            editingAccess: 'author',
            autoRun: true,
            requireIsolatedPreview: false,
            muted: false,
          }}
        >
          <StudioLayoutProvider value={{ width: 1440, isNarrow: false, isCompact: false }}>
            <StudioPintaLibraryProvider value={pinta ?? null}>
              <StudioMoldaLibraryProvider value={molda ?? null}>
                <ClassicStage subject="game" phone={false} cards="error">
                  <div />
                </ClassicStage>
              </StudioMoldaLibraryProvider>
            </StudioPintaLibraryProvider>
          </StudioLayoutProvider>
        </StudioExecutionProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
  return stores
}

async function openCharacters() {
  fireEvent.click(await screen.findByRole('button', { name: 'Pôr um personagem' }))
  fireEvent.click(screen.getByRole('button', { name: 'Trazer do Pinta' }))
}

describe('a gaveta Trazer do Pinta e do Molda (Cena Viva, 16/12/2026)', () => {
  afterEach(cleanup)

  it('o nome do jeito da criança: o hífen vira espaço', () => {
    expect(nomeFalado('dragao-verde')).toBe('dragao verde')
    expect(nomeFalado('robo--do-leo')).toBe('robo do leo')
  })

  it('Faísca: a gaveta sobe no palco, só com personagens; um toque traz, põe e desce', async () => {
    const pinta = fakePinta()
    const stores = stage({ pinta: pinta.adapter })
    await openCharacters()
    const gaveta = await screen.findByRole('dialog', { name: 'Quem vai entrar?' })
    // Sobe por cima do palco, não dentro do painel de arrumação.
    expect(gaveta.closest('.sz-pro-stage') !== null).toBe(true)
    expect(gaveta.closest('[data-sz-cena-arrumacao]') === null).toBe(true)
    expect(document.querySelector('.sz-cena-gaveta--faisca') !== null).toBe(true)
    // Sem texto para ler: o cartão só tem a figura (o nome é só para o leitor de tela).
    const dragao = await screen.findByRole('button', { name: 'dragao verde' })
    expect(dragao.textContent).toBe('')
    expect(screen.queryByRole('button', { name: 'por do sol' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'grama' }) === null).toBe(true)
    fireEvent.click(dragao)
    await waitFor(() =>
      expect(stores.ui.getState().cenaArrumacao).toEqual([
        { projectId: ID, request: { acao: 'colocar', quem: 'dragao-verde' } },
      ]),
    )
    const asset = stores.project.getState().project?.assets?.find((a) => a.name === 'dragao-verde')
    expect(asset?.libId).toBe('personal:d1')
    expect(asset?.background === true).toBe(false)
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
  })

  it('Faísca: segurar diz o nome e não traz nada', async () => {
    const pinta = fakePinta()
    const stores = stage({ pinta: pinta.adapter })
    await openCharacters()
    const dragao = await screen.findByRole('button', { name: 'dragao verde' })
    fireEvent.pointerDown(dragao)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 650))
    })
    fireEvent.pointerUp(dragao)
    fireEvent.click(dragao)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    expect(pinta.imports).toEqual([])
    expect(stores.ui.getState().cenaArrumacao).toEqual([])
    expect(screen.getByRole('dialog', { name: 'Quem vai entrar?' })).toBeTruthy()
  })

  it('o + dos Cenários abre só os fundos; o escolhido vira o cenário do começo', async () => {
    const pinta = fakePinta()
    const stores = stage({ pinta: pinta.adapter })
    fireEvent.click(await screen.findByRole('button', { name: 'Trazer um cenário' }))
    await screen.findByRole('dialog', { name: 'Qual cenário?' })
    // Sem a janela dos materiais atrás.
    expect(stores.ui.getState().showAssets).toBe(false)
    expect(screen.queryByRole('button', { name: 'dragao verde' }) === null).toBe(true)
    fireEvent.click(await screen.findByRole('button', { name: 'por do sol' }))
    await waitFor(() =>
      expect(stores.ui.getState().cenaStageRequests).toEqual([
        { projectId: ID, request: { acao: 'inicio', cena: 'por-do-sol' } },
      ]),
    )
    const fundo = stores.project.getState().project?.assets?.find((a) => a.name === 'por-do-sol')
    expect(fundo?.background).toBe(true)
  })

  it('o que já está no jogo tem o visto; tocar escolhe sem trazer de novo', async () => {
    const pinta = fakePinta()
    const stores = stage({
      jeito: 'explorador',
      pinta: pinta.adapter,
      casas: [
        { quem: 'zappy', coluna: 2, linha: 3 },
        { quem: 'gato-laranja', coluna: 3, linha: 3 },
      ],
      assets: [
        {
          id: 'a-gato',
          name: 'gato-laranja',
          kind: 'image',
          mimeType: 'image/png',
          dataUrl: PNG,
          source: 'library',
          libId: 'personal:d2',
        },
      ],
    })
    await openCharacters()
    const gato = await screen.findByRole('button', { name: 'No jogo: gato laranja' })
    expect(gato.querySelector('.sz-cena-gaveta__selo') !== null).toBe(true)
    fireEvent.click(gato)
    await waitFor(() =>
      expect(stores.ui.getState().cenaArrumacao).toEqual([
        { projectId: ID, request: { acao: 'colocar', quem: 'gato-laranja' } },
      ]),
    )
    expect(pinta.imports).toEqual([])
  })

  it('Explorador: clara, com nome e filtros; depois de trazer a gaveta fica aberta', async () => {
    const pinta = fakePinta()
    const stores = stage({ jeito: 'explorador', pinta: pinta.adapter })
    await openCharacters()
    await screen.findByRole('dialog', { name: 'Trazer do Pinta' })
    expect(document.querySelector('.sz-cena-gaveta--explorador') !== null).toBe(true)
    const personagens = screen.getByRole('button', { name: 'Personagens' })
    expect(personagens.getAttribute('aria-pressed')).toBe('true')
    const dragao = await screen.findByRole('button', { name: 'Trazer: dragao verde' })
    expect(dragao.textContent?.includes('dragao verde')).toBe(true)
    fireEvent.click(dragao)
    await screen.findByText('dragao verde entrou no jogo. A gaveta fica aberta para trazer mais.')
    expect(stores.ui.getState().cenaArrumacao.length).toBe(1)
    expect(screen.getByRole('dialog', { name: 'Trazer do Pinta' })).toBeTruthy()
    // O filtro Cenários mostra os fundos, com "Usar como cenário".
    fireEvent.click(screen.getByRole('button', { name: 'Cenários' }))
    expect(
      await screen.findByRole('button', { name: 'Usar como cenário: por do sol' }),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: /dragao verde/ }) === null).toBe(true)
    // Esc fecha.
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
  })

  it('Explorador: a busca só aparece com mais de 12 desenhos no filtro', async () => {
    const many: StudioPintaDrawingSummary[] = Array.from({ length: 13 }, (_, i) => ({
      id: `s${i}`,
      name: `bicho-${i}`,
      role: 'sprite' as const,
      updatedAt: i,
      thumbDataUrl: PNG,
    }))
    stage({ jeito: 'explorador', pinta: fakePinta(many).adapter })
    await openCharacters()
    const busca = await screen.findByRole('searchbox', { name: 'Procurar pelo nome' })
    fireEvent.change(busca, { target: { value: 'bicho 12' } })
    expect(screen.getAllByRole('button', { name: /^Trazer: bicho/ }).length).toBe(1)
  })

  it('galeria vazia: o + grande abre o Pinta e a galeria é relida quando a janela volta', async () => {
    let drawings: StudioPintaDrawingSummary[] = []
    const pinta = fakePinta()
    pinta.adapter.list = async () => drawings
    stage({ pinta: pinta.adapter })
    await openCharacters()
    await screen.findByText('Vamos desenhar no Pinta?')
    fireEvent.click(screen.getByRole('button', { name: 'Desenhar um personagem novo no Pinta' }))
    expect(pinta.opened()).toBe(1)
    drawings = DRAWINGS
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(await screen.findByRole('button', { name: 'dragao verde' })).toBeTruthy()
  })

  it('na mesa, um módulo antigo permite atualizar a página só depois de guardar o jogo', async () => {
    const molda: StudioMoldaLibraryAdapter = {
      list: async () => {
        throw new Error('Failed to load chunk /_next/static/chunks/abc.js')
      },
      import: async () => ({ ok: false, error: 'Não encontrado.' }),
    }
    const stores = stage({ palco: '3d', molda })
    stores.project.setState({ isDirty: true })
    fireEvent.click(await screen.findByRole('button', { name: 'Pôr um personagem' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trazer do Molda' }))
    expect(await screen.findByText('Não deu para abrir os modelos.')).toBeTruthy()
    expect(screen.queryByText('Atualizar a página')).toBeNull()
    expect(screen.getByText('Guarde o jogo antes de atualizar a página.')).toBeTruthy()
    act(() => stores.project.setState({ isDirty: false }))
    expect(await screen.findByRole('button', { name: 'Atualizar a página' })).toBeTruthy()
  })

  it('falha comum do Pinta permite tentar de novo sem recarregar o jogo', async () => {
    const { adapter } = fakePinta()
    let tentativas = 0
    adapter.list = async () => {
      if (++tentativas === 1) throw new Error('offline')
      return DRAWINGS
    }
    stage({ pinta: adapter })
    await openCharacters()
    expect(await screen.findByText('Não deu para abrir os desenhos.')).toBeTruthy()
    expect(screen.queryByText('Atualizar a página')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('button', { name: 'dragao verde' })).toBeTruthy()
  })

  it('mesa 3D: só os modelos do Molda; a revisão do Molda é aceita sem perguntar', async () => {
    const creations: StudioMoldaCreationSummary[] = [
      { id: 'm1', name: 'foguete', kind: 'model', updatedAt: 3, thumbDataUrl: PNG },
      { id: 'x1', name: 'grama-do-molda', kind: 'texture', updatedAt: 2, thumbDataUrl: null },
      { id: 'c1', name: 'ceu-azul', kind: 'sky', updatedAt: 1, thumbDataUrl: null },
    ]
    const calls: (string | undefined)[] = []
    const molda: StudioMoldaLibraryAdapter = {
      list: async () => creations,
      import: async (id, options) => {
        calls.push(options?.acceptedReview)
        if (!options?.acceptedReview)
          return {
            ok: false,
            error: 'Revise.',
            code: 'needs-review',
            review: { token: 'tok-1', losses: ['cor'] },
          }
        return {
          ok: true,
          asset: {
            id,
            name: 'foguete',
            kind: 'model3d',
            dataUrl: GLB,
            originalFileName: 'foguete.glb',
          },
        }
      },
    }
    const stores = stage({ palco: '3d', molda })
    fireEvent.click(await screen.findByRole('button', { name: 'Pôr um personagem' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trazer do Molda' }))
    await screen.findByRole('dialog', { name: 'Quem vai entrar na mesa?' })
    expect(document.querySelector('.sz-cena-gaveta--molda') !== null).toBe(true)
    expect(screen.queryByRole('button', { name: 'grama do molda' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'ceu azul' }) === null).toBe(true)
    fireEvent.click(await screen.findByRole('button', { name: 'foguete' }))
    await waitFor(() =>
      expect(stores.ui.getState().cenaArrumacao).toEqual([
        { projectId: ID, request: { acao: 'colocar', quem: 'foguete' } },
      ]),
    )
    expect(calls).toEqual([undefined, 'tok-1'])
    const modelo = stores.project.getState().project?.assets?.find((a) => a.name === 'foguete')
    expect(modelo?.kind).toBe('model3d')
  })

  for (const troca of ['projeto', 'perfil', 'permissão'] as const) {
    it(`descarta a resposta atrasada do Pinta após troca de ${troca}`, async () => {
      const pinta = fakePinta()
      const importar = pinta.adapter.import
      const espera = respostaPendente()
      pinta.adapter.import = async (id, options) => {
        const desenho = importar(id, options)
        await espera.promise
        return desenho
      }
      const stores = stage({ pinta: pinta.adapter })
      await openCharacters()
      fireEvent.click(await screen.findByRole('button', { name: 'dragao verde' }))
      expect(pinta.imports).toEqual(['d1'])
      const original = captureProjectStorageScope().namespace
      try {
        await act(async () => {
          if (troca === 'projeto')
            stores.project.setState({ project: createEmptyProject('outro', 'Outro palco') })
          if (troca === 'perfil') setProjectStorageNamespace('outro-perfil-cena')
          if (troca === 'permissão') stores.project.setState({ editingAccess: 'observer' })
          espera.resolve()
        })
        expect(stores.project.getState().project?.assets ?? []).toEqual([])
        expect(stores.ui.getState().cenaArrumacao).toEqual([])
      } finally {
        if (troca === 'perfil') setProjectStorageNamespace(original)
      }
    })
  }

  it('fechar a gaveta impede o aceite tardio da revisão do Molda', async () => {
    const espera = respostaPendente()
    let chamadas = 0
    const molda: StudioMoldaLibraryAdapter = {
      list: async () => [
        { id: 'm1', name: 'foguete', kind: 'model', updatedAt: 3, thumbDataUrl: PNG },
      ],
      import: async () => {
        chamadas++
        await espera.promise
        return {
          ok: false,
          error: 'Revise.',
          code: 'needs-review',
          review: { token: 'tok-1', losses: ['cor'] },
        }
      },
    }
    const stores = stage({ palco: '3d', molda })
    fireEvent.click(await screen.findByRole('button', { name: 'Pôr um personagem' }))
    fireEvent.click(screen.getByRole('button', { name: 'Trazer do Molda' }))
    fireEvent.click(await screen.findByRole('button', { name: 'foguete' }))
    expect(chamadas).toBe(1)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    await act(async () => espera.resolve())
    expect(chamadas).toBe(1)
    expect(stores.ui.getState().cenaArrumacao).toEqual([])
  })

  it('erro do Pinta aparece na gaveta e nada entra em cena', async () => {
    const pinta = fakePinta()
    pinta.adapter.import = async () => ({ ok: false, error: 'O desenho é grande demais.' })
    const stores = stage({ pinta: pinta.adapter })
    await openCharacters()
    fireEvent.click(await screen.findByRole('button', { name: 'dragao verde' }))
    expect((await screen.findByRole('alert')).textContent).toBe('O desenho é grande demais.')
    expect(stores.ui.getState().cenaArrumacao).toEqual([])
  })
})
