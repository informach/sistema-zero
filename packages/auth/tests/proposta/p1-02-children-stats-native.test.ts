/** Auth HTTP e Members/Hub reais com bancos GUID; sem dublê de autoridade ou relatório. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  familyAccounts,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 G4 acompanhamento pela guarda atual', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local obrigatório.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('B acompanha depois da remoção de A; adulto C com mesmo UUID não vira sujeito; SID revogado recusa', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress'])
    // Namespace adulto C explicitamente distinto: igualdade de UUID não o torna a criança nem seu comprador.
    await s.db.insert(users).values({
      id: profileId,
      email: `${profileId}@example.test`,
      passwordHash: 'synthetic',
      firstName: 'Adulto',
      lastName: 'Distinto',
      role: 'customer',
      status: 'active',
      passwordSetAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await s.db
      .update(familyAccounts)
      .set({
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
        updatedAt: new Date(),
      })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    const path = `/members/parents/children-stats?audience=kids&profileIds=${profileId}`
    const response = await s.membersRequest(path, { headers: guest.session.headers })
    const body: unknown = await response.json()
    expect({ status: response.status, body }).toMatchObject({ status: 200 })
    const batch = z
      .object({ children: z.array(ParentDashboardSchema) })
      .strict()
      .parse(body)
    expect(batch.children).toHaveLength(1)
    expect(batch.children[0]?.profileId).toBe(profileId)
    expect(batch.children[0]?.gamification).toEqual({ state: 'not_recorded' })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const c = await s.parentSession(profileId)
    const refusedC = await s.membersRequest(path, { headers: c.headers })
    expect(refusedC.status).toBe(404)
    expect(await refusedC.json()).not.toHaveProperty('children')
    // Revogação factual da sessão, mantendo a guarda e os dados da criança existentes.
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, guest.session.sessionId))
    const refusedB = await s.membersRequest(path, { headers: guest.session.headers })
    expect(refusedB.status).toBe(404)
    expect(await refusedB.json()).not.toHaveProperty('children')
    const [principal] = await s.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, home.principalId))
    expect(principal).toBeUndefined()
  }, 30_000)
})
