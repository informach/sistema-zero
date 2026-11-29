import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { MyWallsView } from '@sistemazero/core/institutions'
import { buildApp, jsonRequest } from '../helpers'
import {
  approvedComment,
  type Ctx,
  channelOf,
  createWall,
  json,
  kid,
  publishFree,
  syncWall,
} from '../institution-walls'

/**
 * O mural da clínica (lote 17, regras adotadas 61 e 62): começa desligado, cada família autoriza,
 * e tirar a autorização tira da vista os jogos e os comentários daquela criança na hora.
 */
describe('mural da clínica: interruptor e autorização da família', () => {
  let ctx: Ctx
  let clinicId: string
  let slug: string
  let first: ReturnType<typeof kid>
  let second: ReturnType<typeof kid>

  beforeEach(async () => {
    ctx = buildApp()
    clinicId = randomUUID()
    first = kid(ctx, () => [{ i: clinicId, k: 'clinica', r: 'aluno' }])
    second = kid(ctx, () => [{ i: clinicId, k: 'clinica', r: 'aluno' }])
    slug = (
      await createWall(
        ctx,
        { kind: 'clinica', name: 'Clínica Girassol', muralOn: false, participants: [] },
        clinicId,
      )
    ).slug
  })

  const get = (path: string, headers: Record<string, string>) =>
    ctx.app.handle(jsonRequest('GET', path, { headers }))
  const walls = async (headers: Record<string, string>) =>
    json<MyWallsView>(await get('/hub/my-walls', headers))

  test('desligada com autorização: nada', async () => {
    await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      muralOn: false,
      participants: [first.profileId],
    })
    expect((await get(`/hub/spaces/${slug}`, first.headers)).status).toBe(404)
    expect((await walls(first.headers)).walls).toEqual([])
    const publish = await publishFree(ctx, first.headers, slug)
    expect((await json<{ error: { code: string } }>(publish)).error.code).toBe('WALL_CLOSED')
  })

  test('ligada sem autorização: nada', async () => {
    await syncWall(ctx, clinicId, { kind: 'clinica', name: 'Clínica Girassol', participants: [] })
    expect((await get(`/hub/spaces/${slug}`, first.headers)).status).toBe(404)
    expect((await walls(first.headers)).walls).toEqual([])
    const publish = await publishFree(ctx, first.headers, slug)
    expect(publish.status).toBe(403)
  })

  test('ligada com autorização: vê e publica (um mural só, o `parede`)', async () => {
    await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [first.profileId],
    })
    const detail = await get(`/hub/spaces/${slug}`, first.headers)
    expect(detail.status).toBe(200)
    expect((await json<{ wall: object }>(detail)).wall).toMatchObject({
      kind: 'instituicao',
      institution: { id: clinicId, kind: 'clinica', name: 'Clínica Girassol' },
      segment: null,
      grades: [],
      paused: false,
    })
    const publish = await publishFree(ctx, first.headers, slug)
    expect(publish.status).toBe(200)
    const { thread } = await json<{ thread: { channelId: string; authorGrade: null } }>(publish)
    expect(thread.channelId).toBe(channelOf(ctx, slug, 'parede').id)
    expect(thread.authorGrade).toBeNull()
    expect((await walls(first.headers)).walls).toMatchObject([
      { slug, kind: 'instituicao', canPublish: true, segment: null },
    ])
  })

  test('tirar a autorização tira os jogos e os comentários da criança da vista dos outros', async () => {
    await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [first.profileId, second.profileId],
    })
    const firstPost = await json<{ thread: { id: string } }>(
      await publishFree(ctx, first.headers, slug),
    )
    const secondPost = await json<{ thread: { id: string } }>(
      await publishFree(ctx, second.headers, slug),
    )
    const firstComment = await approvedComment(
      ctx,
      first.headers,
      secondPost.thread.id,
      'Muito bom!',
    )
    const parede = channelOf(ctx, slug, 'parede')
    const listed = async () =>
      (
        await json<{ items: { id: string }[] }>(
          await get(`/hub/channels/${parede.id}/threads`, second.headers),
        )
      ).items.map((t) => t.id)
    expect(await listed()).toContain(firstPost.thread.id)

    // A família da primeira criança tira a autorização: a sincronização troca a lista.
    await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [second.profileId],
    })
    expect(await listed()).toEqual([secondPost.thread.id])
    expect((await get(`/hub/threads/${firstPost.thread.id}`, second.headers)).status).toBe(404)
    const comments = await json<{ items: { id: string }[] }>(
      await get(`/hub/threads/${secondPost.thread.id}/comments`, second.headers),
    )
    expect(comments.items.map((c) => c.id)).not.toContain(firstComment)
    // Nem reagir nem denunciar o que saiu da vista.
    const react = await ctx.app.handle(
      jsonRequest('POST', `/hub/comments/${firstComment}/reactions`, {
        headers: second.headers,
        body: { emoji: '👍' },
      }),
    )
    expect(react.status).toBe(404)
    // E a primeira criança deixa de ver o mural.
    expect((await get(`/hub/spaces/${slug}`, first.headers)).status).toBe(404)
  })

  test('versão antiga ignorada (a mais nova já chegou)', async () => {
    const newer = Date.now() + 10_000_000
    const applied = await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [first.profileId],
      version: newer,
    })
    expect(await json(applied)).toEqual({ applied: true, spaceSlug: slug })
    const stale = await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Outro nome',
      muralOn: false,
      participants: [],
      version: newer - 1,
    })
    expect(await json(stale)).toEqual({ applied: false, spaceSlug: slug })
    expect((await get(`/hub/spaces/${slug}`, first.headers)).status).toBe(200)
    const same = await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [],
      version: newer,
    })
    expect(await json(same)).toEqual({ applied: false, spaceSlug: slug })
    expect(ctx.repo.spaces.find((s) => s.slug === slug)?.name).toBe('Clínica Girassol')
  })
})
