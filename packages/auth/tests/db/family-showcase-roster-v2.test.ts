import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalFamilyShowcaseRosterV2,
  FamilyShowcaseRosterV2RequestSchema,
} from '@sistemazero/core/family-membership'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { DrizzleFamilyShowcaseRosterV2Repository } from '../../src/infrastructure/persistence/drizzle/family-showcase-roster-v2.repository'
import {
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
let f: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
describe.skipIf(!url)('roster V2 factual na mesma RR Auth', () => {
  beforeAll(async () => {
    if (!url) throw new Error('URL ausente')
    f = await familyShowcaseAuthFixture(url)
  }, 30000)
  afterAll(async () => {
    await f?.close()
  })
  async function request() {
    const session = await f.session(),
      at = new Date()
    return {
      session,
      request: FamilyShowcaseRosterV2RequestSchema.parse({
        purpose: 'family_showcase_roster_v2',
        operationId: randomUUID(),
        actor: { userId: session.userId, sessionId: session.sessionId },
        window: {
          checkedAt: at.toISOString(),
          validUntil: new Date(at.getTime() + 2000).toISOString(),
          sessionExpiresAt: session.sessionExpiresAt,
        },
      }),
    }
  }
  test('sessão real, família atual, A original e UTC6 sem nomes nem IDs ambíguos', async () => {
    const { session, request: r } = await request(),
      partner = await f.account(),
      familyId = randomUUID(),
      at = new Date(),
      db = f.connection.db
    await db.insert(familyAccounts).values({
      id: familyId,
      state: 'active',
      principalUserId: session.userId,
      createdAt: at,
      updatedAt: at,
    })
    await db.insert(familyMembers).values(
      [session.userId, partner.id].map((userId) => ({
        familyId,
        userId,
        permissions: ['manage_family'] as ['manage_family'],
        startsAt: at,
      })),
    )
    await db.insert(profiles).values({
      id: session.userId,
      accountUserId: session.userId,
      name: 'Privado não deve sair',
      status: 'active',
      admissionState: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    await f.connection
      .sql`update auth.profiles set created_at='2026-01-01T00:00:00.123456Z' where id=${session.userId}`
    const frame = await new DrizzleFamilyShowcaseRosterV2Repository(db).read(r)
    expect(frame.request).toEqual(r)
    expect(frame.snapshotHash).toBe(sha256Hex(canonicalFamilyShowcaseRosterV2(frame)))
    expect(frame.decision.state).toBe('resolved')
    if (frame.decision.state !== 'resolved') throw new Error('Sem fonte')
    expect(frame.decision.subjects).toHaveLength(3)
    expect(frame.decision.subjects.find((s) => s.subjectKind === 'learner_profile')).toEqual({
      subjectKind: 'learner_profile',
      subjectId: session.userId,
      creatorAccountSnapshotId: session.userId,
      subjectCreatedAt: '2026-01-01T00:00:00.123456Z',
    })
    expect(JSON.stringify(frame)).not.toContain('Privado')
    await db
      .update(familyMembers)
      .set({ endsAt: new Date() })
      .where(eq(familyMembers.userId, partner.id))
    const next = await new DrizzleFamilyShowcaseRosterV2Repository(db).read(r)
    expect(
      next.decision.state === 'resolved' &&
        next.decision.subjects.some((s) => s.subjectId === partner.id),
    ).toBe(false)
  })
  test('guarda própria atual conserva A removido; guarda revogada some sem emprestar a do parceiro', async () => {
    const session = await f.session(),
      guard = await f.guarded(session.userId)
    await f.connection.db.delete(users).where(eq(users.id, guard.creator.id))
    const make = () => {
      const at = new Date()
      return FamilyShowcaseRosterV2RequestSchema.parse({
        purpose: 'family_showcase_roster_v2',
        operationId: randomUUID(),
        actor: { userId: session.userId, sessionId: session.sessionId },
        window: {
          checkedAt: at.toISOString(),
          validUntil: new Date(at.getTime() + 2000).toISOString(),
          sessionExpiresAt: session.sessionExpiresAt,
        },
      })
    }
    const repo = new DrizzleFamilyShowcaseRosterV2Repository(f.connection.db),
      frame = await repo.read(make())
    expect(
      frame.decision.state === 'resolved' &&
        frame.decision.subjects.some((s) => JSON.stringify(s) === JSON.stringify(guard.subject)),
    ).toBe(true)
    await f.connection.db
      .update(profileGuardians)
      .set({ state: 'revoked', endsAt: new Date() })
      .where(eq(profileGuardians.profileId, guard.id))
    const next = await repo.read(make())
    expect(
      next.decision.state === 'resolved' &&
        next.decision.subjects.some((s) => s.subjectId === guard.id),
    ).toBe(false)
  })
  test('prazo da autoridade de guarda estreita a fonte, sem iniciar outros dois segundos', async () => {
    const session = await f.session(),
      guard = await f.guarded(session.userId),
      start = new Date(),
      end = new Date(start.getTime() + 700)
    await f.connection.db
      .update(guardianAuthorities)
      .set({ expiresAt: end })
      .where(eq(guardianAuthorities.id, guard.proof))
    const r = FamilyShowcaseRosterV2RequestSchema.parse({
      purpose: 'family_showcase_roster_v2',
      operationId: randomUUID(),
      actor: { userId: session.userId, sessionId: session.sessionId },
      window: {
        checkedAt: start.toISOString(),
        validUntil: new Date(start.getTime() + 2000).toISOString(),
        sessionExpiresAt: session.sessionExpiresAt,
      },
    })
    const frame = await new DrizzleFamilyShowcaseRosterV2Repository(
      f.connection.db,
      () => start,
    ).read(r)
    expect(frame.validUntil).toBe(end.toISOString())
  })
  test('mais de duzentas crianças recusa roster parcial, sem truncar silenciosamente', async () => {
    const session = await f.session(),
      at = new Date()
    await f.connection.db.insert(profiles).values(
      Array.from({ length: 201 }, () => ({
        id: randomUUID(),
        accountUserId: session.userId,
        name: 'Fixture privada',
        status: 'active' as const,
        admissionState: 'ready' as const,
        createdAt: at,
        updatedAt: at,
      })),
    )
    const start = new Date(),
      r = FamilyShowcaseRosterV2RequestSchema.parse({
        purpose: 'family_showcase_roster_v2',
        operationId: randomUUID(),
        actor: { userId: session.userId, sessionId: session.sessionId },
        window: {
          checkedAt: start.toISOString(),
          validUntil: new Date(start.getTime() + 2000).toISOString(),
          sessionExpiresAt: session.sessionExpiresAt,
        },
      })
    let code = 'success'
    try {
      await new DrizzleFamilyShowcaseRosterV2Repository(f.connection.db).read(r)
    } catch (error) {
      if (error instanceof Error && 'code' in error) code = String(error.code)
    }
    expect(code).toBe('OWN_REGULAR_SESSION_UNAVAILABLE')
  })
  test('JWT ainda válido não conserva sessão revogada ou conta desativada', async () => {
    const { session, request: r } = await request(),
      repo = new DrizzleFamilyShowcaseRosterV2Repository(f.connection.db)
    await f.connection.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, session.sessionId))
    expect((await repo.read(r)).decision.state).toBe('denied')
    const second = await request()
    await f.connection.db
      .update(users)
      .set({ status: 'suspended' })
      .where(eq(users.id, second.session.userId))
    expect((await repo.read(second.request)).decision.state).toBe('denied')
  })
  test('expiração durante SQL útil não renova janela e erro não carrega query', async () => {
    const { request: r } = await request()
    let calls = 0
    const start = Date.parse(r.window.checkedAt)
    const repo = new DrizzleFamilyShowcaseRosterV2Repository(
      f.connection.db,
      () => new Date(++calls < 7 ? start : start + 2000),
    )
    await expect(repo.read(r)).rejects.toMatchObject({ code: 'OWN_REGULAR_SESSION_UNAVAILABLE' })
  })
  test('lock real antes do primeiro SELECT consome o orçamento original', async () => {
    const { request: r } = await request()
    const blocker = f.connection.sql.reserve()
    const held = await blocker
    await held`begin`
    await held`lock auth.refresh_token_families in access exclusive mode`
    try {
      const result = new DrizzleFamilyShowcaseRosterV2Repository(f.connection.db).read(r)
      await expect(result).rejects.toMatchObject({ code: 'OWN_REGULAR_SESSION_UNAVAILABLE' })
    } finally {
      await held`rollback`
      held.release()
    }
  }, 5000)
  test('Hub alguns milissegundos à frente: lê só ao alcançar a janela original', async () => {
    const { request: r } = await request()
    const start = Date.parse(r.window.checkedAt)
    let first = true
    const repo = new DrizzleFamilyShowcaseRosterV2Repository(f.connection.db, () => {
      const at = first ? start - 4 : start
      first = false
      return new Date(at)
    })
    const frame = await repo.read(r)
    expect(frame.decision.state).toBe('resolved')
    expect(frame.checkedAt).toBe(r.window.checkedAt)
    expect(frame.validUntil).toBe(r.window.validUntil)
  })

  test('sem alcançar o início da janela ou se a espera a esgotar, recusa a leitura', async () => {
    const { request: r } = await request()
    const start = Date.parse(r.window.checkedAt)
    for (const [before, after] of [
      [-4, -2],
      [-4, 2000],
      [-26, 0],
    ] as const) {
      let first = true
      const repo = new DrizzleFamilyShowcaseRosterV2Repository(f.connection.db, () => {
        const at = first ? start + before : start + after
        first = false
        return new Date(at)
      })
      await expect(repo.read(r)).rejects.toMatchObject({ code: 'OWN_REGULAR_SESSION_UNAVAILABLE' })
    }
  })

  test('relógio regressivo e janela vencida falham fechado', async () => {
    const { request: r } = await request()
    let count = 0
    const start = Date.parse(r.window.checkedAt)
    await expect(
      new DrizzleFamilyShowcaseRosterV2Repository(
        f.connection.db,
        () => new Date(start - (count++ ? 1 : 0)),
      ).read(r),
    ).rejects.toMatchObject({ code: 'OWN_REGULAR_SESSION_UNAVAILABLE' })
    await expect(
      new DrizzleFamilyShowcaseRosterV2Repository(
        f.connection.db,
        () => new Date(start + 2000),
      ).read(r),
    ).rejects.toMatchObject({ code: 'OWN_REGULAR_SESSION_UNAVAILABLE' })
  })
})
