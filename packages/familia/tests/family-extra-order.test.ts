import { describe, expect, mock, test } from 'bun:test'
import {
  FAMILY_EXTRA_REFUSAL_CODES,
  type FamilyAccountExtraQuoteView,
} from '@sistemazero/core/commerce/family-order'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { createFamilyExtraOrderRoutes } from '../src/server/family-extras'
import { orderView, payer, viewerId } from './fixtures/family-subscribe'

/**
 * Incluir uma criança extra depois de assinar (Mesa da família, lote 6): o BFF cota e pede pela
 * porta da conta do funil, só na sessão regular própria; a família e a licença nunca vão no corpo.
 * As recusas próprias da extra chegam com o código e a frase do funil.
 */
const adult: SessionUser = {
  id: viewerId,
  email: 'adulto@example.invalid',
  firstName: 'Mariana',
  lastName: 'Costa',
  role: 'customer',
  status: 'active',
  regularSessionId: '44444444-aaaa-4444-8444-444444444444',
}
type Result = { status: number; body: unknown }

const terms = {
  version: 'termos-familia-2026-12',
  sha256: 'a'.repeat(64),
  documentUrl: 'https://sistemazero.example/termos/familia',
}
const componentId = '99999999-aaaa-4999-8999-999999999999'

function extraQuote(over: Partial<FamilyAccountExtraQuoteView> = {}): FamilyAccountExtraQuoteView {
  return {
    plano: 'mensal',
    quoteId: '77777777-aaaa-4777-8777-777777777777',
    checkoutContextId: '88888888-aaaa-4888-8888-888888888888',
    expiresAt: '2099-12-04T15:00:00.000Z',
    base: { endsAt: '2099-12-31T15:00:00.000Z', extrasActive: 1, extrasAvailable: 2 },
    components: [
      {
        componentId,
        description: 'Criança extra',
        grossCents: 4990,
        discountCents: 0,
        netCents: 1663,
        endsAt: '2099-12-31T15:00:00.000Z',
        remainingDays: 10,
        referenceDays: 30,
        terms,
        guaranteeDays: 7,
        paymentMethods: ['card'],
      },
    ],
    totalCents: 1663,
    paymentMethods: ['card'],
    monthlyCents: 4990,
    joinsMonthly: true,
    ...over,
  }
}

const orderBody = {
  idempotencyKey: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  quoteId: extraQuote().quoteId,
  checkoutContextId: extraQuote().checkoutContextId,
  acceptances: [{ componentId, termsVersion: terms.version, termsSha256: terms.sha256 }],
  payer,
  payment: { kind: 'card', token: 'tok_efi_exemplo', brand: 'visa', last4: '4242' },
}

function setup(over: Partial<{ session: SessionUser | null; result: Result }> = {}) {
  const quote = mock(async (_body: unknown) => over.result ?? { status: 200, body: extraQuote() })
  const order = mock(async (_body: unknown) => over.result ?? { status: 200, body: orderView() })
  const status = mock(async (_body: unknown) => ({ status: 200, body: orderView() }) as Result)
  const routes = createFamilyExtraOrderRoutes({
    getSession: async () => (over.session === undefined ? adult : over.session),
    quote,
    order,
    status,
  })
  return { routes, quote, order, status }
}

function post(body: unknown, headers: Record<string, string | null> = {}) {
  const all: Record<string, string> = {}
  const base: Record<string, string | null> = {
    'content-type': 'application/json',
    'x-sz-session': adult.regularSessionId ?? null,
    'x-sz-viewer': viewerId,
    ...headers,
  }
  for (const [key, value] of Object.entries(base)) if (value !== null) all[key] = value
  return new Request('https://familia.test/api/familia/conta/extras/pedido', {
    method: 'POST',
    headers: all,
    body: JSON.stringify(body),
  })
}

const error = async (response: Response) =>
  ((await response.json()) as { error: { code: string; message?: string } }).error

describe('criança extra depois de assinar: o BFF', () => {
  test('cota pela sessão regular própria, resposta conferida e privada', async () => {
    const { routes, quote } = setup()
    const response = await routes.quote.POST(post({ extras: 2 }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(extraQuote())
    expect(quote).toHaveBeenCalledWith({ extras: 2 })
  })

  test('o corpo nunca leva a família nem a licença, e passa de 3 é recusado aqui', async () => {
    const { routes, quote, order } = setup()
    const familyId = 'cccccccc-aaaa-4ccc-8ccc-cccccccccccc'
    for (const body of [
      { extras: 1, familyId },
      { extras: 1, licenseId: familyId },
      { extras: 0 },
      { extras: 4 },
      null,
    ]) {
      const response = await routes.quote.POST(post(body))
      expect(response.status).toBe(400)
      expect((await error(response)).code).toBe('INVALID_INPUT')
    }
    const response = await routes.order.POST(post({ ...orderBody, familyId }))
    expect(response.status).toBe(400)
    expect(quote).not.toHaveBeenCalled()
    expect(order).not.toHaveBeenCalled()
  })

  test('sem sessão, suporte, perfil, outra aba ou outro documento não chegam ao funil', async () => {
    const cases: [SessionUser | null, Record<string, string | null>, number, string][] = [
      [null, {}, 401, 'UNAUTHENTICATED'],
      [
        { ...adult, act: { sub: 'eeeeeeee-aaaa-4eee-8eee-eeeeeeeeeeee' } } as SessionUser,
        {},
        403,
        'IMPERSONATION_FORBIDDEN',
      ],
      [{ ...adult, regularSessionId: undefined }, {}, 403, 'OWN_ACCOUNT_REQUIRED'],
      [adult, { 'x-sz-viewer': null }, 409, 'SESSION_CHANGED'],
      [adult, { 'x-sz-session': 'ffffffff-aaaa-4fff-8fff-ffffffffffff' }, 409, 'SESSION_CHANGED'],
    ]
    for (const [session, headers, statusCode, expected] of cases) {
      const { routes, quote, order } = setup({ session })
      const quoted = await routes.quote.POST(post({ extras: 1 }, headers))
      expect(quoted.status).toBe(statusCode)
      expect((await error(quoted)).code).toBe(expected)
      const ordered = await routes.order.POST(post(orderBody, headers))
      expect(ordered.status).toBe(statusCode)
      expect(quote).not.toHaveBeenCalled()
      expect(order).not.toHaveBeenCalled()
    }
  })

  test('pede com o corpo autorizado e devolve o pedido conferido', async () => {
    const { routes, order } = setup()
    const response = await routes.order.POST(post(orderBody))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(orderView())
    expect(order).toHaveBeenCalledWith(orderBody)
  })

  test('sem login recente: pede para confirmar a identidade', async () => {
    const { routes } = setup({
      result: {
        status: 403,
        body: { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'x', maxAgeSeconds: 900 } },
      },
    })
    for (const response of [
      await routes.quote.POST(post({ extras: 1 })),
      await routes.order.POST(post(orderBody)),
    ]) {
      expect(response.status).toBe(403)
      const body = await error(response)
      expect(body.code).toBe('PARENT_REAUTH_REQUIRED')
      expect(body.message).toContain('confirme que é você')
    }
  })

  test('as recusas da extra passam com o código e a frase do funil', async () => {
    for (const code of FAMILY_EXTRA_REFUSAL_CODES) {
      const message = `Frase do funil para ${code}.`
      const { routes } = setup({ result: { status: 409, body: { error: { code, message } } } })
      const response = await routes.order.POST(post(orderBody))
      expect(response.status).toBe(409)
      expect(await error(response)).toEqual({ code, message })
    }
    const { routes } = setup({
      result: { status: 409, body: { error: { code: 'OUTRO', message: 'Outro conflito.' } } },
    })
    expect(await error(await routes.quote.POST(post({ extras: 1 })))).toEqual({
      code: 'FAMILY_ORDER_CONFLICT',
      message: 'Outro conflito.',
    })
  })

  test('resposta perdida consulta pela chave uma vez, sem reenviar o cartão', async () => {
    const { routes, order, status } = setup()
    order.mockResolvedValueOnce({ status: 503, body: null })
    const response = await routes.order.POST(post(orderBody))
    expect(response.status).toBe(200)
    expect(order).toHaveBeenCalledTimes(1)
    expect(status).toHaveBeenCalledWith({
      idempotencyKey: orderBody.idempotencyKey,
      quoteId: orderBody.quoteId,
    })
  })

  test('cotação fora do contrato ou funil fora do ar vira indisponível', async () => {
    const torta = setup({ result: { status: 200, body: { ...extraQuote(), familyId: 'x' } } })
    const response = await torta.routes.quote.POST(post({ extras: 1 }))
    expect(response.status).toBe(503)
    expect((await error(response)).code).toBe('SERVICE_UNAVAILABLE')
    const fora = setup({ result: { status: 502, body: null } })
    expect((await fora.routes.quote.POST(post({ extras: 1 }))).status).toBe(503)
  })
})
