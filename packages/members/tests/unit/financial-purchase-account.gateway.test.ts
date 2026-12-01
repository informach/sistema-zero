import { expect, test } from 'bun:test'
import { FinancialSourceUnavailableError } from '../../src/domain/entitlement/financial-source.errors'
import { FinancialPurchaseAccountGateway } from '../../src/infrastructure/gateways/financial-purchase-account.gateway'

const accountId = crypto.randomUUID(),
  base = { baseUrl: 'http://auth.test.invalid', internalToken: 'controlled-existing-auth-token' }

test('checks the exact Auth account without cache, redirects or account creation', async () => {
  const gateway = new FinancialPurchaseAccountGateway({
    ...base,
    fetchImpl: async (url, init) => {
      expect(String(url)).toBe(`${base.baseUrl}/auth/internal/users/emails`)
      expect(init?.method).toBe('POST')
      expect(init?.cache).toBe('no-store')
      expect(init?.redirect).toBe('error')
      expect(new Headers(init?.headers).get('x-internal-token')).toBe(base.internalToken)
      expect(JSON.parse(String(init?.body))).toEqual({ ids: [accountId] })
      return Response.json({ users: [{ id: accountId, status: 'active', email: 'ignored' }] })
    },
  })
  expect(await gateway.isActive(accountId)).toBe(true)
})

test('missing, pending, suspended and blocked accounts are explicitly inactive', async () => {
  for (const status of ['missing', 'pending', 'suspended', 'blocked']) {
    const gateway = new FinancialPurchaseAccountGateway({
      ...base,
      fetchImpl: async () =>
        Response.json({ users: status === 'missing' ? [] : [{ id: accountId, status }] }),
    })
    expect(await gateway.isActive(accountId)).toBe(false)
  }
})

test('legacy status omission, wrong account, duplicates and malformed responses are unavailable', async () => {
  for (const body of [
    {},
    { users: [{ id: accountId }] },
    { users: [{ id: accountId, status: true }] },
    { users: [{ id: accountId, status: 'future-state' }] },
    { users: [{ id: crypto.randomUUID(), status: 'active' }] },
    { users: [{ id: 'invalid', status: 'active' }] },
    { users: Array.from({ length: 2 }, () => ({ id: accountId, status: 'active' })) },
  ]) {
    const gateway = new FinancialPurchaseAccountGateway({
      ...base,
      fetchImpl: async () => Response.json(body),
    })
    await expect(gateway.isActive(accountId)).rejects.toBeInstanceOf(
      FinancialSourceUnavailableError,
    )
  }
})

test('transport errors, HTTP errors and excessive body bytes cannot prove account activity', async () => {
  for (const fetchImpl of [
    async () => {
      throw new Error('controlled-network-error')
    },
    async () => new Response(null, { status: 503 }),
    async () => new Response('invalid-json'),
    async () => new Response(' '.repeat(4097)),
    async () => Response.json({ users: [] }, { headers: { 'content-length': '5000' } }),
  ]) {
    const gateway = new FinancialPurchaseAccountGateway({ ...base, fetchImpl })
    await expect(gateway.isActive(accountId)).rejects.toBeInstanceOf(
      FinancialSourceUnavailableError,
    )
  }
})

test('cancellation and timeout end even a non-cooperative fetch and cancel its late body', async () => {
  let calls = 0,
    canceled = false,
    resolveCanceled!: () => void,
    resolveLate!: (response: Response) => void
  const whenCanceled = new Promise<void>((resolve) => {
    resolveCanceled = resolve
  })
  const late = new Promise<Response>((resolve) => {
    resolveLate = resolve
  })
  const gateway = new FinancialPurchaseAccountGateway({
    ...base,
    timeoutMs: 10,
    fetchImpl: async () => {
      calls++
      return late
    },
  })
  await expect(gateway.isActive(accountId)).rejects.toBeInstanceOf(FinancialSourceUnavailableError)
  expect(calls).toBe(1)
  resolveLate(
    new Response(
      new ReadableStream({
        cancel() {
          canceled = true
          resolveCanceled()
        },
      }),
    ),
  )
  await whenCanceled
  expect(canceled).toBe(true)
  const controller = new AbortController()
  controller.abort()
  await expect(gateway.isActive(accountId, { signal: controller.signal })).rejects.toBeInstanceOf(
    FinancialSourceUnavailableError,
  )
  expect(calls).toBe(1)
})

test('configuration and subject validation reject missing credentials and unsafe addresses', async () => {
  for (const input of [
    { ...base, internalToken: '' },
    { ...base, baseUrl: 'http://user:password@auth.test.invalid' },
    { ...base, baseUrl: `${base.baseUrl}/other-path` },
    { ...base, timeoutMs: 0 },
    { ...base, timeoutMs: 8001 },
  ])
    expect(() => new FinancialPurchaseAccountGateway(input)).toThrow()
  const gateway = new FinancialPurchaseAccountGateway({
    ...base,
    fetchImpl: async () => {
      throw new Error('Invalid ids must not perform a network call')
    },
  })
  await expect(gateway.isActive('not-a-uuid')).rejects.toBeInstanceOf(
    FinancialSourceUnavailableError,
  )
})
