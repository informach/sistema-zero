import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import type { SessionUser } from '../src/lib/types'

/**
 * Revisão do C3b (Sistema Zero Escola): o BFF da entrega do desenho do Pinta EM CASA do perfil que a
 * família assumiu da escola (`/api/aulas/:aula/entregas/pinta/:bloco` no Kids). Só a sessão do
 * perfil, com a prova da página e o perfil da aba; o transporte privado de casa; a cópia só do
 * endereço derivado da fonte do perfil com a conta criadora nula. Borda, Members e armazenamento são
 * fakes rotulados.
 */
mock.module('server-only', () => ({}))
const { createSchoolOriginPintaDeliveryRoutes } = await import(
  '../src/routes/school-origin-pinta-delivery'
)
const { createSchoolPintaDelivery } = await import('../src/server/school-pinta-delivery')
const { schoolLessonObjectKey } = await import('../src/server/school-lesson-creation-files')

const PERFIL = '22222222-2222-4222-8222-222222222222'
const CONTA = '44444444-4444-4444-8444-444444444444'
const SESSAO = '33333333-3333-4333-8333-333333333333'
const ESCOLA = '55555555-5555-4555-8555-555555555555'
const AULA = '88888888-8888-4888-8888-888888888888'
const BLOCO = '99999999-9999-4999-8999-999999999999'
const EXPIRA = '2099-01-01T00:00:00.000Z'
const student = {
  id: PERFIL,
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'student',
  status: 'active',
  sessionExpiresAt: EXPIRA,
  kids: { kind: 'student', sessionId: SESSAO, deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: CONTA, name: 'Ana' },
} as unknown as SessionUser
const actor = {
  kind: 'learner_profile',
  actor: { userId: CONTA, profileId: PERFIL, sessionId: SESSAO },
  sessionExpiresAt: EXPIRA,
}
const requestId = randomUUID(),
  generation = randomUUID(),
  input = { requestId, revision: 'r'.repeat(32), sourceRevision: 3 },
  identity = {
    kind: 'learner_profile' as const,
    profileId: PERFIL,
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution' as const,
      institutionId: ESCOLA,
      registrationId: randomUUID(),
    },
  },
  generationCreatedAt = '2026-12-05T12:00:00.123456Z',
  destination = pintaLessonDeliveryKey(PERFIL, BLOCO, requestId, generation),
  snapshot = {
    kind: 'pinta-lesson-delivery',
    version: 1,
    requestId,
    copyGeneration: generation,
    blockRevision: input.revision,
    source: { itemId: BLOCO, revision: 3, formatVersion: 8, storageKey: destination },
  },
  source = schoolLessonObjectKey({
    identity,
    generationCreatedAt,
    tool: 'lesson-pinta',
    blockId: BLOCO,
    revision: 3,
  }),
  plan = (extra: Record<string, unknown> = {}) => ({
    completed: false,
    copyGeneration: generation,
    snapshot,
    copies: [{ source, destination }],
    source: { identity, generationCreatedAt },
    ...extra,
  })
const base = `/members/internal/school-origin/lesson-deliveries/pinta/${AULA}/${BLOCO}`

type Upstream = { path: string; method?: string; body?: unknown }
function harness(
  options: {
    user?: SessionUser | null
    getSession?: () => Promise<SessionUser | null>
    hmac?: (call: Upstream) => { status: number; body: unknown }
  } = {},
) {
  const hmac: Upstream[] = [],
    copies: [string, string][] = []
  const gateway = {
    gatewayFetchHmac: async (path: string, opts: { method?: string; body?: unknown } = {}) => {
      const call = { path, method: opts.method, body: opts.body }
      hmac.push(call)
      return (options.hmac ?? (() => ({ status: 500, body: null })))(call) as never
    },
  }
  const delivery = createSchoolPintaDelivery({
    gateway,
    storage: {
      copy: async (from: string, to: string) => {
        copies.push([from, to])
      },
      sign: async (key: string) => `https://ugc.test/${key}?assinado=1`,
      signModel: async (key: string) => `https://privado.test/${key}?assinado=1`,
      open: async () => null,
    },
  })
  const routes = createSchoolOriginPintaDeliveryRoutes({
    session: {
      getSession:
        options.getSession ?? (async () => (options.user === undefined ? student : options.user)),
      verifyAccessToken: async () => ({ ok: false, unavailable: false }) as never,
    },
    refresh: { refreshSession: async () => ({ state: 'expired' }) as never },
    gateway,
    delivery,
  })
  function post(
    body: unknown,
    init: { session?: string | null; viewer?: string | null; block?: string } = {},
  ) {
    const headers = new Headers({ 'content-type': 'application/json' })
    if (init.session !== null) headers.set('x-sz-session', init.session ?? SESSAO)
    if (init.viewer !== null) headers.set('x-sz-viewer', init.viewer ?? PERFIL)
    const block = init.block ?? BLOCO
    return routes.schoolOriginPintaDelivery.POST(
      new Request(`http://kids.test/api/aulas/${AULA}/entregas/pinta/${block}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ lessonId: AULA, blockId: block }) },
    )
  }
  return { hmac, copies, post }
}

describe('revisão do C3b: a entrega do desenho do Pinta em casa do perfil da escola', () => {
  test('prepara e confirma pelo transporte de casa, copiando só do endereço derivado da fonte do perfil', async () => {
    const h = harness({
      hmac: (call) =>
        call.path.endsWith('/prepare')
          ? { status: 200, body: plan() }
          : { status: 200, body: { submittedAt: '2026-12-05T13:00:00.000Z' } },
    })
    const response = await h.post(input)
    expect([response.status, await response.json()]).toEqual([
      200,
      { submittedAt: '2026-12-05T13:00:00.000Z' },
    ])
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(h.hmac).toEqual([
      { path: `${base}/prepare`, method: 'POST', body: { actor, input } },
      {
        path: `${base}/commit`,
        method: 'POST',
        body: {
          actor,
          input,
          copyGeneration: generation,
          source: { storageKey: destination, url: `https://ugc.test/${destination}?assinado=1` },
        },
      },
    ])
    expect(h.copies).toEqual([[source, destination]])
  })

  test('sem sessão, conta adulta, suporte, outra página, outro perfil ou sessão que falha: nada sai', async () => {
    const adult = {
      ...student,
      kids: undefined,
      activeProfile: undefined,
      regularSessionId: randomUUID(),
    } as unknown as SessionUser
    const support = {
      ...student,
      act: { sub: randomUUID(), mode: 'readonly' },
    } as unknown as SessionUser
    const cases: Array<
      [
        ReturnType<typeof harness>,
        Parameters<ReturnType<typeof harness>['post']>[1],
        number,
        string,
      ]
    > = [
      [harness({ user: null }), {}, 401, 'UNAUTHORIZED'],
      [harness({ user: adult }), {}, 403, 'KIDS_PROFILE_SESSION_REQUIRED'],
      [harness({ user: support }), {}, 403, 'FORBIDDEN'],
      [harness(), { session: null }, 409, 'SESSION_CHANGED'],
      [harness(), { session: randomUUID() }, 409, 'SESSION_CHANGED'],
      [harness(), { viewer: randomUUID() }, 409, 'VIEWER_CHANGED'],
      [
        harness({
          getSession: async () => {
            throw new Error('cookie ilegível')
          },
        }),
        {},
        503,
        'SESSION_UNAVAILABLE',
      ],
      [harness(), { block: 'nao-e-um-bloco' }, 400, 'VALIDATION_ERROR'],
    ]
    for (const [h, init, status, code] of cases) {
      const response = await h.post(input, init)
      expect([response.status, (await response.json()).error.code]).toEqual([status, code])
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      expect(h.hmac).toEqual([])
      expect(h.copies).toEqual([])
    }
  })

  test('fonte com conta criadora, de outro perfil ou de outra revisão: nada é copiado nem confirmado', async () => {
    for (const forged of [
      plan({
        source: {
          identity: { kind: 'learner_profile', profileId: PERFIL, creatorAccountSnapshotId: CONTA },
          generationCreatedAt,
        },
      }),
      plan({ source: { identity: { ...identity, profileId: randomUUID() }, generationCreatedAt } }),
      plan({ copies: [{ source: source.replace('/3.json.gz', '/2.json.gz'), destination }] }),
    ]) {
      const h = harness({ hmac: () => ({ status: 200, body: forged }) })
      const response = await h.post(input)
      expect([response.status, (await response.json()).error.code]).toEqual([
        503,
        'PINTA_DELIVERY_FAILED',
      ])
      expect(h.copies).toEqual([])
      expect(h.hmac.length).toBe(1)
    }
  })

  test('as recusas do Members voltam com o código; 401 ou 403 estranho vira 502', async () => {
    for (const [status, code, expected] of [
      [409, 'CREATION_PROFILE_NOT_ADMITTED', 409],
      [409, 'CREATION_PROFILE_NOT_SCHOOL_ORIGIN', 409],
      [403, 'ACCESS_DENIED', 403],
      [403, 'SCHOOL_SEAT_REQUIRED', 502],
      [401, 'UNAUTHORIZED', 502],
    ] as const) {
      const h = harness({ hmac: () => ({ status, body: { error: { code, message: 'Frase.' } } }) })
      const response = await h.post(input)
      expect([response.status, (await response.json()).error.code]).toEqual([
        expected,
        expected === 502 ? 'UPSTREAM_ERROR' : code,
      ])
      expect(h.copies).toEqual([])
    }
  })
})
