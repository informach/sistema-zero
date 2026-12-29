import { describe, expect, mock, test } from 'bun:test'
import type { FamilyRecurringRiderView } from '@sistemazero/core/commerce/family-order'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { safeConfirmNext } from '../src/app/(app)/minha-familia/confirmar/confirm-next'
import {
  familyExtraLine,
  leaveConfirmation,
  leaveErrorMessage,
  visibleExtras,
} from '../src/lib/family-extras'
import { createFamilyExtrasRoutes } from '../src/server/family-extras'

/**
 * Crianças extras na mensalidade (proposta Família): a Conta lista e retira pela porta da conta do
 * funil. A família nunca vem do navegador; suporte, perfil e Kids não passam.
 */
const userId = '33333333-aaaa-4333-8333-333333333333'
const adult: SessionUser = {
  id: userId,
  email: 'adulto@example.invalid',
  firstName: 'Mariana',
  lastName: 'Costa',
  role: 'customer',
  status: 'active',
  regularSessionId: '44444444-aaaa-4444-8444-444444444444',
}
const rider: FamilyRecurringRiderView = {
  orderId: '55555555-aaaa-4555-8555-555555555555',
  componentId: '66666666-aaaa-4666-8666-666666666666',
  state: 'active',
  monthlyCents: 4990,
  coveredUntil: '2026-12-31T15:00:00.000Z',
  joinedAt: '2026-12-02T10:00:00.000Z',
  leftAt: null,
  leaveRequestedAt: null,
}
const ref = { orderId: rider.orderId, componentId: rider.componentId }

function setup(
  over: Partial<{
    session: SessionUser | null
    listed: { status: number; body: unknown }
    left: { status: number; body: unknown }
  }> = {},
) {
  const list = mock(
    async () => over.listed ?? { status: 200, body: { managesBilling: true, riders: [rider] } },
  )
  const leave = mock(
    async (_ref: { orderId: string; componentId: string }) =>
      over.left ?? { status: 200, body: { ...rider, state: 'leaving' } },
  )
  const routes = createFamilyExtrasRoutes({
    getSession: async () => (over.session === undefined ? adult : over.session),
    list,
    leave,
  })
  return { routes, list, leave }
}

function leaveRequest(body: unknown, viewer: string | null = userId) {
  return new Request('https://familia.test/api/familia/conta/extras/retirar', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(viewer ? { 'x-sz-viewer': viewer } : {}) },
    body: JSON.stringify(body),
  })
}

const code = async (response: Response) =>
  ((await response.json()) as { error: { code: string; message?: string } }).error

describe('extras na mensalidade: o BFF da Conta', () => {
  test('lista pela sessão regular própria, privada', async () => {
    const { routes, list } = setup()
    const response = await routes.list.GET()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ managesBilling: true, riders: [rider] })
    expect(list).toHaveBeenCalledTimes(1)
  })

  test('sem sessão, suporte, perfil, Kids ou sem SID regular: nada vai ao funil', async () => {
    for (const [session, status, expected] of [
      [null, 401, 'UNAUTHENTICATED'],
      [{ ...adult, act: { sub: 'x', email: 'a@b.c', name: 'A' } }, 403, 'IMPERSONATION_FORBIDDEN'],
      [{ ...adult, activeProfile: { id: 'p' } }, 403, 'OWN_ACCOUNT_REQUIRED'],
      [{ ...adult, kids: { kind: 'student' } }, 403, 'OWN_ACCOUNT_REQUIRED'],
      [{ ...adult, regularSessionId: undefined }, 403, 'OWN_ACCOUNT_REQUIRED'],
    ] as const) {
      const { routes, list, leave } = setup({ session: session as unknown as SessionUser | null })
      const listed = await routes.list.GET()
      expect(listed.status).toBe(status)
      expect((await code(listed)).code).toBe(expected)
      expect((await routes.leave.POST(leaveRequest(ref))).status).toBe(status)
      expect(list).not.toHaveBeenCalled()
      expect(leave).not.toHaveBeenCalled()
    }
  })

  test('resposta fora do contrato ou funil fora vira 503, nunca lista vazia', async () => {
    for (const listed of [
      { status: 200, body: { riders: [rider] } },
      { status: 200, body: { managesBilling: true, riders: [{ ...rider, extra: 1 }] } },
      { status: 503, body: null },
      { status: 404, body: null },
    ]) {
      const response = await setup({ listed }).routes.list.GET()
      expect(response.status).toBe(503)
    }
    expect((await setup({ listed: { status: 401, body: null } }).routes.list.GET()).status).toBe(
      401,
    )
  })

  test('retirar confere a conta da página e manda só a extra pedida', async () => {
    const { routes, leave } = setup()
    expect((await code(await routes.leave.POST(leaveRequest(ref, null)))).code).toBe(
      'SESSION_CHANGED',
    )
    expect((await routes.leave.POST(leaveRequest(ref, 'outra'))).status).toBe(409)
    for (const body of [
      { ...ref, familyId: userId },
      { orderId: 'x', componentId: rider.componentId },
    ])
      expect((await routes.leave.POST(leaveRequest(body))).status).toBe(400)
    expect(leave).not.toHaveBeenCalled()
    const response = await routes.leave.POST(leaveRequest(ref))
    expect(response.status).toBe(200)
    expect(((await response.json()) as FamilyRecurringRiderView).state).toBe('leaving')
    expect(leave.mock.calls).toEqual([[ref]])
  })

  test('recusas do funil viram frases da família; resposta de outra extra é recusada', async () => {
    const cases = [
      [
        { status: 403, body: { error: { code: 'PARENT_REAUTH_REQUIRED' } } },
        403,
        'PARENT_REAUTH_REQUIRED',
      ],
      [
        { status: 409, body: { error: { code: 'FAMILY_ORDER_CONFLICT' } } },
        409,
        'FAMILY_ORDER_CONFLICT',
      ],
      [{ status: 404, body: null }, 404, 'RIDER_NOT_FOUND'],
      [{ status: 422, body: null }, 400, 'INVALID_INPUT'],
      [{ status: 403, body: { error: { code: 'FORBIDDEN' } } }, 503, 'SERVICE_UNAVAILABLE'],
      [{ status: 503, body: null }, 503, 'SERVICE_UNAVAILABLE'],
      [
        { status: 200, body: { ...rider, componentId: rider.orderId, state: 'leaving' } },
        503,
        'SERVICE_UNAVAILABLE',
      ],
    ] as const
    for (const [left, status, expected] of cases) {
      const response = await setup({ left }).routes.leave.POST(leaveRequest(ref))
      expect(response.status).toBe(status)
      const error = await code(response)
      expect(error.code).toBe(expected)
      // Nunca a frase técnica do serviço.
      expect(error.message ?? '').not.toContain('cobrança de uma família ativa')
    }
  })
})

describe('extras na mensalidade: o que a Conta mostra', () => {
  const now = new Date('2026-12-10T12:00:00.000Z')

  test('cada estado diz o que acontece e só joining/active podem sair', () => {
    expect(familyExtraLine(rider)).toMatchObject({ status: 'Na mensalidade', canLeave: true })
    expect(familyExtraLine(rider).note).toContain('49,90 por mês')
    expect(familyExtraLine({ ...rider, state: 'joining' }).canLeave).toBe(true)
    const leaving = familyExtraLine({ ...rider, state: 'leaving' })
    expect(leaving).toMatchObject({ status: 'Saindo da mensalidade', canLeave: false })
    expect(leaving.note).toBe(
      'Estamos confirmando a retirada da mensalidade. O acesso continua até 31/12/2026.',
    )
    expect(familyExtraLine({ ...rider, state: 'ended', coveredUntil: null }).note).toBe(
      'Não renova mais. O período já pago continua.',
    )
    expect(familyExtraLine({ ...rider, state: 'review' }).canLeave).toBe(false)
    const requested = familyExtraLine({
      ...rider,
      state: 'joining',
      leaveRequestedAt: '2026-12-04T12:00:00.000Z',
    })
    expect(requested).toMatchObject({ status: 'Retirada solicitada', canLeave: false })
    expect(requested.note).toContain('confirmando a retirada')
    expect(requested.note).not.toContain('Não renova mais')
    expect(familyExtraLine({ ...rider, state: 'joining' }).note).toContain('confirmando a inclusão')

    expect(leaveConfirmation(rider)).toContain('31/12/2026')
  })

  test('encerrada sem período pela frente sai da lista', () => {
    const ended = { ...rider, state: 'ended' as const }
    expect(
      visibleExtras(
        [
          rider,
          ended,
          { ...ended, coveredUntil: '2026-12-01T00:00:00.000Z' },
          { ...ended, coveredUntil: null },
        ],
        now,
      ),
    ).toEqual([rider, ended])
  })

  test('frases de recusa', () => {
    expect(
      leaveErrorMessage('RIDER_NOT_FOUND', 'Esta criança extra não está mais na mensalidade.'),
    ).toBe('Esta criança extra não está mais na mensalidade.')
    expect(leaveErrorMessage('SESSION_CHANGED', null)).toContain('outra aba')
    expect(leaveErrorMessage('ERROR', 'Algo deu errado.')).toContain('Tente de novo')
  })

  test('a confirmação de identidade volta para a Conta, nunca para fora dela', () => {
    expect(safeConfirmNext('/conta/compras')).toBe('/conta/compras')
    expect(safeConfirmNext('/minha-familia/crianca/x')).toBe('/minha-familia/crianca/x')
    for (const bad of [
      ['/conta', '/minha-familia'],
      '/conta/../criar',
      '/conta/%2E%2E/minha-familia/confirmar',
      '/contato',
      '//conta',
      '/conta\\x',
      'https://x/conta',
      '/minha-familia/confirmar',
    ])
      expect(safeConfirmNext(bad)).toBe('/minha-familia')
  })
})
