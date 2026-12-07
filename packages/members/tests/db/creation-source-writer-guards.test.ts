/**
 * Virada, lote V1, no PostgreSQL real (todas as migrations, 0291 incluída): os gravadores V1
 * obedecem a fonte global e a cerca do perfil removido.
 * - `legacy`: os gravadores gravam como antes.
 * - `frozen`: cada gravador V1 recebe o 503 tipado e nada é gravado; a compactação para quieta; o
 *   gravador canônico das ferramentas livres da família e do adulto também recusa (Bloqueio A).
 * - `canonical`: a escrita V1 pede para reabrir (409).
 * - A cerca do perfil (0291): o perfil cercado não insere nem muda linhas V1 (410); o irmão e o adulto
 *   de mesmo UUID seguem; soltar a linha (a retirada do Pinta) segue; o apagamento do sujeito apaga.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { CompactCreationTombstonesService } from '../../src/application/creations/creations.service'
import { CurrentOwnedLessonService } from '../../src/application/creations/current-owned-lesson.service'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
  LearnerProfileRemovedError,
} from '../../src/domain/creations/creation.errors'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import type { CreationUploadInput } from '../../src/domain/ports/creations-repository.port'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { withLegacyCreationMutation } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import { eraseCanonicalSubjectCreationsOn } from '../../src/infrastructure/persistence/drizzle/creation-subject-erasure'
import {
  currentOwnedLessonCreationStore,
  DrizzleCreationsRepository,
} from '../../src/infrastructure/persistence/drizzle/creations.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { DrizzlePintaRetirementRepository } from '../../src/infrastructure/persistence/drizzle/pinta-causal-retirement'
import {
  courses,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { currentOwnedLessonFixture } from '../support/current-owned-lesson-fixture'
import { insertFreeToolLicenseFixture } from '../support/free-tool-license-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { numberedAcceptanceFixture } from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-03-12T12:00:00.000Z'),
  clock = () => new Date(base)
const LIMITS = { maxItemBytes: 1000, maxTotalBytes: 5000, maxItemsPerTool: 20 }
const V1_TABLES = [
  'creations',
  'creation_inventory_floors',
  'studio_sealed_heads',
  'studio_sealed_objects',
  'pinta_causal_units',
  'pinta_causal_objects',
] as const

/** A mesma prova administrativa sintética da bateria do histórico (a pausa só sai por ela). */
function authority(): CreationHistoryAuthorityInput {
  const actorId = randomUUID(),
    actor = { userId: actorId, sessionId: randomUUID() },
    records: HistoryIdentityRecord[] = [
      {
        id: actorId,
        account: {
          id: actorId,
          createdAt: '2026-12-01T00:00:00.000001Z',
          status: 'active',
          version: 1,
          removalMarked: false,
        },
        profile: null,
        creation: null,
      },
    ],
    request = { actor, ids: records.map((record) => record.id) }
  return {
    startedAt: base,
    expectedRequest: request,
    inspection: HistoryIdentityInspectionSchema.parse({
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      },
      records,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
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
async function freeze(db: Database) {
  const accepted = await new DrizzleCreationSourceRepository(db, clock).freeze(authority(), {
    id: randomUUID(),
    action: 'freeze',
    expectedVersion: 0,
  })
  expect(accepted.state).toBe('recorded')
}

/** Os seis gravadores V1 em SQL direto, cada um dentro do embrulho único. */
function writers(db: Database) {
  const run = (
    work: (tx: Parameters<Parameters<Database['transaction']>[0]>[0]) => Promise<unknown>,
  ) => withLegacyCreationMutation(db, work)
  return [
    (id: string, account: string, audience: string) =>
      run((tx) =>
        tx.execute(
          sql`insert into members.creations(id,user_id,account_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at) values(${randomUUID()},${id},${account},${audience},'studio',${randomUUID()},'QA','project',now(),now(),now())`,
        ),
      ),
    (id: string, account: string, audience: string) =>
      run((tx) =>
        tx.execute(
          sql`insert into members.creation_inventory_floors(user_id,account_id,audience,tool,required_version) values(${id},${account},${audience},'molda',1)`,
        ),
      ),
    (id: string, account: string, audience: string) =>
      run(async (tx) => {
        await tx.execute(
          sql`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`,
        )
        return tx.execute(
          sql`insert into members.studio_sealed_heads(user_id,account_id,audience,item_id,generation) values(${id},${account},${audience},${randomUUID()},${randomUUID()})`,
        )
      }),
    (id: string, account: string, audience: string) =>
      run((tx) =>
        tx.execute(
          sql`insert into members.studio_sealed_objects(id,user_id,account_id,audience,item_id,object_key,not_before) values(${randomUUID()},${id},${account},${audience},${randomUUID()},${randomUUID()},now())`,
        ),
      ),
    (id: string, account: string, audience: string) =>
      run((tx) =>
        tx.execute(
          sql`insert into members.pinta_causal_units(user_id,account_id,audience,op_id,intent_hash,state,expires_at) values(${id},${account},${audience},${randomUUID()},${'a'.repeat(64)},'collecting',now() + interval '1 hour')`,
        ),
      ),
    (id: string, account: string, audience: string) =>
      run((tx) =>
        tx.execute(
          sql`insert into members.pinta_causal_objects(id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before) values(${randomUUID()},${id},${account},${audience},${randomUUID()},${randomUUID()},false,now() + interval '1 hour')`,
        ),
      ),
  ]
}
/**
 * O rascunho da aula do adulto no V1 (`currentOwnedLessonCreationStore`) pelo serviço de verdade:
 * o caminho que passa por `withPrivateLearningStorage`, que esconderia o PZ003 se a tradução
 * ficasse do lado de fora (revisão do lote V1).
 */
async function adultLessonDraft(db: Database) {
  const at = new Date(),
    courseId = randomUUID(),
    moduleId = randomUUID(),
    lessonId = randomUUID(),
    blockId = randomUUID()
  await db.insert(courses).values({
    id: courseId,
    slug: `v1-${courseId}`,
    title: 'Curso parental sintético',
    learner: 'parents',
    version: 1,
    audience: 'kids',
    status: 'published',
    createdAt: at,
    updatedAt: at,
  })
  await db
    .insert(modules)
    .values({ id: moduleId, courseId, title: 'Módulo', createdAt: at, updatedAt: at })
  await db.insert(lessons).values({
    id: lessonId,
    moduleId,
    courseId,
    slug: 'aula',
    title: 'Modelo',
    isPublished: true,
    createdAt: at,
    updatedAt: at,
  })
  await db.insert(lessonBlocks).values({
    id: blockId,
    lessonId,
    kind: 'molda',
    contentRevision: 'v1',
    content: { kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' },
  })
  const f = currentOwnedLessonFixture({
    curriculum: {
      courseId,
      courseVersion: 1,
      lessonId,
      blockId,
      blockRevision: 'v1',
      publication: {
        courseId,
        modality: 'recorded' as const,
        structureRevision: null,
        blocks: [{ id: blockId, revision: 'v1', kind: 'molda', sortOrder: 0 }],
      },
    },
  })
  const service = new CurrentOwnedLessonService({
    ...f,
    store: (authority) => currentOwnedLessonCreationStore(db, authority, f.clock),
  })
  return () =>
    service.reserve(
      f.command({
        tool: 'lesson-molda' as const,
        itemId: blockId,
        name: 'Projeto próprio',
        kind: 'model',
        itemUpdatedAt: f.clock().toISOString(),
        bytes: 12,
        baseRevision: 0,
      }),
    )
}
async function v1Rows(db: Database, userId: string, audience = 'kids') {
  const counts: Record<string, number> = {}
  for (const table of V1_TABLES) {
    const [row] = await db.execute<{ count: number }>(
      sql`select count(*)::int as count from ${sql.raw(`members.${table}`)} where user_id=${userId}::uuid and audience=${audience}`,
    )
    counts[table] = row?.count ?? 0
  }
  return counts
}
const upload = (userId: string, accountId: string, itemId: string): CreationUploadInput => ({
  userId,
  accountId,
  tool: 'molda',
  itemId,
  name: 'Casa',
  kind: 'model',
  itemUpdatedAt: clock(),
  now: clock(),
  bytes: 10,
  baseRevision: 0,
  thumb: null,
  formatVersion: 1,
  limits: LIMITS,
})

describe.skipIf(!accessRightsDatabaseUrl)('gravadores V1 e a fonte das criações', () => {
  test('legacy grava como antes; frozen dá 503 tipado sem gravar e para a compactação; o canônico da família e do adulto também recusa', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        kids = new DrizzleCreationsRepository(db, 'kids'),
        adult = new DrizzleCreationsRepository(db, 'adult'),
        compact = new CompactCreationTombstonesService(
          kids,
          () => new Date(base + 365 * 86_400_000),
        ),
        profile = randomUUID(),
        account = randomUUID()
      // legacy: reservar, confirmar, apagar, os seis gravadores e o adulto, como antes.
      const pending = await kids.reserveUpload(upload(profile, account, 'reservada'))
      expect(pending.ok).toBe(true)
      const saved = await kids.reserveUpload(upload(profile, account, 'guardada'))
      if (!saved.ok || !pending.ok) throw new Error('Reserva em legacy recusada')
      expect(
        await kids.commit({
          userId: profile,
          tool: 'molda',
          itemId: 'guardada',
          revision: saved.revision,
          storageRef: 'guardada-1',
          now: clock(),
          limits: LIMITS,
        }),
      ).toMatchObject({ ok: true })
      const tombstone = await kids.reserveUpload(upload(profile, account, 'lapide'))
      if (!tombstone.ok) throw new Error('Reserva da lápide recusada')
      await kids.commit({
        userId: profile,
        tool: 'molda',
        itemId: 'lapide',
        revision: tombstone.revision,
        storageRef: 'lapide-1',
        now: clock(),
        limits: LIMITS,
      })
      expect(
        await kids.softDelete(profile, 'molda', 'lapide', tombstone.revision, clock()),
      ).toMatchObject({
        deleted: true,
      })
      expect((await adult.reserveUpload(upload(account, account, 'adulta'))).ok).toBe(true)
      for (const write of writers(db)) await write(profile, account, 'kids')
      expect(await compact.execute()).toEqual({ compacted: 1 })
      // O rascunho da aula do adulto no V1, pelo serviço de verdade.
      expect((await (await adultLessonDraft(db))()).result).toMatchObject({ revision: 1 })
      const pausedDraft = await adultLessonDraft(db)

      await freeze(db)
      const before = await v1Rows(db, profile),
        beforeAdult = await v1Rows(db, account, 'adult')
      const refusals = [
        await failure(() => kids.reserveUpload(upload(profile, account, 'nova'))),
        await failure(() =>
          kids.commit({
            userId: profile,
            tool: 'molda',
            itemId: 'reservada',
            revision: pending.revision,
            storageRef: 'reservada-1',
            now: clock(),
            limits: LIMITS,
          }),
        ),
        await failure(() => kids.softDelete(profile, 'molda', 'guardada', saved.revision, clock())),
        await failure(() => adult.reserveUpload(upload(account, account, 'adulta-nova'))),
        // Revisão do lote V1: antes, `withPrivateLearningStorage` trocava o PZ003 por
        // LEARNING_STORAGE_UNAVAILABLE neste caminho.
        await failure(pausedDraft),
      ]
      for (const write of writers(db))
        refusals.push(await failure(() => write(profile, account, 'kids')))
      for (const refusal of refusals) {
        expect(refusal).toBeInstanceOf(CreationSourceMigratingError)
        expect(refusal).not.toHaveProperty('cause')
      }
      expect(await v1Rows(db, profile)).toEqual(before)
      expect(await v1Rows(db, account, 'adult')).toEqual(beforeAdult)
      expect(await kids.get(profile, 'molda', 'guardada')).toMatchObject({
        revision: saved.revision,
      })
      // A compactação para quieta (200, zero), sem falhar o cron.
      expect(await compact.execute()).toEqual({ compacted: 0 })

      // Bloqueio A: o gravador canônico livre da família e do adulto recusa na pausa.
      const creator = randomUUID()
      const child = learningCreationContextFixture({
        kind: 'learner_profile',
        profileId: randomUUID(),
        creatorAccountSnapshotId: creator,
        authorizerAccountId: randomUUID(),
        familyId: randomUUID(),
        financialOriginAccountId: randomUUID(),
        clock,
        authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
      })
      const grown = learningCreationContextFixture({
        kind: 'adult_account',
        accountId: creator,
        role: 'customer',
        clock,
        authCreatedAtUTC6: '2026-10-01T12:00:00.654321Z',
      })
      const payer = child.financialOrigin.accountId
      if (!payer) throw new Error('Origem financeira obrigatória nesta prova.')
      await insertFreeToolLicenseFixture(db, { payer, ref: 'molda', at: clock() })
      await insertFreeToolLicenseFixture(db, { payer: creator, ref: 'adult-molda', at: clock() })
      const native = new DrizzleCanonicalLearningCreationsRepository(db, clock)
      for (const context of [child, grown]) {
        const refused = await failure(() =>
          native.reserve(context, {
            tool: 'molda',
            itemId: randomUUID(),
            name: 'Obra',
            kind: 'model',
            itemUpdatedAt: clock(),
            bytes: 10,
            thumb: null,
            baseRevision: 0,
            formatVersion: 1,
            limits: LIMITS,
            numberedIntent: numberedAcceptanceFixture(),
          }),
        )
        expect(refused).toBeInstanceOf(CreationSourceMigratingError)
      }
      const [canonical] = await db.execute<{ count: number }>(
        sql`select count(*)::int as count from members.learning_creations`,
      )
      expect(canonical?.count).toBe(0)
    } finally {
      await database.close()
    }
  }, 120000)

  test('canonical: a escrita V1 pede para reabrir (409) e nada é gravado', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        kids = new DrizzleCreationsRepository(db, 'kids'),
        profile = randomUUID(),
        account = randomUUID()
      await freeze(db)
      // Simula a ativação da V7 neste banco descartável: a CHECK de hoje só aceita `frozen/1`.
      const activation = randomUUID()
      await database.connection.sql.unsafe(
        'alter table members.creation_source_operations drop constraint creation_source_operations_state_check',
      )
      await database.connection.sql`insert into members.creation_source_operations
        (id,actor_id,actor_session_id,request_hash,mode,version,record,record_hash,created_at)
        values (${activation},${randomUUID()},${randomUUID()},${'a'.repeat(64)},'canonical',2,'{}'::jsonb,${'b'.repeat(64)},now())`
      await database.connection.sql`update members.creation_source_controls
        set mode='canonical', version=2, operation_id=${activation} where id='creations'`
      const draft = await adultLessonDraft(db)
      const refusals = [
        await failure(() => kids.reserveUpload(upload(profile, account, 'nova'))),
        // O rascunho da aula do adulto no V1 também pede para reabrir (antes: 503 genérico).
        await failure(draft),
      ]
      for (const write of writers(db))
        refusals.push(await failure(() => write(profile, account, 'kids')))
      for (const refusal of refusals) {
        expect(refusal).toBeInstanceOf(CreationReopenRequiredError)
        expect(refusal).not.toHaveProperty('cause')
      }
      expect(Object.values(await v1Rows(db, profile)).every((count) => count === 0)).toBe(true)
      expect(await new CompactCreationTombstonesService(kids, clock).execute()).toEqual({
        compacted: 0,
      })
    } finally {
      await database.close()
    }
  }, 120000)

  test('perfil cercado: 410 nos gravadores V1, irmão e adulto seguem, a retirada solta e o apagamento apaga', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        sqlc = database.connection.sql,
        fenced = randomUUID(),
        removed = randomUUID(),
        sibling = randomUUID(),
        account = randomUUID(),
        unit = randomUUID(),
        item = randomUUID()
      // Antes da cerca: uma unidade do Pinta em voo já vencida, a criação com a reserva dela e um
      // objeto esperando a retirada.
      await sqlc.begin(async (tx) => {
        await tx`select set_config('members.pinta_graph_writer','unit-v1',true)`
        await tx`insert into members.pinta_causal_units(user_id,account_id,audience,op_id,intent_hash,state,expires_at)
          values(${fenced},${account},'kids',${unit},${'c'.repeat(64)},'collecting',now() - interval '1 hour')`
        await tx`insert into members.creations(id,user_id,account_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at,last_reserved_revision,pending_revision,pending_unit)
          values(${randomUUID()},${fenced},${account},'kids','pinta',${item},'Mapa','tilemap',now(),now(),now(),1,1,${unit})`
        await tx`insert into members.pinta_causal_objects(id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before)
          values(${randomUUID()},${fenced},${account},'kids',${item},${`creations/${fenced}/pinta/${item}/units/x/1.json.gz`},false,now() - interval '1 hour')`
      })
      // A cerca da exclusão (perfil só legado) e um perfil com a linha canônica excluída.
      await sqlc`insert into members.learner_profile_erasure_fences(profile_id,operation_id,fenced_at) values(${fenced},${randomUUID()},now())`
      await sqlc`insert into members.canonical_learner_profiles(profile_id,creator_account_snapshot_id,created_at,deleted_at) values(${removed},${account},now(),now())`
      const before = await v1Rows(db, fenced)
      for (const write of writers(db)) {
        for (const owner of [fenced, removed]) {
          const refusal = await failure(() => write(owner, account, 'kids'))
          expect(refusal).toBeInstanceOf(LearnerProfileRemovedError)
          expect(refusal).not.toHaveProperty('cause')
        }
        // O irmão e o adulto com o mesmo UUID do perfil cercado seguem gravando.
        await write(sibling, account, 'kids')
        await write(fenced, account, 'adult')
      }
      expect(await v1Rows(db, fenced)).toEqual(before)
      expect(Object.values(await v1Rows(db, removed)).every((count) => count === 0)).toBe(true)
      expect(Object.values(await v1Rows(db, sibling)).every((count) => count === 1)).toBe(true)
      // Mudar o conteúdo da linha do perfil cercado também recusa.
      expect(
        await failure(() =>
          withLegacyCreationMutation(db, async (tx) => {
            await tx.execute(sql`select set_config('members.pinta_graph_writer','unit-v1',true)`)
            await tx.execute(
              sql`update members.creations set name='Outro' where user_id=${fenced}::uuid and audience='kids'`,
            )
          }),
        ),
      ).toBeInstanceOf(LearnerProfileRemovedError)
      // Soltar a linha segue: a retirada do Pinta vence a unidade, zera a reserva e arrenda o objeto.
      const retirement = new DrizzlePintaRetirementRepository(db)
      const job = await retirement.claim(clock(), new Date(base - 600_000))
      expect(job?.objectKeys).toEqual([`creations/${fenced}/pinta/${item}/units/x/1.json.gz`])
      // A unidade vencida (e já antiga para o relógio da prova) sai na mesma passada; a criação
      // fica com a reserva zerada.
      const [released] = await sqlc`select pending_unit, pending_revision from members.creations
        where user_id=${fenced} and audience='kids' and item_id=${item}`
      expect(released).toMatchObject({ pending_unit: null, pending_revision: null })
      const units = await sqlc`select state from members.pinta_causal_units where op_id=${unit}`
      expect(units.every((row) => row.state === 'expired')).toBe(true)
      const [leased] = await sqlc`select attempts, locked_at from members.pinta_causal_objects
        where user_id=${fenced} and audience='kids'`
      expect(leased?.attempts).toBe(1)
      expect(leased?.locked_at).not.toBeNull()
      // O apagamento do sujeito (o mesmo que o par da exclusão da criança chama) apaga o V1 todo.
      const receipt = await db.transaction((tx) =>
        eraseCanonicalSubjectCreationsOn(
          tx,
          { kind: 'learner_profile', profileId: fenced, creatorAccountSnapshotId: null },
          async () => {},
          { now: clock() },
        ),
      )
      expect(receipt.pending).toEqual([])
      expect(Object.values(await v1Rows(db, fenced)).every((count) => count === 0)).toBe(true)
      expect(Object.values(await v1Rows(db, fenced, 'adult')).every((count) => count === 1)).toBe(
        true,
      )
      expect(Object.values(await v1Rows(db, sibling)).every((count) => count === 1)).toBe(true)
    } finally {
      await database.close()
    }
  }, 120000)

  test('as seis tabelas V1 têm o gatilho da fonte e o do perfil; a função da 0291 está no ar', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const rows = await database.connection.sql<{ table: string; fn: string }[]>`
        select c.relname as table, p.proname as fn from pg_trigger t
        join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
        join pg_proc p on p.oid=t.tgfoid
        where n.nspname='members' and not t.tgisinternal
          and p.proname in ('legacy_creation_profile_fence','guard_legacy_creation_source')`
      const fenced = rows.filter((row) => row.fn === 'legacy_creation_profile_fence')
      const guarded = rows.filter((row) => row.fn === 'guard_legacy_creation_source')
      expect(fenced.map((row) => row.table).sort()).toEqual([...V1_TABLES].sort())
      expect(guarded.map((row) => row.table).sort()).toEqual([...V1_TABLES].sort())
      const [fn] = await database.connection.sql<{ source: string }[]>`
        select prosrc as source from pg_proc where proname='legacy_creation_profile_fence'`
      expect(fn?.source).toContain("ERRCODE = 'PZ005'")
    } finally {
      await database.close()
    }
  }, 120000)
})
