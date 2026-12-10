import { describe, expect, test } from 'bun:test'
import { AVATAR_CATALOG } from '@sistemazero/core/avatar'
import type { CurrentLearningActorAuthority } from '../../src/domain/ports/current-learning-actor-authority.port'
import { buildApp } from '../helpers'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

/** Uma peça paga do avatar do pack. */
const PECA_PAGA =
  Object.entries(AVATAR_CATALOG.parts).find(([, p]) => p.tier === 'coins' && !p.hidden)?.[0] ?? ''

/** A fonte factual da fixture declara a equipe atual. Claim de papel sozinho não concede saldo virtual. */
const STAFF_USER = '55555555-5555-5555-5555-555555555555'
type App = ReturnType<typeof buildApp>['app']
const readJson = (r: Response): Promise<any> => r.json()

/** Headers como o gateway injeta numa sessão de equipe (identidade + role do JWT). */
const roleHeaders = (role: string) => ({
  'x-auth-user-id': STAFF_USER,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'content-type': 'application/json',
})

const get = (app: App, path: string, headers: Record<string, string>) =>
  app.handle(new Request(`http://localhost${path}`, { headers }))
const post = (app: App, path: string, headers: Record<string, string>) =>
  app.handle(new Request(`http://localhost${path}`, { method: 'POST', headers }))

const staffAuthority: CurrentLearningActorAuthority = {
  resolve: async (actor) => {
    if (actor.kind !== 'adult_account') throw new Error('Fixture espera conta regular da equipe.')
    return currentLearningActorFixture({
      kind: 'adult_account',
      accountId: actor.accountId,
      role: 'admin',
      deliveryActor: actor,
      clock: () => new Date('2026-06-02T12:00:00.000Z'),
      authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
    })
  },
}
const buildStaffApp = () =>
  buildApp({ personaAuthority: staffAuthority, ownGamificationAuthority: staffAuthority })

describe('Equipe interna — Estúdio Completo (passe livre de produto)', () => {
  test.each([
    'superadmin',
    'admin',
    'staff',
  ])('%s acessa estudio-completo sem matrícula (GET /members/access)', async (role) => {
    const { app } = buildApp()
    const res = await get(
      app,
      '/members/access?refs=estudio-completo&audience=kids',
      roleHeaders(role),
    )
    expect(res.status).toBe(200)
    expect((await readJson(res)).access['estudio-completo']).toBe(true)
  })

  test('customer sem o produto continua bloqueado (sem regressão)', async () => {
    const { app } = buildApp()
    const res = await get(app, '/members/access?refs=estudio-completo&audience=kids', {
      'x-auth-user-id': STAFF_USER,
      'x-auth-user-role': 'customer',
    })
    expect((await readJson(res)).access['estudio-completo']).toBe(false)
  })
})

describe('Equipe interna — saldo real na experiência comum', () => {
  test('GET /avatar, /room e /gamification/me mostram o saldo real', async () => {
    const { app } = buildStaffApp()
    const h = roleHeaders('admin')

    const avatar = await readJson(await get(app, '/members/avatar', h))
    expect(avatar.balanceUnlimited).not.toBe(true)
    expect(avatar.balance).toBe(0) // saldo REAL intocado (nunca persiste moeda p/ equipe)

    const room = await readJson(await get(app, '/members/room', h))
    expect(room.balanceUnlimited).not.toBe(true)

    const me = await readJson(await get(app, '/members/gamification/me?audience=kids', h))
    expect(me.coins).toEqual({ balance: 0 })
  })

  test('avatar pago exige moedas também para a equipe, sem fabricar posse', async () => {
    const { app, gamification, avatar } = buildStaffApp()
    const response = await post(app, `/members/avatar/parts/${PECA_PAGA}/buy`, roleHeaders('admin'))
    expect(response.status).toBe(402)
    expect(await avatar.listInventory(STAFF_USER, 'adult')).not.toContain(PECA_PAGA)
    expect(await gamification.getBalance(STAFF_USER, 'adult')).toBe(0)
  })
  test('quarto pago exige moedas também para a equipe, sem fabricar posse', async () => {
    const { app, room } = buildStaffApp()
    const response = await post(app, '/members/room/items/floresta/buy', roleHeaders('staff'))
    expect(response.status).toBe(402)
    expect(await room.listInventory(STAFF_USER, 'adult')).not.toContain('floresta')
  })

  test('protetor de sequência não é mais vendido, nem para a equipe (410)', async () => {
    const { app } = buildApp()
    const res = await post(
      app,
      '/members/gamification/streak-freeze/buy?audience=kids',
      roleHeaders('admin'),
    )
    expect(res.status).toBe(410)
  })

  test('customer sem saldo continua 402 (sem regressão)', async () => {
    const { app } = buildApp()
    const res = await post(app, `/members/avatar/parts/${PECA_PAGA}/buy`, {
      'x-auth-user-id': STAFF_USER,
      'x-auth-user-role': 'customer',
    })
    expect(res.status).toBe(402)
  })
})
