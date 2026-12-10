import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { CreationCutManifestCommand } from '@sistemazero/core/creations/creation-source-cut'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import {
  type CreationCutInventory,
  CreationCutInventorySchema,
  CreationCutInventorySubjectSchema,
  type CreationCutMeasured,
} from '../../src/domain/creations/creation-cut-inventory'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import {
  readCreationCutInventory,
  withCreationCutInventoryTransaction,
} from '../../src/infrastructure/persistence/drizzle/creation-cut-inventory'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { hasUnanchoredSubjectHistoryOn } from '../../src/infrastructure/persistence/drizzle/unanchored-subject-history'
import { seedCreationCutInventoryFixture } from '../support/creation-cut-inventory-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Virada, lote V0, no Postgres real com todas as migrations do Members: o inventário conta cada
 * classe do conjunto descartável, roda numa transação READ ONLY (uma escrita dentro dela falha) e
 * não muda nada. O CLI roda contra o mesmo banco descartável. Depois, com a fonte pausada e um
 * corte aberto pelos repositórios de verdade, os bloqueios do corte aparecem.
 */
const TABLES = [
  'creations',
  'creation_inventory_floors',
  'studio_sealed_heads',
  'studio_sealed_objects',
  'pinta_causal_units',
  'pinta_causal_objects',
  'creation_subject_bindings',
  'gallery_copy_attempts',
  'learning_creations',
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
  'learning_molda_objects',
  'learning_lesson_creation_objects',
  'numbered_creation_intents',
  'lesson_creation_intents',
  'creation_history_plans',
  'creation_history_items',
  'creation_history_decisions',
  'creation_history_heads',
  'creation_source_controls',
  'creation_source_operations',
  'creation_source_cuts',
  'creation_source_cut_items',
  'creation_source_cut_operations',
  'creation_source_import_objects',
  'creation_subject_generations',
  'subject_domain_origins',
  'canonical_learner_profiles',
  'creation_profile_origins',
  'learner_profile_erasure_fences',
  'creation_subject_erasures',
  'usage_time_days',
  'adult_journey_reached',
] as const

const base = Date.parse('2027-03-12T12:00:00.000Z')
function authority(at: number, actorId: string): CreationHistoryAuthorityInput {
  const actor = { userId: actorId, sessionId: randomUUID() },
    facts = [
      {
        id: actorId,
        account: {
          id: actorId,
          createdAt: '2020-01-01T00:00:00.000001Z',
          status: 'active' as const,
          version: 1,
          removalMarked: false,
        },
        profile: null,
        creation: null,
      },
    ],
    request = { actor, ids: facts.map((f) => f.id) }
  return {
    startedAt: at,
    expectedRequest: request,
    inspection: HistoryIdentityInspectionSchema.parse({
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
      records: facts,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(facts)),
    }),
  }
}

async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
const measure = (rows: number, extra: Partial<CreationCutMeasured> = {}): CreationCutMeasured => ({
  rows,
  tombstones: null,
  inFlight: null,
  reservedAhead: null,
  storedBytes: null,
  ...extra,
})
const v1Table = (inventory: CreationCutInventory, table: string) =>
  inventory.v1.tables.find((entry) => entry.table === table)
const blockers = (inventory: CreationCutInventory) =>
  Object.fromEntries(inventory.blockers.map((blocker) => [blocker.code, blocker.count]))
const notices = (inventory: CreationCutInventory) =>
  Object.fromEntries(inventory.notices.map((notice) => [notice.code, notice.count]))

describe.skipIf(!accessRightsDatabaseUrl)('inventário da virada das criações (Postgres)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let ids: Awaited<ReturnType<typeof seedCreationCutInventoryFixture>>
  const db = () => database.connection.db
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    ids = await seedCreationCutInventoryFixture(database.connection)
  }, 300_000)
  afterAll(async () => {
    await database?.close()
  })

  /** Linhas e conteúdo de cada tabela tocada pelo inventário, para provar que nada mudou. */
  async function fingerprint() {
    const result: Record<string, string> = {}
    for (const table of TABLES) {
      const [row] = await database.connection.sql.unsafe<{ n: number; digest: string }[]>(
        `select count(*)::int as n, coalesce(md5(string_agg(t::text, '|' order by t::text)),'') as digest from members.${table} t`,
      )
      result[table] = `${row?.n}:${row?.digest}`
    }
    return result
  }

  test('conta cada classe, numa transação só leitura, sem mudar nada; o CLI resume sem ids', async () => {
    const before = await fingerprint()
    const { inventory, subjects } = await readCreationCutInventory(db(), { subjects: true })
    expect(await fingerprint()).toEqual(before)
    expect(CreationCutInventorySchema.parse(inventory)).toEqual(inventory)

    expect(inventory.source).toEqual({
      mode: 'legacy',
      version: 0,
      operationId: null,
      operations: 0,
    })
    expect(v1Table(inventory, 'creations')).toEqual({
      table: 'creations',
      kids: measure(7, { tombstones: 0, inFlight: 1, reservedAhead: 1, storedBytes: 550 }),
      adult: measure(2, { tombstones: 1, inFlight: 0, reservedAhead: 0, storedBytes: 100 }),
    })
    expect(v1Table(inventory, 'creation_inventory_floors')).toEqual({
      table: 'creation_inventory_floors',
      kids: measure(1),
      adult: measure(0),
    })
    for (const table of [
      'studio_sealed_heads',
      'studio_sealed_objects',
      'pinta_causal_objects',
    ] as const)
      expect(v1Table(inventory, table)).toEqual({ table, kids: measure(1), adult: measure(0) })
    expect(v1Table(inventory, 'pinta_causal_units')).toEqual({
      table: 'pinta_causal_units',
      kids: measure(1, { inFlight: 1 }),
      adult: measure(0, { inFlight: 0 }),
    })
    expect(v1Table(inventory, 'creation_subject_bindings')).toEqual({
      table: 'creation_subject_bindings',
      kids: measure(2),
      adult: measure(0),
    })
    expect(v1Table(inventory, 'gallery_copy_attempts')).toEqual({
      table: 'gallery_copy_attempts',
      kids: measure(1, { tombstones: 0, inFlight: 1 }),
      adult: measure(1, { tombstones: 1, inFlight: 0 }),
    })
    expect(inventory.v1.tables.map((entry) => entry.table)).toHaveLength(8)
    // 7 itens de criação + o piso de K1 + a unidade e o objeto do Pinta de K2 (as cabeças e os
    // objetos do Estúdio de K1 caem na mesma chave do item).
    expect(inventory.v1.historyKeys).toEqual({ kids: 10, adult: 2 })

    const split = (learnerProfile: number, adultAccount = 0) => ({ learnerProfile, adultAccount })
    expect(inventory.subjects).toEqual({
      owners: split(6, 1),
      anchored: split(1),
      creationsDomainOrigin: split(0),
      unanchoredWithHistory: split(1, 1),
      unanchoredWithoutHistory: split(4),
      fenced: split(1),
      erased: split(1),
      withInFlightReservations: split(2),
      conflictingNamespace: split(1),
      conflicts: {
        multiple_origins: split(1),
        adult_origin_mismatch: split(0),
        anchor_origin_mismatch: split(0),
        canonical_profile_mismatch: split(0),
        journey_account_mismatch: split(0),
      },
      profiles: {
        schoolOrigin: 0,
        legacyFileWriteOrigin: 6,
        withCanonicalRow: 1,
        withoutCanonicalRow: 5,
        sameUuidAsAdultOwner: 1,
      },
      archivedProfiles: { known: false, decision: 'convert' },
    })
    expect(inventory.registry).toEqual({
      generations: { adultAccount: 0, familyProfile: 1, institutionalProfile: 1 },
      creationsDomainOrigins: { adultAccount: 0, familyProfile: 0, institutionalProfile: 0 },
      canonicalProfiles: { family: 1, institutional: 1, deleted: 0 },
      profileOrigins: { institutional: 1, legacyFileWrite: 6 },
      erasureFences: 1,
      subjectErasures: { open: 1, completed: 0 },
    })
    for (const entry of inventory.canonical) {
      const expected = entry.table === 'learning_creations' ? 1 : 0
      expect([
        entry.adultAccount.rows,
        entry.familyProfile.rows,
        entry.institutionalProfile.rows,
      ]).toEqual([0, 0, expected])
    }
    expect(inventory.canonical.find((entry) => entry.table === 'learning_creations')).toEqual({
      table: 'learning_creations',
      adultAccount: measure(0, { tombstones: 0, inFlight: 0, reservedAhead: 0, storedBytes: 0 }),
      familyProfile: measure(0, { tombstones: 0, inFlight: 0, reservedAhead: 0, storedBytes: 0 }),
      institutionalProfile: measure(1, {
        tombstones: 0,
        inFlight: 0,
        reservedAhead: 0,
        storedBytes: 5,
      }),
    })
    expect(inventory.history).toEqual({
      plans: 1,
      items: { kids: 2, adult: 0 },
      decisions: {
        assigned: split(1),
        retainedReview: {
          insufficient_provenance: 0,
          conflicting_namespace: 0,
          orphan: 1,
          missing_current_identity: 0,
          unrecognized: 0,
        },
      },
      heads: { assigned: 0, retainedReview: 1 },
      bindings: { nativeReservation: 1, reviewedHistory: 1 },
    })
    expect(inventory.cut.open).toBe(0)
    expect(inventory.cut.items).toEqual({
      revisions: 0,
      current: 0,
      anchored: 0,
      needsResolution: {
        unclassified: 0,
        retained_review: 0,
        generation_unclassified: 0,
        binding_unproven: 0,
        origin_unproven: 0,
      },
    })
    expect(blockers(inventory)).toEqual({
      source_not_legacy: 0,
      open_cut: 0,
      in_flight_reservations: 2,
      conflicting_namespace: 1,
      unanchored_history: 2,
      canonical_family_rows: 0,
    })
    expect(notices(inventory)).toEqual({
      fenced_subjects: 1,
      erased_subjects: 1,
      same_uuid_profiles: 1,
      profiles_without_canonical_row: 5,
      // Lote V7a: os sete donos menos o cercado e o apagado; nenhum tem a origem creations.
      active_skipped_with_history: 5,
      // Depois da virada: todo histórico do conjunto é de dono V1 ou de sujeito ancorado.
      unanchored_history_without_v1: 0,
    })
    expect(inventory.blocked).toBe(true)

    // A lista por sujeito: ids e estado.
    expect(subjects).not.toBeNull()
    const list = subjects ?? []
    for (const subject of list) CreationCutInventorySubjectSchema.parse(subject)
    const byId = (kind: string, id: string) =>
      list.find((subject) => subject.kind === kind && subject.subjectId === id)
    expect(byId('learner_profile', ids.k1)).toMatchObject({
      state: 'anchored',
      canonicalProfile: 'family',
      profileOrigin: 'legacy_file_write',
      inFlight: 1,
      v1Rows: 4,
      historyKeys: 2,
      conflicts: [],
    })
    expect(byId('learner_profile', ids.k2)).toMatchObject({
      state: 'unanchored_with_history',
      canonicalProfile: 'absent',
      inFlight: 1,
      v1Rows: 3,
      historyKeys: 3,
    })
    expect(byId('learner_profile', ids.k4)).toMatchObject({ fenced: true, erased: false })
    expect(byId('learner_profile', ids.k5)).toMatchObject({ fenced: false, erased: true })
    expect(byId('learner_profile', ids.k6)).toMatchObject({ conflicts: ['multiple_origins'] })
    expect(byId('learner_profile', ids.adult)).toMatchObject({
      sameUuidAsAdultOwner: true,
      state: 'unanchored_clean',
    })
    expect(byId('adult_account', ids.adult)).toMatchObject({
      state: 'unanchored_with_history',
      canonicalProfile: null,
      profileOrigin: null,
      sameUuidAsAdultOwner: false,
      fenced: false,
    })
    expect(byId('learner_profile', ids.k3)).toBeUndefined()
    expect(list).toHaveLength(7)
    // A condição por linha dá o mesmo que a função que o qualify usa, sujeito a sujeito.
    for (const subject of list.filter((entry) => entry.state !== 'anchored')) {
      const identity =
        subject.kind === 'adult_account'
          ? { kind: 'adult_account' as const, accountId: subject.subjectId }
          : {
              kind: 'learner_profile' as const,
              profileId: subject.subjectId,
              creatorAccountSnapshotId: ids.parent,
            }
      expect(await hasUnanchoredSubjectHistoryOn(db(), identity, async () => {})).toBe(
        subject.state === 'unanchored_with_history',
      )
    }

    // A transação é READ ONLY em REPEATABLE READ: uma escrita dentro dela falha e nada fica.
    let settings: Record<string, unknown> | undefined
    const refused = await failure(() =>
      withCreationCutInventoryTransaction(db(), async (tx) => {
        ;[settings] = await tx.execute<Record<string, unknown>>(
          sql`select current_setting('transaction_read_only') as read_only,
            current_setting('transaction_isolation') as isolation, current_setting('TimeZone') as zone`,
        )
        await tx.execute(
          sql`insert into members.learner_profile_erasure_fences (profile_id,operation_id,fenced_at)
            values (${randomUUID()},${randomUUID()},now())`,
        )
      }),
    )
    expect(settings).toEqual({ read_only: 'on', isolation: 'repeatable read', zone: 'UTC' })
    expect(sqlFailureMatches(refused, ['25006'])).toBe(true)
    expect(await fingerprint()).toEqual(before)

    // O CLI contra o mesmo banco descartável: resumo sem ids, objeto e lista só em arquivo.
    const folder = mkdtempSync(path.join(tmpdir(), 'criacoes-corte-'))
    try {
      const json = path.join(folder, 'inventario.json'),
        lista = path.join(folder, 'lista.json')
      const run = (args: string[], env: Record<string, string>) =>
        Bun.spawnSync(['bun', 'scripts/criacoes-corte.ts', ...args], {
          cwd: path.join(import.meta.dir, '../..'),
          env: { PATH: process.env.PATH ?? '', SystemRoot: process.env.SystemRoot ?? '', ...env },
        })
      const refusedRun = run(['inventory'], {})
      expect(refusedRun.exitCode).toBe(2)
      expect(refusedRun.stderr.toString()).toContain('Defina CRIACOES_CORTE_DATABASE_URL')
      const result = run(['inventory', '--json', json, '--lista', lista], {
        CRIACOES_CORTE_DATABASE_URL: database.url,
      })
      const stdout = result.stdout.toString()
      expect(result.stderr.toString()).toBe('')
      expect(result.exitCode).toBe(0)
      expect(stdout).toContain('Situação: com bloqueios')
      expect(stdout).toContain('  - 2 · Reservas V1 em voo (esperar terminar ou vencer)')
      for (const id of Object.values(ids)) expect(stdout).not.toContain(id)
      expect(stdout).not.toContain('postgres:')
      const written = CreationCutInventorySchema.parse(JSON.parse(readFileSync(json, 'utf8')))
      expect({ ...written, takenAt: inventory.takenAt }).toEqual(inventory)
      const listed = JSON.parse(readFileSync(lista, 'utf8')) as { subjects: unknown[] }
      expect(listed.subjects).toEqual(list)
      // Não sobrescreve um arquivo que já existe.
      const again = run(['inventory', '--json', json], {
        CRIACOES_CORTE_DATABASE_URL: database.url,
      })
      expect(again.exitCode).toBe(2)
      expect(again.stderr.toString()).toContain('já existe')
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
    expect(await fingerprint()).toEqual(before)
  }, 120_000)

  test('com a fonte pausada e um corte aberto, a fonte e o corte viram bloqueios', async () => {
    const clock = () => new Date(base),
      actor = randomUUID(),
      input = () => authority(base, actor),
      freezeId = randomUUID()
    await new DrizzleCreationSourceRepository(db(), clock).freeze(input(), {
      id: freezeId,
      action: 'freeze',
      expectedVersion: 0,
    })
    const cuts = new DrizzleCreationSourceCutRepository(db(), clock)
    const opened = await cuts.execute(input(), {
      purpose: 'creation_source_cut_v1',
      action: 'begin',
      id: randomUUID(),
      freeze: { operationId: freezeId, version: 1 },
    })
    const view = opened.operation.result.view
    const capture: Extract<CreationCutManifestCommand, { action: 'capture' }> = {
      purpose: 'creation_source_cut_v1',
      action: 'capture',
      id: randomUUID(),
      cutId: view.id,
      expectedRevision: view.revision,
      after: view.lastCursor,
      limit: 2,
    }
    await cuts.execute(input(), capture)

    const before = await fingerprint()
    const { inventory, subjects } = await readCreationCutInventory(db())
    expect(await fingerprint()).toEqual(before)
    expect(subjects).toBeNull()
    expect(inventory.source).toEqual({
      mode: 'frozen',
      version: 1,
      operationId: freezeId,
      operations: 1,
    })
    expect(inventory.cut.cuts).toEqual({
      capturing: 1,
      captured: 0,
      manifest_sealed: 0,
      aborted: 0,
      activated: 0,
    })
    expect(inventory.cut.open).toBe(1)
    expect(inventory.cut.operations).toMatchObject({ begin: 1, capture: 1, activate: 0 })
    expect(inventory.cut.items.revisions).toBe(2)
    expect(inventory.cut.items.current).toBe(2)
    expect(
      inventory.cut.items.anchored +
        Object.values(inventory.cut.items.needsResolution).reduce((a, b) => a + b, 0),
    ).toBe(2)
    expect(inventory.cut.importObjects).toEqual({ planned: 0, measured: 0 })
    // A captura grava o plano e os itens do histórico.
    expect(inventory.history.plans).toBe(2)
    expect(inventory.history.items.kids + inventory.history.items.adult).toBe(4)
    expect(blockers(inventory)).toMatchObject({ source_not_legacy: 1, open_cut: 1 })
    expect(inventory.blocked).toBe(true)
  }, 120_000)
})
