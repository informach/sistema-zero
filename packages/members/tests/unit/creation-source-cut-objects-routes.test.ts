/** A fronteira HTTP privada é real; o repositório é dublê explícito (nada de R2 nem banco). */
import { expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CreationHistoryObjectMismatchError } from '../../src/domain/creations/creation-history-import'
import type { CreationHistoryImportRepository } from '../../src/domain/ports/creation-history-import.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { creationSourceCutObjectsRoutes } from '../../src/interfaces/http/routes/creation-source-cut-objects.routes'
import { buildApp } from '../helpers'

const sha = (n: number) => n.toString(16).padStart(64, '0')
const entry = {
  sourceKeyHash: sha(1),
  targetKeyHash: sha(2),
  planHash: sha(5),
  sourceKey: 'creations/k/molda/m/1.json.gz',
  targetKey: 'subject-creations/v1/learner_profile/creations/k/molda/m/1.json.gz',
  tool: 'molda',
  role: 'main' as const,
  codec: 'molda',
}
const measurement = {
  sourceGzipSha256: sha(3),
  targetGzipSha256: sha(3),
  sourceJsonSha256: sha(4),
  targetJsonSha256: sha(4),
  sourceBytes: 9,
  targetBytes: 9,
}

function app(token: string | undefined, entries = [entry], mismatch = false) {
  const calls: unknown[] = []
  const imports: Pick<CreationHistoryImportRepository, 'claimPrecopies' | 'measurePrecopy'> = {
    claimPrecopies: async (input) => {
      calls.push(['claim', input])
      return entries
    },
    measurePrecopy: async (input) => {
      calls.push(['measure', input])
      if (mismatch) throw new CreationHistoryObjectMismatchError()
      return { state: 'measured' }
    },
  }
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(creationSourceCutObjectsRoutes({ internalToken: token, imports }))
  const send = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    server.handle(
      new Request(`http://members/members/internal/creation-source-cut/objects/${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'secret',
          'x-consumer-id': 'member-shell',
          ...headers,
        },
        body: JSON.stringify(body),
      }),
    )
  return { send, calls }
}

test('a rota dos bytes exige o token interno e o member-shell, sem identidade de usuário', async () => {
  const { send, calls } = app('secret')
  const claim = await send('claim', { after: null, limit: 10 })
  expect(claim.status).toBe(200)
  expect(claim.headers.get('cache-control')).toBe('private, no-store')
  expect(await claim.json()).toEqual({ entries: [entry] })
  const refused: Record<string, string>[] = [
    { 'x-internal-token': 'outro' },
    { 'x-consumer-id': 'community' },
    { 'x-auth-user-id': 'alguém' },
    { authorization: 'Bearer x' },
  ]
  for (const headers of refused)
    expect(
      (await send('claim', { after: null, limit: 10 }, headers)).status,
    ).toBeGreaterThanOrEqual(400)
  expect(
    (await app(undefined).send('claim', { after: null, limit: 10 })).status,
  ).toBeGreaterThanOrEqual(400)
  expect(calls).toEqual([['claim', { after: null, limit: 10 }]])
})

test('claim vazio responde 204; o recibo só passa com o corpo estrito', async () => {
  expect((await app('secret', []).send('claim', { after: null, limit: 10 })).status).toBe(204)
  const { send, calls } = app('secret')
  const body = { sourceKeyHash: sha(1), targetKeyHash: sha(2), planHash: sha(5), measurement }
  const measured = await send('measure', body)
  expect(measured.status).toBe(200)
  expect(await measured.json()).toEqual({ state: 'measured' })
  expect((await send('measure', { ...body, extra: true })).status).toBeGreaterThanOrEqual(400)
  expect((await send('claim', { after: 'x', limit: 10 })).status).toBeGreaterThanOrEqual(400)
  expect(calls).toEqual([['measure', body]])
  const refused = await app('secret', [entry], true).send('measure', body)
  expect(refused.status).toBeGreaterThanOrEqual(400)
})

test('lote V7a: montada no servidor do Members com o token interno; sem a dependência, não existe', async () => {
  const claims: unknown[] = []
  const imports: Pick<CreationHistoryImportRepository, 'claimPrecopies' | 'measurePrecopy'> = {
    claimPrecopies: async (input) => {
      claims.push(input)
      return []
    },
    measurePrecopy: async () => ({ state: 'measured' }),
  }
  const send = (
    target: { handle(request: Request): Promise<Response> },
    headers: Record<string, string>,
  ) =>
    target.handle(
      new Request('http://members/members/internal/creation-source-cut/objects/claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify({ after: null, limit: 10 }),
      }),
    )
  const mounted = buildApp({
    creationSourceCutObjects: { internalToken: 'segredo-dos-bytes', imports },
  }).app
  const trusted = { 'x-internal-token': 'segredo-dos-bytes', 'x-consumer-id': 'member-shell' }
  expect((await send(mounted, trusted)).status).toBe(204)
  expect(claims).toEqual([{ after: null, limit: 10 }])
  // Outro consumidor, outro token ou uma identidade de usuário: recusa sem chamar o repositório.
  for (const headers of [
    { ...trusted, 'x-consumer-id': 'api-gateway' },
    { ...trusted, 'x-internal-token': 'outro' },
    { ...trusted, 'x-auth-user-id': 'alguém' },
  ])
    expect((await send(mounted, headers)).status).toBe(401)
  expect(claims).toHaveLength(1)
  expect((await send(buildApp().app, trusted)).status).toBe(404)
})
