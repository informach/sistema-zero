import { afterEach, expect, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CurrentFamilyAccountAuthority,
  FamilyAccountAuthorityDeniedError,
  FamilyAccountAuthorityUnavailableError,
  FamilyAccountReauthenticationRequiredError,
} from '../../src/server/family-order/account-authority'

const start = Date.parse('2026-12-04T12:00:00.000Z')
let restore = () => {},
  elapsed = 0
afterEach(() => restore())
function counters() {
  elapsed = 0
  const mock = spyOn(performance, 'now').mockImplementation(() => elapsed)
  restore = () => mock.mockRestore()
}
function capture(
  options: {
    readElapsed?: number
    ttl?: number
    jwtTtl?: number
    clock?: () => Date
    state?: 'denied'
    wrongSid?: boolean
    requireRecent?: true
    authenticatedAgoMs?: number | null
  } = {},
) {
  const actor = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    sessionExpiresAt: new Date(start + (options.jwtTtl ?? 3600000)).toISOString(),
  }
  return CurrentFamilyAccountAuthority.capture({
    actor,
    action: 'course-credit-authorize',
    body: { sourcePaymentId: actor.userId },
    clock: options.clock ?? (() => new Date(start)),
    ...(options.requireRecent ? { requireRecentAuthentication: true } : {}),
    async read(request) {
      elapsed += options.readElapsed ?? 0
      const echo = options.wrongSid
        ? { ...request, actor: { ...request.actor, sessionId: randomUUID() } }
        : request
      return options.state === 'denied'
        ? { state: 'denied', request: echo }
        : {
            state: 'resolved',
            request: echo,
            accountId: actor.userId,
            role: 'customer',
            userVersion: 1,
            checkedAt: new Date(start).toISOString(),
            validUntil: new Date(start + (options.ttl ?? 2000)).toISOString(),
            ...(request.includeAuthentication
              ? {
                  authentication: {
                    authenticatedAt:
                      options.authenticatedAgoMs === null
                        ? null
                        : new Date(start - (options.authenticatedAgoMs ?? 0)).toISOString(),
                    passwordSet: false,
                  },
                }
              : {}),
          }
    },
  })
}
const rejection = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

test('comando sensível exige autenticação persistida recente e não renova o prazo ao repetir', async () => {
  counters()
  expect(
    await rejection(capture({ requireRecent: true, authenticatedAgoMs: null })),
  ).toBeInstanceOf(FamilyAccountReauthenticationRequiredError)
  expect(
    await rejection(capture({ requireRecent: true, authenticatedAgoMs: 900000 })),
  ).toBeInstanceOf(FamilyAccountReauthenticationRequiredError)
  const unknown = await capture()
  expect(() => unknown.requireRecentAuthentication()).toThrow(
    FamilyAccountReauthenticationRequiredError,
  )
  const current = await capture({ requireRecent: true, authenticatedAgoMs: 899900 })
  expect(() => current.requireRecentAuthentication()).not.toThrow()
  elapsed = 101
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
})
test('OwnRegular atual permite customer sem TEAM e vincula conta, SID, operação e corpo', async () => {
  counters()
  const current = await capture()
  expect(() => current.assertAccount(current.accountId)).not.toThrow()
  expect(() => current.assertActor(current.accountId, randomUUID())).toThrow(
    FamilyAccountAuthorityDeniedError,
  )
  expect(() => current.assertAccount(randomUUID())).toThrow(FamilyAccountAuthorityDeniedError)
  expect(() =>
    current.assertFor('course-credit-authorize', { sourcePaymentId: current.accountId }),
  ).not.toThrow()
  expect(() =>
    current.assertFor('course-credit-authorization-revoke', { sourcePaymentId: current.accountId }),
  ).toThrow(FamilyAccountAuthorityDeniedError)
  expect(() =>
    current.assertFor('course-credit-authorize', { sourcePaymentId: randomUUID() }),
  ).toThrow(FamilyAccountAuthorityDeniedError)
})
test('denegação factual é recusa tipada; eco de outro SID é indisponibilidade, sem adotar ator', async () => {
  counters()
  expect(await rejection(capture({ state: 'denied' }))).toBeInstanceOf(
    FamilyAccountAuthorityDeniedError,
  )
  expect(await rejection(capture({ wrongSid: true }))).toBeInstanceOf(
    FamilyAccountAuthorityUnavailableError,
  )
})
test('prazo original inclui RPC e expira mesmo com relógio civil parado', async () => {
  counters()
  expect(await rejection(capture({ readElapsed: 2000 }))).toBeInstanceOf(
    FamilyAccountAuthorityUnavailableError,
  )
})
test('janela Auth menor e JWT menor limitam saldo original; expiração não renasce', async () => {
  counters()
  const current = await capture({ readElapsed: 100, ttl: 200 })
  expect(current.remainingMs()).toBe(100)
  elapsed = 200
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
  elapsed = 101
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
})
test('JWT original não renova na captura e retrocesso civil fecha permanentemente', async () => {
  counters()
  const current = await capture({ jwtTtl: 150 })
  elapsed = 150
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
  let at = start
  const other = await capture({ clock: () => new Date(at) })
  at += 100
  other.assertCurrent()
  at--
  expect(() => other.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
  at += 2
  expect(() => other.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
})
test('restrição factual conserva callback capturado e não deixa ampliar saldo', async () => {
  counters()
  const current = await capture()
  let allowed = true
  const proof = {
    assertCurrent() {
      if (!allowed) throw new FamilyAccountAuthorityUnavailableError()
    },
    remainingMs: () => 100,
  }
  current.restrictBy(proof)
  expect(current.remainingMs()).toBe(100)
  allowed = false
  proof.assertCurrent = () => {}
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
  allowed = true
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
})
