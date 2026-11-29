import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import {
  createInstitutionsGatewayClient,
  createNullInstitutionsGateway,
} from '../../src/infrastructure/gateways/gateway.client'

const SECRET = 'segredo-hmac-de-teste-institutions'
const USER = '22222222-2222-4222-8222-222222222222'
const INSTITUTION = '33333333-3333-4333-8333-333333333333'

interface Captured {
  url: string
  headers: Record<string, string>
  body: string
}

function cliente(
  responder: (init: RequestInit) => Promise<Response> = async () =>
    Response.json({}, { status: 201 }),
) {
  const pedidos: Captured[] = []
  const client = createInstitutionsGatewayClient({
    baseUrl: 'http://api-gateway.local:8080/',
    hmacSecret: SECRET,
    timeoutMs: 50,
    fetchImpl: (async (url: string, init: RequestInit) => {
      pedidos.push({
        url,
        headers: init.headers as Record<string, string>,
        body: String(init.body),
      })
      return responder(init)
    }) as unknown as typeof fetch,
  })
  return { client, pedidos }
}

/** A assinatura confere como a borda confere: método, caminho, chave e corpo. */
function assinaturaValida(pedido: Captured, idempotencyKey?: string): boolean {
  const path = new URL(pedido.url).pathname
  return verifyHmacSignature({
    secret: SECRET,
    body: canonicalHmacMessage({ method: 'POST', path, idempotencyKey, body: pedido.body }),
    signatureHeader: pedido.headers['x-signature'],
    nowSeconds: Math.floor(Date.now() / 1000),
    toleranceSeconds: 300,
  }).valid
}

describe('cliente da borda (consumidor institutions)', () => {
  test('grava o vínculo ativo da conta no auth, assinado como institutions', async () => {
    const { client, pedidos } = cliente()
    const res = await client.saveStaffLink({
      userId: USER,
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      role: 'professor',
    })
    expect(res.status).toBe(201)
    const [pedido] = pedidos
    expect(pedido?.url).toBe('http://api-gateway.local:8080/auth/internal/institution-links')
    expect(pedido?.headers['x-consumer-id']).toBe('institutions')
    expect(JSON.parse(pedido?.body ?? '{}')).toEqual({
      subjectId: USER,
      subjectKind: 'account',
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      role: 'professor',
      status: 'active',
    })
    expect(pedido && assinaturaValida(pedido)).toBe(true)
  })

  test('encerra o vínculo pelo id e manda o e-mail com a chave de idempotência', async () => {
    const { client, pedidos } = cliente()
    await client.endLink('aaaaaaaa-0000-4000-8000-000000000001')
    await client.sendEmail(
      {
        templateKey: 'institutions-staff-invite',
        recipient: { name: 'p@x.com', email: 'p@x.com' },
        variables: { instituicao: 'Escola', papel: 'Gestão', link: 'https://x/convite' },
      },
      'institutions-staff-invite:abc:123',
    )
    const [fim, email] = pedidos
    expect(new URL(fim?.url ?? '').pathname).toBe(
      '/auth/internal/institution-links/aaaaaaaa-0000-4000-8000-000000000001/end',
    )
    expect(fim && assinaturaValida(fim)).toBe(true)
    expect(new URL(email?.url ?? '').pathname).toBe('/messaging/send')
    expect(email?.headers['idempotency-key']).toBe('institutions-staff-invite:abc:123')
    expect(JSON.parse(email?.body ?? '{}')).toMatchObject({
      channel: 'email',
      templateKey: 'institutions-staff-invite',
    })
    expect(email && assinaturaValida(email, 'institutions-staff-invite:abc:123')).toBe(true)
    // Sem a chave na assinatura, a borda recusaria.
    expect(email && assinaturaValida(email)).toBe(false)
  })

  test('rede e tempo esgotado não lançam: viram 502 e 504', async () => {
    const rede = cliente(async () => {
      throw new TypeError('connection refused')
    })
    expect((await rede.client.endLink(USER)).status).toBe(502)
    // O fetch de verdade rejeita com o motivo do abort quando o tempo do cliente acaba.
    const lento = cliente(
      (init) =>
        new Promise<Response>((_, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        }),
    )
    expect((await lento.client.endLink(USER)).status).toBe(504)
  })

  test('o cliente nulo responde 502 em tudo', async () => {
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.endLink(USER)).status).toBe(502)
    expect(
      (
        await nulo.saveStaffLink({
          userId: USER,
          institutionId: INSTITUTION,
          institutionKind: 'clinica',
          role: 'profissional',
        })
      ).status,
    ).toBe(502)
  })
})

describe('lote 14: perfis e o vínculo do aluno pela borda', () => {
  const PROFILE = '44444444-4444-4444-8444-444444444444'
  const ENROLLMENT = '55555555-5555-4555-8555-555555555555'

  test('confere o dono do perfil e cria o perfil da criança, assinados como institutions', async () => {
    const { client, pedidos } = cliente()
    await client.profileOwnership({ accountId: USER, profileId: PROFILE })
    await client.createChildProfile({
      requestId: ENROLLMENT,
      accountId: USER,
      name: 'Theo Lima',
      birthDate: '2017-04-10',
    })
    const [dono, perfil] = pedidos
    expect(new URL(dono?.url ?? '').pathname).toBe('/auth/internal/profiles/ownership')
    expect(JSON.parse(dono?.body ?? '{}')).toEqual({ accountId: USER, profileId: PROFILE })
    expect(dono && assinaturaValida(dono)).toBe(true)
    expect(new URL(perfil?.url ?? '').pathname).toBe('/auth/internal/profiles')
    expect(JSON.parse(perfil?.body ?? '{}')).toEqual({
      requestId: ENROLLMENT,
      accountId: USER,
      name: 'Theo Lima',
      birthDate: '2017-04-10',
    })
    expect(perfil?.headers['x-consumer-id']).toBe('institutions')
    expect(perfil && assinaturaValida(perfil)).toBe(true)
  })

  test('o vínculo do aluno: sujeito perfil, papel aluno, ano só quando vem', async () => {
    const { client, pedidos } = cliente()
    await client.saveStudentLink({
      profileId: PROFILE,
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      grade: 'ef4',
    })
    await client.saveStudentLink({
      profileId: PROFILE,
      institutionId: INSTITUTION,
      institutionKind: 'clinica',
      grade: null,
    })
    const [escola, clinica] = pedidos
    expect(new URL(escola?.url ?? '').pathname).toBe('/auth/internal/institution-links')
    expect(JSON.parse(escola?.body ?? '{}')).toEqual({
      subjectId: PROFILE,
      subjectKind: 'profile',
      institutionId: INSTITUTION,
      institutionKind: 'escola',
      role: 'aluno',
      status: 'active',
      grade: 'ef4',
    })
    expect(JSON.parse(clinica?.body ?? '{}')).not.toHaveProperty('grade')
    expect(clinica && assinaturaValida(clinica)).toBe(true)
  })

  test('rede fora vira 502 e o cliente nulo responde 502 nos três', async () => {
    const rede = cliente(async () => {
      throw new TypeError('connection refused')
    })
    const dono = await rede.client.profileOwnership({ accountId: USER, profileId: PROFILE })
    expect(dono.status).toBe(502)
    const nulo = createNullInstitutionsGateway()
    expect((await nulo.profileOwnership({ accountId: USER, profileId: PROFILE })).status).toBe(502)
    const perfil = await nulo.createChildProfile({
      requestId: ENROLLMENT,
      accountId: USER,
      name: 'Theo',
      birthDate: null,
    })
    expect(perfil.status).toBe(502)
    const vinculo = await nulo.saveStudentLink({
      profileId: PROFILE,
      institutionId: INSTITUTION,
      institutionKind: 'parceira',
      grade: null,
    })
    expect(vinculo.status).toBe(502)
  })
})
