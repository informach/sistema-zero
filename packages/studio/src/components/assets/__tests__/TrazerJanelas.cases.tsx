import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { fakeUseStore } from '../../../testing/fakeIdbStore'

/**
 * As janelas "Trazer" por faixa (16/12/2026, canvas "Trazer do Pinta e do Molda: janelas por
 * faixa"): a PÁGINA dentro de "Materiais do jogo" (Construtor e Inventor) e a janela única "Trazer
 * materiais" (Arquiteto em diante). As outras faixas seguem com as janelas de sempre (os casos de
 * `PintaImportDialog`, `MoldaImportDialog` e `TeamImportDialog`).
 */
type KV = Map<IDBValidKey, unknown>
const dbs = new Map<string, KV>()
const kvOf = (store?: { name?: string }): KV => {
  const key = store?.name ?? ''
  let kv = dbs.get(key)
  if (!kv) {
    kv = new Map()
    dbs.set(key, kv)
  }
  return kv
}

mock.module('idb-keyval', () => ({
  createStore: (dbName: string) => fakeUseStore(dbName),
  get: async (key: IDBValidKey, store?: { name?: string }) => kvOf(store).get(key),
  getMany: async (keys: IDBValidKey[], store?: { name?: string }) =>
    keys.map((key) => kvOf(store).get(key)),
  set: async (key: IDBValidKey, value: unknown, store?: { name?: string }) => {
    kvOf(store).set(key, value)
  },
  setMany: async (pairs: Array<[IDBValidKey, unknown]>, store?: { name?: string }) => {
    for (const [key, value] of pairs) kvOf(store).set(key, value)
  },
  del: async (key: IDBValidKey, store?: { name?: string }) => {
    kvOf(store).delete(key)
  },
  delMany: async (keys: IDBValidKey[], store?: { name?: string }) => {
    for (const key of keys) kvOf(store).delete(key)
  },
  keys: async (store?: { name?: string }) => [...kvOf(store).keys()],
  update: async (
    key: IDBValidKey,
    updater: (old: unknown) => unknown,
    store?: { name?: string },
  ) => {
    const kv = kvOf(store)
    kv.set(key, updater(kv.get(key)))
  },
}))

const { createEmptyProject } = await import('#core')
const { setPersonalAssetsNamespace } = await import('../../../asset-library/personal')
const { releaseDrawingSyncProfile } = await import('../../../asset-library/personalSync')
const { setStorageNamespace } = await import('../../../state/persistence')
const { useProjectStore } = await import('../../../state/projectStore')
const { STANDALONE_CONFIG, StudioConfigProvider } = await import('../../../studio/config')
const { StudioPintaLibraryProvider } = await import('../../../studio/pinta-library')
const { StudioMoldaLibraryProvider } = await import('../../../studio/molda-library')
const { StudioTeamLibraryProvider } = await import('../../../studio/team-library')
const { AssetsPanel } = await import('../AssetsPanel')
type PintaAdapter = import('../../../studio/pinta-library').StudioPintaLibraryAdapter
type Drawing = import('../../../studio/pinta-library').StudioPintaDrawingSummary
type MoldaAdapter = import('../../../studio/molda-library').StudioMoldaLibraryAdapter
type Creation = import('../../../studio/molda-library').StudioMoldaCreationSummary
type TeamAdapter = import('../../../studio/team-library').StudioTeamLibraryAdapter
type ResolvedConfig = import('../../../studio/config').ResolvedStudioConfig

const PNG = 'data:image/png;base64,AAAA'

const DRAWINGS: Drawing[] = [
  {
    id: 'd1',
    name: 'dragao-pintado',
    role: 'sprite',
    style: 'pixel',
    updatedAt: 3,
    thumbDataUrl: PNG,
    frames: 4,
    width: 64,
    height: 64,
  },
  {
    id: 'd2',
    name: 'ceu-azul',
    role: 'background',
    style: 'pixel',
    updatedAt: 1,
    thumbDataUrl: null,
    width: 1180,
    height: 600,
  },
  {
    id: 'd3',
    name: 'arvore',
    role: 'sprite',
    style: 'pixel',
    updatedAt: 2,
    thumbDataUrl: null,
  },
]

const CREATIONS: Creation[] = [
  { id: 'm1', name: 'nave-cristal', kind: 'model', updatedAt: 3, thumbDataUrl: PNG },
  { id: 't1', name: 'grama-do-molda', kind: 'texture', updatedAt: 2, thumbDataUrl: null },
]

function pintaAdapter(
  overrides: Partial<PintaAdapter> = {},
): PintaAdapter & { importCalls: string[] } {
  const importCalls: string[] = []
  return {
    importCalls,
    list: async () => DRAWINGS,
    import: async (id: string) => {
      importCalls.push(id)
      const drawing = DRAWINGS.find((d) => d.id === id)
      if (!drawing) return { ok: false as const, error: 'sumiu', code: 'not-found' as const }
      return {
        ok: true as const,
        asset: { id: drawing.id, name: drawing.name, dataUrl: PNG, width: 8, height: 8 },
      }
    },
    ...overrides,
  }
}

function moldaAdapter(): MoldaAdapter & { importCalls: string[] } {
  const importCalls: string[] = []
  return {
    importCalls,
    list: async () => CREATIONS,
    import: async (id: string) => {
      importCalls.push(id)
      const creation = CREATIONS.find((c) => c.id === id)
      if (!creation) return { ok: false as const, error: 'sumiu', code: 'not-found' as const }
      return {
        ok: true as const,
        asset: {
          id,
          name: creation.name,
          kind: 'image' as const,
          dataUrl: PNG,
          originalFileName: `${creation.name}.png`,
          width: 16,
          height: 16,
        },
      }
    },
  }
}

function teamAdapter(): TeamAdapter {
  return {
    list: async () => [
      {
        id: 'missao-1',
        assetId: 'equipe-1',
        name: 'bandeira',
        kind: 'drawing',
        byName: 'Ana',
        missionTitle: 'Castelo',
        thumbDataUrl: null,
      },
    ],
    import: async (id: string) => ({
      tool: 'pinta' as const,
      result: {
        ok: true as const,
        asset: { id: 'equipe-1', name: `bandeira-${id}`, dataUrl: PNG, width: 8, height: 8 },
      },
    }),
  }
}

function seedProject(assets: Array<Record<string, unknown>> = []): void {
  const project = createEmptyProject('p1', 'Meu Jogo')
  project.assets = assets as never
  useProjectStore.setState({ project, isDirty: false, saveError: null })
}

const assetsNow = () => useProjectStore.getState().project?.assets ?? []

function Hosts({
  config,
  pinta,
  molda,
  team,
  children,
}: {
  config: Partial<ResolvedConfig>
  pinta?: PintaAdapter | null
  molda?: MoldaAdapter | null
  team?: TeamAdapter | null
  children: ReactNode
}) {
  return (
    <StudioConfigProvider value={{ ...STANDALONE_CONFIG, ...config }}>
      <StudioPintaLibraryProvider value={pinta ?? null}>
        <StudioMoldaLibraryProvider value={molda ?? null}>
          <StudioTeamLibraryProvider value={team ?? null}>{children}</StudioTeamLibraryProvider>
        </StudioMoldaLibraryProvider>
      </StudioPintaLibraryProvider>
    </StudioConfigProvider>
  )
}

async function click(element: Element) {
  await act(async () => {
    fireEvent.click(element)
  })
}

const pressed = (element: Element) => element.getAttribute('aria-pressed') === 'true'
const disabled = (element: Element) => (element as HTMLButtonElement).disabled

beforeEach(() => {
  dbs.clear()
  localStorage.clear()
  releaseDrawingSyncProfile('perfil-1')
  setStorageNamespace('perfil-1')
  setPersonalAssetsNamespace('perfil-1')
  seedProject()
})

afterEach(() => {
  cleanup()
  releaseDrawingSyncProfile('perfil-1')
  setStorageNamespace('')
  setPersonalAssetsNamespace('')
  useProjectStore.setState({ project: null, isDirty: false, saveError: null })
})

describe('Construtor: a página "Trazer do Pinta" dentro de Materiais do jogo', () => {
  async function abrirPagina(
    pinta: PintaAdapter,
    config: Partial<ResolvedConfig> = { construtor: true },
  ) {
    render(
      <Hosts config={config} pinta={pinta}>
        <AssetsPanel open onClose={() => {}} />
      </Hosts>,
    )
    await click(await screen.findByRole('button', { name: /Trazer do Pinta/ }))
    return screen.findByRole('region', { name: 'Trazer do Pinta' })
  }

  it('troca o conteúdo da janela (sem janela empilhada) e o Voltar devolve as abas', async () => {
    const pagina = await abrirPagina(pintaAdapter())
    expect(await within(pagina).findByText('3 desenhos na sua galeria')).toBeTruthy()
    // Uma janela só: a dos materiais, com a página dentro.
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(screen.queryByRole('tab', { name: /Imagens/ })).toBeNull()
    await click(screen.getByRole('button', { name: 'Voltar aos materiais do jogo' }))
    expect(screen.queryByRole('region', { name: 'Trazer do Pinta' })).toBeNull()
    expect(screen.getByRole('button', { name: /Trazer do Pinta/ })).toBeTruthy()
  })

  it('fichas com o número, busca e ordem; a prévia começa no mais novo', async () => {
    const pagina = await abrirPagina(pintaAdapter())
    await within(pagina).findByText('3 desenhos na sua galeria')
    const lista = () => within(pagina).getByRole('list', { name: 'Trazer do Pinta' })
    const nomes = () =>
      within(lista())
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label'))
    expect(nomes()).toEqual(['dragao-pintado', 'arvore', 'ceu-azul'])
    const previa = within(pagina).getByRole('complementary', { name: 'Prévia' })
    expect(within(previa).getByRole('heading', { name: 'dragao-pintado' })).toBeTruthy()
    expect(within(previa).getByText('Personagem · 4 quadros')).toBeTruthy()
    expect(within(previa).getByText(/4 poses/)).toBeTruthy()

    const personagens = within(pagina).getByRole('button', { name: /Personagens/ })
    expect(personagens.textContent).toContain('2')
    await click(within(pagina).getByRole('button', { name: /Cenários/ }))
    expect(nomes()).toEqual(['ceu-azul'])
    await click(within(pagina).getByRole('button', { name: /Todos/ }))

    fireEvent.change(within(pagina).getByRole('combobox'), { target: { value: 'nome' } })
    expect(nomes()).toEqual(['arvore', 'ceu-azul', 'dragao-pintado'])

    fireEvent.change(within(pagina).getByLabelText('Procurar nos meus desenhos'), {
      target: { value: 'CÉU' },
    })
    expect(nomes()).toEqual(['ceu-azul'])
    // O escolhido sumiu do filtro: a prévia mostra o primeiro que ficou.
    expect(within(previa).getByRole('heading', { name: 'ceu-azul' })).toBeTruthy()
    expect(within(previa).getByRole('button', { name: 'Usar como cenário' })).toBeTruthy()
  })

  it('trazer volta para a aba Imagens com a frase, e o desenho está no projeto', async () => {
    const pinta = pintaAdapter()
    const pagina = await abrirPagina(pinta)
    await within(pagina).findByText('3 desenhos na sua galeria')
    await click(within(pagina).getByRole('button', { name: 'Adicionar ao projeto' }))
    expect(await screen.findByText('dragao-pintado entrou no jogo.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Trazer do Pinta' })).toBeNull()
    expect(pinta.importCalls).toEqual(['d1'])
    expect(assetsNow().some((a) => a.libId === 'personal:d1')).toBe(true)
  })

  it('"mudou no Pinta" só com a revisão gravada; sem ela, só "No projeto"', async () => {
    seedProject([
      {
        id: 'a1',
        name: 'dragao-pintado',
        kind: 'image',
        dataUrl: PNG,
        libId: 'personal:d1',
        libRevision: 1,
        source: 'library',
      },
      {
        id: 'a3',
        name: 'arvore',
        kind: 'image',
        dataUrl: PNG,
        libId: 'personal:d3',
        source: 'library',
      },
    ])
    const pinta = pintaAdapter()
    const pagina = await abrirPagina(pinta)
    await within(pagina).findByText('3 desenhos na sua galeria')
    expect(within(pagina).getByText('No projeto · mudou no Pinta')).toBeTruthy()
    const previa = within(pagina).getByRole('complementary', { name: 'Prévia' })
    expect(within(previa).getByText('Sim, mudou no Pinta')).toBeTruthy()
    await click(within(previa).getByRole('button', { name: 'Atualizar no jogo' }))
    expect(await screen.findByText('dragao-pintado entrou no jogo.')).toBeTruthy()
    // Atualizou o mesmo material: nada de cópia.
    expect(assetsNow().filter((a) => a.libId === 'personal:d1')).toHaveLength(1)

    await click(screen.getByRole('button', { name: /Trazer do Pinta/ }))
    const outra = await screen.findByRole('region', { name: 'Trazer do Pinta' })
    await within(outra).findByText('3 desenhos na sua galeria')
    await click(within(outra).getByRole('button', { name: 'arvore' }))
    const previa2 = within(outra).getByRole('complementary', { name: 'Prévia' })
    expect(within(previa2).getByText('Sim')).toBeTruthy()
    expect(disabled(within(previa2).getByRole('button', { name: 'Já está no jogo' }))).toBe(true)
  })

  it('Inventor: lista primeiro e o nome no código na prévia', async () => {
    const pagina = await abrirPagina(pintaAdapter(), { construtor: true, inventor: true })
    await within(pagina).findByText('3 desenhos na sua galeria')
    expect(pagina.hasAttribute('data-sz-trazer-inventor')).toBe(true)
    expect(pressed(within(pagina).getByRole('button', { name: 'Lista' }))).toBe(true)
    expect(within(pagina).getByRole('list', { name: 'Trazer do Pinta' }).className).toContain(
      'sz-trazer__lista',
    )
    const previa = within(pagina).getByRole('complementary', { name: 'Prévia' })
    expect(within(previa).getByText('Nome no código')).toBeTruthy()
    expect(within(previa).getByText('dragao-pintado', { selector: 'code' })).toBeTruthy()
  })

  it('o + dos Cenários abre a página só com os fundos e "Usar como cenário"', async () => {
    const onClose = mock(() => {})
    render(
      <Hosts config={{ construtor: true }} pinta={pintaAdapter()}>
        <AssetsPanel open onClose={onClose} libraryImportPending="pinta-cenario" />
      </Hosts>,
    )
    const pagina = await screen.findByRole('region', { name: 'Trazer um cenário' })
    expect(await within(pagina).findByText('1 desenho na sua galeria')).toBeTruthy()
    await click(within(pagina).getByRole('button', { name: 'Usar como cenário' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    const fundo = assetsNow().find((a) => a.libId === 'personal:d2')
    expect(fundo?.background).toBe(true)
  })

  it('a faixa padrão continua com a janela de sempre', async () => {
    render(
      <Hosts config={{}} pinta={pintaAdapter()}>
        <AssetsPanel open onClose={() => {}} />
      </Hosts>,
    )
    await click(await screen.findByRole('button', { name: /Trazer do Pinta/ }))
    expect(await screen.findByLabelText('Buscar desenhos')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Trazer do Pinta' })).toBeNull()
  })
})

describe('Arquiteto em diante: a janela "Trazer materiais"', () => {
  async function abrirJanela(hosts: {
    pinta?: PintaAdapter | null
    molda?: MoldaAdapter | null
    team?: TeamAdapter | null
  }) {
    render(
      <Hosts config={{ arquiteto: true }} {...hosts}>
        <AssetsPanel open onClose={() => {}} />
      </Hosts>,
    )
    await click(await screen.findByRole('button', { name: /Trazer do Pinta/ }))
    const janela = await screen.findByRole('dialog', { name: 'Trazer materiais' })
    await within(janela).findByRole('tab', { name: /Pinta · 3/ })
    return janela
  }

  const cartao = (janela: HTMLElement, nome: string) =>
    within(janela).getByRole('button', { name: `Marcar ${nome}` })

  it('só as fontes que o host deu, com o número; o tamanho do projeto aparece', async () => {
    const janela = await abrirJanela({ pinta: pintaAdapter(), molda: moldaAdapter() })
    expect(
      within(janela)
        .getByRole('tab', { name: /Pinta · 3/ })
        .getAttribute('aria-selected'),
    ).toBe('true')
    expect(await within(janela).findByRole('tab', { name: /Molda · 2/ })).toBeTruthy()
    expect(within(janela).queryByRole('tab', { name: /Equipe/ })).toBeNull()
    expect(within(janela).getByText(/Tamanho do projeto: .+ de .+/)).toBeTruthy()
  })

  it('traz materiais de várias fontes sem marcar modelos incompatíveis', async () => {
    const pinta = pintaAdapter()
    const molda = moldaAdapter()
    const janela = await abrirJanela({ pinta, molda })
    await click(cartao(janela, 'dragao-pintado'))
    await click(cartao(janela, 'arvore'))
    expect(pressed(cartao(janela, 'arvore'))).toBe(true)
    await click(within(janela).getByRole('tab', { name: /Molda/ }))
    await within(janela).findByRole('button', { name: 'Marcar nave-cristal' })
    // Sem o Jogo 3D o modelo não entra; a textura entra como imagem.
    expect(cartao(janela, 'nave-cristal').getAttribute('aria-disabled')).toBe('true')
    await click(cartao(janela, 'nave-cristal'))
    expect(pressed(cartao(janela, 'nave-cristal'))).toBe(false)
    fireEvent.keyDown(cartao(janela, 'grama-do-molda'), { key: 'a', ctrlKey: true })
    expect(pressed(cartao(janela, 'nave-cristal'))).toBe(false)
    expect(screen.getByText('3 materiais marcados')).toBeTruthy()
    expect(screen.getByText('Pode misturar Pinta, Molda e Equipe.')).toBeTruthy()

    await click(screen.getByRole('button', { name: 'Trazer 3 materiais' }))
    expect(await screen.findByText('3 materiais trazidos.')).toBeTruthy()
    expect(pinta.importCalls).toEqual(['d1', 'd3'])
    expect(molda.importCalls).toEqual(['t1'])
    const libIds = assetsNow().map((a) => a.libId)
    expect(libIds).toContain('personal:d1')
    expect(libIds).toContain('personal:d3')
    expect(libIds).toContain('personal:t1')
    expect(screen.getByText('Nada marcado')).toBeTruthy()
  })

  it('não mantém a seleção de um desenho removido da galeria durante a importação', async () => {
    const pinta = pintaAdapter({
      import: async () => ({ ok: false, code: 'not-found', error: 'sumiu' }),
    })
    const janela = await abrirJanela({ pinta })
    await click(cartao(janela, 'dragao-pintado'))
    await click(screen.getByRole('button', { name: 'Trazer 1 material' }))
    expect(await screen.findByText('0 de 1 trazidos. Não deu certo: dragao-pintado.')).toBeTruthy()
    expect(screen.getByText('Nada marcado')).toBeTruthy()
  })

  it('continua após uma falha de importação e mantém só o item que falhou marcado', async () => {
    const base = pintaAdapter()
    const pinta = pintaAdapter({
      import: async (id) =>
        id === 'd1'
          ? { ok: false as const, code: 'raster-failed' as const, error: 'tente novamente' }
          : base.import(id),
    })
    const janela = await abrirJanela({ pinta })
    await click(cartao(janela, 'dragao-pintado'))
    await click(cartao(janela, 'arvore'))
    await click(screen.getByRole('button', { name: 'Trazer 2 materiais' }))
    expect(await screen.findByText('1 de 2 trazidos. Não deu certo: dragao-pintado.')).toBeTruthy()
    expect(pressed(cartao(janela, 'dragao-pintado'))).toBe(true)
    expect(pressed(cartao(janela, 'arvore'))).toBe(false)
  })

  it('o que já está no jogo é atualizado, sem cópia', async () => {
    seedProject([
      {
        id: 'a1',
        name: 'dragao-pintado',
        kind: 'image',
        dataUrl: PNG,
        libId: 'personal:d1',
        source: 'library',
      },
    ])
    const pinta = pintaAdapter()
    const janela = await abrirJanela({ pinta })
    await click(cartao(janela, 'dragao-pintado'))
    await click(screen.getByRole('button', { name: 'Trazer 1 material' }))
    expect(await screen.findByText('1 material trazido.')).toBeTruthy()
    expect(pinta.importCalls).toEqual(['d1'])
    expect(assetsNow().filter((a) => a.libId === 'personal:d1')).toHaveLength(1)
  })

  it('"Usado em": só o jogo aberto', async () => {
    seedProject([
      {
        id: 'a1',
        name: 'dragao-pintado',
        kind: 'image',
        dataUrl: PNG,
        libId: 'personal:d1',
        source: 'library',
      },
    ])
    const janela = await abrirJanela({ pinta: pintaAdapter() })
    await click(within(janela).getByRole('button', { name: 'Este jogo' }))
    expect(within(janela).getAllByRole('button', { name: /^Marcar / })).toHaveLength(1)
    await click(within(janela).getByRole('button', { name: 'Fora deste jogo' }))
    expect(
      within(janela)
        .getAllByRole('button', { name: /^Marcar / })
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Marcar arvore', 'Marcar ceu-azul'])
  })

  it('teclado: "/" procura, Ctrl+A marca os visíveis e Enter traz', async () => {
    const pinta = pintaAdapter()
    const janela = await abrirJanela({ pinta })
    const area = janela.querySelector('[data-sz-trazer-materiais]') as HTMLElement
    const card = cartao(janela, 'arvore')
    fireEvent.keyDown(card, { key: '/' })
    expect(document.activeElement).toBe(within(janela).getByLabelText('Procurar no Pinta'))
    // Dentro do campo, Ctrl+A é do campo.
    fireEvent.keyDown(document.activeElement as Element, { key: 'a', ctrlKey: true })
    expect(screen.getByText('Nada marcado')).toBeTruthy()

    await click(within(janela).getByRole('button', { name: /Cenários/ }))
    fireEvent.keyDown(area, { key: 'a', ctrlKey: true })
    expect(screen.getByText('1 material marcado')).toBeTruthy()
    await act(async () => {
      fireEvent.keyDown(area, { key: 'Enter' })
    })
    expect(await screen.findByText('1 material trazido.')).toBeTruthy()
    expect(pinta.importCalls).toEqual(['d2'])
  })

  it('a equipe mostra quem fez e "Copiar" copia o nome de código', async () => {
    const copiados: string[] = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (texto: string) => void copiados.push(texto) },
    })
    const janela = await abrirJanela({ pinta: pintaAdapter(), team: teamAdapter() })
    await click(await within(janela).findByRole('tab', { name: /Equipe · 1/ }))
    const card = await within(janela).findByRole('button', { name: 'Marcar bandeira' })
    expect(card.textContent).toContain('Feito por Ana')
    await click(card)
    const detalhe = within(janela).getByRole('region', { name: 'Prévia' })
    await click(within(detalhe).getByRole('button', { name: 'Copiar o nome bandeira' }))
    await waitFor(() => expect(copiados).toEqual(['bandeira']))
    expect(await within(detalhe).findByText('Copiado')).toBeTruthy()
  })

  it('a revisão do Molda pergunta uma vez na barra; pular segue com os outros', async () => {
    seedProject()
    const project = useProjectStore.getState().project!
    project.installedExtensions = [{ id: 'game-3d', version: '0.30.0', installedAt: 0 }]
    useProjectStore.setState({ project: { ...project } })
    const molda: MoldaAdapter = {
      ...moldaAdapter(),
      import: async () => ({
        ok: false as const,
        code: 'needs-review' as const,
        error: 'Confira',
        review: { token: 'r1', losses: ['Uma peça escondida fica fora.'] },
      }),
    }
    render(
      <Hosts config={{ arquiteto: true }} pinta={pintaAdapter()} molda={molda}>
        <AssetsPanel open onClose={() => {}} />
      </Hosts>,
    )
    await click(await screen.findByRole('tab', { name: 'Modelos 3D' }))
    await click(await screen.findByRole('button', { name: /Trazer do Molda/ }))
    const janela = await screen.findByRole('dialog', { name: 'Trazer materiais' })
    await click(await within(janela).findByRole('button', { name: 'Marcar nave-cristal' }))
    await click(screen.getByRole('button', { name: 'Trazer 1 material' }))
    const pausa = await screen.findByRole('alert')
    expect(within(pausa).getByText('nave-cristal perde algo ao entrar no jogo:')).toBeTruthy()
    expect(within(pausa).getByText('Uma peça escondida fica fora.')).toBeTruthy()
    await click(within(pausa).getByRole('button', { name: 'Pular este' }))
    expect(await screen.findByText('0 de 1 trazidos. Não deu certo: nave-cristal.')).toBeTruthy()
  })
})
