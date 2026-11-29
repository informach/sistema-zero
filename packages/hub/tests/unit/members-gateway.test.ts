import { describe, expect, test } from 'bun:test'
import { createMembersHttpGateway } from '../../src/infrastructure/gateways/members-http.gateway'

/**
 * Cobre o mapeamento de FIO members→hub que o fake não exercita: o members responde
 * `{ grants, hasMaster }` e o gateway converte para o `{ granted, hasMaster }` da porta.
 * Erro de fio aqui derrubaria silenciosamente todo o acesso `course_gated`.
 */
describe('members-http.gateway', () => {
  test('mapeia grants→granted e hasMaster', async () => {
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      expect(String(url)).toContain('/members/internal/access-check')
      expect(init?.method).toBe('POST')
      const body = JSON.parse(String(init?.body))
      expect(body).toEqual({
        userId: 'user-1',
        courseRefs: ['curso-1', 'curso-2'],
        communityRefs: ['comunidade-1'],
      })
      return new Response(JSON.stringify({ grants: ['curso-1'], hasMaster: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch

    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    const res = await gw.checkAccess('user-1', ['curso-1', 'curso-2'], ['comunidade-1'])
    expect(res.granted).toEqual(['curso-1'])
    expect(res.hasMaster).toBe(true)
  })

  test('grants ausente → granted vazio (tolerante), hasMaster falsy → false', async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch
    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    const res = await gw.checkAccess('user-1', ['curso-1'])
    expect(res.granted).toEqual([])
    expect(res.hasMaster).toBe(false)
  })

  test('degrau da família (lote 12): só o fullPlan false explícito fecha', async () => {
    const respond = (body: Record<string, unknown>) =>
      createMembersHttpGateway({
        baseUrl: 'http://members:3004',
        fetchImpl: (async () =>
          new Response(JSON.stringify(body), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })) as unknown as typeof fetch,
      })
    const closed = await respond({ familyTier: 'plano-pelo-codigo', fullPlan: false }).checkAccess(
      'conta-1',
      [],
    )
    expect(closed.fullPlan).toBe(false)
    expect((await respond({ fullPlan: true }).checkAccess('conta-1', [])).fullPlan).toBe(true)
    // Members anterior (sem o campo): nada fecha.
    expect((await respond({}).checkAccess('conta-1', [])).fullPlan).toBe(true)
  })

  test('lote 17: o profileId vai só quando pedido; familyTier e clube voltam lidos', async () => {
    const bodies: unknown[] = []
    const gw = (response: Record<string, unknown>) =>
      createMembersHttpGateway({
        baseUrl: 'http://members:3004',
        fetchImpl: (async (_url: string, init?: RequestInit) => {
          bodies.push(JSON.parse(String(init?.body)))
          return new Response(JSON.stringify(response), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        }) as unknown as typeof fetch,
      })
    const off = await gw({ familyTier: 'instituicao', clube: false }).checkAccess(
      'conta-1',
      [],
      ['clube-dos-criadores'],
      'perfil-1',
    )
    expect(off).toMatchObject({ familyTier: 'instituicao', clube: false })
    expect(bodies[0]).toEqual({
      userId: 'conta-1',
      courseRefs: [],
      communityRefs: ['clube-dos-criadores'],
      profileId: 'perfil-1',
    })
    // Sem perfil, o corpo é o de sempre; members anterior (sem os campos) não inventa nada.
    const old = await gw({ grants: [] }).checkAccess('conta-1', [])
    expect(bodies[1]).toEqual({ userId: 'conta-1', courseRefs: [], communityRefs: [] })
    expect('clube' in old).toBe(false)
    expect('familyTier' in old).toBe(false)
    // Valor fora do vocabulário é ignorado.
    const odd = await gw({ familyTier: 'premium', clube: 'nao' }).checkAccess('conta-1', [])
    expect('clube' in odd || 'familyTier' in odd).toBe(false)
  })

  test('resposta não-ok → lança (fail-closed)', async () => {
    const fetchImpl = (async () => new Response('nope', { status: 500 })) as unknown as typeof fetch
    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    await expect(gw.checkAccess('user-1', ['curso-1'])).rejects.toThrow()
  })

  test('getShowcaseEligibility: GET com query (account/perfil/aula/bloco) + parse autoritativo', async () => {
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      const u = String(url)
      expect(u).toContain('/members/internal/showcase-eligibility')
      expect(u).toContain('accountId=conta-1')
      expect(u).toContain('userId=perfil-1')
      expect(u).toContain('lessonId=aula-1')
      expect(u).toContain('blockId=bloco-1')
      expect(init?.method).toBe('GET')
      return new Response(
        JSON.stringify({
          eligible: true,
          title: 'Meu jogo',
          summary: 'resumo',
          defaultCoverUrl: 'https://cdn/c.png',
          chain: 'cadeia-1',
          courseId: 'curso-1',
          audience: 'kids',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }) as unknown as typeof fetch
    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    const res = await gw.getShowcaseEligibility({
      userId: 'perfil-1',
      accountId: 'conta-1',
      lessonId: 'aula-1',
      blockId: 'bloco-1',
      privileged: false,
    })
    expect(res).toEqual({
      eligible: true,
      title: 'Meu jogo',
      summary: 'resumo',
      defaultCoverUrl: 'https://cdn/c.png',
      chain: 'cadeia-1',
      courseId: 'curso-1',
      audience: 'kids',
    })
  })

  test('getShowcaseEligibility: privileged=true adiciona ?privileged=true (equipe testa o Mural); false omite', async () => {
    const urls: string[] = []
    const fetchImpl = (async (url: string) => {
      urls.push(String(url))
      return new Response(
        JSON.stringify({
          eligible: true,
          title: 't',
          summary: 's',
          defaultCoverUrl: null,
          chain: null,
          courseId: 'c',
          audience: 'kids',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }) as unknown as typeof fetch
    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    const base = {
      userId: 'perfil-1',
      accountId: 'conta-1',
      lessonId: 'aula-1',
      blockId: 'bloco-1',
    }
    await gw.getShowcaseEligibility({ ...base, privileged: true })
    await gw.getShowcaseEligibility({ ...base, privileged: false })
    expect(urls[0]).toContain('privileged=true')
    expect(urls[1]).not.toContain('privileged')
  })

  test('getShowcaseEligibility: 5xx → lança (fail-closed)', async () => {
    const fetchImpl = (async () => new Response('nope', { status: 500 })) as unknown as typeof fetch
    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    await expect(
      gw.getShowcaseEligibility({
        userId: 'perfil-1',
        accountId: 'conta-1',
        lessonId: 'aula-1',
        blockId: 'bloco-1',
        privileged: false,
      }),
    ).rejects.toThrow()
  })

  // 403 (equipe sem matrícula real — o internal checa privileged:false) e 404 (aula
  // rascunho) NÃO são falha de infra: viram eligible:false → o service responde 403
  // limpo (PostingNotAllowedError), nunca 500 "Erro interno".
  for (const status of [403, 404]) {
    test(`getShowcaseEligibility: ${status} → eligible:false (gracioso, sem lançar)`, async () => {
      const fetchImpl = (async () => new Response('no', { status })) as unknown as typeof fetch
      const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
      const res = await gw.getShowcaseEligibility({
        userId: 'perfil-1',
        accountId: 'conta-1',
        lessonId: 'aula-1',
        blockId: 'bloco-1',
        privileged: false,
      })
      expect(res.eligible).toBe(false)
    })
  }

  test('notifyShowcasePublished: POST assinado (HMAC) p/ o webhook do members', async () => {
    let captured: { url: string; init?: RequestInit } | null = null
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      captured = { url: String(url), init }
      return new Response('{"ok":true}', { status: 200 })
    }) as unknown as typeof fetch
    const gw = createMembersHttpGateway({
      baseUrl: 'http://members:3004',
      fetchImpl,
      hmacSecret: 'segredo-de-teste-1234567890',
      now: () => new Date('2026-06-28T00:00:00.000Z'),
    })
    await gw.notifyShowcasePublished({
      userId: 'perfil-1',
      accountId: 'conta-1',
      courseId: 'curso-1',
      audience: 'kids',
    })
    expect(captured).not.toBeNull()
    const { url, init } = captured as unknown as { url: string; init: RequestInit }
    expect(url).toBe('http://members:3004/members/webhooks/showcase')
    expect(init.method).toBe('POST')
    const sentHeaders = init.headers as Record<string, string>
    expect(sentHeaders['x-signature']).toMatch(/^t=\d+,v1=[0-9a-f]+$/)
    expect(sentHeaders['x-delivery-id']).toBeTruthy()
    expect(JSON.parse(String(init.body))).toEqual({
      userId: 'perfil-1',
      accountId: 'conta-1',
      courseId: 'curso-1',
      audience: 'kids',
    })
  })

  test('notifyShowcasePublished: retenta 5xx com o mesmo delivery-id', async () => {
    const deliveryIds: string[] = []
    let calls = 0
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      calls++
      const sentHeaders = init?.headers as Record<string, string>
      deliveryIds.push(sentHeaders['x-delivery-id'] ?? '')
      return new Response('{"ok":true}', { status: calls === 1 ? 502 : 200 })
    }) as unknown as typeof fetch
    const gw = createMembersHttpGateway({
      baseUrl: 'http://members:3004',
      fetchImpl,
      hmacSecret: 'segredo-de-teste-1234567890',
      now: () => new Date('2026-06-28T00:00:00.000Z'),
    })

    await gw.notifyShowcasePublished({
      userId: 'perfil-1',
      accountId: 'conta-1',
      courseId: 'curso-1',
      audience: 'kids',
    })

    expect(calls).toBe(2)
    expect(deliveryIds[0]).toBeTruthy()
    expect(deliveryIds[1]).toBe(deliveryIds[0])
  })

  test('notifyShowcasePublished: sem hmacSecret → no-op (não chama fetch)', async () => {
    let called = false
    const fetchImpl = (async () => {
      called = true
      return new Response('{}', { status: 200 })
    }) as unknown as typeof fetch
    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    await gw.notifyShowcasePublished({
      userId: 'p',
      accountId: 'c',
      courseId: 'curso-1',
      audience: 'kids',
    })
    expect(called).toBe(false)
  })

  test('notifyShowcasePublished: erro de rede NÃO lança (best-effort)', async () => {
    const fetchImpl = (async () => {
      throw new Error('rede caiu')
    }) as unknown as typeof fetch
    const gw = createMembersHttpGateway({
      baseUrl: 'http://members:3004',
      fetchImpl,
      hmacSecret: 'segredo-de-teste-1234567890',
    })
    await expect(
      gw.notifyShowcasePublished({
        userId: 'p',
        accountId: 'c',
        courseId: 'curso-1',
        audience: 'kids',
      }),
    ).resolves.toBe(false)
  })
})
