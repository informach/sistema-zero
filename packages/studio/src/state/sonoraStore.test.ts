import { expect, test } from 'bun:test'
import { IDBFactory } from 'fake-indexeddb'
import { createEmptyProject } from '#core'
import { documentFixture } from './fixtures/projectDocuments'
import { persistProject } from './persistence'
import { captureProjectStorageScope, setProjectStorageNamespace } from './projectStorageRuntime'
import { createProjectStore, loadSanitizedProjectById } from './projectStore'
import { refinePythonProjectDocument } from './pythonProjectValidation'

// Dois WAVs de teste, com um único quadro estéreo.
function som(n: number) {
  const wav = Buffer.from(
    '524946462800000057415645666d7420100000000100020044ac000010b1020004001000646174610400000000000000',
    'hex',
  )
  wav[44] = n
  return `data:audio/wav;base64,${wav.toString('base64')}`
}
for (const kind of ['classic', 'pro'] as const)
  test(`Sonora em ${kind} conserva o som e o nome ao atualizar e reabrir`, async () => {
    const previous = captureProjectStorageScope()
    const indexed = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
    Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
    setProjectStorageNamespace(`sonora-${crypto.randomUUID()}`)
    try {
      const store = createProjectStore()
      if (kind === 'pro') {
        const raw = documentFixture('python', kind)
        raw.assets = []
        store.getState().hydrateProject(await refinePythonProjectDocument(raw))
      } else store.getState().hydrateProject(createEmptyProject('jogo', 'Jogo de sons'))
      const input = {
        name: 'pulo',
        kind: 'audio' as const,
        source: 'library' as const,
        libId: 'sonora:teste:1',
        dataUrl: som(1),
      }
      expect(store.getState().addAsset(input)).toBeNull()
      const first = store.getState().project?.assets?.[0]
      if (!first) throw Error('Som ausente')
      expect(first?.kind).toBe('audio')
      expect(store.getState().addAsset({ ...input, dataUrl: 'invalido' })).toBeTruthy()
      expect(store.getState().addAsset({ ...input, name: 'outro', dataUrl: som(2) })).toBeNull()
      const project = store.getState().project
      if (!project) throw Error('Projeto ausente')
      expect(project.assets).toEqual([{ ...first, dataUrl: som(2) }])
      await persistProject(project)
      expect((await loadSanitizedProjectById(project.id))?.assets).toEqual(project.assets)
    } finally {
      setProjectStorageNamespace(previous.namespace)
      if (indexed) Object.defineProperty(globalThis, 'indexedDB', indexed)
      else Reflect.deleteProperty(globalThis, 'indexedDB')
    }
  })
