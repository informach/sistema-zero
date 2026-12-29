import { randomUUID } from 'node:crypto'
import {
  CreationCutViewSchema,
  creationCutInitialHash,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { creationHistoryValueHash } from '../../src/domain/creations/creation-history'
import {
  CREATION_SOURCE_DRAIN_GRACE_MS,
  type CreationSourceActivationRecord,
  CreationSourceActivationRecordSchema,
  creationCutManifestHash,
  creationSourceActivationChainHash,
  creationSourceDrainReceiptHash,
} from '../../src/domain/creations/creation-source-cut'
import { creationSourceActivationRequestHash } from '../../src/infrastructure/persistence/drizzle/creation-source-operation-records'

/**
 * Virada, lote V7a: um registro de ativação (V2) íntegro, só para os testes de unidade do leitor
 * versionado (sem banco). A linha devolve as colunas na ordem do esquema de
 * `creation_source_operations`, mais o `createdAt` em UTC com microssegundos.
 */
export function activationRecordFixture(operationId: string = randomUUID()) {
  const actorId = randomUUID(),
    cutId = randomUUID(),
    freeze = { operationId: randomUUID(), version: 1 as const },
    createdAt = '2027-01-01T00:00:00.000123Z'
  const sealed = CreationCutViewSchema.parse({
    id: cutId,
    freeze,
    revision: 3,
    state: 'manifest_sealed',
    chainHash: creationCutInitialHash(cutId, freeze),
    manifestHash: creationCutManifestHash({
      freeze,
      chainHash: creationCutInitialHash(cutId, freeze),
      itemCount: 0,
      itemsRoot: 'a'.repeat(64),
      skipped: { items: 0, unresolved: 0, root: 'b'.repeat(64) },
    }),
    lastCursor: null,
    endReached: true,
    pageCount: 1,
    itemCount: 0,
    unresolvedCount: 0,
    skipped: { items: 0, unresolved: 0, root: 'b'.repeat(64) },
    createdAt: '2026-12-31T23:00:00.000123Z',
    updatedAt: '2026-12-31T23:30:00.000123Z',
  })
  const drain = {
    freezeOperationId: freeze.operationId,
    frozenAt: '2026-12-31T23:00:00.000123Z',
    graceMs: CREATION_SOURCE_DRAIN_GRACE_MS,
    uploadUrlTtlSeconds: 600,
    guard: 'guard_legacy_creation_source' as const,
  }
  const command = {
    purpose: 'creation_source_cut_v1' as const,
    action: 'activate' as const,
    id: operationId,
    cutId,
    expectedRevision: 3,
    freeze,
    manifestHash: sealed.manifestHash ?? '',
    importsRoot: 'c'.repeat(64),
    objectsRoot: 'd'.repeat(64),
    drainReceiptHash: creationSourceDrainReceiptHash(drain),
    retirementRoot: 'e'.repeat(64),
  }
  const record: CreationSourceActivationRecord = CreationSourceActivationRecordSchema.parse({
    version: 'creation-source-operation-v2',
    command,
    audit: {
      actorId,
      actorSessionId: randomUUID(),
      userVersion: 1,
      role: 'admin',
      checkedAt: '2027-01-01T00:00:00.000Z',
      validUntil: '2027-01-01T00:00:02.000Z',
    },
    manifest: {
      ...sealed,
      revision: 4,
      state: 'activated',
      updatedAt: createdAt,
      chainHash: creationSourceActivationChainHash(command, sealed.chainHash),
    },
    proof: {
      drain,
      imports: { keys: 0, commits: 0, root: command.importsRoot },
      objects: { measured: 0, root: command.objectsRoot },
      retirementRoot: command.retirementRoot,
      skipped: sealed.skipped ?? null,
      acceptedSkips: null,
      importedRows: 0,
      erasedDuringFreeze: 0,
      native: {
        projection: 'native-canonical-v1',
        subjects: 0,
        rows: 0,
        intents: 0,
        baselineHash: creationCutValueHash('native_baseline', []),
      },
    },
    before: { mode: 'frozen', version: 1, operationId: freeze.operationId },
    after: { mode: 'canonical', version: 2, operationId },
    createdAt,
  })
  const row: unknown[] = [
    operationId,
    actorId,
    record.audit.actorSessionId,
    creationSourceActivationRequestHash(actorId, record.command),
    'canonical',
    2,
    record,
    creationHistoryValueHash('source_operation_record', record),
    '2027-01-01T00:00:00.000Z',
    createdAt,
  ]
  return { record, row }
}
