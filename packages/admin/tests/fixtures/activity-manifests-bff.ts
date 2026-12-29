import { beforeEach, expect, mock, test } from 'bun:test'
import {
  ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
  type ActivityManifest,
  ActivityManifestSchema,
} from '@sistemazero/core/activity-manifests'

mock.module('server-only', () => ({}))
const gateway = { ...(await import('../../src/server/gateway')) }
type Call = {
  path: string
  options: { method?: string; body?: unknown; signal?: AbortSignal }
}
const calls: Call[] = []
let reply: { status: number; body: unknown } = { status: 500, body: null }
mock.module('../../src/server/gateway', () => ({
  ...gateway,
  gatewayFetch: async (path: string, options: Call['options'] = {}) => {
    calls.push({ path, options })
    return reply
  },
}))

const preview = await import('../../src/app/api/activity-library/manifests/preview/route')
const apply = await import('../../src/app/api/activity-library/manifests/apply/route')
const libraryExport = await import(
  '../../src/app/api/activity-library/libraries/[libraryId]/manifest/route'
)
const activityExport = await import(
  '../../src/app/api/activity-library/activities/[activityId]/manifest/route'
)
const file = await Bun.file(
  new URL(
    '../../../../docs/aulas-interativas/explorador/bibliotecas/missao-saber/missao-saber-explorador.json',
    import.meta.url,
  ),
).json()
const manifest = ActivityManifestSchema.parse(file)
if (manifest.kind !== 'library') throw new Error('A prova usa uma biblioteca piloto completa.')
const first = manifest.activities[0]
if (!first) throw new Error('O piloto precisa de ao menos uma atividade.')
const single: ActivityManifest = { schemaVersion: 1, kind: 'activity', ...first }

const ID = '5f273bef-81ab-4315-9ae7-f454d95d9b75'
const OTHER = 'd10a2389-d6f0-4a8b-a766-974065199b0c'
const OPERATION = '5398df43-54d0-4edb-a5d5-024486f61c0b'
const FINGERPRINT = 'c'.repeat(64)
const input = { manifest, targetLibraryId: null }
const command = {
  ...input,
  operationId: OPERATION,
  expectedFingerprint: FINGERPRINT,
  resolutions: [],
}
const makePreview = () => ({
  fingerprint: FINGERPRINT,
  manifestKind: 'library',
  library: {
    libraryId: null,
    status: 'create',
    sourceNamespace: manifest.sourceNamespace,
    key: manifest.key,
    current: null,
    incoming: manifest.library,
    allowedActions: [],
    reason: null,
  },
  items: manifest.activities.map((entry) => ({
    sourceNamespace: entry.sourceNamespace,
    key: entry.key,
    contentVersion: entry.contentVersion,
    title: entry.content.title,
    status: 'create',
    activityId: null,
    draftId: null,
    draftVersion: null,
    currentContent: null,
    allowedActions: [],
    reason: null,
  })),
})
const makeApplied = () => ({
  operationId: OPERATION,
  libraryId: ID,
  libraryStatus: 'created',
  items: manifest.activities.map((entry, index) => ({
    sourceNamespace: entry.sourceNamespace,
    key: entry.key,
    activityId: `7a3c6a7c-13e6-4689-9291-${String(index + 1).padStart(12, '0')}`,
    draftId: `7a3c6a7c-13e6-4689-9292-${String(index + 1).padStart(12, '0')}`,
    status: 'created',
  })),
})
const request = (body: unknown) =>
  new Request('https://admin.test/api/activity-library/manifests/preview', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const context = <K extends string>(key: K, value: string) => ({
  params: Promise.resolve({ [key]: value } as Record<K, string>),
})
const get = () => new Request('https://admin.test/api/activity-library/libraries/x/manifest')
const privateResponse = (response: Response, status: number) => {
  expect(response.status).toBe(status)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
}

beforeEach(() => {
  calls.length = 0
  reply = { status: 200, body: makePreview() }
})

test('prévia encaminha o piloto real, a sessão do gateway e o sinal; não aplica', async () => {
  const req = request(input)
  const response = await preview.POST(req)
  privateResponse(response, 200)
  expect(await response.json()).toEqual(makePreview())
  expect(calls).toEqual([
    {
      path: '/members/admin/activity-manifests/preview',
      options: { method: 'POST', body: input, signal: req.signal },
    },
  ])
})

test('aplicar encaminha exatamente a operação e as decisões conferidas', async () => {
  reply = { status: 200, body: makeApplied() }
  const response = await apply.POST(request(command))
  privateResponse(response, 200)
  expect(await response.json()).toEqual(makeApplied())
  expect(calls[0]?.path).toBe('/members/admin/activity-manifests/apply')
  expect(calls[0]?.options.body).toEqual(command)
})

test('JSON malformado, versão desconhecida e campos editoriais privados não passam', async () => {
  for (const body of [
    null,
    { ...input, unexpected: true },
    { ...input, manifest: { ...manifest, schemaVersion: 2 } },
    { ...input, manifest: { ...manifest, publishedAt: '2026-12-08T00:00:00.000Z' } },
    { ...input, manifest: { ...manifest, activities: Array.from({ length: 51 }, () => first) } },
  ])
    privateResponse(await preview.POST(request(body)), 400)
  privateResponse(
    await preview.POST(
      new Request('https://admin.test/x', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{',
      }),
    ),
    400,
  )
  privateResponse(
    await preview.POST(new Request('https://admin.test/x', { method: 'POST', body: '{}' })),
    400,
  )
  expect(calls).toHaveLength(0)
})

test('corpo acima do limite é recusado mesmo sem Content-Length', async () => {
  const response = await preview.POST(
    new Request('https://admin.test/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: `${' '.repeat(ACTIVITY_MANIFEST_COMMAND_MAX_BYTES)}{}`,
    }),
  )
  privateResponse(response, 413)
  expect(calls).toHaveLength(0)
})

test('resposta incompleta, outro destino ou outro lote não aparecem como prévia válida', async () => {
  const wrongItems = makePreview()
  wrongItems.items[0]!.key = 'outra-atividade'
  for (const body of [{ ok: true }, wrongItems, { ...makePreview(), internalAudit: 'private' }]) {
    reply = { status: 200, body }
    privateResponse(await preview.POST(request(input)), 502)
  }
  reply = {
    status: 200,
    body: { ...makePreview(), library: { ...makePreview().library, libraryId: OTHER } },
  }
  privateResponse(await preview.POST(request({ ...input, targetLibraryId: ID })), 502)
})

test('confirmação precisa pertencer à operação e à biblioteca solicitadas', async () => {
  reply = { status: 200, body: { ...makeApplied(), operationId: OTHER } }
  privateResponse(await apply.POST(request(command)), 502)
  reply = { status: 200, body: { ...makeApplied(), libraryId: OTHER } }
  privateResponse(await apply.POST(request({ ...command, targetLibraryId: ID })), 502)
  const duplicate = makeApplied()
  duplicate.items[1] = duplicate.items[0]!
  reply = { status: 200, body: duplicate }
  privateResponse(await apply.POST(request(command)), 502)
})

test('recusas de acesso e de concorrência preservam só o envelope público do erro', async () => {
  for (const status of [401, 403, 409, 422, 503]) {
    reply = {
      status,
      body: { error: { code: 'IMPORT_REFUSED', message: 'Confira novamente.' }, stack: 'privado' },
    }
    const response = await apply.POST(request(command))
    privateResponse(response, status)
    expect(await response.json()).toEqual({
      error: { code: 'IMPORT_REFUSED', message: 'Confira novamente.' },
    })
  }
})

test('exporta biblioteca ou atividade como JSON validado, somente via gateway', async () => {
  reply = { status: 200, body: manifest }
  const libraryResponse = await libraryExport.GET(get(), context('libraryId', ID))
  privateResponse(libraryResponse, 200)
  expect(await libraryResponse.json()).toEqual(manifest)
  reply = { status: 200, body: single }
  const activityResponse = await activityExport.GET(get(), context('activityId', OTHER))
  privateResponse(activityResponse, 200)
  expect(await activityResponse.json()).toEqual(single)
  expect(calls.map((call) => call.path)).toEqual([
    `/members/admin/activity-libraries/${ID}/manifest`,
    `/members/admin/library-activities/${OTHER}/manifest`,
  ])
  expect(calls.every((call) => call.options.method === undefined)).toBe(true)
})

test('exportação recusa identificador inválido, tipo errado e campos internos', async () => {
  privateResponse(await libraryExport.GET(get(), context('libraryId', '../private')), 404)
  privateResponse(await activityExport.GET(get(), context('activityId', 'invalido')), 404)
  expect(calls).toHaveLength(0)
  reply = { status: 200, body: single }
  privateResponse(await libraryExport.GET(get(), context('libraryId', ID)), 502)
  reply = { status: 200, body: { ...single, review: { approvedBy: 'someone' } } }
  privateResponse(await activityExport.GET(get(), context('activityId', ID)), 502)
})
