import { afterAll, beforeAll, expect, test } from 'bun:test'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { createEmptyProject } from '../../studio/src/core/project'
import { replaceLocalProject } from '../../studio/src/persistence/local'
import {
  loadProjectSnapshotForCloud,
  loadProjectSummaryForCloud,
  validateCloudProjectSnapshot,
} from '../../studio/src/projects/importSnapshot'
import { setProjectStorageNamespace } from '../../studio/src/state/projectStorageRuntime'
import {
  diskFingerprint,
  keepRemoteAsOther,
  prepareStudioLessonDraft,
  resolveStudioConflict,
  type StudioDraftDeps,
  studioDraftProducer,
  swapOtherVersion,
} from '../src/components/studio/lesson-studio-draft'
import type { LessonDraftChannel, LessonDraftRemote } from '../src/lib/lesson-draft-cloud'

const originalDb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
const originalRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
beforeAll(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
afterAll(() => {
  setProjectStorageNamespace('')
  if (originalDb) Object.defineProperty(globalThis, 'indexedDB', originalDb)
  else Reflect.deleteProperty(globalThis, 'indexedDB')
  if (originalRange) Object.defineProperty(globalThis, 'IDBKeyRange', originalRange)
  else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
})
const studio: StudioDraftDeps['studio'] = {
  loadProjectSnapshotForCloud,
  loadProjectSummaryForCloud,
  validateCloudProjectSnapshot,
  replaceLocalProject,
}
const offlineChannel: LessonDraftChannel = {
  supported: true,
  mark: () => null,
  setMark: () => {
    throw Error('Não pode confirmar a conta offline')
  },
  peek: async () => {
    throw Error('Não pode consultar a conta offline')
  },
  enqueue: () => {},
  flush: async () => {},
  confirm: async () => {},
  getState: () => ({ status: 'idle', message: null }),
  subscribe: () => () => {},
}
async function fixture() {
  const suffix = crypto.randomUUID(),
    storage = { namespace: 'aula-a-' + suffix },
    sibling = { namespace: 'aula-b-' + suffix }
  const id = 'aula-' + suffix,
    backupId = id + '-outra'
  const a = createEmptyProject(id, 'Jogo da criança A'),
    b = createEmptyProject(id, 'Jogo da criança B'),
    fallback = createEmptyProject(id, 'Banco padrão')
  await replaceLocalProject(a, storage)
  await replaceLocalProject(b, sibling)
  await replaceLocalProject(fallback, { namespace: '' })
  const deps: StudioDraftDeps = {
    studio,
    storage,
    channel: offlineChannel,
    blockId: 'bloco',
    projectId: id,
    backupId,
    initialProject: a,
  }
  return { a, b, fallback, storage, sibling, deps, id, backupId }
}
function remote(project: ReturnType<typeof createEmptyProject>): LessonDraftRemote {
  return {
    revision: 7,
    syncedAt: Date.now(),
    serverNow: Date.now(),
    fingerprint: null,
    load: async () => structuredClone(project),
  }
}

test('produtor enfileirado conserva o banco capturado mesmo após trocar perfil e reutilizar o mesmo id', async () => {
  const f = await fixture()
  const producer = studioDraftProducer(f.deps)
  f.storage.namespace = f.sibling.namespace
  setProjectStorageNamespace(f.sibling.namespace)
  const result = await producer()
  expect(result.name).toBe(f.a.name)
  expect(result.document.id).toBe('bloco')
  expect((await loadProjectSnapshotForCloud(f.id, f.sibling))?.name).toBe(f.b.name)
  expect((await loadProjectSnapshotForCloud(f.id, { namespace: '' }))?.name).toBe(f.fallback.name)
})

test('recuperação offline, cópia da conta e troca de versões operam só no banco da abertura', async () => {
  const f = await fixture()
  setProjectStorageNamespace(f.sibling.namespace)
  expect(
    await prepareStudioLessonDraft({
      ...f.deps,
      offline: true,
      submission: null,
      readSubmission: async () => null,
    }),
  ).toEqual({ upload: true, other: false })
  const account = { ...f.a, name: 'Versão da conta' }
  await keepRemoteAsOther(f.deps, remote(account))
  expect((await loadProjectSnapshotForCloud(f.backupId, f.storage))?.name).toBe(account.name)
  expect(await loadProjectSnapshotForCloud(f.backupId, f.sibling)).toBeNull()
  expect(await loadProjectSnapshotForCloud(f.backupId, { namespace: '' })).toBeNull()
  expect((await swapOtherVersion(f.deps))?.name).toBe(account.name)
  expect((await loadProjectSnapshotForCloud(f.backupId, f.storage))?.name).toBe(f.a.name)
  expect((await loadProjectSnapshotForCloud(f.id, f.sibling))?.name).toBe(f.b.name)
  expect(await diskFingerprint(studio, f.id, f.storage)).not.toBeNull()
  const conflict = { ...account, name: 'Outro aparelho' }
  expect(await resolveStudioConflict(f.deps, remote(conflict), true)).toMatchObject({
    kept: true,
    opened: { name: conflict.name },
  })
  expect((await loadProjectSnapshotForCloud(f.id, f.storage))?.name).toBe(conflict.name)
  expect((await loadProjectSnapshotForCloud(f.backupId, f.storage))?.name).toBe(account.name)
  expect((await loadProjectSnapshotForCloud(f.id, { namespace: '' }))?.name).toBe(f.fallback.name)
})
