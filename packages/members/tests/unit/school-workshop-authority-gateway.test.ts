import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { createSchoolWorkshopAuthorityHttpGateway } from '../../src/infrastructure/gateways/school-workshop-authority-http.gateway'

// Oficinas da escola E-6: a delegação de agora, pela borda; só `{allowed: true}` libera.
const SECRET = 'members-hmac-secret-0123456789ab'
const query = {
  userId: '00000000-0000-4000-8000-000000000001',
  action: 'conduct' as const,
  classId: '00000000-0000-4000-8000-000000000002',
  format: 'onsite' as const,
}

function gateway(respond: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit | undefined }[] = []
  const source = createSchoolWorkshopAuthorityHttpGateway({
    gatewayUrl: 'http://gateway.internal/',
    hmacSecret: SECRET,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init })
      return respond()
    },
  })
  return { source, calls }
}

describe('a autoridade da oficina da escola no serviço das escolas', () => {
  test('assina o pedido do consumidor members e lê o sim', async () => {
    const { source, calls } = gateway(() => Response.json({ allowed: true, delegationId: 'x' }))
    expect(await source.allows('00000000-0000-4000-8000-0000000000aa', query)).toBe(true)
    expect(calls[0]?.url).toBe(
      'http://gateway.internal/institutions/internal/school-workshops/authority',
    )
    const headers = new Headers(calls[0]?.init?.headers)
    expect(headers.get('x-consumer-id')).toBe('members')
    const body = String(calls[0]?.init?.body)
    expect(JSON.parse(body)).toEqual({
      institutionId: '00000000-0000-4000-8000-0000000000aa',
      ...query,
    })
    const verificada = verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({
        method: 'POST',
        path: '/institutions/internal/school-workshops/authority',
        body,
      }),
      signatureHeader: headers.get('x-signature') ?? undefined,
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    })
    expect(verificada.valid).toBe(true)
  })

  test('não, outro status, resposta torta e rede fora: nunca libera', async () => {
    expect(await gateway(() => Response.json({ allowed: false })).source.allows('e', query)).toBe(
      false,
    )
    expect(
      await gateway(() => new Response('x', { status: 502 })).source.allows('e', query),
    ).toBeNull()
    expect(await gateway(() => Response.json({ ok: true })).source.allows('e', query)).toBeNull()
    expect(
      await gateway(() => {
        throw new Error('rede')
      }).source.allows('e', query),
    ).toBeNull()
  })
})
