import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { createMembersHttpGateway } from '../../src/infrastructure/gateways/members-http.gateway'

/**
 * Cobre o mapeamento de FIO members→hub que o fake não exercita: o members responde
 * `{ grants, hasMaster }` e o gateway converte para o `{ granted, hasMaster }` da porta.
 * Erro de fio aqui derrubaria silenciosamente todo o acesso `course_gated`.
 */
describe('members-http.gateway', () => {
  test('lote FA: o estado de criador adulto aceita as ferramentas da faixa Realizador', async () => {
    const userId = randomUUID()
    let body: unknown = {
      audience: 'adult',
      capabilities: ['studio', 'pinta', 'pinta-complete', 'molda', 'ai', 'pensa', 'pro'],
      identity: { publicEnabled: true },
    }
    const fetchImpl = (async (url: string) => {
      expect(String(url)).toBe(
        `http://members:3004/members/internal/adult-creator-state?userId=${userId}`,
      )
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch
    const gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    expect(await gw.getAdultCreatorState!(userId)).toEqual({
      capabilities: ['studio', 'pinta', 'pinta-complete', 'molda', 'ai', 'pensa', 'pro'],
      publicEnabled: true,
    })
    // O objeto da identidade é estrito: o Members manda só a escolha de aparecer.
    body = {
      audience: 'adult',
      capabilities: ['studio'],
      identity: { displayName: 'Ana', publicEnabled: true },
    }
    await expect(gw.getAdultCreatorState!(userId)).rejects.toThrow(
      'Contrato do estado de criador adulto inválido',
    )
    // Capacidade fora do vocabulário: o contrato recusa (falha fechada, sem publicar).
    body = { audience: 'adult', capabilities: ['tudo'], identity: { publicEnabled: true } }
    await expect(gw.getAdultCreatorState!(userId)).rejects.toThrow(
      'Contrato do estado de criador adulto inválido',
    )
  })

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

  function showcaseFixture() {
    const userId = randomUUID(),
      accountId = randomUUID(),
      sessionId = randomUUID(),
      actor: LearningDeliveryActor = {
        kind: 'learner_profile',
        actor: { userId: accountId, profileId: userId, sessionId },
        sessionExpiresAt: new Date(Date.now() + 3600_000).toISOString(),
      }
    return {
      userId,
      accountId,
      actor,
      lessonId: randomUUID(),
      blockId: randomUUID(),
      privileged: false,
    }
  }
  const eligibility = {
    eligible: true,
    title: 'Meu jogo',
    summary: 'Resumo',
    defaultCoverUrl: null,
    chain: null,
    courseId: randomUUID(),
    audience: 'kids',
  }
  function sourceOf(input: ReturnType<typeof showcaseFixture>) {
    const checkedAt = new Date().toISOString()
    return {
      request: { actor: input.actor, lessonId: input.lessonId, blockId: input.blockId },
      identity: {
        kind: 'learner_profile',
        profileId: input.userId,
        creatorAccountSnapshotId: randomUUID(),
      },
      learnerProfileCreatedAt: '2026-01-01T00:00:00.000000Z',
      checkedAt,
      validUntil: new Date(Date.parse(checkedAt) + 2_000).toISOString(),
      payload: eligibility,
    }
  }
  test('getShowcaseEligibility usa POST com ator original e SID, sem autoridade pelo privileged', async () => {
    const input = showcaseFixture(),
      bodies: unknown[] = [],
      fetchImpl = Object.assign(
        async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
          expect(String(url)).toBe('http://members:3004/members/internal/showcase-eligibility')
          expect(init?.method).toBe('POST')
          expect(new Headers(init?.headers).get('content-type')).toBe('application/json')
          const body = JSON.parse(String(init?.body))
          bodies.push(body)
          expect(body).toEqual({
            actor: input.actor,
            lessonId: input.lessonId,
            blockId: input.blockId,
          })
          return Response.json(sourceOf(input))
        },
        { preconnect() {} },
      ),
      gw = createMembersHttpGateway({ baseUrl: 'http://members:3004', fetchImpl })
    expect(await gw.getShowcaseEligibility({ ...input, privileged: true })).toMatchObject({
      ...eligibility,
      authority: { source: { request: { actor: input.actor } } },
    })
    expect(await gw.getShowcaseEligibility(input)).toMatchObject(eligibility)
    expect(bodies).toHaveLength(2)
  })
  test('showcase recusa sessão ausente, vencida ou de outro autor antes do RPC', async () => {
    const input = showcaseFixture()
    let calls = 0
    const gw = createMembersHttpGateway({
      baseUrl: 'http://members:3004',
      fetchImpl: Object.assign(
        async () => {
          calls++
          return Response.json(eligibility)
        },
        { preconnect() {} },
      ),
    })
    for (const invalid of [
      { ...input, actor: undefined },
      { ...input, userId: randomUUID() },
      { ...input, accountId: randomUUID() },
      {
        ...input,
        actor: { ...input.actor, sessionExpiresAt: new Date(Date.now() - 1000).toISOString() },
      },
    ]) {
      const error = await gw.getShowcaseEligibility(invalid).then(
        () => null,
        (error: unknown) => error,
      )
      expect(error).toBeInstanceOf(Error)
    }
    expect(calls).toBe(0)
  })
  for (const status of [403, 404, 500]) {
    test(`showcase: resposta ${status} não libera publicação`, async () => {
      let calls = 0
      const gw = createMembersHttpGateway({
        baseUrl: 'http://members:3004',
        fetchImpl: Object.assign(
          async () => {
            calls++
            return new Response('no', { status })
          },
          { preconnect() {} },
        ),
      })
      const result = await gw.getShowcaseEligibility(showcaseFixture()).then(
        (value) => value,
        (error: unknown) => error,
      )
      if (status === 500) expect(result).toBeInstanceOf(Error)
      else expect(result).toMatchObject({ eligible: false })
      expect(calls).toBe(1)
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
