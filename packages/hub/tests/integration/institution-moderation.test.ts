import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  adminHeaders,
  buildApp,
  jsonRequest,
  publishApprovedStudioRequest,
  studentHeaders,
} from '../helpers'
import {
  approvedComment,
  bindLearnerSubject,
  type Ctx,
  createWall,
  expectAuthorityUnavailable,
  json,
  kid,
  seedCreatorsMural,
  seedWallComment,
  seedWallGame,
  wallSnapshot,
} from '../institution-walls'
import { historicalReport } from '../support/historical-report-fixture'

/**
 * A moderação do mural da instituição está CONTIDA (lote 17, seção 5.2, dormente): sem autoridade
 * institucional atual, quem cuida do mural não tira nada do ar pelo vínculo do token, e a equipe do
 * Sistema Zero não assume o lugar da instituição (não lê a fila nem decide sobre o conteúdo de lá).
 * No Mural dos Criadores a equipe segue moderando, com o retorno e o pedido de revisão de sempre.
 */
describe('ninguém modera o mural contido da instituição; a equipe segue moderando o Mural dos Criadores', () => {
  let ctx: Ctx
  let schoolA: { institutionId: string; slug: string }
  let clinicB: { institutionId: string; slug: string }
  let author: ReturnType<typeof kid>
  let clinicKid: ReturnType<typeof kid>
  let threadA: string
  let commentA: string
  let threadB: string
  let creatorsPost: string
  let actionsBefore: number

  beforeEach(async () => {
    ctx = buildApp()
    await seedCreatorsMural(ctx)
    schoolA = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    const clinicId = randomUUID()
    clinicKid = kid(ctx, () => [{ i: clinicId, k: 'clinica', r: 'aluno' }])
    clinicB = await createWall(
      ctx,
      { kind: 'clinica', name: 'Clínica Girassol', participants: [clinicKid.profileId] },
      clinicId,
    )
    author = kid(ctx, () => [{ i: schoolA.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    // O que já estava nos murais antes da contenção.
    const gameA = await seedWallGame(ctx, schoolA.slug, 'anos-finais', author, {
      authorGrade: 'ef6',
    })
    threadA = gameA.id
    commentA = (await seedWallComment(ctx, gameA, author, { body: 'Fiz a fase 2!' })).comment.id
    threadB = (await seedWallGame(ctx, clinicB.slug, 'parede', clinicKid)).id
    // Registro histórico: novas denúncias seguem exclusivamente ao Atendimento protegido.
    await historicalReport(ctx, threadA, author.headers, 'teste')
    // E um jogo da mesma criança no Mural dos Criadores (aula concluída, com vínculo de sujeito).
    ctx.members.communitiesByUser.set(
      author.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const published = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', '/hub/internal/showcase-thread-studio', {
        headers: author.headers,
        body: {
          spaceSlug: 'mural-dos-criadores',
          lessonId: randomUUID(),
          blockId: randomUUID(),
          description: 'Um jogo de nave que desvia de asteroides.',
          coverImageUrl: 'https://cdn.example.com/capa.png',
          playId: randomUUID(),
          clientIdempotencyKey: randomUUID(),
        },
      }),
    )
    expect(published.status).toBe(200)
    creatorsPost = (await json<{ thread: { id: string } }>(published)).thread.id
    actionsBefore = ctx.moderationRepo.actions.length
  })

  const staff = (links: string, extra: Record<string, string> = {}) =>
    studentHeaders(randomUUID(), { 'x-auth-institutions': links, ...extra })
  const hide = (
    institutionId: string,
    target: 'threads' | 'comments',
    id: string,
    headers: Record<string, string>,
    body: unknown = { reason: 'Não combina com o mural da turma.' },
  ) =>
    ctx.app.handle(
      jsonRequest('POST', `/hub/institution/${institutionId}/${target}/${id}/hide`, {
        headers,
        body,
      }),
    )
  const admin = (path: string, body: unknown = {}) =>
    ctx.app.handle(jsonRequest('POST', path, { headers: adminHeaders(), body }))
  const statusOf = (id: string) =>
    ctx.threadRepo.threads.find((t) => t.id === id)?.status ??
    ctx.threadRepo.comments.find((c) => c.id === id)?.status

  test('quem cuida do mural não tira mais nada do ar: professor, gestão e coordenação da escola; coordenação e profissional da clínica', async () => {
    const before = wallSnapshot(ctx)
    for (const role of ['professor', 'gestao', 'coordenacao']) {
      const headers = staff(`${schoolA.institutionId}:escola:${role}`)
      await expectAuthorityUnavailable(
        await hide(schoolA.institutionId, 'threads', threadA, headers),
      )
      await expectAuthorityUnavailable(
        await hide(schoolA.institutionId, 'comments', commentA, headers, {}),
      )
    }
    for (const role of ['coordenacao', 'profissional'])
      await expectAuthorityUnavailable(
        await hide(
          clinicB.institutionId,
          'threads',
          threadB,
          staff(`${clinicB.institutionId}:clinica:${role}`),
        ),
      )
    // Nada saiu do ar, nada foi marcado nem registrado, nenhum recado, e a denúncia antiga do post
    // não foi fechada por tabela.
    expect([statusOf(threadA), statusOf(commentA), statusOf(threadB)]).toEqual([
      'visible',
      'visible',
      'visible',
    ])
    expect(wallSnapshot(ctx)).toBe(before)
    expect(ctx.moderationRepo.marks.size).toBe(0)
    expect(ctx.moderationRepo.actions).toHaveLength(actionsBefore)
    expect(ctx.moderationRepo.reports.map((r) => r.status)).toEqual(['open'])
    expect(ctx.members.moderationMessages).toEqual([])
  })

  test('a rota da instituição recusa igual para outra instituição, alvo de outro mural, alvo do Sistema Zero e alvo que não existe', async () => {
    const before = wallSnapshot(ctx)
    const teacher = staff(`${schoolA.institutionId}:escola:professor`)
    // O professor de A na rota de B; o alvo de B e o do Mural dos Criadores pela rota de A; um id
    // qualquer; uma instituição que não existe. A resposta não distingue nenhum caso.
    for (const [institutionId, id] of [
      [clinicB.institutionId, threadB],
      [schoolA.institutionId, threadB],
      [schoolA.institutionId, creatorsPost],
      [schoolA.institutionId, randomUUID()],
      [randomUUID(), threadA],
    ] as const)
      await expectAuthorityUnavailable(await hide(institutionId, 'threads', id, teacher))
    await expectAuthorityUnavailable(
      await hide(clinicB.institutionId, 'comments', commentA, teacher),
    )
    expect(wallSnapshot(ctx)).toBe(before)
    expect(statusOf(creatorsPost)).toBe('visible')
  })

  test('sessão de perfil, Kids, computador, suporte e conta suspensa: a mesma recusa', async () => {
    const links = `${schoolA.institutionId}:escola:professor`
    const restrictedSessions: Record<string, string>[] = [
      { 'x-auth-account-id': randomUUID() },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-desktop-device-id': randomUUID() },
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-user-status': 'suspended' },
    ]
    for (const extra of restrictedSessions)
      await expectAuthorityUnavailable(
        await hide(schoolA.institutionId, 'threads', threadA, staff(links, extra)),
      )
    // Sem o token interno da borda a rota nem responde a contenção: 401.
    expect(
      (
        await hide(
          schoolA.institutionId,
          'threads',
          threadA,
          staff(links, { 'x-internal-token': 'errado' }),
        )
      ).status,
    ).toBe(401)
    expect(statusOf(threadA)).toBe('visible')
  })

  test('a equipe do Sistema Zero não decide sobre o conteúdo do mural da instituição nem aplica restrição nele', async () => {
    const threadActions = ['hide', 'delete', 'reject', 'approve', 'pin', 'unpin', 'lock', 'unlock']
    const commentActions = ['hide', 'delete', 'reject', 'approve']
    const before = wallSnapshot(ctx)
    // O conteúdo antigo da escola não tem vínculo de sujeito: esconder e apagar (as únicas ações
    // que o legado sem vínculo admite) param na fronteira institucional; as demais nem chegam
    // lá, recusadas pela classificação pendente. Nenhuma muda nada.
    const refusedLegacy = async (path: string, action: string) => {
      const res = await admin(`${path}/${action}`, { reason: 'Tentativa da equipe.' })
      if (action === 'hide' || action === 'delete') return expectAuthorityUnavailable(res)
      expect(res.status).toBe(409)
      expect((await json<{ error: { code: string } }>(res)).error.code).toBe(
        'HUB_SUBJECT_CLASSIFICATION_REQUIRED',
      )
    }
    for (const action of threadActions) await refusedLegacy(`/hub/admin/threads/${threadA}`, action)
    for (const action of commentActions)
      await refusedLegacy(`/hub/admin/comments/${commentA}`, action)
    expect(wallSnapshot(ctx)).toBe(before)
    // Com o vínculo de sujeito conferido (como um conteúdo qualificado teria), TODA decisão para
    // na fronteira: a equipe do Sistema Zero não vira equipe da instituição.
    bindLearnerSubject(ctx, 'thread', threadB, clinicKid)
    const commentB = (
      await seedWallComment(
        ctx,
        {
          id: threadB,
          channelId: ctx.threadRepo.threads.find((t) => t.id === threadB)?.channelId ?? '',
        },
        clinicKid,
      )
    ).comment.id
    bindLearnerSubject(ctx, 'comment', commentB, clinicKid)
    const bound = wallSnapshot(ctx)
    for (const action of threadActions)
      await expectAuthorityUnavailable(
        await admin(`/hub/admin/threads/${threadB}/${action}`, { reason: 'Tentativa da equipe.' }),
      )
    for (const action of commentActions)
      await expectAuthorityUnavailable(await admin(`/hub/admin/comments/${commentB}/${action}`))
    expect(wallSnapshot(ctx)).toBe(bound)
    // Silenciar e banir no servidor da instituição, e ler as restrições dele.
    const space = ctx.repo.spaces.find((s) => s.slug === schoolA.slug)
    if (!space) throw new Error('mural não nasceu')
    const subject = { kind: 'learner_profile', profileId: author.profileId }
    for (const path of ['/hub/admin/mutes', '/hub/admin/bans'])
      await expectAuthorityUnavailable(await admin(path, { subject, spaceId: space.id }))
    await expectAuthorityUnavailable(
      await ctx.app.handle(
        jsonRequest('GET', `/hub/admin/mutes-bans?spaceId=${space.id}`, {
          headers: adminHeaders(),
        }),
      ),
    )
    expect([statusOf(threadA), statusOf(commentA), statusOf(threadB), statusOf(commentB)]).toEqual([
      'visible',
      'visible',
      'visible',
      'visible',
    ])
    expect(wallSnapshot(ctx)).toBe(bound)
    expect(ctx.moderationRepo.mutesBans).toHaveLength(0)
    expect(ctx.members.moderationMessages).toEqual([])
  })

  test('a fila de aprovação e os pedidos de revisão da equipe não trazem nada do mural da instituição', async () => {
    // Pendente no mural da escola (guardado de antes) e pendente no Mural dos Criadores (de agora).
    const pendingInSchool = (
      await seedWallComment(
        ctx,
        {
          id: threadA,
          channelId: ctx.threadRepo.threads.find((t) => t.id === threadA)?.channelId ?? '',
        },
        author,
        { body: 'Pendente guardado no mural', status: 'pending' },
      )
    ).comment.id
    const friend = kid(ctx, () => [])
    ctx.members.communitiesByUser.set(friend.accountId, new Set(['mural-dos-criadores']))
    const created = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${creatorsPost}/comments`, {
        headers: friend.headers,
        body: { body: 'Pendente no Mural dos Criadores' },
      }),
    )
    expect(created.status).toBe(201)
    const pendingInCreators = (await json<{ id: string }>(created)).id
    const queue = await json<{ items: { id: string }[]; total: number }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/admin/pending', { headers: adminHeaders() })),
    )
    expect(queue.items.map((item) => item.id)).toEqual([pendingInCreators])
    expect(queue.total).toBe(1)
    expect(JSON.stringify(queue)).not.toContain('Pendente guardado no mural')
    // A decisão direta sobre o pendente da instituição também é recusada (com o vínculo de sujeito
    // conferido, para a recusa ser a da fronteira e não a do legado sem classificação).
    bindLearnerSubject(ctx, 'comment', pendingInSchool, author)
    for (const action of ['approve', 'reject'])
      await expectAuthorityUnavailable(
        await admin(`/hub/admin/comments/${pendingInSchool}/${action}`),
      )
    expect(statusOf(pendingInSchool)).toBe('pending')

    // Um post que a instituição tinha tirado do ar antes da contenção, com pedido de revisão na
    // fila: a equipe não o lista nem o devolve ao ar.
    const space = ctx.repo.spaces.find((s) => s.slug === schoolA.slug)
    if (!space) throw new Error('mural não nasceu')
    await ctx.threadRepo.setThreadStatus(threadA, 'hidden', ['visible'], new Date())
    ctx.moderationRepo.marks.set(`thread:${threadA}`, {
      reason: 'Não combina com o mural da turma.',
      at: new Date(),
      source: 'instituicao',
    })
    const queued = await ctx.moderationRepo.createAppeal({
      targetType: 'thread',
      targetId: threadA,
      spaceId: space.id,
      spaceAudience: 'kids',
      authorId: author.profileId,
      authorAccountId: author.accountId,
      authorDisplayName: 'Sofia',
      message: 'Era só o meu jogo da aula.',
      now: new Date(),
    })
    if (!queued) throw new Error('fixture: pedido de revisão não gravado')
    const appeals = await json<{ items: unknown[]; total: number }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/admin/appeals', { headers: adminHeaders() })),
    )
    expect(appeals).toMatchObject({ items: [], total: 0 })
    for (const action of ['accept', 'deny']) {
      const resolved = await admin(`/hub/admin/appeals/${queued.id}/resolve`, { action })
      expect(resolved.status).toBe(404)
      expect((await json<{ error: { code: string } }>(resolved)).error.code).toBe(
        'APPEAL_NOT_FOUND',
      )
    }
    expect(statusOf(threadA)).toBe('hidden')
    expect(ctx.moderationRepo.appeals.map((a) => a.status)).toEqual(['open'])
  })

  test('no Mural dos Criadores a equipe esconde (removedBy equipe), a criança pede revisão e o aceite volta o post ao ar', async () => {
    const commentId = await approvedComment(ctx, author.headers, creatorsPost, 'Fiz a fase 2!')
    const res = await admin(`/hub/admin/threads/${creatorsPost}/hide`, {
      reason: 'A capa precisa de ajuste.',
    })
    expect(res.status).toBe(200)
    expect(await json(res)).toEqual({ ok: true })
    expect(statusOf(creatorsPost)).toBe('hidden')
    expect(ctx.moderationRepo.marks.get(`thread:${creatorsPost}`)).toMatchObject({
      reason: 'A capa precisa de ajuste.',
      source: 'equipe',
    })
    expect(
      ctx.moderationRepo.actions.some((a) => a.kind === 'hide' && a.targetId === creatorsPost),
    ).toBe(true)
    // Repetir é 409 (já fora do ar); o comentário também sai, com a mesma marca.
    expect((await admin(`/hub/admin/threads/${creatorsPost}/hide`)).status).toBe(409)
    expect((await admin(`/hub/admin/comments/${commentId}/hide`)).status).toBe(200)
    expect(ctx.moderationRepo.marks.get(`comment:${commentId}`)?.source).toBe('equipe')

    const notices = await json<{ removed: { targetId: string; removedBy: string }[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/my-moderation', { headers: author.headers })),
    )
    expect(notices.removed.map((r) => [r.targetId, r.removedBy]).sort()).toEqual(
      [
        [creatorsPost, 'equipe'],
        [commentId, 'equipe'],
      ].sort(),
    )
    const appeal = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${creatorsPost}/appeal`, {
        headers: author.headers,
        body: { message: 'Era só o meu jogo da aula.' },
      }),
    )
    expect(appeal.status).toBe(200)
    const appeals = await json<{ items: { id: string; removedBy: string }[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/admin/appeals', { headers: adminHeaders() })),
    )
    expect(appeals.items).toMatchObject([{ removedBy: 'equipe' }])
    const accepted = await admin(`/hub/admin/appeals/${appeals.items[0]?.id}/resolve`, {
      action: 'accept',
    })
    expect(accepted.status).toBe(200)
    expect(statusOf(creatorsPost)).toBe('visible')
    // Tudo isso sem tocar no que está guardado nos murais de instituição.
    expect([statusOf(threadA), statusOf(commentA), statusOf(threadB)]).toEqual([
      'visible',
      'visible',
      'visible',
    ])
  })
})
