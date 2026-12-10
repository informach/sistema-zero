import { expect, mock, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

/**
 * Virada, lote V7a: a entrada do trabalhador dos bytes que o operador roda pelo `railway ssh` no
 * contêiner do app com o R2. O Members (fetch) e o R2 são dublês explícitos (Map em memória).
 */
mock.module('server-only', () => ({}))
const { CreationHistoryCopyRefusedError, runCreationHistoryCopy } = await import(
  '../src/server/creation-history-copy-run'
)

const sha = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const gz = (value: unknown) => new Uint8Array(gzipSync(Buffer.from(JSON.stringify(value))))
const source = 'creations/k/molda/m/1.json.gz',
  target = `subject-creations/v1/learner_profile/${source}`
const entry = {
  sourceKeyHash: sha(source),
  targetKeyHash: sha(target),
  planHash: sha('plano'),
  sourceKey: source,
  targetKey: target,
  tool: 'molda',
  role: 'main',
  codec: 'molda',
}
const env = {
  RAILWAY_ENVIRONMENT_ID: 'ambiente-1',
  RAILWAY_SERVICE_NAME: 'community-kids',
  R2_UGC_BUCKET: 'criacoes',
}
const request = {
  environmentId: 'ambiente-1',
  service: 'community-kids' as const,
  membersUrl: 'http://members.railway.internal:3004',
  token: 'token-interno-do-members',
}

function harness() {
  const calls: { url: string; headers: Record<string, string>; body: unknown }[] = []
  const storage = new Map<string, Uint8Array>([[source, gz({ molda: 'cena' })]])
  let claimed = false
  const fetchFake = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push({
      url,
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: JSON.parse(String(init?.body)),
    })
    if (url.endsWith('/claim')) {
      if (claimed) return new Response(null, { status: 204 })
      claimed = true
      return Response.json({ entries: [entry] })
    }
    return Response.json({ state: 'measured' })
  }) as typeof fetch
  const deps = {
    env,
    fetch: fetchFake,
    readObject: async (key: string) => storage.get(key) ?? null,
    createObject: async (key: string, bytes: Uint8Array) => {
      if (storage.has(key)) return false
      storage.set(key, bytes)
      return true
    },
  }
  return { calls, storage, deps }
}

test('uma passada: pede pela rede privada com o token interno e o consumidor member-shell; devolve só contagens', async () => {
  const h = harness()
  const result = await runCreationHistoryCopy({ ...request, limit: 10 }, h.deps)
  expect(result).toEqual({
    measured: 1,
    replayed: 0,
    missing: 0,
    conflicts: 0,
    failed: 0,
    unavailable: false,
  })
  expect(h.calls.map((call) => call.url)).toEqual([
    'http://members.railway.internal:3004/members/internal/creation-source-cut/objects/claim',
    'http://members.railway.internal:3004/members/internal/creation-source-cut/objects/measure',
  ])
  for (const call of h.calls)
    expect(call.headers).toMatchObject({
      'x-internal-token': request.token,
      'x-consumer-id': 'member-shell',
      'content-type': 'application/json',
    })
  expect(h.calls[0]?.body).toEqual({ after: null, limit: 10 })
  expect(h.storage.get(target)).toEqual(h.storage.get(source))
  // As contagens não levam chave, token nem endereço.
  expect(JSON.stringify(result)).not.toContain(request.token)
  expect(JSON.stringify(result)).not.toContain(source)
})

test('recusa antes de qualquer pedido: outro ambiente, outro serviço, sem o R2, endereço público e token curto', async () => {
  const cases: [Parameters<typeof runCreationHistoryCopy>[0], Record<string, string>][] = [
    [request, { ...env, RAILWAY_ENVIRONMENT_ID: 'outro' }],
    [request, { ...env, RAILWAY_SERVICE_NAME: 'admin' }],
    [request, { RAILWAY_ENVIRONMENT_ID: 'ambiente-1', RAILWAY_SERVICE_NAME: 'community-kids' }],
    [{ ...request, membersUrl: 'https://members-production.up.railway.app' }, env],
    [{ ...request, membersUrl: 'http://members.railway.internal:3004/members' }, env],
    [{ ...request, membersUrl: 'http://api.exemplo.com:3004' }, env],
    [{ ...request, token: 'curto' }, env],
  ]
  for (const [input, environment] of cases) {
    const h = harness()
    const refusal = await runCreationHistoryCopy(input, { ...h.deps, env: environment }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(refusal).toBeInstanceOf(CreationHistoryCopyRefusedError)
    expect(h.calls).toHaveLength(0)
  }
})

test('o Members fora do ar: a passada para e diz indisponível, sem copiar nada', async () => {
  const h = harness()
  const down = (async () => {
    throw new Error('ECONNREFUSED')
  }) as unknown as typeof fetch
  const result = await runCreationHistoryCopy(request, { ...h.deps, fetch: down })
  expect(result).toMatchObject({ unavailable: true, measured: 0 })
  expect(h.storage.has(target)).toBe(false)
})
