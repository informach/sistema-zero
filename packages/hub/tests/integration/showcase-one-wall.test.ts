import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest, publishStudioRequest } from '../helpers'
import {
  approvedComment,
  type Ctx,
  channelOf,
  createWall,
  expectAuthorityUnavailable,
  json,
  kidHeaders,
  publishFree,
  seedCreatorsMural,
  wallSnapshot,
} from '../institution-walls'

/**
 * Um jogo fica em um mural só (lote 17, regras adotadas 63 e 64): o `prepare` diz em que mural o
 * post está, trocar move o MESMO post (link, jogadas, capa e chave do projeto) e deixa para trás
 * os comentários e as reações, e "jogo novo" só no mural de agora.
 *
 * ⚠️ O mural da instituição está CONTIDO: publicar, preparar ou trocar PARA ele é recusado (503,
 * `HUB_INSTITUTION_AUTHORITY_UNAVAILABLE`) sem efeito nenhum. A regra de um mural só continua
 * provada no Mural dos Criadores e no único sentido de troca que resta: o jogo que já estava num
 * mural de instituição antes da contenção (fixture `alreadyInSchool`) sai de lá para os Criadores,
 * porque a troca nunca exigiu acesso ao mural de origem.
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

  async function publishInCreators(extra: Record<string, unknown> = {}) {
    const res = await publishFree(ctx, headers, 'mural-dos-criadores', {
      sourceProjectId: 'projeto-1',
      ...extra,
    })
    expect(res.status).toBe(200)
    return (await json<{ thread: ThreadOut }>(res)).thread
  }

  /**
   * Fixture: o jogo já estava no canal do 6º ano do mural da escola antes da contenção (a API não
   * leva mais nenhum post para lá). Mexe direto no registro guardado, como a linha antiga do banco.
   */
  function alreadyInSchool(threadId: string) {
    const stored = ctx.threadRepo.threads.find((t) => t.id === threadId)
    if (!stored) throw new Error('fixture: post ausente')
    stored.channelId = channelOf(ctx, school.slug, 'anos-finais').id
    stored.authorGrade = 'ef6'
    return stored
  }

  test('publicado nos Criadores: preparar no mural da escola é recusado; nos Criadores devolve existing', async () => {
    const thread = await publishInCreators()
    const before = wallSnapshot(ctx)
    await expectAuthorityUnavailable(await prepareFree(school.slug))
    expect(wallSnapshot(ctx)).toBe(before)
    const prepared = await prepareFree('mural-dos-criadores')
    expect(prepared.status).toBe(200)
    const body = await json<{ state: string; playId: string; wall: { slug: string } }>(prepared)
    expect(body).toMatchObject({
      state: 'existing',
      playId: thread.playId,
      wall: { slug: 'mural-dos-criadores' },
    })
    // O status do botão Compartilhar segue dizendo onde o post está, qualquer que seja o mural
    // perguntado (ele só lê o post do próprio autor; não publica nada).
    for (const spaceSlug of [school.slug, 'mural-dos-criadores']) {
      const source = await json<{ thread: { id: string }; wall: { slug: string } }>(
        await post('/hub/internal/showcase-source', headers, {
          kind: 'free',
          spaceSlug,
          projectId: 'projeto-1',
        }),
      )
      expect(source).toMatchObject({
        thread: { id: thread.id },
        wall: { slug: 'mural-dos-criadores' },
      })
    }
  })

  test('trocar para o mural da escola é recusado: o post, as jogadas e a chave do projeto ficam nos Criadores', async () => {
    const thread = await publishInCreators()
    const creators = channelOf(ctx, 'mural-dos-criadores', 'parede')
    const finais = channelOf(ctx, school.slug, 'anos-finais')
    const sourceKeyBefore = ctx.threadRepo.sourceKeys.get(thread.id)
    const stored = ctx.threadRepo.threads.find((t) => t.id === thread.id)
    if (!stored) throw new Error('fixture: post ausente')
    stored.playsCount = 7
    const before = wallSnapshot(ctx)

    await expectAuthorityUnavailable(await move(thread.playId, school.slug))
    // O mesmo registro, no mesmo lugar: nada foi movido, zerado ou reescrito.
    expect(wallSnapshot(ctx)).toBe(before)
    expect(ctx.threadRepo.threads.filter((t) => t.playId === thread.playId)).toHaveLength(1)
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)).toMatchObject({
      channelId: creators.id,
      authorGrade: null,
      playsCount: 7,
      version: stored.version,
    })
    expect(ctx.threadRepo.sourceKeys.get(thread.id)).toBe(sourceKeyBefore)
    expect((await listIds(creators.id)).map((t) => t.id)).toEqual([thread.id])
    expect(ctx.threadRepo.threads.some((t) => t.channelId === finais.id)).toBe(false)
    // O prepare de depois segue apontando os Criadores, e trocar para o mural onde já está é
    // idempotente.
    expect(
      await json<{ wall: { slug: string } }>(await prepareFree('mural-dos-criadores')),
    ).toMatchObject({ wall: { slug: 'mural-dos-criadores' } })
    const again = await json<{ moved: boolean; wall: { slug: string } }>(
      await move(thread.playId, 'mural-dos-criadores'),
    )
    expect(again).toMatchObject({ moved: false, wall: { slug: 'mural-dos-criadores' } })
    // Nenhum aviso ao members: o marco já foi da primeira publicação.
    expect(ctx.members.standaloneShowcases).toHaveLength(1)
  })

  test('a troca recusada não mexe em comentários nem reações; a saída do mural da escola os deixa para trás, sem aviso', async () => {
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

    // Trocar PARA a escola: recusado, e os comentários e as reações seguem no ar.
    await expectAuthorityUnavailable(await move(thread.playId, school.slug))
    expect(ctx.threadRepo.comments.find((c) => c.id === commentId)).toMatchObject({
      status: 'visible',
      hiddenByMove: false,
    })
    expect(ctx.reactionRepo.rows).toHaveLength(2)
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)?.commentCount).toBe(1)

    // O jogo que já estava na escola sai para os Criadores: o MESMO post muda de canal e os
    // comentários e as reações ficam para trás.
    alreadyInSchool(thread.id)
    const out = await move(thread.playId, 'mural-dos-criadores')
    expect(out.status).toBe(200)
    expect(await json(out)).toMatchObject({
      moved: true,
      wall: { slug: 'mural-dos-criadores' },
      thread: {
        id: thread.id,
        playId: thread.playId,
        channelId: channelOf(ctx, 'mural-dos-criadores', 'parede').id,
        authorGrade: null,
      },
    })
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
    const space = ctx.repo.spaces.find((s) => s.slug === 'mural-dos-criadores')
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

  test('o comentário já moderado e devolvido, escondido pela saída do mural da escola, some dos avisos e não tem recurso', async () => {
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

    // A troca para a escola é recusada e não esconde o comentário devolvido.
    await expectAuthorityUnavailable(await move(thread.playId, school.slug))
    expect(ctx.threadRepo.comments.find((c) => c.id === commentId)?.status).toBe('visible')
    // A saída do mural da escola (o jogo já estava lá) esconde, sem virar aviso de moderação.
    alreadyInSchool(thread.id)
    expect((await move(thread.playId, 'mural-dos-criadores')).status).toBe(200)
    expect(ctx.threadRepo.comments.find((c) => c.id === commentId)).toMatchObject({
      status: 'hidden',
      hiddenByMove: true,
    })
    const notices = await json<{ removed: { targetId: string }[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/my-moderation', { headers: friend })),
    )
    expect(notices.removed.map((r) => r.targetId)).not.toContain(commentId)
    const again = await post(`/hub/comments/${commentId}/appeal`, friend, {
      message: 'De novo?',
    })
    expect(again.status).toBe(409)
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

  test('"jogo novo" em outro mural é recusado (SHOWCASE_OTHER_WALL); no mesmo mural vale; no da escola, a contenção', async () => {
    await publishInCreators()
    const before = wallSnapshot(ctx)
    // No mural da escola nem "jogo novo" passa: a contenção vem antes de qualquer regra do mural.
    await expectAuthorityUnavailable(await prepareFree(school.slug, { asNewPost: true }))
    expect(wallSnapshot(ctx)).toBe(before)
    const same = await prepareFree('mural-dos-criadores', { asNewPost: true })
    expect(same.status).toBe(200)
    expect((await json<{ state: string }>(same)).state).toBe('reserved')
    // O projeto cujo post já estava na escola: "jogo novo" nos Criadores deixaria o mesmo jogo
    // em dois murais, e segue recusado.
    const other = await publishInCreators({ sourceProjectId: 'projeto-2' })
    alreadyInSchool(other.id)
    const res = await prepareFree('mural-dos-criadores', {
      asNewPost: true,
      sourceProjectId: 'projeto-2',
    })
    expect(res.status).toBe(409)
    expect((await json<{ error: { code: string } }>(res)).error.code).toBe('SHOWCASE_OTHER_WALL')
  })

  test('a aula não publica no mural da escola; nos Criadores publica, conta para a Jornada e o prepare devolve existing', async () => {
    const lesson = (spaceSlug: string) =>
      publishStudioRequest(
        ctx.app,
        jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
          headers,
          body: {
            spaceSlug,
            lessonId: LESSON_ID,
            blockId: BLOCK_ID,
            description: 'Um jogo de nave que desvia de asteroides.',
            coverImageUrl: 'https://cdn.example.com/capa.png',
            playId: randomUUID(),
            clientIdempotencyKey: randomUUID(),
          },
        }),
      )
    const prepareLesson = (spaceSlug: string) =>
      post('/hub/internal/showcase-thread-studio/prepare', headers, {
        spaceSlug,
        lessonId: LESSON_ID,
        blockId: BLOCK_ID,
        description: 'Um jogo de nave que desvia de asteroides.',
        clientIdempotencyKey: randomUUID(),
        snapshotHash: SNAPSHOT,
      })
    // Na escola: recusado, sem post, sem reserva, sem entrega e sem marco da Jornada.
    await expectAuthorityUnavailable(await lesson(school.slug))
    expect(ctx.threadRepo.threads).toHaveLength(0)
    expect(ctx.threadRepo.studioReservations.size).toBe(0)
    expect(ctx.threadRepo.showcaseDeliveries.size).toBe(0)
    expect(ctx.members.showcaseNotifications).toEqual([])

    const publish = await lesson('mural-dos-criadores')
    expect(publish.status).toBe(200)
    const { thread } = await json<{ thread: ThreadOut }>(publish)
    expect(thread.channelId).toBe(channelOf(ctx, 'mural-dos-criadores', 'parede').id)
    expect(thread.authorGrade).toBeNull()
    // Jornada (seção 6): a mesma notificação `course_showcased`, com o curso, e o fato da publicação
    // (`learningPublicationNotification`) com o sujeito do perfil e o tópico criado.
    expect(ctx.members.showcaseNotifications).toEqual([
      {
        userId: profileId,
        accountId,
        courseId: '90000000-0000-4000-8000-000000000001',
        audience: 'kids',
        publication: expect.objectContaining({
          protocol: 'hub-showcase-publication-v1',
          audience: 'kids',
          courseId: '90000000-0000-4000-8000-000000000001',
          threadId: thread.id,
          subject: expect.objectContaining({
            subjectKind: 'learner_profile',
            subjectId: profileId,
          }),
        }),
      },
    ])
    expect(await json(await prepareLesson('mural-dos-criadores'))).toMatchObject({
      state: 'existing',
      playId: thread.playId,
      wall: { slug: 'mural-dos-criadores' },
    })
    // A aula cujo post já estava na escola: preparar nos Criadores devolve o MESMO post e diz o
    // mural onde ele está (nada de segundo post); preparar na escola segue recusado.
    alreadyInSchool(thread.id)
    expect(await json(await prepareLesson('mural-dos-criadores'))).toMatchObject({
      state: 'existing',
      playId: thread.playId,
      wall: { slug: school.slug },
    })
    await expectAuthorityUnavailable(await prepareLesson(school.slug))
    expect(ctx.threadRepo.threads).toHaveLength(1)
    expect(ctx.members.showcaseNotifications).toHaveLength(1)
  })

  test('com a tag do desafio do mês, o mural da escola recusa a publicação inteira; nos Criadores a tag vale', async () => {
    const month = `m:${SP_MONTH.format(new Date())}`
    await expectAuthorityUnavailable(
      await publishFree(ctx, headers, school.slug, { challengeKey: month }),
    )
    expect(ctx.threadRepo.threads).toHaveLength(0)
    expect(ctx.members.challengeNotifications).toHaveLength(0)
    const inCreators = await publishFree(ctx, headers, 'mural-dos-criadores', {
      challengeKey: month,
    })
    expect((await json<{ thread: ThreadOut }>(inCreators)).thread.challengeKey).toBe(month)
  })

  test('a troca recusada conserva a tag do desafio; a troca feita tira a tag do post', async () => {
    const month = `m:${SP_MONTH.format(new Date())}`
    const thread = await publishInCreators({ challengeKey: month })
    expect(thread.challengeKey).toBe(month)
    await expectAuthorityUnavailable(await move(thread.playId, school.slug))
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)?.challengeKey).toBe(month)
    // A troca que ainda existe (o jogo que já estava na escola sai para os Criadores) tira a tag:
    // o desafio é do mês e do mural da primeira publicação.
    alreadyInSchool(thread.id)
    const moved = await json<{ moved: boolean; thread: ThreadOut }>(
      await move(thread.playId, 'mural-dos-criadores'),
    )
    expect(moved.moved).toBe(true)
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
