import { afterAll, beforeAll, expect, test } from 'bun:test'
import { PYTHON_PINTA_REGIONS_FEATURE } from '@sistemazero/core/studio/python-runtime-features'
import {
  createStudioRuntimeCatalog,
  createStudioRuntimeRelease,
} from '@sistemazero/core/studio/runtime-catalog'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { StrictMode } from 'react'
import { loadProjectSnapshotForCloud } from '../../projects/importSnapshot'
import { createStudioRuntimeRegistry } from '../../runtime/registry'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores, type StudioStores } from '../../state/studioStores'
import {
  type StudioPintaLibraryAdapter,
  StudioPintaLibraryProvider,
} from '../../studio/pinta-library'
import { StudioRuntimeEnvironmentProvider } from '../../studio/runtime-environment'
import { installPngImageBitmap } from '../../testing/pintaRegionalMaterialFixture'
import { regionalImportFixture } from '../../testing/regionalImportFixture'
import { PintaImportDialog } from './PintaImportDialog'

const priorDb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB'),
  priorRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
let restoreBitmap = () => {}
beforeAll(() => {
  restoreBitmap = installPngImageBitmap()
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  restoreBitmap()
  if (priorDb) Object.defineProperty(globalThis, 'indexedDB', priorDb)
  else Reflect.deleteProperty(globalThis, 'indexedDB')
  if (priorRange) Object.defineProperty(globalThis, 'IDBKeyRange', priorRange)
  else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
})
async function catalog(supported: boolean) {
  const release = await createStudioRuntimeRelease({
    manifestVersion: 1,
    profileId: 'python-region-ui',
    releaseId: 'test-1',
    programmingLanguage: 'python',
    kinds: ['classic'],
    modes: ['blocks', 'bridge'],
    capabilities: ['edit', 'execute', 'export-source'],
    extensions: [{ id: 'python-pgzero', versions: ['1.0.0'] }],
    sourceTargets: ['browser', 'desktop'],
    requiredBrowserFeatures: [],
    artifacts: [{ path: 'test-runtime.txt', sha256: 'b'.repeat(64) }],
    python: {
      version: '3.14.2',
      packages: [],
      providedModules: [],
      features: supported ? [PYTHON_PINTA_REGIONS_FEATURE] : [],
    },
  })
  return {
    release,
    catalog: await createStudioRuntimeCatalog({
      releases: [release],
      profiles: [
        {
          id: release.profileId,
          languages: ['python'],
          kinds: ['classic'],
          modes: ['blocks', 'bridge'],
          levels: [],
          releases: [{ id: release.releaseId, manifestSha256: release.manifestSha256 }],
        },
      ],
    }),
  }
}
for (const supported of [false, true]) {
  test(
    'botão real do cenário completo Python respeita o catálogo e reabre o PNG salvo: ' + supported,
    async () => {
      const approved = await catalog(supported)
      let stores: StudioStores | undefined
      const f = await regionalImportFixture(
        {
          language: 'python',
          kind: 'classic',
          lesson: false,
          runtime: {
            profileId: approved.release.profileId,
            releaseId: approved.release.releaseId,
            manifestSha256: approved.release.manifestSha256,
          },
        },
        (adapter) => {
          stores = createStudioStores({ persistence: adapter })
          return stores.project
        },
      )
      if (!stores) throw Error('Missing real studio stores')
      let imports = 0,
        completed = 0
      const adapter: StudioPintaLibraryAdapter = {
        list: async () => [
          {
            id: f.input.id,
            name: f.input.name,
            role: 'tilemap',
            updatedAt: 1,
            thumbDataUrl: null,
            regionalWorld: true,
            imageSelection: { kind: 'unavailable', reason: 'regional-runtime-required' },
          },
        ],
        import: async (_id, options) => {
          expect(options?.image).toBeUndefined()
          imports++
          return { ok: true, asset: f.input }
        },
      }
      const view = render(
        <StrictMode>
          <StudioStoresContext.Provider value={stores}>
            <StudioRuntimeEnvironmentProvider
              value={{
                catalog: approved.catalog,
                registry: createStudioRuntimeRegistry([]),
                access: () => ({
                  releaseStatus: 'active',
                  hostOperations: [],
                  grantedCapabilities: [],
                  grantedExtensionIds: [],
                  curation: null,
                }),
                resolvePythonAnalysis: async () => {
                  throw Error('This import proof does not start a runtime')
                },
              }}
            >
              <StudioPintaLibraryProvider value={adapter}>
                <PintaImportDialog
                  onClose={() => {}}
                  onImported={() => {
                    completed++
                  }}
                />
              </StudioPintaLibraryProvider>
            </StudioRuntimeEnvironmentProvider>
          </StudioStoresContext.Provider>
        </StrictMode>,
      )
      try {
        fireEvent.click(await screen.findByRole('button', { name: 'Adicionar ao projeto' }))
        if (!supported) {
          await screen.findByRole('alert')
          expect(imports).toBe(0)
          expect(completed).toBe(0)
          expect(f.store.getState().project?.assets ?? []).toEqual([])
        } else {
          await waitFor(() => expect(completed).toBe(1))
          expect(imports).toBe(1)
          expect(screen.queryByRole('button', { name: 'Escolher imagem' })).toBeNull()
          const project = f.store.getState().project
          if (!project) throw Error('Missing imported project')
          expect(project.assets?.[0]?.dataUrl).toBe(f.material.dataUrl)
          await f.adapter.save(project)
          expect((await loadProjectSnapshotForCloud(f.id, f.storage))?.assets).toEqual(
            project.assets,
          )
          expect((await loadProjectSnapshotForCloud(f.id, f.sibling))?.assets ?? []).toEqual([])
        }
      } finally {
        view.unmount()
        f.release()
      }
    },
  )
}
