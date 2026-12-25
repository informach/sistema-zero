import { beforeEach, describe, expect, it } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { missionSessionFixture } from '../../../ui/tests/mission-fixture'
import { COPY } from '../core/copy'
import {
  createPixelBackgroundAsset,
  createTilemapAsset,
  createTilesetAsset,
  isTileLayer,
} from '../core/project'
import type { PintaTaskSession } from '../core/types'
import { galleryToPintaJson } from '../export/projectJson'
import { clearIdbMock, setIdbMockCodec } from '../testing/idbMock'
import { prepareMapRegions } from '../tiles/regionMap'
import { setCell } from '../tiles/tilemapOps'
import { addTile } from '../tiles/tilesetOps'

const { PintaApp } = await import('./PintaApp')
const { createPintaPersistence, setPintaStorageNamespace } = await import('../state/persistence')
const { createGalleryStore } = await import('../state/galleryStore')
const { createWorkshopPintaPersistence } = await import('../state/workshopPersistence')

beforeEach(() => {
  clearIdbMock()
  setPintaStorageNamespace('')
})

describe('PintaApp — galeria', () => {
  it('avisa quando a abertura não obtém a reserva e conserva a galeria', async () => {
    const persistence = createPintaPersistence()
    await persistence.persistAsset(
      createPixelBackgroundAsset({ name: 'ceu', width: 16, height: 16 }),
    )
    render(
      <PintaApp
        persistence={{
          ...persistence,
          holdOpen: async () => {
            throw Error('reserva indisponível')
          },
        }}
      />,
    )
    const card = await screen.findByRole('button', { name: /Abrir ceu/ })
    fireEvent.click(card)
    expect(await screen.findByText(COPY.gallery.drawingOpenError)).toBeTruthy()
    // A espera sai e a galeria volta a responder.
    const outraVez = screen.getByRole('button', { name: /Abrir ceu/ }) as HTMLButtonElement
    await waitFor(() => expect(outraVez.disabled).toBe(false))
  })

  it('a abertura anterior libera só sua reserva quando outra tela já abriu e fechou', async () => {
    const persistence = createPintaPersistence()
    const a = createPixelBackgroundAsset({ name: 'ceu', width: 16, height: 16 })
    const b = createPixelBackgroundAsset({ name: 'terra', width: 16, height: 16 })
    await persistence.persistAssets([a, b])
    const first = Promise.withResolvers<() => void>()
    const second = Promise.withResolvers<() => void>()
    const closed: string[] = []
    render(
      <PintaApp
        adapter={{ initialAssetId: a.id }}
        persistence={{
          ...persistence,
          holdOpen: (id) => (id === a.id ? first.promise : second.promise),
        }}
      />,
    )
    // O primeiro veio pelo endereço e ainda espera a reserva; a galeria já responde.
    fireEvent.click(await screen.findByRole('button', { name: /Abrir terra/ }))
    await act(async () => second.resolve(() => closed.push('terra')))
    fireEvent.click(await screen.findByRole('button', { name: COPY.editor.back }))
    expect(await screen.findByRole('button', { name: /Abrir terra/ })).toBeTruthy()
    await act(async () => first.resolve(() => closed.push('ceu')))
    expect(closed).toEqual(['terra', 'ceu'])
    expect(screen.getByRole('button', { name: /Abrir terra/ })).toBeTruthy()
  })

  it('a janela focal segura a reserva da conta até a criança voltar, inclusive no Avançado', async () => {
    const namespace = 'focal-reserva'
    setPintaStorageNamespace(namespace)
    setIdbMockCodec(true)
    const workshop = createWorkshopPintaPersistence({ namespace })
    const sheet = addTile(createTilesetAsset({ name: 'folha', tileSize: 16 }), 0)
    const converted = prepareMapRegions(
      createTilemapAsset({ name: 'vila', tilesetId: sheet.id, cols: 2, rows: 2 }),
    )
    if (!converted.ok) throw Error(converted.reason)
    const layer = converted.map.layers.find(isTileLayer)
    if (!layer) throw Error('Camada de peças ausente')
    const map = setCell(converted.map, layer.id, 1, 1, 1)
    await workshop.persistAssets([sheet, map])
    const events: string[] = []
    render(
      <PintaApp
        persistence={{
          ...workshop,
          holdOpen: async (id) => {
            events.push(`reserva:${id}`)
            return () => events.push(`solta:${id}`)
          },
        }}
      />,
    )
    fireEvent.click(await screen.findByRole('button', { name: /Abrir vila/ }))
    const advanced = await screen.findByRole('button', { name: COPY.scene.avancado })
    expect(events).toEqual([`reserva:${map.id}`])
    // O mesmo cenário segue aberto no editor inteiro: a reserva passa para ele, sem soltar.
    fireEvent.click(advanced)
    // ⚠️ `expect(elemento).toBeNull()` dentro do `waitFor` NÃO: na 1ª checagem o botão ainda está
    // na tela, e para escrever a falha o Bun formata o elemento do happy-dom inteiro (com o
    // documento junto). Uma falha dessas levava 10 s e passava de 2,5 GB, e o CI matou a suíte do
    // Pinta por memória (23/11/2026). Comparar com `null` dá a mesma prova sem formatar nada.
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: COPY.scene.avancado }) === null).toBe(true),
    )
    expect(events).toEqual([`reserva:${map.id}`])
    fireEvent.click(await screen.findByRole('button', { name: COPY.editor.back }))
    await waitFor(() => expect(events).toEqual([`reserva:${map.id}`, `solta:${map.id}`]))
  })

  it('aplica o tema no root (default light; host pode fixar dark)', async () => {
    const { container, unmount } = render(<PintaApp />)
    expect(container.querySelector('[data-pinta-theme="light"]')).toBeTruthy()
    await screen.findByRole('heading', { name: 'Meus desenhos' })
    unmount()

    const { container: dark } = render(<PintaApp adapter={{ theme: 'dark' }} />)
    expect(dark.querySelector('[data-pinta-theme="dark"]')).toBeTruthy()
    await screen.findByRole('heading', { name: 'Meus desenhos' })
  })

  it('recusa backup grande antes de ler o texto do arquivo', async () => {
    const { container } = render(<PintaApp />)
    await screen.findByRole('heading', { name: 'Meus desenhos' })
    const input = container.querySelector<HTMLInputElement>('input[accept*=".pinta.json"]')
    if (!input) throw new Error('input de backup esperado')
    const file = new File(['{}'], 'grande.pinta.json', { type: 'application/json' })
    let reads = 0
    Object.defineProperties(file, {
      size: { configurable: true, value: 33 * 1024 * 1024 },
      text: {
        configurable: true,
        value: async () => {
          reads += 1
          return '{}'
        },
      },
    })

    fireEvent.change(input, { target: { files: [file] } })
    await screen.findByText('Este arquivo é grande demais')
    expect(reads).toBe(0)
  })

  it('expõe o estado ocupado enquanto traz o arquivo de volta', async () => {
    const { container } = render(<PintaApp />)
    await screen.findByRole('heading', { name: 'Meus desenhos' })
    const input = container.querySelector<HTMLInputElement>('input[accept*=".pinta.json"]')
    if (!input) throw new Error('input de backup esperado')
    const json = galleryToPintaJson([
      createPixelBackgroundAsset({ name: 'ceu-lento', width: 16, height: 12 }),
    ])
    let finishRead: ((value: string) => void) | null = null
    const file = new File([json], 'ceu.pinta.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', {
      configurable: true,
      value: () =>
        new Promise<string>((resolve) => {
          finishRead = resolve
        }),
    })

    fireEvent.change(input, { target: { files: [file] } })
    const ocupado = await screen.findByRole('button', { name: 'Trazendo' })
    expect(ocupado.getAttribute('aria-busy')).toBe('true')
    expect(ocupado.getAttribute('aria-disabled')).toBe('true')

    await act(async () => finishRead?.(json))
    await screen.findByRole('button', { name: 'Trazer um arquivo' })
  })

  it('explica quando a foto passa do limite de 20 MB', async () => {
    const { container } = render(<PintaApp />)
    await screen.findByRole('heading', { name: 'Meus desenhos' })
    const input = container.querySelector<HTMLInputElement>(
      'input[accept="image/png,image/jpeg,image/webp"]',
    )
    if (!input) throw new Error('input de foto esperado')
    const file = new File(['x'], 'grande.png', { type: 'image/png' })
    Object.defineProperty(file, 'size', { configurable: true, value: 21 * 1024 * 1024 })

    fireEvent.change(input, { target: { files: [file] } })
    await screen.findByText('Esta imagem é grande demais')
  })

  it('missão de MAPA do Pensa sem peças trava o Continuar com aviso; com peças, já vem uma marcada', async () => {
    const intent = { projectRef: { id: 'jogo-1', name: 'meu-jogo' }, artKind: 'tilemap' as const }
    const continuar = async () =>
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Continuar',
      }) as HTMLButtonElement
    const { unmount } = render(<PintaApp adapter={{ initialIntent: intent }} />)
    fireEvent.click(await continuar())
    await screen.findByText(COPY.newAsset.needTileset)
    expect((await continuar()).disabled).toBe(true)
    unmount()

    const seed = createGalleryStore()
    await seed.getState().create({ kind: 'tileset', name: 'pecas', tileSize: 16 })
    render(<PintaApp adapter={{ initialIntent: intent }} />)
    fireEvent.click(await continuar())
    await screen.findByText(COPY.newAsset.chooseTilesetTitle)
    expect(screen.getByRole('button', { name: /^pecas/, pressed: true }) !== null).toBe(true)
    expect((await continuar()).disabled).toBe(false)
  })

  it('botão "Usar no Estúdio" exige o callback do host E desenho de um jogo do Pensa', async () => {
    // Desenho AVULSO e desenho vinculado a um jogo do Pensa (projectRef): o
    // foguete só existe no segundo — avulso chega ao Estúdio pelo "Trazer do
    // Pinta" de lá (decisão da dona, 08/2026).
    const seed = createGalleryStore()
    await seed.getState().create({ kind: 'pixel-background', name: 'ceu', width: 8, height: 8 })
    await seed.getState().create({
      kind: 'pixel-background',
      name: 'ceu-do-jogo',
      width: 8,
      height: 8,
      projectRef: { id: 'jogo-1', name: 'meu-jogo' },
    })

    // Sem callback: nada, nem no desenho do jogo.
    const { unmount } = render(<PintaApp />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir ceu-do-jogo/ })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: /Abrir ceu-do-jogo/ }))
    await waitFor(() => {
      expect(screen.getByText('ceu-do-jogo')).toBeTruthy()
    })
    expect(screen.queryByText(new RegExp(COPY.editor.sendToStudio))).toBeNull()
    unmount()

    // Com callback, desenho AVULSO: o foguete continua fora.
    const { unmount: unmountAvulso } = render(
      <PintaApp adapter={{ sendToStudio: async () => ({ ok: true }) }} />,
    )
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Abrir ceu' })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Abrir ceu' }))
    await waitFor(() => {
      expect(screen.getByText('ceu')).toBeTruthy()
    })
    expect(screen.queryByText(new RegExp(COPY.editor.sendToStudio))).toBeNull()
    unmountAvulso()

    // Com callback, desenho DE JOGO: aparece.
    render(<PintaApp adapter={{ sendToStudio: async () => ({ ok: true }) }} />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir ceu-do-jogo/ })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: /Abrir ceu-do-jogo/ }))
    await waitFor(() => {
      expect(screen.getByText(new RegExp(COPY.editor.sendToStudio))).toBeTruthy()
    })
  })

  it('`initialAssetId` de um desenho que NÃO existe, com persistência SEM `subscribe` (aula/perfil): a galeria conta na hora que ele sumiu', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    render(
      <PintaApp
        adapter={{ initialAssetId: 'nao-existe' }}
        persistence={createMemoryPersistence()}
      />,
    )
    await screen.findByText(/Este desenho não está mais aqui/)
    expect(screen.queryByText(/Buscando os desenhos/)).toBeNull()
  })

  it('`initialAssetId` de um desenho que só CHEGA com a sincronia da nuvem: espera o fim da sincronia e abre (em vez de dizer "sumiu")', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const inner = createMemoryPersistence()
    const listeners = new Set<(event: { type: 'sync-start' | 'changed' | 'sync-end' }) => void>()
    const emit = (type: 'sync-start' | 'changed' | 'sync-end') => {
      for (const listener of listeners) listener({ type })
    }
    let started = false
    const persistence = {
      ...inner,
      // Como o wrapper da nuvem do host: a PRIMEIRA carga devolve o LOCAL na hora e já avisa
      // que a sincronia começou (antes de a galeria marcar `loaded`); as releituras seguintes
      // (o `sync-end` relê) NÃO abrem outra sincronia.
      async listAllAssets() {
        if (!started) {
          started = true
          emit('sync-start')
        }
        return inner.listAllAssets()
      },
      subscribe(listener: (event: { type: 'sync-start' | 'changed' | 'sync-end' }) => void) {
        listeners.add(listener)
        return () => {
          listeners.delete(listener)
        }
      },
    }
    const chegando = createPixelSpriteAsset({ name: 'chegando', frameSize: 8 })
    render(<PintaApp adapter={{ initialAssetId: chegando.id }} persistence={persistence} />)
    // Nada veio ainda: a galeria espera, sem dizer que é a primeira vez.
    await screen.findByText('Abrindo os seus desenhos')
    // O desenho chega pela sincronia; o fim dela relê a galeria e o abridor abre.
    await inner.persistAssets([chegando])
    act(() => emit('sync-end'))
    // Abriu o editor do desenho que chegou, sem dizer que ele sumiu.
    await waitFor(() => {
      expect(screen.getByRole('img', { name: COPY.a11y.drawArea })).toBeTruthy()
    })
    expect(screen.queryByText(/não está mais aqui/)).toBeNull()
  })
})

describe('PintaApp: tela com molde (Arquipélago)', () => {
  const canvas = {
    name: 'molde-geladeira',
    width: 12,
    height: 10,
    guide: [
      { x: 0, y: 2, width: 3, height: 8 },
      { x: 3, y: 0, width: 6, height: 10, marked: true },
    ],
  }

  it('cria o desenho com o molde e abre o editor; da segunda vez reabre o mesmo', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const persistence = createMemoryPersistence()
    const first = render(<PintaApp adapter={{ initialCanvas: canvas }} persistence={persistence} />)
    await waitFor(() => {
      expect(screen.getByRole('img', { name: COPY.a11y.drawArea })).toBeTruthy()
    })
    const salvos = await persistence.listAllAssets()
    expect(salvos.map((a) => a.name)).toEqual(['molde-geladeira'])
    const criado = salvos[0]
    if (criado?.kind !== 'pixel-background') throw new Error('cenário esperado')
    expect(criado.layers.map((l) => l.name)).toEqual(['Molde', 'Pintura'])
    expect(criado.cels[0]?.width).toBe(12)
    first.unmount()

    render(<PintaApp adapter={{ initialCanvas: canvas }} persistence={persistence} />)
    await waitFor(() => {
      expect(screen.getByRole('img', { name: COPY.a11y.drawArea })).toBeTruthy()
    })
    expect((await persistence.listAllAssets()).map((a) => a.id)).toEqual([criado.id])
  })

  it('nome já usado por outro desenho: o do molde entra com sufixo e é reaberto', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const persistence = createMemoryPersistence([
      createPixelSpriteAsset({ name: 'molde-geladeira', frameSize: 8 }),
    ])
    const first = render(<PintaApp adapter={{ initialCanvas: canvas }} persistence={persistence} />)
    await waitFor(() => {
      expect(screen.getByRole('img', { name: COPY.a11y.drawArea })).toBeTruthy()
    })
    const nomes = () => persistence.listAllAssets().then((l) => l.map((a) => a.name).sort())
    expect(await nomes()).toEqual(['molde-geladeira', 'molde-geladeira-2'])
    first.unmount()
    render(<PintaApp adapter={{ initialCanvas: canvas }} persistence={persistence} />)
    await waitFor(() => {
      expect(screen.getByRole('img', { name: COPY.a11y.drawArea })).toBeTruthy()
    })
    expect(await nomes()).toEqual(['molde-geladeira', 'molde-geladeira-2'])
  })

  it('tela fora dos limites fica na galeria com o recado', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    render(
      <PintaApp
        adapter={{ initialCanvas: { ...canvas, width: 900 } }}
        persistence={createMemoryPersistence()}
      />,
    )
    await waitFor(() => {
      expect(screen.getByText(COPY.editor.saveError)).toBeTruthy()
    })
    expect(screen.queryByRole('img', { name: COPY.a11y.drawArea })).toBeNull()
  })
})

/**
 * "Voltar ao plano" (09/2026): o painel do brief pede a saída, o `PintaApp` GRAVA o
 * desenho aberto e só então chama o host. A ordem é o que importa — por isso ela é
 * REGISTRADA numa lista compartilhada, e não deduzida de um `await` cego (a gravação
 * que demora, e a que falha, são justamente os casos que um `await` cego esconde).
 */
describe('PintaApp — Voltar ao plano', () => {
  function tarefa(onReturnToPlan: () => void | Promise<void>): PintaTaskSession {
    return { ...missionSessionFixture(), onReturnToPlan }
  }

  async function abrirNave(): Promise<void> {
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir nave/ })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: /Abrir nave/ }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.editor.resize.button(32, 32) })).toBeTruthy()
    })
  }

  /** Uma edição pendente e determinística: crescer o quadro pelo diálogo de tamanho. */
  function editarPendente(): void {
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.resize.button(32, 32) }))
    fireEvent.change(screen.getByLabelText(COPY.newAsset.customSize.width), {
      target: { value: '128' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.resize.apply }))
  }

  it('🚨 com o editor aberto e uma edição pendente, GRAVA antes de navegar', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const eventos: string[] = []
    const memoria = createMemoryPersistence([nave])
    const persistence = {
      ...memoria,
      // A gravação DEMORA: navegar antes dela terminar apareceria na lista.
      persistAssets: async (assets: Parameters<typeof memoria.persistAssets>[0]) => {
        await Bun.sleep(5)
        eventos.push('gravou')
        await memoria.persistAssets(assets)
      },
    }

    render(
      <PintaApp
        adapter={{ taskSession: tarefa(() => void eventos.push('navegou')) }}
        persistence={persistence}
      />,
    )
    await abrirNave()
    // O autosave é debounced (~1 s): o clique acontece ANTES de ele disparar sozinho.
    editarPendente()
    fireEvent.click(screen.getByRole('button', { name: COPY.task.back }))

    await waitFor(() => expect(eventos).toEqual(['gravou', 'navegou']), { timeout: 5000 })
  })

  it('🚨 gravação que REJEITA não navega e mostra o recado no painel', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const eventos: string[] = []
    const persistence = {
      ...createMemoryPersistence([nave]),
      persistAssets: async () => {
        throw new Error('sem espaço')
      },
    }

    render(
      <PintaApp
        adapter={{ taskSession: tarefa(() => void eventos.push('navegou')) }}
        persistence={persistence}
      />,
    )
    await abrirNave()
    editarPendente()
    fireEvent.click(screen.getByRole('button', { name: COPY.task.back }))

    // A criança lê a frase DESTA tela, nunca a mensagem crua do armazenamento.
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(COPY.task.backError), {
      timeout: 5000,
    })
    expect(eventos).toEqual([])
  })

  it('🚨 pela GALERIA (editor fechado) navega SEM gravar nada', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const eventos: string[] = []
    const memoria = createMemoryPersistence([nave])
    const persistence = {
      ...memoria,
      persistAssets: async (assets: Parameters<typeof memoria.persistAssets>[0]) => {
        eventos.push('gravou')
        await memoria.persistAssets(assets)
      },
    }

    render(
      <PintaApp
        adapter={{ taskSession: tarefa(() => void eventos.push('navegou')) }}
        persistence={persistence}
      />,
    )
    // O painel do brief aparece nas DUAS telas, e este é o caminho mais comum: nenhum
    // desenho aberto, `editorRef.current === null`, nada a gravar antes de sair.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir nave/ })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.task.back }))

    await waitFor(() => expect(eventos).toEqual(['navegou']), { timeout: 5000 })
  })
})

describe('PintaApp — a missão chega sem remontar o editor', () => {
  it('o canvas aberto é o MESMO nó antes e depois do painel aparecer, e o painel vem depois', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const persistence = createMemoryPersistence([nave])
    const { container, rerender } = render(<PintaApp adapter={{}} persistence={persistence} />)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir nave/ })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: /Abrir nave/ }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.editor.resize.button(32, 32) })).toBeTruthy()
    })
    const canvas = container.querySelector('canvas')
    expect(canvas).toBeTruthy()
    expect(container.querySelector('aside.kz-painel')).toBeNull()

    rerender(
      <PintaApp adapter={{ taskSession: missionSessionFixture() }} persistence={persistence} />,
    )
    const panel = container.querySelector('aside.kz-painel')
    expect(panel).toBeTruthy()
    // Sem remontar: o desenho, o desfazer e o zoom continuam onde estavam.
    expect(container.querySelector('canvas') === canvas).toBe(true)
    expect(canvas?.isConnected).toBe(true)
    expect(panel?.contains(canvas ?? null)).toBe(false)
  })
})

/**
 * O missão funcional no `PintaApp` (14/10/2026): "Conferi e está pronto" GRAVA o desenho aberto antes
 * de chamar o host, a mesma disciplina do "Voltar ao plano". A ordem é REGISTRADA numa lista
 * compartilhada; a gravação que falha não chama o host e o painel mostra a frase dela (nunca
 * "Confira a internet": a internet não tem nada a ver com o disco deste aparelho).
 */
describe('PintaApp — missão funcional grava antes de concluir', () => {
  function tarefaV2(assetId: string, eventos: string[]): PintaTaskSession {
    const session = missionSessionFixture()
    session.progress.deliveries = [
      {
        assetSlotId: session.assetSlots[0]!.id,
        creation: {
          tool: 'pinta',
          profileId: '10000000-0000-4000-8000-000000000002',
          creationId: assetId,
          saveRevision: '1',
          contentFingerprint: null,
        },
      },
    ]
    session.onComplete = async () => {
      eventos.push('concluiu:completed')
    }
    return session
  }

  async function abrirNave(): Promise<void> {
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir nave/ })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: /Abrir nave/ }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: COPY.editor.resize.button(32, 32) })).toBeTruthy()
    })
  }

  function editarPendente(): void {
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.resize.button(32, 32) }))
    fireEvent.change(screen.getByLabelText(COPY.newAsset.customSize.width), {
      target: { value: '128' },
    })
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.resize.apply }))
  }

  it('🚨 com uma edição pendente, GRAVA antes de concluir', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const eventos: string[] = []
    const memoria = createMemoryPersistence([nave])
    const persistence = {
      ...memoria,
      persistAssets: async (assets: Parameters<typeof memoria.persistAssets>[0]) => {
        await Bun.sleep(5)
        eventos.push('gravou')
        await memoria.persistAssets(assets)
      },
    }
    render(
      <PintaApp adapter={{ taskSession: tarefaV2(nave.id, eventos) }} persistence={persistence} />,
    )
    await abrirNave()
    editarPendente()
    fireEvent.click(screen.getByRole('button', { name: 'Conferi e está pronto' }))
    await waitFor(() => expect(eventos).toEqual(['gravou', 'concluiu:completed']), {
      timeout: 5000,
    })
  })

  it('🚨 gravação que FALHA não conclui e mostra a frase da gravação', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const { FRASE_DE_GRAVAR_NO_APARELHO } = await import('./taskSessionSave')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const eventos: string[] = []
    const persistence = {
      ...createMemoryPersistence([nave]),
      persistAssets: async () => {
        throw new Error('sem espaço')
      },
    }
    render(
      <PintaApp adapter={{ taskSession: tarefaV2(nave.id, eventos) }} persistence={persistence} />,
    )
    await abrirNave()
    editarPendente()
    fireEvent.click(screen.getByRole('button', { name: 'Conferi e está pronto' }))
    await waitFor(
      () => {
        const alertas = screen.getAllByRole('alert').map((alerta) => alerta.textContent)
        expect(alertas).toContain(FRASE_DE_GRAVAR_NO_APARELHO)
      },
      { timeout: 5000 },
    )
    expect(eventos).toEqual([])
  })

  it('o controle do host confirma a edição pendente antes de entregar o desenho', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const memoria = createMemoryPersistence([nave])
    let gravou = false
    const persistence = {
      ...memoria,
      persistAssets: async (assets: Parameters<typeof memoria.persistAssets>[0]) => {
        await memoria.persistAssets(assets)
        gravou = true
      },
    }
    const controle: { atual: import('./PintaApp').PintaCompletionControl | null } = { atual: null }
    render(
      <PintaApp
        persistence={persistence}
        onCompletionControlChange={(valor) => {
          controle.atual = valor
        }}
      />,
    )
    await abrirNave()
    editarPendente()
    await act(async () => {
      const salvo = await controle.atual?.flush()
      expect(gravou).toBe(true)
      expect(salvo?.id).toBe(nave.id)
      expect(salvo?.id).toBeTruthy()
    })
  })

  it('o controle do host rejeita se a gravação do desenho falhar', async () => {
    const { createMemoryPersistence } = await import('../state/memoryPersistence')
    const { createPixelSpriteAsset } = await import('../core/project')
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const persistence = {
      ...createMemoryPersistence([nave]),
      persistAssets: async () => {
        throw new Error('sem espaço')
      },
    }
    const controle: { atual: import('./PintaApp').PintaCompletionControl | null } = { atual: null }
    render(
      <PintaApp
        persistence={persistence}
        onCompletionControlChange={(valor) => {
          controle.atual = valor
        }}
      />,
    )
    await abrirNave()
    editarPendente()
    let erro: unknown
    await act(async () => {
      try {
        await controle.atual?.flush()
      } catch (e) {
        erro = e
      }
    })
    expect(erro).toBeInstanceOf(Error)
  })
})

it('entrega ao host somente o desenho aberto e confirmado pela persistência', async () => {
  const controle: { atual: import('./PintaApp').PintaCompletionControl | null } = { atual: null }
  const { unmount } = render(
    <PintaApp
      onCompletionControlChange={(value) => {
        controle.atual = value
      }}
    />,
  )
  await screen.findByRole('heading', { name: 'Meus desenhos' })
  expect(await controle.atual?.flush()).toBeNull()
  const naJanela = async (nome: string | RegExp) =>
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: nome }))
  fireEvent.click(screen.getByRole('button', { name: /^Criar novo/ }))
  for (let passo = 0; passo < 3; passo++) await naJanela('Continuar')
  fireEvent.change(within(await screen.findByRole('dialog')).getByRole('textbox'), {
    target: { value: 'Minha arte' },
  })
  await naJanela(COPY.newAsset.createButton)
  await waitFor(() => expect(screen.getByText('minha-arte')).toBeTruthy())
  await waitFor(async () => {
    const salvo = await controle.atual?.flush()
    expect(salvo?.name).toBe('minha-arte')
    expect(typeof salvo?.id).toBe('string')
  })
  fireEvent.click(screen.getByRole('button', { name: COPY.editor.back }))
  await waitFor(() => expect(screen.getByRole('button', { name: /Abrir minha-arte/ })).toBeTruthy())
  expect(await controle.atual?.flush()).toBeNull()
  unmount()
  expect(controle.atual).toBeNull()
})
