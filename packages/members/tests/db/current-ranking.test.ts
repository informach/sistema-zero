/** SQL real de população, licença, controle, XP e inscrição. Só as RPC Auth são protocolos sintéticos. */
import { afterAll, beforeEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import {
  canonicalRankingCohortFacts,
  RankingCohortFactsSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { SESSION_EXPIRATION_HEADER, sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { CurrentRankingService } from '../../src/application/gamification/current-ranking.service'
import { PrepareCurrentCohortService } from '../../src/application/gamification/prepare-current-cohort.service'
import { defaultAvatarConfig } from '../../src/domain/avatar/avatar-config'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import type { ProfileIdentity } from '../../src/domain/ports/auth-gateway.port'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleCurrentRankingRepository } from '../../src/infrastructure/persistence/drizzle/current-ranking.repository'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { DrizzleRankingSelfOnlyReader } from '../../src/infrastructure/persistence/drizzle/ranking-self-only.reader'
import {
  adultProfiles,
  avatarConfigs,
  gamificationProfiles,
  leagueMembership,
  learningPreferences,
  parentControls,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  initializeEmptySubjectDomainOn,
  readSubjectDomainOriginsOn,
} from '../../src/infrastructure/persistence/drizzle/subject-domain-origin'
import { EncryptedRankingCursorCodec } from '../../src/infrastructure/security/ranking-cursor.codec'
import { buildApp } from '../helpers'
import {
  currentLearningActorFixture,
  institutionalLearningActorFixture,
} from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const sqlTest = accessRightsDatabaseUrl ? test : test.skip
let liveStart: number | null = null
const now = new Date('2026-12-10T12:00:00Z'),
  clock = () => (liveStart === null ? now : new Date(now.getTime() + Date.now() - liveStart)),
  birth = '2026-01-01T00:00:00.123456Z'
let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
beforeEach(async () => {
  liveStart = null
  now.setTime(Date.parse('2026-12-10T12:00:00Z'))
  if (accessRightsDatabaseUrl) {
    await database?.close()
    database = await openAccessRightsDatabase()
  }
}, 60000)
afterAll(async () => {
  await database?.close()
})
async function fixture() {
  const db = database.connection.db,
    sources = new Map<string, CurrentLearningActorContext>(),
    bands = new Map<string, AgeBand | null>(),
    names = new Map<string, ProfileIdentity>()
  let identityReads = 0
  const store = new DrizzleCurrentRankingRepository(
    db,
    { readOn: readSubjectDomainOriginsOn },
    clock,
  )
  const prepare = new PrepareCurrentCohortService(
    store,
    {
      read: async (request) => {
        const records = request.targets.map((target) => {
          const source = sources.get(
            `${target.identity.kind}:${target.identity.kind === 'learner_profile' ? target.identity.profileId : target.identity.accountId}`,
          )
          if (!source) throw new Error('Fonte sintética ausente')
          const lifecycle = source.frames.lifecycle.records[0]!
          return {
            target,
            result: {
              state: 'observed' as const,
              lifecycle,
              financialOrigin: {
                state: 'known' as const,
                ...(source.identity.kind === 'adult_account'
                  ? { kind: 'adult_self' as const, accountId: source.identity.accountId }
                  : source.identity.kind === 'learner_profile' &&
                      source.identity.creatorAccountSnapshotId === null
                    ? {
                        kind: 'profile_allocation' as const,
                        accountId: null,
                        familyId: source.financialOrigin.familyId,
                      }
                    : {
                        kind: 'family_legacy' as const,
                        accountId: source.financialOrigin.accountId,
                        familyId: source.financialOrigin.familyId!,
                        familyState: 'active' as const,
                      }),
              },
            },
          }
        })
        return RankingCohortFactsSchema.parse({
          source: 'auth-ranking-cohort-facts-v1',
          request,
          records,
          checkedAt: request.window.checkedAt,
          validUntil: request.window.validUntil,
          snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request, records })),
        })
      },
    },
    clock,
  )
  const service = new CurrentRankingService({
    actors: {
      resolve: async (actor) => {
        const id = actor.kind === 'learner_profile' ? actor.actor.profileId : actor.accountId,
          saved = sources.get(`${actor.kind}:${id}`)
        if (!saved || JSON.stringify(saved.actor) !== JSON.stringify(actor))
          throw new AccessDeniedError()
        if (saved.identity.kind === 'adult_account')
          return currentLearningActorFixture({
            kind: 'adult_account',
            accountId: saved.identity.accountId,
            role: 'customer',
            clock,
            authCreatedAtUTC6: saved.generationCreatedAt,
            deliveryActor: actor,
          })
        if (actor.kind !== 'learner_profile') throw new AccessDeniedError()
        const identity = saved.identity
        return identity.creatorAccountSnapshotId === null
          ? institutionalLearningActorFixture({
              clock,
              authCreatedAtUTC6: saved.generationCreatedAt,
              profileId: id,
              institutionId: identity.provenance.institutionId,
              registrationId: identity.provenance.registrationId,
              authorizerAccountId: actor.actor.userId,
              familyId: saved.financialOrigin.familyId!,
              deliveryActor: actor,
            })
          : currentLearningActorFixture({
              kind: 'learner_profile',
              profileId: id,
              creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
              authorizerAccountId: actor.actor.userId,
              familyId: saved.financialOrigin.familyId!,
              financialOriginAccountId: saved.financialOrigin.accountId,
              clock,
              authCreatedAtUTC6: saved.generationCreatedAt,
              deliveryActor: actor,
            })
      },
    },
    store,
    prepare,
    ages: {
      read: async (ids) => ({
        today: localDateSaoPaulo(clock()),
        bands: ids.map((profileId) => ({ profileId, band: bands.get(profileId) ?? null })),
      }),
    },
    identities: async (ids) => {
      identityReads++
      return new Map(ids.flatMap((id) => (names.has(id) ? [[id, names.get(id)!] as const] : [])))
    },
    cursors: new EncryptedRankingCursorCodec('sql-current-cohort'),
    selfOnly: new DrizzleRankingSelfOnlyReader(db),
    clock,
  })
  async function child(band: AgeBand, xp = 10, allocated = false) {
    const id = randomUUID(),
      creator = randomUUID(),
      familyId = randomUUID()
    const source = allocated
      ? institutionalLearningActorFixture({
          profileId: id,
          institutionId: randomUUID(),
          registrationId: randomUUID(),
          familyId,
          authorizerAccountId: creator,
          clock,
          authCreatedAtUTC6: birth,
          deliveryActor: {
            kind: 'learner_profile',
            actor: { userId: creator, profileId: id, sessionId: randomUUID() },
            sessionExpiresAt: new Date(now.getTime() + 60_000).toISOString(),
          },
        })
      : currentLearningActorFixture({
          kind: 'learner_profile',
          profileId: id,
          creatorAccountSnapshotId: creator,
          authorizerAccountId: creator,
          familyId,
          financialOriginAccountId: creator,
          clock,
          authCreatedAtUTC6: birth,
        })
    sources.set(`learner_profile:${id}`, source)
    bands.set(id, band)
    const context = LearningCreationContext.capture(source, clock)
    await withLearningStorageWrite(
      db,
      context.storage,
      clock,
      async (tx, _identity, _at, budget) => {
        await initializeEmptySubjectDomainOn(tx, context, 'gamification', budget)
      },
    )
    const entitlementId = randomUUID()
    await db.execute(
      sql`insert into members.entitlements(id,user_id,product_id,product_kind,access_type,snapshot,status,source_kind,source_id,granted_at,idempotency_key,created_at,updated_at) values(${entitlementId}::uuid,${creator}::uuid,${randomUUID()}::uuid,'course','all_kids_courses','{}'::jsonb,'active','manual',${entitlementId},${now.toISOString()}::timestamptz,${entitlementId},${now.toISOString()}::timestamptz,${now.toISOString()}::timestamptz)`,
    )
    if (xp > 0) {
      await db.insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: id,
        accountId: allocated ? null : creator,
        institutionOriginSha256:
          source.identity.kind === 'learner_profile' &&
          source.identity.creatorAccountSnapshotId === null
            ? institutionalProfileProvenance(source.identity, birth).institutionOriginSha256
            : null,
        audience: 'kids',
        xp,
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(xpEvents).values({
        id: randomUUID(),
        userId: id,
        audience: 'kids',
        sourceType: 'lesson_complete',
        sourceId: randomUUID(),
        amount: xp,
        createdAt: now,
      })
    }
    await db
      .insert(parentControls)
      .values({ userId: id, accountId: creator, ranking: true, updatedBy: creator, updatedAt: now })
    return { id, creator, source, actor: source.actor }
  }
  async function adult(id = randomUUID(), xp = 70) {
    const source = currentLearningActorFixture({
      kind: 'adult_account',
      accountId: id,
      role: 'customer',
      clock,
      authCreatedAtUTC6: birth,
    })
    sources.set(`adult_account:${id}`, source)
    const context = LearningCreationContext.capture(source, clock)
    await withLearningStorageWrite(
      db,
      context.storage,
      clock,
      async (tx, _identity, _at, budget) => {
        await initializeEmptySubjectDomainOn(tx, context, 'gamification', budget)
        await initializeEmptySubjectDomainOn(tx, context, 'persona', budget)
      },
    )
    const entitlement = randomUUID()
    await db.execute(
      sql`insert into members.entitlements(id,user_id,product_id,product_kind,access_type,snapshot,status,source_kind,source_id,granted_at,idempotency_key,created_at,updated_at) values(${entitlement}::uuid,${id}::uuid,${randomUUID()}::uuid,'course','all_courses','{}'::jsonb,'active','manual',${entitlement},${now.toISOString()}::timestamptz,${entitlement},${now.toISOString()}::timestamptz,${now.toISOString()}::timestamptz)`,
    )
    await db.insert(gamificationProfiles).values({
      id: randomUUID(),
      userId: id,
      accountId: id,
      audience: 'adult',
      xp,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(xpEvents).values({
      id: randomUUID(),
      userId: id,
      audience: 'adult',
      sourceType: 'lesson_complete',
      sourceId: randomUUID(),
      amount: xp,
      createdAt: now,
    })
    return { id, source, actor: source.actor }
  }
  return {
    db,
    store,
    service,
    child,
    adult,
    bands,
    sources,
    names,
    identityReads: () => identityReads,
  }
}
const errorCode = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => (error as { code?: string }).code,
  )

sqlTest(
  'sete faixas conservam true/false/null dos pais; XP não é apagado e coorte é exata',
  async () => {
    const f = await fixture()
    const pairs = []
    for (const band of AGE_BANDS)
      pairs.push({ band, me: await f.child(band, 10), peer: await f.child(band, 20) })
    for (const { band, me } of pairs) {
      for (const mode of [null, true, false]) {
        await f.db
          .update(parentControls)
          .set({ ranking: mode })
          .where(eq(parentControls.userId, me.id))
        const result = f.service.monthly(me.actor, { audience: 'kids', limit: 20 })
        if (mode === false || (mode === null && band === 'faisca'))
          expect(await errorCode(result)).toBe('RANKING_HIDDEN_BY_PARENT')
        else {
          const page = await result
          expect(page.band).toBe(band)
          expect(page.total).toBe(2)
          expect(page.items.map((item) => item.xp)).toEqual([20, 10])
          expect(page.me?.position).toBe(2)
        }
      }
    }
    const rows = await f.db.select().from(xpEvents)
    expect(rows.length).toBe(14)
    expect(rows.reduce((sum, row) => sum + row.amount, 0)).toBe(210)
  },
  120000,
)

sqlTest(
  'liga semanal e cursor mensal mudam de coorte aos18 preservando inscrição e identidade Kids',
  async () => {
    const f = await fixture(),
      me = await f.child('visionario', 100),
      minor = await f.child('visionario', 60),
      adult1 = await f.child('realizador', 40),
      adult2 = await f.child('realizador', 30)
    for (const child of [me, minor, adult1, adult2])
      await f.db.insert(leagueMembership).values({
        id: randomUUID(),
        userId: child.id,
        accountId: child.creator,
        audience: 'kids',
        weekKey: 'w:2026-12-07',
        tier: 'bronze',
        band: f.bands.get(child.id),
        createdAt: now,
      })
    for (const child of [me, minor, adult1, adult2])
      f.names.set(child.id, { firstName: 'Apelido público', public: true })
    const before = await f.service.monthly(me.actor, { audience: 'kids', limit: 1 })
    expect(before.total).toBe(2)
    expect(before.nextCursor).not.toBeNull()
    const initialLeague = await f.service.league(me.actor, 'kids')
    expect(initialLeague.entries.map((row) => row.weeklyXp)).toEqual([100, 60])
    expect(initialLeague.entries.find((row) => !row.isMe)?.profileId).toBe(minor.id)
    f.bands.set(me.id, 'realizador')
    expect(
      await errorCode(
        f.service.monthly(me.actor, { audience: 'kids', limit: 1, cursor: before.nextCursor! }),
      ),
    ).toBe('RANKING_COHORT_CHANGED')
    const after = await f.service.league(me.actor, 'kids')
    expect(after.band).toBe('realizador')
    expect(after.entries.map((row) => row.weeklyXp)).toEqual([100, 40, 30])
    expect(after.myPosition).toBe(1)
    const [saved] = await f.db
      .select()
      .from(leagueMembership)
      .where(eq(leagueMembership.userId, me.id))
    expect(saved?.band).toBe('visionario')
    expect(saved?.audience).toBe('kids')
    expect(saved?.accountId).toBe(me.creator)
  },
  120000,
)

sqlTest(
  'primeira entrada semXP cria bronze, sem inventar posição mensal nem recompensa',
  async () => {
    const f = await fixture(),
      me = await f.child('construtor', 0)
    const month = await f.service.monthly(me.actor, { audience: 'kids', limit: 20 })
    expect(month.me).toBeNull()
    const week = await f.service.league(me.actor, 'kids')
    expect(week.tier).toBe('bronze')
    expect(week.entries).toHaveLength(1)
    expect(week.entries[0]?.weeklyXp).toBe(0)
    expect((await f.db.select().from(xpEvents).where(eq(xpEvents.userId, me.id))).length).toBe(0)
  },
  120000,
)

sqlTest(
  'sessão HTTP atual usa a coorte SQL; idade e sujeito não são escolhidos por cabeçalhos ou query',
  async () => {
    const f = await fixture(),
      me = await f.child('inventor', 15),
      peer = await f.child('inventor', 25)
    const { app } = buildApp({ now, currentRanking: f.service })
    if (me.actor.kind !== 'learner_profile') throw new Error('Esperado perfil')
    const headers = {
      'x-auth-user-id': me.id,
      'x-auth-account-id': me.creator,
      'x-auth-kids-context': 'student',
      'x-auth-kids-session-id': me.actor.actor.sessionId,
      [SESSION_EXPIRATION_HEADER]: me.actor.sessionExpiresAt,
    }
    const reads = f.identityReads()
    const position = await app.handle(
      new Request('http://local/members/gamification/league/me?audience=kids&view=position', {
        headers,
      }),
    )
    expect(position.status).toBe(200)
    expect(position.headers.get('cache-control')).toBe('private, no-store')
    expect(f.identityReads()).toBe(reads)
    const full = await f.service.league(me.actor, 'kids')
    expect(f.identityReads()).toBeGreaterThan(reads)
    expect(await position.json()).toEqual({ tier: full.tier, myPosition: full.myPosition })
    const result = await app.handle(
      new Request('http://local/members/gamification/ranking?audience=kids&limit=1', { headers }),
    )
    expect(result.status).toBe(200)
    const body = (await result.json()) as {
      band: string
      total: number
      items: { xp: number }[]
      nextCursor: string
    }
    expect(body.band).toBe('inventor')
    expect(body.total).toBe(2)
    expect(body.items[0]?.xp).toBe(25)
    const wrongIdentity = await app.handle(
      new Request('http://local/members/gamification/ranking?audience=kids', {
        headers: { 'x-auth-user-id': me.id },
      }),
    )
    expect(wrongIdentity.status).toBe(403)
    f.bands.set(me.id, 'realizador')
    const changed = await app.handle(
      new Request(
        `http://local/members/gamification/ranking?audience=kids&cursor=${encodeURIComponent(body.nextCursor)}`,
        { headers },
      ),
    )
    expect(changed.status).toBe(409)
    expect(((await changed.json()) as { error: { code: string } }).error.code).toBe(
      'RANKING_COHORT_CHANGED',
    )
    expect(peer.id).not.toBe(me.id)
  },
  120000,
)

sqlTest(
  'perfil com proveniência institucional só entra no ranking geral por licença positiva própria, sem pagador fictício',
  async () => {
    const f = await fixture(),
      me = await f.child('realizador', 35, true)
    expect(await errorCode(f.service.monthly(me.actor, { audience: 'kids', limit: 20 }))).toBe(
      'RANKING_NOT_IN_PLAN',
    )
    const source = { kind: 'manual' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'profile' as const, profileId: me.id }
    await new DrizzleAccessRightsRepository(f.db).applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: null,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'digital_catalog', audience: 'family' },
            actions: ['read'],
            startsAt: now.toISOString(),
            endsAt: null,
            status: 'active',
            policyVersion: 'test-v1',
          },
        ],
      },
      now,
    )
    const ranking = await f.service.monthly(me.actor, { audience: 'kids', limit: 20 })
    expect(ranking.total).toBe(1)
    expect(ranking.me?.xp).toBe(35)
    const league = await f.service.league(me.actor, 'kids')
    expect(league.entries[0]?.weeklyXp).toBe(35)
    const [row] = await f.db
      .select()
      .from(leagueMembership)
      .where(eq(leagueMembership.userId, me.id))
    expect(row?.accountId).toBeNull()
    expect(row?.institutionOriginSha256?.length).toBe(64)
    await new DrizzleAccessRightsRepository(f.db).applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...source, version: 2 },
        beneficiary,
        profileCapacity: null,
        state: 'revoked',
        endCause: 'security_revoked',
        grants: [],
      },
      now,
    )
    expect(await errorCode(f.service.monthly(me.actor, { audience: 'kids', limit: 20 }))).toBe(
      'RANKING_NOT_IN_PLAN',
    )
    expect((await f.db.select().from(xpEvents).where(eq(xpEvents.userId, me.id)))[0]?.amount).toBe(
      35,
    )
  },
  120000,
)

sqlTest(
  'fechamento da semana preserva coorte histórica quando pais desligam pares depois',
  async () => {
    const f = await fixture(),
      me = await f.child('construtor', 100),
      peers = []
    for (let i = 0; i < 4; i++) peers.push(await f.child('construtor', 10 + i))
    for (const child of [me, ...peers]) {
      await f.db.insert(leagueMembership).values({
        id: randomUUID(),
        userId: child.id,
        accountId: child.creator,
        audience: 'kids',
        weekKey: 'w:2026-11-30',
        tier: 'bronze',
        band: 'construtor',
        createdAt: new Date('2026-12-01T12:00:00Z'),
      })
      await f.db
        .update(xpEvents)
        .set({ createdAt: new Date('2026-12-03T12:00:00Z') })
        .where(eq(xpEvents.userId, child.id))
    }
    for (const peer of peers)
      await f.db
        .update(parentControls)
        .set({ ranking: false })
        .where(eq(parentControls.userId, peer.id))
    const result = await f.service.league(me.actor, 'kids')
    expect(result.tier).toBe('prata')
    expect(result.entries).toHaveLength(1)
    expect(result.entries[0]?.weeklyXp).toBe(0)
    const saved = await f.db
      .select()
      .from(leagueMembership)
      .where(eq(leagueMembership.userId, me.id))
    expect(saved.find((row) => row.weekKey === 'w:2026-11-30')?.tier).toBe('bronze')
  },
  120000,
)

sqlTest(
  'mesma UUID em Kids e conta adulta mantém XP/coortes distintos; opt-in governa nome e foto adulta',
  async () => {
    const f = await fixture(),
      kid = await f.child('realizador', 15),
      me = await f.adult(kid.id, 70),
      peer = await f.adult(undefined, 100)
    await f.db
      .update(parentControls)
      .set({ ranking: false })
      .where(eq(parentControls.userId, kid.id))
    for (const person of [me, peer]) {
      f.names.set(person.id, { firstName: 'Apelido público', public: true })
      await f.db.insert(avatarConfigs).values({
        id: randomUUID(),
        userId: person.id,
        accountId: person.id,
        audience: 'adult',
        equipped: defaultAvatarConfig(person.id),
        photoUrl: `https://cdn.example.invalid/${person.id}.png`,
        createdAt: now,
        updatedAt: now,
      })
      await f.db.insert(adultProfiles).values({
        userId: person.id,
        displayName: 'Não usar nome legado',
        publicEnabled: false,
        updatedAt: now,
      })
    }
    const hidden = await f.service.monthly(me.actor, { audience: 'adult', limit: 20 })
    expect(hidden.total).toBe(2)
    expect(hidden.items.map((row) => row.xp)).toEqual([100, 70])
    expect(hidden.me?.photoUrl).toContain(me.id)
    expect(hidden.items[0]?.photoUrl).toBeNull()
    expect(hidden.items[0]?.firstName).toBeNull()
    expect(hidden.items[0]?.profileId).toBeUndefined()
    await f.db
      .update(adultProfiles)
      .set({ publicEnabled: true })
      .where(eq(adultProfiles.userId, peer.id))
    // Perfil público sem a escolha do ranking: o adulto não aparece (padrão de 16/12/2026).
    const unchosen = await f.service.monthly(me.actor, { audience: 'adult', limit: 20 })
    expect(unchosen.items[0]?.firstName).toBeNull()
    expect(unchosen.items[0]?.photoUrl).toBeNull()
    expect(unchosen.items[0]?.profileId).toBeUndefined()
    expect(unchosen.me?.photoUrl).toContain(me.id)
    const choose = (leagueSelfOnly: boolean) =>
      f.db
        .insert(learningPreferences)
        .values({
          subjectKind: 'adult_account',
          subjectId: peer.id,
          creatorToolPreferences: {
            version: 1,
            tools: {},
            platform: { version: 1, leagueSelfOnly },
          },
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [learningPreferences.subjectKind, learningPreferences.subjectId],
          set: {
            creatorToolPreferences: {
              version: 1,
              tools: {},
              platform: { version: 1, leagueSelfOnly },
            },
          },
        })
    await choose(true)
    expect(
      (await f.service.monthly(me.actor, { audience: 'adult', limit: 20 })).items[0]?.firstName,
    ).toBeNull()
    await choose(false)
    const shown = await f.service.monthly(me.actor, { audience: 'adult', limit: 20 })
    expect(shown.items[0]?.photoUrl).toContain(peer.id)
    expect(shown.items[0]?.firstName).toBe('Apelido público')
    expect(shown.items[0]?.profileId).toBe(peer.id)
    expect(await errorCode(f.service.monthly(kid.actor, { audience: 'kids', limit: 20 }))).toBe(
      'RANKING_HIDDEN_BY_PARENT',
    )
  },
  120000,
)

sqlTest(
  'cursor prende snapshotXP por transação e posição pública usa a mesma coorte atual',
  async () => {
    const f = await fixture(),
      me = await f.child('inventor', 10),
      a = await f.child('inventor', 100),
      b = await f.child('inventor', 80),
      other = await f.child('realizador', 1000)
    const first = await f.service.monthly(me.actor, { audience: 'kids', limit: 1 })
    await f.db.insert(xpEvents).values({
      id: randomUUID(),
      userId: b.id,
      audience: 'kids',
      sourceType: 'lesson_complete',
      sourceId: randomUUID(),
      amount: 50,
      createdAt: now,
    })
    await f.db
      .update(gamificationProfiles)
      .set({ xp: 130 })
      .where(eq(gamificationProfiles.userId, b.id))
    const next = await f.service.monthly(me.actor, {
      audience: 'kids',
      limit: 1,
      cursor: first.nextCursor!,
    })
    expect(first.items[0]?.xp).toBe(100)
    expect(next.items[0]?.xp).toBe(80)
    expect(await f.service.publicPosition(me.actor, a.id)).toEqual({
      position: 2,
      totalStudents: 3,
    })
    expect(await f.service.publicPosition(me.actor, other.id)).toBeNull()
    await f.db.update(parentControls).set({ ranking: false }).where(eq(parentControls.userId, a.id))
    expect(await f.service.publicPosition(me.actor, a.id)).toBeNull()
  },
  120000,
)

sqlTest(
  'população SQL acima de200 permanece completa e responde dentro da janela real',
  async () => {
    const f = await fixture(),
      me = await f.child('construtor', 1)
    for (let i = 2; i <= 201; i++) await f.child('construtor', i)
    liveStart = Date.now()
    const result = await f.service.monthly(me.actor, { audience: 'kids', limit: 20 })
    expect(result.total).toBe(201)
    expect(result.me?.position).toBe(201)
    expect(result.items[0]?.xp).toBe(201)
    expect(result.items).toHaveLength(20)
    const elapsed = Date.now() - liveStart
    expect(elapsed).toBeLessThan(2000)
    console.info('ranking201_sql_ms', elapsed)
    liveStart = null
  },
  240000,
)

sqlTest(
  'consulta iniciada antes da segunda não devolve liga antiga com pares de outra idade',
  async () => {
    now.setTime(Date.parse('2026-12-14T02:59:59.900Z'))
    const f = await fixture(),
      me = await f.child('realizador', 10),
      minor = await f.child('visionario', 20)
    for (const child of [me, minor])
      await f.db.insert(leagueMembership).values({
        id: randomUUID(),
        userId: child.id,
        accountId: child.creator,
        audience: 'kids',
        weekKey: 'w:2026-12-07',
        tier: 'bronze',
        band: f.bands.get(child.id),
        createdAt: now,
      })
    const ownState = f.store.ownLeagueState.bind(f.store)
    f.store.ownLeagueState = async (viewer, weekKey) => {
      const state = await ownState(viewer, weekKey)
      now.setTime(now.getTime() + 200)
      return state
    }
    expect(await errorCode(f.service.league(me.actor, 'kids'))).toBe('CURRENT_COHORT_UNAVAILABLE')
  },
  120000,
)

sqlTest(
  'ranking mensal só inclui XP conferido do mês e preserva o histórico de outra criança',
  async () => {
    const f = await fixture(),
      me = await f.child('realizador', 35),
      peer = await f.child('realizador', 70)
    const pendingChild = await f.child('realizador', 0)
    const pending = pendingChild.id
    const ranking = () => f.service.monthly(me.actor, { audience: 'kids', limit: 20 })
    const page = await ranking()
    expect(page.total).toBe(2)
    expect(page.me?.position).toBe(2)
    expect(page.items.map((row) => row.xp)).toEqual([70, 35])
    f.bands.set(pending, 'realizador')
    await f.db.insert(xpEvents).values({
      id: randomUUID(),
      userId: pending,
      audience: 'kids',
      sourceType: 'lesson_complete',
      sourceId: randomUUID(),
      amount: 400,
      createdAt: now,
    })
    // Um evento solto, sem perfil de pontuação, não entra nem pelo ID da sessão.
    expect(
      (await f.service.monthly(pendingChild.actor, { audience: 'kids', limit: 20 })).me,
    ).toBeNull()
    const orphanId = randomUUID()
    await f.db.insert(gamificationProfiles).values({
      id: randomUUID(),
      userId: orphanId,
      accountId: randomUUID(),
      audience: 'kids',
      xp: 400,
      createdAt: now,
      updatedAt: now,
    })
    await f.db.insert(xpEvents).values({
      id: randomUUID(),
      userId: orphanId,
      audience: 'kids',
      sourceType: 'lesson_complete',
      sourceId: randomUUID(),
      amount: 400,
      createdAt: now,
    })
    f.bands.set(orphanId, 'realizador')
    expect((await ranking()).total).toBe(2)
    const previous = await f.child('realizador', 900)
    await f.db
      .update(xpEvents)
      .set({ createdAt: new Date('2026-12-01T02:59:59Z') })
      .where(eq(xpEvents.userId, previous.id))
    expect((await ranking()).total).toBe(2)
    await f.db
      .update(xpEvents)
      .set({ createdAt: new Date('2026-12-01T03:00:00Z') })
      .where(eq(xpEvents.userId, previous.id))
    expect((await ranking()).total).toBe(3)
    const [orphan] = await f.db
      .select()
      .from(gamificationProfiles)
      .where(eq(gamificationProfiles.userId, orphanId))
    expect(orphan?.xp).toBe(400)
    f.bands.set(orphanId, null)
    const peerPage = await f.service.monthly(peer.actor, { audience: 'kids', limit: 20 })
    expect(peerPage.me?.position).toBe(2)
  },
  60000,
)

sqlTest(
  'compra alocada da família atual vale no ranking mesmo com pagador antigo e sem matrícula',
  async () => {
    const f = await fixture(),
      me = await f.child('realizador', 35),
      peer = await f.child('realizador', 70)
    await f.db.execute(
      sql`delete from members.entitlements where user_id in (${me.creator}::uuid,${peer.creator}::uuid)`,
    )
    const ranking = () => f.service.monthly(me.actor, { audience: 'kids', limit: 20 })
    const grant = async (familyId: string, profileId: string) => {
      const rights = new DrizzleAccessRightsRepository(f.db),
        source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
        beneficiary = { kind: 'family' as const, familyId },
        allocationId = randomUUID()
      await rights.applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          beneficiary,
          profileCapacity: 1,
          state: 'confirmed',
          grants: [
            {
              id: randomUUID(),
              source,
              beneficiary,
              resource: { kind: 'digital_catalog', audience: 'family' },
              actions: ['read'],
              startsAt: now.toISOString(),
              endsAt: null,
              status: 'active',
              policyVersion: 'test-v1',
            },
          ],
        },
        now,
      )
      await rights.allocate({ operationId: randomUUID(), allocationId, source, profileId }, now)
      return () =>
        rights.release({ operationId: randomUUID(), allocationId, expectedVersion: 1 }, now)
    }
    await grant(randomUUID(), me.id)
    expect(await errorCode(ranking())).toBe('RANKING_NOT_IN_PLAN')
    const release = await grant(me.source.financialOrigin.familyId!, me.id)
    expect((await ranking()).total).toBe(1)
    await grant(peer.source.financialOrigin.familyId!, peer.id)
    expect((await ranking()).me?.position).toBe(2)
    await release()
    expect(await errorCode(ranking())).toBe('RANKING_NOT_IN_PLAN')
  },
  60000,
)
