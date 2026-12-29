import { afterEach, expect, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CurrentFamilyAccountAuthority,
  FamilyAccountAuthorityDeniedError,
  FamilyAccountAuthorityUnavailableError,
} from '../../src/server/family-order/account-authority'
import { FamilyOrderConflictError } from '../../src/server/family-order/ports'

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
          }
    },
  })
}
const rejection = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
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

// MP-12 (28/12/2026): o pedido pela conta passa por várias etapas (Auth, Catalog, Members, banco)
// que, somadas, passam de 2 s. Cada etapa tem a sua conferência (`renew`), nunca uma janela maior.
type Answer = 'resolved' | 'denied' | 'other_account' | 'throws'
function staged(options: { jwtTtl?: number } = {}) {
  let at = start
  const state = {
    answer: 'resolved' as Answer,
    readElapsed: 0,
    duringRead: () => {},
    requests: [] as unknown[],
  }
  const actor = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    sessionExpiresAt: new Date(start + (options.jwtTtl ?? 3600000)).toISOString(),
  }
  const body = { quoteId: actor.userId }
  const captured = CurrentFamilyAccountAuthority.capture({
    actor,
    action: 'subscribe-order',
    body,
    clock: () => new Date(at),
    async read(request) {
      state.requests.push(request)
      elapsed += state.readElapsed
      at += state.readElapsed
      state.duringRead()
      if (state.answer === 'throws') throw new Error('Auth fora do ar.')
      if (state.answer === 'denied') return { state: 'denied', request }
      const echo =
        state.answer === 'other_account'
          ? { ...request, actor: { ...request.actor, userId: randomUUID() } }
          : request
      return {
        state: 'resolved',
        request: echo,
        accountId: echo.actor.userId,
        role: 'customer',
        userVersion: 1,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      }
    },
  })
  return {
    captured,
    state,
    body,
    /** A etapa leva `ms` no relógio civil e no monotônico. */
    spend(ms: number) {
      at += ms
      elapsed += ms
    },
    setClock(value: number) {
      at = value
    },
    now: () => at,
  }
}
/** A família lida no Auth: vale 2 s a partir da leitura, como o `buyerFamily` de verdade. */
function familyProof(now: () => number, familyId = randomUUID()) {
  const readAt = now()
  return {
    familyId,
    assertCurrent() {
      if (now() - readAt >= 2000) throw new FamilyOrderConflictError('Família vencida.')
    },
    remainingMs: () => 2000 - (now() - readAt),
  }
}

test('MP-12: etapas que somam mais de 2 s vencem sem renovação e passam com uma conferência por etapa', async () => {
  counters()
  const single = staged()
  const one = await single.captured
  single.spend(1500)
  one.assertCurrent()
  single.spend(600)
  expect(() => one.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)

  const chain = staged()
  const current = await chain.captured
  for (let stage = 0; stage < 3; stage++) {
    chain.spend(1500)
    current.assertCurrent()
    await current.renew()
  }
  chain.spend(1500)
  expect(() => current.assertFor('subscribe-order', chain.body)).not.toThrow()
  expect(() => current.assertFor('subscribe-order', { quoteId: randomUUID() })).toThrow(
    FamilyAccountAuthorityDeniedError,
  )
  // A captura e as três renovações leram a MESMA sessão, com o mesmo pedido ao Auth.
  expect(chain.state.requests).toHaveLength(4)
  expect(new Set(chain.state.requests.map((request) => JSON.stringify(request))).size).toBe(1)
})

test('MP-12: renovação troca a família por uma releitura e não renova restrição sem ela', async () => {
  counters()
  const ctx = staged()
  const current = await ctx.captured
  current.restrictBy(familyProof(ctx.now))
  ctx.spend(1500)
  const familyId = randomUUID()
  const reread = await current.renew(async () => familyProof(ctx.now, familyId))
  expect(reread.familyId).toBe(familyId)
  // A família da captura venceria aqui; a releitura vale a partir da renovação.
  ctx.spend(1500)
  current.assertCurrent()
  expect(await rejection(current.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
})

test('MP-12: sessão revogada entre etapas recusa e continua recusa', async () => {
  counters()
  const ctx = staged()
  const current = await ctx.captured
  ctx.spend(500)
  ctx.state.answer = 'denied'
  expect(await rejection(current.renew())).toBeInstanceOf(FamilyAccountAuthorityDeniedError)
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityDeniedError)
  ctx.state.answer = 'resolved'
  expect(await rejection(current.renew())).toBeInstanceOf(FamilyAccountAuthorityDeniedError)
})

test('MP-12: Auth respondendo por outra conta ou fora do ar fecha a capacidade', async () => {
  counters()
  for (const answer of ['other_account', 'throws'] as const) {
    const ctx = staged()
    const current = await ctx.captured
    ctx.state.answer = answer
    expect(await rejection(current.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
    ctx.state.answer = 'resolved'
    expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
  }
})

test('MP-12: família trocada recusa com o erro da família e não abre janela nova', async () => {
  counters()
  const ctx = staged()
  const current = await ctx.captured
  current.restrictBy(familyProof(ctx.now))
  ctx.spend(1500)
  const changed = new FamilyOrderConflictError('A conta não administra a cobrança desta família.')
  expect(
    await rejection(
      current.renew(async () => {
        throw changed
      }),
    ),
  ).toBe(changed)
  // A janela anterior continua a mesma: vence nos 2 s da captura.
  current.assertCurrent()
  ctx.spend(500)
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
})

test('MP-12: relógio voltando antes ou durante a renovação fecha para sempre', async () => {
  counters()
  const before = staged()
  const first = await before.captured
  before.spend(500)
  first.assertCurrent()
  before.setClock(before.now() - 1)
  expect(await rejection(first.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
  before.setClock(before.now() + 10)
  expect(await rejection(first.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)

  const during = staged()
  const second = await during.captured
  during.spend(500)
  during.state.duringRead = () => during.setClock(during.now() - 100)
  expect(await rejection(second.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
  during.state.duringRead = () => {}
  expect(() => second.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
})

test('MP-12: prova vencida sem renovação não renasce e a renovação não passa do JWT', async () => {
  counters()
  const expired = staged()
  const current = await expired.captured
  expired.spend(2000)
  expect(() => current.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
  expect(await rejection(current.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)

  const slow = staged()
  const other = await slow.captured
  slow.state.readElapsed = 2000
  expect(await rejection(other.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)

  const jwt = staged({ jwtTtl: 2500 })
  const bounded = await jwt.captured
  jwt.spend(1000)
  await bounded.renew()
  expect(bounded.remainingMs()).toBe(1500)
  jwt.spend(1500)
  expect(() => bounded.assertCurrent()).toThrow(FamilyAccountAuthorityUnavailableError)
  const late = staged({ jwtTtl: 2500 })
  const after = await late.captured
  late.spend(1500)
  await after.renew()
  late.spend(1000)
  expect(await rejection(after.renew())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
})
