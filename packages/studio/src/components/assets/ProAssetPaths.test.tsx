import { expect, it, spyOn } from 'bun:test'
import { act, fireEvent, render, waitFor, within } from '@testing-library/react'
import { isPythonProject } from '../../core/editableProject'
import { buildProAssetBundle } from '../../core/proAssets'
import { createEmptyProject, type ProjectAsset } from '../../core/project'
import { buildPythonAssetBundle } from '../../core/pythonAssets'
import { pythonProAssetExample } from '../../python/proExamples'
import { TURTLE_EXTENSION } from '../../runtime/python/turtle/contract'
import { documentFixture } from '../../state/fixtures/projectDocuments'
import { refinePythonProjectDocument } from '../../state/pythonProjectValidation'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { StudioMoldaLibraryProvider } from '../../studio/molda-library'
import { StudioPintaLibraryProvider } from '../../studio/pinta-library'
import * as materializer from './editorAssetEntries'
import { editorAssetEntries } from './editorAssetEntries'
import { ProAssetPaths } from './ProAssetPaths'

it('ignores a late Python materialization after JS → Python → JS with the same project ID and assets', async () => {
  const assets: ProjectAsset[] = [
    {
      id: 'shared',
      name: 'nave',
      kind: 'image',
      source: 'upload',
      dataUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    },
  ]
  const js = { ...createEmptyProject('same-owner', 'Jogo'), kind: 'pro' as const, assets }
  const python = {
    ...(await refinePythonProjectDocument({ ...documentFixture('python', 'pro'), assets })),
    id: js.id,
    assets,
  }
  const jsPath = (await buildProAssetBundle(assets)).manifest.assets[0]!.url
  const pythonPath = (await buildPythonAssetBundle(assets)).manifest.assets[0]!.path
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.setState({ project: js })
  const queries: string[] = []
  const view = render(
    <StudioStoresContext.Provider value={stores}>
      <ProAssetPaths assets={assets} onFindUses={(query) => queries.push(query)} />
    </StudioStoresContext.Provider>,
  )
  await view.findByText('nave')
  fireEvent.click(view.getByRole('button', { name: 'Ver nave' }))
  await view.findByText(jsPath)
  const entered = Promise.withResolvers<void>(),
    gate = Promise.withResolvers<void>()
  const actual = materializer.editorAssetEntries
  let intercept = true
  // Delay delivery only: paths, hashes and binary materialization still come from production.
  const delayed = spyOn(materializer, 'editorAssetEntries').mockImplementation(async (...args) => {
    const entries = await actual(...args)
    if (args[1] === 'python' && intercept) {
      intercept = false
      entered.resolve()
      await gate.promise
    }
    return entries
  })
  try {
    await act(async () => stores.project.setState({ project: python }))
    await entered.promise
    expect(view.queryByText(jsPath)).toBeNull()
    await act(async () => stores.project.setState({ project: js }))
    await view.findByText(jsPath)
    await act(async () => gate.resolve())
    expect(view.queryByText(pythonPath)).toBeNull()
    fireEvent.click(view.getByRole('button', { name: 'Procurar o caminho no código' }))
    expect(queries.at(-1)).toBe(jsPath)
    await act(async () => stores.project.setState({ project: python }))
    await view.findByText(pythonPath)
    fireEvent.click(view.getByRole('button', { name: 'Procurar o caminho no código' }))
    expect(queries.at(-1)).toBe(pythonPath)
    expect(view.queryByText(/public\//)).toBeNull()
  } finally {
    gate.resolve()
    delayed.mockRestore()
    view.unmount()
  }
})

it('filters canonical materials, opens only requested previews and sends literal usage queries', async () => {
  const assets: ProjectAsset[] = [
    {
      id: 'star',
      name: 'estrela',
      kind: 'image',
      source: 'upload',
      dataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZwoAAAAASUVORK5CYII=',
    },
  ]
  const queries: string[] = []
  const view = render(<ProAssetPaths assets={assets} onFindUses={(query) => queries.push(query)} />)
  await view.findByText('estrela')
  // A miniatura EXISTE na grade, mas é decorativa (alt vazio, dentro de `aria-hidden`): para o
  // leitor de tela, a imagem com nome é só a do material escolhido.
  const thumb = view.container.querySelector('.sz-pro-asset__thumb img')
  expect(thumb?.getAttribute('src')).toBe(assets[0]!.dataUrl)
  expect(thumb?.getAttribute('alt')).toBe('')
  expect(view.queryByRole('img')).toBeNull()
  expect(view.queryByRole('button', { name: 'Copiar exemplo' })).toBeNull()
  expect(view.getByRole('tab', { name: /Imagens/ }).textContent).toContain('1')
  fireEvent.click(view.getByRole('button', { name: 'Ver estrela' }))
  expect(view.getByRole('img', { name: 'estrela' }).getAttribute('src')).toBe(assets[0]!.dataUrl)
  fireEvent.click(view.getByRole('button', { name: 'Procurar o caminho no código' }))
  fireEvent.click(view.getByRole('button', { name: 'Procurar o ID no código' }))
  expect(queries[0]).toMatch(/^studio-assets\/[a-f0-9]+\.png$/)
  expect(queries[1]).toBe('star')
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'missing' } })
  expect(view.queryByRole('img')).toBeNull()
  expect(view.container.querySelector('.sz-pro-asset__thumb img')).toBeNull()
  expect(view.getByText('Nenhum material encontrado.')).toBeDefined()
})

it('shows exactly the Python runtime paths, including a root GIF, and preserves extension ownership', async () => {
  for (const proPath of [undefined, 'nave.gif']) {
    const asset: ProjectAsset = {
      id: 'ship',
      name: 'nave',
      kind: 'image',
      source: 'upload',
      ...(proPath ? { proPath } : {}),
      dataUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    }
    const input = documentFixture('python', 'pro')
    input.assets = [asset]
    const project = await refinePythonProjectDocument(input)
    if (!isPythonProject(project)) throw new Error('Python fixture')
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.getState().hydrateProject(project)
    const queries: string[] = []
    const view = render(
      <StudioStoresContext.Provider value={stores}>
        <ProAssetPaths
          assets={project.assets ?? []}
          path="src/main.py"
          onFindUses={(query) => queries.push(query)}
        />
      </StudioStoresContext.Provider>,
    )
    await view.findByText('nave')
    fireEvent.click(view.getByRole('button', { name: 'Ver nave' }))
    expect(view.queryByRole('alert')).toBeNull()
    expect(view.queryByText(/public\//)).toBeNull()
    fireEvent.click(view.getByRole('button', { name: 'Procurar o caminho no código' }))
    const bundle = await buildPythonAssetBundle(project.assets)
    expect(queries).toEqual([bundle.manifest.assets[0]!.path])
    const entries = await editorAssetEntries(project.assets ?? [], 'python', {
      files: [],
      directories: [],
    })
    expect(pythonProAssetExample(entries[0]!, 'main.py', project)).toBeNull()
    const installed = { ...project, installedExtensions: [{ ...TURTLE_EXTENSION, installedAt: 1 }] }
    expect(pythonProAssetExample(entries[0]!, 'main.py', installed)?.code).toContain(
      `caminho = ${JSON.stringify(queries[0])}`,
    )
    expect(pythonProAssetExample(entries[0]!, 'main.js', installed)).toBeNull()
    await act(async () => stores.project.getState().setPythonFile('src/main.py', 'print(2)'))
    expect(view.queryByText('Lendo materiais…')).toBeNull()
    expect(view.getByRole('heading', { name: 'nave' })).toBeDefined()
    view.unmount()
  }
})

it('refuses a material path colliding with a Python source rather than offering a broken path', async () => {
  const asset: ProjectAsset = {
    id: 'x',
    name: 'x',
    kind: 'image',
    source: 'upload',
    proPath: 'nave.gif',
    dataUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  }
  await expect(
    editorAssetEntries([asset], 'python', { files: ['nave.gif'], directories: [] }),
  ).rejects.toThrow('colide')
})

it('Sons e 3D têm abas próprias com a contagem; a aba vazia oferece trazer', async () => {
  const assets: ProjectAsset[] = [
    {
      id: 'star',
      name: 'estrela',
      kind: 'image',
      source: 'upload',
      dataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZwoAAAAASUVORK5CYII=',
    },
  ]
  const brought: string[] = []
  const view = render(<ProAssetPaths assets={assets} onBring={(tab) => brought.push(tab)} />)
  await view.findByText('estrela')
  expect(view.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
    'Imagens1',
    'Sons0',
    '3D0',
  ])
  fireEvent.click(view.getByRole('tab', { name: /Sons/ }))
  expect(view.getByText('Este jogo ainda não tem sons.')).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: 'Trazer do computador ou da biblioteca' }))
  fireEvent.click(view.getByRole('button', { name: 'Trazer' }))
  expect(brought).toEqual(['sounds', 'sounds'])
})

const image = (id: string, name: string): ProjectAsset => ({
  id,
  name,
  kind: 'image',
  source: 'upload',
  dataUrl:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZwoAAAAASUVORK5CYII=',
})
const pintaAdapter = {
  list: async () => [],
  import: async () => ({ ok: false as const, error: 'não usado' }),
} as never
const moldaAdapter = {
  list: async () => [],
  import: async () => ({ ok: false as const, error: 'não usado' }),
} as never

it('com os adapters do host: "Trazer do Pinta" em Imagens e "Trazer do Molda" em 3D abrem as galerias', async () => {
  const view = render(
    <StudioPintaLibraryProvider value={pintaAdapter}>
      <StudioMoldaLibraryProvider value={moldaAdapter}>
        <ProAssetPaths assets={[]} onBring={() => {}} />
      </StudioMoldaLibraryProvider>
    </StudioPintaLibraryProvider>,
  )
  // Imagens vazia: o Pinta é a ação principal do vazio; o Molda não aparece aqui.
  const pinta = await view.findByRole('button', { name: 'Trazer do Pinta' })
  expect(pinta.className).toContain('sz-pro-btn--primary')
  expect(view.queryByRole('button', { name: 'Trazer do Molda' })).toBeNull()
  fireEvent.click(pinta)
  expect(await view.findByRole('dialog', { name: 'Trazer do Pinta' })).toBeTruthy()
  fireEvent(
    view.getByRole('dialog', { name: 'Trazer do Pinta' }),
    new Event('cancel', { cancelable: true }),
  )
  await waitFor(() => expect(view.queryByRole('dialog', { name: 'Trazer do Pinta' })).toBeNull())
  fireEvent.click(view.getByRole('tab', { name: /3D/ }))
  expect(view.queryByRole('button', { name: 'Trazer do Pinta' })).toBeNull()
  fireEvent.click(view.getByRole('button', { name: 'Trazer do Molda' }))
  expect(await view.findByRole('dialog', { name: 'Trazer do Molda' })).toBeTruthy()
})

it('sem adapter não há botão; quem só observa também não vê; o material trazido fica escolhido', async () => {
  const bare = render(<ProAssetPaths assets={[]} />)
  await bare.findByText('Este jogo ainda não tem imagens.')
  expect(bare.queryByRole('button', { name: 'Trazer do Pinta' })).toBeNull()
  bare.unmount()

  const stores = createStudioStores({ persistence: 'none' })
  act(() => stores.project.setState({ editingAccess: 'observer' }))
  const observer = render(
    <StudioStoresContext.Provider value={stores}>
      <StudioPintaLibraryProvider value={pintaAdapter}>
        <ProAssetPaths assets={[]} />
      </StudioPintaLibraryProvider>
    </StudioStoresContext.Provider>,
  )
  await observer.findByText('Este jogo ainda não tem imagens.')
  expect(observer.queryByRole('button', { name: 'Trazer do Pinta' })).toBeNull()
  observer.unmount()

  const assets = [image('star', 'estrela')]
  const content = (list: ProjectAsset[]) => (
    <StudioPintaLibraryProvider value={pintaAdapter}>
      <ProAssetPaths assets={list} />
    </StudioPintaLibraryProvider>
  )
  const view = render(content(assets))
  await view.findByText('estrela')
  fireEvent.click(view.getByRole('button', { name: 'Trazer do Pinta' }))
  await view.findByRole('dialog', { name: 'Trazer do Pinta' })
  // A galeria grava no projeto; a lista nova chega pela prop e o material novo fica escolhido.
  view.rerender(content([...assets, image('drawn', 'heroi')]))
  expect(await view.findByRole('img', { name: 'heroi' })).toBeTruthy()
})

it('do Arquiteto em diante, o "Trazer do Pinta" do Pro abre a janela única "Trazer materiais"', async () => {
  const view = render(
    <StudioConfigProvider value={{ ...STANDALONE_CONFIG, arquiteto: true }}>
      <StudioPintaLibraryProvider value={pintaAdapter}>
        <StudioMoldaLibraryProvider value={moldaAdapter}>
          <ProAssetPaths assets={[]} onBring={() => {}} />
        </StudioMoldaLibraryProvider>
      </StudioPintaLibraryProvider>
    </StudioConfigProvider>,
  )
  fireEvent.click(await view.findByRole('button', { name: 'Trazer do Pinta' }))
  const janela = await view.findByRole('dialog', { name: 'Trazer materiais' })
  // As duas fontes na mesma janela, começando pela que foi pedida.
  const fontes = within(janela).getAllByRole('tab')
  expect(fontes.map((fonte) => fonte.textContent?.split(' ·')[0])).toEqual(['Pinta', 'Molda'])
  expect(fontes[0]?.getAttribute('aria-selected')).toBe('true')
  expect(view.queryByRole('dialog', { name: 'Trazer do Pinta' })).toBeNull()
})
