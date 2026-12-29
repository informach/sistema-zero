import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { MyWallsView } from '@sistemazero/core/institutions'
import { buildApp, jsonRequest } from '../helpers'
import {
  type Ctx,
  channelOf,
  createWall,
  expectAuthorityUnavailable,
  expectSpaceNotFound,
  json,
  kid,
  publishFree,
  seedWallComment,
  seedWallGame,
  syncWall,
  wallSnapshot,
} from '../institution-walls'

/**
 * O mural da clínica (lote 17, regras adotadas 61 e 62) está CONTIDO com os demais murais de
 * instituição: o interruptor e a autorização da família continuam sendo sincronizados (o código
 * segue dormente), mas nenhuma combinação deles abre o mural, e a lista de participantes não
 * decide mais o que alguém vê: ninguém vê nada.
 */
describe('mural da clínica: nem o interruptor nem a autorização da família abrem o mural contido', () => {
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

  // As três combinações que o lote 17 distinguia. Só a última abria o mural; hoje, nenhuma.
  for (const [name, muralOn, authorized] of [
    ['desligada com autorização', false, true],
    ['ligada sem autorização', true, false],
    ['ligada com autorização', true, true],
  ] as const)
    test(`${name}: nada (nem ver, nem listar, nem publicar)`, async () => {
      const synced = await syncWall(ctx, clinicId, {
        kind: 'clinica',
        name: 'Clínica Girassol',
        muralOn,
        participants: authorized ? [first.profileId] : [],
      })
      expect(await json(synced)).toEqual({ applied: true, spaceSlug: slug })
      // A sincronização foi gravada (o estado dormente segue fiel ao `institutions`).
      expect(await ctx.wallRepo.isParticipant(spaceId(), first.profileId)).toBe(authorized)
      const before = wallSnapshot(ctx)
      await expectSpaceNotFound(await get(`/hub/spaces/${slug}`, first.headers))
      await expectSpaceNotFound(await get(`/hub/spaces/${slug}/channels`, first.headers))
      await expectAuthorityUnavailable(
        await get(`/hub/channels/${channelOf(ctx, slug, 'parede').id}/threads`, first.headers),
      )
      expect(await walls(first.headers)).toEqual({
        creators: 'locked',
        walls: [],
        defaultWall: null,
      })
      await expectAuthorityUnavailable(await publishFree(ctx, first.headers, slug))
      expect(ctx.threadRepo.threads).toHaveLength(0)
      expect(wallSnapshot(ctx)).toBe(before)
    })

  const spaceId = () => {
    const space = ctx.repo.spaces.find((s) => s.slug === slug)
    if (!space) throw new Error('mural da clínica não nasceu')
    return space.id
  }

  test('com ou sem a autorização, ninguém vê os jogos nem os comentários guardados (nem os próprios)', async () => {
    await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [first.profileId, second.profileId],
    })
    // O que as duas crianças já tinham no mural antes da contenção.
    const firstPost = await seedWallGame(ctx, slug, 'parede', first, { title: 'Jogo da primeira' })
    const secondPost = await seedWallGame(ctx, slug, 'parede', second, { title: 'Jogo da segunda' })
    const { comment: firstComment } = await seedWallComment(ctx, secondPost, first, {
      body: 'Muito bom!',
    })
    const parede = channelOf(ctx, slug, 'parede')
    const before = wallSnapshot(ctx)

    async function nothingVisible() {
      for (const child of [first, second]) {
        await expectSpaceNotFound(await get(`/hub/spaces/${slug}`, child.headers))
        await expectAuthorityUnavailable(
          await get(`/hub/channels/${parede.id}/threads`, child.headers),
        )
        for (const post of [firstPost, secondPost]) {
          await expectAuthorityUnavailable(await get(`/hub/threads/${post.id}`, child.headers))
          await expectAuthorityUnavailable(
            await get(`/hub/threads/${post.id}/comments`, child.headers),
          )
        }
        // Nem reagir ao que está guardado.
        await expectAuthorityUnavailable(
          await ctx.app.handle(
            jsonRequest('POST', `/hub/comments/${firstComment.id}/reactions`, {
              headers: child.headers,
              body: { emoji: '👍' },
            }),
          ),
        )
        expect((await walls(child.headers)).walls).toEqual([])
      }
    }
    // As duas participam: nada.
    await nothingVisible()
    // A família da primeira criança tira a autorização: a sincronização troca a lista, e segue
    // nada para as duas (a lista de participantes não reabre nem estreita um mural contido).
    await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [second.profileId],
    })
    expect(await ctx.wallRepo.isParticipant(spaceId(), first.profileId)).toBe(false)
    expect(await ctx.wallRepo.isParticipant(spaceId(), second.profileId)).toBe(true)
    await nothingVisible()
    expect(wallSnapshot(ctx)).toBe(before)
    expect(ctx.reactionRepo.rows).toHaveLength(0)
  })

  test('versão antiga ignorada (a mais nova já chegou), e o mural segue fechado', async () => {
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
    // A versão antiga não tirou a autorização gravada pela mais nova.
    expect(await ctx.wallRepo.isParticipant(spaceId(), first.profileId)).toBe(true)
    await expectSpaceNotFound(await get(`/hub/spaces/${slug}`, first.headers))
    const same = await syncWall(ctx, clinicId, {
      kind: 'clinica',
      name: 'Clínica Girassol',
      participants: [],
      version: newer,
    })
    expect(await json(same)).toEqual({ applied: false, spaceSlug: slug })
    expect(await ctx.wallRepo.isParticipant(spaceId(), first.profileId)).toBe(true)
    expect(ctx.repo.spaces.find((s) => s.slug === slug)?.name).toBe('Clínica Girassol')
  })
})
