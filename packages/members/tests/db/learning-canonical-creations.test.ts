import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PINTA_PALETTE_LIBRARY_ITEM_ID } from '@sistemazero/core/creations'
import { PINTA_PALETTE_WRITE_PROTOCOL } from '@sistemazero/core/creations/pinta-palette-writer'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import type { LearningCreationUpload } from '../../src/domain/ports/learning-creations-repository.port'
import { canonicalCreationSqlStore } from '../../src/infrastructure/persistence/drizzle/creation-sql-store'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import {
  DrizzleCanonicalLearningCreationsRepository,
  DrizzleLearningCreationsRepository,
} from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import {
  learningAudience,
  learningSubjectCoordinates,
} from '../../src/infrastructure/persistence/drizzle/learning-subject-coordinates'
import { bumpPintaEpoch } from '../../src/infrastructure/persistence/drizzle/pinta-causal-scope'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  creationInventoryFloors,
  creations,
  learningCreationInventoryFloors,
  learningCreations,
  learningPintaCausalObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const at = Date.parse('2027-03-10T12:00:00.000Z'),
  clock = () => new Date(at)
const limits = { maxItemBytes: 1000, maxTotalBytes: 2000, maxItemsPerTool: 10 }
const baseline = process.env.CANONICAL_CREATIONS_BASELINE === 'legacy-bound'
describe.skipIf(!accessRightsDatabaseUrl)('P1-02 U1b: stores canônicos de criações', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const db = () => database.connection.db
  const native = (readClock = clock) =>
    baseline
      ? new DrizzleLearningCreationsRepository(db(), readClock)
      : new DrizzleCanonicalLearningCreationsRepository(db(), readClock)
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  // Fatos Auth de protocolo identificados: o teste é de SQL/stores, não da emissão da sessão.
  function fixture(shared = true) {
    const creator = randomUUID(),
      profileId = shared ? creator : randomUUID(),
      authorizer = randomUUID(),
      sessionId = randomUUID()
    const child: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { userId: authorizer, profileId, sessionId },
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
        authorizationVersion: 1,
        checkedAt: clock().toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
        verifiedActor: {
          kind: 'learner',
          actorId: authorizer,
          sessionId,
          effectiveProfileId: profileId,
          familyId: randomUUID(),
          supportCaseId: null,
          authorizationVersion: 1,
        },
      },
    }
    const adult: LearningStorageContext = {
      kind: 'adult_account',
      accountId: creator,
      executionWindow: {
        checkedAt: clock().toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
    }
    return { creator, profileId, authorizer, child, adult }
  }
  const command = (name = 'Obra canônica'): LearningCreationUpload => ({
    tool: 'molda',
    itemId: randomUUID(),
    name,
    kind: 'model',
    itemUpdatedAt: clock(),
    bytes: 20,
    thumb: null,
    baseRevision: 0,
    formatVersion: 1,
    limits,
  })
  const palette = (): LearningCreationUpload => ({
    ...command('Paletas'),
    tool: 'pinta',
    itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
    kind: 'palette-library',
    paletteWrite: { protocol: PINTA_PALETTE_WRITE_PROTOCOL, baseGeneration: null },
  })
  async function failure(run: () => Promise<unknown>) {
    try {
      await run()
      return null
    } catch (error) {
      return error
    }
  }
  test('adulto regular antigo na Kids, adulto canônico e criança igual conservam três pisos e paletas independentes', async () => {
    const f = fixture(),
      legacy = new DrizzleCreationsRepository(db(), 'kids'),
      input = palette()
    const old = await legacy.reserveUpload({
      ...input,
      userId: f.creator,
      accountId: f.creator,
      now: clock(),
    })
    if (!old.ok || !old.paletteTicket)
      throw new Error('A fonte exige ticket real da paleta antiga.')
    // Prova da persistência do protocolo: a verificação de bytes R2 é outra unidade, não um Auth fake.
    expect(
      await legacy.commit({
        userId: f.creator,
        tool: 'pinta',
        itemId: input.itemId,
        revision: old.revision,
        storageRef: 'não usado pelo protocolo de paleta',
        now: clock(),
        limits,
        paletteProof: { accountId: f.creator, ticket: old.paletteTicket, sha256: 'a'.repeat(64) },
      }),
    ).toMatchObject({ ok: true })
    const oldRows = await db().select().from(creations).where(eq(creations.userId, f.creator)),
      oldFloors = await db()
        .select()
        .from(creationInventoryFloors)
        .where(eq(creationInventoryFloors.userId, f.creator))
    const childReservation = await native().reserve(f.child, palette()),
      adultReservation = await native().reserve(f.adult, palette())
    if (
      !childReservation.ok ||
      !childReservation.paletteTicket ||
      !adultReservation.ok ||
      !adultReservation.paletteTicket
    )
      throw new Error('As duas identidades reais precisam de intenções distintas.')
    expect(
      await native().commit(f.child, {
        tool: 'pinta',
        itemId: input.itemId,
        revision: childReservation.revision,
        limits,
        paletteProof: { ticket: childReservation.paletteTicket, sha256: 'b'.repeat(64) },
      }),
    ).toMatchObject({ ok: true })
    expect(
      await native().commit(f.adult, {
        tool: 'pinta',
        itemId: input.itemId,
        revision: adultReservation.revision,
        limits,
        paletteProof: { ticket: adultReservation.paletteTicket, sha256: 'c'.repeat(64) },
      }),
    ).toMatchObject({ ok: true })
    const heads = await db()
      .select()
      .from(learningCreationInventoryFloors)
      .where(eq(learningCreationInventoryFloors.userId, f.creator))
    expect(new Set(heads.map((h) => h.subjectKind))).toEqual(
      new Set(['adult_account', 'learner_profile']),
    )
    expect(new Set(heads.map((h) => h.paletteGeneration)).size).toBe(2)
    expect(
      await native().paletteTicket(f.child, {
        nonce: childReservation.paletteTicket.nonce,
        revision: 1,
      }),
    ).toMatchObject({ committed: true })
    expect(
      await native().paletteTicket(f.adult, {
        nonce: adultReservation.paletteTicket.nonce,
        revision: 1,
      }),
    ).toMatchObject({ committed: true })
    expect(await db().select().from(creations).where(eq(creations.userId, f.creator))).toEqual(
      oldRows,
    )
    expect(
      await db()
        .select()
        .from(creationInventoryFloors)
        .where(eq(creationInventoryFloors.userId, f.creator)),
    ).toEqual(oldFloors)
    const records = await db()
      .select()
      .from(learningCreations)
      .where(eq(learningCreations.userId, f.creator))
    expect(records).toHaveLength(2)
    expect(new Set(records.map((r) => r.storageRef)).size).toBe(2)
  })
  test('criança sob B ignora cerca do criador A e não lê a obra antiga sem importação explícita', async () => {
    const f = fixture(),
      input = command(),
      legacy = new DrizzleCreationsRepository(db(), 'kids')
    expect(
      await legacy.reserveUpload({
        ...input,
        userId: f.creator,
        accountId: f.creator,
        now: clock(),
      }),
    ).toMatchObject({ ok: true })
    await db().insert(accountDeletionFences).values({ accountId: f.creator, createdAt: clock() })
    expect(await native().get(f.child, { tool: input.tool, itemId: input.itemId })).toBeNull()
    expect(await native().reserve(f.child, input)).toMatchObject({ ok: true })
    expect(await native().get(f.child, { tool: input.tool, itemId: input.itemId })).toMatchObject({
      accountId: f.creator,
      revision: 0,
    })
    expect(await db().select().from(creations).where(eq(creations.userId, f.creator))).toHaveLength(
      1,
    )
  })
  test('origem adulterada no store canônico é recusada sem adotar o autorizador', async () => {
    const f = fixture(false),
      input = command()
    expect(await native().reserve(f.child, input)).toMatchObject({ ok: true })
    await db()
      .update(learningCreations)
      .set({ accountId: randomUUID() })
      .where(eq(learningCreations.userId, f.profileId))
    expect(
      await failure(() => native().get(f.child, { tool: input.tool, itemId: input.itemId })),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
  })
  test('reserva e quota não materializam fonte legada e usam chave numerada nova por sujeito', async () => {
    const f = fixture(),
      input = command(),
      repo = native(),
      reserved = await repo.reserve(f.child, input)
    if (!reserved.ok) throw new Error('Reserva canônica esperada.')
    expect(
      await repo.commit(f.child, {
        tool: input.tool,
        itemId: input.itemId,
        revision: reserved.revision,
        limits,
      }),
    ).toMatchObject({ ok: true })
    expect(await repo.usage(f.child)).toMatchObject({ totalBytes: 20, countByTool: { molda: 1 } })
    const row = await repo.get(f.child, { tool: input.tool, itemId: input.itemId })
    expect(row?.storageRef?.startsWith('subject-creations/v1/learner_profile/')).toBe(true)
    expect(
      await db().select().from(creations).where(eq(creations.userId, f.profileId)),
    ).toHaveLength(0)
  })
  test('prazo original durante INSERT reverte índice, objetos e perfil materializado', async () => {
    const f = fixture(false),
      started = Date.now(),
      liveClock = () => new Date(at + Date.now() - started),
      name = `canonical_creation_expiry_${randomUUID().replaceAll('-', '')}`
    const context: LearningStorageContext = {
      ...f.child,
      executionWindow: {
        checkedAt: clock().toISOString(),
        validUntil: new Date(at + 100).toISOString(),
      },
    }
    await database.connection.sql.unsafe(
      `create function public.${name}() returns trigger language plpgsql as $$ begin if NEW.subject_id='${f.profileId}'::uuid then perform pg_sleep(0.2); end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      `create trigger ${name} before insert on members.learning_creations for each row execute function public.${name}()`,
    )
    try {
      expect(await failure(() => native(liveClock).reserve(context, palette()))).toBeInstanceOf(
        LearningIdentityUnavailableError,
      )
      expect(
        await db()
          .select()
          .from(learningCreations)
          .where(eq(learningCreations.userId, f.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(learningPintaCausalObjects)
          .where(eq(learningPintaCausalObjects.userId, f.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.profileId)),
      ).toHaveLength(0)
    } finally {
      await database.connection.sql.unsafe(`drop trigger ${name} on members.learning_creations`)
      await database.connection.sql.unsafe(`drop function public.${name}()`)
    }
  })
  test('a mesma primitiva de época mantém bigint e não incrementa o piso de outro sujeito ou da fonte', async () => {
    const f = fixture(),
      oldActor = { userId: f.creator, accountId: f.creator, audience: 'kids' as const }
    expect(await bumpPintaEpoch(db(), oldActor, true, 6)).toBe(1n)
    const advance = (context: LearningStorageContext) =>
      withLearningStorageWrite(db(), context, clock, (tx, identity) =>
        bumpPintaEpoch(
          tx,
          { ...learningSubjectCoordinates(identity), audience: learningAudience(identity.kind) },
          true,
          6,
          canonicalCreationSqlStore(identity),
        ),
      )
    expect(await advance(f.child)).toBe(1n)
    expect(await advance(f.child)).toBe(2n)
    expect(await advance(f.adult)).toBe(1n)
    const old = await db()
      .select()
      .from(creationInventoryFloors)
      .where(eq(creationInventoryFloors.userId, f.creator))
    expect(old).toHaveLength(1)
    expect(old[0]?.graphEpoch).toBe(1n)
    const canonical = await db()
      .select()
      .from(learningCreationInventoryFloors)
      .where(eq(learningCreationInventoryFloors.userId, f.creator))
    expect(canonical.find((row) => row.subjectKind === 'learner_profile')?.graphEpoch).toBe(2n)
    expect(canonical.find((row) => row.subjectKind === 'adult_account')?.graphEpoch).toBe(1n)
  })
})
