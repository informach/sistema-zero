import {
  type StudioProjectDocument,
  StudioProjectDocumentSchema,
  StudioProjectUpgradeError,
  upgradeStudioProjectDocumentV2,
} from '@sistemazero/core/studio/project-document'
import { STUDIO_PROJECT_SESSION_KEYS } from '@sistemazero/core/studio/project-multiplayer-format'
import type { StudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import type { EditableStudioProject } from '../core/editableProject'
import {
  assertProjectContentPreserved,
  copyDocument,
  isDocumentRecord,
  ProjectDocumentError,
  projectFormatVersion,
} from '../core/projectDocument'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { prepareProjectStorageWrite, readValues } from '../state/idbTransaction'
import { isProjectOpenAnywhere } from '../state/persistence'
import { isProjectOpening } from '../state/projectOpening'
import { notifyMirrorChanged, notifyProjectChanged } from '../state/projectPersistenceEvents'
import { recoverProjectWrites } from '../state/projectStorageCoordinator'
import {
  PROJECT_STORAGE_VERSION,
  projectAssetsKey,
  projectBackupKey,
  projectBlocksKey,
  projectFilesKey,
  projectHeadKey,
  projectMetaKey,
  projectStateKey,
} from '../state/projectStorageKeys'
import { readCurrentProject } from '../state/projectStorageRead'
import { projectStorageEntries } from '../state/projectStorageRecords'
import { isLocalHead, type LocalHead } from '../state/projectStorageRevision'
import {
  captureProjectStorageScope,
  isRegionalProjectScope,
  type ProjectStorageScope,
  runSerializedProjectWrite,
} from '../state/projectStorageRuntime'
import { hasSynchronousExitJournal } from '../state/synchronousExitJournalProbe'
import {
  interruptedByExit,
  localRecordsDigest,
  localSnapshotsEqual,
  promoteLocalMigration,
} from './localTransaction'
import type { MigrationChange } from './types'

/**
 * MP-31, parte local: um projeto JavaScript precisa do formato 3 para guardar o Multiplayer (o
 * compilador e o registro só existem nele). Esta é a conversão canônica: o conversor histórico
 * (1 → 2) e o do Core (2 → 3), com a versão do ambiente JavaScript que o host confiável fornece.
 *
 * Fora do pacote de abertura e sem tela: falta uma release que declare o complemento. A conversão
 * nunca cria o registro; ele só entra depois, pelo caminho conferido.
 */

export interface MultiplayerProjectMigration {
  document: EditableStudioProject
  /** Cópia exata do que chegou, independente do documento convertido. */
  original: Record<string, unknown>
  fromVersion: 1 | 2 | 3
  toVersion: 3
  changes: MigrationChange[]
}

function refuseSession(document: Record<string, unknown>): void {
  if (Object.keys(document).some((key) => STUDIO_PROJECT_SESSION_KEYS.has(key)))
    throw new ProjectDocumentError(
      'invalid-document',
      'O projeto guarda dados de uma sala. Abra e salve o projeto uma vez (os dados saem ao salvar) e tente de novo. Nada foi convertido.',
    )
}

/** Conversão pura: não grava, não altera a entrada e confere o resultado com o leitor do editor. */
export async function migrateProjectForMultiplayer(
  raw: unknown,
  options: { javascriptRelease: StudioRuntimeRelease },
): Promise<MultiplayerProjectMigration> {
  const fromVersion = projectFormatVersion(raw)
  const original = copyDocument(raw)
  refuseSession(original)
  if (fromVersion === 3) {
    const document = await prepareEditableStudioProject(original)
    if (!document) throw new ProjectDocumentError('invalid-document', 'O projeto é inválido.')
    return { document, original: copyDocument(raw), fromVersion: 3, toVersion: 3, changes: [] }
  }
  if (fromVersion !== 1 && fromVersion !== 2)
    throw new ProjectDocumentError('invalid-document', 'A versão do projeto é inválida.')
  const changes: MigrationChange[] = []
  let legacy: Record<string, unknown> = copyDocument(raw)
  if (fromVersion === 1) {
    const { migrateProjectDocument } = await import('./index')
    const historical = await migrateProjectDocument(legacy)
    legacy = historical.document
    changes.push(...historical.changes)
  }
  let upgraded: StudioProjectDocument
  try {
    const result = upgradeStudioProjectDocumentV2(legacy, options.javascriptRelease)
    upgraded = result.document
    changes.push(...result.changes)
  } catch (error) {
    if (error instanceof StudioProjectUpgradeError)
      throw new ProjectDocumentError(
        error.code === 'future-format' ? 'future-format' : 'invalid-document',
        error.message,
      )
    // O esquema estrito recusa um campo que o formato 3 não conhece.
    throw new ProjectDocumentError(
      'invalid-document',
      'Este projeto tem dados que o formato novo não conhece. Nada foi convertido e o original foi preservado.',
    )
  }
  const document = await prepareEditableStudioProject(StudioProjectDocumentSchema.parse(upgraded))
  if (!document) throw new ProjectDocumentError('invalid-document', 'O projeto é inválido.')
  // Código, materiais, extensões e blocos atravessam iguais. Só mudam os campos que a conversão
  // declara (formato, ambiente, tipo e modo).
  assertProjectContentPreserved(legacy, document)
  return { document, original, fromVersion, toVersion: 3, changes }
}

export interface StoredMultiplayerMigration {
  project: EditableStudioProject
  /** `null` quando o projeto já estava no formato 3 e nada foi gravado. */
  backupKey: string | null
  changes: MigrationChange[]
}

/**
 * Converte um projeto JavaScript GUARDADO neste aparelho (armazenamento v4). A cópia do original e
 * o documento convertido entram na mesma transação, como nas migrações locais: se outra aba gravar
 * no meio, nada é gravado. A cópia aparece em `listLocalProjectBackups` e volta como projeto novo
 * por `restoreLocalProjectBackup`.
 */
export async function convertStoredProjectForMultiplayer(
  id: string,
  options: { javascriptRelease: StudioRuntimeRelease; scope?: ProjectStorageScope },
): Promise<StoredMultiplayerMigration> {
  const scope = options.scope ?? captureProjectStorageScope()
  const assertAvailable = () => {
    scope.signal?.throwIfAborted()
    if (isProjectOpenAnywhere(id) || isProjectOpening(scope, id))
      throw new ProjectDocumentError(
        'migration-pending',
        'Feche o projeto e aguarde sua abertura terminar antes de convertê-lo. Nada foi alterado.',
        id,
      )
  }
  // O armazenamento retido (perfil com cenário do Pinta) tem o próprio editor e não entra aqui.
  const retained =
    isRegionalProjectScope(scope) &&
    (await (await import('../state/retainedProjectStore')).readRetainedManifest(scope, id))
  if (PROJECT_STORAGE_VERSION !== 4 || retained)
    throw new ProjectDocumentError(
      'migration-pending',
      'Este projeto não pode ser convertido aqui. O original foi preservado.',
      id,
    )
  assertAvailable()
  let outcome: StoredMultiplayerMigration | undefined
  await runSerializedProjectWrite(scope, id, async () => {
    const recovered = await recoverProjectWrites(scope, id)
    if (recovered.length || hasSynchronousExitJournal(scope.exitJournalStorage, scope.identity, id))
      throw new ProjectDocumentError(
        'migration-pending',
        'Há uma edição deste projeto esperando recuperação. Abra o projeto antes de convertê-lo.',
        id,
      )
    const keys = [
      projectMetaKey(id),
      projectFilesKey(id),
      projectStateKey(id),
      projectBlocksKey(id),
      projectAssetsKey(id),
      projectHeadKey(id),
    ]
    for (let attempt = 0; attempt < 3; attempt++) {
      const values = await readValues(scope.store, keys)
      const head = values[5]
      if (!isLocalHead(head) || head.deleted)
        throw new ProjectDocumentError(
          'migration-pending',
          'O projeto não está disponível para conversão. Nada foi alterado.',
          id,
        )
      const raw = await readCurrentProject(id, scope, values)
      if (!raw) throw new ProjectDocumentError('migration-pending', 'O projeto não existe.', id)
      if (projectFormatVersion(raw) === 3) {
        const project = await prepareEditableStudioProject(raw)
        if (!project) throw new ProjectDocumentError('invalid-document', 'O projeto é inválido.')
        outcome = { project, backupKey: null, changes: [] }
        return undefined
      }
      // O conversor histórico de um projeto guardado é o carregamento normal, não esta função.
      if (projectFormatVersion(raw) !== 2)
        throw new ProjectDocumentError(
          'migration-pending',
          'Abra o projeto uma vez antes de convertê-lo. Nada foi alterado.',
          id,
        )
      // Uma credencial nunca entra na cópia de segurança.
      refuseSession(raw)
      const migration = await migrateProjectForMultiplayer(raw, options)
      const converted = { ...migration.document, updatedAt: Date.now() }
      const sourceSnapshot = Object.fromEntries(keys.slice(0, 5).map((key, i) => [key, values[i]]))
      const backupKey = projectBackupKey(id, await localRecordsDigest(sourceSnapshot), 4)
      const [existingBackup] = await readValues(scope.store, [backupKey])
      const backup = {
        version: 2,
        sourceId: id,
        sourceKeys: keys.slice(0, 5),
        records: values.slice(0, 5),
      }
      if (
        existingBackup !== undefined &&
        (!isDocumentRecord(existingBackup) ||
          existingBackup.version !== backup.version ||
          existingBackup.sourceId !== id ||
          !localSnapshotsEqual(existingBackup.sourceKeys, backup.sourceKeys) ||
          !localSnapshotsEqual(existingBackup.records, backup.records))
      )
        throw new ProjectDocumentError(
          'migration-pending',
          'A cópia de segurança precisa ser conferida antes de continuar. Nada foi alterado.',
          id,
        )
      const nextHead: LocalHead = {
        version: 1,
        token: crypto.randomUUID(),
        writer: crypto.randomUUID(),
        base: head.token,
        sequence: 0,
      }
      const puts: Array<[IDBValidKey, unknown]> = [
        ...(existingBackup === undefined
          ? [[backupKey, { ...backup, capturedAt: Date.now() }] as [IDBValidKey, unknown]]
          : []),
        ...projectStorageEntries(converted),
        [projectHeadKey(id), nextHead],
      ]
      const expected: Array<[IDBValidKey, unknown]> = [
        ...keys.map((key, index): [IDBValidKey, unknown] => [key, values[index]]),
        [backupKey, existingBackup],
      ]
      const promoted = await promoteLocalMigration(
        scope.store,
        expected,
        await prepareProjectStorageWrite({ puts }),
        scope.identity,
        // Revalidate inside the same synchronous IDB decision that writes the
        // converted record and its backup, after parsing/hashing have yielded.
        assertAvailable,
      ).catch(interruptedByExit)
      if (promoted === true) {
        outcome = { project: converted, backupKey, changes: migration.changes }
        return undefined
      }
    }
    throw new ProjectDocumentError(
      'migration-pending',
      'O projeto está sendo alterado em outra aba. Feche essa aba e tente de novo; nada foi alterado.',
      id,
    )
  })
  if (!outcome) throw new Error('A conversão não terminou.')
  if (outcome.backupKey && scope.identity === captureProjectStorageScope().identity) {
    notifyMirrorChanged(id, scope)
    notifyProjectChanged(id)
  }
  return outcome
}
