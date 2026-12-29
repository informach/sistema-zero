import { describe, expect, mock, test } from 'bun:test'
import type { FamilyAccountCourseCreditsView } from '@sistemazero/core/commerce/family-order'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { courseCreditErrorMessage, courseCreditLine } from '../src/lib/family-course-credits'
import { createFamilyCourseCreditsRoutes } from '../src/server/family-course-credits'

/**
 * Crédito do curso para o outro adulto (proposta Família, passo 7): a Conta lista, autoriza e
 * deixa de autorizar pela porta da conta do funil. O navegador só diz qual curso; a família e o
 * outro adulto vêm do Auth. Suporte, perfil e Kids não passam.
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
const course = {
  sourcePaymentId: '55555555-aaaa-4555-8555-555555555555',
  name: 'Transformando o vilão em aliado',
  accessEndsAt: '2027-03-01T15:00:00.000Z',
  authorized: false,
}
const view: FamilyAccountCourseCreditsView = { otherAdult: true, courses: [course] }
const ref = { sourcePaymentId: course.sourcePaymentId }
type Result = { status: number; body: unknown }

function setup(
  over: Partial<{ session: SessionUser | null; listed: Result; changed: Result }> = {},
) {
  const list = mock(async () => over.listed ?? { status: 200, body: view })
  const authorize = mock(
    async (_ref: typeof ref) =>
      over.changed ?? {
        status: 200,
        body: { ...view, courses: [{ ...course, authorized: true }] },
      },
  )
  const revoke = mock(async (_ref: typeof ref) => over.changed ?? { status: 200, body: view })
  const routes = createFamilyCourseCreditsRoutes({
    getSession: async () => (over.session === undefined ? adult : over.session),
    list,
    authorize,
    revoke,
  })
  return { routes, list, authorize, revoke }
}

function post(body: unknown, viewer: string | null = userId) {
  return new Request('https://familia.test/api/familia/conta/creditos-de-curso/autorizar', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(viewer ? { 'x-sz-viewer': viewer } : {}) },
    body: JSON.stringify(body),
  })
}

const error = async (response: Response) =>
  ((await response.json()) as { error: { code: string; message?: string } }).error

describe('crédito do curso: o BFF da Conta', () => {
  test('lista pela sessão regular própria, privada e conferida pelo contrato', async () => {
    const { routes, list } = setup()
    const response = await routes.list.GET()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(view)
    expect(list).toHaveBeenCalledTimes(1)
    for (const listed of [
      { status: 200, body: { courses: [course] } },
      { status: 200, body: { ...view, courses: [{ ...course, accountId: userId }] } },
      { status: 503, body: null },
    ])
      expect((await setup({ listed }).routes.list.GET()).status).toBe(503)
    expect((await setup({ listed: { status: 401, body: null } }).routes.list.GET()).status).toBe(
      401,
    )
  })

  test('sem sessão, suporte, perfil, Kids ou sem SID regular: nada vai ao funil', async () => {
    for (const [session, status, expected] of [
      [null, 401, 'UNAUTHENTICATED'],
      [{ ...adult, act: { sub: 'x', email: 'a@b.c', name: 'A' } }, 403, 'IMPERSONATION_FORBIDDEN'],
      [{ ...adult, activeProfile: { id: 'p' } }, 403, 'OWN_ACCOUNT_REQUIRED'],
      [{ ...adult, kids: { kind: 'student' } }, 403, 'OWN_ACCOUNT_REQUIRED'],
      [{ ...adult, regularSessionId: undefined }, 403, 'OWN_ACCOUNT_REQUIRED'],
    ] as const) {
      const { routes, list, authorize, revoke } = setup({
        session: session as unknown as SessionUser | null,
      })
      const listed = await routes.list.GET()
      expect(listed.status).toBe(status)
      expect((await error(listed)).code).toBe(expected)
      expect((await routes.authorize.POST(post(ref))).status).toBe(status)
      expect((await routes.revoke.POST(post(ref))).status).toBe(status)
      expect(list).not.toHaveBeenCalled()
      expect(authorize).not.toHaveBeenCalled()
      expect(revoke).not.toHaveBeenCalled()
    }
  })

  test('autorizar confere a conta da página e manda só o curso, nunca a família ou o adulto', async () => {
    const { routes, authorize, revoke } = setup()
    expect((await error(await routes.authorize.POST(post(ref, null)))).code).toBe('SESSION_CHANGED')
    expect((await routes.authorize.POST(post(ref, 'outra'))).status).toBe(409)
    for (const body of [
      { ...ref, granteeAccountId: userId },
      { ...ref, familyId: userId },
      { sourcePaymentId: 'x' },
    ])
      expect((await routes.authorize.POST(post(body))).status).toBe(400)
    expect(authorize).not.toHaveBeenCalled()
    const response = await routes.authorize.POST(post(ref))
    expect(response.status).toBe(200)
    expect(((await response.json()) as FamilyAccountCourseCreditsView).courses[0]?.authorized).toBe(
      true,
    )
    expect(authorize.mock.calls).toEqual([[ref]])
    expect((await routes.revoke.POST(post(ref))).status).toBe(200)
    expect(revoke.mock.calls).toEqual([[ref]])
  })

  test('recusas do funil viram frases da família, sem texto técnico', async () => {
    const refused = 'O crédito deste curso já foi usado.'
    const cases = [
      [
        { status: 403, body: { error: { code: 'PARENT_REAUTH_REQUIRED' } } },
        403,
        'PARENT_REAUTH_REQUIRED',
        /confirme que é você/,
      ],
      [
        { status: 422, body: { error: { code: 'FAMILY_ORDER_INVALID', message: refused } } },
        422,
        'NOT_ALLOWED',
        /já foi usado/,
      ],
      [
        { status: 422, body: { error: { code: 'FAMILY_ORDER_INVALID', message: '{"x":1}' } } },
        422,
        'NOT_ALLOWED',
        /não pode ter o crédito autorizado/,
      ],
      [
        {
          status: 409,
          body: {
            error: {
              code: 'FAMILY_ORDER_CONFLICT',
              message: 'Este curso já tem outra autorização na família.',
            },
          },
        },
        409,
        'FAMILY_ORDER_CONFLICT',
        /outra autorização/,
      ],
      [{ status: 404, body: null }, 404, 'COURSE_NOT_FOUND', /não está mais/],
      [{ status: 422, body: null }, 400, 'INVALID_INPUT', null],
      [
        { status: 403, body: { error: { code: 'FORBIDDEN' } } },
        503,
        'SERVICE_UNAVAILABLE',
        /alguns minutos/,
      ],
      [{ status: 503, body: null }, 503, 'SERVICE_UNAVAILABLE', /alguns minutos/],
      [{ status: 200, body: { otherAdult: true } }, 503, 'SERVICE_UNAVAILABLE', /alguns minutos/],
    ] as const
    for (const [changed, status, expected, phrase] of cases) {
      const response = await setup({ changed }).routes.authorize.POST(post(ref))
      expect(response.status).toBe(status)
      const body = await error(response)
      expect(body.code).toBe(expected)
      if (phrase) expect(body.message ?? '').toMatch(phrase)
    }
  })
})

describe('crédito do curso: o que a Conta mostra', () => {
  test('autorizado oferece deixar de autorizar; sem o outro adulto, nenhuma ação', () => {
    expect(courseCreditLine(course, true)).toEqual({
      status: 'Sem autorização para novos pedidos',
      note: 'Acesso ao curso até 01/03/2027.',
      action: 'authorize',
      tone: 'neutro',
    })
    expect(courseCreditLine({ ...course, accessEndsAt: null }, false)).toMatchObject({
      note: null,
      action: null,
    })
    expect(courseCreditLine({ ...course, authorized: true }, true)).toMatchObject({
      status: 'Autorizado para o outro adulto',
      action: 'revoke',
      tone: 'ok',
    })
  })

  test('frases de recusa', () => {
    expect(
      courseCreditErrorMessage('NOT_ALLOWED', 'O curso foi estornado e não gera crédito.'),
    ).toBe('O curso foi estornado e não gera crédito.')
    expect(courseCreditErrorMessage('SESSION_CHANGED', null)).toContain('outra aba')
    expect(courseCreditErrorMessage('SERVICE_UNAVAILABLE', 'detalhe')).toContain('alguns minutos')
  })
})
