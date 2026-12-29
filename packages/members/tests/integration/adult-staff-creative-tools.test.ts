import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATOR_CAPABILITIES } from '@sistemazero/core/creator-tools'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { assertAdultCreativeAccess } from '../../src/application/creator-tools/adult-creative-access'
import { resolveAdultLearnerId, resolveStudioFreeActor } from '../../src/interfaces/http/auth'
import { buildApp } from '../helpers'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

/**
 * The adult community (member-shell `audience: 'adult'`) has no profile gate: a staff member uses
 * the account session itself. `getCreativeToolsState` needs 200 from `/members/access` (creative
 * refs), `/members/gamification/me` with the `tools` of the session and `/members/studio/unlocks`.
 * The adult is Realizador (lote FA): no adult journey, and staff without an adult license.
 */
const account = randomUUID()
const adultAdmin = (role = 'admin') => ({
  'x-auth-user-id': account,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'x-auth-user-email': 'equipe@example.test',
  'x-auth-user-name': 'Equipe',
})
const get = (ctx: ReturnType<typeof buildApp>, path: string, headers: Record<string, string>) =>
  ctx.app.handle(new Request(`http://localhost/members${path}`, { headers }))

const NOW = new Date('2026-06-02T12:00:00.000Z')
const currentTeamRole = (
  role: 'staff' | 'admin' | 'superadmin',
): NonNullable<Parameters<typeof buildApp>[0]>['ownGamificationAuthority'] => ({
  resolve: async (actor) => {
    if (actor.kind !== 'adult_account') throw new Error('Fixture expects the regular own account.')
    return currentLearningActorFixture({
      kind: 'adult_account',
      accountId: actor.accountId,
      role,
      deliveryActor: actor,
      clock: () => NOW,
      authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
    })
  },
})

test('privileged adult account opens the creative tools gate without a license', async () => {
  for (const role of ['staff', 'admin', 'superadmin'] as const) {
    // The own gamification trusts the CURRENT Auth role, not the role claim in the header: the
    // fixture declares the team member as the Auth source would attest it.
    const ctx = buildApp({ ownGamificationAuthority: currentTeamRole(role) })
    const access = await get(
      ctx,
      '/access?refs=estudio-completo,pinta,molda,pensa&audience=adult',
      adultAdmin(role),
    )
    expect(access.status).toBe(200)
    expect((await access.json()).access).toEqual({
      'estudio-completo': true,
      pinta: true,
      molda: true,
      pensa: true,
    })
    const gamification = await get(
      ctx,
      '/gamification/me?audience=adult&ranking=true',
      adultAdmin(role),
    )
    expect(gamification.status).toBe(200)
    const body = await gamification.json()
    expect(body.tools.capabilities).toEqual([...CREATOR_CAPABILITIES])
    expect(body).not.toHaveProperty('level')
    expect(body).not.toHaveProperty('journey')
    expect(body).not.toHaveProperty('kidsPreview')
    expect(body).not.toHaveProperty('ranking')
    // The role claim alone (Auth still says customer) is not a team member: with the position
    // requested, only the position is unavailable; the ordinary account never becomes a preview.
    const claimOnly = await get(
      buildApp(),
      '/gamification/me?audience=adult&ranking=true',
      adultAdmin(role),
    )
    expect(claimOnly.status).toBe(200)
    const claimOnlyBody = await claimOnly.json()
    expect(claimOnlyBody.rankingUnavailable).toBe(true)
    expect(claimOnlyBody.ranking).toBeUndefined()
    expect(claimOnlyBody).not.toHaveProperty('kidsPreview')
    const unlocks = await get(ctx, '/studio/unlocks?audience=adult', adultAdmin(role))
    expect(unlocks.status).toBe(200)
    expect(Array.isArray((await unlocks.json()).blocks)).toBe(true)
  }
})

test('the same calls for a customer without a license stay locked (no regression)', async () => {
  const ctx = buildApp()
  const customer = { ...adultAdmin(), 'x-auth-user-role': 'customer' }
  const access = await get(ctx, '/access?refs=estudio-completo&audience=adult', customer)
  expect((await access.json()).access).toEqual({ 'estudio-completo': false })
  const body = await (await get(ctx, '/gamification/me?audience=adult', customer)).json()
  // The Realizador band lists the tools; the product license still decides the access above.
  expect(body.tools.band).toBe('realizador')
  expect(body).not.toHaveProperty('journey')
})

test('adult creative access lets privileged staff in without license; customers are refused', async () => {
  const ctx = buildApp()
  const deps = {
    adultTools: ctx.adultTools,
    accessCheck: new AccessCheckService(ctx.entitlements, () => new Date()),
  }
  const actor = { userId: account, accountId: account, privileged: true }
  for (const tool of ['studio', 'pensa'] as const)
    await expect(assertAdultCreativeAccess(deps, actor, tool, true, true)).resolves.toBeUndefined()
  await expect(
    assertAdultCreativeAccess(deps, { ...actor, privileged: false }, 'studio'),
  ).rejects.toThrow()
})

test('a normal adult admin session passes the adult actor resolvers; Kids/support headers do not', () => {
  const headers = adultAdmin()
  expect(resolveAdultLearnerId(headers)).toBe(account)
  expect(resolveStudioFreeActor(headers, 'adult')).toEqual({
    learningActor: undefined,
    userId: account,
    accountId: account,
    audience: 'adult',
    privileged: true,
    readOnly: false,
  })
  expect(() => resolveAdultLearnerId({ ...headers, 'x-auth-kids-context': 'parent' })).toThrow()
  expect(() => resolveAdultLearnerId({ ...headers, 'x-auth-account-id': randomUUID() })).toThrow()
  // Support keeps reading but never executes the free Studio (readOnly → service refusal).
  expect(
    resolveStudioFreeActor({ ...headers, 'x-auth-impersonator-id': randomUUID() }, 'adult')
      .readOnly,
  ).toBe(true)
})
