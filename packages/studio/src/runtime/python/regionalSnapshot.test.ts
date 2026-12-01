import { expect, test } from 'bun:test'
import { decodeProjectAsset } from '../../core/assetBinary'
import { isPythonProject } from '../../core/editableProject'
import { PRIVATE_REGIONAL_PROJECT } from '../../core/pintaRegionalReference'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import { documentFixture } from '../../state/fixtures/projectDocuments'
import { getProjectStorageScope } from '../../state/projectStorageRuntime'
import { regionalSceneMaterial } from '../../testing/pintaRegionalMaterialFixture'
import { PGZERO_EXTENSION } from './pgzero/contract'
import {
  preparePythonExecutionSnapshot,
  preparePythonProExecutionSnapshot,
  requiresAdmittedPythonPintaScenes,
} from './snapshot'

for (const kind of ['classic', 'pro'] as const) {
  test('snapshot regional portátil: ' + kind + ' sem banco local ou alocação gráfica', async () => {
    const material = { ...(await regionalSceneMaterial()), proPath: 'images/vila.png' }
    const raw = {
      ...documentFixture('python', kind),
      installedExtensions: [{ ...PGZERO_EXTENSION, installedAt: 1 }],
      assets: [material],
      coverAssetName: material.name,
    }
    const project = await prepareEditableStudioProject(raw)
    if (!project || !isPythonProject(project)) throw Error('Python fixture')
    const prior = ['indexedDB', 'createImageBitmap'].map(
      (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
    )
    for (const [name] of prior)
      Object.defineProperty(globalThis, name, {
        configurable: true,
        get() {
          throw Error('Snapshot cannot allocate ' + name)
        },
      })
    try {
      const before = JSON.stringify(project)
      const pending = preparePythonExecutionSnapshot(project)
      project.assets![0]!.name = 'edição posterior'
      const snapshot = await pending
      const expected = await preparePythonExecutionSnapshot(JSON.parse(before))
      expect(snapshot).toEqual(expected)
      expect(requiresAdmittedPythonPintaScenes(snapshot)).toBe(true)
      expect(snapshot.files.find((file) => file.path === material.proPath)?.bytes).toEqual(
        decodeProjectAsset(material.dataUrl).bytes,
      )
      if (kind === 'pro')
        expect(await preparePythonProExecutionSnapshot(JSON.parse(before))).toEqual(expected)
      await expect(
        preparePythonExecutionSnapshot(JSON.parse(before), { signal: AbortSignal.abort() }),
      ).rejects.toThrow()
      await expect(
        preparePythonExecutionSnapshot({
          ...JSON.parse(before),
          assets: [{ ...material, regional: { ...material.regional, sha256: '0'.repeat(64) } }],
        }),
      ).rejects.toThrow()
    } finally {
      for (const [name, descriptor] of prior) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor)
        else Reflect.deleteProperty(globalThis, name)
      }
    }
  })
}

test('snapshot portátil não aceita identidade de armazenamento forjada quando fornecida', async () => {
  const material = { ...(await regionalSceneMaterial()), proPath: 'images/vila.png' }
  const raw = {
    ...documentFixture('python', 'classic'),
    assets: [material],
    coverAssetName: material.name,
  }
  const scope = getProjectStorageScope('regional-snapshot-owner')
  await expect(
    preparePythonExecutionSnapshot(raw, {
      [PRIVATE_REGIONAL_PROJECT]: { ...scope, identity: 'another-profile' },
    }),
  ).rejects.toThrow('O original foi preservado')
})
