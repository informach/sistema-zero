import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest, publishStudioRequest } from '../helpers'
import {
  approvedComment,
  type Ctx,
  channelOf,
  createWall,
  json,
  kidHeaders,
  publishFree,
  seedCreatorsMural,
} from '../institution-walls'

/**
 * Um jogo fica em um mural só (lote 17, regras adotadas 63 e 64): o `prepare` diz em que mural o
 * post está, trocar move o MESMO post (link, jogadas, capa e chave do projeto) e deixa para trás
 * os comentários e as reações, e "jogo novo" só no mural de agora.
 */
const LESSON_ID = '11111111-1111-1111-1111-111111111111'
const BLOCK_ID = '22222222-2222-2222-2222-222222222222'
const SNAPSHOT = 'a'.repeat(64)
const SP_MONTH = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
})

type ThreadOut = {
  id: string
  playId: string
  channelId: string
  authorGrade: string | null
  challengeKey: string | null
  status: string
}

describe('um jogo fica em um mural só', () => {
  let ctx: Ctx
  let school: { institutionId: string; slug: string }
  let headers: Record<string, string>
  let profileId: string
  let accountId: string

  beforeEach(async () => {
    ctx = buildApp()
    await seedCreatorsMural(ctx)
    school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    profileId = randomUUID()
    accountId = randomUUID()
    // Neste caso a origem histórica A coincide explicitamente com o responsável da fixture.
    ctx.members.learnerCreatorsByProfile.set(profileId, accountId)
    // A conta tem o plano de R$ 97 (lê e publica no Mural dos Criadores) e a criança, a escola.
    ctx.members.communitiesByUser.set(
      accountId,
      new Set(['estudio-completo', 'mural-dos-criadores', 'clube-dos-criadores']),
    )
    headers = kidHeaders(ctx, profileId, accountId, [
      { i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' },
    ])
  })

  const post = (path: string, h: Record<string, string>, body: unknown) =>
    ctx.app.handle(jsonRequest('POST', path, { headers: h, body }))
  const prepareFree = (spaceSlug: string, extra: Record<string, unknown> = {}) =>
    post('/hub/internal/showcase-thread-studio-standalone/prepare', headers, {
      spaceSlug,
      title: 'Meu jogo livre',
      description: 'Fiz no Estúdio Completo!',
      clientIdempotencyKey: randomUUID(),
      snapshotHash: SNAPSHOT,
      sourceProjectId: 'projeto-1',
      ...extra,
    })
  const move = (playId: string, spaceSlug: string, h = headers) =>
    post('/hub/internal/showcase-move', h, { playId, spaceSlug })
  const listIds = async (channelId: string, h = headers) =>
    (
      await json<{ items: { id: string; authorGrade: string | null }[] }>(
        await ctx.app.handle(
          jsonRequest('GET', `/hub/channels/${channelId}/threads`, { headers: h }),
        ),
      )
    ).items

  async function publishInCreators() {
    const res = await publishFree(ctx, headers, 'mural-dos-criadores', {
      sourceProjectId: 'projeto-1',
    })
    expect(res.status).toBe(200)
    return (await json<{ thread: ThreadOut }>(res)).thread
  }

  test('publicado nos Criadores, preparar no mural da escola devolve existing com o mural dos Criadores', async () => {
    const thread = await publishInCreators()
    const prepared = await prepareFree(school.slug)
    expect(prepared.status).toBe(200)
    const body = await json<{ state: string; playId: string; wall: { slug: string } }>(prepared)
    expect(body).toMatchObject({
      state: 'existing',
      playId: thread.playId,
      wall: { slug: 'mural-dos-criadores' },
    })
    const source = await json<{ thread: { id: string }; wall: { slug: string } }>(
      await post('/hub/internal/showcase-source', headers, {
        kind: 'free',
        spaceSlug: school.slug,
        projectId: 'projeto-1',
      }),
    )
    expect(source).toMatchObject({
      thread: { id: thread.id },
      wall: { slug: 'mural-dos-criadores' },
    })
  })

  test('trocar move o MESMO post: some dos Criadores e aparece na escola com o ano', async () => {
    const thread = await publishInCreators()
    const creators = channelOf(ctx, 'mural-dos-criadores', 'parede')
    const finais = channelOf(ctx, school.slug, 'anos-finais')
    const sourceKeyBefore = ctx.threadRepo.sourceKeys.get(thread.id)
    ctx.threadRepo.threads.find((t) => t.id === thread.id)!.playsCount = 7

    const res = await move(thread.playId, school.slug)
    expect(res.status).toBe(200)
    const moved = await json<{ moved: boolean; thread: ThreadOut; wall: { slug: string } }>(res)
    expect(moved).toMatchObject({ moved: true, wall: { slug: school.slug } })
    expect(moved.thread).toMatchObject({
      id: thread.id,
      playId: thread.playId,
      channelId: finais.id,
      authorGrade: 'ef6',
    })
    // O mesmo registro: as jogadas e a chave do projeto vão junto; o jogo continua jogável.
    expect(ctx.threadRepo.threads.filter((t) => t.playId === thread.playId)).toHaveLength(1)
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)?.playsCount).toBe(7)
    expect(ctx.threadRepo.sourceKeys.get(thread.id)).toBe(sourceKeyBefore)
    expect((await listIds(creators.id)).map((t) => t.id)).not.toContain(thread.id)
    expect(await listIds(finais.id)).toMatchObject([{ id: thread.id, authorGrade: 'ef6' }])
    // O prepare de depois já aponta o mural novo, e trocar de novo para o mesmo é idempotente.
    expect(await json<{ wall: { slug: string } }>(await prepareFree(school.slug))).toMatchObject({
      wall: { slug: school.slug },
    })
    const again = await json<{ moved: boolean }>(await move(thread.playId, school.slug))
    expect(again.moved).toBe(false)
    // Nenhum aviso ao members: o marco já foi da primeira publicação.
    expect(ctx.members.standaloneShowcases).toHaveLength(1)
  })

  test('os comentários ficam escondidos e as reações apagadas, sem aviso para quem comentou', async () => {
    const thread = await publishInCreators()
    const friendProfile = randomUUID()
    const friendAccount = randomUUID()
    ctx.members.communitiesByUser.set(friendAccount, new Set(['mural-dos-criadores']))
    const friend = kidHeaders(ctx, friendProfile, friendAccount, [])
    const commentId = await approvedComment(ctx, friend, thread.id, 'Que demais!')
    for (const path of [
      `/hub/threads/${thread.id}/reactions`,
      `/hub/comments/${commentId}/reactions`,
    ])
      expect((await post(path, friend, { emoji: '👍' })).status).toBe(200)
    expect(ctx.reactionRepo.rows).toHaveLength(2)

    expect((await move(thread.playId, school.slug)).status).toBe(200)
    expect(ctx.threadRepo.comments.find((c) => c.id === commentId)?.status).toBe('hidden')
    expect(ctx.reactionRepo.rows).toHaveLength(0)
    const after = ctx.threadRepo.threads.find((t) => t.id === thread.id)
    expect(after?.commentCount).toBe(0)
    // "Avisos da equipe" de quem comentou continua vazio: ninguém tirou do ar.
    const notices = await json<{ removed: unknown[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/my-moderation', { headers: friend })),
    )
    expect(notices.removed).toEqual([])
    // E o comentário escondido pela troca não volta pelo pedido de revisão (voltaria no mural novo).
    const appeal = await post(`/hub/comments/${commentId}/appeal`, friend, {
      message: 'Quero meu comentário de volta.',
    })
    expect(appeal.status).toBe(409)
    expect((await json<{ error: { code: string } }>(appeal)).error.code).toBe('APPEAL_NOT_ALLOWED')
    expect(ctx.moderationRepo.appeals).toEqual([])
    // Nem um pedido que já estivesse na fila: aceitar é recusado e o comentário fica escondido.
    const space = ctx.repo.spaces.find((s) => s.slug === school.slug)
    const queued = await ctx.moderationRepo.createAppeal({
      targetType: 'comment',
      targetId: commentId,
      spaceId: space?.id ?? '',
      spaceAudience: 'kids',
      authorId: friendProfile,
      authorAccountId: friendAccount,
      authorDisplayName: 'Sofia',
      message: 'Volta?',
      now: new Date(),
    })
    const accept = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${queued?.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'accept' },
      }),
    )
    expect(accept.status).toBe(409)
    expect(ctx.threadRepo.comments.find((c) => c.id === commentId)?.status).toBe('hidden')
  })

  test('o comentário já moderado e devolvido, escondido pela troca, some dos avisos e não tem recurso', async () => {
    const thread = await publishInCreators()
    const friendProfile = randomUUID()
    const friendAccount = randomUUID()
    ctx.members.communitiesByUser.set(friendAccount, new Set(['mural-dos-criadores']))
    const friend = kidHeaders(ctx, friendProfile, friendAccount, [])
    const commentId = await approvedComment(ctx, friend, thread.id, 'Que demais!')
    // A equipe esconde, a criança pede revisão e a equipe aceita: o comentário volta ao ar.
    const hidden = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/comments/${commentId}/hide`, { headers: adminHeaders() }),
    )
    expect(hidden.status).toBe(200)
    expect(
      (await post(`/hub/comments/${commentId}/appeal`, friend, { message: 'Era um elogio.' }))
        .status,
    ).toBe(200)
    const appealId = ctx.moderationRepo.appeals[0]?.id
    const accepted = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${appealId}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'accept' },
      }),
    )
    expect(accepted.status).toBe(200)
    expect(ctx.threadRepo.comments.find((c) => c.id === commentId)?.status).toBe('visible')

    expect((await move(thread.playId, school.slug)).status).toBe(200)
    const notices = await json<{ removed: { targetId: string }[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/my-moderation', { headers: friend })),
    )
    expect(notices.removed.map((r) => r.targetId)).not.toContain(commentId)
  })

  test('post tirado do ar não muda de mural (SHOWCASE_MOVE_NOT_ALLOWED)', async () => {
    const thread = await publishInCreators()
    const hidden = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/hide`, { headers: adminHeaders() }),
    )
    expect(hidden.status).toBe(200)
    const res = await move(thread.playId, school.slug)
    expect(res.status).toBe(409)
    expect((await json<{ error: { code: string; message: string } }>(res)).error).toEqual({
      code: 'SHOWCASE_MOVE_NOT_ALLOWED',
      message: 'Este jogo está fora do ar e não pode mudar de mural agora.',
    })
  })

  test('trocar só o próprio jogo: o de outra criança é 404', async () => {
    const thread = await publishInCreators()
    const other = kidHeaders(ctx, randomUUID(), randomUUID(), [
      { i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' },
    ])
    const res = await move(thread.playId, school.slug, other)
    expect(res.status).toBe(404)
    expect((await json<{ error: { code: string } }>(res)).error.code).toBe('SHOWCASE_NOT_FOUND')
  })

  test('"jogo novo" em outro mural é recusado (SHOWCASE_OTHER_WALL); no mesmo mural vale', async () => {
    await publishInCreators()
    const res = await prepareFree(school.slug, { asNewPost: true })
    expect(res.status).toBe(409)
    expect((await json<{ error: { code: string } }>(res)).error.code).toBe('SHOWCASE_OTHER_WALL')
    const same = await prepareFree('mural-dos-criadores', { asNewPost: true })
    expect(same.status).toBe(200)
    expect((await json<{ state: string }>(same)).state).toBe('reserved')
  })

  test('a aula publicada na escola e preparada nos Criadores devolve existing (e conta para a Jornada)', async () => {
    const publish = await publishStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers,
        body: {
          spaceSlug: school.slug,
          lessonId: LESSON_ID,
          blockId: BLOCK_ID,
          description: 'Um jogo de nave que desvia de asteroides.',
          coverImageUrl: 'https://cdn.example.com/capa.png',
          playId: randomUUID(),
          clientIdempotencyKey: randomUUID(),
        },
      }),
    )
    expect(publish.status).toBe(200)
    const { thread } = await json<{ thread: ThreadOut }>(publish)
    expect(thread.channelId).toBe(channelOf(ctx, school.slug, 'anos-finais').id)
    expect(thread.authorGrade).toBe('ef6')
    // Jornada (seção 6): a mesma notificação `course_showcased`, com o curso.
    expect(ctx.members.showcaseNotifications).toEqual([
      {
        userId: profileId,
        accountId,
        courseId: '90000000-0000-4000-8000-000000000001',
        audience: 'kids',
      },
    ])
    const prepared = await post('/hub/internal/showcase-thread-studio/prepare', headers, {
      spaceSlug: 'mural-dos-criadores',
      lessonId: LESSON_ID,
      blockId: BLOCK_ID,
      description: 'Um jogo de nave que desvia de asteroides.',
      clientIdempotencyKey: randomUUID(),
      snapshotHash: SNAPSHOT,
    })
    expect(await json(prepared)).toMatchObject({
      state: 'existing',
      playId: thread.playId,
      wall: { slug: school.slug },
    })
  })

  test('a tag do desafio do mês cai em silêncio fora do Mural dos Criadores', async () => {
    const month = `m:${SP_MONTH.format(new Date())}`
    const inSchool = await publishFree(ctx, headers, school.slug, { challengeKey: month })
    expect(inSchool.status).toBe(200)
    expect((await json<{ thread: ThreadOut }>(inSchool)).thread.challengeKey).toBeNull()
    expect(ctx.members.challengeNotifications).toHaveLength(0)
    const inCreators = await publishFree(ctx, headers, 'mural-dos-criadores', {
      challengeKey: month,
    })
    expect((await json<{ thread: ThreadOut }>(inCreators)).thread.challengeKey).toBe(month)
  })

  test('trocar para os Criadores tira a tag do desafio do post', async () => {
    const month = `m:${SP_MONTH.format(new Date())}`
    const res = await publishFree(ctx, headers, 'mural-dos-criadores', {
      sourceProjectId: 'projeto-1',
      challengeKey: month,
    })
    const { thread } = await json<{ thread: ThreadOut }>(res)
    expect(thread.challengeKey).toBe(month)
    const moved = await json<{ thread: ThreadOut }>(await move(thread.playId, school.slug))
    expect(moved.thread.challengeKey).toBeNull()
  })

  test('a oficina ao vivo só publica no Mural dos Criadores', async () => {
    ctx.members.liveEligibility = { eligible: true, title: 'Oficina' }
    const live = (spaceSlug: string) =>
      publishFree(ctx, headers, spaceSlug, {
        liveWorkspace: { id: randomUUID(), revision: 1, publicationToken: 'token-da-oficina' },
      })
    expect((await live(school.slug)).status).toBe(403)
    expect((await live('mural-dos-criadores')).status).toBe(200)
  })
})
