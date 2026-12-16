import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  familyAccountActions,
  handleFamilyAccountAction,
} from '../../src/server/family-order/account-http'
import {
  FamilyExtraRefusedError,
  FamilyOrderConflictError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'
import { syntheticFamilyAccountSessions } from '../fixtures/family-account-authority'

const TOKEN = 'funnel-internal-token-family-account'
const NOW = new Date('2026-12-04T12:00:00.000Z')
const nowSeconds = Math.floor(NOW.getTime() / 1000)
type Riders = Parameters<typeof familyAccountActions>[0]['riders']
type CourseCredit = Parameters<typeof familyAccountActions>[0]['courseCredit']
type Subscribe = Parameters<typeof familyAccountActions>[0]['subscribe']
type Library = Parameters<typeof familyAccountActions>[0]['library']

const accountId = randomUUID()
const regular = (authTime: number | null = nowSeconds - 60): Record<string, string> => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': accountId,
  'x-auth-user-status': 'active',
  'x-auth-regular-session-id': randomUUID(),
  'x-auth-session-expires-at': new Date(NOW.getTime() + 3600000).toISOString(),
  ...(authTime === null ? {} : { 'x-auth-session-auth-time': String(authTime) }),
})

function call(
  action: string,
  headers: Record<string, string>,
  riders: Partial<Riders> = {},
  body: unknown = {},
  courseCredit: Partial<CourseCredit> = {},
  subscribe: Partial<Subscribe> = {},
  library: Partial<Library> = {},
) {
  return handleFamilyAccountAction(
    new Request(`http://funnel.test/api/internal/family-account/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    action,
    {
      internalToken: TOKEN,
      authority: syntheticFamilyAccountSessions(() => NOW),
      actions: familyAccountActions({
        riders: riders as Riders,
        courseCredit: courseCredit as CourseCredit,
        subscribe: subscribe as Subscribe,
        library: library as Library,
      }),
      clock: () => NOW,
    },
  )
}

const errorCode = async (response: Response) =>
  ((await response.json()) as { error: { code: string } }).error.code

describe('porta da conta: extras da mensalidade pelo Família', () => {
  test('lista pela conta da sessão regular, privada e sem cache', async () => {
    const seen: string[] = []
    const response = await call('recurring-riders', regular(1), {
      async listForAccount(id) {
        seen.push(id)
        return { managesBilling: true, riders: [] }
      },
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ managesBilling: true, riders: [] })
    // Ler não pede login recente (auth_time antigo serve).
    expect(seen).toEqual([accountId])
  })

  test('sem o token interno, sem identidade ou com conta inativa não chega ao serviço', async () => {
    let reached = false
    const riders: Partial<Riders> = {
      async listForAccount() {
        reached = true
        return { managesBilling: true, riders: [] }
      },
    }
    const { 'x-internal-token': _t, ...noToken } = regular()
    expect((await call('recurring-riders', noToken, riders)).status).toBe(401)
    expect(
      (await call('recurring-riders', { ...regular(), 'x-internal-token': 'outro' }, riders))
        .status,
    ).toBe(401)
    const { 'x-auth-user-id': _u, ...noUser } = regular()
    expect((await call('recurring-riders', noUser, riders)).status).toBe(401)
    expect(
      (await call('recurring-riders', { ...regular(), 'x-auth-user-status': 'suspended' }, riders))
        .status,
    ).toBe(403)
    expect(reached).toBe(false)
  })

  test('perfil, suporte, desktop, Kids ou sessão sem SID regular são recusados', async () => {
    let reached = false
    const riders: Partial<Riders> = {
      async listForAccount() {
        reached = true
        return { managesBilling: true, riders: [] }
      },
    }
    const { 'x-auth-regular-session-id': _s, ...noSid } = regular()
    for (const headers of [
      noSid,
      { ...regular(), 'x-auth-account-id': randomUUID() },
      { ...regular(), 'x-auth-impersonator-id': randomUUID() },
      { ...regular(), 'x-auth-desktop-device-id': randomUUID() },
      { ...regular(), 'x-auth-kids-context': 'parent' },
      {
        ...noSid,
        'x-auth-kids-context': 'parent',
        'x-auth-kids-session-id': randomUUID(),
        'x-auth-kids-auth-time': String(nowSeconds),
      },
    ]) {
      const response = await call('recurring-riders', headers, riders)
      expect(response.status).toBe(403)
      expect(await errorCode(response)).toBe('FORBIDDEN')
    }
    expect(reached).toBe(false)
  })

  test('retirar pede login recente; com ele, só a extra pedida segue ao serviço', async () => {
    const calls: unknown[] = []
    const riders: Partial<Riders> = {
      async leaveForAccount(id, body) {
        calls.push({ id, body })
        return {
          orderId: randomUUID(),
          componentId: randomUUID(),
          state: 'leaving',
          monthlyCents: 4990,
          coveredUntil: null,
          joinedAt: null,
          leftAt: null,
          leaveRequestedAt: NOW.toISOString(),
        }
      },
    }
    const ref = { orderId: randomUUID(), componentId: randomUUID() }
    for (const authTime of [null, nowSeconds - 16 * 60, nowSeconds + 5 * 60]) {
      const response = await call('recurring-rider-leave', regular(authTime), riders, ref)
      expect(response.status).toBe(403)
      expect(await errorCode(response)).toBe('PARENT_REAUTH_REQUIRED')
    }
    expect(calls).toEqual([])
    const response = await call('recurring-rider-leave', regular(nowSeconds - 60), riders, ref)
    expect(response.status).toBe(200)
    expect(calls).toEqual([{ id: accountId, body: ref }])
  })

  test('ação desconhecida, JSON torto, corpo grande e erros do serviço', async () => {
    expect((await call('outra', regular())).status).toBe(404)
    expect((await call('recurring-rider-leave', regular(), {}, '{')).status).toBe(400)
    expect(
      (await call('recurring-rider-leave', regular(), {}, { pad: 'x'.repeat(3000) })).status,
    ).toBe(413)
    const conflict = await call(
      'recurring-rider-leave',
      regular(),
      {
        async leaveForAccount() {
          throw new FamilyOrderConflictError(
            'A conta não administra a cobrança de uma família ativa.',
          )
        },
      },
      { orderId: randomUUID(), componentId: randomUUID() },
    )
    expect(conflict.status).toBe(409)
    const down = await call('recurring-riders', regular(), {
      async listForAccount() {
        throw new OrderDependencyUnavailableError('P1-02', 'fora')
      },
    })
    expect(down.status).toBe(503)
    expect(down.headers.get('retry-after')).toBe('30')
  })
})

describe('porta da conta: autorização do crédito do curso (passo 7)', () => {
  const view = { otherAdult: true, courses: [] }

  test('listar não pede login recente; autorizar e retirar pedem', async () => {
    const calls: string[] = []
    const courseCredit: Partial<CourseCredit> = {
      async listForAccount(id) {
        calls.push(`list:${id}`)
        return view
      },
      async authorizeForAccount(id, body) {
        calls.push(`authorize:${id}:${JSON.stringify(body)}`)
        return view
      },
      async revokeForAccount(id, body) {
        calls.push(`revoke:${id}:${JSON.stringify(body)}`)
        return view
      },
    }
    const sourcePaymentId = randomUUID()
    expect((await call('course-credits', regular(1), {}, {}, courseCredit)).status).toBe(200)
    for (const action of ['course-credit-authorize', 'course-credit-authorization-revoke']) {
      const stale = await call(
        action,
        regular(nowSeconds - 16 * 60),
        {},
        { sourcePaymentId },
        courseCredit,
      )
      expect(stale.status).toBe(403)
      const payload = (await stale.json()) as { error: { code: string; message: string } }
      expect(payload.error.code).toBe('PARENT_REAUTH_REQUIRED')
      expect(payload.error.message).toContain('crédito do curso')
      const fresh = await call(action, regular(), {}, { sourcePaymentId }, courseCredit)
      expect(fresh.status).toBe(200)
      expect(await fresh.json()).toEqual(view)
    }
    expect(calls).toEqual([
      `list:${accountId}`,
      `authorize:${accountId}:${JSON.stringify({ sourcePaymentId })}`,
      `revoke:${accountId}:${JSON.stringify({ sourcePaymentId })}`,
    ])
  })

  test('nome de ação herdado do objeto não vira ação', async () => {
    for (const action of ['toString', 'constructor', '__proto__', 'hasOwnProperty'])
      expect((await call(action, regular())).status).toBe(404)
  })
})

describe('porta da conta: cotação da assinatura', () => {
  test('cota sem pedir login recente; o corpo segue com a conta da sessão', async () => {
    const seen: string[] = []
    const subscribe: Partial<Subscribe> = {
      async quoteForAccount(id, body) {
        seen.push(`${id}:${JSON.stringify(body)}`)
        return {
          plano: 'anual',
          quoteId: randomUUID(),
          checkoutContextId: randomUUID(),
          expiresAt: new Date(NOW.getTime() + 60_000).toISOString(),
          components: [
            {
              componentId: randomUUID(),
              kind: 'base',
              description: 'Plano anual',
              quantity: 1,
              grossCents: 319000,
              discountCents: 0,
              netCents: 319000,
              recurring: false,
              endsWithBase: false,
              renewal: null,
              terms: {
                version: 'synthetic-family',
                sha256: 'a'.repeat(64),
                documentUrl: 'https://terms.example.invalid',
              },
              guaranteeDays: 7,
              paymentMethods: ['pix'],
            },
          ],
          totalCents: 319000,
          paymentMethods: ['pix'],
          courseCredits: [],
        }
      },
    }
    const response = await call(
      'subscribe-quote',
      regular(1),
      {},
      { plano: 'anual', extras: 1 },
      {},
      subscribe,
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(seen).toEqual([`${accountId}:${JSON.stringify({ plano: 'anual', extras: 1 })}`])
  })
})

test('ação nova registrada também recebe a mesma sessão atual e a correlação original', async () => {
  let reached = 0
  const body = { quoteId: randomUUID() }
  const response = await handleFamilyAccountAction(
    new Request('http://funnel.test/api/internal/family-account/quote', {
      method: 'POST',
      headers: { ...regular(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    'quote',
    {
      internalToken: TOKEN,
      authority: syntheticFamilyAccountSessions(() => NOW),
      clock: () => NOW,
      actions: {
        quote: {
          async run(account, input, current) {
            current.assertAccount(account)
            current.assertFor('quote', input)
            reached++
            return { prepared: true }
          },
        },
      },
    },
  )
  expect(response.status).toBe(200)
  expect(reached).toBe(1)
})

describe('porta da conta: ingresso da oficina (Etapa 4)', () => {
  test('cotação no teto de 2 KiB; pedido com o e-mail da sessão, sem login recente, até 8 KiB', async () => {
    const seen: unknown[] = []
    const subscribe: Partial<Subscribe> = {
      async workshopQuoteForAccount(id, body) {
        seen.push(['quote', id, body])
        return {} as never
      },
      async workshopOrderForAccount(id, body, email) {
        seen.push(['order', id, email, (body as { note: string }).note.length])
        return {} as never
      },
    }
    const quote = await call('workshop-quote', regular(1), {}, { cohortId: 'c' }, {}, subscribe)
    expect(quote.status).toBe(200)
    expect(
      (await call('workshop-quote', regular(), {}, { note: 'x'.repeat(3 * 1024) }, {}, subscribe))
        .status,
    ).toBe(413)
    const note = 'x'.repeat(4 * 1024)
    const order = await call(
      'workshop-order',
      { ...regular(1), 'x-auth-user-email': 'mae@example.com' },
      {},
      { note },
      {},
      subscribe,
    )
    expect(order.status).toBe(200)
    expect(seen).toEqual([
      ['quote', accountId, { cohortId: 'c' }],
      ['order', accountId, 'mae@example.com', note.length],
    ])
    expect(
      (await call('workshop-order', regular(), {}, { note: 'x'.repeat(9 * 1024) }, {}, subscribe))
        .status,
    ).toBe(413)
  })
})

describe('porta da conta: pedido e estado da assinatura', () => {
  test('o pedido vai com a conta e o e-mail da sessão, sem login recente, até 8 KiB', async () => {
    const seen: unknown[] = []
    const subscribe: Partial<Subscribe> = {
      async orderForAccount(id, body, email) {
        seen.push([id, email, (body as { note: string }).note.length])
        return { orderId: 'o' } as never
      },
    }
    const note = 'x'.repeat(4 * 1024)
    const response = await call(
      'subscribe-order',
      { ...regular(1), 'x-auth-user-email': 'mae@example.com' },
      {},
      { note },
      {},
      subscribe,
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(seen).toEqual([[accountId, 'mae@example.com', note.length]])
    const tooLarge = await call(
      'subscribe-order',
      regular(),
      {},
      { note: 'x'.repeat(9 * 1024) },
      {},
      subscribe,
    )
    expect(tooLarge.status).toBe(413)
    expect(seen).toHaveLength(1)
  })

  test('sem e-mail da borda o pedido recebe null; o estado continua no teto de 2 KiB', async () => {
    const emails: unknown[] = []
    const subscribe: Partial<Subscribe> = {
      async orderForAccount(_id, _body, email) {
        emails.push(email)
        return {} as never
      },
      async statusForAccount(id, body) {
        emails.push(`${id}:${JSON.stringify(body)}`)
        return { orderId: 'o' } as never
      },
    }
    expect((await call('subscribe-order', regular(), {}, {}, {}, subscribe)).status).toBe(200)
    const orderId = randomUUID()
    expect(
      (await call('subscribe-status', regular(1), {}, { orderId }, {}, subscribe)).status,
    ).toBe(200)
    expect(emails).toEqual([null, `${accountId}:${JSON.stringify({ orderId })}`])
    const large = await call(
      'subscribe-status',
      regular(),
      {},
      { orderId: 'x'.repeat(3 * 1024) },
      {},
      subscribe,
    )
    expect(large.status).toBe(413)
  })

  test('perfil, Kids ou suporte nunca pedem nem acompanham', async () => {
    const subscribe: Partial<Subscribe> = {
      async orderForAccount() {
        throw new Error('não devia chegar')
      },
      async statusForAccount() {
        throw new Error('não devia chegar')
      },
    }
    const { 'x-auth-regular-session-id': _regular, ...withoutRegular } = regular()
    for (const action of ['subscribe-order', 'subscribe-status'])
      expect((await call(action, withoutRegular, {}, {}, {}, subscribe)).status).toBe(403)
  })
})

describe('porta da conta: biblioteca avulsa', () => {
  test('vitrine e cotação sem login recente, com a conta da sessão e o corpo exato', async () => {
    const seen: string[] = []
    const library: Partial<Library> = {
      async offersForAccount(id, body) {
        seen.push(`offers:${id}:${JSON.stringify(body)}`)
        return { includedInSubscription: true, items: [], hasMore: false, nextCursor: null }
      },
      async quoteForAccount(id, body) {
        seen.push(`quote:${id}:${JSON.stringify(body)}`)
        return {} as never
      },
    }
    const offers = await call('library-offers', regular(1), {}, {}, {}, {}, library)
    expect(offers.status).toBe(200)
    expect(offers.headers.get('cache-control')).toBe('private, no-store')
    const body = { libraryId: randomUUID(), slug: 'school', plano: 'anual' }
    expect((await call('library-quote', regular(1), {}, body, {}, {}, library)).status).toBe(200)
    expect(seen).toEqual([`offers:${accountId}:{}`, `quote:${accountId}:${JSON.stringify(body)}`])
  })

  test('as recusas do pedido familiar viram o HTTP de sempre; corpo grande é 413', async () => {
    const library: Partial<Library> = {
      async offersForAccount() {
        throw new FamilyOrderConflictError('A assinatura da família ainda não está disponível.')
      },
      async quoteForAccount() {
        throw new OrderDependencyUnavailableError('catalog', 'fora')
      },
    }
    const closed = await call('library-offers', regular(), {}, {}, {}, {}, library)
    expect(closed.status).toBe(409)
    const down = await call('library-quote', regular(), {}, { slug: 'x' }, {}, {}, library)
    expect(down.status).toBe(503)
    const large = await call(
      'library-quote',
      regular(),
      {},
      { slug: 'x'.repeat(3 * 1024) },
      {},
      {},
      library,
    )
    expect(large.status).toBe(413)
  })

  test('perfil, Kids ou suporte nunca veem nem cotam', async () => {
    const library: Partial<Library> = {
      async offersForAccount() {
        throw new Error('não devia chegar')
      },
      async quoteForAccount() {
        throw new Error('não devia chegar')
      },
    }
    const { 'x-auth-regular-session-id': _regular, ...withoutRegular } = regular()
    for (const action of ['library-offers', 'library-quote'])
      expect((await call(action, withoutRegular, {}, {}, {}, {}, library)).status).toBe(403)
  })
})

describe('porta da conta: criança extra depois de assinar (Mesa da família, lote 6)', () => {
  type Extra = NonNullable<Parameters<typeof familyAccountActions>[0]['extra']>
  function callExtra(
    action: 'extra-quote' | 'extra-order',
    headers: Record<string, string>,
    extra: Partial<Extra>,
    body: unknown,
  ) {
    return handleFamilyAccountAction(
      new Request(`http://funnel.test/api/internal/family-account/${action}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-auth-user-email': 'adulto@example.com',
          ...headers,
        },
        body: JSON.stringify(body),
      }),
      action,
      {
        internalToken: TOKEN,
        authority: syntheticFamilyAccountSessions(() => NOW),
        actions: familyAccountActions({
          riders: {} as Riders,
          courseCredit: {} as CourseCredit,
          subscribe: {} as Subscribe,
          library: {} as Library,
          extra: extra as Extra,
        }),
        clock: () => NOW,
      },
    )
  }

  test('cotar e pedir pedem login recente: sem ele, 403 PARENT_REAUTH_REQUIRED antes do serviço', async () => {
    let reached = false
    const extra: Partial<Extra> = {
      async quoteForAccount() {
        reached = true
        throw new Error('Não deveria cotar.')
      },
      async orderForAccount() {
        reached = true
        throw new Error('Não deveria pedir.')
      },
    }
    for (const action of ['extra-quote', 'extra-order'] as const) {
      for (const authTime of [null, nowSeconds - 16 * 60]) {
        const response = await callExtra(action, regular(authTime), extra, { extras: 1 })
        expect(response.status).toBe(403)
        const payload = (await response.json()) as {
          error: { code: string; message: string; maxAgeSeconds: number }
        }
        expect(payload.error).toEqual({
          code: 'PARENT_REAUTH_REQUIRED',
          message: 'Confirme sua identidade para incluir uma criança extra.',
          maxAgeSeconds: 900,
        })
      }
    }
    expect(reached).toBe(false)
  })

  test('com login recente, a conta e o e-mail vêm da borda; a recusa sai com o motivo', async () => {
    const seen: unknown[] = []
    const extra: Partial<Extra> = {
      async quoteForAccount(id, body) {
        seen.push(['quote', id, body])
        throw new FamilyExtraRefusedError(
          'FAMILY_EXTRA_LIMIT',
          'A família pode ter até 3 crianças extras, e esta inclusão passaria desse limite.',
        )
      },
      async orderForAccount(id, body, email) {
        seen.push(['order', id, body, email])
        return {} as Awaited<ReturnType<Extra['orderForAccount']>>
      },
    }
    const quote = await callExtra('extra-quote', regular(), extra, { extras: 1 })
    expect(quote.status).toBe(409)
    expect(await errorCode(quote)).toBe('FAMILY_EXTRA_LIMIT')
    const order = await callExtra('extra-order', regular(), extra, { quoteId: 'x' })
    expect(order.status).toBe(200)
    expect(seen).toEqual([
      ['quote', accountId, { extras: 1 }],
      ['order', accountId, { quoteId: 'x' }, 'adulto@example.com'],
    ])
  })

  test('sem a dependência, as ações não existem (404)', async () => {
    const response = await call('extra-quote', regular())
    expect(response.status).toBe(404)
  })
})
