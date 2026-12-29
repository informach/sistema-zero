import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { emptyActivityDraftContent } from '@sistemazero/core/activity-library'

/**
 * Bibliotecas de atividades no Admin (P1-10): o BFF confere o formato pelo Core e o id do
 * caminho contra o do corpo antes da borda; o material só é confirmado depois de o servidor
 * reler o objeto do bucket e ele conferir com a reserva.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const originalR2 = { ...(await import('../src/server/r2')) }
const originalHmac = { ...(await import('../src/server/admin-hmac')) }
const originalSession = { ...(await import('../src/server/session')) }
const originalLocalSession = { ...(await import('../src/server/local-admin-session')) }
const { NextResponse } = await import('next/server')

type Call = {
  path: string
  method: string
  body: unknown
  query?: Record<string, string | number | undefined | null>
}
const calls: Call[] = []
const signed: Call[] = []
const presigned: unknown[] = []
let gatewayReply: (call: Call) => { status: number; body: unknown } = () => ({
  status: 200,
  body: { ok: true },
})
let digest: { sha256: string; bytes: number; contentType: string | null } | null = null
let session: { role: string; status: string } | null = { role: 'admin', status: 'active' }
let signedReply: { status: number; body: unknown } = { status: 200, body: { confirmed: true } }

mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; query?: Call['query'] } = {},
  ) => {
    const call = {
      path,
      method: opts.method ?? 'GET',
      body: opts.body,
      ...(opts.query ? { query: opts.query } : {}),
    }
    calls.push(call)
    return gatewayReply(call)
  },
}))
mock.module('../src/server/r2', () => ({
  ...originalR2,
  r2PresignPrivatePut: async (input: { key: string }) => {
    presigned.push(input)
    return { key: input.key, uploadUrl: `https://r2.test/${input.key}?assinado` }
  },
  r2DigestPrivateObject: async () => digest,
}))
mock.module('../src/server/admin-hmac', () => ({
  ...originalHmac,
  adminSignedFetch: async (path: string, opts: { body: unknown }) => {
    signed.push({ path, method: 'POST', body: opts.body })
    return signedReply
  },
}))
mock.module('../src/server/session', () => ({
  ...originalSession,
  getSession: async () =>
    session ? { id: ID, email: 'a@b.test', firstName: 'A', lastName: 'B', ...session } : null,
}))
// A confirmação usa a sessão estrita (token conferido, uma renovação, mesma origem): o dublê
// só decide pelo papel e pelo status, como o helper real depois de validar o token.
mock.module('../src/server/local-admin-session', () => ({
  ...originalLocalSession,
  requireLocalAdminSession: async (message: string) => {
    if (!session)
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Sessão expirada.' } },
        { status: 401 },
      )
    if (!['admin', 'superadmin'].includes(session.role) || session.status !== 'active')
      return NextResponse.json({ error: { code: 'FORBIDDEN', message } }, { status: 403 })
    return { id: ID, email: 'a@b.test', firstName: 'A', lastName: 'B', ...session }
  },
}))
afterAll(() => {
  mock.module('../src/server/gateway', () => originalGateway)
  mock.module('../src/server/r2', () => originalR2)
  mock.module('../src/server/admin-hmac', () => originalHmac)
  mock.module('../src/server/session', () => originalSession)
  mock.module('../src/server/local-admin-session', () => originalLocalSession)
})

const libraries = await import('../src/app/api/activity-library/libraries/route')
const library = await import('../src/app/api/activity-library/libraries/[libraryId]/route')
const libraryState = await import(
  '../src/app/api/activity-library/libraries/[libraryId]/state/route'
)
const libraryActivities = await import(
  '../src/app/api/activity-library/libraries/[libraryId]/activities/route'
)
const materials = await import('../src/app/api/activity-library/materials/route')
const reserve = await import('../src/app/api/activity-library/materials/reserve/route')
const confirm = await import('../src/app/api/activity-library/materials/confirm/route')
const drafts = await import('../src/app/api/activity-library/drafts/route')
const draft = await import('../src/app/api/activity-library/drafts/[draftId]/route')
const previews = await import('../src/app/api/activity-library/drafts/[draftId]/previews/route')
const publish = await import('../src/app/api/activity-library/drafts/[draftId]/publish/route')
const preview = await import('../src/app/api/activity-library/previews/[previewId]/route')
const reviews = await import('../src/app/api/activity-library/previews/[previewId]/reviews/route')
const revisions = await import(
  '../src/app/api/activity-library/activities/[activityId]/revisions/route'
)
const assessmentResults = await import(
  '../src/app/api/activity-library/activities/[activityId]/assessment-results/route'
)
const withdraw = await import(
  '../src/app/api/activity-library/revisions/[revisionId]/withdraw/route'
)

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const OTHER = '9d2a4f6e-1b3c-4d5e-8f7a-6b5c4d3e2f1a'
const SHA = 'b'.repeat(64)
const get = () => new Request('http://admin.test/x')
const send = (method: string, body: unknown) =>
  new Request('http://admin.test/x', { method, body: JSON.stringify(body) })
const ctx = <K extends string>(key: K, value: string) => ({
  params: Promise.resolve({ [key]: value } as Record<K, string>),
})
const record = (state: 'reserved' | 'confirmed') => ({
  id: ID,
  sha256: SHA,
  mime: 'application/pdf',
  bytes: 1024,
  audience: 'learner',
  title: 'Ficha da etapa',
  licenseRef: 'CC-BY-4.0',
  licenseNote: 'Produzido pela equipe.',
  state,
  createdAt: '2026-12-02T10:00:00.000Z',
  confirmedAt: state === 'confirmed' ? '2026-12-02T10:01:00.000Z' : null,
})

beforeEach(() => {
  calls.length = 0
  signed.length = 0
  presigned.length = 0
  gatewayReply = () => ({ status: 200, body: { ok: true } })
  digest = null
  session = { role: 'admin', status: 'active' }
  signedReply = { status: 200, body: { confirmed: true } }
})

test('cada rota válida segue ao caminho certo do Members, sem cache', async () => {
  const request = { requestId: OTHER }
  gatewayReply = (call) => ({
    status: 200,
    body:
      call.method === 'GET' &&
      /\/activity-libraries$|\/activities$|\/activity-materials$/.test(call.path)
        ? { items: [], hasMore: false, nextCursor: null }
        : { ok: true },
  })
  const responses = [
    await libraries.GET(get()),
    await libraries.POST(
      send('POST', {
        ...request,
        slug: 'matematica',
        title: 'Matemática',
        description: '',
        curriculumFramework: null,
      }),
    ),
    await library.GET(get(), ctx('libraryId', ID)),
    await library.PATCH(
      send('PATCH', {
        ...request,
        libraryId: ID,
        expectedVersion: 1,
        title: 'Matemática',
        description: '',
        curriculumFramework: 'BNCC',
      }),
      ctx('libraryId', ID),
    ),
    await libraryState.POST(
      send('POST', { ...request, libraryId: ID, expectedVersion: 2, action: 'publish' }),
      ctx('libraryId', ID),
    ),
    await libraryActivities.GET(get(), ctx('libraryId', ID)),
    await materials.GET(get()),
    await drafts.POST(send('POST', { ...request, libraryId: ID, title: 'Regra nova' })),
    await draft.GET(get(), ctx('draftId', ID)),
    await draft.PUT(
      send('PUT', {
        ...request,
        draftId: ID,
        expectedVersion: 1,
        content: emptyActivityDraftContent('Regra nova'),
      }),
      ctx('draftId', ID),
    ),
    await previews.GET(get(), ctx('draftId', ID)),
    await previews.POST(
      send('POST', { ...request, draftId: ID, expectedVersion: 2 }),
      ctx('draftId', ID),
    ),
    await publish.POST(
      send('POST', {
        ...request,
        draftId: ID,
        expectedVersion: 2,
        expectedCurrentRevisionId: null,
        previewId: OTHER,
        contentSha256: SHA,
        reviewId: OTHER,
      }),
      ctx('draftId', ID),
    ),
    await preview.GET(get(), ctx('previewId', ID)),
    await reviews.GET(get(), ctx('previewId', ID)),
    await reviews.POST(
      send('POST', {
        ...request,
        previewId: ID,
        contentSha256: SHA,
        decision: 'changes_requested',
        summary: 'Falta a solução.',
        criteria: [
          {
            variantId: OTHER,
            criterionId: ID,
            baseline: 'not_met',
            solution: 'inconclusive',
            note: '',
          },
        ],
      }),
      ctx('previewId', ID),
    ),
    await revisions.GET(get(), ctx('activityId', ID)),
    await assessmentResults.GET(get(), ctx('activityId', ID)),
    await withdraw.POST(
      send('POST', {
        ...request,
        revisionId: ID,
        expectedCurrentRevisionId: ID,
        reason: 'correction',
        impact: 'A etapa dois tinha a instrução trocada.',
        replacementRevisionId: null,
      }),
      ctx('revisionId', ID),
    ),
  ]
  for (const response of responses) {
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  const base = '/members/admin'
  expect(calls.map((row) => `${row.method} ${row.path}`)).toEqual([
    `GET ${base}/activity-libraries`,
    `POST ${base}/activity-libraries`,
    `GET ${base}/activity-libraries/${ID}`,
    `PATCH ${base}/activity-libraries/${ID}`,
    `POST ${base}/activity-libraries/${ID}/state`,
    `GET ${base}/activity-libraries/${ID}/activities`,
    `GET ${base}/activity-materials`,
    `POST ${base}/activity-drafts`,
    `GET ${base}/activity-drafts/${ID}`,
    `PUT ${base}/activity-drafts/${ID}`,
    `GET ${base}/activity-drafts/${ID}/previews`,
    `POST ${base}/activity-drafts/${ID}/previews`,
    `POST ${base}/activity-drafts/${ID}/publish`,
    `GET ${base}/activity-previews/${ID}`,
    `GET ${base}/activity-previews/${ID}/reviews`,
    `POST ${base}/activity-previews/${ID}/reviews`,
    `GET ${base}/library-activities/${ID}/revisions`,
    `GET ${base}/library-activities/${ID}/assessment-results`,
    `POST ${base}/activity-revisions/${ID}/withdraw`,
  ])
})

test('id torto, id do caminho diferente do corpo e campo a mais param no BFF', async () => {
  const notFound = [
    await library.GET(get(), ctx('libraryId', 'nao-uuid')),
    await draft.GET(get(), ctx('draftId', '../x')),
    await preview.GET(get(), ctx('previewId', 'x')),
    await revisions.GET(get(), ctx('activityId', 'x')),
    await assessmentResults.GET(get(), ctx('activityId', 'x')),
    await withdraw.POST(send('POST', {}), ctx('revisionId', 'x')),
  ]
  for (const response of notFound) expect(response.status).toBe(404)
  const refused = [
    await libraryState.POST(
      send('POST', { requestId: OTHER, libraryId: OTHER, expectedVersion: 1, action: 'publish' }),
      ctx('libraryId', ID),
    ),
    await previews.POST(
      send('POST', { requestId: OTHER, draftId: ID, expectedVersion: 1, reviewed: true }),
      ctx('draftId', ID),
    ),
    await publish.POST(
      send('POST', { requestId: OTHER, draftId: ID, expectedVersion: 1, reviewed: true }),
      ctx('draftId', ID),
    ),
    await libraries.POST(send('POST', { requestId: OTHER, slug: 'Com Espaço', title: 'Bib' })),
    await reserve.POST(send('POST', { requestId: OTHER, sha256: SHA })),
  ]
  for (const response of refused) {
    expect(response.status).toBe(400)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(calls).toEqual([])
})

const reservation = {
  requestId: OTHER,
  sha256: SHA,
  mime: 'application/pdf',
  bytes: 1024,
  audience: 'learner',
  title: 'Ficha da etapa',
  licenseRef: 'CC-BY-4.0',
  licenseNote: 'Produzido pela equipe.',
}

test('a reserva devolve o PUT assinado preso à chave, ao tipo, ao tamanho e ao SHA-256', async () => {
  gatewayReply = () => ({ status: 201, body: record('reserved') })
  const response = await reserve.POST(send('POST', reservation))
  expect(response.status).toBe(201)
  const body = (await response.json()) as { upload: { url: string; headers: unknown } }
  expect(presigned).toEqual([
    {
      key: `activity-materials/${SHA}`,
      contentType: 'application/pdf',
      contentLength: 1024,
      checksumSha256: SHA,
      expiresInSeconds: 3600,
    },
  ])
  expect(body.upload.url).toBe(`https://r2.test/activity-materials/${SHA}?assinado`)
  // O R2 recusa um corpo diferente do hash reservado: trocar os bytes depois de confirmar falha.
  expect(body.upload.headers).toEqual({
    'content-type': 'application/pdf',
    'x-amz-checksum-sha256': Buffer.from(SHA, 'hex').toString('base64'),
  })
})

test('material já confirmado não sobe de novo; recusa do Members passa como veio', async () => {
  gatewayReply = () => ({ status: 200, body: record('confirmed') })
  const done = await reserve.POST(send('POST', reservation))
  expect(((await done.json()) as { upload: unknown }).upload).toBeNull()
  gatewayReply = () => ({
    status: 422,
    body: { error: { code: 'ASSET_LICENSE_REQUIRED', message: 'Informe a licença.' } },
  })
  const refused = await reserve.POST(send('POST', { ...reservation, licenseRef: null }))
  expect(refused.status).toBe(422)
  expect(presigned).toEqual([])
})

test('a recusa da publicação leva os motivos conferidos; o resto do corpo de erro fica fora', async () => {
  const issue = {
    code: 'LEARNER_DOCUMENT_REQUIRED',
    path: ['variants', 0, 'steps', 1, 'learnerDocument'],
    message: 'Cada etapa precisa do documento da criança.',
  }
  const command = {
    requestId: OTHER,
    draftId: ID,
    expectedVersion: 3,
    expectedCurrentRevisionId: null,
    previewId: OTHER,
    contentSha256: SHA,
    reviewId: OTHER,
  }
  gatewayReply = () => ({
    status: 422,
    body: {
      error: { code: 'ACTIVITY_NOT_PUBLISHABLE', message: 'A atividade ainda não publica.' },
      details: { issues: [issue] },
      stack: 'interno',
    },
  })
  const refused = await publish.POST(send('POST', command), ctx('draftId', ID))
  expect(refused.status).toBe(422)
  expect(refused.headers.get('cache-control')).toBe('private, no-store')
  expect(await refused.json()).toEqual({
    error: { code: 'ACTIVITY_NOT_PUBLISHABLE', message: 'A atividade ainda não publica.' },
    details: { issues: [issue] },
  })

  gatewayReply = () => ({
    status: 422,
    body: {
      error: { code: 'ACTIVITY_NOT_PUBLISHABLE', message: 'A atividade ainda não publica.' },
      details: { issues: [{ ...issue, code: 'INVENTADO' }], segredo: 'x' },
    },
  })
  const forged = await publish.POST(send('POST', command), ctx('draftId', ID))
  expect(await forged.json()).toEqual({
    error: { code: 'ACTIVITY_NOT_PUBLISHABLE', message: 'A atividade ainda não publica.' },
  })
})

test('confirmação: sessão estrita da administração e o objeto relido conferindo com o pedido', async () => {
  const body = { materialId: ID, sha256: SHA }
  session = { role: 'staff', status: 'active' }
  expect((await confirm.POST(send('POST', body))).status).toBe(403)
  session = { role: 'admin', status: 'suspended' }
  expect((await confirm.POST(send('POST', body))).status).toBe(403)
  session = null
  const expired = await confirm.POST(send('POST', body))
  expect(expired.status).toBe(401)
  expect(expired.headers.get('cache-control')).toBe('private, no-store')
  expect(signed).toEqual([])

  session = { role: 'admin', status: 'active' }
  const missing = await confirm.POST(send('POST', body))
  expect(missing.status).toBe(409)

  for (const wrong of [
    { sha256: 'c'.repeat(64), bytes: 1024, contentType: 'application/pdf' },
    { sha256: SHA, bytes: 1024, contentType: null },
  ]) {
    digest = wrong
    const response = await confirm.POST(send('POST', body))
    expect(response.status).toBe(422)
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'MATERIAL_UNVERIFIED',
    )
  }
  expect(signed).toEqual([])

  digest = { sha256: SHA, bytes: 1024, contentType: 'application/pdf; charset=binary' }
  const ok = await confirm.POST(send('POST', body))
  expect(ok.status).toBe(200)
  expect(ok.headers.get('cache-control')).toBe('private, no-store')
  // Os fatos MEDIDOS vão ao Members, que os confere contra a reserva; nada de lista no meio.
  expect(signed).toEqual([
    {
      path: '/members/internal/activity-libraries/materials/confirm',
      method: 'POST',
      body: { materialId: ID, sha256: SHA, mime: 'application/pdf', bytes: 1024 },
    },
  ])
  expect(calls).toEqual([])
})

test('confirmação não depende da lista de materiais; a recusa do Members passa como veio', async () => {
  digest = { sha256: SHA, bytes: 1023, contentType: 'image/png' }
  signedReply = {
    status: 422,
    body: { error: { code: 'MATERIAL_UNVERIFIED', message: 'Não confere com o reservado.' } },
  }
  const refused = await confirm.POST(send('POST', { materialId: ID, sha256: SHA }))
  expect(refused.status).toBe(422)
  expect(signed[0]?.body).toEqual({ materialId: ID, sha256: SHA, mime: 'image/png', bytes: 1023 })
  expect(calls).toEqual([])
  for (const invalid of [{ materialId: ID }, { materialId: ID, sha256: SHA, extra: 1 }])
    expect((await confirm.POST(send('POST', invalid))).status).toBe(400)
})

test('digestStream soma o SHA-256 em pedaços e para no teto', async () => {
  const { digestStream, ObjectTooLargeError } = await import(
    '../src/server/activity-material-digest'
  )
  const chunks = [new Uint8Array([1, 2, 3]), new Uint8Array([4, 5])]
  const stream = () =>
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk)
        controller.close()
      },
    })
  const expected = createHash('sha256')
    .update(new Uint8Array([1, 2, 3, 4, 5]))
    .digest('hex')
  expect(await digestStream(stream(), 5)).toEqual({ sha256: expected, bytes: 5 })
  const failure = await digestStream(stream(), 4).then(
    () => null,
    (error: unknown) => error,
  )
  expect(failure).toBeInstanceOf(ObjectTooLargeError)
})

for (const kind of ['libraries', 'activities', 'materials'] as const) {
  test(`FAM27 ${kind}: BFF forwards the cursor to reach item201`, async () => {
    const cursor = {
      kind,
      libraryId: kind === 'activities' ? ID : null,
      createdAt: '2026-12-04T12:00:00.000001Z',
      id: OTHER,
    }
    const row =
      kind === 'libraries'
        ? {
            id: ID,
            slug: 'biblioteca201',
            title: 'Biblioteca 201',
            description: '',
            curriculumFramework: null,
            state: 'draft',
            version: 1,
            publishedAt: null,
            activityCount: 0,
            publishedActivityCount: 0,
            updatedAt: '2026-12-04T12:00:00.000Z',
          }
        : kind === 'materials'
          ? record('confirmed')
          : {
              activityId: OTHER,
              libraryId: ID,
              draftId: ID,
              draftVersion: 2,
              title: 'Atividade 201',
              currentRevisionId: null,
              currentRevisionNumber: null,
              updatedAt: '2026-12-04T12:00:00.000Z',
            }
    gatewayReply = (call) => ({
      status: 200,
      body:
        call.query?.after === JSON.stringify(cursor)
          ? { items: [row], nextCursor: null, hasMore: false }
          : { items: [], nextCursor: cursor, hasMore: true },
    })
    const request = new Request(
      `http://admin.test/list?limit=20&after=${encodeURIComponent(JSON.stringify(cursor))}`,
    )
    const response =
      kind === 'libraries'
        ? await libraries.GET(request)
        : kind === 'materials'
          ? await materials.GET(request)
          : await libraryActivities.GET(request, ctx('libraryId', ID))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.items).toHaveLength(1)
    expect(body.items[0]).toEqual(row)
    expect(calls[0]?.query).toEqual({ limit: 20, after: JSON.stringify(cursor) })
  })
}

test('FAM27 malformed/cross-library navigation is refused before the gateway; no partial arrays', async () => {
  const cursor = {
    kind: 'activities',
    libraryId: OTHER,
    id: OTHER,
    createdAt: '2026-12-04T12:00:00.000001Z',
  }
  for (const query of [
    'limit=21',
    'role=admin',
    'after=not-json',
    `after=${encodeURIComponent(JSON.stringify(cursor))}`,
  ]) {
    expect(
      (
        await libraryActivities.GET(
          new Request(`http://admin.test/x?${query}`),
          ctx('libraryId', ID),
        )
      ).status,
    ).toBe(400)
  }
  expect(calls.length).toBe(0)
  gatewayReply = () => ({ status: 200, body: [] })
  expect((await libraries.GET(get())).status).toBe(502)
  gatewayReply = () => ({
    status: 503,
    body: { error: { code: 'SERVICE_UNAVAILABLE', message: 'Fonte indisponível.' } },
  })
  const failed = await materials.GET(get())
  expect(failed.status).toBe(503)
  expect(failed.headers.get('cache-control')).toBe('private, no-store')
})
