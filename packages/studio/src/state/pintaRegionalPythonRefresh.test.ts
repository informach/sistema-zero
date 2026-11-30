import { afterAll, beforeAll, expect, test } from 'bun:test'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { getPersonalAssetsNamespace, setPersonalAssetsNamespace } from '../asset-library/personal'
import {
  PINTA_REGIONAL_PERSONAL_CAPTURE,
  savePersonalRegionalMap,
} from '../asset-library/personalRegional'
import { syncDrawingsIntoProjects } from '../asset-library/personalSync'
import { isPythonProject } from '../core/editableProject'
import { loadProjectSnapshotForCloud } from '../projects/importSnapshot'
import { PGZERO_EXTENSION } from '../runtime/python/pgzero/contract'
import { PYGAME_EXTENSION } from '../runtime/python/pygame/contract'
import { RAYLIB_2D_EXTENSION } from '../runtime/python/raylib/contract'
import { preparePythonExecutionSnapshot } from '../runtime/python/snapshot'
import {
  installPngImageBitmap,
  regionalSceneMaterial,
} from '../testing/pintaRegionalMaterialFixture'
import { regionalImportFixture } from '../testing/regionalImportFixture'
import { refreshPrivateRegionalProjectAsset } from './pintaRegionalProjectRefresh'
import { setProjectStorageNamespace } from './projectStorageRuntime'

const prior = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
let restoreBitmap = () => {}
beforeAll(() => {
  restoreBitmap = installPngImageBitmap()
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  restoreBitmap()
  setProjectStorageNamespace('')
  for (const [name, descriptor] of prior) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
  }
})
for (const kind of ['classic', 'pro'] as const)
  for (const extension of [PGZERO_EXTENSION, PYGAME_EXTENSION, RAYLIB_2D_EXTENSION])
    for (const opened of [false, true]) {
      test(
        'atualização regional no perfil comum: Python ' +
          kind +
          ' ' +
          extension.id +
          ' aberto=' +
          opened,
        async () => {
          const f = await regionalImportFixture({
            language: 'python',
            kind,
            lesson: false,
            extension,
          })
          try {
            expect(await f.store.getState().importRegionalPintaMaterial(f.input)).toBeNull()
            const imported = f.store.getState().project
            if (!imported || !isPythonProject(imported)) throw Error('Missing Python target')
            await f.adapter.save(imported)
            const before = await preparePythonExecutionSnapshot(imported)
            const material = await regionalSceneMaterial('#dd3322')
            if (!opened) f.store.setState({ project: null })
            setProjectStorageNamespace(f.sibling.namespace)
            expect(
              await refreshPrivateRegionalProjectAsset({
                scope: f.scope,
                projectId: f.id,
                assetId: imported.assets![0]!.id,
                capture: material,
                ...(opened ? { store: f.store } : {}),
              }),
            ).toBe(true)
            const reopened = await loadProjectSnapshotForCloud(f.id, f.storage)
            if (!reopened || !isPythonProject(reopened))
              throw Error('Missing reopened Python target')
            expect(reopened.assets?.[0]?.dataUrl).toBe(material.dataUrl)
            expect(reopened.assets?.[0]?.proPath).toBe(imported.assets?.[0]?.proPath)
            const next = await preparePythonExecutionSnapshot(reopened)
            expect(next.files.filter((file) => file.kind === 'source')).toEqual(
              before.files.filter((file) => file.kind === 'source'),
            )
            expect(next.revision).not.toBe(before.revision)
            if (opened) expect(f.store.getState().project?.assets).toEqual(reopened.assets)
            expect((await loadProjectSnapshotForCloud(f.id, f.sibling))?.assets ?? []).toEqual([])
          } finally {
            f.release()
          }
        },
      )
    }

test('edição concorrente durante atualização Python preserva código e PNG anterior', async () => {
  const f = await regionalImportFixture({ language: 'python', kind: 'classic', lesson: false })
  try {
    expect(await f.store.getState().importRegionalPintaMaterial(f.input)).toBeNull()
    const project = f.store.getState().project
    if (!project) throw Error('Missing target')
    await f.adapter.save(project)
    const capture = await regionalSceneMaterial('#22dd33')
    const pending = refreshPrivateRegionalProjectAsset({
      scope: f.scope,
      projectId: f.id,
      assetId: project.assets![0]!.id,
      capture,
      store: f.store,
    })
    expect(f.store.getState().setPythonFile('main.py', 'print("edição preservada")')).toBeNull()
    expect(await pending).toBe(false)
    const current = f.store.getState().project
    if (!current || !isPythonProject(current) || current.kind !== 'classic')
      throw Error('Missing current target')
    expect(current.files['main.py']).toBe('print("edição preservada")')
    expect(current.assets?.[0]?.dataUrl).toBe(project.assets?.[0]?.dataUrl)
    expect((await loadProjectSnapshotForCloud(f.id, f.storage))?.assets).toEqual(project.assets)
  } finally {
    f.release()
  }
})

test('a varredura pública do perfil atualiza o cenário regional Python e conserva o programa', async () => {
  const previousNamespace = getPersonalAssetsNamespace()
  const f = await regionalImportFixture({ language: 'python', kind: 'classic', lesson: false })
  try {
    expect(await f.store.getState().importRegionalPintaMaterial(f.input)).toBeNull()
    const project = f.store.getState().project
    if (!project) throw Error('Missing target')
    await f.adapter.save(project)
    setProjectStorageNamespace(f.scope.namespace)
    setPersonalAssetsNamespace(f.scope.namespace)
    const edited = await regionalSceneMaterial('#22dd33')
    expect(
      await savePersonalRegionalMap(
        {
          id: edited.regional.sourceId,
          name: edited.name,
          dataUrl: edited.dataUrl,
          width: edited.width,
          height: edited.height,
        },
        {
          namespace: f.scope.namespace,
          capability: PINTA_REGIONAL_PERSONAL_CAPTURE,
          expectedRevision: null,
        },
      ),
    ).toMatchObject({ ok: true })
    expect(await syncDrawingsIntoProjects(f.store)).toEqual({
      updatedInOpenProject: 1,
      updatedInOtherProjects: 0,
      failures: [],
    })
    const reopened = await loadProjectSnapshotForCloud(f.id, f.storage)
    expect(reopened?.assets?.[0]?.dataUrl).toBe(edited.dataUrl)
    expect(reopened?.files).toEqual(project.files)
    expect(f.store.getState().project?.assets).toEqual(reopened?.assets)
  } finally {
    setPersonalAssetsNamespace(previousNamespace)
    f.release()
  }
})
