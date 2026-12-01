import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import type { StudioRuntimeSelection } from '@sistemazero/core/studio/project-environment'
import { createEmptyProject } from '../core/project'
import { gameTwoDManifest } from '../official-extensions/game-2d/manifest'
import { prepareLessonStudioStorage } from '../persistence/lessonStorage'
import { readLocalProjectForReplacement, replaceLocalProject } from '../persistence/local'
import type { StudioPersistenceAdapter } from '../persistence/types'
import { PGZERO_EXTENSION } from '../runtime/python/pgzero/contract'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { registerProjectPersistence } from '../state/projectOperations'
import { getProjectStorageScope } from '../state/projectStorageRuntime'
import {
  createLocalPersistenceAdapter,
  createProjectStore,
  type ProjectStoreApi,
} from '../state/projectStore'
import { regionalSceneMaterial } from './pintaRegionalMaterialFixture'

/** Actual migration, native persistence and store registration, shared by import and DOM proofs. */
export async function regionalImportFixture(
  options: {
    language: 'javascript' | 'python'
    kind: 'classic' | 'pro'
    lesson?: boolean
    extension?: { id: string; version: string }
    runtime?: StudioRuntimeSelection
  },
  storeFactory: (adapter: StudioPersistenceAdapter) => ProjectStoreApi = () => createProjectStore(),
) {
  const ownerId = crypto.randomUUID(),
    blockId = crypto.randomUUID()
  const lesson = options.lesson !== false
  const id = lesson ? lessonStudioProjectId(blockId, ownerId) : 'project-' + blockId
  const storage = lesson
    ? await prepareLessonStudioStorage({ ownerId, blockId })
    : { namespace: ownerId }
  const scope = getProjectStorageScope(storage.namespace),
    sibling = { namespace: storage.namespace + '-sibling' }
  let raw: unknown
  if (options.language === 'javascript') {
    raw = {
      ...createEmptyProject(id, 'Meu programa'),
      installedExtensions: [
        { id: gameTwoDManifest.id, version: gameTwoDManifest.version, installedAt: 1 },
      ],
    }
  } else {
    const python = documentFixture('python', options.kind)
    python.id = id
    python.assets = []
    delete python.coverAssetName
    python.installedExtensions = [{ ...(options.extension ?? PGZERO_EXTENSION), installedAt: 1 }]
    if (options.runtime) {
      if (python.programmingLanguage !== 'python') throw Error('Missing Python fixture')
      python.runtime = options.runtime
      python.python.dependencyLock.runtimeManifestSha256 = options.runtime.manifestSha256
    }
    raw = python
  }
  const initial = await prepareEditableStudioProject(raw)
  if (!initial) throw Error('Missing complete target')
  await replaceLocalProject(initial, storage)
  await replaceLocalProject({ ...initial, name: 'Outra criança' }, sibling)
  const opened = (await readLocalProjectForReplacement(id, storage)).project
  if (!opened) throw Error('Target did not reopen')
  const adapter = createLocalPersistenceAdapter(storage),
    store = storeFactory(adapter)
  store.getState().hydrateProject(opened)
  const release = registerProjectPersistence(store, adapter)
  const material = await regionalSceneMaterial()
  const input = { ...material, id: material.regional.sourceId }
  return {
    ownerId,
    blockId,
    id,
    storage,
    sibling,
    scope,
    initial,
    adapter,
    store,
    release,
    material,
    input,
  }
}
