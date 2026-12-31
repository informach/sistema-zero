import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { MyWallsView } from '@sistemazero/core/institutions'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'
import {
  approvedComment,
  type Ctx,
  channelOf,
  createWall,
  expectAuthorityUnavailable,
  expectSpaceNotFound,
  json,
  kid,
  kidHeaders,
  publishApprovedFree,
  seedCreatorsMural,
  seedWallComment,
  seedWallGame,
  syncWall,
  wallSnapshot,
} from '../institution-walls'

/**
 * O mural de cada instituição está CONTIDO: a F1 não tem produtor atual de autoridade institucional
 * e as claims históricas do token não bastam (`AccessResolutionService.wallAccess`). Caminho por
 * caminho (servidor, canais, lista, detalhe, comentários, comentar, editar, reagir, denunciar,
 * marcar como visto, anexo, publicar e trocar para lá), NINGUÉM alcança um espaço de instituição:
 * nem a criança do vínculo, nem a de outra instituição, nem quem trabalha nela, nem a equipe. Nada
 * do que já estava lá vaza, e o Mural dos Criadores segue funcionando nos mesmos cenários.
 */
const SECRETS = ['Jogo guardado', 'Descrição guardada', 'Comentário guardado', 'fase-do-mural']

describe('mural de cada instituição: contido, caminho por caminho', () => {
  let ctx: Ctx
  let schoolA: { institutionId: string; slug: string }
  let clinicB: { institutionId: string; slug: string }
  let partnerC: { institutionId: string; slug: string }
  let kidA: ReturnType<typeof kid>
  let kidB: ReturnType<typeof kid>
  let kidC: ReturnType<typeof kid>
  let walls: {
    slug: string
    channelSlug: string
    owner: ReturnType<typeof kid>
    thread: Awaited<ReturnType<typeof seedWallGame>>
    commentId: string
    attachmentId: string
  }[]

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

    // O que já estava em cada mural antes da contenção: um jogo e um comentário com anexo.
    walls = []
    for (const [wall, channelSlug, owner] of [
      [schoolA, 'anos-finais', kidA],
      [clinicB, 'parede', kidB],
      [partnerC, 'parede', kidC],
    ] as const) {
      const thread = await seedWallGame(ctx, wall.slug, channelSlug, owner, {
        authorGrade: wall === schoolA ? 'ef6' : null,
      })
      const { comment, attachmentId } = await seedWallComment(ctx, thread, owner, {
        withAttachment: true,
      })
      if (!attachmentId) throw new Error('fixture: anexo do mural ausente')
      walls.push({
        slug: wall.slug,
        channelSlug,
        owner,
        thread,
        commentId: comment.id,
        attachmentId,
      })
    }
  })

  const get = (path: string, headers: Record<string, string>) =>
    ctx.app.handle(jsonRequest('GET', path, { headers }))
  const post = (path: string, headers: Record<string, string>, body: unknown = {}) =>
    ctx.app.handle(jsonRequest('POST', path, { headers, body }))
  const patch = (path: string, headers: Record<string, string>, body: unknown) =>
    ctx.app.handle(jsonRequest('PATCH', path, { headers, body }))
  const teacher = () =>
    studentHeaders(randomUUID(), {
      'x-auth-institutions': `${schoolA.institutionId}:escola:professor`,
    })
  const manager = () =>
    studentHeaders(randomUUID(), {
      'x-auth-institutions': `${schoolA.institutionId}:escola:gestao`,
    })
  const coordinator = () =>
    studentHeaders(randomUUID(), {
      'x-auth-institutions': `${clinicB.institutionId}:clinica:coordenacao`,
    })

  /** Todos os caminhos de leitura e interação de um mural, para um ator: recusa sem vazar. */
  async function expectWallUnreachable(headers: Record<string, string>) {
    for (const wall of walls) {
      // O servidor e os canais: 404 SPACE_NOT_FOUND (nem a existência se confirma).
      await expectSpaceNotFound(await get(`/hub/spaces/${wall.slug}`, headers))
      await expectSpaceNotFound(await get(`/hub/spaces/${wall.slug}/channels`, headers))
      // Todos os canais do servidor (na escola, os três segmentos): lista e "marcar como visto".
      const space = ctx.repo.spaces.find((s) => s.slug === wall.slug)
      const channels = ctx.repo.channels.filter((c) => c.spaceId === space?.id)
      expect(channels.length).toBe(wall.slug === schoolA.slug ? 3 : 1)
      for (const channel of channels) {
        for (const query of ['', '?mine=1', '?sort=recent', '?sort=plays'])
          await expectAuthorityUnavailable(
            await get(`/hub/channels/${channel.id}/threads${query}`, headers),
          )
        await expectAuthorityUnavailable(await post(`/hub/channels/${channel.id}/seen`, headers))
        await expectAuthorityUnavailable(
          await post(`/hub/channels/${channel.id}/threads`, headers, {
            title: 'Entrar pelo fórum',
            body: 'Tópico comum no mural',
          }),
        )
      }
      // Detalhe, comentários, comentar, editar e reagir (no post e no comentário).
      const { thread, commentId } = wall
      await expectAuthorityUnavailable(await get(`/hub/threads/${thread.id}`, headers))
      await expectAuthorityUnavailable(await get(`/hub/threads/${thread.id}/comments`, headers))
      await expectAuthorityUnavailable(
        await post(`/hub/threads/${thread.id}/comments`, headers, { body: 'oi' }),
      )
      await expectAuthorityUnavailable(
        await patch(`/hub/threads/${thread.id}`, headers, { body: 'outro texto', version: 0 }),
      )
      await expectAuthorityUnavailable(
        await patch(`/hub/comments/${commentId}`, headers, { body: 'outro texto', version: 0 }),
      )
      await expectAuthorityUnavailable(
        await post(`/hub/threads/${thread.id}/reactions`, headers, { emoji: '👍' }),
      )
      await expectAuthorityUnavailable(
        await post(`/hub/comments/${commentId}/reactions`, headers, { emoji: '👍' }),
      )
      // O anexo do comentário.
      await expectAuthorityUnavailable(
        await get(`/hub/attachments/${wall.attachmentId}/resolve`, headers),
      )
      // Denunciar: a denúncia pública do Hub está fora do ar para qualquer espaço (canal protegido).
      for (const path of [
        `/hub/threads/${thread.id}/report`,
        `/hub/comments/${commentId}/report`,
      ]) {
        const report = await post(path, headers, { reason: 'não' })
        expect(report.status).toBe(503)
        expect((await json<{ error: { code: string } }>(report)).error.code).toBe(
          'PROTECTED_REPORT_UNAVAILABLE',
        )
      }
    }
  }

  test('caminho por caminho, ninguém alcança o mural: a criança do vínculo, a de outra instituição, quem trabalha nela e a equipe', async () => {
    const before = wallSnapshot(ctx)
    const actors: Record<string, string>[] = [
      kidA.headers,
      kidB.headers,
      kidC.headers,
      teacher(),
      manager(),
      coordinator(),
      adminHeaders(),
      adminHeaders({ 'x-auth-user-role': 'staff' }),
    ]
    for (const headers of actors) await expectWallUnreachable(headers)
    // Nada mudou nem foi criado: sem reação, comentário, leitura marcada, denúncia ou marca.
    expect(wallSnapshot(ctx)).toBe(before)
    expect(ctx.reactionRepo.rows).toHaveLength(0)
    expect(ctx.moderationRepo.reports).toHaveLength(0)
    expect(ctx.readStateRepo.rows.size).toBe(0)
    expect(ctx.threadRepo.comments).toHaveLength(walls.length)
  })

  test('nenhuma lista devolve o que está guardado nos murais: servidores, sino e avisos', async () => {
    for (const headers of [kidA.headers, kidB.headers, teacher(), adminHeaders()]) {
      for (const path of ['/hub/spaces?audience=kids', '/hub/spaces?audience=adult']) {
        const res = await get(path, headers)
        expect(res.status).toBe(200)
        const text = await res.text()
        for (const wall of walls) expect(text).not.toContain(wall.slug)
        for (const secret of SECRETS) expect(text).not.toContain(secret)
        expect(text).not.toContain('Colégio Araucária')
        expect(text).not.toContain('Clínica Girassol')
      }
      // Os avisos da moderação nunca trazem o conteúdo de outra pessoa nem o do mural.
      const notices = await get('/hub/my-moderation', headers)
      expect(await json(notices)).toEqual({
        unseen: 0,
        reportsState: 'protected_hold',
        reports: [],
        removed: [],
      })
    }
    // O sino de respostas de quem não escreveu lá não mostra nada dos murais.
    for (const headers of [kidB.headers, teacher(), adminHeaders()]) {
      const response = await get('/hub/my-threads', headers)
      if (response.status !== 200)
        throw new Error(`my-threads: ${response.status} ${await response.text()}`)
      const mine = await json<{ items: { id: string }[] }>(response)
      expect(mine.items.map((t) => t.id)).not.toContain(walls[0]?.thread.id)
    }
  })

  test('publicar no mural da instituição é recusado para todo vínculo (ou sem ele, ou forjado), e nada nasce', async () => {
    const before = wallSnapshot(ctx)
    // Com o vínculo de aluno daquela instituição: a contenção (503, o erro documentado).
    for (const [child, wall] of [
      [kidA, schoolA],
      [kidB, clinicB],
      [kidC, partnerC],
    ] as const)
      await expectAuthorityUnavailable(await publishApprovedFree(ctx, child.headers, wall.slug))
    // Sem o vínculo (outra instituição, cabeçalho ausente, tipo errado no token, mural que não
    // existe): 403 WALL_CLOSED, o mesmo código para qualquer motivo.
    const naked = kidHeaders(ctx, kidA.profileId, kidA.accountId, [])
    const wrongKind = kidHeaders(ctx, kidA.profileId, kidA.accountId, [
      { i: schoolA.institutionId, k: 'parceira', r: 'aluno' },
    ])
    for (const headers of [naked, wrongKind]) {
      await expectSpaceNotFound(await get(`/hub/spaces/${schoolA.slug}`, headers))
      await expectSpaceNotFound(await get(`/hub/spaces/${schoolA.slug}/channels`, headers))
      expect(await json<MyWallsView>(await get('/hub/my-walls', headers))).toEqual({
        creators: 'locked',
        walls: [],
        defaultWall: null,
      })
    }
    for (const [headers, slug] of [
      [kidA.headers, clinicB.slug],
      [kidA.headers, partnerC.slug],
      [kidB.headers, schoolA.slug],
      [naked, schoolA.slug],
      [wrongKind, schoolA.slug],
      [kidA.headers, `mural-${randomUUID()}`],
    ] as const) {
      const publish = await publishApprovedFree(ctx, headers, slug)
      expect(publish.status).toBe(403)
      expect(await json(publish)).toEqual({
        error: { code: 'WALL_CLOSED', message: 'Este mural não está aberto para publicar agora.' },
      })
    }
    // A escola sem o ano no vínculo cai na mesma contenção (antes era WALL_GRADE_MISSING).
    const noGrade = kid(ctx, () => [{ i: schoolA.institutionId, k: 'escola', r: 'aluno' }])
    await expectSpaceNotFound(await get(`/hub/spaces/${schoolA.slug}`, noGrade.headers))
    await expectSpaceNotFound(await get(`/hub/spaces/${schoolA.slug}/channels`, noGrade.headers))
    await expectAuthorityUnavailable(await publishApprovedFree(ctx, noGrade.headers, schoolA.slug))
    // Quem trabalha na instituição não é aluno: não publica.
    expect((await publishApprovedFree(ctx, teacher(), schoolA.slug)).status).toBe(403)
    expect(wallSnapshot(ctx)).toBe(before)
    expect(ctx.threadRepo.threads).toHaveLength(walls.length)
    expect(ctx.members.standaloneShowcases).toHaveLength(0)
  })

  test('trocar um jogo para um mural de instituição é recusado e o post fica onde está', async () => {
    ctx.members.communitiesByUser.set(
      kidA.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const pub = await publishApprovedFree(ctx, kidA.headers, 'mural-dos-criadores')
    expect(pub.status).toBe(200)
    const { thread } = await json<{ thread: { id: string; playId: string; channelId: string } }>(
      pub,
    )
    const before = wallSnapshot(ctx)
    // Para o mural do próprio vínculo: a contenção. Para os outros: WALL_CLOSED.
    await expectAuthorityUnavailable(
      await post('/hub/internal/showcase-move', kidA.headers, {
        playId: thread.playId,
        spaceSlug: schoolA.slug,
      }),
    )
    for (const other of [clinicB, partnerC]) {
      const moved = await post('/hub/internal/showcase-move', kidA.headers, {
        playId: thread.playId,
        spaceSlug: other.slug,
      })
      expect(moved.status).toBe(403)
      expect((await json<{ error: { code: string } }>(moved)).error.code).toBe('WALL_CLOSED')
    }
    // O jogo que já estava na escola também não vai para outro mural de instituição.
    const stored = walls[0]?.thread
    if (!stored) throw new Error('fixture: jogo da escola ausente')
    const across = await post('/hub/internal/showcase-move', kidA.headers, {
      playId: stored.playId,
      spaceSlug: clinicB.slug,
    })
    expect(across.status).toBe(403)
    expect((await json<{ error: { code: string } }>(across)).error.code).toBe('WALL_CLOSED')
    expect(wallSnapshot(ctx)).toBe(before)
    expect(ctx.threadRepo.threads.find((t) => t.id === thread.id)?.channelId).toBe(thread.channelId)
    expect(ctx.threadRepo.threads.find((t) => t.id === stored.id)?.channelId).toBe(stored.channelId)
  })

  test('my-walls nunca lista mural de instituição: só o Mural dos Criadores, aberto ou fechado', async () => {
    // Com o vínculo e sem o Mural dos Criadores: nada a mostrar nem onde publicar.
    const locked = await get('/hub/my-walls', kidA.headers)
    expect(locked.status).toBe(200)
    expect(await json<MyWallsView>(locked)).toEqual({
      creators: 'locked',
      walls: [],
      defaultWall: null,
    })
    // Com o Mural dos Criadores: só ele, e ele é o padrão do Compartilhar.
    ctx.members.communitiesByUser.set(
      kidA.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const creatorsOnly: MyWallsView = {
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
    }
    expect(await json<MyWallsView>(await get('/hub/my-walls', kidA.headers))).toEqual(creatorsOnly)
    // A clínica com a autorização da família e a parceira: igual.
    for (const child of [kidB, kidC]) {
      ctx.members.communitiesByUser.set(
        child.accountId,
        new Set(['estudio-completo', 'mural-dos-criadores']),
      )
      expect(await json<MyWallsView>(await get('/hub/my-walls', child.headers))).toEqual(
        creatorsOnly,
      )
    }
  })

  test('nenhum estado da instituição reabre o mural: pausada, encerrada e de volta em uso', async () => {
    const stored = walls[0]?.thread
    if (!stored) throw new Error('fixture: jogo da escola ausente')
    for (const status of ['pausada', 'em_uso', 'encerrada'] as const) {
      expect((await syncWall(ctx, schoolA.institutionId, { kind: 'escola', status })).status).toBe(
        200,
      )
      await expectSpaceNotFound(await get(`/hub/spaces/${schoolA.slug}`, kidA.headers))
      await expectSpaceNotFound(await get(`/hub/spaces/${schoolA.slug}/channels`, kidA.headers))
      expect((await json<MyWallsView>(await get('/hub/my-walls', kidA.headers))).walls).toEqual([])
      const publish = await publishApprovedFree(ctx, kidA.headers, schoolA.slug)
      const read = await get(`/hub/threads/${stored.id}`, kidA.headers)
      if (status === 'encerrada') {
        // Encerrada: o servidor e os canais saíram do ar; publicar responde como mural fechado e
        // o post guardado como canal inexistente.
        expect(publish.status).toBe(403)
        expect((await json<{ error: { code: string } }>(publish)).error.code).toBe('WALL_CLOSED')
        expect(read.status).toBe(404)
        expect((await json<{ error: { code: string } }>(read)).error.code).toBe('CHANNEL_NOT_FOUND')
      } else {
        // Em uso ou pausada: a contenção (antes, a pausada ainda lia e jogava).
        await expectAuthorityUnavailable(publish)
        await expectAuthorityUnavailable(read)
      }
    }
    // Os posts ficam guardados (a contenção não apaga nada).
    expect(ctx.threadRepo.threads.find((t) => t.id === stored.id)?.status).toBe('visible')
  })

  test('a lista geral de servidores não tem nenhum mural de instituição (nem para a equipe)', async () => {
    for (const headers of [kidA.headers, adminHeaders()]) {
      const res = await get('/hub/spaces?audience=kids', headers)
      expect(res.status).toBe(200)
      const { items } = await json<{ items: { slug: string }[] }>(res)
      expect(items.map((s) => s.slug)).toEqual(['mural-dos-criadores'])
    }
  })

  test('o Mural dos Criadores segue funcionando para a criança com vínculo de instituição', async () => {
    ctx.members.communitiesByUser.set(
      kidA.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const friend = kid(ctx, () => [{ i: clinicB.institutionId, k: 'clinica', r: 'aluno' }])
    ctx.members.communitiesByUser.set(friend.accountId, new Set(['mural-dos-criadores']))
    const pub = await publishApprovedFree(ctx, kidA.headers, 'mural-dos-criadores', {
      title: 'Meu jogo no Mural',
    })
    expect(pub.status).toBe(200)
    const { thread } = await json<{ thread: { id: string; channelId: string } }>(pub)
    const parede = channelOf(ctx, 'mural-dos-criadores', 'parede')
    expect(thread.channelId).toBe(parede.id)
    // O servidor, os canais, a lista, o detalhe, comentar, reagir e marcar como visto.
    const detail = await get('/hub/spaces/mural-dos-criadores', friend.headers)
    expect(detail.status).toBe(200)
    expect(await json(detail)).toMatchObject({
      locked: false,
      canInteract: true,
      wall: { kind: 'criadores', institution: null, segment: null, grades: [], paused: false },
    })
    const channels = await json<{ items: { slug: string }[] }>(
      await get('/hub/spaces/mural-dos-criadores/channels', friend.headers),
    )
    expect(channels.items.map((c) => c.slug)).toEqual(['parede'])
    const listed = await json<{ items: { id: string; title: string }[] }>(
      await get(`/hub/channels/${parede.id}/threads`, friend.headers),
    )
    expect(listed.items).toMatchObject([{ id: thread.id, title: 'Meu jogo no Mural' }])
    expect((await get(`/hub/threads/${thread.id}`, friend.headers)).status).toBe(200)
    const commentId = await approvedComment(ctx, friend.headers, thread.id, 'Que jogo legal!')
    const comments = await json<{ items: { id: string }[] }>(
      await get(`/hub/threads/${thread.id}/comments`, kidA.headers),
    )
    expect(comments.items.map((c) => c.id)).toEqual([commentId])
    expect(
      (await post(`/hub/threads/${thread.id}/reactions`, friend.headers, { emoji: '👍' })).status,
    ).toBe(200)
    expect((await post(`/hub/channels/${parede.id}/seen`, friend.headers)).status).toBe(200)
    expect(ctx.reactionRepo.rows).toHaveLength(1)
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

describe('my-walls sem permissão guardada (o Kids lê em toda página)', () => {
  test('a leitura seguinte à revogação já fecha o Mural dos Criadores, mesmo com TTL configurado', async () => {
    const ctx = buildApp({ accessCacheTtlMs: 60_000 })
    await seedCreatorsMural(ctx)
    const school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    const child = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    ctx.members.communitiesByUser.set(
      child.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const read = async () =>
      json<MyWallsView>(
        await ctx.app.handle(jsonRequest('GET', '/hub/my-walls', { headers: child.headers })),
      )
    const before = ctx.members.calls
    for (let i = 0; i < 2; i++)
      expect(await read()).toMatchObject({
        creators: 'open',
        walls: [{ slug: 'mural-dos-criadores', canPublish: true }],
        defaultWall: 'mural-dos-criadores',
      })
    // Não há cache de permissão: cada leitura consulta a fonte qualificada de novo.
    const perRead = (ctx.members.calls - before) / 2
    expect(perRead).toBe(1)
    // O detalhe também usa uma única prova, sem herdar as permissões da listagem.
    const detailCalls = ctx.members.calls
    const detail = await ctx.app.handle(
      jsonRequest('GET', '/hub/spaces/mural-dos-criadores', { headers: child.headers }),
    )
    expect(detail.status).toBe(200)
    expect(ctx.members.calls - detailCalls).toBe(1)
    expect(await detail.json()).toMatchObject({
      audienceBand: 'construtor',
      locked: false,
      canInteract: true,
    })
    const detailNow = async (status = 200) => {
      const calls = ctx.members.calls
      const response = await ctx.app.handle(
        jsonRequest('GET', '/hub/spaces/mural-dos-criadores', { headers: child.headers }),
      )
      expect(response.status).toBe(status)
      expect(ctx.members.calls - calls).toBe(1)
      return response.json()
    }
    ctx.members.communitiesByUser.set(child.accountId, new Set(['mural-dos-criadores-visitante']))
    expect(await read()).toMatchObject({ creators: 'open', walls: [{ canPublish: false }] })
    expect(await detailNow()).toMatchObject({ locked: false, canInteract: false })
    // A licença do Mural acaba: a leitura seguinte já responde fechado, sem esperar o TTL.
    ctx.members.communitiesByUser.set(child.accountId, new Set(['estudio-completo']))
    const beforeRevocationRead = ctx.members.calls
    expect(await read()).toEqual({ creators: 'locked', walls: [], defaultWall: null })
    expect(ctx.members.calls - beforeRevocationRead).toBe(1)
    expect(await detailNow()).toMatchObject({ locked: true, canInteract: false })
    ctx.members.communitiesByUser.set(child.accountId, new Set(['mural-dos-criadores']))
    ctx.members.personalBands.set(child.profileId, null)
    await detailNow(404)
    ctx.members.personalBands.set(child.profileId, 'faisca')
    expect(await detailNow()).toMatchObject({ audienceBand: 'faisca', locked: false })
  })
})
