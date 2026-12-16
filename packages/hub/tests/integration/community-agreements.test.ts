import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  COMMUNITY_AGREEMENT,
  CommunityAgreementStateSchema,
} from '@sistemazero/core/community-agreements'
import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { z } from 'zod'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'

async function seedChannel(ctx: ReturnType<typeof buildApp>, _options: unknown) {
  const space = await ctx.repo.createSpace({
    slug: CREATOR_CLUB_SLUGS.adult,
    name: 'Comunidade',
    description: null,
    iconUrl: null,
    audience: 'adult',
    accessConfig: { visibility: 'public', courses: [], roles: [] },
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: 'familias',
    name: 'Famílias',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: null,
    status: 'active',
  })
  return { channelId: channel.id }
}
const command = () => ({
  operationId: randomUUID(),
  version: COMMUNITY_AGREEMENT.version,
  documentHash: COMMUNITY_AGREEMENT.documentHash,
})
/** HTTP e protocolo em memória; atomicidade/autoridade real ficam nos arquivos SQL e actual. */
test('tópico/comentário/reação exigem aceite; leitura, remoção e denúncia não recebem esse guard', async () => {
  const ctx = buildApp(),
    { channelId } = await seedChannel(ctx, { space: { slug: CREATOR_CLUB_SLUGS.adult } }),
    headers = studentHeaders(randomUUID())
  const post = () =>
    ctx.app.handle(
      jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
        headers,
        body: { title: 'Título', body: 'Texto' },
      }),
    )
  expect((await post()).status).toBe(409)
  const current = await ctx.app.handle(jsonRequest('GET', '/hub/community-agreements', { headers }))
  expect(current.headers.get('cache-control')).toBe('private, no-store')
  expect(CommunityAgreementStateSchema.parse(await current.json()).receipt).toBeNull()
  const cmd = command(),
    accept = () =>
      ctx.app.handle(jsonRequest('POST', '/hub/community-agreements', { headers, body: cmd }))
  const first = await accept()
  expect(first.status).toBe(200)
  const state = CommunityAgreementStateSchema.parse(await first.json())
  expect(await (await accept()).json()).toEqual(state)
  const created = await post()
  expect(created.status).toBe(201)
  const topic = z.object({ id: z.uuid() }).parse(await created.json()),
    other = studentHeaders(randomUUID())
  const reply = () =>
    ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${topic.id}/comments`, {
        headers: other,
        body: { body: 'Resposta' },
      }),
    )
  const react = () =>
    ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${topic.id}/reactions`, {
        headers: other,
        body: { emoji: 'ajudou' },
      }),
    )
  expect((await reply()).status).toBe(409)
  expect((await react()).status).toBe(409)
  expect(
    (await ctx.app.handle(jsonRequest('GET', `/hub/threads/${topic.id}`, { headers: other })))
      .status,
  ).toBe(200)
  expect(
    (
      await ctx.app.handle(
        jsonRequest(
          'DELETE',
          `/hub/threads/${topic.id}/reactions/${encodeURIComponent('ajudou')}`,
          {
            headers: other,
          },
        ),
      )
    ).status,
  ).toBe(200)
  const report = await ctx.app.handle(
    jsonRequest('POST', `/hub/threads/${topic.id}/report`, {
      headers: other,
      body: { reason: 'Relato' },
    }),
  )
  expect(report.status).toBe(503)
  expect(
    z.object({ error: z.object({ code: z.string() }) }).parse(await report.json()).error.code,
  ).toBe('PROTECTED_REPORT_UNAVAILABLE')
  expect(
    (
      await ctx.app.handle(
        jsonRequest('POST', '/hub/community-agreements', { headers: other, body: command() }),
      )
    ).status,
  ).toBe(200)
  expect((await reply()).status).toBe(201)
  expect((await react()).status).toBe(200)
})
test('equipe aceita explicitamente; comando não aceita sujeito e SID ausente não passa', async () => {
  const ctx = buildApp(),
    { channelId } = await seedChannel(ctx, { space: { slug: CREATOR_CLUB_SLUGS.adult } }),
    headers = adminHeaders()
  expect(
    (
      await ctx.app.handle(
        jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
          headers,
          body: { title: 'Equipe', body: 'Texto' },
        }),
      )
    ).status,
  ).toBe(409)
  const bad = await ctx.app.handle(
    jsonRequest('POST', '/hub/community-agreements', {
      headers,
      body: { ...command(), accountId: randomUUID() },
    }),
  )
  expect(bad.status).toBe(400)
  const stale = await ctx.app.handle(
    jsonRequest('POST', '/hub/community-agreements', {
      headers,
      body: { ...command(), version: 'anterior' },
    }),
  )
  expect(stale.status).toBe(409)
  const noSid = { ...headers }
  delete noSid[REGULAR_SESSION_HEADER]
  expect(
    (await ctx.app.handle(jsonRequest('GET', '/hub/community-agreements', { headers: noSid })))
      .status,
  ).toBe(403)
  expect((await ctx.app.handle(new Request('http://local/readyz'))).status).toBe(200)
})
