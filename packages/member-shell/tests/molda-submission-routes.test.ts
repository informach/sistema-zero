import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts } from '../src/server/gateway'

// `server-only` lança fora do React Server: neutralizado para testar os handlers e os clients.
mock.module('server-only', () => ({}))
const { createShellRoutes } = await import('../src/routes')
const { createMembersClient } = await import('../src/server/clients')

/** A entrega do bloco de Molda (29/11/2026) atravessando o BFF e o client do members. */

const user: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222' },
}
const lessonId = '33333333-3333-4333-8333-333333333333'
const blockId = '44444444-4444-4444-8444-444444444444'
const FINGERPRINT = `v1:${'a'.repeat(64)}`
const scene = { formatVersion: 2, id: 'aula-x', name: 'nave' }
const ctx = { params: Promise.resolve({ lessonId, blockId }) }

function jsonReq(body: unknown): Request {
  return new Request('https://kids.test/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-sz-viewer': user.id },
    body: JSON.stringify(body),
  })
}

const OPERATION_ID = '55555555-5555-4555-8555-555555555555'
const REVISION = 'revisao-do-bloco'

function setup(
  resposta: { status: number; body: unknown } = { status: 200, body: { submittedAt: 'x' } },
) {
  const chamadas: Record<string, unknown[]> = {}
  const envios: Array<{ path: string; opts: CallOpts }> = []
  const anotar =
    (nome: string) =>
    async (...args: unknown[]) => {
      chamadas[nome] = args
      return resposta
    }
  const routes = createShellRoutes({
    session: { getSession: async () => user },
    gateway: {
      gatewayFetch: async (path: string, opts: CallOpts) => {
        envios.push({ path, opts })
        return resposta
      },
    },
    members: {
      getOwnMoldaSubmission: anotar('getOwnMoldaSubmission'),
    },
  } as never)
  return { routes, chamadas, envios }
}

describe('BFF da entrega do Molda', () => {
  const caminho = `/members/lessons/${lessonId}/blocks/${blockId}/molda-submission`
  const entrega = { operationId: OPERATION_ID, revision: REVISION, scene }

  test('POST repassa o pedido com a operação, a revisão, o recado, a impressão e a marca falada', async () => {
    const { routes, envios } = setup()
    const corpo = {
      ...entrega,
      message: 'x'.repeat(1000),
      messageSpoken: true,
      fingerprint: FINGERPRINT,
    }
    const res = await routes.moldaSubmit.POST(jsonReq(corpo), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ submittedAt: 'x' })
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(envios).toHaveLength(1)
    expect(envios[0]?.path).toBe(caminho)
    expect(envios[0]?.opts.method).toBe('POST')
    expect(envios[0]?.opts.body).toEqual(corpo)
  })

  test('recado acima de 1000, impressão fora do formato e marca que não é booleana são 400 sem ir ao members', async () => {
    for (const extra of [
      { message: 'x'.repeat(1001) },
      { fingerprint: 'abc' },
      { message: 'oi', messageSpoken: 'true' },
    ]) {
      const { routes, envios } = setup()
      const res = await routes.moldaSubmit.POST(jsonReq({ ...entrega, ...extra }), ctx)
      expect(res.status).toBe(400)
      expect(envios).toHaveLength(0)
    }
  })

  test('sem a operação, sem a revisão ou com campo desconhecido é 400 sem ir ao members', async () => {
    for (const body of [
      { scene },
      { operationId: OPERATION_ID, scene },
      { revision: REVISION, scene },
      { ...entrega, operationId: 'nao-e-uuid' },
      { ...entrega, asset: scene },
      { ...entrega, userId: user.id },
    ]) {
      const { routes, envios } = setup()
      const res = await routes.moldaSubmit.POST(jsonReq(body), ctx)
      expect(res.status).toBe(400)
      expect(envios).toHaveLength(0)
    }
  })

  test('outro perfil na página é 409 sem ir ao members', async () => {
    const { routes, envios } = setup()
    const req = new Request('https://kids.test/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sz-viewer': 'outro-perfil' },
      body: JSON.stringify(entrega),
    })
    const res = await routes.moldaSubmit.POST(req, ctx)
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ error: { code: 'VIEWER_CHANGED' } })
    expect(envios).toHaveLength(0)
  })

  test('as recusas do members passam com o status e o código', async () => {
    const { routes, envios } = setup({
      status: 400,
      body: { error: { code: 'VALIDATION_ERROR', message: 'O modelo passou de 800 triângulos' } },
    })
    const res = await routes.moldaSubmit.POST(jsonReq(entrega), ctx)
    expect(envios).toHaveLength(1)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'O modelo passou de 800 triângulos' },
    })
  })

  test('resposta 200 sem corpo não vira confirmação', async () => {
    const { routes } = setup({ status: 200, body: undefined })
    const res = await routes.moldaSubmit.POST(jsonReq(entrega), ctx)
    expect(res.status).toBe(502)
    expect(await res.json()).toMatchObject({ error: { code: 'UPSTREAM_ERROR' } })
  })

  test('GET devolve o modelo enviado sem cache; sem corpo, `{scene: null}`', async () => {
    const comCorpo = setup({ status: 200, body: { scene } })
    const res = await comCorpo.routes.moldaSubmissionGet.GET(
      new Request('https://kids.test/api'),
      ctx,
    )
    expect(await res.json()).toEqual({ scene })
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(comCorpo.chamadas.getOwnMoldaSubmission).toEqual([lessonId, blockId])
    const vazio = setup({ status: 200, body: null })
    const nada = await vazio.routes.moldaSubmissionGet.GET(
      new Request('https://kids.test/api'),
      ctx,
    )
    expect(await nada.json()).toEqual({ scene: null })
  })
})

describe('client do members', () => {
  test('POST e GET no caminho molda-submission; sem recado, a marca falada nem sai', async () => {
    const corpos: Array<{ path: string; method?: string; body: unknown }> = []
    const members = createMembersClient(
      {
        gatewayFetch: async (path: string, opts?: CallOpts) => {
          corpos.push({ path, method: opts?.method, body: opts?.body })
          return { status: 200, body: {} }
        },
      } as never,
      { audience: 'kids' },
    )
    const path = `/members/lessons/${lessonId}/blocks/${blockId}/molda-submission`
    await members.submitMoldaModel(lessonId, blockId, scene, 'oi', FINGERPRINT, true)
    expect(corpos.at(-1)).toEqual({
      path,
      method: 'POST',
      body: { scene, message: 'oi', messageSpoken: true, fingerprint: FINGERPRINT },
    })
    await members.submitMoldaModel(lessonId, blockId, scene, undefined, undefined, true)
    expect(corpos.at(-1)?.body).toEqual({ scene })
    await members.getOwnMoldaSubmission(lessonId, blockId)
    expect(corpos.at(-1)).toMatchObject({ path, method: 'GET' })
  })
})
