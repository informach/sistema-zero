/**
 * P1-09/P1-03: produtores Auth reais e Members composto, HTTP e bancos descartáveis.
 * A identidade que normalmente vem do Gateway é injetada no transporte de teste;
 * nenhum dublê decide família, papel, guarda, admissão ou licença.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccessDecisionSchema } from '@sistemazero/core/access-rights'
import {
  FamilyScholarshipsResponseSchema,
  ScholarshipAwardAdminViewSchema,
  ScholarshipProgramViewSchema,
} from '@sistemazero/core/scholarships'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq } from 'drizzle-orm'
import { familyMembers, users } from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configuredUrl = p102DatabaseUrl()
const GAME = { kind: 'arquipelago', worldRef: 'vagalume' } as const

describe.skipIf(!configuredUrl)('P1-09/P1-03: bolsas e acesso com Auth e Members reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL local ausente.')
    stack = await startP102Stack(configuredUrl)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)

  test('bolsa concede de fato, renova, preserva compra e exige autoridades atuais', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack
    const home = await s.household()
    const purchasedJourney = await s.familySource(
      home.familyId,
      [{ kind: 'journey', audience: 'kids' }],
      2,
    )
    const profileId = await s.prepareChild(home, purchasedJourney)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const study = await s.studySession(home.principalId, profileId)
    const indicator = await s.superadmin('admin'),
      approver = await s.superadmin('admin')
    const headers = (actor: typeof indicator) => ({
      'x-auth-user-id': actor.userId,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: actor.sessionId,
    })
    async function post(path: string, body: unknown, actor = approver) {
      const response = await s.membersRequest(path, {
        method: 'POST',
        body,
        ...(path.startsWith('/members/internal/access/') ? {} : { headers: headers(actor) }),
      })
      const result: unknown = await response.json()
      expect({ status: response.status, body: result }).toMatchObject({ status: 200 })
      return result
    }
    async function gameAccess() {
      const response = await s.membersRequest('/members/internal/access/decisions', {
        method: 'POST',
        body: { actor: study, resource: GAME, action: 'start' },
      })
      expect(response.status).toBe(200)
      return AccessDecisionSchema.parse(await response.json())
    }
    expect((await gameAccess()).status).toBe('denied')
    const native = await s.membersRequest('/members/internal/access/decisions', {
      method: 'POST',
      body: {
        actor: study,
        resource: { kind: 'profile_native', profileId, feature: 'avatar' },
        action: 'read',
      },
    })
    expect(AccessDecisionSchema.parse(await native.json())).toMatchObject({
      status: 'allowed',
      authority: 'native_profile',
    })

    const program = ScholarshipProgramViewSchema.parse(
      await post('/members/admin/scholarship-programs', {
        operationId: randomUUID(),
        owner: { kind: 'platform' },
        program: {
          name: 'Acesso por bolsa ao Arquipélago',
          criteria: 'Programa sintético de teste, sem dados pessoais.',
          eligibility: 'Famílias independentes',
          scope: {
            benefits: {
              familyProfileCapacity: 0,
              libraryProfileCapacity: 0,
              additionalProfileCapacity: 0,
              journey: false,
              globalCommunity: false,
              freeTools: false,
              game: true,
              library: null,
              includesNewLibraryPublications: false,
              digitalCatalog: false,
            },
            libraryId: null,
            periodMonths: 1,
          },
          renewal: { kind: 'review', maxRenewals: 1 },
        },
      }),
    )
    const opened = ScholarshipProgramViewSchema.parse(
      await post(`/members/admin/scholarship-programs/${program.id}/state`, {
        operationId: randomUUID(),
        expectedVersion: program.version,
        state: 'active',
      }),
    )
    const today = saoPauloDayKey(new Date())
    const end = new Date()
    end.setUTCFullYear(end.getUTCFullYear() + 2)
    await post(`/members/admin/scholarship-programs/${program.id}/budgets`, {
      operationId: randomUUID(),
      expectedVersion: opened.version,
      budget: {
        startsOn: today,
        endsOn: end.toISOString().slice(0, 10),
        placesLimit: 5,
        amountLimitCents: null,
        awardValueCents: null,
      },
    })
    const justification = 'JUSTIFICATIVA_INTEGRADA_PRIVADA: somente no registro restrito.'
    const pending = ScholarshipAwardAdminViewSchema.parse(
      await post(
        '/members/admin/scholarship-awards',
        {
          operationId: randomUUID(),
          programId: program.id,
          profileIds: [profileId],
          justification,
        },
        indicator,
      ),
    )
    const decision = { operationId: randomUUID(), expectedVersion: pending.version }
    const self = await s.membersRequest(`/members/admin/scholarship-awards/${pending.id}/approve`, {
      method: 'POST',
      headers: headers(indicator),
      body: decision,
    })
    expect(self.status).toBe(403)
    const award = ScholarshipAwardAdminViewSchema.parse(
      await post(`/members/admin/scholarship-awards/${pending.id}/approve`, decision),
    )
    expect(award.familyId).toBe(home.familyId)
    expect((await gameAccess()).status).toBe('allowed')
    expect(await post(`/members/admin/scholarship-awards/${pending.id}/approve`, decision)).toEqual(
      award,
    )
    const familyRoute = `/members/parents/families/${home.familyId}/scholarships`
    const family = await s.membersRequest(familyRoute, { headers: home.session.headers })
    expect(family.status).toBe(200)
    const familyBody = FamilyScholarshipsResponseSchema.parse(await family.json())
    expect(familyBody.items.some((item) => item.awardId === award.id)).toBe(true)
    expect(JSON.stringify(familyBody)).not.toContain(justification)

    const renewed = ScholarshipAwardAdminViewSchema.parse(
      await post(`/members/admin/scholarship-awards/${award.id}/renew`, {
        operationId: randomUUID(),
        expectedVersion: award.version,
        reason: 'Renovação decidida pela equipe na prova integrada.',
      }),
    )
    expect(renewed.renewalsUsed).toBe(1)
    expect((await gameAccess()).status).toBe('allowed')
    const purchasedGame = await s.familySource(home.familyId, [GAME], 1)
    await post('/members/internal/access/allocations', {
      operationId: randomUUID(),
      allocationId: randomUUID(),
      source: purchasedGame,
      profileId,
    })
    const revoked = ScholarshipAwardAdminViewSchema.parse(
      await post(`/members/admin/scholarship-awards/${award.id}/revoke`, {
        operationId: randomUUID(),
        expectedVersion: renewed.version,
        reason: 'Encerramento solicitado nesta prova isolada.',
      }),
    )
    expect(revoked.state).toBe('revoked')
    expect((await gameAccess()).status).toBe('allowed')
    const [purchase] = await s.membersSql<{ state: string }[]>`
      select state from members.access_grant_sources where kind='purchase' and id=${purchasedGame.id}`
    expect(purchase?.state).toBe('confirmed')
    await s.db.update(users).set({ role: 'customer' }).where(eq(users.id, approver.userId))
    const staleAdmin = await s.membersRequest(
      `/members/admin/scholarship-awards/${award.id}/revoke`,
      {
        method: 'POST',
        headers: headers(approver),
        body: {
          operationId: randomUUID(),
          expectedVersion: revoked.version,
          reason: 'Papel antigo no cabeçalho não autoriza.',
        },
      },
    )
    expect(staleAdmin.status).toBe(403)
    await s.db
      .update(familyMembers)
      .set({ permissions: ['manage_billing'] })
      .where(
        and(eq(familyMembers.familyId, home.familyId), eq(familyMembers.userId, home.principalId)),
      )
    expect((await s.membersRequest(familyRoute, { headers: home.session.headers })).status).toBe(
      403,
    )
    // Sem o produtor real de identidade, uma compra existente não vira autorização presumida.
    await s.stopAuthority()
    expect((await gameAccess()).status).toBe('temporarily_unavailable')
  }, 120_000)
})
