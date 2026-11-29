import { afterAll, afterEach, beforeAll, describe, expect, it } from 'bun:test'
import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createEmptyProject, type Project, type ProjectAsset } from '#core'
import type { PintaRegionalMarker } from '../../core/pintaRegionalMaterial'
import { PRIVATE_REGIONAL_PROJECT } from '../../core/pintaRegionalReference'
import { gameTwoDManifest } from '../../official-extensions/game-2d/manifest'
import { gameKitManifest } from '../../official-extensions/game-2d-advanced/manifest'
import { privateRegionalProjectScope } from '../../state/pintaRegionalProjectRefresh'
import { getProjectStorageScope } from '../../state/projectStorageRuntime'
import { useProjectStore } from '../../state/projectStore'
import { useUIStore } from '../../state/uiStore'
import { StudioExecutionProvider } from '../../studio/observation'
import {
  installPngImageBitmap,
  regionalSceneMaterial,
} from '../../testing/pintaRegionalMaterialFixture'
import { PreviewIframe } from './PreviewIframe'

// A prévia do editor Clássico é o jogador que a criança vê enquanto programa. Os ensaios do material
// regional passavam pela receita pública (`renderProjectToPreviewDocAsync`) e pelo Pro; este arquivo
// cobre o caminho do próprio editor e a admissão pública; uma captura que não confere deixa
// na tela o jogo que já estava.
let material: ProjectAsset & { regional: PintaRegionalMarker }
let uninstallImageBitmap = () => {}
let shellPreviousURL: string | undefined
const happyDOM = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM

beforeAll(async () => {
  uninstallImageBitmap = installPngImageBitmap()
  material = await regionalSceneMaterial()
})

afterAll(() => uninstallImageBitmap())

afterEach(() => {
  cleanup()
  if (shellPreviousURL) happyDOM?.setURL(shellPreviousURL)
  shellPreviousURL = undefined
  useProjectStore.setState({ project: null, isDirty: false, saveError: null })
  useUIStore.setState({ previewRunning: true })
})

function regionalProject(manifest: typeof gameTwoDManifest, assets: ProjectAsset[]): Project {
  return {
    ...createEmptyProject(`regional-preview-${manifest.id}`, 'Vila'),
    assets,
    installedExtensions: [{ id: manifest.id, version: '2.0.0', installedAt: 1 }],
    files: {
      'index.html': '<canvas id="jogo"></canvas>',
      'style.css': 'body{margin:0}',
      'script.js': 'window.PROGRAMA_DA_CRIANCA = "continua";',
    },
  }
}

function showPreview(scope?: ReturnType<typeof privateRegionalProjectScope>, shellUrl?: string) {
  render(
    <StudioExecutionProvider
      value={{
        editingAccess: 'author',
        autoRun: true,
        requireIsolatedPreview: false,
        muted: false,
        shellUrl,
        ...(scope ? { [PRIVATE_REGIONAL_PROJECT]: scope } : {}),
      }}
    >
      <PreviewIframe />
    </StudioExecutionProvider>,
  )
  fireEvent.load(screen.getByTitle('Pré-visualização'))
}

const srcDoc = () => screen.getByTitle('Pré-visualização').getAttribute('srcdoc') ?? ''

describe('PreviewIframe com cenário regional do Pinta', () => {
  for (const manifest of [gameTwoDManifest, gameKitManifest])
    it(`${manifest.id}: o perfil privado põe o motor regional e o PNG no documento do editor`, async () => {
      useUIStore.setState({ previewRunning: true })
      useProjectStore.setState({
        project: regionalProject(manifest, [material]),
        isDirty: false,
        saveError: null,
      })
      showPreview(privateRegionalProjectScope(`preview-${manifest.id}`))
      await waitFor(
        () => {
          const doc = srcDoc()
          expect(doc).toContain('_pintaRegionFactory')
          expect(doc).toContain(material.dataUrl)
        },
        { timeout: 8000 },
      )
      expect(screen.queryByRole('alert')).toBeNull()
    })

  it('o leitor público admite o cenário inteiro e conserva o programa da criança', async () => {
    useUIStore.setState({ previewRunning: true })
    useProjectStore.setState({
      project: regionalProject(gameTwoDManifest, [material]),
      isDirty: false,
      saveError: null,
    })
    showPreview()
    await waitFor(
      () => {
        expect(srcDoc()).toContain('_pintaRegionFactory')
        expect(srcDoc()).toContain(material.dataUrl)
        expect(srcDoc()).toContain(btoa('window.PROGRAMA_DA_CRIANCA = "continua";'))
      },
      { timeout: 8000 },
    )
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('uma captura que não confere deixa na tela o jogo que já estava', async () => {
    useUIStore.setState({ previewRunning: true })
    const project = regionalProject(gameTwoDManifest, [material])
    useProjectStore.setState({ project, isDirty: false, saveError: null })
    showPreview(privateRegionalProjectScope('preview-corrupt'))
    await waitFor(() => expect(srcDoc()).toContain('_pintaRegionFactory'), { timeout: 8000 })
    const running = srcDoc()
    const corrupt: typeof material = {
      ...material,
      regional: { ...material.regional, sha256: '0'.repeat(64) },
    }
    act(() => {
      useProjectStore.setState({
        project: { ...project, assets: [corrupt] },
        isDirty: true,
        saveError: null,
      })
    })
    expect(await screen.findByRole('alert', undefined, { timeout: 8000 })).toBeTruthy()
    expect(srcDoc()).toBe(running)
  })
})

// The real hosts pass a profile scope even for an empty project. Admission owns material
// validation; the outer shell only transports the resulting document to its sandbox.
async function showShell(
  scope: ReturnType<typeof getProjectStorageScope>,
  address = 'https://casca.exemplo.test/v1/classic-shell/1.html',
) {
  const resolved = new URL(address, 'http://localhost:5173')
  const origin = resolved.origin
  shellPreviousURL = window.location.href
  happyDOM?.setURL('http://localhost:5173/estudio')
  showPreview(scope, address)
  const frame = screen.getByTitle('Pré-visualização') as HTMLIFrameElement
  expect(frame.getAttribute('src')).toBe(resolved.href)
  expect(frame.getAttribute('srcdoc')).toBeNull()
  const documents: string[] = []
  const port = new MessageChannel().port1
  let sequence: number | undefined
  port.postMessage = (data: { type?: string; seq?: number; document?: string }) => {
    if (data.type === 'sz-shell:load' && data.document) {
      documents.push(data.document)
      sequence = data.seq
    }
  }
  Object.defineProperty(frame, 'contentWindow', { configurable: true, get: () => port })
  act(() => {
    const ready = new MessageEvent('message', { origin, data: { type: 'sz-shell:ready' } })
    Object.defineProperty(ready, 'source', { value: port })
    window.dispatchEvent(ready)
  })
  await waitFor(() => expect(documents.length).toBeGreaterThan(0))
  // A real shell acknowledges its initial blank document before auto-run can commit the game.
  act(() => {
    const loaded = new MessageEvent('message', {
      origin,
      data: { type: 'sz-shell:loaded', seq: sequence },
    })
    Object.defineProperty(loaded, 'source', { value: port })
    window.dispatchEvent(loaded)
  })
  return documents
}

describe('casca no perfil conectado', () => {
  for (const scope of [getProjectStorageScope('lg07-profile'), privateRegionalProjectScope('lg07')])
    it('usa a casca para um projeto sem material em ' + scope.namespace, async () => {
      useProjectStore.setState({
        project: {
          ...createEmptyProject('lg07-empty-' + scope.namespace, 'LG07'),
          files: {
            'index.html': '<p>LG07 documento validado</p>',
            'style.css': '',
            'script.js': '',
          },
        },
        isDirty: false,
        saveError: null,
      })
      const documents = await showShell(scope)
      await waitFor(() => expect(documents.at(-1)).toContain('LG07 documento validado'))
    })

  for (const manifest of [gameTwoDManifest, gameKitManifest])
    it(manifest.id + ': leva a projeção admitida à casca com o perfil real', async () => {
      useProjectStore.setState({
        project: regionalProject(manifest, [material]),
        isDirty: false,
        saveError: null,
      })
      const documents = await showShell(getProjectStorageScope('lg07-regional-' + manifest.id))
      await waitFor(
        () => {
          expect(documents.at(-1)).toContain('_pintaRegionFactory')
          expect(documents.at(-1)).toContain(material.dataUrl)
          expect(documents.at(-1)).toContain(btoa('window.PROGRAMA_DA_CRIANCA = "continua";'))
        },
        { timeout: 8000 },
      )
      expect(screen.queryByRole('alert')).toBeNull()
    })

  it('não envia material corrompido à casca', async () => {
    const corrupt: typeof material = {
      ...material,
      regional: { ...material.regional, sha256: '0'.repeat(64) },
    }
    useProjectStore.setState({
      project: regionalProject(gameTwoDManifest, [corrupt]),
      isDirty: false,
      saveError: null,
    })
    const documents = await showShell(getProjectStorageScope('lg07-corrupt'))
    expect(await screen.findByRole('alert', undefined, { timeout: 8000 })).toBeTruthy()
    expect(
      documents.some(
        (doc) => doc.includes(material.dataUrl) || doc.includes('_pintaRegionFactory'),
      ),
    ).toBe(false)
  })
})

describe('casca canônica do WebKit na origem do host', () => {
  it('entrega o documento pela mesma ponte na página fixa, com perfil conectado', async () => {
    useProjectStore.setState({
      project: {
        ...createEmptyProject('lg07-webkit', 'LG07'),
        files: { 'index.html': '<p>LG07 WebKit</p>', 'style.css': '', 'script.js': '' },
      },
      isDirty: false,
      saveError: null,
    })
    const documents = await showShell(
      getProjectStorageScope('lg07-webkit'),
      '/api/studio/classic-shell',
    )
    await waitFor(() => expect(documents.at(-1)).toContain('LG07 WebKit'))
  })
  for (const address of [
    'http://localhost:5173/qualquer-html',
    '/qualquer-html',
    '/api/studio/classic-shell?document=html',
  ]) {
    it('não concede confiança a URL local arbitrária: ' + address, async () => {
      shellPreviousURL = window.location.href
      happyDOM?.setURL('http://localhost:5173/estudio')
      useProjectStore.setState({
        project: createEmptyProject('lg07-refuse-local', 'LG07'),
        isDirty: false,
        saveError: null,
      })
      showPreview(getProjectStorageScope('lg07-refuse-local'), address)
      expect(screen.getByTitle('Pré-visualização').getAttribute('src')).toBeNull()
    })
  }
})
