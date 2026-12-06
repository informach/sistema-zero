import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { studioContentFingerprint } from '@sistemazero/core/creations'
import { galleryCopyItemPrefix } from '@sistemazero/core/learning'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { createLessonAsset } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import type { SessionUser } from '../src/lib/types'

/**
 * D3 (Sistema Zero Escola): a galeria da aula no BFF, no tablet e em casa do perfil que veio da
 * escola. A criança escolhe entre os trabalhos DESTA aula; o BFF confere o plano do Members contra o
 * pedido e o perfil, copia só das origens que ele mesmo deriva, lê os bytes de cada cópia (o
 * documento do Pinta inteiro ou o manifesto selado do Estúdio) e confirma só com o que conferiu.
 * Nenhum endereço assinado sai daqui. Borda, Members e armazenamento são fakes rotulados.
 */
mock.module('server-only', () => ({}))
const { createSchoolGalleryDelivery } = await import('../src/server/school-gallery-delivery')
const { schoolLessonObjectKey } = await import('../src/server/school-lesson-creation-files')
const { createSchoolOriginGalleryDeliveryRoutes } = await import(
  '../src/routes/school-origin-gallery-delivery'
)

const PERFIL = '22222222-2222-4222-8222-222222222222'
const OUTRO = '22222222-2222-4222-8222-000000000009'
const SESSAO = '33333333-3333-4333-8333-333333333333'
const CONTA = '44444444-4444-4444-8444-444444444444'
const ESCOLA = '55555555-5555-4555-8555-555555555555'
const AULA = '88888888-8888-4888-8888-888888888888'
const GALERIA = '99999999-9999-4999-8999-999999999999'
const OBRA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const claims = {
  profileId: PERFIL,
  sessionId: SESSAO,
  deviceId: '66666666-6666-4666-8666-666666666666',
  institutionId: ESCOLA,
  badgeId: '77777777-7777-4777-8777-777777777777',
  expiresAt: '2099-01-01T00:00:00.000Z',
}
const identity = {
  kind: 'learner_profile' as const,
  profileId: PERFIL,
  creatorAccountSnapshotId: null,
  provenance: { kind: 'institution' as const, institutionId: ESCOLA, registrationId: randomUUID() },
}
const generationCreatedAt = '2026-12-05T12:00:00.123456Z'

async function pintaFile(name: string) {
  const asset = createLessonAsset('vector-background', 32, name)
  const file = await writePintaLessonDocument(asset, [asset])
  if (!file.ok) throw Error(file.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(file.document)
  if (!fingerprint) throw Error('Impressão ausente.')
  return {
    gzip: new Uint8Array(gzipSync(file.json)),
    fingerprint,
    name: file.document.root.name,
    kind: file.document.root.kind,
  }
}

async function studioFile(name: string) {
  const project = { ...createBlankProjectSnapshot(OBRA, name), kind: 'classic', assets: [] }
  const json = JSON.stringify({
    format: 'sz-studio-parts',
    version: 2,
    requirements: { envelopeVersion: 2, projectFormat: project.formatVersion, materials: 'legacy' },
    program: { ...project, assets: [] },
    assets: [],
  })
  const fingerprint = await studioContentFingerprint(copyStudioProjectJson({ ...project }))
  if (!fingerprint) throw Error('Impressão ausente.')
  return { gzip: new Uint8Array(gzipSync(json)), fingerprint, name, kind: 'classic' }
}

type Work = { gzip: Uint8Array; fingerprint: string; name: string; kind: string }
function planFor(
  tool: 'pinta' | 'studio',
  work: Work,
  input: { requestId: string },
  options: { generation?: string; profileId?: string } = {},
) {
  const generation = options.generation ?? randomUUID(),
    profileId = options.profileId ?? PERFIL,
    prefix = galleryCopyItemPrefix({
      userId: profileId,
      blockId: GALERIA,
      requestId: input.requestId,
      generation,
      itemId: OBRA,
      revision: 3,
    }),
    source = schoolLessonObjectKey({
      identity: { ...identity, profileId },
      generationCreatedAt,
      tool: tool === 'pinta' ? 'lesson-pinta' : 'lesson-studio',
      blockId: OBRA,
      revision: 3,
    })
  return {
    source,
    destination: `${prefix}/project.gz`,
    plan: {
      completed: false,
      copyGeneration: generation,
      snapshot: {
        kind: 'gallery-delivery',
        version: 1,
        requestId: input.requestId,
        copyGeneration: generation,
        tool,
        items: [
          {
            itemId: OBRA,
            revision: 3,
            name: work.name,
            kind: work.kind,
            storageKey: `${prefix}/project.gz`,
            parts: [],
            contentFingerprint: work.fingerprint,
          },
        ],
      },
      copies: [{ source, destination: `${prefix}/project.gz` }],
      source: { identity: { ...identity, profileId }, generationCreatedAt },
      works: [{ itemId: OBRA, revision: 3, contentFingerprint: work.fingerprint, parts: [] }],
    },
  }
}

type Upstream = { path: string; method?: string; body?: unknown; timeoutMs?: number }
function harness(options: {
  hmac: (call: Upstream) => { status: number; body: unknown }
  objects?: Map<string, Uint8Array>
}) {
  const hmac: Upstream[] = [],
    copies: [string, string][] = [],
    objects = options.objects ?? new Map<string, Uint8Array>()
  const delivery = createSchoolGalleryDelivery({
    gateway: {
      gatewayFetchHmac: async (path, opts) => {
        const call = {
          path,
          method: opts.method,
          body: opts.body,
          ...(opts.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
        }
        hmac.push(call)
        return options.hmac(call) as never
      },
    },
    storage: {
      copy: async (source: string, destination: string) => {
        copies.push([source, destination])
        const bytes = objects.get(source)
        if (bytes) objects.set(destination, bytes)
      },
      open: async (key: string) => {
        const bytes = objects.get(key)
        if (!bytes) return null
        const body = new Response(Uint8Array.from(bytes)).body
        if (!body) return null
        return { body, contentType: 'application/gzip', contentLength: bytes.byteLength }
      },
    },
  })
  function post(body: unknown) {
    return delivery.deliver(
      new Request(`http://kids.test/api/escola/membros/lessons/${AULA}/blocks/${GALERIA}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
      claims,
      AULA,
      GALERIA,
    )
  }
  return { delivery, hmac, copies, objects, post }
}

const inputOf = () => ({
  requestId: randomUUID(),
  revision: 'r'.repeat(32),
  items: [{ itemId: OBRA, revision: 3 }],
  message: 'Escolhi este.',
})

describe('D3: a galeria da aula no BFF do tablet', () => {
  for (const tool of ['pinta', 'studio'] as const)
    test(`${tool}: o plano conferido, a cópia da origem derivada, os bytes da cópia e a confirmação só com o conferido`, async () => {
      const work = tool === 'pinta' ? await pintaFile('Meu farol') : await studioFile('Meu jogo')
      const input = inputOf(),
        { plan, source, destination } = planFor(tool, work, input)
      const h = harness({
        objects: new Map([[source, work.gzip]]),
        hmac: (call) =>
          call.path.endsWith('/prepare')
            ? { status: 200, body: plan }
            : { status: 200, body: { submittedAt: '2026-12-06T10:00:00.000Z' } },
      })
      const response = await h.post(input)
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ submittedAt: '2026-12-06T10:00:00.000Z' })
      expect(h.copies).toEqual([[source, destination]])
      const base = `/members/internal/school-student/lesson-deliveries/gallery/${AULA}/${GALERIA}`
      expect(h.hmac.map((call) => call.path)).toEqual([`${base}/prepare`, `${base}/commit`])
      expect(h.hmac[1]?.body).toEqual({
        actor: {
          kind: 'school_student',
          school: {
            purpose: 'school_learning_scope_v1',
            profileId: PERFIL,
            sessionId: SESSAO,
            institutionId: ESCOLA,
          },
          sessionExpiresAt: claims.expiresAt,
        },
        input,
        copyGeneration: plan.copyGeneration,
        verified: [{ itemId: OBRA, revision: 3, contentFingerprint: work.fingerprint }],
      })
      // Nenhum endereço assinado: nem ao Members nem ao navegador.
      expect(JSON.stringify(h.hmac).includes('https://')).toBe(false)
    })

  test('o plano que copia de outra origem, de outro perfil, para outro destino ou de outro trabalho nunca copia', async () => {
    const work = await pintaFile('Meu farol')
    const input = inputOf()
    const good = planFor('pinta', work, input)
    const variants: unknown[] = [
      { ...good.plan, copies: [{ source: `${good.source}x`, destination: good.destination }] },
      { ...good.plan, copies: [{ source: good.source, destination: `${good.destination}x` }] },
      planFor('pinta', work, input, { profileId: OUTRO }).plan,
      { ...good.plan, works: [{ ...good.plan.works[0], itemId: GALERIA }] },
      { ...good.plan, works: [{ ...good.plan.works[0], revision: 4 }] },
      { ...good.plan, snapshot: { ...good.plan.snapshot, requestId: randomUUID() } },
      { ...good.plan, snapshot: { ...good.plan.snapshot, kind: 'pinta-lesson-delivery' } },
      // Revisão do D3: a impressão gravada na entrega tem de ser a do trabalho que o BFF confere.
      {
        ...good.plan,
        snapshot: {
          ...good.plan.snapshot,
          items: good.plan.snapshot.items.map((item) => ({
            ...item,
            contentFingerprint: `v1:${'f'.repeat(64)}`,
          })),
        },
      },
      {
        ...good.plan,
        snapshot: {
          ...good.plan.snapshot,
          items: good.plan.snapshot.items.map(({ contentFingerprint: _left, ...item }) => item),
        },
      },
    ]
    for (const plan of variants) {
      const h = harness({
        objects: new Map([[good.source, work.gzip]]),
        hmac: () => ({ status: 200, body: plan }),
      })
      const response = await h.post(input)
      expect(response.status === 503 || response.status === 502).toBe(true)
      expect(h.copies).toEqual([])
      expect(h.hmac.map((call) => call.path.endsWith('/commit'))).toEqual([false])
    }
  })

  test('os bytes copiados que não batem com o trabalho confirmado não confirmam', async () => {
    const work = await pintaFile('Meu farol'),
      changed = await pintaFile('Outro desenho')
    const input = inputOf(),
      { plan, source } = planFor('pinta', work, input)
    const h = harness({
      objects: new Map([[source, changed.gzip]]),
      hmac: () => ({ status: 200, body: plan }),
    })
    const response = await h.post(input)
    expect(response.status).toBe(503)
    expect((await response.json()).error.code).toBe('GALLERY_DELIVERY_FAILED')
    expect(h.hmac.map((call) => call.path.endsWith('/commit'))).toEqual([false])
    const missing = harness({ hmac: () => ({ status: 200, body: plan }) })
    expect((await missing.post(input)).status).toBe(503)
    expect(missing.hmac.map((call) => call.path.endsWith('/commit'))).toEqual([false])
  })

  test('as recusas do Members vão só com o código; 401 ou 403 estranho é 502; sem resposta do confirmar, incerto', async () => {
    const work = await pintaFile('Meu farol')
    const input = inputOf(),
      { plan, source } = planFor('pinta', work, input)
    for (const [status, code, expected] of [
      [409, 'LEARNING_CONFLICT', 409],
      [400, 'VALIDATION_ERROR', 400],
      [403, 'SCHOOL_SEAT_REQUIRED', 403],
      [403, 'SCHOOL_GALLERY_DELIVERY_CLOSED', 502],
      [401, 'UNAUTHORIZED', 502],
    ] as const) {
      const h = harness({
        hmac: () => ({ status, body: { error: { code, message: 'Frase.', stack: 'x' } } }),
      })
      const response = await h.post(input)
      expect(response.status).toBe(expected)
      expect(JSON.stringify(await response.json()).includes('stack')).toBe(false)
    }
    const uncertain = harness({
      objects: new Map([[source, work.gzip]]),
      hmac: (call) =>
        call.path.endsWith('/prepare')
          ? { status: 200, body: plan }
          : { status: 504, body: { error: { code: 'UPSTREAM_TIMEOUT' } } },
    })
    const response = await uncertain.post(input)
    expect([response.status, (await response.json()).error.code]).toEqual([
      503,
      'GALLERY_DELIVERY_UNCERTAIN',
    ])
    // O recibo guardado volta direto quando o pedido já foi entregue.
    const done = harness({
      hmac: () => ({
        status: 200,
        body: { completed: true, result: { submittedAt: '2026-12-06T10:00:00.000Z' } },
      }),
    })
    expect((await done.post(input)).status).toBe(200)
    expect(done.copies).toEqual([])
  })

  test('a escolha que não é um bloco desta forma ou o pedido torto não saem do BFF', async () => {
    const h = harness({ hmac: () => ({ status: 500, body: null }) })
    for (const body of [
      { ...inputOf(), items: [{ itemId: 'meu-desenho', revision: 1 }] },
      { ...inputOf(), items: [] },
      { ...inputOf(), storageKey: 'creations/outro/project.gz' },
    ])
      expect((await h.post(body)).status).toBe(400)
    expect(h.hmac).toEqual([])
  })
})

describe('D3: a galeria da aula em casa do perfil que veio da escola', () => {
  const student: SessionUser = {
    id: PERFIL,
    email: '',
    firstName: 'Ana',
    lastName: '',
    role: 'student',
    status: 'active',
    sessionExpiresAt: '2099-01-01T00:00:00.000Z',
    kids: { kind: 'student', sessionId: SESSAO, deviceId: randomUUID(), grantId: randomUUID() },
    activeProfile: { accountId: CONTA, name: 'Ana' },
  }
  const parent: SessionUser = {
    id: CONTA,
    email: '',
    firstName: 'Bia',
    lastName: '',
    role: 'student',
    status: 'active',
    sessionExpiresAt: '2099-01-01T00:00:00.000Z',
    // O responsável chega pela sessão regular do Família (a adulta do Kids saiu na camada 3).
    regularSessionId: SESSAO,
  }
  function home(user: SessionUser) {
    const principals: unknown[] = []
    const routes = createSchoolOriginGalleryDeliveryRoutes({
      session: {
        getSession: async () => user,
        verifyAccessToken: async () => ({ ok: false, unavailable: false }) as never,
      },
      refresh: { refreshSession: async () => ({ state: 'expired' }) as never },
      gateway: { gatewayFetchHmac: async () => ({ status: 500, body: null }) as never },
      delivery: {
        deliverAs: async (_req, principal, blockId) => {
          principals.push({ ...principal, allowed403: [...principal.allowed403], blockId })
          return Response.json({ submittedAt: 'x' })
        },
      },
    })
    const post = (headers: Record<string, string>) =>
      routes.schoolOriginGalleryDelivery.POST(
        new Request(`http://kids.test/api/aulas/${AULA}/entregas/galeria/${GALERIA}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify(inputOf()),
        }),
        { params: Promise.resolve({ lessonId: AULA, blockId: GALERIA }) },
      )
    return { principals, post }
  }

  test('só a sessão do perfil, com as duas provas, vai ao transporte de casa com a origem da escola', async () => {
    const ok = home(student)
    expect((await ok.post({ 'x-sz-session': SESSAO, 'x-sz-viewer': PERFIL })).status).toBe(200)
    expect(ok.principals).toEqual([
      {
        actor: {
          kind: 'learner_profile',
          actor: { userId: CONTA, profileId: PERFIL, sessionId: SESSAO },
          sessionExpiresAt: '2099-01-01T00:00:00.000Z',
        },
        profileId: PERFIL,
        path: `/members/internal/school-origin/lesson-deliveries/gallery/${AULA}/${GALERIA}`,
        allowed403: ['ACCESS_DENIED'],
        schoolOrigin: true,
        blockId: GALERIA,
      },
    ])
    const refused = home(student)
    expect((await refused.post({ 'x-sz-session': SESSAO })).status).toBe(409)
    expect(
      (await refused.post({ 'x-sz-session': randomUUID(), 'x-sz-viewer': PERFIL })).status,
    ).toBe(409)
    const guardian = home(parent)
    expect((await guardian.post({ 'x-sz-session': SESSAO, 'x-sz-viewer': CONTA })).status).not.toBe(
      200,
    )
    expect([...refused.principals, ...guardian.principals]).toEqual([])
  })

  test('em casa, a origem com conta criadora (o perfil da família) nunca copia', async () => {
    const work = await pintaFile('Meu farol')
    const input = inputOf(),
      good = planFor('pinta', work, input)
    const family = {
      ...good.plan,
      source: { identity: { ...identity, creatorAccountSnapshotId: CONTA }, generationCreatedAt },
    }
    const h = harness({
      objects: new Map([[good.source, work.gzip]]),
      hmac: () => ({ status: 200, body: family }),
    })
    const response = await h.delivery.deliverAs(
      new Request('http://kids.test/x', { method: 'POST', body: JSON.stringify(input) }),
      {
        actor: { kind: 'learner_profile' },
        profileId: PERFIL,
        path: `/members/internal/school-origin/lesson-deliveries/gallery/${AULA}/${GALERIA}`,
        allowed403: new Set(['ACCESS_DENIED']),
        schoolOrigin: true,
      },
      GALERIA,
    )
    expect(response.status).toBe(503)
    expect(h.copies).toEqual([])
  })
})
