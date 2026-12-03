import { test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'
import { channelOf, createWall, kid, publishFree, seedCreatorsMural, syncWall } from '../institution-walls'

test('explore', async () => {
  const ctx = buildApp()
  await seedCreatorsMural(ctx)
  const school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
  const clinicId = randomUUID()
  const kidA = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
  const kidB = kid(ctx, () => [{ i: clinicId, k: 'clinica', r: 'aluno' }])
  const clinic = await createWall(ctx, { kind: 'clinica', name: 'Clínica', participants: [kidB.profileId] }, clinicId)
  const ch = channelOf(ctx, school.slug, 'anos-finais')
  const now = new Date()
  const { thread } = await ctx.threadRepo.createShowcaseThread({
    id: randomUUID(), channelId: ch.id, authorId: kidA.profileId, authorAccountId: kidA.accountId,
    authorDisplayName: 'Sofia', authorPublic: false, title: 'Jogo da escola', slug: 'jogo-escola', body: 'Segredo da escola',
    coverImageUrl: null, playId: randomUUID(), idempotencyKey: randomUUID(), authorGrade: 'ef6', now,
  })
  const comment = await ctx.threadRepo.createComment({ id: randomUUID(), threadId: thread.id, expectedChannelId: ch.id, allowLocked: false,
    authorId: kidA.profileId, authorAccountId: kidA.accountId, authorDisplayName: 'Sofia', authorPublic: false, body: 'Comentário da escola', status: 'visible', replyToId: null, attachmentIds: [], now })
  const show = async (label: string, method: string, path: string, headers: Record<string,string>, body?: unknown) => {
    const res = await ctx.app.handle(jsonRequest(method, path, { headers, ...(body===undefined?{}:{body}) }))
    const text = await res.text()
    console.log(label.padEnd(34), method, res.status, text.slice(0, 160))
  }
  const teacher = studentHeaders(randomUUID(), { 'x-auth-institutions': `${school.institutionId}:escola:professor` })
  for (const [who, h] of [['admin', adminHeaders()]] as const) {
    console.log('---', who)
    await show('space', 'GET', `/hub/spaces/${school.slug}`, h)
    await show('channels', 'GET', `/hub/spaces/${school.slug}/channels`, h)
    await show('list', 'GET', `/hub/channels/${ch.id}/threads`, h)
    await show('list grade', 'GET', `/hub/channels/${ch.id}/threads?grade=ef6`, h)
    await show('list mine', 'GET', `/hub/channels/${ch.id}/threads?mine=1`, h)
    await show('list plays', 'GET', `/hub/channels/${ch.id}/threads?sort=plays`, h)
    await show('thread', 'GET', `/hub/threads/${thread.id}`, h)
    await show('comments', 'GET', `/hub/threads/${thread.id}/comments`, h)
    await show('comment', 'POST', `/hub/threads/${thread.id}/comments`, h, { body: 'oi' })
    await show('react', 'POST', `/hub/threads/${thread.id}/reactions`, h, { emoji: '👍' })
    await show('react comment', 'POST', `/hub/comments/${comment.id}/reactions`, h, { emoji: '👍' })
    await show('report', 'POST', `/hub/threads/${thread.id}/report`, h, { reason: 'x' })
    await show('seen', 'POST', `/hub/channels/${ch.id}/seen`, h, {})
    await show('edit', 'PATCH', `/hub/threads/${thread.id}`, h, { body: 'novo', version: 0 })
    await show('appeal', 'POST', `/hub/threads/${thread.id}/appeal`, h, { message: 'x' })
    await show('my-threads', 'GET', `/hub/my-threads`, h)
    await show('my-moderation', 'GET', `/hub/my-moderation`, h)
    await show('spaces kids', 'GET', `/hub/spaces?audience=kids`, h)
    if (who !== 'teacher' && who !== 'admin') {
      await show('my-walls', 'GET', `/hub/my-walls`, h)
      const pub = await publishFree(ctx, h, school.slug)
      console.log('publish school'.padEnd(34), pub.status, (await pub.text()).slice(0, 160))
      const pub2 = await publishFree(ctx, h, clinic.slug)
      console.log('publish clinic'.padEnd(34), pub2.status, (await pub2.text()).slice(0, 160))
      await show('playable', 'GET', `/hub/my-playable-showcase`, h)
      await show('stats', 'GET', `/hub/my-showcase-stats`, h)
      await show('source', 'POST', `/hub/internal/showcase-source`, h, { kind: 'free', spaceSlug: school.slug, projectId: randomUUID() })
    }
    await show('inst hide', 'POST', `/hub/institution/${school.institutionId}/threads/${thread.id}/hide`, h, { reason: 'x' })
    await show('inst hide c', 'POST', `/hub/institution/${school.institutionId}/comments/${comment.id}/hide`, h, {})
  }
  await show('play', 'GET', `/hub/internal/studio-play/${thread.playId}`, adminHeaders())
  await show('by-author?', 'GET', `/hub/my-showcase-stats`, kidA.headers)
  console.log('--- admin moderation')
  const a = adminHeaders()
  await show('pending', 'GET', `/hub/admin/pending`, a)
  await show('admin hide', 'POST', `/hub/admin/threads/${thread.id}/hide`, a, { reason: 'x' })
  await show('admin hide c', 'POST', `/hub/admin/comments/${comment.id}/hide`, a, {})
  await show('admin delete', 'POST', `/hub/admin/threads/${thread.id}/delete`, a, {})
  await show('admin pin', 'POST', `/hub/admin/threads/${thread.id}/pin`, a, {})
  const space = ctx.repo.spaces.find((s) => s.slug === school.slug)!
  await show('admin mute', 'POST', `/hub/admin/mutes`, a, { subject: { kind: 'learner_profile', profileId: kidA.profileId }, spaceId: space.id })
  await show('admin mutes list', 'GET', `/hub/admin/mutes-bans?spaceId=${space.id}`, a)
  await show('admin appeals', 'GET', `/hub/admin/appeals`, a)
  await show('admin spaces', 'GET', `/hub/admin/spaces?audience=kids`, a)
  await show('play', 'GET', `/hub/internal/studio-play/${thread.playId}`, a)
  console.log('status', ctx.threadRepo.threads.map((t) => [t.title, t.status, t.channelId === ch.id]))
  console.log('sync', (await syncWall(ctx, school.institutionId, { kind: 'escola', status: 'pausada' })).status)
})
