import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'
import {
  type Ctx,
  createWall,
  json,
  kid,
  publishApprovedFree,
  seedCreatorsMural,
} from '../institution-walls'

/**
 * P1-14: a moderação segue o dono do espaço, nunca a instituição do vínculo (nem a "principal"
 * de ajuda). A criança vinculada à escola A publica no Mural dos Criadores (Sistema Zero): a
 * escola não alcança esse post; a equipe do Sistema Zero modera o próprio espaço.
 */
describe('P1-14: moderação pelo dono do espaço', () => {
  let ctx: Ctx
  let school: { institutionId: string; slug: string }
  let author: ReturnType<typeof kid>
  let creatorsPost: string
  let actionsBefore: number

  beforeEach(async () => {
    ctx = buildApp()
    school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    await seedCreatorsMural(ctx)
    author = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    ctx.members.communitiesByUser.set(
      author.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const published = await publishApprovedFree(ctx, author.headers, 'mural-dos-criadores')
    expect(published.status).toBe(200)
    creatorsPost = (await json<{ thread: { id: string } }>(published)).thread.id
    actionsBefore = ctx.moderationRepo.actions.length
  })

  test('a escola do vínculo não esconde o post do espaço do Sistema Zero', async () => {
    const teacher = studentHeaders(randomUUID(), {
      'x-auth-institutions': `${school.institutionId}:escola:professor`,
    })
    const response = await ctx.app.handle(
      jsonRequest('POST', `/hub/institution/${school.institutionId}/threads/${creatorsPost}/hide`, {
        headers: teacher,
        body: { reason: 'Tentativa fora do próprio mural.' },
      }),
    )
    // A moderação pela instituição está contida (não há autoridade institucional atual): a rota
    // recusa antes de olhar o alvo, com o erro documentado, e o post segue no ar sem marca.
    expect(response.status).toBe(503)
    expect((await json<{ error: { code: string } }>(response)).error.code).toBe(
      'HUB_INSTITUTION_AUTHORITY_UNAVAILABLE',
    )
    expect(ctx.threadRepo.threads.find((thread) => thread.id === creatorsPost)?.status).toBe(
      'visible',
    )
    expect(ctx.moderationRepo.marks.has(`thread:${creatorsPost}`)).toBe(false)
    expect(ctx.moderationRepo.actions).toHaveLength(actionsBefore)
  })

  test('a equipe do Sistema Zero modera o próprio espaço', async () => {
    const response = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${creatorsPost}/hide`, { headers: adminHeaders() }),
    )
    expect(response.status).toBe(200)
    expect(ctx.moderationRepo.marks.get(`thread:${creatorsPost}`)?.source).toBe('equipe')
  })
})
