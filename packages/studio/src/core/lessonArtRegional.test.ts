import { afterAll, beforeAll, expect, test } from 'bun:test'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { gameTwoDManifest } from '../official-extensions/game-2d/manifest'
import { readLocalProjectForReplacement, replaceLocalProject } from '../persistence/local'
import { prepareJavaScriptRegionalMaterials } from '../runtime/javascript/pintaRegionalMaterials'
import { PGZERO_EXTENSION } from '../runtime/python/pgzero/contract'
import { PYGAME_EXTENSION } from '../runtime/python/pygame/contract'
import { RAYLIB_2D_EXTENSION } from '../runtime/python/raylib/contract'
import {
  preparePythonExecutionSnapshot,
  requiresAdmittedPythonPintaScenes,
} from '../runtime/python/snapshot'
import { convertClassicToProTree } from '../state/convertToPro'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { getProjectStorageScope, regionalProjectReadOptions } from '../state/projectStorageRuntime'
import {
  installPngImageBitmap,
  regionalSceneMaterial,
} from '../testing/pintaRegionalMaterialFixture'
import { decodeProjectAsset } from './assetBinary'
import { isPythonProject } from './editableProject'
import { type LessonArtSlot, prepareLessonArt } from './lessonArt'
import { createEmptyProject } from './project'

const priorDb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
const priorRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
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
async function original(
  language: 'javascript' | 'python',
  kind: 'classic' | 'pro',
  id: string,
  extension: { id: string; version: string } = PGZERO_EXTENSION,
) {
  if (language === 'javascript') {
    const classic = {
      ...createEmptyProject(id, 'Minha atividade'),
      installedExtensions: [
        { id: gameTwoDManifest.id, version: gameTwoDManifest.version, installedAt: 1 },
      ],
    }
    const raw =
      kind === 'classic'
        ? classic
        : {
            ...classic,
            kind: 'pro' as const,
            mode: 'code' as const,
            tree: await convertClassicToProTree(classic),
            proMeta: {
              templateId: 'vanilla-vite',
              devScript: 'dev',
              origin: { projectId: id, revision: 0 },
            },
          }
    const admitted = await prepareEditableStudioProject(raw)
    if (!admitted) throw Error('Missing JS project')
    return admitted
  }
  const raw = documentFixture('python', kind)
  raw.id = id
  raw.assets = []
  delete raw.coverAssetName
  raw.installedExtensions = [{ ...extension, installedAt: 1 }]
  const admitted = await prepareEditableStudioProject(raw)
  if (!admitted) throw Error('Missing Python project')
  return admitted
}
const environments = [
  { language: 'javascript' as const, extension: PGZERO_EXTENSION, label: 'JavaScript' },
  ...[PGZERO_EXTENSION, PYGAME_EXTENSION, RAYLIB_2D_EXTENSION].map((extension) => ({
    language: 'python' as const,
    extension,
    label: extension.id,
  })),
]
for (const environment of environments)
  for (const kind of ['classic', 'pro'] as const) {
    test('arte regional da aula: ' + environment.label + ' ' + kind, async () => {
      const ownerId = crypto.randomUUID(),
        blockId = crypto.randomUUID(),
        id = lessonStudioProjectId(blockId, ownerId)
      const namespace = 'lesson-' + ownerId,
        scope = getProjectStorageScope(namespace),
        controller = new AbortController()
      const project = await original(environment.language, kind, id, environment.extension)
      const before = structuredClone(project),
        material = await regionalSceneMaterial()
      const slot: LessonArtSlot = {
        name: 'minha-vila',
        mode: 'add',
        replaces: null,
        image: {
          dataUrl: material.dataUrl,
          width: material.width,
          height: material.height,
          regional: material.regional,
        },
      }
      const options = { namespace, signal: controller.signal }
      const result = await prepareLessonArt(project, [slot], options)
      expect(result.failed).toBe(false)
      expect(result.project.id).toBe(id)
      expect(result.project.files).toEqual(project.files)
      expect(result.project.tree).toEqual(project.tree)
      const asset = result.project.assets?.[0]
      expect(asset).toMatchObject({
        id: 'lesson-art-minha-vila',
        source: 'lesson-art',
        dataUrl: material.dataUrl,
        regional: material.regional,
      })
      expect(asset?.libId).toBeUndefined()
      expect(asset?.libOrigin).toBeUndefined()
      expect((await prepareLessonArt(result.project, [slot], options)).project).toBe(result.project)
      await replaceLocalProject(result.project, { namespace })
      const reopened = (await readLocalProjectForReplacement(id, { namespace })).project
      expect(reopened?.assets).toEqual(result.project.assets)
      if (!reopened) throw Error('Project did not reopen')
      if (isPythonProject(reopened)) {
        const snapshot = await preparePythonExecutionSnapshot(
          reopened,
          regionalProjectReadOptions(scope),
        )
        expect(requiresAdmittedPythonPintaScenes(snapshot)).toBe(true)
        expect(snapshot.files.find((file) => file.path === asset?.proPath)?.bytes).toEqual(
          decodeProjectAsset(material.dataUrl).bytes,
        )
      } else {
        const runtime = await prepareJavaScriptRegionalMaterials(
          reopened.assets,
          reopened.installedExtensions,
          scope,
        )
        expect(runtime?.worlds).toHaveLength(1)
        expect(runtime?.script).toContain('_pintaRegionFactory')
      }
      expect(project).toEqual(before)
    })
  }

test('arte regional sem perfil conferido, com PNG adulterado ou abertura encerrada conserva o projeto', async () => {
  const project = await original('javascript', 'classic', 'atividade-negativa'),
    material = await regionalSceneMaterial()
  const slot: LessonArtSlot = {
    name: 'minha-vila',
    mode: 'add',
    replaces: null,
    image: {
      dataUrl: material.dataUrl,
      width: material.width,
      height: material.height,
      regional: material.regional,
    },
  }
  const before = structuredClone(project)
  expect(await prepareLessonArt(project, [slot])).toEqual({ project, failed: true })
  const damaged = {
    ...slot,
    image: { ...slot.image!, regional: { ...material.regional, sha256: 'f'.repeat(64) } },
  }
  const options = { namespace: 'lesson-negative', signal: new AbortController().signal }
  expect(await prepareLessonArt(project, [damaged], options)).toEqual({ project, failed: true })
  const controller = new AbortController()
  const pending = prepareLessonArt(project, [slot], { ...options, signal: controller.signal })
  controller.abort(new DOMException('A abertura mudou.', 'AbortError'))
  await expect(pending).rejects.toThrow('A abertura mudou.')
  expect(project).toEqual(before)
})

test('origem de aula não aceita uma associação escondida à biblioteca pessoal', async () => {
  const project = await original('javascript', 'classic', 'atividade-origem'),
    material = await regionalSceneMaterial()
  await expect(
    prepareEditableStudioProject({ ...project, assets: [{ ...material, source: 'lesson-art' }] }),
  ).rejects.toThrow()
})
