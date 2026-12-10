import { describe, expect, mock, test } from 'bun:test'
import type { GatewayModule } from '../src/server/gateway'

mock.module('server-only', () => ({}))

const { createCreationCleanupWorkerRoutes } = await import('../src/routes/creation-cleanup')

const SECRET = 'test-creation-cleanup-secret'

function request(secret = SECRET): Request {
  return new Request('http://localhost/api/internal/creation-cleanups', {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}` },
  })
}

describe('worker durável de limpeza das criações', () => {
  test.each([
    'pensa',
    'gallery',
  ] as const)('limpeza de %s nunca chama finalização de exclusão da conta', async (scope) => {
    const paths: string[] = []
    const claimBodies: unknown[] = []
    let claimed = false
    const gateway = {
      gatewayFetchHmac: async (path: string, options?: { body?: unknown }) => {
        // Fila canônica vazia: este recorte confere as filas anteriores.
        if (
          path === '/members/internal/creation-retirements/claim' ||
          path === '/members/internal/activity-demo-private/claim' ||
          path === '/members/internal/activity-attempt-objects/claim' ||
          path === '/hub/internal/learner-attachment-cleanups/claim' ||
          path === '/hub/internal/attachment-object-cleanups/claim'
        )
          return { status: 204, body: null }
        paths.push(path)
        if (path.endsWith('/claim')) {
          claimBodies.push(options?.body)
          if (claimed) return { status: 204, body: null }
          claimed = true
          return {
            status: 200,
            body: {
              job: {
                id: 'plan',
                accountId: 'account',
                userIds: ['child'],
                prefixes: ['creations/child/pensa/plan/'],
                attempts: 1,
                scope,
              },
            },
          }
        }
        return { status: 200, body: { completed: true } }
      },
    } as unknown as GatewayModule
    const route = createCreationCleanupWorkerRoutes({
      gateway,
      deletePrefixes: async () => {},
    }).creationCleanupWorker
    expect((await route.POST(request())).status).toBe(200)
    expect(paths.some((path) => path.includes('account-deletion'))).toBe(false)
    expect(paths).toContain('/members/internal/creation-cleanups/plan/complete')
    // Todo claim DECLARA que este worker entende a limpeza de plano: sem isso o members
    // nunca entrega job de plano (um worker antigo finalizaria a conta da família).
    expect(claimBodies).toEqual([
      { scopes: ['pensa', 'gallery', 'pinta', 'studio-seal', 'subject-erasure'] },
      { scopes: ['pensa', 'gallery', 'pinta', 'studio-seal', 'subject-erasure'] },
    ])
  })
  test('recusa chamada sem o bearer do scheduler', async () => {
    const gateway = {
      gatewayFetchHmac: async () => {
        throw new Error('não deveria chamar o gateway')
      },
    } as unknown as GatewayModule
    const route = createCreationCleanupWorkerRoutes({ gateway }).creationCleanupWorker

    const response = await route.POST(request('segredo-incorreto-com-24-chars'))

    expect(response.status).toBe(401)
  })

  test('apaga os prefixos, confirma o job e para quando a fila esvazia', async () => {
    const calls: string[] = []
    let claim = 0
    const gateway = {
      gatewayFetchHmac: async (path: string) => {
        // Fila canônica vazia: este recorte confere as filas anteriores.
        if (
          path === '/members/internal/creation-retirements/claim' ||
          path === '/members/internal/activity-demo-private/claim' ||
          path === '/members/internal/activity-attempt-objects/claim' ||
          path === '/hub/internal/learner-attachment-cleanups/claim' ||
          path === '/hub/internal/attachment-object-cleanups/claim'
        )
          return { status: 204, body: null }
        calls.push(path)
        if (path.endsWith('/claim')) {
          claim += 1
          return claim === 1
            ? {
                status: 200,
                body: {
                  job: {
                    id: 'job-1',
                    accountId: 'conta-1',
                    userIds: ['conta-1', 'perfil-1'],
                    prefixes: ['creations/a/', 'creations/b/'],
                    attempts: 1,
                  },
                },
              }
            : { status: 204, body: null }
        }
        if (path.endsWith('/tombstones/compact')) return { status: 200, body: { compacted: 7 } }
        return { status: 200, body: { completed: true } }
      },
    } as unknown as GatewayModule
    const route = createCreationCleanupWorkerRoutes({
      gateway,
      deletePrefixes: async (prefixes) => {
        calls.push(`R2 ${prefixes.join(',')}`)
      },
    }).creationCleanupWorker

    const response = await route.POST(request())

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      completed: 1,
      failed: 0,
      canonical: { completed: 0, failed: 0, unavailable: false },
      privateDemos: { completed: 0, failed: 0, unavailable: false },
      attemptObjects: { completed: 0, failed: 0, unavailable: false },
      learnerAttachments: { completed: 0, failed: 0, unavailable: false },
      otherAttachments: { completed: 0, failed: 0, unavailable: false },
      compacted: 7,
      tombstoneCompactionFailed: false,
      rewardsFailed: false,
    })
    expect(calls).toEqual([
      '/members/internal/pensa/rewards/work',
      '/members/internal/creation-cleanups/claim',
      'R2 creations/a/,creations/b/',
      '/hub/internal/account-deletion/finalize',
      '/members/internal/account-deletion/finalize',
      '/members/internal/creation-cleanups/job-1/complete',
      '/members/internal/creation-cleanups/claim',
      '/members/creations/tombstones/compact',
    ])
  })

  test('libera o job para retry quando o R2 falha', async () => {
    const calls: Array<{ path: string; body?: unknown }> = []
    let claim = 0
    const gateway = {
      gatewayFetchHmac: async (path: string, options?: { body?: unknown }) => {
        // Fila canônica vazia: este recorte confere as filas anteriores.
        if (
          path === '/members/internal/creation-retirements/claim' ||
          path === '/members/internal/activity-demo-private/claim' ||
          path === '/members/internal/activity-attempt-objects/claim' ||
          path === '/hub/internal/learner-attachment-cleanups/claim' ||
          path === '/hub/internal/attachment-object-cleanups/claim'
        )
          return { status: 204, body: null }
        calls.push({ path, body: options?.body })
        if (path.endsWith('/claim')) {
          claim += 1
          return claim === 1
            ? {
                status: 200,
                body: {
                  job: {
                    id: 'job-2',
                    accountId: 'conta-2',
                    userIds: ['conta-2'],
                    prefixes: ['creations/a/'],
                    attempts: 3,
                  },
                },
              }
            : { status: 204, body: null }
        }
        return { status: 200, body: { released: true } }
      },
    } as unknown as GatewayModule
    const route = createCreationCleanupWorkerRoutes({
      gateway,
      deletePrefixes: async () => {
        throw new Error('R2 indisponível')
      },
    }).creationCleanupWorker

    const response = await route.POST(request())

    expect(await response.json()).toEqual({
      completed: 0,
      failed: 1,
      canonical: { completed: 0, failed: 0, unavailable: false },
      privateDemos: { completed: 0, failed: 0, unavailable: false },
      attemptObjects: { completed: 0, failed: 0, unavailable: false },
      learnerAttachments: { completed: 0, failed: 0, unavailable: false },
      otherAttachments: { completed: 0, failed: 0, unavailable: false },
      compacted: 0,
      tombstoneCompactionFailed: false,
      rewardsFailed: false,
    })
    expect(calls[2]).toEqual({
      path: '/members/internal/creation-cleanups/job-2/fail',
      body: { error: 'R2 indisponível', attempts: 3 },
    })
  })
  test('a failed Pensa outbox attempt cannot undo successful account cleanup', async () => {
    const paths: string[] = []
    const gateway = {
      gatewayFetchHmac: async <T>(path: string): Promise<{ status: number; body: T }> => {
        // Fila canônica vazia: este recorte confere as filas anteriores.
        if (
          path === '/members/internal/creation-retirements/claim' ||
          path === '/members/internal/activity-demo-private/claim' ||
          path === '/members/internal/activity-attempt-objects/claim' ||
          path === '/hub/internal/learner-attachment-cleanups/claim' ||
          path === '/hub/internal/attachment-object-cleanups/claim'
        )
          return { status: 204, body: null as T }
        paths.push(path)
        if (path.endsWith('/rewards/work')) throw new Error('rewards unavailable')
        if (path.endsWith('/claim')) return { status: 204, body: null as T }
        return { status: 200, body: { compacted: 2 } as T }
      },
    }
    const route = createCreationCleanupWorkerRoutes({ gateway }).creationCleanupWorker
    const response = await route.POST(request())
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      completed: 0,
      failed: 0,
      canonical: { completed: 0, failed: 0, unavailable: false },
      privateDemos: { completed: 0, failed: 0, unavailable: false },
      attemptObjects: { completed: 0, failed: 0, unavailable: false },
      learnerAttachments: { completed: 0, failed: 0, unavailable: false },
      otherAttachments: { completed: 0, failed: 0, unavailable: false },
      compacted: 2,
      tombstoneCompactionFailed: false,
      rewardsFailed: true,
    })
    expect(paths.filter((path) => path.endsWith('/rewards/work'))).toHaveLength(1)
  })
})

// Sem flag (23/11/2026): o worker sempre declara o escopo `pinta`, e mesmo assim só apaga as chaves
// EXATAS de uma unidade causal. Uma chave fora do formato (prefixo, outra ferramenta) vira falha.
test.each([
  [
    'exact',
    'creations/11111111-1111-4111-8111-111111111111/pinta/vila/units/22222222-2222-4222-8222-222222222222/1.sealed.gz',
  ],
  ['prefix', 'creations/11111111-1111-4111-8111-111111111111/pinta/vila/'],
  [
    'other-tool',
    'creations/11111111-1111-4111-8111-111111111111/studio/vila/units/22222222-2222-4222-8222-222222222222/1.sealed.gz',
  ],
] as const)('causal cleanup advertises pinta and deletes only exact unit keys (%s)', async (shape, key) => {
  const paths: string[] = []
  const claimBodies: unknown[] = []
  const keys = [key]
  const deleted: (readonly string[])[] = []
  const gateway = {
    async gatewayFetchHmac(path: string, options?: { body?: unknown }) {
      if (
        path === '/members/internal/creation-retirements/claim' ||
        path === '/members/internal/activity-demo-private/claim' ||
        path === '/members/internal/activity-attempt-objects/claim' ||
        path === '/hub/internal/learner-attachment-cleanups/claim' ||
        path === '/hub/internal/attachment-object-cleanups/claim'
      )
        return { status: 204, body: null }
      paths.push(path)
      if (!path.endsWith('/claim')) return { status: 200, body: {} }
      claimBodies.push(options?.body)
      if (claimBodies.length > 1) return { status: 204, body: null }
      return {
        status: 200,
        body: {
          job: {
            id: 'pinta-unit',
            scope: 'pinta',
            accountId: 'owner',
            attempts: 1,
            userIds: [],
            prefixes: [],
            objectKeys: keys,
          },
        },
      }
    },
  } as unknown as GatewayModule
  const route = createCreationCleanupWorkerRoutes({
    gateway,
    deletePrefixes: async () => {
      throw new Error('A prova não entrega prefixos')
    },
    deleteObjects: async (objects) => {
      deleted.push(objects)
    },
  }).creationCleanupWorker
  expect((await route.POST(request())).status).toBe(200)
  expect(claimBodies[0]).toEqual({
    scopes: ['pensa', 'gallery', 'pinta', 'studio-seal', 'subject-erasure'],
  })
  const exact = shape === 'exact'
  expect(deleted).toEqual(exact ? [keys] : [])
  expect(paths.includes('/members/internal/creation-cleanups/pinta-unit/complete')).toBe(exact)
  expect(paths.includes('/members/internal/creation-cleanups/pinta-unit/fail')).toBe(!exact)
  expect(paths.some((path) => path.includes('account-deletion'))).toBe(false)
})

// Virada, peça 1: o apagamento das criações de UM sujeito agenda só prefixos daquele sujeito. O
// worker apaga e confirma com a versão da lista, nunca finaliza a conta; um prefixo largo ou de
// outro sujeito vira falha; o ack de uma versão velha (lista mudou) não conta nem vira falha.
const P = '11111111-1111-4111-8111-111111111111'
const OTHER = '33333333-3333-4333-8333-333333333333'
const REVISION = 3
const COPY = `creations/${P}/lesson-submissions/44444444-4444-4444-8444-444444444444/55555555-5555-4555-8555-555555555555/66666666-6666-4666-8666-666666666666/`

async function runErasureJob(job: Record<string, unknown>, ack: unknown = { completed: true }) {
  const calls: { path: string; body?: unknown }[] = []
  const deleted: (readonly string[])[] = []
  let claimed = false
  const gateway = {
    async gatewayFetchHmac(path: string, options?: { body?: unknown }) {
      if (
        path === '/members/internal/creation-retirements/claim' ||
        path === '/members/internal/activity-demo-private/claim' ||
        path === '/members/internal/activity-attempt-objects/claim' ||
        path === '/hub/internal/learner-attachment-cleanups/claim' ||
        path === '/hub/internal/attachment-object-cleanups/claim'
      )
        return { status: 204, body: null }
      calls.push({ path, body: options?.body })
      if (path.endsWith('/complete')) return { status: 200, body: ack }
      if (!path.endsWith('/claim')) return { status: 200, body: {} }
      if (claimed) return { status: 204, body: null }
      claimed = true
      return { status: 200, body: { job: { id: 'erasure', scope: 'subject-erasure', ...job } } }
    },
  } as unknown as GatewayModule
  const route = createCreationCleanupWorkerRoutes({
    gateway,
    deletePrefixes: async (list) => {
      deleted.push(list)
    },
    deleteObjects: async () => {
      throw new Error('A prova não entrega chaves soltas')
    },
  }).creationCleanupWorker
  const response = await route.POST(request())
  return {
    status: response.status,
    json: (await response.json()) as { completed: number; failed: number },
    calls,
    paths: calls.map((call) => call.path),
    deleted,
  }
}

test.each([
  [
    'whole',
    [
      `creations/${P}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
      `subject-lesson-creations/v1/learner_profile/2026-11-01T12:00:00.123456Z/creations/${P}/`,
    ],
    true,
  ],
  ['kids-tools-only', [COPY, `creations/${P}/lesson-pinta/`, `creations/${P}/studio/`], true],
  [
    'adult',
    [COPY, `creations/adult/${P}/`, `subject-creations/v1/adult_account/creations/adult/${P}/`],
    true,
  ],
  ['too-wide', ['creations/'], false],
  [
    'other-subject',
    [`creations/${P}/`, `subject-creations/v1/learner_profile/creations/${OTHER}/`],
    false,
  ],
  ['mixed-kinds', [`creations/${P}/`, `creations/adult/${P}/`], false],
  ['all-submissions', [`creations/${P}/lesson-submissions/`], false],
  ['empty', [], false],
] as const)('subject erasure deletes only that subject prefixes, without finalize (%s)', async (_shape, prefixes, valid) => {
  const run = await runErasureJob({
    accountId: null,
    attempts: 1,
    userIds: [],
    prefixes,
    revision: REVISION,
  })
  expect(run.status).toBe(200)
  expect(run.deleted).toEqual(valid ? [prefixes] : [])
  const complete = run.calls.find(
    (call) => call.path === '/members/internal/creation-cleanups/erasure/complete',
  )
  const fail = run.calls.find(
    (call) => call.path === '/members/internal/creation-cleanups/erasure/fail',
  )
  // A versão da lista volta no complete e no fail.
  expect(complete?.body ?? null).toEqual(valid ? { revision: REVISION } : null)
  expect(fail?.body ?? null).toEqual(
    valid
      ? null
      : { error: 'Job de apagamento do sujeito inválido', attempts: 1, revision: REVISION },
  )
  expect(run.paths.some((path) => path.includes('account-deletion'))).toBe(false)
})

test.each([
  ['with an account', { accountId: P, userIds: [], revision: REVISION }, true],
  ['with profiles', { accountId: null, userIds: [P], revision: REVISION }, true],
  ['without the revision', { accountId: null, userIds: [] }, false],
  ['with a malformed revision', { accountId: null, userIds: [], revision: 'três' }, false],
  ['with a zero revision', { accountId: null, userIds: [], revision: 0 }, false],
] as const)('subject erasure job %s is refused before any deletion', async (_shape, fields, withRevision) => {
  const run = await runErasureJob({ ...fields, attempts: 2, prefixes: [`creations/${P}/`] })
  expect(run.deleted).toEqual([])
  expect(run.paths).not.toContain('/members/internal/creation-cleanups/erasure/complete')
  // O fail sempre chega à fila do apagamento: com a versão válida, ou sem ela (pelo id).
  const fail = run.calls.find(
    (call) => call.path === '/members/internal/creation-cleanups/erasure/fail',
  )
  expect(fail?.body).toEqual({
    error: 'Job de apagamento do sujeito inválido',
    attempts: 2,
    ...(withRevision ? { revision: REVISION } : {}),
  })
  expect(run.paths.some((path) => path.includes('account-deletion'))).toBe(false)
})

test('a stale subject erasure ack (revision replaced or already done) is a no-op, not a failure', async () => {
  const run = await runErasureJob(
    {
      accountId: null,
      attempts: 1,
      userIds: [],
      prefixes: [`creations/${P}/`],
      revision: REVISION,
    },
    { completed: false },
  )
  expect(run.status).toBe(200)
  expect(run.json.completed).toBe(0)
  expect(run.json.failed).toBe(0)
  expect(run.deleted).toEqual([[`creations/${P}/`]])
  expect(run.paths).not.toContain('/members/internal/creation-cleanups/erasure/fail')
})

// Virada, lote V2: a limpeza da CONTA também apaga as pastas canônicas da conta e de cada perfil,
// inclusive num job enfileirado antes do Members mandá-las. A limpeza de um plano não ganha nada.
const ACCOUNT = '22222222-2222-4222-8222-222222222222'

test('account cleanup also deletes the canonical folders of the account and of each profile', async () => {
  const run = await runErasureJob({
    scope: undefined,
    revision: undefined,
    accountId: ACCOUNT,
    attempts: 1,
    userIds: [ACCOUNT, P],
    prefixes: [
      `creations/${ACCOUNT}/`,
      `creations/${P}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
    ],
  })
  expect(run.status).toBe(200)
  expect(run.deleted).toEqual([
    [
      `creations/${ACCOUNT}/`,
      `creations/${P}/`,
      `subject-creations/v1/learner_profile/creations/${P}/`,
      `subject-creations/v1/learner_profile/creations/${ACCOUNT}/`,
      `subject-creations/v1/adult_account/creations/adult/${ACCOUNT}/`,
    ],
  ])
  // A conta continua finalizada depois da limpeza, como antes.
  expect(run.paths).toContain('/members/internal/account-deletion/finalize')
  expect(run.paths).toContain('/members/internal/creation-cleanups/erasure/complete')
})

test('a plan cleanup (pensa) keeps exactly its own prefixes', async () => {
  const prefixes = [`creations/${P}/pensa/plano/`]
  const run = await runErasureJob({
    scope: 'pensa',
    revision: undefined,
    accountId: ACCOUNT,
    attempts: 1,
    userIds: [P],
    prefixes,
  })
  expect(run.deleted).toEqual([prefixes])
  expect(run.paths.some((path) => path.includes('account-deletion'))).toBe(false)
})

test('the canonical folders only come from ids in the Members uuid shape', async () => {
  const { accountCleanupPrefixes } = await import('../src/routes/creation-cleanup')
  expect(
    accountCleanupPrefixes({
      accountId: 'conta-1',
      userIds: ['perfil-1'],
      prefixes: ['creations/a/'],
    }),
  ).toEqual(['creations/a/'])
  const derived = accountCleanupPrefixes({ accountId: ACCOUNT, userIds: [P], prefixes: [] })
  expect(derived).toEqual([
    `subject-creations/v1/learner_profile/creations/${P}/`,
    `subject-creations/v1/adult_account/creations/adult/${ACCOUNT}/`,
  ])
})
