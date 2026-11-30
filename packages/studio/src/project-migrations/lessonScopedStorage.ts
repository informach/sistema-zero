import { sha256Hex } from '@sistemazero/core/creations'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { isDocumentRecord, ProjectDocumentError } from '../core/projectDocumentGuards'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import {
  conditionalGeneration,
  conditionalWrite,
  prepareProjectStorageWrite,
  readValue,
  readValues,
} from '../state/idbTransaction'
import { loadProjectById } from '../state/persistence'
import { BACKUP_KEY_SUFFIX, backupPrefixes } from '../state/projectBackupKeys'
import { encodeProjectJsonGraph } from '../state/projectJsonGraph'
import { synchronousRecovery } from '../state/projectRecoveryGuards'
import { recoverySourceArchiveKey } from '../state/projectRecoverySources'
import {
  applicationBudget,
  journal,
  PRO_APPLICATION_LIMITS,
  type RecoveryWrite,
} from '../state/projectStorageCoordinator'
import {
  applicationBudgetKey,
  projectBackupKey,
  projectHeadKey,
  projectRecoveryKey,
  RETAINED_PROJECT_PREFIX,
} from '../state/projectStorageKeys'
import type { ProjectStorageScope } from '../state/projectStorageRuntime'
import { legacyProjectKeys } from '../state/retainedProjectKeys'
import {
  acknowledgeSynchronousExitJournal,
  type ExitJournalEntry,
} from '../state/synchronousExitJournal'
import { hasSynchronousExitJournal } from '../state/synchronousExitJournalProbe'
import {
  readSynchronousExitJournal,
  synchronousExitJournalKeys,
} from '../state/synchronousExitJournalRead'
import { preservedProjectRecordBelongsTo } from './localBackups'
import { assembleValidatedLegacyProject } from './localRegionalAuthority'
import { localSnapshotsEqual } from './localTransaction'

export class LessonStudioStorageConflict extends ProjectDocumentError {
  constructor() {
    super(
      'migration-pending',
      'Há uma edição feita em outra aba que precisa ser preservada antes de continuar.',
    )
    this.name = 'LessonStudioStorageConflict'
  }
}

type Phase = 'prepared' | 'forwarded' | 'ready'
interface Migration {
  version: 1
  hashAlgorithm: 'project-records-v1'
  ownerId: string
  blockId: string
  namespace: string
  hash: string
  phase: Phase
  keys: string[]
  capturedAt: number
}
export function lessonStudioStorageNamespace(ownerId: string): string {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(ownerId)) throw Error('O perfil da aula é inválido.')
  return 'lesson-' + ownerId
}
function pending(): never {
  throw new ProjectDocumentError(
    'migration-pending',
    'A edição anterior precisa ser conferida antes de abrir. O projeto e suas cópias foram preservados.',
  )
}
function readMigration(
  raw: unknown,
  ownerId: string,
  blockId: string,
  namespace: string,
): Migration | undefined {
  if (raw === undefined) return undefined
  if (
    !isDocumentRecord(raw) ||
    Object.keys(raw).length !== 9 ||
    raw.version !== 1 ||
    raw.hashAlgorithm !== 'project-records-v1' ||
    raw.ownerId !== ownerId ||
    raw.blockId !== blockId ||
    raw.namespace !== namespace ||
    typeof raw.hash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(raw.hash) ||
    (raw.phase !== 'prepared' && raw.phase !== 'forwarded' && raw.phase !== 'ready') ||
    !Array.isArray(raw.keys) ||
    raw.keys.some((key) => typeof key !== 'string') ||
    new Set(raw.keys).size !== raw.keys.length ||
    typeof raw.capturedAt !== 'number' ||
    !Number.isSafeInteger(raw.capturedAt) ||
    raw.capturedAt < 0
  )
    pending()
  return {
    version: 1,
    hashAlgorithm: 'project-records-v1',
    ownerId,
    blockId,
    namespace,
    hash: raw.hash,
    phase: raw.phase,
    keys: raw.keys,
    capturedAt: raw.capturedAt,
  }
}

/** The source remains intact until a verified, conditional destination copy exists. */
export async function migrateLessonStudioStorage(options: {
  ownerId: string
  blockId: string
  source: ProjectStorageScope
  target: ProjectStorageScope
  signal?: AbortSignal
  /** An explicit recovery choice; never a persisted capability or an automatic fallback. */
  resolveInactiveSource?: 'preserve-current'
}): Promise<{ namespace: string }> {
  const { ownerId, blockId, source, target } = options
  const namespace = lessonStudioStorageNamespace(ownerId)
  if (
    !/^[A-Za-z0-9_-]{1,64}$/.test(blockId) ||
    source.namespace !== '' ||
    source.identity !== 'sistema-zero-studio' ||
    target.namespace !== namespace ||
    target.identity !== 'sistema-zero-studio-' + namespace
  )
    pending()
  const id = lessonStudioProjectId(blockId, ownerId),
    ids = [id, id + '-outra']
  if (ids.some((value) => value.length > 128)) pending()
  const signal =
    options.signal && target.signal
      ? AbortSignal.any([options.signal, target.signal])
      : (options.signal ?? target.signal)
  let phaseEstablished = false
  let targetActive = false
  let mayRecoverSource = true
  let sourceForwarded = false
  let pinnedExits: ExitJournalEntry[] | null = null
  const exitArchives: Array<{
    entry: ExitJournalEntry
    key: string
    value: { kind: 'recovery-source'; projectId: string; encoded: string }
  }> = []
  const current = () => {
    signal?.throwIfAborted()
    source.signal?.throwIfAborted()
    if (
      phaseEstablished &&
      !targetActive &&
      ids.some((id) => hasSynchronousExitJournal(target.exitJournalStorage, target.identity, id))
    )
      pending()
    if (mayRecoverSource) return
    const keys = ids.flatMap((id) =>
      synchronousExitJournalKeys(source.exitJournalStorage, source.identity, id),
    )
    const expected = pinnedExits
    if (expected) {
      if (
        keys.length !== expected.length ||
        keys.some((key) => !expected.some((entry) => entry.key === key)) ||
        expected.some((entry) => source.exitJournalStorage?.getItem(entry.key) !== entry.encoded)
      )
        throw new LessonStudioStorageConflict()
    } else if (keys.length) {
      if (sourceForwarded) throw new LessonStudioStorageConflict()
      pending()
    }
  }
  const markerKey = 'sz:lesson-scope:1:' + ownerId + ':' + blockId
  const parts = ids.flatMap((id) => Object.values(legacyProjectKeys(id)))
  const fixed = [...parts, ...ids.map((id) => RETAINED_PROJECT_PREFIX + id)]
  const owns = (key: IDBValidKey): key is string =>
    typeof key === 'string' && ids.some((id) => preservedProjectRecordBelongsTo(id, key))
  const isBackup = (key: string) =>
    ids.some((id) =>
      backupPrefixes(id).some(
        (prefix) => key.startsWith(prefix) && BACKUP_KEY_SUFFIX.test(key.slice(prefix.length)),
      ),
    )
  const isRecovery = (key: string) => /^sz:(?:v[0-9]+:)?project-recovery:/.test(key) && owns(key)
  const recoveryPrefixes = ids.flatMap((id) => [
    projectRecoveryKey(id, ''),
    projectRecoveryKey(id, '', 3),
    'sz:project-recovery:' + id + ':',
  ])
  const selected = (keys: readonly IDBValidKey[]) => {
    if (
      keys.some(
        (key) =>
          typeof key === 'string' &&
          recoveryPrefixes.some((prefix) => key.startsWith(prefix)) &&
          !owns(key),
      )
    )
      pending()
    return [...new Set([...fixed, ...keys.filter(owns)])].sort()
  }
  const inspect = async (scope: ProjectStorageScope) => {
    // Prepare the graph transport before selecting and decoding keys inside one native transaction.
    await readValues(scope.store, fixed)
    return conditionalWrite(
      scope.store,
      scope.identity,
      conditionalGeneration(scope.identity),
      (keys) => [markerKey, applicationBudgetKey(), ...selected(keys)],
      (values, keys) => {
        current()
        const rows = keys.slice(2).map((key, i) => [String(key), values[i + 2]] as const)
        const marker = readMigration(values[0], ownerId, blockId, namespace)
        if (
          marker &&
          (marker.keys.some((key) => !owns(key)) || fixed.some((key) => !marker.keys.includes(key)))
        )
          pending()
        return {
          write: {},
          result: { marker, budget: applicationBudget(values[1]), rawBudget: values[1], rows },
        }
      },
    )
  }
  // Hash each admitted record separately: archives plus a current project can exceed a single
  // project document's JSON budget. The small manifest binds exact keys, missing values and digests.
  const hashRows = async (
    rows: ReadonlyArray<readonly [string, unknown]>,
    keys = rows.map(([key]) => key),
  ) => {
    const values = new Map(rows),
      records: Array<readonly [string, string | null]> = []
    for (const key of keys) {
      current()
      const value = values.get(key)
      records.push([
        key,
        value === undefined ? null : await sha256Hex(encodeProjectJsonGraph(value)),
      ])
    }
    return sha256Hex(encodeProjectJsonGraph({ ownerId, blockId, namespace, records }))
  }
  const backupFor = (
    id: string,
    migration: Migration,
    rows: ReadonlyArray<readonly [string, unknown]>,
    suffix = migration.hash,
  ) => {
    const captured = rows.filter(
      ([key]) => preservedProjectRecordBelongsTo(id, key) && !isBackup(key),
    )
    return [
      projectBackupKey(id, suffix),
      {
        version: 2,
        sourceId: id,
        capturedAt: migration.capturedAt,
        sourceKeys: captured.map(([key]) => key),
        records: Object.fromEntries(captured),
      },
    ] as const
  }
  const assertNoDraft = (rows: ReadonlyArray<readonly [string, unknown]>) => {
    if (
      rows.some(
        ([key, value]) =>
          value !== undefined &&
          (isRecovery(key) ||
            key.startsWith(RETAINED_PROJECT_PREFIX) ||
            (/^sz:v([0-9]+):/.test(key) && Number(/^sz:v([0-9]+):/.exec(key)?.[1]) > 4)),
      )
    )
      pending()
  }
  const validate = async (rows: ReadonlyArray<readonly [string, unknown]>) => {
    assertNoDraft(rows)
    const values = new Map(rows)
    for (const id of ids) {
      const keys = legacyProjectKeys(id),
        entries = Object.entries(keys).map(([name, key]) => [name, values.get(key)])
      const present = entries.filter(([, value]) => value !== undefined)
      if (!present.length) continue
      const record = Object.fromEntries(present)
      const raw = assembleValidatedLegacyProject(id, record)
      const project = await prepareEditableStudioProject(raw)
      if (!project || project.id !== id) pending()
    }
  }
  current()
  const forwarded = (migration: Migration) => ({
    version: 2,
    kind: 'lesson-scope-forward',
    ownerId,
    blockId,
    namespace,
    hash: migration.hash,
  })
  // A completed move reads only its small markers and the retired active keys. Historical
  // backups and the target's current files are not loaded again on every lesson opening.
  const sourceMarker = readMigration(
    await readValue(source.store, markerKey),
    ownerId,
    blockId,
    namespace,
  )
  const targetMarker = readMigration(
    await readValue(target.store, markerKey),
    ownerId,
    blockId,
    namespace,
  )
  phaseEstablished = true
  targetActive = targetMarker?.phase === 'ready'
  sourceForwarded = sourceMarker?.phase === 'forwarded'
  if (sourceForwarded && options.resolveInactiveSource === 'preserve-current') {
    const entries = ids.flatMap((id) =>
      readSynchronousExitJournal(source.exitJournalStorage, source.identity, id),
    )
    for (const entry of entries) {
      let version: 3 | 4 = 4
      let recovery: RecoveryWrite
      try {
        recovery = synchronousRecovery(entry, 4)
      } catch {
        recovery = synchronousRecovery(entry, 3)
        version = 3
      }
      exitArchives.push({
        entry,
        key: await recoverySourceArchiveKey(entry.projectId, entry.writer, entry.token, version),
        value: {
          kind: 'recovery-source',
          projectId: entry.projectId,
          encoded: encodeProjectJsonGraph(recovery),
        },
      })
    }
    pinnedExits = entries
  } else if (!sourceMarker) {
    for (const id of ids) await loadProjectById(id, source, { recoverDraft: true })
  }
  mayRecoverSource = false
  current()
  if (
    sourceMarker?.phase === 'forwarded' &&
    targetMarker?.phase === 'ready' &&
    !options.resolveInactiveSource
  ) {
    if (
      sourceMarker.hash !== targetMarker.hash ||
      !localSnapshotsEqual(sourceMarker.keys, targetMarker.keys) ||
      sourceMarker.keys.some((key) => !owns(key)) ||
      fixed.some((key) => !sourceMarker.keys.includes(key))
    )
      pending()
    await readValues(source.store, fixed)
    await conditionalWrite(
      source.store,
      source.identity,
      conditionalGeneration(source.identity),
      (keys) => [markerKey, ...selected(keys).filter((key) => !isBackup(key))],
      (values, keys) => {
        current()
        if (!localSnapshotsEqual(values[0], sourceMarker)) pending()
        for (const [index, key] of keys.slice(1).entries()) {
          const value = values[index + 1]
          if (
            ids.some((id) => key === projectHeadKey(id))
              ? !localSnapshotsEqual(value, forwarded(sourceMarker))
              : value !== undefined
          )
            throw new LessonStudioStorageConflict()
        }
        return { write: {}, result: undefined }
      },
      {
        ranges: recoveryPrefixes.map((prefix) => IDBKeyRange.bound(prefix, prefix + '\uffff')),
        conflict: () => new LessonStudioStorageConflict(),
      },
    )
    return { namespace }
  }
  let origin = await inspect(source)
  let destination = await inspect(target)
  if (origin.marker && origin.marker.phase !== 'forwarded') pending()
  if (destination.marker?.phase === 'forwarded') pending()
  const retiredSource = (migration: Migration, rows: ReadonlyArray<readonly [string, unknown]>) => {
    const values = new Map(rows)
    return (
      ids.every((id) =>
        localSnapshotsEqual(values.get(projectHeadKey(id)), forwarded(migration)),
      ) &&
      rows.every(
        ([key, value]) =>
          value === undefined ||
          isBackup(key) ||
          (ids.some((id) => key === projectHeadKey(id)) &&
            localSnapshotsEqual(value, forwarded(migration))),
      )
    )
  }
  if (origin.marker) {
    if (
      !destination.marker ||
      origin.marker.hash !== destination.marker.hash ||
      !localSnapshotsEqual(origin.marker.keys, destination.marker.keys)
    )
      pending()
    if (!retiredSource(origin.marker, origin.rows) || exitArchives.length) {
      if (options.resolveInactiveSource !== 'preserve-current')
        throw new LessonStudioStorageConflict()
      const pinned = origin,
        migration = origin.marker
      if (
        pinned.rows.some(
          ([key, value]) =>
            value !== undefined &&
            (key.startsWith(RETAINED_PROJECT_PREFIX) ||
              (/^sz:v([0-9]+):/.test(key) && Number(/^sz:v([0-9]+):/.exec(key)?.[1]) > 4)),
        )
      )
        pending()
      const hash = await hashRows(pinned.rows)
      const archived = retiredSource(migration, pinned.rows)
        ? []
        : ids.map((id) =>
            backupFor(
              id,
              { ...migration, capturedAt: Date.now() },
              pinned.rows,
              'recovery-' + hash,
            ),
          )
      const archives = [...archived, ...exitArchives.map(({ key, value }) => [key, value] as const)]
      const stored = new Map(pinned.rows)
      for (const [key, value] of archives)
        if (stored.get(key) !== undefined && !localSnapshotsEqual(stored.get(key), value)) pending()
      const budget = { ...pinned.budget }
      for (const id of ids) delete budget[id]
      const write = await prepareProjectStorageWrite({
        puts: [
          ...archives,
          ...ids.map((id) => [projectHeadKey(id), forwarded(migration)] as const),
          [applicationBudgetKey(), budget],
        ],
        deletes: pinned.rows
          .filter(([key]) => !isBackup(key) && !ids.some((id) => key === projectHeadKey(id)))
          .map(([key]) => key),
      })
      await conditionalWrite(
        source.store,
        source.identity,
        conditionalGeneration(source.identity),
        (keys) => [markerKey, applicationBudgetKey(), ...selected(keys)],
        (values, keys) => {
          current()
          const rows = keys.slice(2).map((key, index) => [String(key), values[index + 2]] as const)
          if (
            !localSnapshotsEqual(
              readMigration(values[0], ownerId, blockId, namespace),
              migration,
            ) ||
            !localSnapshotsEqual(values[1], pinned.rawBudget) ||
            !localSnapshotsEqual(rows, pinned.rows)
          )
            pending()
          return { write, result: undefined }
        },
      )
      for (const [key, value] of archives)
        if (!localSnapshotsEqual(await readValue(source.store, key), value)) pending()
      current()
      for (const { entry } of exitArchives)
        acknowledgeSynchronousExitJournal(source.exitJournalStorage, entry)
      pinnedExits = null
      current()
      origin = await inspect(source)
      if (!retiredSource(migration, origin.rows)) pending()
    }
    if (destination.marker.phase === 'ready') return { namespace }
  } else {
    await validate(origin.rows)
    const hash = await hashRows(origin.rows)
    if (destination.marker && destination.marker.phase !== 'prepared') pending()
    const previous = destination.marker
    if (previous) {
      await validate(destination.rows)
      if ((await hashRows(destination.rows, previous.keys)) !== previous.hash) pending()
    } else if (destination.rows.some(([, value]) => value !== undefined)) pending()
    if (!previous || previous.hash !== hash) {
      const backups = previous
        ? ids.map((id) => backupFor(id, previous, destination.rows, 'recovery-' + previous.hash))
        : []
      const beforeRows = new Map(destination.rows),
        nextRows = new Map(origin.rows)
      for (const [key, value] of backups) {
        if (
          (beforeRows.has(key) && !localSnapshotsEqual(beforeRows.get(key), value)) ||
          (nextRows.has(key) && !localSnapshotsEqual(nextRows.get(key), value))
        )
          pending()
      }
      const migration: Migration = {
        version: 1,
        hashAlgorithm: 'project-records-v1',
        ownerId,
        blockId,
        namespace,
        hash,
        phase: 'prepared',
        keys: origin.rows.map(([key]) => key),
        capturedAt: Date.now(),
      }
      const budget = { ...destination.budget }
      for (const id of ids) {
        const previousBytes = previous
          ? journal(beforeRows.get(legacyProjectKeys(id).applications)).reduce(
              (sum, record) => sum + record.bytes,
              0,
            )
          : 0
        if ((destination.budget[id] ?? 0) !== previousBytes) pending()
        delete budget[id]
      }
      const values = new Map(origin.rows)
      for (const id of ids) {
        const bytes = journal(values.get(legacyProjectKeys(id).applications)).reduce(
          (sum, record) => sum + record.bytes,
          0,
        )
        if ((origin.budget[id] ?? 0) !== bytes) pending()
        if (bytes) budget[id] = bytes
      }
      if (
        Object.values(budget).reduce((sum, size) => sum + size, 0) >
        PRO_APPLICATION_LIMITS.profileBytes
      )
        throw new DOMException(
          'O histórico do perfil está cheio. O original foi preservado.',
          'QuotaExceededError',
        )
      const write = await prepareProjectStorageWrite({
        puts: [
          ...origin.rows.filter(([, value]) => value !== undefined),
          ...backups,
          [markerKey, migration],
          [applicationBudgetKey(), budget],
        ],
        deletes: fixed.filter((key) => nextRows.get(key) === undefined),
      })
      await conditionalWrite(
        target.store,
        target.identity,
        conditionalGeneration(target.identity),
        (keys) => [markerKey, applicationBudgetKey(), ...selected(keys)],
        (values, keys) => {
          current()
          if (
            !localSnapshotsEqual(readMigration(values[0], ownerId, blockId, namespace), previous) ||
            !localSnapshotsEqual(values[1], destination.rawBudget) ||
            !localSnapshotsEqual(
              keys.slice(2).map((key, i) => [String(key), values[i + 2]]),
              destination.rows,
            )
          )
            pending()
          return { write, result: undefined }
        },
      )
      destination = await inspect(target)
    }
    if (!destination.marker || destination.marker.phase !== 'prepared') pending()
    await validate(destination.rows)
    if ((await hashRows(destination.rows, destination.marker.keys)) !== destination.marker.hash)
      pending()
    const migration = destination.marker
    const sourceBackup = ids.map((id) => backupFor(id, migration, origin.rows))
    const oldBudget = { ...origin.budget }
    for (const id of ids) delete oldBudget[id]
    const sourceWrite = await prepareProjectStorageWrite({
      puts: [
        [markerKey, { ...migration, phase: 'forwarded' }],
        ...sourceBackup,
        ...ids.map((id) => [projectHeadKey(id), forwarded(migration)] as const),
        [applicationBudgetKey(), oldBudget],
      ],
      deletes: origin.rows
        .filter(([key]) => !isBackup(key) && !ids.some((id) => key === projectHeadKey(id)))
        .map(([key]) => key),
    })
    await conditionalWrite(
      source.store,
      source.identity,
      conditionalGeneration(source.identity),
      (keys) => [markerKey, applicationBudgetKey(), ...selected(keys)],
      (values, keys) => {
        current()
        const rows = keys.slice(2).map((key, i) => [String(key), values[i + 2]] as const)
        if (
          values[0] !== undefined ||
          !localSnapshotsEqual(values[1], origin.rawBudget) ||
          !localSnapshotsEqual(rows, origin.rows)
        )
          pending()
        return { write: sourceWrite, result: undefined }
      },
    )
    origin = await inspect(source)
  }
  if (!origin.marker || !destination.marker || origin.marker.hash !== destination.marker.hash)
    pending()
  current()
  if (!retiredSource(origin.marker, origin.rows)) pending()
  await validate(destination.rows)
  if ((await hashRows(destination.rows, destination.marker.keys)) !== destination.marker.hash)
    pending()
  const ready = { ...destination.marker, phase: 'ready' }
  await conditionalWrite(
    target.store,
    target.identity,
    conditionalGeneration(target.identity),
    (keys) => [markerKey, ...selected(keys)],
    (values, keys) => {
      current()
      const observed = readMigration(values[0], ownerId, blockId, namespace)
      if (observed?.phase === 'ready' && observed.hash === ready.hash)
        return { write: {}, result: undefined }
      const rows = keys.slice(1).map((key, i) => [String(key), values[i + 1]] as const)
      if (
        !localSnapshotsEqual(observed, destination.marker) ||
        !localSnapshotsEqual(rows, destination.rows)
      )
        pending()
      return { write: { puts: [[markerKey, ready]] }, result: undefined }
    },
  )
  current()
  return { namespace }
}
