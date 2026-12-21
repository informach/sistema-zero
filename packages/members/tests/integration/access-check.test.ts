import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { buildApp, grantAllCourses, grantCommunity, grantLifetime } from '../helpers'

const TOKEN = 'internal-token-16-chars!!'

test('consulta interna de comércio exige token e consumidor Funnel, e usa a conta solicitada', async () => {
  const { app, entitlements } = buildApp({ internalToken: TOKEN })
  const userId = randomUUID()
  grantLifetime(entitlements, { userId, courseRef: 'meu-curso' })
  const request = (headers: Record<string, string>) =>
    app.handle(
      new Request(`http://local/members/internal/commerce/access?userId=${userId}`, { headers }),
    )
  expect((await request({ 'x-consumer-id': 'funnel' })).status).toBe(401)
  expect(
    (await request({ 'x-internal-token': TOKEN, 'x-consumer-id': 'member-shell' })).status,
  ).toBe(403)
  const response = await request({ 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel' })
  expect(response.status).toBe(200)
  expect((await response.json()).items).toHaveLength(1)
})

test('consulta comercial usa direitos ativos da conta, sem bypass de equipe e sem dados pessoais', async () => {
  const { app, entitlements } = buildApp({ internalToken: TOKEN })
  const userId = randomUUID()
  const manual = grantLifetime(entitlements, { userId, courseRef: 'curso-manual' })
  const gift = grantLifetime(entitlements, { userId, courseRef: 'curso-presente' })
  entitlements.seed(
    EntitlementAggregate.restore({ ...gift.toSnapshot(), sourceId: 'scholarship:qa' }),
  )
  grantLifetime(entitlements, {
    userId,
    courseRef: 'expirado',
    now: new Date('2025-01-01'),
    expiresAt: new Date('2025-02-01'),
  })
  grantLifetime(entitlements, { userId: randomUUID(), courseRef: 'outra-conta' })
  const response = await app.handle(
    new Request('http://local/members/commerce/access', {
      headers: {
        'x-internal-token': TOKEN,
        'x-auth-user-id': userId,
        'x-auth-user-role': 'superadmin',
        'x-auth-user-status': 'active',
      },
    }),
  )
  expect(response.status).toBe(200)
  expect((await response.json()).items).toEqual([
    {
      productId: manual.toSnapshot().productId,
      offerId: manual.toSnapshot().offerId,
      subscriptionId: null,
      expiresAt: null,
      // Lote 15: quando a matrícula nasceu (os 7 dias de arrependimento na tela Planos).
      grantedAt: manual.toSnapshot().grantedAt.toISOString(),
      kind: 'manual',
      accessType: 'course',
      courseRef: 'curso-manual',
      // Lote 16: a origem de instituição da matrícula (`null` fora dela).
      origin: null,
    },
    {
      productId: gift.toSnapshot().productId,
      offerId: gift.toSnapshot().offerId,
      subscriptionId: null,
      expiresAt: null,
      grantedAt: gift.toSnapshot().grantedAt.toISOString(),
      kind: 'gift',
      accessType: 'course',
      courseRef: 'curso-presente',
      origin: null,
    },
  ])
  expect(
    (
      await app.handle(
        new Request('http://local/members/commerce/access', {
          headers: { 'x-auth-user-id': userId },
        }),
      )
    ).status,
  ).toBe(401)
})

test('lote 16: a origem de instituição sai no /commerce/access e na interna do funil', async () => {
  const { app, entitlements } = buildApp({ internalToken: TOKEN })
  const userId = randomUUID()
  const base = grantLifetime(entitlements, { userId, courseRef: 'curso-base' })
  const courtesy = grantLifetime(entitlements, { userId, courseRef: 'curso-cortesia' })
  entitlements.seed(
    EntitlementAggregate.restore({
      ...courtesy.toSnapshot(),
      sourceId: `institution:${randomUUID()}:cortesia:${randomUUID()}:2026-06`,
    }),
  )
  const seat = grantLifetime(entitlements, { userId, courseRef: 'curso-vaga' })
  entitlements.seed(
    EntitlementAggregate.restore({
      ...seat.toSnapshot(),
      sourceId: `institution:${randomUUID()}:vaga`,
    }),
  )
  const origins = (items: { courseRef: string; origin: unknown; kind: string }[]) =>
    Object.fromEntries(items.map((i) => [i.courseRef, [i.kind, i.origin]]))
  const expected = {
    'curso-base': ['manual', null],
    'curso-cortesia': ['manual', 'institution-courtesy'],
    'curso-vaga': ['manual', 'institution'],
  }
  const own = await app.handle(
    new Request('http://local/members/commerce/access', {
      headers: {
        'x-internal-token': TOKEN,
        'x-auth-user-id': userId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
      },
    }),
  )
  expect(origins((await own.json()).items)).toEqual(expected)
  const funnel = await app.handle(
    new Request(`http://local/members/internal/commerce/access?userId=${userId}`, {
      headers: { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel' },
    }),
  )
  expect(origins((await funnel.json()).items)).toEqual(expected)
  expect(base.toSnapshot().sourceId).toBe('seed')
})

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('http://local/members/internal/access-check', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

describe('POST /members/internal/access-check', () => {
  test('publicação no Mural usa a base paga atual só para o Estúdio adulto', async () => {
    const now = new Date()
    const userId = randomUUID()
    const familyId = randomUUID()
    let active = true
    let checks = 0
    const { app } = buildApp({
      internalToken: TOKEN,
      now,
      internalFamily: {
        authority: {
          async adultCommunityScope(accountId) {
            checks++
            return {
              op: 'adult_community_scope',
              accountId,
              familyIds: accountId === userId ? [familyId] : [],
              checkedAt: now.toISOString(),
              validUntil: new Date(now.getTime() + 1000).toISOString(),
            }
          },
        },
        reader: {
          async read(window, work) {
            window.assertCurrent()
            return work({
              access: {
                executeQualified: async () => {
                  throw new Error('consulta inesperada')
                },
              },
              controls: {
                forChild: async () => {
                  throw new Error('perfil inesperado')
                },
              },
              async adultCommunityUntil(ids) {
                expect(ids).toEqual([familyId])
                return active ? now.getTime() + 60000 : null
              },
            })
          },
        },
      },
    })
    const studio = 'adult-estudio-completo'
    const check = async (courseRefs: string[], profileId?: string, account = userId) => {
      const res = await app.handle(
        post({ userId: account, courseRefs, profileId }, { 'x-internal-token': TOKEN }),
      )
      expect(res.status).toBe(200)
      return (await res.json()).communities
    }
    expect(await check(['estudio-completo'])).toEqual([])
    expect(await check([studio], randomUUID())).toEqual([])
    expect(await check(['adult-pinta'])).toEqual([])
    expect(checks).toBe(0)
    expect(await check([studio, 'adult-clube-dos-criadores'])).toEqual([studio])
    expect(await check([studio], undefined, randomUUID())).toEqual([])
    active = false
    expect(await check([studio])).toEqual([])
  })

  test('devolve grants específicos + hasMaster', async () => {
    const { app, entitlements } = buildApp({ internalToken: TOKEN })
    const userId = randomUUID()
    grantLifetime(entitlements, { userId, courseRef: 'curso-a' })
    grantAllCourses(entitlements, { userId })

    const res = await app.handle(
      post({ userId, courseRefs: ['curso-a', 'curso-b'] }, { 'x-internal-token': TOKEN }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { grants: string[]; hasMaster: boolean }
    expect(body.grants).toEqual(['curso-a'])
    expect(body.hasMaster).toBe(true)
  })

  test('sem matrícula → grants vazio, sem master', async () => {
    const { app } = buildApp({ internalToken: TOKEN })
    const res = await app.handle(
      post({ userId: randomUUID(), courseRefs: ['curso-a'] }, { 'x-internal-token': TOKEN }),
    )
    const body = (await res.json()) as { grants: string[]; hasMaster: boolean }
    expect(body.grants).toEqual([])
    expect(body.hasMaster).toBe(false)
  })

  test('sem x-internal-token quando exigido → 401', async () => {
    const { app } = buildApp({ internalToken: TOKEN })
    const res = await app.handle(post({ userId: randomUUID(), courseRefs: [] }))
    expect(res.status).toBe(401)
  })

  test('acesso de COMUNIDADE: devolve `communities`; não vira grant de curso', async () => {
    const { app, entitlements } = buildApp({ internalToken: TOKEN })
    const userId = randomUUID()
    // A chave da comunidade COLIDE de propósito com um slug de curso pedido:
    // o entitlement `community` NÃO pode virar grant de curso (separação por accessType).
    grantCommunity(entitlements, { userId, communityKey: 'curso-a' })

    const res = await app.handle(
      post({ userId, courseRefs: ['curso-a'] }, { 'x-internal-token': TOKEN }),
    )
    const body = (await res.json()) as {
      grants: string[]
      hasMaster: boolean
      communities: string[]
    }
    expect(body.communities).toEqual(['curso-a'])
    expect(body.grants).toEqual([]) // comunidade não libera o curso homônimo
    expect(body.hasMaster).toBe(false)
  })

  test('curso e comunidade coexistem sem se misturar', async () => {
    const { app, entitlements } = buildApp({ internalToken: TOKEN })
    const userId = randomUUID()
    grantLifetime(entitlements, { userId, courseRef: 'curso-a' })
    grantCommunity(entitlements, { userId, communityKey: 'vip' })

    const res = await app.handle(
      post({ userId, courseRefs: ['curso-a', 'curso-b'] }, { 'x-internal-token': TOKEN }),
    )
    const body = (await res.json()) as { grants: string[]; communities: string[] }
    expect(body.grants).toEqual(['curso-a'])
    expect(body.communities).toEqual(['vip'])
  })
})

describe('lote 17: a chave dos pais do Clube no access-check', () => {
  test('com profileId, o clube reflete a chave do perfil (sem linha = true)', async () => {
    const { app, parentControlsRepo } = buildApp({ internalToken: TOKEN })
    const accountId = randomUUID()
    const semLinha = randomUUID()
    const desligado = randomUUID()
    const ligado = randomUUID()
    const now = new Date()
    await parentControlsRepo.save(desligado, { clube: false }, accountId, now)
    await parentControlsRepo.save(ligado, { clube: true }, accountId, now)
    const clubeOf = async (profileId: string) => {
      const res = await app.handle(
        post(
          { userId: accountId, courseRefs: ['clube-dos-criadores'], profileId },
          { 'x-internal-token': TOKEN },
        ),
      )
      expect(res.status).toBe(200)
      return ((await res.json()) as { clube?: boolean }).clube
    }
    expect(await clubeOf(semLinha)).toBe(true)
    expect(await clubeOf(desligado)).toBe(false)
    expect(await clubeOf(ligado)).toBe(true)
  })

  test('sem profileId, a resposta é a de antes (sem o campo clube)', async () => {
    const { app, entitlements, parentControlsRepo } = buildApp({ internalToken: TOKEN })
    const accountId = randomUUID()
    grantCommunity(entitlements, { userId: accountId, communityKey: 'clube-dos-criadores' })
    await parentControlsRepo.save(accountId, { clube: false }, accountId, new Date())
    const res = await app.handle(
      post({ userId: accountId, courseRefs: [] }, { 'x-internal-token': TOKEN }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect('clube' in body).toBe(false)
    expect(Object.keys(body).sort()).toEqual(
      ['communities', 'familyTier', 'fullPlan', 'grants', 'hasMaster', 'hasMasterKids'].sort(),
    )
    expect(body.communities).toEqual(['clube-dos-criadores'])
  })

  test('campo desconhecido no corpo não quebra a consulta', async () => {
    const { app } = buildApp({ internalToken: TOKEN })
    const res = await app.handle(
      post(
        {
          userId: randomUUID(),
          courseRefs: ['clube-dos-criadores'],
          profileId: randomUUID(),
          outraCoisa: 1,
        },
        { 'x-internal-token': TOKEN },
      ),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { clube?: boolean }).clube).toBe(true)
  })

  test('profileId que não é uuid: 4xx, nunca a resposta sem a chave', async () => {
    const { app } = buildApp({ internalToken: TOKEN })
    const res = await app.handle(
      post(
        { userId: randomUUID(), courseRefs: [], profileId: 'nao-e-uuid' },
        { 'x-internal-token': TOKEN },
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
  })

  test('falha ao ler as chaves sobe como 5xx (o hub fecha), nunca vira true', async () => {
    const { app, parentControlsRepo } = buildApp({ internalToken: TOKEN })
    parentControlsRepo.failReads = true
    const res = await app.handle(
      post(
        { userId: randomUUID(), courseRefs: ['clube-dos-criadores'], profileId: randomUUID() },
        { 'x-internal-token': TOKEN },
      ),
    )
    expect(res.status).toBeGreaterThanOrEqual(500)
  })

  test('revisão do C4: sem a ref do Clube, a posse simples do perfil não lê nem depende da chave', async () => {
    const { app, entitlements, parentControlsRepo } = buildApp({ internalToken: TOKEN })
    const accountId = randomUUID()
    grantCommunity(entitlements, { userId: accountId, communityKey: 'estudio-completo' })
    parentControlsRepo.failReads = true
    const res = await app.handle(
      post(
        { userId: accountId, courseRefs: ['estudio-completo'], profileId: randomUUID() },
        { 'x-internal-token': TOKEN },
      ),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body.communities).toEqual(['estudio-completo'])
    expect('clube' in body).toBe(false)
  })
})
