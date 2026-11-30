import { afterAll, beforeAll, expect, test } from 'bun:test'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { createEmptyProject } from '../../studio/src/core/project'
import { readLocalProjectForReplacement, replaceLocalProject } from '../../studio/src/persistence/local'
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
  readLocalProjectForReplacement,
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

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
for (const present of [true, false]) {
  test('resposta antiga da conta não substitui uma edição ou criação concorrente: ' + present, async () => {
    const f = await fixture()
    const id = present ? f.id : f.id + '-novo'
    const cloud = { ...f.a, id, name: 'Resposta atrasada', updatedAt: Date.now() + 100000 }
    const started = deferred<void>(), download = deferred<unknown>()
    let acknowledged = false
    const account = { ...remote(cloud), syncedAt: Date.now() + 100000, load: async () => { started.resolve(); return download.promise } }
    const operation = prepareStudioLessonDraft({ ...f.deps, projectId: id, submission: null, readSubmission: async () => null, channel: { ...offlineChannel, mark: () => null, peek: async () => account, setMark: () => { acknowledged = true } } })
    const result = operation.then(() => null, error => error)
    await started.promise
    await replaceLocalProject({ ...f.a, id, name: 'Edição mais recente' }, f.storage)
    download.resolve(cloud)
    expect((await result)?.name).toBe('ProjectWriteConflict')
    expect((await loadProjectSnapshotForCloud(id, f.storage))?.name).toBe('Edição mais recente')
    expect(acknowledged).toBe(false)
  })
}

test('abertura encerrada durante download não grava nem confirma revisão da conta', async () => {
  const f = await fixture(), controller = new AbortController()
  const started = deferred<void>(), download = deferred<unknown>()
  let acknowledged = false
  const cloud = { ...f.a, name: 'Resposta da abertura encerrada', updatedAt: Date.now() + 100000 }
  const operation = prepareStudioLessonDraft({ ...f.deps, signal: controller.signal, submission: null, readSubmission: async () => null, channel: { ...offlineChannel, mark: () => null, peek: async () => ({ ...remote(cloud), syncedAt: Date.now() + 100000, load: async () => { started.resolve(); return download.promise } }), setMark: () => { acknowledged = true } } })
  const result = operation.then(() => null, error => error)
  await started.promise
  controller.abort()
  download.resolve(cloud)
  expect((await result)?.name).toBe('AbortError')
  expect((await loadProjectSnapshotForCloud(f.id, f.storage))?.name).toBe(f.a.name)
  expect(await loadProjectSnapshotForCloud(f.backupId, f.storage)).toBeNull()
  expect(acknowledged).toBe(false)
})

test('precondição de reposição pertence ao banco e a confirmação não autoriza desfazer uma revisão posterior', async () => {
  const f = await fixture()
  const observed = await readLocalProjectForReplacement(f.id, f.storage)
  await expect(replaceLocalProject({ ...f.a, name: 'Banco errado' }, { ...f.sibling, expected: observed.baseline })).rejects.toMatchObject({ name: 'ProjectWriteConflict' })
  const committed = await replaceLocalProject({ ...f.a, name: 'Minha troca' }, { ...f.storage, expected: observed.baseline })
  expect(committed.token).not.toBe(observed.baseline.token)
  expect((await readLocalProjectForReplacement(f.id, f.storage)).baseline).toEqual(committed)
  await replaceLocalProject({ ...f.a, name: 'Outra aba depois da troca' }, f.storage)
  await expect(replaceLocalProject(f.a, { ...f.storage, expected: committed })).rejects.toMatchObject({ name: 'ProjectWriteConflict' })
  expect((await loadProjectSnapshotForCloud(f.id, f.storage))?.name).toBe('Outra aba depois da troca')
  expect((await loadProjectSnapshotForCloud(f.id, f.sibling))?.name).toBe(f.b.name)
})
