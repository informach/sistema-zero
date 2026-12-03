import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AVATAR_CATALOG } from '@sistemazero/core/avatar'
import { ForbiddenError } from '@sistemazero/core/http'
import { and, eq, sql } from 'drizzle-orm'
import { defaultAvatarConfig } from '../../src/domain/avatar/avatar-config'
import { CreationSubjectGenerationConflictError } from '../../src/domain/creations/creation-subject-generation.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleNativeOwnPersonaRepository } from '../../src/infrastructure/persistence/drizzle/native-own-persona.repository'
import {
  accountDeletionFences,
  avatarConfigs,
  avatarInventory,
  coinEvents,
  gamificationProfiles,
  moradaHouses,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

describe.skipIf(!accessRightsDatabaseUrl)('G1/G2: persona própria no PostgreSQL', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00.000Z'),
    clock = () => new Date(base)
  const db = () => database.connection.db
  const repository = (readClock = clock) => new DrizzleNativeOwnPersonaRepository(db(), readClock)
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await publishKidsSeedForTest(db())
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  function fixture() {
    const creator = randomUUID(),
      profileId = creator,
      authorizer = randomUUID(),
      familyId = randomUUID()
    const child = (readClock = clock, birth = '2026-11-01T12:00:00.123456Z') =>
      learningCreationContextFixture({
        kind: 'learner_profile',
        creatorAccountSnapshotId: creator,
        profileId,
        authorizerAccountId: authorizer,
        familyId,
        financialOriginAccountId: null,
        clock: readClock,
        authCreatedAtUTC6: birth,
      })
    const adult = (role: 'customer' | 'admin' = 'customer', readClock = clock) =>
      learningCreationContextFixture({
        kind: 'adult_account',
        accountId: creator,
        role,
        clock: readClock,
        authCreatedAtUTC6: '2026-10-01T12:00:00.654321Z',
      })
    return { creator, profileId, authorizer, child, adult }
  }
  async function seedWallet(context: ReturnType<ReturnType<typeof fixture>['child']>) {
    await insertCreationSubjectGenerationFixture(db(), {
      identity: context.identity,
      authCreatedAtUTC6: context.authCreatedAtUTC6,
      acceptedAt: clock(),
    })
    if (context.identity.kind !== 'learner_profile')
      throw new Error('Fixture de carteira infantil esperada.')
    await db().insert(gamificationProfiles).values({
      id: randomUUID(),
      userId: context.identity.profileId,
      accountId: context.identity.creatorAccountSnapshotId,
      audience: 'kids',
      coinBalance: 100,
      createdAt: clock(),
      updatedAt: clock(),
    })
  }
  const failure = (operation: Promise<unknown>) => operation.then(() => null, (error: unknown) => error)
  const paidPart = Object.entries(AVATAR_CATALOG.parts).find(
    ([, p]) => p.tier === 'coins' && p.price === 50 && !p.hidden && !p.retired,
  )?.[0]
  if (!paidPart) throw new Error('Catálogo precisa de peça paga real para esta prova.')

  test('B atual preserva persona de P=A após cerca adulta, sem C nem matrícula; não lê o adulto UUID igual', async () => {
    const s = fixture(),
      repo = repository()
    await repo.photo(s.adult(), 'https://fixture.invalid/adulto.png')
    await db().insert(accountDeletionFences).values({ accountId: s.creator, createdAt: clock() })
    await repo.photo(s.child(), 'https://fixture.invalid/crianca.png')
    const child = await repo.avatar(s.child())
    expect(child.photoUrl).toBe('https://fixture.invalid/crianca.png')
    expect(child.balance).toBe(0)
    const rows = await db()
      .select()
      .from(avatarConfigs)
      .where(eq(avatarConfigs.userId, s.profileId))
    expect(rows.map((r) => [r.audience, r.accountId, r.photoUrl]).sort()).toEqual([
      ['adult', s.creator, 'https://fixture.invalid/adulto.png'],
      ['kids', s.creator, 'https://fixture.invalid/crianca.png'],
    ])
    expect(await failure(repo.photo(s.adult(), 'https://fixture.invalid/ressurreicao.png'))).toBeInstanceOf(ForbiddenError)
    expect(await failure(repo.avatar(s.adult()))).toBeInstanceOf(ForbiddenError)
  })

  test('leitura vazia não materializa estado/âncora; primeira escrita usa A e Morada conserva CAS e origem', async () => {
    const s = fixture(),
      repo = repository(),
      ctx = s.child()
    const before = await repo.house(ctx)
    expect(before.revision).toBe(0)
    const [empty] = await db().execute<{ n: number }>(
      sql`select count(*)::int n from members.creation_subject_generations where subject_id=${s.profileId}::uuid`,
    )
    expect(empty?.n).toBe(0)
    const first = await repo.saveHouse(s.child(), { house: before.house, revision: 0 })
    expect(first.revision).toBe(1)
    const results = await Promise.allSettled([
      repo.saveHouse(s.child(), { house: first.house, revision: 1 }),
      repo.saveHouse(s.child(), { house: first.house, revision: 1 }),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1)
    const [row] = await db().select().from(moradaHouses).where(eq(moradaHouses.userId, s.profileId))
    expect(row?.accountId).toBe(s.creator)
    expect(row?.revision).toBe(2)
  })

  test('geração nova e origem legada divergente são recusadas sem reatribuir persona', async () => {
    const s = fixture(),
      repo = repository()
    await repo.photo(s.child(), 'https://fixture.invalid/original.png')
    expect(await failure(repo.avatar(s.child(clock, '2026-11-01T12:00:00.123457Z')))).toBeInstanceOf(
      CreationSubjectGenerationConflictError,
    )
    await db()
      .update(avatarConfigs)
      .set({ accountId: s.authorizer })
      .where(eq(avatarConfigs.userId, s.profileId))
    expect(await failure(repo.photo(s.child(), 'https://fixture.invalid/nao.png'))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    const [row] = await db()
      .select()
      .from(avatarConfigs)
      .where(eq(avatarConfigs.userId, s.profileId))
    expect(row?.accountId).toBe(s.authorizer)
    expect(row?.photoUrl).toBe('https://fixture.invalid/original.png')
  })

  test('histórico sem âncora não é adotado por UUID ou accountId, mesmo que coincidente com A', async () => {
    const s = fixture(),
      repo = repository()
    await db()
      .insert(avatarConfigs)
      .values({
        id: randomUUID(),
        userId: s.profileId,
        accountId: s.creator,
        audience: 'kids',
        equipped: defaultAvatarConfig(s.profileId),
        createdAt: clock(),
        updatedAt: clock(),
      })
    expect(await failure(repo.avatar(s.child()))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(await failure(repo.photo(s.child(), 'https://fixture.invalid/nao.png'))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    const [row] = await db().execute<{ n: number }>(
      sql`select count(*)::int n from members.creation_subject_generations where subject_id=${s.profileId}::uuid`,
    )
    expect(row?.n).toBe(0)
  })

  test('compra conserva débito+posse+marco atômicos e replay não repete moedas/prêmio', async () => {
    const s = fixture(),
      repo = repository()
    await seedWallet(s.child())
    const results = await Promise.all([
      repo.buyAvatar(s.child(), paidPart),
      repo.buyAvatar(s.child(), paidPart),
    ])
    expect(results.every((r) => r.balance === 50)).toBe(true)
    expect(
      await db().select().from(avatarInventory).where(eq(avatarInventory.userId, s.profileId)),
    ).toHaveLength(1)
    expect(
      await db().select().from(coinEvents).where(eq(coinEvents.userId, s.profileId)),
    ).toHaveLength(1)
    const rewards = await db().select().from(xpEvents).where(eq(xpEvents.userId, s.profileId))
    expect(rewards).toHaveLength(1)
    const [wallet] = await db()
      .select()
      .from(gamificationProfiles)
      .where(eq(gamificationProfiles.userId, s.profileId))
    expect(wallet?.accountId).toBe(s.creator)
    expect(rewards[0]?.sourceType).toBe('avatar_part_buy')
  })

  test('falha real no marco reverte débito e posse; retry posterior entrega uma vez', async () => {
    const s = fixture(),
      repo = repository()
    await seedWallet(s.child())
    await db().execute(
      sql.raw(
        `create function members.persona_reward_fault() returns trigger language plpgsql as $$begin if new.user_id='${s.profileId}'::uuid then raise exception 'persona_reward_fault'; end if; return new; end$$`,
      ),
    )
    await db().execute(
      sql.raw(
        'create trigger persona_reward_fault before insert on members.xp_events for each row execute function members.persona_reward_fault()',
      ),
    )
    try {
      expect(await failure(repo.buyAvatar(s.child(), paidPart))).toBeInstanceOf(
        LearningStorageUnavailableError,
      )
      expect(
        await db().select().from(coinEvents).where(eq(coinEvents.userId, s.profileId)),
      ).toHaveLength(0)
      expect(
        await db().select().from(avatarInventory).where(eq(avatarInventory.userId, s.profileId)),
      ).toHaveLength(0)
      const [wallet] = await db()
        .select()
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, s.profileId))
      expect(wallet?.coinBalance).toBe(100)
    } finally {
      await db().execute(sql.raw('drop trigger persona_reward_fault on members.xp_events'))
      await db().execute(sql.raw('drop function members.persona_reward_fault()'))
    }
    expect((await repo.buyAvatar(s.child(), paidPart)).balance).toBe(50)
  })

  test('equipe é adulto factual; moedas virtuais atuais não leem nem transferem carteira Kids', async () => {
    const s = fixture(),
      repo = repository()
    await seedWallet(s.child())
    const state = await repo.avatar(s.adult('admin'))
    expect(state.balance).toBe(0)
    expect(state.balanceUnlimited).toBe(true)
    const bought = await repo.buyAvatar(s.adult('admin'), paidPart)
    expect(bought.unlimited).toBe(true)
    const [wallet] = await db()
      .select()
      .from(gamificationProfiles)
      .where(
        and(
          eq(gamificationProfiles.userId, s.profileId),
          eq(gamificationProfiles.audience, 'kids'),
        ),
      )
    expect(wallet?.coinBalance).toBe(100)
    expect(
      await db()
        .select()
        .from(avatarInventory)
        .where(and(eq(avatarInventory.userId, s.profileId), eq(avatarInventory.audience, 'kids'))),
    ).toHaveLength(0)
  })

  test('expiração após INSERT reverte estado e âncora, sem renovar a prova', async () => {
    const s = fixture()
    let time = base
    const movingClock = () => new Date(time),
      context = s.child(movingClock),
      repo = repository(movingClock)
    await db().execute(
      sql.raw(
        `create function members.persona_expire() returns trigger language plpgsql as $$begin perform pg_sleep(0.05); return new; end$$`,
      ),
    )
    await db().execute(
      sql.raw(
        'create trigger persona_expire before insert on members.avatar_configs for each row execute function members.persona_expire()',
      ),
    )
    const timer = setTimeout(() => {
      time += 2100
    }, 25)
    try {
      expect(await failure(repo.photo(context, 'https://fixture.invalid/nao.png'))).toBeInstanceOf(
        LearningIdentityUnavailableError,
      )
    } finally {
      clearTimeout(timer)
      await db().execute(sql.raw('drop trigger persona_expire on members.avatar_configs'))
      await db().execute(sql.raw('drop function members.persona_expire()'))
    }
    expect(
      await db().select().from(avatarConfigs).where(eq(avatarConfigs.userId, s.profileId)),
    ).toHaveLength(0)
    const [row] = await db().execute<{ n: number }>(
      sql`select count(*)::int n from members.creation_subject_generations where subject_id=${s.profileId}::uuid`,
    )
    expect(row?.n).toBe(0)
  })
})
