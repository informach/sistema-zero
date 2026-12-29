import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessConfig } from '../../src/domain/access/access-config'
import { buildApp, jsonRequest, publishStudioRequest, studentHeaders } from '../helpers'
import {
  createWall,
  expectAuthorityUnavailable,
  kid,
  publishFree,
  seedCreatorsMural,
} from '../institution-walls'

/**
 * Degrau da família (29/11/2026, Famílias e Escolas, lote 12): a conta com APENAS matrículas da
 * instituição e/ou do plano pelo código (`fullPlan: false` no access-check do members) não publica
 * no Mural dos Criadores, por nenhuma das três rotas de vitrine Kids. A equipe passa; sem o campo
 * (members anterior) nada fecha.
 */
const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }
const INTERNAL = 'showcase-tier-internal-token-01'
const LESSON_ID = '11111111-1111-1111-1111-111111111111'
const BLOCK_ID = '22222222-2222-2222-2222-222222222222'

async function seedMural(ctx: ReturnType<typeof buildApp>) {
  const space = await ctx.repo.createSpace({
    slug: 'mural-dos-criadores',
    name: 'Mural dos Criadores',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: PUBLIC,
    requiresApproval: true,
    teaserWhenLocked: true,
    status: 'active',
  })
  await ctx.repo.createChannel(space.id, {
    slug: 'parede',
    name: 'Parede',
    topic: null,
    accessConfig: null,
    postingPolicy: 'staff_only',
    requiresApproval: null,
    status: 'active',
  })
}

describe('Mural dos Criadores e o degrau da família (lote 12)', () => {
  let ctx: ReturnType<typeof buildApp>
  beforeEach(async () => {
    ctx = buildApp({ fixturePersonalBand: 'construtor', internalToken: INTERNAL })
    await seedMural(ctx)
  })

  const child = (id: string, extra: Record<string, string> = {}) => {
    ctx.members.publicIdentities.set(id, { publicNickname: 'Sofia', publicProfileEnabled: false })
    return studentHeaders(id, {
      'x-internal-token': INTERNAL,
      'x-auth-kids-context': 'student',
      'x-auth-account-id': id,
      'x-auth-profile-name': 'Sofia',
      ...extra,
    })
  }

  const publishLesson = (headers: Record<string, string>) =>
    ctx.app.handle(
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers,
        body: {
          spaceSlug: 'mural-dos-criadores',
          lessonId: LESSON_ID,
          blockId: BLOCK_ID,
          coverImageUrl: 'https://cdn.example.com/capa.png',
        },
      }),
    )

  const publishStudio = (headers: Record<string, string>) =>
    publishStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers,
        body: {
          spaceSlug: 'mural-dos-criadores',
          lessonId: LESSON_ID,
          blockId: BLOCK_ID,
          description: 'Um jogo de nave que desvia de asteroides.',
          coverImageUrl: 'https://cdn.example.com/capa.png',
          playId: randomUUID(),
          clientIdempotencyKey: randomUUID(),
        },
      }),
    )

  const publishStandalone = (headers: Record<string, string>) =>
    publishStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio-standalone', {
        headers,
        body: {
          spaceSlug: 'mural-dos-criadores',
          title: 'Meu jogo livre',
          description: 'Fiz no Estúdio Completo!',
          coverImageUrl: 'https://cdn.example.com/capa.png',
          playId: randomUUID(),
          clientIdempotencyKey: randomUUID(),
        },
      }),
    )

  test('aula concluída: a conta sem o degrau completo não publica; o perfil herda a conta', async () => {
    const accountId = randomUUID()
    const profileId = randomUUID()
    ctx.members.mastersKids.add(accountId)
    ctx.members.withoutFullPlan.add(accountId)
    const headers = child(profileId, { 'x-auth-account-id': accountId })

    const blocked = await publishLesson(headers)
    expect(blocked.status).toBe(403)
    expect(ctx.members.showcaseNotifications).toHaveLength(0)

    // A família assinou o plano de R$ 97 (outra matrícula): o degrau volta a ser completo.
    ctx.members.withoutFullPlan.delete(accountId)
    expect((await publishLesson(headers)).status).toBe(200)
  })

  test('Estúdio com aula (kid-driven): sem o degrau completo não publica', async () => {
    const accountId = randomUUID()
    ctx.members.withoutFullPlan.add(accountId)
    expect((await publishStudio(child(accountId))).status).toBe(403)
    ctx.members.withoutFullPlan.delete(accountId)
    expect((await publishStudio(child(accountId))).status).toBe(200)
  })

  test('Estúdio livre: o Estúdio do plano pelo código não abre o Mural', async () => {
    const accountId = randomUUID()
    ctx.members.communitiesByUser.set(accountId, new Set(['estudio-completo']))
    ctx.members.withoutFullPlan.add(accountId)
    expect((await publishStandalone(child(accountId))).status).toBe(403)
    ctx.members.withoutFullPlan.delete(accountId)
    expect((await publishStandalone(child(accountId))).status).toBe(200)
  })

  test('a equipe não publica aula como aluno; a publicação livre de ensaio permanece própria', async () => {
    const staffId = randomUUID()
    ctx.members.withoutFullPlan.add(staffId)
    const headers = child(staffId, { 'x-auth-user-role': 'staff' })
    expect((await publishLesson(headers)).status).toBe(403)
    expect((await publishStudio(headers)).status).toBe(403)
    expect((await publishStandalone(headers)).status).toBe(200)
  })

  test('sem o campo (members anterior) nada fecha', async () => {
    const accountId = randomUUID()
    const original = ctx.members.checkAccess.bind(ctx.members)
    ctx.members.checkAccess = async (userId, courseRefs, communityRefs) => {
      const { fullPlan: _ignored, ...rest } = await original(userId, courseRefs, communityRefs)
      return rest
    }
    ctx.members.withoutFullPlan.add(accountId)
    expect((await publishLesson(child(accountId))).status).toBe(200)
  })
})

describe('o degrau da família e o mural da escola (lote 17, mural contido)', () => {
  test('só com o plano pelo código: não publica em mural nenhum (a escola contida, os Criadores fora do plano)', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    await seedCreatorsMural(ctx)
    const school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    const child = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef7' }])
    ctx.members.withoutFullPlan.add(child.accountId)
    ctx.members.familyTiers.set(child.accountId, 'plano-pelo-codigo')

    // O mural da escola era o único destino desta criança; contido, recusa com o erro documentado.
    await expectAuthorityUnavailable(await publishFree(ctx, child.headers, school.slug))
    const blocked = await publishFree(ctx, child.headers, 'mural-dos-criadores')
    expect(blocked.status).toBe(403)
    expect(((await blocked.json()) as { error: { code: string; message: string } }).error).toEqual({
      code: 'POSTING_NOT_ALLOWED',
      message: 'Publicar no Mural dos Criadores não está disponível no acesso desta conta',
    })
    expect(ctx.threadRepo.threads).toHaveLength(0)

    // O menu da criança: o Mural dos Criadores fica "not-in-plan" e não há mural onde publicar.
    const walls = await ctx.app.handle(
      jsonRequest('GET', '/hub/my-walls', { headers: child.headers }),
    )
    expect(await walls.json()).toEqual({
      creators: 'not-in-plan',
      walls: [],
      defaultWall: null,
    })
  })

  test('quem tem o degrau publica nos Criadores como antes (e ele é o único mural e o padrão do Compartilhar)', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    await seedCreatorsMural(ctx)
    const school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    const child = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef7' }])
    ctx.members.communitiesByUser.set(
      child.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    expect((await publishFree(ctx, child.headers, 'mural-dos-criadores')).status).toBe(200)
    await expectAuthorityUnavailable(await publishFree(ctx, child.headers, school.slug))
    expect(ctx.threadRepo.threads).toHaveLength(1)
    const walls = await ctx.app.handle(
      jsonRequest('GET', '/hub/my-walls', { headers: child.headers }),
    )
    expect(await walls.json()).toEqual({
      creators: 'open',
      walls: [
        {
          slug: 'mural-dos-criadores',
          kind: 'criadores',
          institution: null,
          segment: null,
          canPublish: true,
          paused: false,
        },
      ],
      defaultWall: 'mural-dos-criadores',
    })
  })

  test('um espaço Kids curado sem a marca do mural é recusado', async () => {
    const ctx = buildApp({ fixturePersonalBand: 'construtor' })
    const space = await ctx.repo.createSpace({
      slug: 'vitrine-curada',
      name: 'Vitrine curada',
      description: null,
      iconUrl: null,
      audience: 'kids',
      accessConfig: PUBLIC,
      requiresApproval: true,
      teaserWhenLocked: false,
      status: 'active',
    })
    await ctx.repo.createChannel(space.id, {
      slug: 'parede',
      name: 'Parede',
      topic: null,
      accessConfig: null,
      postingPolicy: 'staff_only',
      requiresApproval: null,
      status: 'active',
    })
    const child = kid(ctx, () => [])
    const res = await publishFree(ctx, child.headers, 'vitrine-curada')
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: { message: string } }).error.message).toBe(
      'Destino não é uma parede de vitrine',
    )
  })
})
