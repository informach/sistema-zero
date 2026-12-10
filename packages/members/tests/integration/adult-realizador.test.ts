import { expect, test } from 'bun:test'
import { CREATOR_CAPABILITIES } from '@sistemazero/core/creator-tools'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

/**
 * Lote FA (07/12/2026): o adulto é da faixa Realizador. A Jornada adulta (etapas, posto, currículo)
 * saiu do servidor: as ferramentas vêm do `ToolAccessService` e a licença do produto continua
 * valendo.
 */
const userId = '00000002-1111-4111-8111-111111111111'
const accountId = '22222222-2222-4222-8222-222222222222'
type Context = ReturnType<typeof buildApp>
function request(
  ctx: Context,
  path: string,
  method = 'GET',
  body?: unknown,
  extra: Record<string, string> = {},
) {
  return ctx.app.handle(
    new Request(`http://localhost/members${path}`, {
      method,
      headers: {
        'x-auth-user-id': userId,
        'x-auth-user-status': 'active',
        'x-auth-user-role': 'customer',
        'content-type': 'application/json',
        ...extra,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )
}

test('as rotas da Jornada adulta saíram (leitura do aluno e configuração do Admin)', async () => {
  const ctx = buildApp()
  expect((await request(ctx, '/journey/adult')).status).toBe(404)
  const admin = { 'x-auth-user-role': 'admin' }
  expect((await request(ctx, '/admin/journey/adult', 'GET', undefined, admin)).status).toBe(404)
  expect(
    (
      await request(
        ctx,
        '/admin/journey/adult',
        'PUT',
        { expectedVersion: 0, policy: { schemaVersion: 1, stages: [] } },
        admin,
      )
    ).status,
  ).toBe(404)
})

test('o "meu progresso" do adulto não tem posto nem etapa: a faixa Realizador vem nas ferramentas', async () => {
  const ctx = buildApp()
  const course = seedSampleCourse(ctx.courses)
  ctx.gamification.events.push({
    userId,
    audience: 'adult',
    sourceType: 'course_complete',
    sourceId: course.courseId,
    amount: 0,
    createdAt: new Date(),
  })
  const response = await request(ctx, '/gamification/me?audience=adult')
  expect(response.status).toBe(200)
  const me = (await response.json()) as Record<string, unknown> & {
    tools: { band: string; capabilities: string[] }
  }
  expect(me).not.toHaveProperty('level')
  expect('journey' in me).toBe(false)
  expect(me.tools.band).toBe('realizador')
  expect(me.tools.capabilities).toEqual([...CREATOR_CAPABILITIES])
})

test('a licença adulta basta para criar: a ferramenta vem da faixa Realizador', async () => {
  const ctx = buildApp()
  const body = {
    name: 'Jogo',
    kind: 'classic',
    formatVersion: 2,
    itemUpdatedAt: '2026-10-18T12:00:00Z',
    bytes: 100,
  }
  const upload = () =>
    request(ctx, '/creations/studio/meu-jogo/upload?audience=adult', 'POST', body)
  expect((await upload()).status).toBe(403)
  grantLifetime(ctx.entitlements, { userId, courseRef: 'adult-estudio-completo' })
  expect((await upload()).status).toBe(200)
})

test('missões adultas exigem mostra acessível; concluídas continuam resgatáveis', async () => {
  const ctx = buildApp()
  grantLifetime(ctx.entitlements, { userId, courseRef: 'adult-estudio-completo' })
  const read = async () =>
    (await (await request(ctx, '/gamification/missions/me?audience=adult')).json()) as {
      audience: string
      monthly: { slug: string; goalType: string; completed: boolean }[]
    }
  const visible = await read()
  expect(visible.audience).toBe('adult')
  expect(visible.monthly.some((m) => m.goalType === 'studio_published')).toBe(true)
  ctx.adultCommunityAvailability.value = false
  expect((await read()).monthly.some((m) => m.goalType === 'studio_published')).toBe(false)
  expect(
    (await request(ctx, '/gamification/missions/monthly-lancar-2/claim?audience=adult', 'POST'))
      .status,
  ).toBe(404)
  for (let i = 0; i < 2; i++)
    ctx.gamification.events.push({
      userId,
      audience: 'adult',
      sourceType: 'studio_published',
      sourceId: crypto.randomUUID(),
      amount: 0,
      createdAt: new Date('2026-06-02T12:00:00Z'),
    })
  expect((await read()).monthly.find((m) => m.slug === 'monthly-lancar-2')?.completed).toBe(true)
  expect(
    (await request(ctx, '/gamification/missions/monthly-lancar-2/claim?audience=adult', 'POST'))
      .status,
  ).toBe(200)
})

test('remix adulto não aceita jogo Kids nem gera marco cruzado', async () => {
  const ctx = buildApp()
  grantLifetime(ctx.entitlements, { userId, courseRef: 'adult-estudio-completo' })
  const playId = crypto.randomUUID()
  ctx.hubPlays.set(playId, { visible: true, authorId: accountId })
  const remix = () => request(ctx, '/gamification/remix?audience=adult', 'POST', { playId })
  expect((await remix()).status).toBe(404)
  expect(ctx.gamification.events.some((e) => e.sourceType === 'studio_remix')).toBe(false)
  ctx.hubPlays.set(playId, { visible: true, authorId: accountId, audience: 'adult' })
  expect((await remix()).status).toBe(200)
  expect(
    ctx.gamification.events.filter((e) => e.sourceType === 'studio_remix').map((e) => e.audience),
  ).toEqual(['adult'])
})

test('IA adulta exige a licença própria (a ferramenta vem do Realizador); perfil infantil não pode consumi-la', async () => {
  const ctx = buildApp()
  const consume = () =>
    request(ctx, '/ai-usage/consume?audience=adult', 'POST', { feature: 'studio-describe' })
  expect((await consume()).status).toBe(403)
  expect((await request(ctx, '/ai-usage/me?audience=adult')).status).toBe(200)
  expect(
    (
      await request(ctx, '/adult/pensa/projects', 'POST', {
        requestId: crypto.randomUUID(),
        message: 'Quero criar um jogo de corrida',
      })
    ).status,
  ).toBe(403)
  grantLifetime(ctx.entitlements, { userId, courseRef: 'estudio-completo' })
  expect((await consume()).status).toBe(403)
  grantLifetime(ctx.entitlements, { userId, courseRef: 'adult-estudio-completo' })
  expect((await consume()).status).toBe(200)
  expect(
    (
      await request(
        ctx,
        '/ai-usage/consume?audience=adult',
        'POST',
        { feature: 'studio-describe' },
        { 'x-auth-kids-context': 'student' },
      )
    ).status,
  ).toBe(403)
  expect(
    (
      await request(ctx, '/adult/pensa/projects', 'GET', undefined, {
        'x-auth-account-id': accountId,
      })
    ).status,
  ).toBe(403)
})

test('Kids parental sessions cannot select adult identity through query or adult endpoints', async () => {
  const ctx = buildApp()
  const parent = { 'x-auth-kids-context': 'parent' }
  for (const path of [
    '/adult/profile',
    '/adult/help/collections',
    '/creations/studio?audience=adult',
    '/gamification/me?audience=adult',
  ]) {
    expect((await request(ctx, path, 'GET', undefined, parent)).status).toBe(403)
  }
})

test('identidades públicas adultas: nome e foto de quem mostra o perfil, sem etapa', async () => {
  const ctx = buildApp()
  const other = crypto.randomUUID()
  const privateOne = crypto.randomUUID()
  for (const [id, publicEnabled] of [
    [other, true],
    [privateOne, false],
  ] as const) {
    const saved = await ctx.app.handle(
      new Request('http://localhost/members/adult/profile', {
        method: 'PUT',
        headers: { 'x-auth-user-id': id, 'content-type': 'application/json' },
        body: JSON.stringify({ displayName: 'Rita', publicEnabled, voiceEnabled: false }),
      }),
    )
    expect(saved.status).toBe(200)
  }
  await ctx.avatar.setPhotoUrl(other, other, 'adult', 'https://cdn.exemplo/rita.png', new Date())
  await ctx.avatar.setPhotoUrl(
    privateOne,
    privateOne,
    'adult',
    'https://cdn.exemplo/p.png',
    new Date(),
  )
  const response = await request(
    ctx,
    `/adult/profiles/public-identities?ids=${other},${privateOne}`,
  )
  expect(await response.json()).toEqual({
    identities: [
      {
        userId: other,
        // Sem fonte Auth de apelidos, o nome legado privado nunca vira identidade pública.
        nickname: null,
        photoUrl: 'https://cdn.exemplo/rita.png',
      },
    ],
  })
})

test('estado de criador adulto (S2S do Hub): as ferramentas do Realizador e só a escolha de aparecer', async () => {
  const token = 'token-interno'
  const ctx = buildApp({ internalToken: token })
  const state = (headers: Record<string, string>) =>
    ctx.app.handle(
      new Request(`http://localhost/members/internal/adult-creator-state?userId=${userId}`, {
        headers,
      }),
    )
  expect((await state({})).status).toBe(401)
  const response = await state({ 'x-internal-token': token })
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    audience: 'adult',
    capabilities: [...CREATOR_CAPABILITIES],
    identity: { publicEnabled: false },
  })
})

test('no adulto, a foto em lote sai só a da própria pessoa (a dos outros vem pela identidade pública)', async () => {
  const ctx = buildApp()
  const other = crypto.randomUUID()
  await ctx.avatar.setPhotoUrl(userId, userId, 'adult', 'https://cdn.exemplo/eu.png', new Date())
  await ctx.avatar.setPhotoUrl(other, other, 'adult', 'https://cdn.exemplo/outro.png', new Date())
  const adult = await request(ctx, `/avatars?ids=${userId},${other}&audience=adult`)
  expect(adult.status).toBe(200)
  const body = (await adult.json()) as { avatars: Record<string, { photoUrl: string | null }> }
  expect(Object.keys(body.avatars)).toEqual([userId])
  expect(body.avatars[userId]?.photoUrl).toBe('https://cdn.exemplo/eu.png')
})

test('a política editada da faixa Realizador vale para o adulto, e o que ele já ganhou nunca sai', async () => {
  const ctx = buildApp()
  grantLifetime(ctx.entitlements, { userId, courseRef: 'adult-estudio-completo' })
  const consume = () =>
    request(ctx, '/ai-usage/consume?audience=adult', 'POST', { feature: 'studio-describe' })
  expect((await consume()).status).toBe(200)
  // A equipe tira a IA do Realizador: o adulto com licença perde a porta.
  ctx.toolPolicy.set(
    'realizador',
    CREATOR_CAPABILITIES.filter((capability) => capability !== 'ai'),
  )
  expect((await consume()).status).toBe(403)
  const me = async () =>
    (
      (await (await request(ctx, '/gamification/me?audience=adult')).json()) as {
        tools: { capabilities: string[] }
      }
    ).tools.capabilities
  expect((await me()).includes('ai')).toBe(false)
  // Quem já tinha ganho a IA (adult_journey_grants) continua com ela.
  ctx.adultGranted.set(userId, ['ai'])
  expect((await consume()).status).toBe(200)
  expect((await me()).includes('ai')).toBe(true)
})
