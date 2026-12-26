import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  adminHeaders,
  buildApp,
  jsonRequest,
  publishStudioRequest,
  studentHeaders,
} from '../helpers'

async function fixture() {
  const ctx = buildApp()
  const spaces = new Map<string, { id: string; channelId: string; posts: Map<AgeBand, string> }>()
  for (const slug of ['mural-dos-criadores', 'clube-dos-criadores']) {
    const space = await ctx.repo.createSpace({
      slug,
      name: slug,
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      requiresApproval: false,
      teaserWhenLocked: true,
      status: 'active',
      description: null,
      iconUrl: null,
      wallKind: slug === 'mural-dos-criadores' ? 'criadores' : null,
    })
    const channel = await ctx.repo.createChannel(space.id, {
      slug: 'parede',
      name: 'Parede',
      topic: null,
      postingPolicy: slug === 'mural-dos-criadores' ? 'staff_only' : 'members',
      accessConfig: null,
      requiresApproval: false,
      status: 'active',
    })
    const posts = new Map<AgeBand, string>()
    for (const band of AGE_BANDS) {
      const response = await ctx.app.handle(
        jsonRequest('POST', `/hub/channels/${channel.id}/threads`, {
          headers: adminHeaders(),
          body: { title: `Criação ${band}`, body: 'Veja este projeto.', targetAgeBand: band },
        }),
      )
      expect(response.status).toBe(201)
      const thread = (await response.json()) as { id: string }
      posts.set(band, thread.id)
      expect(ctx.threadRepo.threads.find((row) => row.id === thread.id)?.publishedKidsBand).toBe(
        band,
      )
    }
    spaces.set(slug, { id: space.id, channelId: channel.id, posts })
  }
  const learner = (band: AgeBand | null) => {
    const id = randomUUID(),
      accountId = randomUUID()
    ctx.members.personalBands.set(id, band)
    ctx.members.publicIdentities.set(id, { publicNickname: 'Criador', publicProfileEnabled: false })
    ctx.members.communitiesByUser.set(
      accountId,
      new Set(['estudio-completo', 'mural-dos-criadores', 'clube-dos-criadores']),
    )
    return {
      id,
      accountId,
      headers: studentHeaders(id, {
        'x-auth-account-id': accountId,
        'x-auth-kids-context': 'student',
        'x-auth-profile-name': 'Criador',
      }),
    }
  }
  return { ...ctx, spaces, learner }
}

test('um Mural e um Clube atendem sete faixas com os mesmos IDs e filtragem antes da paginação', async () => {
  const f = await fixture()
  expect(f.repo.spaces.length).toBe(2)
  for (const band of AGE_BANDS) {
    const viewer = f.learner(band)
    for (const [slug, space] of f.spaces) {
      const entry = await f.app.handle(
        jsonRequest('GET', `/hub/spaces/${slug}`, { headers: viewer.headers }),
      )
      expect(entry.status).toBe(200)
      const view = (await entry.json()) as {
        id: string
        audienceBand: AgeBand
        canInteract: boolean
      }
      expect(view.id).toBe(space.id)
      expect(view.audienceBand).toBe(band)
      // A Faísca convive no Mural; no Clube ela só lê.
      expect(view.canInteract).toBe(band !== 'faisca' || slug === 'mural-dos-criadores')
      const response = await f.app.handle(
        jsonRequest('GET', `/hub/channels/${space.channelId}/threads?limit=1`, {
          headers: viewer.headers,
        }),
      )
      expect(response.status).toBe(200)
      const page = (await response.json()) as {
        items: { id: string }[]
        audienceBand: AgeBand
        hasMore: boolean
      }
      expect(page.items.map((row) => row.id)).toEqual([space.posts.get(band)!])
      expect(page.audienceBand).toBe(band)
      expect(page.hasMore).toBe(false)
      for (const [other, id] of space.posts) {
        const detail = await f.app.handle(
          jsonRequest('GET', `/hub/threads/${id}`, { headers: viewer.headers }),
        )
        expect(detail.status).toBe(other === band ? 200 : 404)
        const comments = await f.app.handle(
          jsonRequest('GET', `/hub/threads/${id}/comments`, { headers: viewer.headers }),
        )
        expect(comments.status).toBe(other === band ? 200 : 404)
      }
    }
  }
})
test('Faísca não conversa no Clube; aluno não escolhe faixa por corpo; canal não desliga a mediação', async () => {
  const f = await fixture(),
    club = f.spaces.get('clube-dos-criadores')!
  for (const band of ['faisca', 'explorador', 'construtor', 'realizador'] as const) {
    const viewer = f.learner(band),
      threadId = club.posts.get(band)!
    const post = await f.app.handle(
      jsonRequest('POST', `/hub/channels/${club.channelId}/threads`, {
        headers: viewer.headers,
        body: {
          title: 'Minha ideia',
          body: 'Uma criação.',
          targetAgeBand: band === 'realizador' ? 'faisca' : 'realizador',
        },
      }),
    )
    expect(post.status).toBe(band === 'faisca' ? 403 : 201)
    if (post.status === 201) {
      const result = (await post.json()) as { id: string; status: string }
      expect(result.status).toBe('pending')
      expect(f.threadRepo.threads.find((row) => row.id === result.id)?.publishedKidsBand).toBe(band)
    }
    const comment = await f.app.handle(
      jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
        headers: viewer.headers,
        body: { body: 'Gostei desta parte.' },
      }),
    )
    expect(comment.status).toBe(band === 'faisca' ? 403 : 201)
    if (comment.status === 201)
      expect(((await comment.json()) as { status: string }).status).toBe('pending')
    const wrong = club.posts.get(band === 'realizador' ? 'construtor' : 'realizador')!
    const reaction = await f.app.handle(
      jsonRequest('POST', `/hub/threads/${wrong}/reactions`, {
        headers: viewer.headers,
        body: { emoji: '❤️' },
      }),
    )
    expect(reaction.status).toBe(404)
  }
})
test('faixa desconhecida e conta adulta comum não abrem comunidades Kids públicas', async () => {
  const f = await fixture()
  for (const headers of [f.learner(null).headers, studentHeaders(randomUUID())]) {
    const response = await f.app.handle(
      jsonRequest('GET', '/hub/spaces?audience=kids', { headers }),
    )
    expect(((await response.json()) as { items: unknown[] }).items).toEqual([])
  }
})
test('mudança de faixa aposenta cursor mesmo com o mesmo canal e preserva posts antigos', async () => {
  const f = await fixture(),
    viewer = f.learner('visionario'),
    club = f.spaces.get('clube-dos-criadores')!
  await f.app.handle(
    jsonRequest('POST', `/hub/channels/${club.channelId}/threads`, {
      headers: adminHeaders(),
      body: { title: 'Outro projeto', body: 'Outro exemplo.', targetAgeBand: 'visionario' },
    }),
  )
  const response = await f.app.handle(
    jsonRequest('GET', `/hub/channels/${club.channelId}/threads?limit=1`, {
      headers: viewer.headers,
    }),
  )
  const page = (await response.json()) as { nextCursor: string }
  expect(typeof page.nextCursor).toBe('string')
  f.members.personalBands.set(viewer.id, 'realizador')
  const changed = await f.app.handle(
    jsonRequest(
      'GET',
      `/hub/channels/${club.channelId}/threads?limit=1&cursor=${encodeURIComponent(page.nextCursor)}`,
      { headers: viewer.headers },
    ),
  )
  expect(changed.status).toBe(409)
  expect(((await changed.json()) as { error: { code: string } }).error.code).toBe(
    'MURAL_BAND_CHANGED',
  )
  const fresh = await f.app.handle(
    jsonRequest('GET', `/hub/channels/${club.channelId}/threads?limit=1`, {
      headers: viewer.headers,
    }),
  )
  expect(((await fresh.json()) as { items: { id: string }[] }).items.map((row) => row.id)).toEqual([
    club.posts.get('realizador')!,
  ])
  expect(
    f.threadRepo.threads.find((row) => row.id === club.posts.get('visionario'))?.publishedKidsBand,
  ).toBe('visionario')
})
test('reserva e post da faixa antiga não são devolvidos após aniversário no mesmo Mural', async () => {
  const f = await fixture(),
    viewer = f.learner('visionario')
  const path = '/hub/internal/showcase-thread-studio-standalone'
  const body = {
    spaceSlug: 'mural-dos-criadores',
    title: 'Meu projeto',
    description: 'Um projeto público.',
    sourceProjectId: 'project',
    clientIdempotencyKey: randomUUID(),
    playId: randomUUID(),
  }
  const initial = await publishStudioRequest(
    f.app,
    jsonRequest('POST', path, { headers: viewer.headers, body }),
  )
  expect(initial.status).toBe(200)
  const published = (await initial.json()) as { thread: { id: string } }
  expect(
    f.threadRepo.threads.find((row) => row.id === published.thread.id)?.publishedKidsBand,
  ).toBe('visionario')
  f.members.personalBands.set(viewer.id, 'realizador')
  const repeated = await publishStudioRequest(
    f.app,
    jsonRequest('POST', path, { headers: viewer.headers, body }),
  )
  expect(repeated.status >= 400).toBe(true)
  expect(((await repeated.json()) as { thread?: unknown }).thread).toBeUndefined()
  expect(
    f.threadRepo.threads.find((row) => row.id === published.thread.id)?.publishedKidsBand,
  ).toBe('visionario')
})

test('nova intenção após aniversário cria publicação na faixa atual e conserva a anterior', async () => {
  const f = await fixture(),
    viewer = f.learner('visionario')
  const path = '/hub/internal/showcase-thread-studio-standalone'
  const body = {
    spaceSlug: 'mural-dos-criadores',
    title: 'Meu projeto',
    description: 'Projeto',
    sourceProjectId: 'projeto-historico',
    clientIdempotencyKey: randomUUID(),
    playId: randomUUID(),
  }
  const send = (payload: typeof body) =>
    publishStudioRequest(
      f.app,
      jsonRequest('POST', path, { headers: viewer.headers, body: payload }),
    )
  const initial = await send(body)
  expect(initial.status).toBe(200)
  const old = (await initial.json()) as { thread: { id: string } }
  f.members.personalBands.set(viewer.id, 'realizador')
  const next = await send({ ...body, clientIdempotencyKey: randomUUID(), playId: randomUUID() })
  expect(next.status).toBe(200)
  const current = (await next.json()) as { thread: { id: string } }
  expect(current.thread.id === old.thread.id).toBe(false)
  expect(f.threadRepo.threads.find((t) => t.id === old.thread.id)?.publishedKidsBand).toBe(
    'visionario',
  )
  expect(f.threadRepo.threads.find((t) => t.id === current.thread.id)?.publishedKidsBand).toBe(
    'realizador',
  )
})

test('anexo pronto da outra faixa não é resolvido por URL direta', async () => {
  const f = await fixture(),
    space = f.spaces.get('clube-dos-criadores')!
  const registered = await f.app.handle(
    jsonRequest('POST', '/hub/attachments', {
      headers: adminHeaders(),
      body: {
        kind: 'image',
        storageRef: 'r2ugc:kids-band-test',
        mime: 'image/png',
        sizeBytes: 50,
        originalName: 'capa.png',
      },
    }),
  )
  expect(registered.status).toBe(201)
  const file = (await registered.json()) as { id: string }
  const created = await f.app.handle(
    jsonRequest('POST', `/hub/channels/${space.channelId}/threads`, {
      headers: adminHeaders(),
      body: {
        title: 'Capa',
        body: 'Projeto',
        targetAgeBand: 'realizador',
        attachmentIds: [file.id],
      },
    }),
  )
  expect(created.status).toBe(201)
  for (const band of ['visionario', 'realizador'] as const) {
    const response = await f.app.handle(
      jsonRequest('GET', `/hub/attachments/${file.id}/resolve`, {
        headers: f.learner(band).headers,
      }),
    )
    expect(response.status).toBe(band === 'realizador' ? 200 : 404)
    const body = (await response.json()) as { storageRef?: string }
    if (band === 'visionario') expect(body.storageRef).toBeUndefined()
  }
})
