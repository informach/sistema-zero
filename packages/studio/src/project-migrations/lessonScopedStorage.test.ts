import { beforeEach, expect, test } from 'bun:test'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import type { EditableStudioProject } from '../core/editableProject'
import { createEmptyProject } from '../core/project'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { readAllKeys, readValue, readValues, writeInOneTransaction } from '../state/idbTransaction'
import { loadProjectById, persistProject } from '../state/persistence'
import type { RecoveryWrite } from '../state/projectStorageCoordinator'
import {
  projectBackupKey,
  projectFilesKey,
  projectHeadKey,
  projectMetaKey,
} from '../state/projectStorageKeys'
import { projectStorageEntries } from '../state/projectStorageRecords'
import { advanceLocalRevision, isLocalHead } from '../state/projectStorageRevision'
import type { ProjectStorageScope } from '../state/projectStorageRuntime'
import { createProjectStorageScope, gameStorageKey } from '../state/projectStorageRuntime'
import {
  listProHistory,
  proHistoryIndexKey,
  readProHistoryTree,
  recordProHistoryVersion,
} from '../state/proProjectHistory'
import { stageSynchronousExitJournal } from '../state/synchronousExitJournal'
import {
  LessonStudioStorageConflict,
  lessonStudioStorageNamespace,
  migrateLessonStudioStorage,
} from './lessonScopedStorage'
import { listLocalProjectBackups, readLocalProjectBackup } from './localBackups'

beforeEach(() => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() })
  Object.defineProperty(globalThis, 'IDBKeyRange', { configurable: true, value: IDBKeyRange })
})
async function fixture(projectFor?: (id: string) => Promise<EditableStudioProject>) {
  const ownerId = crypto.randomUUID(),
    blockId = crypto.randomUUID()
  const source = createProjectStorageScope(''),
    target = createProjectStorageScope(lessonStudioStorageNamespace(ownerId))
  const id = lessonStudioProjectId(blockId, ownerId),
    otherId = id + '-outra'
  const project = projectFor ? await projectFor(id) : createEmptyProject(id, 'Meu jogo'),
    other = projectFor ? await projectFor(otherId) : createEmptyProject(otherId, 'Outra versão')
  await persistProject(project, {}, source)
  await persistProject(other, {}, source)
  const game = { moedas: '17', casa: 'azul' }
  await writeInOneTransaction(source.store, { puts: [[gameStorageKey(id), game]] })
  return { ownerId, blockId, source, target, id, otherId, project, other, game }
}

test('move projeto, outra versão e progresso, preserva recuperação e reabre no banco do perfil', async () => {
  const f = await fixture()
  const before = await prepareEditableStudioProject(await loadProjectById(f.id, f.source))
  expect(await migrateLessonStudioStorage(f)).toEqual({ namespace: f.target.namespace })
  const reopened = await prepareEditableStudioProject(await loadProjectById(f.id, f.target))
  expect(reopened?.name).toBe(f.project.name)
  expect(reopened?.files).toEqual(before?.files)
  expect((await loadProjectById(f.otherId, f.target))?.name).toBe(f.other.name)
  expect(await readValue(f.target.store, gameStorageKey(f.id))).toEqual(f.game)
  expect(await readValue(f.source.store, projectMetaKey(f.id))).toBeUndefined()
  expect(await readValue(f.source.store, projectFilesKey(f.id))).toBeUndefined()
  expect(await readValue(f.source.store, projectHeadKey(f.id))).toMatchObject({
    kind: 'lesson-scope-forward',
    ownerId: f.ownerId,
  })
  const backups = (await readAllKeys(f.source.store)).filter(
    (key) => typeof key === 'string' && key.startsWith(projectBackupKey(f.id, '')),
  )
  expect(backups).toHaveLength(1)
  expect(await readValue(f.source.store, backups[0]!)).toMatchObject({
    version: 2,
    sourceId: f.id,
    records: { [gameStorageKey(f.id)]: f.game },
  })
  if (!reopened) throw Error('Missing migrated work')
  const edited = { ...reopened, name: 'Continuei no novo banco' }
  await persistProject({ ...reopened, name: edited.name }, {}, f.target)
  expect(await migrateLessonStudioStorage(f)).toEqual({ namespace: f.target.namespace })
  expect((await loadProjectById(f.id, f.target))?.name).toBe(edited.name)
})

test('destino ocupado e perfil diferente não autorizam trocar nenhum projeto', async () => {
  const f = await fixture()
  await persistProject(createEmptyProject(f.id, 'Já estava aqui'), {}, f.target)
  await expect(migrateLessonStudioStorage(f)).rejects.toThrow()
  expect((await loadProjectById(f.id, f.source))?.name).toBe(f.project.name)
  expect((await loadProjectById(f.id, f.target))?.name).toBe('Já estava aqui')
  const stranger = createProjectStorageScope(lessonStudioStorageNamespace(crypto.randomUUID()))
  await expect(migrateLessonStudioStorage({ ...f, target: stranger })).rejects.toThrow()
  expect(await loadProjectById(f.id, stranger)).toBeNull()
})

test('documento futuro e cancelamento mantêm a origem inteira e o destino vazio', async () => {
  const f = await fixture()
  const meta = await readValue(f.source.store, projectMetaKey(f.id))
  if (!meta || typeof meta !== 'object') throw Error('Missing source')
  const future = { ...meta, formatVersion: 99 }
  await writeInOneTransaction(f.source.store, { puts: [[projectMetaKey(f.id), future]] })
  const before = await readValues(f.source.store, [
    projectMetaKey(f.id),
    projectFilesKey(f.id),
    gameStorageKey(f.id),
  ])
  await expect(migrateLessonStudioStorage(f)).rejects.toThrow()
  expect(
    await readValues(f.source.store, [
      projectMetaKey(f.id),
      projectFilesKey(f.id),
      gameStorageKey(f.id),
    ]),
  ).toEqual(before)
  expect(await readAllKeys(f.target.store)).toEqual([])
  const controller = new AbortController(),
    pending = migrateLessonStudioStorage({ ...f, signal: controller.signal })
  controller.abort()
  await expect(pending).rejects.toThrow()
  expect(await readAllKeys(f.target.store)).toEqual([])
})

test('duas migrações concorrentes preservam uma única cópia ativa e podem repetir depois', async () => {
  const f = await fixture()
  const pair = await Promise.allSettled([
    migrateLessonStudioStorage(f),
    migrateLessonStudioStorage(f),
  ])
  expect(pair.some((result) => result.status === 'fulfilled')).toBe(true)
  expect((await loadProjectById(f.id, f.target))?.name).toBe(f.project.name)
  expect(await migrateLessonStudioStorage(f)).toEqual({ namespace: f.target.namespace })
  expect(await readValue(f.target.store, gameStorageKey(f.id))).toEqual(f.game)
})
/** A real IndexedDB connection per transaction allows durable-phase fault injection. */
function coldScope(
  scope: ProjectStorageScope,
  before: (mode: IDBTransactionMode) => Promise<void>,
): ProjectStorageScope {
  return {
    ...scope,
    store: async (mode, callback) => {
      await before(mode)
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(scope.identity, 1)
        request.onupgradeneeded = () => request.result.createObjectStore('kv')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
      const transaction = database.transaction('kv', mode)
      transaction.addEventListener('complete', () => database.close(), { once: true })
      transaction.addEventListener('abort', () => database.close(), { once: true })
      return callback(transaction.objectStore('kv'))
    },
  }
}
function phase(value: unknown): string | null {
  return value && typeof value === 'object' && 'phase' in value && typeof value.phase === 'string'
    ? value.phase
    : null
}

test('quota depois de encaminhar preserva a cópia verificada e retoma a mesma migração', async () => {
  const f = await fixture(),
    marker = 'sz:lesson-scope:1:' + f.ownerId + ':' + f.blockId
  const target = coldScope(f.target, async (mode) => {
    if (mode === 'readwrite' && phase(await readValue(f.source.store, marker)) === 'forwarded')
      throw new DOMException('Cota do dispositivo', 'QuotaExceededError')
  })
  await expect(migrateLessonStudioStorage({ ...f, target })).rejects.toThrow('Cota do dispositivo')
  expect(phase(await readValue(f.source.store, marker))).toBe('forwarded')
  expect(phase(await readValue(f.target.store, marker))).toBe('prepared')
  expect((await loadProjectById(f.id, f.target))?.name).toBe(f.project.name)
  expect(await readValue(f.target.store, gameStorageKey(f.id))).toEqual(f.game)
  expect(await migrateLessonStudioStorage(f)).toEqual({ namespace: f.target.namespace })
  expect(phase(await readValue(f.target.store, marker))).toBe('ready')
})

test('edição na origem depois da preparação impede o corte e preserva as duas revisões', async () => {
  const f = await fixture(),
    marker = 'sz:lesson-scope:1:' + f.ownerId + ':' + f.blockId
  let changed = false
  const target = coldScope(f.target, async () => {
    if (!changed && phase(await readValue(f.target.store, marker)) === 'prepared') {
      changed = true
      const live = await prepareEditableStudioProject(await loadProjectById(f.id, f.source))
      if (!live) throw Error('Missing source')
      await persistProject(
        advanceLocalRevision(live, { ...live, name: 'Edição da outra aba' }),
        {},
        f.source,
      )
    }
  })
  await expect(migrateLessonStudioStorage({ ...f, target })).rejects.toThrow()
  expect(changed).toBe(true)
  expect((await loadProjectById(f.id, f.source))?.name).toBe('Edição da outra aba')
  expect((await loadProjectById(f.id, f.target))?.name).toBe(f.project.name)
  expect(await readValue(f.source.store, marker)).toBeUndefined()
  expect(phase(await readValue(f.target.store, marker))).toBe('prepared')
  expect(await migrateLessonStudioStorage(f)).toEqual({ namespace: f.target.namespace })
  expect((await loadProjectById(f.id, f.target))?.name).toBe('Edição da outra aba')
  const backups = await listLocalProjectBackups(f.id, f.target)
  expect(backups).toHaveLength(1)
  expect((await readLocalProjectBackup(backups[0]!, f.target))?.name).toBe(f.project.name)
})

test('abertura repetida não relê arquivos históricos, mas uma gravação tardia da página antiga é preservada', async () => {
  const f = await fixture()
  await migrateLessonStudioStorage(f)
  const marker = 'sz:lesson-scope:1:' + f.ownerId + ':' + f.blockId
  const before = await readValue(f.target.store, marker)
  const target = coldScope(f.target, async (mode) => {
    if (mode === 'readwrite') throw Error('A abertura concluída não reimporta o destino')
  })
  expect(await migrateLessonStudioStorage({ ...f, target })).toEqual({
    namespace: f.target.namespace,
  })
  await writeInOneTransaction(f.source.store, { puts: [[gameStorageKey(f.id), { moedas: '18' }]] })
  await expect(migrateLessonStudioStorage(f)).rejects.toThrow()
  expect(await readValue(f.source.store, gameStorageKey(f.id))).toEqual({ moedas: '18' })
  expect(await readValue(f.target.store, gameStorageKey(f.id))).toEqual(f.game)
  expect(await readValue(f.target.store, marker)).toEqual(before)
  await migrateLessonStudioStorage({ ...f, resolveInactiveSource: 'preserve-current' })
  expect(await readValue(f.source.store, gameStorageKey(f.id))).toBeUndefined()
  expect(await readValue(f.target.store, gameStorageKey(f.id))).toEqual(f.game)
  const archives = await listLocalProjectBackups(f.id, f.source)
  const records = await Promise.all(
    archives.map((archive) => readValue(f.source.store, archive.key)),
  )
  const savedGames = records.flatMap((value) => {
    if (
      !value ||
      typeof value !== 'object' ||
      !('records' in value) ||
      !value.records ||
      typeof value.records !== 'object'
    )
      return []
    const descriptor = Object.getOwnPropertyDescriptor(value.records, gameStorageKey(f.id))
    return descriptor ? [descriptor.value] : []
  })
  expect(savedGames).toContainEqual({ moedas: '18' })
})

class JournalStorage implements Storage {
  [name: string]: unknown
  get length() {
    return Object.keys(this).length
  }
  clear() {
    for (const key of Object.keys(this)) this.removeItem(key)
  }
  getItem(key: string): string | null {
    const value = Object.getOwnPropertyDescriptor(this, key)?.value
    return typeof value === 'string' ? value : null
  }
  key(index: number) {
    return Object.keys(this)[index] ?? null
  }
  removeItem(key: string) {
    Reflect.deleteProperty(this, key)
  }
  setItem(key: string, value: string) {
    Object.defineProperty(this, key, {
      value: String(value),
      enumerable: true,
      configurable: true,
      writable: true,
    })
  }
}
async function journalCopy(f: Awaited<ReturnType<typeof fixture>>, name: string, scope = f.source) {
  const project = await prepareEditableStudioProject(await loadProjectById(f.id, scope))
  const head = await readValue(scope.store, projectHeadKey(f.id))
  if (!project || !isLocalHead(head)) throw Error('Missing editable source')
  const recovery: RecoveryWrite = {
    version: 1,
    projectId: f.id,
    head: {
      version: 1,
      writer: 'aba-anterior',
      token: crypto.randomUUID(),
      base: head.token,
      sequence: head.sequence + 1,
    },
    write: { puts: projectStorageEntries({ ...project, name }, 4) },
    applications: [],
  }
  return recovery
}

test('histórico completo do Pro usa o mesmo índice e os mesmos arquivos depois da migração', async () => {
  const f = await fixture(async (id) => {
    const raw = documentFixture('javascript', 'pro')
    raw.id = id
    raw.assets = []
    delete raw.coverAssetName
    if (raw.programmingLanguage !== 'javascript' || raw.kind !== 'pro')
      throw Error('Missing Pro fixture')
    raw.proMeta.templateId = 'vanilla-vite'
    const project = await prepareEditableStudioProject(raw)
    if (!project) throw Error('Missing admitted Pro')
    return project
  })
  if (f.project.programmingLanguage !== 'javascript' || f.project.kind !== 'pro' || !f.project.tree)
    throw Error('Missing Pro')
  const history = await recordProHistoryVersion(f.source, f.id, f.project.tree, 'operation')
  if (!history) throw Error('Missing file history')
  await migrateLessonStudioStorage(f)
  expect(await listProHistory(f.target, f.id)).toEqual([history])
  expect(await readProHistoryTree(f.target, f.id, history.id)).toEqual(f.project.tree)
  expect(await readValue(f.source.store, proHistoryIndexKey(f.id))).toBeUndefined()
})

test('edição de saída anterior é recuperada pela autoridade existente antes do primeiro corte', async () => {
  const f = await fixture(),
    storage = new JournalStorage(),
    source = { ...f.source, exitJournalStorage: storage }
  const recovery = await journalCopy(f, 'Edição antes de sair', source)
  const key = stageSynchronousExitJournal(
    storage,
    source.identity,
    { projectId: f.id, writer: recovery.head.writer, token: recovery.head.token },
    recovery,
  )
  expect(storage.getItem(key)).not.toBeNull()
  await migrateLessonStudioStorage({ ...f, source })
  expect((await loadProjectById(f.id, f.target))?.name).toBe('Edição antes de sair')
  expect(storage.getItem(key)).toBeNull()
})

test('a escolha explícita arquiva e relê a saída da aba antiga antes de confirmá-la, conservando o projeto atual', async () => {
  const f = await fixture(),
    storage = new JournalStorage(),
    source = { ...f.source, exitJournalStorage: storage }
  const recovery = await journalCopy(f, 'Edição guardada pela aba antiga', source)
  await migrateLessonStudioStorage({ ...f, source })
  const key = stageSynchronousExitJournal(
    storage,
    source.identity,
    { projectId: f.id, writer: recovery.head.writer, token: recovery.head.token },
    recovery,
  )
  const encoded = storage.getItem(key)
  await expect(migrateLessonStudioStorage({ ...f, source })).rejects.toBeInstanceOf(
    LessonStudioStorageConflict,
  )
  expect(storage.getItem(key)).toBe(encoded)
  await migrateLessonStudioStorage({ ...f, source, resolveInactiveSource: 'preserve-current' })
  expect(storage.getItem(key)).toBeNull()
  expect((await loadProjectById(f.id, f.target))?.name).toBe(f.project.name)
  const archive = (await listLocalProjectBackups(f.id, source)).find(
    (backup) => backup.kind === 'recovery-source',
  )
  if (!archive) throw Error('Missing exit recovery archive')
  expect((await readLocalProjectBackup(archive, source))?.name).toBe(
    'Edição guardada pela aba antiga',
  )
})

test('recuperação futura não é confirmada nem retirada ao escolher continuar no projeto atual', async () => {
  const f = await fixture(),
    storage = new JournalStorage(),
    source = { ...f.source, exitJournalStorage: storage }
  const recovery = await journalCopy(f, 'Recuperação futura', source)
  await migrateLessonStudioStorage({ ...f, source })
  const key = stageSynchronousExitJournal(
    storage,
    source.identity,
    { projectId: f.id, writer: recovery.head.writer, token: recovery.head.token },
    { ...recovery, futureControl: true },
  )
  const encoded = storage.getItem(key)
  await expect(
    migrateLessonStudioStorage({ ...f, source, resolveInactiveSource: 'preserve-current' }),
  ).rejects.toThrow()
  expect(storage.getItem(key)).toBe(encoded)
  expect((await loadProjectById(f.id, f.target))?.name).toBe(f.project.name)
})

test('uma edição de saída do banco já ativo é recuperada pelo leitor normal após reabrir', async () => {
  const f = await fixture()
  await migrateLessonStudioStorage(f)
  const storage = new JournalStorage(),
    target = { ...f.target, exitJournalStorage: storage }
  const recovery = await journalCopy(f, 'Continuei depois da migração', target)
  const key = stageSynchronousExitJournal(
    storage,
    target.identity,
    { projectId: f.id, writer: recovery.head.writer, token: recovery.head.token },
    recovery,
  )
  expect(await migrateLessonStudioStorage({ ...f, target })).toEqual({
    namespace: target.namespace,
  })
  expect(storage.getItem(key)).not.toBeNull()
  expect((await loadProjectById(f.id, target, { recoverDraft: true }))?.name).toBe(
    'Continuei depois da migração',
  )
  expect(storage.getItem(key)).toBeNull()
})
