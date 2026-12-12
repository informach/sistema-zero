/** Auth HTTP, Study/RF atuais e Members HTTP/SQL reais; não qualifica upload R2. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import {
  accountDeletionFences,
  avatarConfigs,
  schema as membersSchema,
  moradaHouses,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('G1/G2 — persona própria com Auth e Members reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240000)
  afterAll(async () => {
    await stack?.stop()
  }, 60000)
  test('A apagado/B atual/Cnull conserva avatar e Morada; SID revogado, papel atual, terminalidade e Auth indisponível recusam', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'organize_activities',
        'manage_consents',
      ]),
      study = await s.studySession(guest.guestId, profileId),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      headers = {
        'x-auth-user-id': profileId,
        'x-auth-account-id': guest.guestId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        'x-auth-kids-session-id': study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      }
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: null, principalUserId: null, state: 'recovery_pending' })
      .where(eq(familyAccounts.id, home.familyId))
    // Exclusão apenas da fixture: não declara execução operacional da remoção V2.
    await s.db.delete(users).where(eq(users.id, home.principalId))
    for (const path of ['/members/avatar', '/members/room', '/members/house']) {
      const response = await s.membersRequest(path, { headers })
      expect({ path, status: response.status, body: await response.json() }).toMatchObject({
        path,
        status: 200,
      })
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      expect((await s.membersRequest(`${path}?audience=adult`, { headers })).status).toBe(403)
    }
    const photo = await s.membersRequest('/members/avatar/photo', {
      method: 'PUT',
      headers,
      body: { photoUrl: 'https://fixture.invalid/persona.png' },
    })
    expect({ status: photo.status, body: await photo.json() }).toMatchObject({
      status: 200,
      body: { photoUrl: 'https://fixture.invalid/persona.png' },
    })
    const current = await s.membersRequest('/members/house', { headers }),
      house: unknown = await current.json()
    const { MoradaHouseSchema } = await import('@sistemazero/core/morada')
    const { z } = await import('zod')
    const parsed = z.object({ house: MoradaHouseSchema, revision: z.number().int() }).parse(house)
    expect(
      (await s.membersRequest('/members/house', { method: 'PUT', headers, body: parsed })).status,
    ).toBe(200)
    const [avatar] = await db
      .select()
      .from(avatarConfigs)
      .where(eq(avatarConfigs.userId, profileId))
    const [saved] = await db.select().from(moradaHouses).where(eq(moradaHouses.userId, profileId))
    expect([avatar?.accountId, saved?.accountId]).toEqual([home.principalId, home.principalId])
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, study.sessionId))
    for (const path of ['/members/avatar', '/members/room', '/members/house'])
      expect((await s.membersRequest(path, { headers })).status).toBe(403)
    expect(
      (
        await s.membersRequest('/members/avatar/photo', {
          method: 'PUT',
          headers,
          body: { photoUrl: 'https://fixture.invalid/nao.png' },
        })
      ).status,
    ).toBe(403)

    const staff = await s.superadmin('staff'),
      adultHeaders = {
        'x-auth-user-id': staff.userId,
        'x-auth-user-role': 'staff',
        'x-auth-user-status': 'active',
        'x-auth-regular-session-id': staff.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      }
    const staffAvatar = await (
      await s.membersRequest('/members/avatar?audience=kids', { headers: adultHeaders })
    ).json()
    expect(staffAvatar).toMatchObject({ balance: 0, owned: [] })
    expect(staffAvatar).not.toHaveProperty('balanceUnlimited')
    await s.db.update(users).set({ role: 'customer', version: 2 }).where(eq(users.id, staff.userId))
    const roleNow: unknown = await (
      await s.membersRequest('/members/avatar?audience=kids', { headers: adultHeaders })
    ).json()
    expect(roleNow).toMatchObject({ balance: 0 })
    expect(JSON.stringify(roleNow)).not.toContain('balanceUnlimited')
    await db
      .insert(accountDeletionFences)
      .values({ accountId: staff.userId, createdAt: new Date() })
    expect(
      (
        await s.membersRequest('/members/avatar/photo?audience=kids', {
          method: 'PUT',
          headers: adultHeaders,
          body: { photoUrl: 'https://fixture.invalid/nao.png' },
        })
      ).status,
    ).toBe(403)
    expect(
      await db.select().from(avatarConfigs).where(eq(avatarConfigs.userId, staff.userId)),
    ).toHaveLength(0)
    s.stopAuthority()
    expect((await s.membersRequest('/members/avatar', { headers: adultHeaders })).status).toBe(503)
  }, 60000)
})
