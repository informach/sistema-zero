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
import {
  applicationBudget,
  journal,
  PRO_APPLICATION_LIMITS,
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
import { hasSynchronousExitJournal } from '../state/synchronousExitJournalProbe'
import { assembleValidatedLegacyProject } from './localRegionalAuthority'
import { localSnapshotsEqual } from './localTransaction'

type Phase = 'prepared' | 'forwarded' | 'ready'
interface Migration {
  version: 1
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
    Object.keys(raw).length !== 8 ||
    raw.version !== 1 ||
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
  const current = () => {
    signal?.throwIfAborted()
    source.signal?.throwIfAborted()
    if (
      ids.some(
        (id) =>
          hasSynchronousExitJournal(source.exitJournalStorage, source.identity, id) ||
          hasSynchronousExitJournal(target.exitJournalStorage, target.identity, id),
      )
    )
      pending()
  }
  const markerKey = 'sz:lesson-scope:1:' + ownerId + ':' + blockId
  const parts = ids.flatMap((id) => Object.values(legacyProjectKeys(id)))
  const fixed = [...parts, ...ids.map((id) => RETAINED_PROJECT_PREFIX + id)]
  const owns = (key: IDBValidKey): key is string =>
    typeof key === 'string' &&
    (fixed.includes(key) ||
      ids.some(
        (id) =>
          key.startsWith(projectRecoveryKey(id, '')) ||
          backupPrefixes(id).some(
            (prefix) => key.startsWith(prefix) && BACKUP_KEY_SUFFIX.test(key.slice(prefix.length)),
          ),
      ))
  const selected = (keys: readonly IDBValidKey[]) =>
    [...new Set([...fixed, ...keys.filter(owns)])].sort()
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
  const hashRows = (
    rows: ReadonlyArray<readonly [string, unknown]>,
    keys = rows.map(([key]) => key),
  ) => {
    const values = new Map(rows)
    return sha256Hex(
      encodeProjectJsonGraph({
        ownerId,
        blockId,
        namespace,
        keys,
        records: Object.fromEntries(
          keys.flatMap((key) => (values.get(key) === undefined ? [] : [[key, values.get(key)]])),
        ),
      }),
    )
  }
  const backupFor = (
    id: string,
    migration: Migration,
    rows: ReadonlyArray<readonly [string, unknown]>,
    suffix = migration.hash,
  ) => {
    const keys = Object.values(legacyProjectKeys(id)),
      values = new Map(rows)
    return [
      projectBackupKey(id, suffix),
      {
        version: 2,
        sourceId: id,
        capturedAt: migration.capturedAt,
        sourceKeys: keys,
        records: Object.fromEntries(keys.map((key) => [key, values.get(key)])),
      },
    ] as const
  }
  const assertNoDraft = (rows: ReadonlyArray<readonly [string, unknown]>) => {
    if (
      rows.some(
        ([key, value]) =>
          value !== undefined &&
          ids.some(
            (id) =>
              key.startsWith(projectRecoveryKey(id, '')) || key === RETAINED_PROJECT_PREFIX + id,
          ),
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
  if (sourceMarker?.phase === 'forwarded' && targetMarker?.phase === 'ready') {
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
      [markerKey, ...fixed],
      (values) => {
        current()
        if (!localSnapshotsEqual(values[0], sourceMarker)) pending()
        for (const [index, key] of fixed.entries()) {
          const value = values[index + 1]
          if (
            ids.some((id) => key === projectHeadKey(id))
              ? !localSnapshotsEqual(value, forwarded(sourceMarker))
              : value !== undefined
          )
            pending()
        }
        return { write: {}, result: undefined }
      },
      {
        ranges: ids.map((id) =>
          IDBKeyRange.bound(projectRecoveryKey(id, ''), projectRecoveryKey(id, '') + '\uffff'),
        ),
        conflict: () =>
          new ProjectDocumentError(
            'migration-pending',
            'Há uma edição antiga a recuperar. Os projetos foram preservados.',
          ),
      },
    )
    return { namespace }
  }
  let origin = await inspect(source)
  let destination = await inspect(target)
  if (!origin.marker) {
    // Existing migrations and recovery own the old layout before this move captures it.
    for (const id of ids) await loadProjectById(id, source, { recoverDraft: true })
    origin = await inspect(source)
  }
  if (origin.marker && origin.marker.phase !== 'forwarded') pending()
  if (destination.marker?.phase === 'forwarded') pending()
  const assertRetiredSource = (
    migration: Migration,
    rows: ReadonlyArray<readonly [string, unknown]>,
  ) => {
    const values = new Map(rows)
    if (
      ids.some((id) => !localSnapshotsEqual(values.get(projectHeadKey(id)), forwarded(migration)))
    )
      pending()
    if (
      rows.some(
        ([key, value]) =>
          value !== undefined &&
          !ids.some((id) => backupPrefixes(id).some((prefix) => key.startsWith(prefix))) &&
          !(
            ids.some((id) => key === projectHeadKey(id)) &&
            localSnapshotsEqual(value, forwarded(migration))
          ),
      )
    )
      pending()
  }
  if (origin.marker) {
    if (
      !destination.marker ||
      origin.marker.hash !== destination.marker.hash ||
      !localSnapshotsEqual(origin.marker.keys, destination.marker.keys)
    )
      pending()
    assertRetiredSource(origin.marker, origin.rows)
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
      deletes: parts.filter((key) => !ids.some((id) => key === projectHeadKey(id))),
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
  assertRetiredSource(origin.marker, origin.rows)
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
