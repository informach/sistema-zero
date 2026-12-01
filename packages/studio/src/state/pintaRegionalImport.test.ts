import { afterAll, beforeAll, expect, test } from 'bun:test'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { isPythonProject } from '../core/editableProject'
import { loadProjectSnapshotForCloud } from '../projects/importSnapshot'
import { PYGAME_EXTENSION } from '../runtime/python/pygame/contract'
import { RAYLIB_2D_EXTENSION } from '../runtime/python/raylib/contract'
import {
  preparePythonExecutionSnapshot,
  requiresAdmittedPythonPintaScenes,
} from '../runtime/python/snapshot'
import { installPngImageBitmap } from '../testing/pintaRegionalMaterialFixture'
import { regionalImportFixture } from '../testing/regionalImportFixture'
import { regionalProjectReadOptions, setProjectStorageNamespace } from './projectStorageRuntime'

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
  setProjectStorageNamespace('')
  if (priorDb) Object.defineProperty(globalThis, 'indexedDB', priorDb)
  else Reflect.deleteProperty(globalThis, 'indexedDB')
  if (priorRange) Object.defineProperty(globalThis, 'IDBKeyRange', priorRange)
  else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
})
const targets = [
  { language: 'javascript' as const, kind: 'classic' as const },
  { language: 'python' as const, kind: 'classic' as const },
  { language: 'python' as const, kind: 'pro' as const },
  {
    language: 'python' as const,
    kind: 'classic' as const,
    lesson: false,
    extension: RAYLIB_2D_EXTENSION,
  },
  { language: 'python' as const, kind: 'pro' as const, lesson: false, extension: PYGAME_EXTENSION },
]
for (const target of targets) {
  test(
    'importação regional pessoal: ' +
      target.language +
      ' ' +
      target.kind +
      ' ' +
      (target.extension?.id ?? 'aula'),
    async () => {
      const f = await regionalImportFixture(target)
      try {
        setProjectStorageNamespace(f.sibling.namespace)
        const before = structuredClone(f.store.getState().project)
        expect(await f.store.getState().importRegionalPintaMaterial(f.input)).toBeNull()
        const imported = f.store.getState().project
        if (!imported) throw Error('Missing imported target')
        expect(imported.files).toEqual(before?.files)
        expect(imported.tree).toEqual(before?.tree)
        expect(imported.assets?.[0]).toMatchObject({
          source: 'library',
          libOrigin: 'pinta',
          libId: 'personal:' + f.input.id,
          dataUrl: f.material.dataUrl,
          regional: f.material.regional,
        })
        await f.adapter.save(imported)
        const reopened = await loadProjectSnapshotForCloud(f.id, f.storage)
        expect(reopened?.assets).toEqual(imported.assets)
        expect((await loadProjectSnapshotForCloud(f.id, f.sibling))?.name).toBe('Outra criança')
        expect((await loadProjectSnapshotForCloud(f.id, f.sibling))?.assets ?? []).toEqual([])
        if (reopened && isPythonProject(reopened)) {
          const snapshot = await preparePythonExecutionSnapshot(
            reopened,
            regionalProjectReadOptions(f.scope),
          )
          expect(requiresAdmittedPythonPintaScenes(snapshot)).toBe(true)
          expect(snapshot.files.some((file) => file.path === reopened.assets?.[0]?.proPath)).toBe(
            true,
          )
        }
      } finally {
        f.release()
      }
    },
  )
}

test('edição feita durante a importação regional não é substituída pelo candidato antigo', async () => {
  const f = await regionalImportFixture({ language: 'python', kind: 'classic' })
  try {
    const pending = f.store.getState().importRegionalPintaMaterial(f.input)
    expect(
      f.store.getState().setPythonFile('main.py', 'print("edição durante importação")'),
    ).toBeNull()
    expect(await pending).toContain('projeto ou perfil mudou')
    const edited = f.store.getState().project
    if (!edited || !isPythonProject(edited) || edited.kind !== 'classic')
      throw Error('Missing edited Python target')
    expect(edited.files['main.py']).toBe('print("edição durante importação")')
    expect(f.store.getState().project?.assets ?? []).toEqual([])
    expect((await loadProjectSnapshotForCloud(f.id, f.storage))?.assets ?? []).toEqual([])
  } finally {
    f.release()
  }
})
