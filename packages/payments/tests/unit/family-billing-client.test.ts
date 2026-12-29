import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { FamilyBillingUnavailableError } from '../../src/domain/family-billing/family-billing'
import {
  cacheFamilyBillingReads,
  createFamilyBillingClients,
} from '../../src/infrastructure/gateways/family-billing.client'

// Mesa da família, lote 6: o Payments lê a família da conta no Auth (pela borda, HMAC do
// consumidor `payments`). Resposta fora do contrato, fora da janela ou de outra conta = 503.

const NOW = new Date('2026-12-16T15:00:00.000Z')
const ACCOUNT = '41000000-0000-4000-8000-00000000000a'
const OTHER = '41000000-0000-4000-8000-00000000000b'
const FAMILY = '40000000-0000-4000-8000-000000000001'
const SECRET = 'segredo-hmac-de-teste'
const SESSION = '45000000-0000-4000-8000-00000000000a'

function family() {
  return {
    familyId: FAMILY,
    familyVersion: 4,
    principalAccountId: ACCOUNT,
    adultAccountIds: [ACCOUNT, OTHER],
    adultFirstNames: { [ACCOUNT]: 'Ana', [OTHER]: null },
    callerCanManageBilling: true,
  }
}
function proof(overrides: Record<string, unknown> = {}) {
  return {
    op: 'billing_view_scope',
    accountId: ACCOUNT,
    checkedAt: NOW.toISOString(),
    validUntil: new Date(NOW.getTime() + 1_500).toISOString(),
    family: family(),
    ...overrides,
  }
}

function clients(reply: (path: string, body: unknown) => Response | Promise<Response>) {
  const calls: Array<{ url: string; init: RequestInit; body: unknown }> = []
  const built = createFamilyBillingClients({
    gatewayUrl: 'https://gateway.example.invalid/',
    hmacSecret: SECRET,
    clock: () => NOW,
    fetchImpl: async (url, init) => {
      const body = JSON.parse(String(init.body))
      calls.push({ url, init, body })
      return reply(new URL(url).pathname, body)
    },
  })
  return { ...built, calls }
}
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })

describe('cliente da família no Auth', () => {
  test('pede billing_view_scope assinado, só com a conta, e devolve a família', async () => {
    const c = clients(() => json(proof()))
    const scope = await c.authority.readScope(ACCOUNT.toUpperCase())
    expect(scope).toEqual({
      familyId: FAMILY,
      familyVersion: 4,
      principalAccountId: ACCOUNT,
      adultAccountIds: [ACCOUNT, OTHER],
      adultFirstNames: { [ACCOUNT]: 'Ana', [OTHER]: null },
      callerCanManageBilling: true,
    })
    const [call] = c.calls
    expect(call?.url).toBe(
      'https://gateway.example.invalid/auth/internal/family-commerce-authority',
    )
    expect(call?.body).toEqual({ op: 'billing_view_scope', accountId: ACCOUNT })
    const headers = call?.init.headers as Record<string, string>
    expect(headers['x-consumer-id']).toBe('payments')
    const match = /^t=(\d+),v1=([0-9a-f]+)$/.exec(headers['x-signature'] ?? '')
    expect(match).not.toBeNull()
    const timestamp = Number(match?.[1])
    expect(`t=${timestamp},v1=${match?.[2]}`).toBe(
      `t=${timestamp},v1=${signHmac(
        SECRET,
        canonicalHmacMessage({
          method: 'POST',
          path: '/auth/internal/family-commerce-authority',
          body: String(call?.init.body),
        }),
        timestamp,
      )}`,
    )
    expect(call?.init.redirect).toBe('error')
  })

  test('family null é a recusa (sem família), não falha', async () => {
    const c = clients(() => json(proof({ family: null })))
    expect(await c.authority.readScope(ACCOUNT)).toBeNull()
  })

  test('outra conta, janela vencida, corpo torto, status diferente e rede fora viram 503', async () => {
    const replies: Array<() => Response | Promise<Response>> = [
      () => json(proof({ accountId: OTHER })),
      () =>
        json(
          proof({
            checkedAt: new Date(NOW.getTime() - 10_000).toISOString(),
            validUntil: new Date(NOW.getTime() - 8_500).toISOString(),
          }),
        ),
      () => json({ ...proof(), extra: true }),
      () => json(proof(), 503),
      () => json({ error: { code: 'FORBIDDEN' } }, 403),
      () => Promise.reject(new Error('rede fora com ana@example.com')),
    ]
    for (const reply of replies) {
      const c = clients(reply)
      let caught: unknown
      try {
        await c.authority.readScope(ACCOUNT)
      } catch (error) {
        caught = error
      }
      expect(caught instanceof FamilyBillingUnavailableError).toBe(true)
      expect(String((caught as Error).message).includes('ana@example.com')).toBe(false)
    }
  })

  test('sem a URL da borda ou sem o segredo, nada sai e responde 503', async () => {
    for (const options of [
      { hmacSecret: SECRET },
      { gatewayUrl: 'https://gateway.example.invalid' },
    ]) {
      let called = false
      const c = createFamilyBillingClients({
        ...options,
        fetchImpl: async () => {
          called = true
          return json(proof())
        },
      })
      let caught: unknown
      try {
        await c.authority.readScope(ACCOUNT)
      } catch (error) {
        caught = error
      }
      expect(caught instanceof FamilyBillingUnavailableError).toBe(true)
      expect(called).toBe(false)
    }
  })

  test('os e-mails dos adultos: só os ids pedidos, sem repetir', async () => {
    const c = clients(() =>
      json({
        users: [
          {
            id: ACCOUNT.toUpperCase(),
            email: 'ana@example.com',
            firstName: 'Ana',
            activated: true,
          },
          { id: OTHER, email: 'bruno@example.com', firstName: null, activated: true },
          {
            id: '41000000-0000-4000-8000-0000000000ff',
            email: 'intruso@example.com',
            firstName: 'Intruso',
            activated: true,
          },
        ],
      }),
    )
    const contacts = await c.contacts.read([ACCOUNT, OTHER, ACCOUNT])
    expect(c.calls[0]?.body).toEqual({ ids: [ACCOUNT, OTHER] })
    expect(contacts).toEqual([
      { accountId: ACCOUNT, email: 'ana@example.com', firstName: 'Ana' },
      { accountId: OTHER, email: 'bruno@example.com', firstName: null },
    ])
    expect(await clients(() => json({ users: [] })).contacts.read([])).toEqual([])
  })

  test('com a sessão regular: pede a sessão e devolve a hora que o Auth leu', async () => {
    const c = clients(() => json(proof({ session: { authenticatedAt: 1797000000 } })))
    const scope = await c.authority.readScope(ACCOUNT, { regularSessionId: SESSION.toUpperCase() })
    expect(c.calls[0]?.body).toEqual({
      op: 'billing_view_scope',
      accountId: ACCOUNT,
      regularSessionId: SESSION,
    })
    expect(scope?.session).toEqual({ authenticatedAt: 1797000000 })
    // Sessão morta ou de outra conta: `null` (a ação recusa com login recente).
    const dead = clients(() => json(proof({ session: null })))
    expect((await dead.authority.readScope(ACCOUNT, { regularSessionId: SESSION }))?.session).toBe(
      null,
    )
    // Sem pedir a sessão, o escopo não traz o campo.
    const plain = clients(() => json(proof()))
    expect(Object.hasOwn((await plain.authority.readScope(ACCOUNT)) ?? {}, 'session')).toBe(false)
  })

  test('pediu a sessão e o Auth não respondeu sobre ela (Auth antigo): 503', async () => {
    for (const reply of [
      () => json(proof()),
      () => json(proof({ session: { authenticatedAt: -1 } })),
      () => json(proof({ session: { authenticatedAt: 1797000000, sessionId: SESSION } })),
    ]) {
      const c = clients(reply)
      let caught: unknown
      try {
        await c.authority.readScope(ACCOUNT, { regularSessionId: SESSION })
      } catch (error) {
        caught = error
      }
      expect(caught instanceof FamilyBillingUnavailableError).toBe(true)
    }
  })

  test('sessão regular fora do formato não sai do Payments', async () => {
    const c = clients(() => json(proof({ session: null })))
    let caught: unknown
    try {
      await c.authority.readScope(ACCOUNT, { regularSessionId: 'nao-e-uuid' })
    } catch (error) {
      caught = error
    }
    expect(caught).toBeDefined()
    expect(c.calls).toHaveLength(0)
  })
})

describe('cache curto das leituras da família', () => {
  function counted() {
    const calls = { scope: [] as string[], contacts: [] as string[][] }
    let fail = false
    const inner = {
      authority: {
        async readScope(accountId: string, options?: { regularSessionId?: string }) {
          calls.scope.push(`${accountId}:${options?.regularSessionId ?? ''}`)
          if (fail) throw new FamilyBillingUnavailableError()
          return {
            ...family(),
            ...(options?.regularSessionId ? { session: { authenticatedAt: 1 } } : {}),
          }
        },
      },
      contacts: {
        async read(ids: readonly string[]) {
          calls.contacts.push([...ids])
          if (fail) throw new FamilyBillingUnavailableError()
          return ids.map((id) => ({ accountId: id, email: `${id}@example.com`, firstName: null }))
        },
      },
    }
    return {
      inner,
      calls,
      failing(value: boolean) {
        fail = value
      },
    }
  }

  test('lê uma vez por alguns segundos; depois lê de novo', async () => {
    let at = 1_000_000
    const t = counted()
    const cached = cacheFamilyBillingReads(t.inner, { ttlMs: 5_000, now: () => at })
    await Promise.all([
      cached.authority.readScope(ACCOUNT),
      cached.authority.readScope(ACCOUNT.toUpperCase()),
    ])
    await cached.authority.readScope(ACCOUNT)
    expect(t.calls.scope).toHaveLength(1)
    await cached.contacts.read([OTHER, ACCOUNT])
    await cached.contacts.read([ACCOUNT, OTHER, ACCOUNT])
    expect(t.calls.contacts).toEqual([[ACCOUNT, OTHER].sort()])
    // Outro conjunto de contas é outra leitura.
    await cached.contacts.read([ACCOUNT])
    expect(t.calls.contacts).toHaveLength(2)
    at += 5_001
    await cached.authority.readScope(ACCOUNT)
    expect(t.calls.scope).toHaveLength(2)
  })

  test('com a sessão regular (pausar, cancelar) nunca usa o cache', async () => {
    const t = counted()
    const cached = cacheFamilyBillingReads(t.inner)
    await cached.authority.readScope(ACCOUNT)
    await cached.authority.readScope(ACCOUNT, { regularSessionId: SESSION })
    await cached.authority.readScope(ACCOUNT, { regularSessionId: SESSION })
    expect(t.calls.scope).toEqual([`${ACCOUNT}:`, `${ACCOUNT}:${SESSION}`, `${ACCOUNT}:${SESSION}`])
    // E a leitura com sessão não alimenta o cache da leitura sem sessão.
    expect(Object.hasOwn((await cached.authority.readScope(ACCOUNT)) ?? {}, 'session')).toBe(false)
    expect(t.calls.scope).toHaveLength(3)
  })

  test('erro não fica guardado', async () => {
    const t = counted()
    const cached = cacheFamilyBillingReads(t.inner)
    t.failing(true)
    for (const read of [
      () => cached.authority.readScope(ACCOUNT),
      () => cached.contacts.read([ACCOUNT]),
    ]) {
      let caught: unknown
      try {
        await read()
      } catch (error) {
        caught = error
      }
      expect(caught instanceof FamilyBillingUnavailableError).toBe(true)
    }
    t.failing(false)
    expect((await cached.authority.readScope(ACCOUNT))?.familyId).toBe(FAMILY)
    expect(await cached.contacts.read([ACCOUNT])).toHaveLength(1)
    expect(t.calls.scope).toHaveLength(2)
    expect(t.calls.contacts).toHaveLength(2)
  })

  test('teto de entradas: a mais antiga sai', async () => {
    const t = counted()
    const cached = cacheFamilyBillingReads(t.inner, { maxEntries: 2 })
    const ids = [ACCOUNT, OTHER, '41000000-0000-4000-8000-00000000000c']
    for (const id of ids) await cached.authority.readScope(id)
    await cached.authority.readScope(ids[2] ?? '')
    await cached.authority.readScope(ids[1] ?? '')
    expect(t.calls.scope).toHaveLength(3)
    await cached.authority.readScope(ACCOUNT)
    expect(t.calls.scope).toHaveLength(4)
  })
})
