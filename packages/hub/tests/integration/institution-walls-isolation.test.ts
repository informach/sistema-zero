import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { MyWallsView } from '@sistemazero/core/institutions'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'
import {
  approvedComment,
  type Ctx,
  channelOf,
  createWall,
  json,
  kid,
  kidHeaders,
  publishFree,
  seedCreatorsMural,
  syncWall,
} from '../institution-walls'

/**
 * A prova do "pronto quando" do lote 17 (seção 16.2): a criança de uma instituição não alcança
 * NADA do mural de outra, caminho por caminho (servidor, canais, lista, detalhe, comentários,
 * comentar, reagir, denunciar, marcar como visto, anexo, publicar e trocar para lá), e `my-walls`
 * mostra só o dela.
 */
describe('mural de cada instituição: isolamento entre instituições', () => {
  let ctx: Ctx
  let schoolA: { institutionId: string; slug: string }
  let clinicB: { institutionId: string; slug: string }
  let partnerC: { institutionId: string; slug: string }
  let kidA: ReturnType<typeof kid>
  let kidB: ReturnType<typeof kid>
  let kidC: ReturnType<typeof kid>
  let threadB: string
  let threadC: string
  let commentB: string
  let attachmentB: string

  beforeEach(async () => {
    ctx = buildApp()
    await seedCreatorsMural(ctx)
    schoolA = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    const clinicId = randomUUID()
    kidB = kid(ctx, () => [{ i: clinicId, k: 'clinica', r: 'aluno' }])
    clinicB = await createWall(
      ctx,
      { kind: 'clinica', name: 'Clínica Girassol', participants: [kidB.profileId] },
      clinicId,
    )
    partnerC = await createWall(ctx, { kind: 'parceira', name: 'Projeto Semear' })
    kidA = kid(ctx, () => [{ i: schoolA.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    kidC = kid(ctx, () => [{ i: partnerC.institutionId, k: 'parceira', r: 'aluno' }])

    const pubB = await publishFree(ctx, kidB.headers, clinicB.slug)
    expect(pubB.status).toBe(200)
    threadB = (await json<{ thread: { id: string } }>(pubB)).thread.id
    const pubC = await publishFree(ctx, kidC.headers, partnerC.slug)
    expect(pubC.status).toBe(200)
    threadC = (await json<{ thread: { id: string } }>(pubC)).thread.id

    // Um comentário visível com anexo no mural da clínica (o alvo do anexo e da reação).
    const registered = await ctx.app.handle(
      jsonRequest('POST', '/hub/attachments', {
        headers: kidB.headers,
        body: {
          kind: 'image',
          mime: 'image/png',
          sizeBytes: 1024,
          originalName: 'fase.png',
          storageRef: 'r2ugc:kids/fase.png',
        },
      }),
    )
    expect(registered.status).toBe(201)
    attachmentB = (await json<{ id: string }>(registered)).id
    commentB = await approvedComment(ctx, kidB.headers, threadB, 'Que fase!', [attachmentB])
  })

  const get = (path: string, headers: Record<string, string>) =>
    ctx.app.handle(jsonRequest('GET', path, { headers }))
  const post = (path: string, headers: Record<string, string>, body: unknown = {}) =>
    ctx.app.handle(jsonRequest('POST', path, { headers, body }))

  test('caminho por caminho, a criança da escola A não alcança nada da clínica B nem do projeto C', async () => {
    const h = kidA.headers
    for (const [other, threadId] of [
      [clinicB, threadB],
      [partnerC, threadC],
    ] as const) {
      const parede = channelOf(ctx, other.slug, 'parede')
      // O servidor: 404 SPACE_NOT_FOUND (nem a existência se confirma), também os canais.
      const space = await get(`/hub/spaces/${other.slug}`, h)
      expect(space.status).toBe(404)
      expect((await json<{ error: { code: string } }>(space)).error.code).toBe('SPACE_NOT_FOUND')
      expect((await get(`/hub/spaces/${other.slug}/channels`, h)).status).toBe(404)
      // Lista, detalhe e comentários.
      expect((await get(`/hub/channels/${parede.id}/threads`, h)).status).toBe(403)
      expect((await get(`/hub/threads/${threadId}`, h)).status).toBe(403)
      expect((await get(`/hub/threads/${threadId}/comments`, h)).status).toBe(403)
      // Comentar, reagir, denunciar e marcar como visto.
      expect((await post(`/hub/threads/${threadId}/comments`, h, { body: 'oi' })).status).toBe(403)
      expect((await post(`/hub/threads/${threadId}/reactions`, h, { emoji: '👍' })).status).toBe(
        403,
      )
      expect((await post(`/hub/threads/${threadId}/report`, h, { reason: 'não' })).status).toBe(503)
      expect((await post(`/hub/channels/${parede.id}/seen`, h)).status).toBe(403)
      // Publicar lá: WALL_CLOSED (o mesmo código para qualquer motivo).
      const publish = await publishFree(ctx, h, other.slug)
      expect(publish.status).toBe(403)
      expect((await json<{ error: { code: string } }>(publish)).error.code).toBe('WALL_CLOSED')
    }
    // O comentário e o anexo da clínica.
    expect((await post(`/hub/comments/${commentB}/reactions`, h, { emoji: '👍' })).status).toBe(403)
    expect((await post(`/hub/comments/${commentB}/report`, h, { reason: 'não' })).status).toBe(503)
    expect((await get(`/hub/attachments/${attachmentB}/resolve`, h)).status).toBe(403)
    // Nenhum pedaço vazou para os números (a criança de B continua vendo o próprio comentário).
    expect(ctx.reactionRepo.rows).toHaveLength(0)
    expect(ctx.moderationRepo.reports).toHaveLength(0)
  })

  test('trocar o jogo da escola A para outro mural: WALL_CLOSED, o post fica onde está', async () => {
    const pub = await publishFree(ctx, kidA.headers, schoolA.slug)
    expect(pub.status).toBe(200)
    const { thread } = await json<{ thread: { id: string; playId: string; channelId: string } }>(
      pub,
    )
    for (const other of [clinicB, partnerC]) {
      const moved = await post('/hub/internal/showcase-move', kidA.headers, {
        playId: thread.playId,
        spaceSlug: other.slug,
      })
      expect(moved.status).toBe(403)
      expect((await json<{ error: { code: string } }>(moved)).error.code).toBe('WALL_CLOSED')
    }
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)?.channelId).toBe(thread.channelId)
  })

  test('my-walls só com o mural da escola A (e o Mural dos Criadores fechado)', async () => {
    const res = await get('/hub/my-walls', kidA.headers)
    expect(res.status).toBe(200)
    const view = await json<MyWallsView>(res)
    expect(view.creators).toBe('locked')
    expect(view.walls.map((w) => w.slug)).toEqual([schoolA.slug])
    expect(view.walls[0]).toMatchObject({
      kind: 'instituicao',
      institution: { id: schoolA.institutionId, kind: 'escola', name: 'Colégio Araucária' },
      segment: 'anos-finais',
      canPublish: true,
      paused: false,
    })
    expect(view.defaultWall).toBe(schoolA.slug)
  })

  test('na escola A, o canal dos anos iniciais fica fechado para o 6º ano', async () => {
    const channels = await get(`/hub/spaces/${schoolA.slug}/channels`, kidA.headers)
    expect(channels.status).toBe(200)
    const { items } = await json<{ items: { slug: string }[] }>(channels)
    expect(items.map((c) => c.slug)).toEqual(['anos-finais'])
    const iniciais = channelOf(ctx, schoolA.slug, 'anos-iniciais')
    expect((await get(`/hub/channels/${iniciais.id}/threads`, kidA.headers)).status).toBe(403)
    const detail = await json<{ wall: { segment: string; grades: string[] } }>(
      await get(`/hub/spaces/${schoolA.slug}`, kidA.headers),
    )
    expect(detail.wall).toMatchObject({ segment: 'anos-finais', grades: [] })
  })

  test('sem o cabeçalho de vínculo, nada (nem com o id na URL)', async () => {
    const naked = kidHeaders(ctx, kidA.profileId, kidA.accountId, [])
    expect((await get(`/hub/spaces/${schoolA.slug}`, naked)).status).toBe(404)
    const view = await json<MyWallsView>(await get('/hub/my-walls', naked))
    expect(view.walls).toEqual([])
    const publish = await publishFree(ctx, naked, schoolA.slug)
    expect(publish.status).toBe(403)
  })

  test('o vínculo forjado no navegador não vale: só o tipo do token, e o professor não publica', async () => {
    // Vínculo com o tipo errado (o token diria escola).
    const wrongKind = kidHeaders(ctx, kidA.profileId, kidA.accountId, [
      { i: schoolA.institutionId, k: 'parceira', r: 'aluno' },
    ])
    expect((await get(`/hub/spaces/${schoolA.slug}`, wrongKind)).status).toBe(404)
    // O professor lê o mural inteiro, mas não publica nem comenta.
    const teacher = studentHeaders(randomUUID(), {
      'x-auth-institutions': `${schoolA.institutionId}:escola:professor`,
    })
    expect((await get(`/hub/spaces/${schoolA.slug}`, teacher)).status).toBe(200)
    const all = await json<{ items: { slug: string }[] }>(
      await get(`/hub/spaces/${schoolA.slug}/channels`, teacher),
    )
    expect(all.items.map((c) => c.slug)).toEqual(['anos-iniciais', 'anos-finais', 'ensino-medio'])
    // O profissional da clínica não lê o mural (vê só as crianças que atende).
    const professional = studentHeaders(randomUUID(), {
      'x-auth-institutions': `${clinicB.institutionId}:clinica:profissional`,
    })
    expect((await get(`/hub/spaces/${clinicB.slug}`, professional)).status).toBe(404)
  })

  test('A encerrada: 404 para a criança (os posts ficam guardados)', async () => {
    const pub = await publishFree(ctx, kidA.headers, schoolA.slug)
    expect(pub.status).toBe(200)
    expect(
      (await syncWall(ctx, schoolA.institutionId, { kind: 'escola', status: 'encerrada' })).status,
    ).toBe(200)
    expect((await get(`/hub/spaces/${schoolA.slug}`, kidA.headers)).status).toBe(404)
    expect(ctx.threadRepo.threads.some((t) => t.authorId === kidA.profileId)).toBe(true)
    const view = await json<MyWallsView>(await get('/hub/my-walls', kidA.headers))
    expect(view.walls).toEqual([])
  })

  test('A pausada: lê e joga, não publica nem comenta', async () => {
    const pub = await publishFree(ctx, kidA.headers, schoolA.slug)
    const { thread } = await json<{ thread: { id: string } }>(pub)
    await syncWall(ctx, schoolA.institutionId, { kind: 'escola', status: 'pausada' })
    expect((await get(`/hub/spaces/${schoolA.slug}`, kidA.headers)).status).toBe(200)
    expect((await get(`/hub/threads/${thread.id}`, kidA.headers)).status).toBe(200)
    const again = await publishFree(ctx, kidA.headers, schoolA.slug)
    expect(again.status).toBe(403)
    expect((await json<{ error: { code: string } }>(again)).error.code).toBe('WALL_CLOSED')
    expect(
      (await post(`/hub/threads/${thread.id}/comments`, kidA.headers, { body: 'oi' })).status,
    ).toBe(403)
    const view = await json<MyWallsView>(await get('/hub/my-walls', kidA.headers))
    expect(view.walls[0]).toMatchObject({ paused: true, canPublish: false })
    expect(view.defaultWall).toBeNull()
  })

  test('a lista geral de servidores não tem nenhum mural de instituição (nem para a equipe)', async () => {
    for (const headers of [kidA.headers, adminHeaders()]) {
      const res = await get('/hub/spaces?audience=kids', headers)
      expect(res.status).toBe(200)
      const { items } = await json<{ items: { slug: string }[] }>(res)
      expect(
        items.some((s) => s.slug.startsWith('mural-') && s.slug !== 'mural-dos-criadores'),
      ).toBe(false)
    }
  })

  test('a escola sem o ano no vínculo: o mural abre com o recado e não publica', async () => {
    const noGrade = kid(ctx, () => [{ i: schoolA.institutionId, k: 'escola', r: 'aluno' }])
    const detail = await get(`/hub/spaces/${schoolA.slug}`, noGrade.headers)
    expect(detail.status).toBe(200)
    expect((await json<{ wall: { segment: null } }>(detail)).wall.segment).toBeNull()
    const channels = await json<{ items: unknown[] }>(
      await get(`/hub/spaces/${schoolA.slug}/channels`, noGrade.headers),
    )
    expect(channels.items).toEqual([])
    const publish = await publishFree(ctx, noGrade.headers, schoolA.slug)
    expect(publish.status).toBe(403)
    expect((await json<{ error: { code: string } }>(publish)).error.code).toBe('WALL_GRADE_MISSING')
  })

  test('my-walls é só da sessão de perfil Kids (403 KIDS_ONLY na conta adulta)', async () => {
    const adult = studentHeaders(randomUUID())
    const res = await get('/hub/my-walls', adult)
    expect(res.status).toBe(403)
    expect((await json<{ error: { code: string } }>(res)).error.code).toBe('KIDS_ONLY')
  })

  test('a sincronização só do consumidor institutions; corpo inválido = 400', async () => {
    const id = randomUUID()
    expect(
      (await syncWall(ctx, id, { kind: 'escola' }, { 'x-consumer-id': 'member-shell' })).status,
    ).toBe(403)
    expect(
      (await syncWall(ctx, id, { kind: 'escola' }, { 'x-internal-token': 'errado' })).status,
    ).toBe(401)
    const bad = await ctx.app.handle(
      new Request(`http://local/hub/internal/institution-walls/${id}`, {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'test-hub-internal-token-0001',
          'x-consumer-id': 'institutions',
        },
        body: JSON.stringify({ kind: 'escola', name: 'X', status: 'em_uso', version: 0 }),
      }),
    )
    expect(bad.status).toBe(400)
    // Em preparação nada nasce.
    const preparing = await syncWall(ctx, id, { kind: 'escola', status: 'preparando' })
    expect(await json(preparing)).toEqual({ applied: false, spaceSlug: null })
  })
})

describe('my-walls no micro-cache do acesso (o Kids lê em toda página)', () => {
  test('duas leituras seguidas fazem UMA chamada ao members', async () => {
    const ctx = buildApp({ accessCacheTtlMs: 60_000 })
    await seedCreatorsMural(ctx)
    const school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    const child = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    ctx.members.communitiesByUser.set(
      child.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const before = ctx.members.calls
    for (let i = 0; i < 2; i++) {
      const res = await ctx.app.handle(
        jsonRequest('GET', '/hub/my-walls', { headers: child.headers }),
      )
      expect(await json<MyWallsView>(res)).toMatchObject({
        creators: 'open',
        walls: [{ slug: 'mural-dos-criadores', canPublish: true }, { slug: school.slug }],
      })
    }
    expect(ctx.members.calls - before).toBe(1)
  })
})
