import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import {
  FAMILY_DEPENDENCY_CHANGES_CLAIM_PATH,
  FAMILY_DEPENDENCY_CHANGES_LEASE_MS,
  type FamilyDependencyChangeClaim,
  FamilyDependencyChangesClaimResponseSchema,
} from '@sistemazero/core/family-continuity'
import { eq, sql } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { FamilyAuthorityUnavailableError } from '../../src/domain/family/family.errors'
import { DrizzleFamilyDependencyChangesRepository } from '../../src/infrastructure/persistence/drizzle/family-dependency-changes.repository'
import { persistProfileDetails } from '../../src/infrastructure/persistence/drizzle/profile-details-state'
import {
  familyDependencyChanges,
  profiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyDependencyChangesRoutes } from '../../src/interfaces/http/routes/family-dependency-changes.routes'
import { silentLogger } from '../fakes/in-memory'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL obrigatória.')
if (url) {
  const target = new URL(url)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(target.pathname)
  )
    throw new Error('Apenas banco descartável Auth de QA.')
}

describe.skipIf(!url)('fila DOB durável emitida pelo gravador Auth real', () => {
  let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  let now = Date.now()
  const clock = () => new Date(now)
  const db = () => fixture.connection.db
  const repository = () => new DrizzleFamilyDependencyChangesRepository(db(), clock)
  const window = (duration = 2000) => ({
    checkedAt: clock().toISOString(),
    validUntil: new Date(now + duration).toISOString(),
  })
  const claim = (limit = 100, duration = 2000) =>
    repository().claim({
      purpose: 'family_dependency_changes_claim_v1',
      limit,
      window: window(duration),
    })
  const ack = (records: readonly FamilyDependencyChangeClaim[]) =>
    repository().ack({
      purpose: 'family_dependency_changes_ack_v1',
      records: records.map(({ leaseUntil: _leaseUntil, ...record }) => record),
      window: window(),
    })
  const subject = async () => {
    const profile = await fixture.guarded((await fixture.account()).id)
    now = Math.max(now, Date.now())
    return profile
  }
  const hint = async (profileId: string) =>
    (
      await db()
        .select()
        .from(familyDependencyChanges)
        .where(eq(familyDependencyChanges.profileId, profileId))
    )[0]
  const change = async (profileId: string, birthDate: string) =>
    db().transaction(async (tx) => {
      const [row] = await tx.select().from(profiles).where(eq(profiles.id, profileId)).for('update')
      if (!row) throw new Error('Expected real profile')
      return persistProfileDetails(tx, row, {
        changes: { birthDate },
        voiceActor: null,
        now: clock(),
      })
    })

  beforeAll(async () => {
    if (!url) throw new Error('URL ausente.')
    fixture = await familyShowcaseAuthFixture(url)
  }, 30_000)
  beforeEach(async () => {
    now = Date.now()
    await db().delete(familyDependencyChanges)
  })
  afterAll(async () => {
    await fixture?.close()
  })

  test('DOB real publica na mesma transação, mantém só a maior versão e não publica rollback', async () => {
    const profile = await subject()
    await change(profile.id, '2012-01-01')
    const first = await hint(profile.id)
    expect(first).toMatchObject({
      profileId: profile.id,
      profileAgeVersion: 2,
      claimId: null,
      leaseUntil: null,
    })
    now += 50
    await change(profile.id, '2012-01-01')
    expect(await hint(profile.id)).toEqual(first)
    await expect(
      db().transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(profiles)
          .where(eq(profiles.id, profile.id))
          .for('update')
        if (!row) throw new Error('Expected real profile')
        await persistProfileDetails(tx, row, {
          changes: { birthDate: '2011-01-01' },
          voiceActor: null,
          now: clock(),
        })
        throw new Error('owned rollback proof')
      }),
    ).rejects.toThrow('owned rollback proof')
    expect(await hint(profile.id)).toEqual(first)
    expect(
      (await db().select().from(profiles).where(eq(profiles.id, profile.id)))[0],
    ).toMatchObject({ birthDate: '2012-01-01', ageVersion: 2 })
  })

  test('claims concorrentes não duplicam e ACK antigo não apaga nova revisão DOB', async () => {
    const first = await subject(),
      second = await subject()
    await change(first.id, '2012-01-01')
    await change(second.id, '2012-01-01')
    const claims = await Promise.all([claim(1), claim(1)])
    const records = claims.flatMap((frame) => frame.records)
    expect(records).toHaveLength(2)
    expect(new Set(records.map((record) => record.profileId)).size).toBe(2)
    expect((await claim()).records).toEqual([])
    const old = records.find((record) => record.profileId === first.id)
    if (!old) throw new Error('Expected claimed real profile')
    now += 50
    await change(first.id, '2011-01-01')
    expect((await ack([old])).acknowledged).toBe(0)
    expect(await hint(first.id)).toMatchObject({
      profileAgeVersion: 3,
      claimId: null,
      leaseUntil: null,
    })
    const current = (await claim()).records
    expect(current).toHaveLength(1)
    expect(current[0]).toMatchObject({ profileId: first.id, profileAgeVersion: 3 })
    expect((await ack(current)).acknowledged).toBe(1)
    expect((await ack(current)).acknowledged).toBe(0)
    expect(await hint(first.id)).toBeUndefined()
  })

  test('lease perdida recupera na borda exclusiva e nonce anterior não confirma o novo claim', async () => {
    const profile = await subject()
    await change(profile.id, '2012-01-01')
    const first = (await claim()).records
    expect(first).toHaveLength(1)
    now += FAMILY_DEPENDENCY_CHANGES_LEASE_MS
    const next = (await claim()).records
    expect(next).toHaveLength(1)
    expect(next[0]?.claimId).not.toBe(first[0]?.claimId)
    expect((await ack(first)).acknowledged).toBe(0)
    expect((await ack(next)).acknowledged).toBe(1)
  })

  test('prazo físico curto aborta a lease no SQL mesmo com relógio civil parado', async () => {
    const profile = await subject()
    await change(profile.id, '2012-01-01')
    await db().execute(
      sql`create function auth.owned_hint_delay() returns trigger language plpgsql as $$ begin perform pg_sleep(0.15); return new; end $$`,
    )
    await db().execute(
      sql`create trigger owned_hint_delay before update on auth.family_dependency_changes for each row execute function auth.owned_hint_delay()`,
    )
    try {
      await expect(claim(1, 80)).rejects.toBeInstanceOf(FamilyAuthorityUnavailableError)
      expect(await hint(profile.id)).toMatchObject({ claimId: null, leaseUntil: null })
    } finally {
      await db().execute(sql`drop trigger owned_hint_delay on auth.family_dependency_changes`)
      await db().execute(sql`drop function auth.owned_hint_delay()`)
    }
  })

  test('HTTP privado não permite navegador ou outro consumidor tomar a dica', async () => {
    const profile = await subject()
    await change(profile.id, '2012-01-01')
    const internalToken = 'token-sintetico-fila-dob-qa'
    const app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = result.status
        return result.body
      })
      .use(familyDependencyChangesRoutes({ changes: repository(), internalToken }))
    const send = (headers: Record<string, string>) =>
      app.handle(
        new Request(`http://localhost${FAMILY_DEPENDENCY_CHANGES_CLAIM_PATH}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify({
            purpose: 'family_dependency_changes_claim_v1',
            limit: 1,
            window: window(),
          }),
        }),
      )
    const trusted = { 'x-internal-token': internalToken, 'x-consumer-id': 'members' }
    expect((await send({ 'x-consumer-id': 'members' })).status).toBe(401)
    expect((await send({ ...trusted, 'x-consumer-id': 'payments' })).status).toBe(401)
    expect((await send({ ...trusted, 'x-auth-user-id': profile.creator.id })).status).toBe(401)
    expect(await hint(profile.id)).toMatchObject({ claimId: null, leaseUntil: null })
    const response = await send(trusted)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(
      FamilyDependencyChangesClaimResponseSchema.parse(await response.json()).records,
    ).toMatchObject([{ profileId: profile.id, profileAgeVersion: 2 }])
  })
})
