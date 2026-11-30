import { afterAll, beforeAll, expect, test } from 'bun:test'
import { sha256Hex } from '@sistemazero/core/creations'
import { STUDIO_SEALED_STORAGE_PROTOCOL } from '@sistemazero/core/creations/studio-sealed-storage'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import {
  buildStudioCloudSnapshot,
  resolveStudioCloudDocument,
} from '../../../member-shell/src/lib/studio-cloud'
import { PGZERO_EXTENSION } from '../runtime/python/pgzero/contract'
import { preparePythonExecutionSnapshot } from '../runtime/python/snapshot'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { getProjectStorageScope, setProjectStorageNamespace } from '../state/projectStorageRuntime'
import { loadSanitizedProjectById } from '../state/projectStore'
import { regionalSceneMaterial } from '../testing/pintaRegionalMaterialFixture'
import {
  importProjectSnapshot,
  restoreProjectFromCloud,
  validateCloudProjectSnapshot,
} from './importSnapshot'

const prior = ['indexedDB', 'IDBKeyRange'].map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
)
beforeAll(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  setProjectStorageNamespace('')
  for (const [name, descriptor] of prior) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
  }
})
for (const kind of ['classic', 'pro'] as const) {
  test(
    'Python regional ' + kind + ' reabre da conta sem cópia local e permite cópia própria',
    async () => {
      const material = { ...(await regionalSceneMaterial()), proPath: 'images/vila.png' }
      const project = await prepareEditableStudioProject({
        ...documentFixture('python', kind),
        assets: [material],
        installedExtensions: [{ ...PGZERO_EXTENSION, installedAt: 1 }],
        coverAssetName: material.name,
      })
      if (!project || project.programmingLanguage !== 'python') throw Error('Python fixture')
      const expected = await preparePythonExecutionSnapshot(project)
      const snapshot = await buildStudioCloudSnapshot(project)
      const manifest = JSON.parse(snapshot.json)
      expect(manifest.requirements).toMatchObject({
        programmingLanguage: 'python',
        materials: 'pinta-region-5',
      })
      const parts = new Map<string, string>()
      for (const part of snapshot.parts ?? []) parts.set(part.hash, await part.text())
      const namespace = 'remote-python-' + crypto.randomUUID()
      const sibling = getProjectStorageScope('sibling-python-' + crypto.randomUUID())
      setProjectStorageNamespace(sibling.namespace)
      expect(
        await loadSanitizedProjectById(project.id, getProjectStorageScope(namespace)),
      ).toBeNull()
      const raw = await resolveStudioCloudDocument(
        {
          json: snapshot.json,
          summary: {
            itemId: project.id,
            name: project.name,
            kind: project.kind,
            formatVersion: project.formatVersion,
            itemUpdatedAt: project.updatedAt,
            revision: 1,
            bytes: 1,
            thumb: null,
            syncedAt: 1,
          },
          parts: [...parts].map(([hash]) => ({ hash, bytes: 1 })),
          fetchPart: async (hash) => {
            const value = parts.get(hash)
            if (!value) throw Error('Missing part')
            return value
          },
          studioSealReceipt: {
            protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
            nonce: crypto.randomUUID(),
            requirements: manifest.requirements,
            jsonSha256: await sha256Hex(snapshot.json),
            gzipSha256: 'a'.repeat(64),
            manifestBytes: 1,
          },
        },
        [],
      )
      const validated = await validateCloudProjectSnapshot(raw, { expectedId: project.id })
      const restored = await restoreProjectFromCloud(validated.project, {
        namespace,
        expectedId: project.id,
      })
      expect(restored.warnings).toEqual([])
      const reopened = await loadSanitizedProjectById(project.id, getProjectStorageScope(namespace))
      expect(await preparePythonExecutionSnapshot(reopened)).toEqual(expected)
      expect(await loadSanitizedProjectById(project.id, sibling)).toBeNull()
      const copied = await importProjectSnapshot(reopened, { namespace, silent: true })
      expect(copied.project.id).not.toBe(project.id)
      expect(copied.project.assets).toEqual(reopened?.assets)
      const copy = await loadSanitizedProjectById(
        copied.project.id,
        getProjectStorageScope(namespace),
      )
      const copySnapshot = await preparePythonExecutionSnapshot(copy)
      expect(copySnapshot.files).toEqual(expected.files)
      expect(copySnapshot.revision).toBe(expected.revision)
    },
  )
}
