import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import type { EngineId } from '@sistemazero/core/multiplayer'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { isPythonProject } from '../core/editableProject'
import { multiplayerProjectStatus } from '../core/multiplayerProject'
import { MULTIPLAYER_ENGINE_VERSIONS } from '../examples/multiplayer/engineVersions'
import { prepareEditableStudioProject } from './editableProjectValidation'
import { multiplayerProjectFixture } from './fixtures/multiplayerProjects'
import { persistProject } from './persistence'
import { captureProjectStorageScope, setProjectStorageNamespace } from './projectStorageRuntime'
import { createProjectStore, loadSanitizedProjectById } from './projectStore'

/**
 * MP-31: a troca de motor do Multiplayer pelo store real (IndexedDB, salvar e reabrir, arquivo
 * levado para outro projeto): o registro acompanha o motor que a loja pôs e volta sem perda.
 */
type Fixture = Awaited<ReturnType<typeof multiplayerProjectFixture>>
let javascript: Fixture
let python: Fixture
const originals = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
const previousNamespace = captureProjectStorageScope().namespace

beforeAll(async () => {
  javascript = await multiplayerProjectFixture('javascript', 'classic')
  python = await multiplayerProjectFixture('python', 'classic')
})
beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true })
  setProjectStorageNamespace(`mp31-motor-${crypto.randomUUID()}`)
})
/**
 * Cada store aberto registra o projeto como aberto nesta página (`isProjectOpenAnywhere`): sem
 * fechar, o próximo arquivo de teste com o mesmo projeto teria o restauro da nuvem recusado.
 */
const stores: ReturnType<typeof createProjectStore>[] = []
function openStore(): ReturnType<typeof createProjectStore> {
  const store = createProjectStore()
  stores.push(store)
  return store
}
afterEach(() => {
  for (const store of stores.splice(0)) store.getState().unloadProject()
  setProjectStorageNamespace(previousNamespace)
})
afterAll(() => {
  for (const [name, descriptor] of originals)
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
})

/** A versão de cada motor no catálogo oficial de agora. */
const versionOf = (id: string) => MULTIPLAYER_ENGINE_VERSIONS[id as EngineId]

/** A loja troca o motor como o painel de extensões: o Multiplayer fica. */
async function replaceEngine(
  store: ReturnType<typeof createProjectStore>,
  from: string,
  to: string,
): Promise<void> {
  const project = store.getState().project!
  const extensions = project.installedExtensions.map((entry) =>
    entry.id === from ? { id: to, version: versionOf(to), installedAt: Date.now() } : entry,
  )
  if (isPythonProject(project)) {
    expect(await store.getState().applyPythonExtensions(project, extensions)).toBeNull()
    return
  }
  store.getState().applyProjectState({ installedExtensions: extensions })
}

describe('o registro acompanha o motor que a loja pôs', () => {
  for (const [language, from, to] of [
    ['javascript', 'game-2d', 'game-2d-advanced'],
    ['python', 'python-pygame', 'python-turtle'],
  ] as const)
    test(`${language}: troca, salva, reabre, leva no arquivo e volta sem perda`, async () => {
      const fixture = language === 'python' ? python : javascript
      const { record, document } = fixture
      const store = openStore()
      store.getState().hydrateProject((await prepareEditableStudioProject(document))!)
      const source = JSON.stringify(store.getState().project!.files)

      await replaceEngine(store, from, to)
      expect(multiplayerProjectStatus(store.getState().project!)).toBe('engine-changed')
      expect(await store.getState().switchMultiplayerEngine()).toBeNull()
      const switched = store.getState().project!
      expect(switched.multiplayer?.version).toBe(2)
      expect(switched.multiplayer?.engine.engineId).toBe(to)
      expect(multiplayerProjectStatus(switched)).toBe('server-check-required')
      expect(store.getState().isDirty).toBe(true)
      // O código da criança não muda com a troca do registro.
      expect(JSON.stringify(switched.files)).toBe(source)

      await persistProject(switched)
      const saved = (await loadSanitizedProjectById(switched.id))!
      expect(saved.multiplayer).toEqual(switched.multiplayer!)

      // O arquivo levado para outro projeto mantém a troca (id novo, mesmo registro).
      const { project: copy } = await store
        .getState()
        .importProjectFromJSON(JSON.parse(JSON.stringify(saved)))
      expect(copy.id).not.toBe(switched.id)
      expect(copy.multiplayer).toEqual(switched.multiplayer!)

      store.getState().hydrateProject(saved)
      await replaceEngine(store, to, from)
      expect(await store.getState().switchMultiplayerEngine()).toBeNull()
      expect(JSON.stringify(store.getState().project!.multiplayer)).toBe(JSON.stringify(record))
      expect(multiplayerProjectStatus(store.getState().project!)).toBe('server-check-required')
    })

  test('a recusa devolve a frase e não muda nada; quem só observa não troca', async () => {
    const store = openStore()
    store.getState().hydrateProject((await prepareEditableStudioProject(javascript.document))!)
    await replaceEngine(store, 'game-2d', 'game-3d')
    const before = store.getState().project
    const refusal = await store.getState().switchMultiplayerEngine()
    expect(refusal).toContain('Jogo 2D ou Jogo 2D Avançado')
    expect(store.getState().project).toBe(before)

    await replaceEngine(store, 'game-3d', 'game-2d-advanced')
    store.getState().setEditingAccess('observer')
    const observed = store.getState().project
    expect(await store.getState().switchMultiplayerEngine()).not.toBeNull()
    expect(store.getState().project).toBe(observed)
  })
})
