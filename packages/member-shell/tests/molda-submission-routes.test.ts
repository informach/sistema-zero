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

function setup(
  resposta: { status: number; body: unknown } = { status: 200, body: { submittedAt: 'x' } },
) {
  const chamadas: Record<string, unknown[]> = {}
  const anotar =
    (nome: string) =>
    async (...args: unknown[]) => {
      chamadas[nome] = args
      return resposta
    }
  const routes = createShellRoutes({
    session: { getSession: async () => user },
    members: {
      submitMoldaModel: anotar('submitMoldaModel'),
      getOwnMoldaSubmission: anotar('getOwnMoldaSubmission'),
    },
  } as never)
  return { routes, chamadas }
}

describe('BFF da entrega do Molda', () => {
  test('POST repassa o modelo, o recado (cortado em 1000), a impressão e a marca falada', async () => {
    const { routes, chamadas } = setup()
    const res = await routes.moldaSubmit.POST(
      jsonReq({ scene, message: 'x'.repeat(1200), messageSpoken: true, fingerprint: FINGERPRINT }),
      ctx,
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ submittedAt: 'x' })
    const [l, b, s, message, fingerprint, spoken] = chamadas.submitMoldaModel ?? []
    expect([l, b, s]).toEqual([lessonId, blockId, scene])
    expect((message as string).length).toBe(1000)
    expect(fingerprint).toBe(FINGERPRINT)
    expect(spoken).toBe(true)
  })

  test('impressão fora do formato não sai; só `true` é falado', async () => {
    const { routes, chamadas } = setup()
    await routes.moldaSubmit.POST(
      jsonReq({ scene, message: 'oi', messageSpoken: 'true', fingerprint: 'abc' }),
      ctx,
    )
    expect(chamadas.submitMoldaModel?.[4]).toBe(undefined)
    expect(chamadas.submitMoldaModel?.[5]).toBe(false)
  })

  test('sem modelo (ou modelo que não é objeto) é 400 sem ir ao members', async () => {
    for (const body of [{}, { scene: [scene] }, { scene: 'texto' }, { asset: scene }]) {
      const { routes, chamadas } = setup()
      const res = await routes.moldaSubmit.POST(jsonReq(body), ctx)
      expect(res.status).toBe(400)
      expect(chamadas.submitMoldaModel).toBe(undefined)
    }
  })

  test('as recusas do members passam com o status e o código', async () => {
    const { routes } = setup({
      status: 400,
      body: { error: { code: 'VALIDATION_ERROR', message: 'O modelo passou de 800 triângulos' } },
    })
    const res = await routes.moldaSubmit.POST(jsonReq({ scene }), ctx)
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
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
