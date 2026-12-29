import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CreationCutViewSchema,
  creationCutInitialHash,
  creationCutRequestHash,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import {
  CREATION_SOURCE_DRAIN_GRACE_MS,
  CreationCutOperationRecordSchema,
  CreationSourceActivationRecordSchema,
  creationCutManifestHash,
  creationCutSkipsSummary,
  creationSourceActivationChainHash,
  creationSourceDrainReceiptHash,
} from '../../src/domain/creations/creation-source-cut'

/** Virada, lote V7a: o selo com os pulados, a ativação e a desativação nos recibos do corte. */
const sha = 'a'.repeat(64)
const actorId = randomUUID()
const cutId = randomUUID()
const freeze = { operationId: randomUUID(), version: 1 as const }
const at = (n: number) => `2026-12-08T10:00:0${n}.000123Z`

const captured = CreationCutViewSchema.parse({
  id: cutId,
  freeze,
  revision: 2,
  state: 'captured',
  chainHash: creationCutInitialHash(cutId, freeze),
  manifestHash: null,
  lastCursor: null,
  endReached: true,
  pageCount: 1,
  itemCount: 3,
  unresolvedCount: 2,
  createdAt: at(0),
  updatedAt: at(1),
})
const skipsOf = (unresolved: number) =>
  creationCutSkipsSummary(
    Array.from({ length: unresolved }, (_, index) => ({
      keyHash: String(index).repeat(64),
      itemHash: sha,
      subjectKind: 'learner_profile' as const,
      subjectId: randomUUID(),
      reason: 'not_anchored' as const,
      classification: 'needs_resolution' as const,
    })),
  )

function record(command: Record<string, unknown>, beforeView: unknown, view: unknown, n: number) {
  return {
    version: 'creation-source-cut-operation-v1',
    actorId,
    command,
    requestHash: creationCutRequestHash(actorId, command),
    beforeView,
    result: { view, items: [] },
    createdAt: at(n),
  }
}

function sealRecord(skips = skipsOf(2), expected: unknown = skips) {
  const command = {
    purpose: 'creation_source_cut_v1',
    action: 'seal_manifest',
    id: randomUUID(),
    cutId,
    expectedRevision: 2,
    expectedChainHash: captured.chainHash,
    ...(expected ? { expectedSkips: expected } : {}),
  }
  const manifestHash = creationCutManifestHash({
    freeze,
    chainHash: captured.chainHash,
    itemCount: 3,
    itemsRoot: sha,
    skipped: skips,
  })
  const view = {
    ...captured,
    revision: 3,
    state: 'manifest_sealed',
    manifestHash,
    skipped: skips,
    updatedAt: at(2),
    chainHash: creationCutValueHash('seal', {
      previousHash: captured.chainHash,
      operationId: command.id,
      manifestHash,
    }),
  }
  return { command, view, record: record(command, captured, view, 2) }
}

describe('virada, lote V7a: os recibos do selo, da ativação e da desativação', () => {
  test('o selo aceita pendência só quando todas são de sujeitos pulados, iguais à prévia', () => {
    const ok = sealRecord()
    expect(CreationCutOperationRecordSchema.safeParse(ok.record).success).toBe(true)
    // Uma pendência de sujeito ativo: o selo não fecha.
    const active = sealRecord(skipsOf(1))
    expect(CreationCutOperationRecordSchema.safeParse(active.record).success).toBe(false)
    // Os pulados da prévia têm de ser os do selo.
    const changed = sealRecord(skipsOf(2), skipsOf(2))
    expect(CreationCutOperationRecordSchema.safeParse(changed.record).success).toBe(false)
    const missing = sealRecord(skipsOf(2), null)
    expect(CreationCutOperationRecordSchema.safeParse(missing.record).success).toBe(false)
  })

  test('a ativação sai do selo com a mesma coorte; a desativação volta ao selo', () => {
    const sealed = CreationCutViewSchema.parse(sealRecord().view)
    const activate = {
      purpose: 'creation_source_cut_v1' as const,
      action: 'activate' as const,
      id: randomUUID(),
      cutId,
      expectedRevision: 3,
      freeze,
      manifestHash: sealed.manifestHash ?? '',
      importsRoot: sha,
      objectsRoot: sha,
      drainReceiptHash: sha,
      retirementRoot: sha,
    }
    const activated = {
      ...sealed,
      revision: 4,
      state: 'activated',
      updatedAt: at(3),
      chainHash: creationSourceActivationChainHash(activate, sealed.chainHash),
    }
    expect(
      CreationCutOperationRecordSchema.safeParse(record(activate, sealed, activated, 3)).success,
    ).toBe(true)
    expect(
      CreationCutOperationRecordSchema.safeParse(
        record({ ...activate, manifestHash: 'b'.repeat(64) }, sealed, activated, 3),
      ).success,
    ).toBe(false)
    expect(
      CreationCutOperationRecordSchema.safeParse(
        record(activate, sealed, { ...activated, skipped: skipsOf(2) }, 3),
      ).success,
    ).toBe(false)
    expect(
      CreationCutOperationRecordSchema.safeParse(
        record({ ...activate, expectedRevision: 2 }, captured, { ...activated, revision: 3 }, 3),
      ).success,
    ).toBe(false)

    const before = CreationCutViewSchema.parse(activated)
    const deactivate = {
      purpose: 'creation_source_cut_v1' as const,
      action: 'deactivate' as const,
      id: randomUUID(),
      cutId,
      expectedRevision: 4,
      activationOperationId: activate.id,
      expectedChainHash: before.chainHash,
    }
    const back = {
      ...before,
      revision: 5,
      state: 'manifest_sealed',
      updatedAt: at(4),
      chainHash: creationSourceActivationChainHash(deactivate, before.chainHash),
    }
    expect(
      CreationCutOperationRecordSchema.safeParse(record(deactivate, before, back, 4)).success,
    ).toBe(true)
    expect(
      CreationCutOperationRecordSchema.safeParse(
        record({ ...deactivate, expectedChainHash: sha }, before, back, 4),
      ).success,
    ).toBe(false)
    // Desativar só sai de `activated`.
    expect(
      CreationCutOperationRecordSchema.safeParse(
        record({ ...deactivate, expectedRevision: 3 }, sealed, { ...back, revision: 4 }, 4),
      ).success,
    ).toBe(false)
  })

  test('o registro da ativação (V2) liga a prova ao comando e ao manifesto ativado', () => {
    const sealed = CreationCutViewSchema.parse(sealRecord().view)
    const drain = {
      freezeOperationId: freeze.operationId,
      frozenAt: at(0),
      graceMs: CREATION_SOURCE_DRAIN_GRACE_MS,
      uploadUrlTtlSeconds: 600,
      guard: 'guard_legacy_creation_source' as const,
    }
    const id = randomUUID()
    const command = {
      purpose: 'creation_source_cut_v1' as const,
      action: 'activate' as const,
      id,
      cutId,
      expectedRevision: 3,
      freeze,
      manifestHash: sealed.manifestHash ?? '',
      importsRoot: 'c'.repeat(64),
      objectsRoot: 'd'.repeat(64),
      drainReceiptHash: creationSourceDrainReceiptHash(drain),
      retirementRoot: 'e'.repeat(64),
    }
    const manifest = {
      ...sealed,
      revision: 4,
      state: 'activated' as const,
      updatedAt: at(5),
      chainHash: creationSourceActivationChainHash(command, sealed.chainHash),
    }
    const activation = {
      version: 'creation-source-operation-v2',
      command,
      audit: {
        actorId,
        actorSessionId: randomUUID(),
        userVersion: 1,
        role: 'admin',
        checkedAt: '2026-12-08T10:00:05.000Z',
        validUntil: '2026-12-08T10:00:07.000Z',
      },
      manifest,
      proof: {
        drain,
        imports: { keys: 3, commits: 1, root: command.importsRoot },
        objects: { measured: 2, root: command.objectsRoot },
        retirementRoot: command.retirementRoot,
        skipped: sealed.skipped ?? null,
        acceptedSkips: null,
        importedRows: 4,
        erasedDuringFreeze: 0,
        native: {
          projection: 'native-canonical-v1',
          subjects: 0,
          rows: 0,
          intents: 0,
          baselineHash: sha,
        },
      },
      before: { mode: 'frozen', version: 1, operationId: freeze.operationId },
      after: { mode: 'canonical', version: 2, operationId: id },
      createdAt: at(5),
    }
    expect(CreationSourceActivationRecordSchema.safeParse(activation).success).toBe(true)
    const accepted = {
      ...activation,
      command: { ...command, acceptedSkipsRoot: 'f'.repeat(64) },
      proof: { ...activation.proof, acceptedSkips: { subjects: 2, root: 'f'.repeat(64) } },
    }
    expect(CreationSourceActivationRecordSchema.safeParse(accepted).success).toBe(true)
    for (const broken of [
      { ...activation, proof: { ...activation.proof, drain: { ...drain, frozenAt: at(1) } } },
      {
        ...activation,
        proof: { ...activation.proof, imports: { keys: 3, commits: 1, root: sha } },
      },
      { ...activation, proof: { ...activation.proof, skipped: null } },
      { ...activation, after: { ...activation.after, operationId: randomUUID() } },
      // A aceitação dos pulados ativos fica na prova só com a raiz do comando.
      {
        ...activation,
        proof: { ...activation.proof, acceptedSkips: { subjects: 1, root: sha } },
      },
      { ...activation, command: { ...command, acceptedSkipsRoot: sha } },
      { ...activation, manifest: { ...manifest, state: 'manifest_sealed' } },
    ])
      expect(CreationSourceActivationRecordSchema.safeParse(broken).success).toBe(false)
  })

  test('a raiz dos pulados não depende da ordem de entrada e conta as pendências', () => {
    const entries = [
      {
        keyHash: 'b'.repeat(64),
        itemHash: sha,
        subjectKind: 'adult_account' as const,
        subjectId: randomUUID(),
        reason: 'fenced' as const,
        classification: 'anchored' as const,
      },
      {
        keyHash: 'a'.repeat(64),
        itemHash: sha,
        subjectKind: 'learner_profile' as const,
        subjectId: randomUUID(),
        reason: 'same_uuid' as const,
        classification: 'needs_resolution' as const,
      },
    ]
    const one = creationCutSkipsSummary(entries),
      two = creationCutSkipsSummary([...entries].reverse())
    expect(one).toEqual(two)
    expect(one).toMatchObject({ items: 2, unresolved: 1 })
  })
})
