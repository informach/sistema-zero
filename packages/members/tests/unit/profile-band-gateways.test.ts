import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { createProfileAgeBandsHttpGateway } from '../../src/infrastructure/gateways/profile-age-bands-http.gateway'
import { createProfileClassBandsHttpGateway } from '../../src/infrastructure/gateways/profile-class-bands-http.gateway'

// Trilhas por faixa (T4): as duas fontes da faixa efetiva; qualquer dúvida = `null`.
const SECRET = 'members-hmac-secret-0123456789ab'
const TOKEN = 'auth-internal-token-0123456789'
const ANA = '00000000-0000-4000-8000-000000000001'
const BIA = '00000000-0000-4000-8000-000000000002'
const ESCOLA = '00000000-0000-4000-8000-0000000000aa'
const TURMA = '00000000-0000-4000-8000-0000000000bb'

function recorder(respond: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit | undefined }[] = []
  const fetchImpl = async (url: string | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init })
    return respond()
  }
  return { calls, fetchImpl }
}

describe('a faixa pela idade no Auth', () => {
  const ok = {
    today: '2026-12-07',
    bands: [
      { profileId: ANA, band: 'explorador' },
      { profileId: BIA, band: null },
    ],
  }

  test('token interno, consumidor members, sem repetir e na ordem pedida', async () => {
    const { calls, fetchImpl } = recorder(() => Response.json(ok))
    const source = createProfileAgeBandsHttpGateway({
      baseUrl: 'http://auth.internal/',
      internalToken: TOKEN,
      fetchImpl,
    })
    expect<unknown>(await source.read([ANA.toUpperCase(), BIA, ANA])).toEqual(ok)
    expect(calls[0]?.url).toBe('http://auth.internal/auth/internal/profiles/age-bands')
    const headers = new Headers(calls[0]?.init?.headers)
    expect([headers.get('x-internal-token'), headers.get('x-consumer-id')]).toEqual([
      TOKEN,
      'members',
    ])
    expect(calls[0]?.init?.redirect).toBe('error')
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual({ profileIds: [ANA, BIA] })
  })

  test('sem configuração, outro status, outra ordem, a data de volta ou rede fora: null', async () => {
    const ler = async (respond: () => Response | Promise<Response>, token = TOKEN) => {
      const { fetchImpl } = recorder(respond)
      return createProfileAgeBandsHttpGateway({
        baseUrl: 'http://auth.internal',
        internalToken: token,
        fetchImpl,
      }).read([ANA, BIA])
    }
    expect(await ler(() => Response.json(ok), '')).toBeNull()
    expect(await ler(() => new Response('x', { status: 401 }))).toBeNull()
    expect(await ler(() => Response.json({ ...ok, bands: [...ok.bands].reverse() }))).toBeNull()
    expect(
      await ler(() =>
        Response.json({
          ...ok,
          bands: ok.bands.map((band) => ({ ...band, nextChangeOn: '2027-05-14' })),
        }),
      ),
    ).toBeNull()
    expect(
      await ler(() => {
        throw new Error('rede')
      }),
    ).toBeNull()
    expect(
      await createProfileAgeBandsHttpGateway({
        baseUrl: 'http://auth.internal',
        internalToken: TOKEN,
        fetchImpl: recorder(() => Response.json(ok)).fetchImpl,
      }).read([]),
    ).toBeNull()
  })
})

describe('a turma vigente no serviço das escolas', () => {
  const ok = {
    bands: [
      {
        profileId: ANA,
        activeClass: {
          institutionId: ESCOLA,
          classId: TURMA,
          ageBand: 'faisca',
          endsOn: '2026-12-15',
        },
        lastEndedClassBand: null,
      },
      { profileId: BIA, activeClass: null, lastEndedClassBand: 'construtor' },
    ],
  }

  test('assina o pedido do consumidor members pela borda', async () => {
    const { calls, fetchImpl } = recorder(() => Response.json(ok))
    const source = createProfileClassBandsHttpGateway({
      gatewayUrl: 'http://gateway.internal/',
      hmacSecret: SECRET,
      fetchImpl,
    })
    expect<unknown>(await source.read([ANA, BIA])).toEqual(ok)
    expect(calls[0]?.url).toBe('http://gateway.internal/institutions/internal/profile-class-bands')
    const headers = new Headers(calls[0]?.init?.headers)
    expect(headers.get('x-consumer-id')).toBe('members')
    const body = String(calls[0]?.init?.body)
    expect(JSON.parse(body)).toEqual({ profileIds: [ANA, BIA] })
    const verificada = verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({
        method: 'POST',
        path: '/institutions/internal/profile-class-bands',
        body,
      }),
      signatureHeader: headers.get('x-signature') ?? undefined,
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    })
    expect(verificada.valid).toBe(true)
  })

  test('outro status, perfil faltando, faixa de adulto na turma ou rede fora: null', async () => {
    const ler = async (respond: () => Response | Promise<Response>) =>
      createProfileClassBandsHttpGateway({
        gatewayUrl: 'http://gateway.internal',
        hmacSecret: SECRET,
        fetchImpl: recorder(respond).fetchImpl,
      }).read([ANA, BIA])
    expect(await ler(() => new Response('x', { status: 404 }))).toBeNull()
    expect(await ler(() => Response.json({ bands: ok.bands.slice(0, 1) }))).toBeNull()
    expect(await ler(() => Response.json({ foo: 1 }))).toBeNull()
    expect(
      await ler(() =>
        Response.json({
          bands: [{ ...ok.bands[0], lastEndedClassBand: 'realizador' }, ok.bands[1]],
        }),
      ),
    ).toBeNull()
    expect(
      await ler(() => {
        throw new Error('rede')
      }),
    ).toBeNull()
  })
})
