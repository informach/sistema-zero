import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'
import { approvedComment, type Ctx, createWall, json, kid, publishFree } from '../institution-walls'

/**
 * A instituição tira do ar (lote 17, seção 5.2; regra adotada 68): quem cuida do mural esconde
 * posts e comentários do PRÓPRIO mural, pelo vínculo do token; o autor vê quem tirou e pede revisão
 * à equipe, que decide.
 */
describe('a instituição tira do ar o que está no próprio mural', () => {
  let ctx: Ctx
  let schoolA: { institutionId: string; slug: string }
  let clinicB: { institutionId: string; slug: string }
  let author: ReturnType<typeof kid>
  let classmate: ReturnType<typeof kid>
  let threadA: string
  let commentA: string
  let threadB: string

  beforeEach(async () => {
    ctx = buildApp()
    schoolA = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    const clinicId = randomUUID()
    const clinicKid = kid(ctx, () => [{ i: clinicId, k: 'clinica', r: 'aluno' }])
    clinicB = await createWall(
      ctx,
      { kind: 'clinica', name: 'Clínica Girassol', participants: [clinicKid.profileId] },
      clinicId,
    )
    author = kid(ctx, () => [{ i: schoolA.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    classmate = kid(ctx, () => [{ i: schoolA.institutionId, k: 'escola', r: 'aluno', g: 'ef7' }])
    threadA = (
      await json<{ thread: { id: string } }>(await publishFree(ctx, author.headers, schoolA.slug))
    ).thread.id
    commentA = await approvedComment(ctx, author.headers, threadA, 'Fiz a fase 2!')
    threadB = (
      await json<{ thread: { id: string } }>(
        await publishFree(ctx, clinicKid.headers, clinicB.slug),
      )
    ).thread.id
    // Uma denúncia aberta do post (quem denunciou verá "tiramos do ar").
    const reported = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${threadA}/report`, {
        headers: author.headers,
        body: { reason: 'teste' },
      }),
    )
    expect(reported.status).toBe(200)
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

  test('o professor da escola A esconde o post e o comentário do mural A, sem recado', async () => {
    const teacher = staff(`${schoolA.institutionId}:escola:professor`)
    const res = await hide(schoolA.institutionId, 'threads', threadA, teacher)
    expect(res.status).toBe(200)
    expect(await json(res)).toEqual({ ok: true })
    expect(ctx.threadRepo.threads.find((t) => t.id === threadA)?.status).toBe('hidden')
    expect(ctx.moderationRepo.marks.get(`thread:${threadA}`)).toMatchObject({
      reason: 'Não combina com o mural da turma.',
      source: 'instituicao',
    })
    expect(ctx.moderationRepo.reports.every((r) => r.status === 'resolved')).toBe(true)
    expect(
      ctx.moderationRepo.actions.some((a) => a.kind === 'hide' && a.targetId === threadA),
    ).toBe(true)
    expect(ctx.members.moderationMessages).toEqual([])
    // Repetir é 409 (já fora do ar).
    expect((await hide(schoolA.institutionId, 'threads', threadA, teacher)).status).toBe(409)

    const comment = await hide(schoolA.institutionId, 'comments', commentA, teacher, {})
    expect(comment.status).toBe(200)
    expect(ctx.threadRepo.comments.find((c) => c.id === commentA)?.status).toBe('hidden')
    expect(ctx.moderationRepo.marks.get(`comment:${commentA}`)?.source).toBe('instituicao')
  })

  test('a gestão e a coordenação da escola também cuidam do mural', async () => {
    for (const role of ['gestao', 'coordenacao']) {
      const fresh = (
        await json<{ thread: { id: string } }>(
          await publishFree(ctx, classmate.headers, schoolA.slug),
        )
      ).thread.id
      const res = await hide(
        schoolA.institutionId,
        'threads',
        fresh,
        staff(`${schoolA.institutionId}:escola:${role}`),
      )
      expect(res.status).toBe(200)
    }
  })

  test('o professor de A em B: 403; o alvo de B pela rota de A: 404', async () => {
    const teacher = staff(`${schoolA.institutionId}:escola:professor`)
    const other = await hide(clinicB.institutionId, 'threads', threadB, teacher)
    expect(other.status).toBe(403)
    expect((await json<{ error: { code: string } }>(other)).error.code).toBe('NOT_WALL_STAFF')
    expect((await hide(schoolA.institutionId, 'threads', threadB, teacher)).status).toBe(404)
    expect(ctx.threadRepo.threads.find((t) => t.id === threadB)?.status).toBe('visible')
  })

  test('o profissional da clínica: 403 (só a coordenação cuida do mural da clínica)', async () => {
    const professional = staff(`${clinicB.institutionId}:clinica:profissional`)
    const res = await hide(clinicB.institutionId, 'threads', threadB, professional)
    expect(res.status).toBe(403)
    const coordination = staff(`${clinicB.institutionId}:clinica:coordenacao`)
    expect((await hide(clinicB.institutionId, 'threads', threadB, coordination)).status).toBe(200)
  })

  test('sessão de perfil, Kids, computador e suporte: 403', async () => {
    const links = `${schoolA.institutionId}:escola:professor`
    const restrictedSessions: Record<string, string>[] = [
      { 'x-auth-account-id': randomUUID() },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-desktop-device-id': randomUUID() },
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-user-status': 'suspended' },
    ]
    for (const extra of restrictedSessions) {
      const res = await hide(schoolA.institutionId, 'threads', threadA, staff(links, extra))
      expect(res.status).toBe(403)
    }
    expect(ctx.threadRepo.threads.find((t) => t.id === threadA)?.status).toBe('visible')
  })

  test('removedBy em my-moderation e nos pedidos; o recurso aceito pela equipe volta o post ao ar', async () => {
    const teacher = staff(`${schoolA.institutionId}:escola:professor`)
    expect((await hide(schoolA.institutionId, 'threads', threadA, teacher)).status).toBe(200)

    const notices = await json<{ removed: { targetId: string; removedBy: string }[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/my-moderation', { headers: author.headers })),
    )
    expect(notices.removed).toMatchObject([{ targetId: threadA, removedBy: 'escola' }])

    const appeal = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${threadA}/appeal`, {
        headers: author.headers,
        body: { message: 'Era só o meu jogo da aula.' },
      }),
    )
    expect(appeal.status).toBe(200)
    const appeals = await json<{ items: { id: string; removedBy: string }[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/admin/appeals', { headers: adminHeaders() })),
    )
    expect(appeals.items).toMatchObject([{ removedBy: 'escola' }])

    const accepted = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/appeals/${appeals.items[0]?.id}/resolve`, {
        headers: adminHeaders(),
        body: { action: 'accept' },
      }),
    )
    expect(accepted.status).toBe(200)
    expect(ctx.threadRepo.threads.find((t) => t.id === threadA)?.status).toBe('visible')
  })

  test('a equipe esconde com moderation_source = equipe (removedBy equipe)', async () => {
    const res = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${threadA}/hide`, { headers: adminHeaders() }),
    )
    expect(res.status).toBe(200)
    expect(ctx.moderationRepo.marks.get(`thread:${threadA}`)?.source).toBe('equipe')
    const notices = await json<{ removed: { removedBy: string }[] }>(
      await ctx.app.handle(jsonRequest('GET', '/hub/my-moderation', { headers: author.headers })),
    )
    expect(notices.removed).toMatchObject([{ removedBy: 'equipe' }])
  })
})
