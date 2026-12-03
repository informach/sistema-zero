import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'

test('denúncia nunca grava motivo ou identidade na fila comum do Hub', async () => {
  const ctx = buildApp()
  const space = await ctx.repo.createSpace({
    slug: randomUUID(),
    name: 'QA',
    description: null,
    iconUrl: null,
    audience: 'adult',
    accessConfig: { visibility: 'public', courses: [], roles: [] },
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: randomUUID(),
    name: 'QA',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: false,
    status: 'active',
  })
  const created = await ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channel.id}/threads`, {
      headers: adminHeaders(),
      body: { title: 'QA', body: 'Texto do alvo' },
    }),
  )
  expect(created.status).toBe(201)
  const target: unknown = await created.json()
  if (!target || typeof target !== 'object' || !('id' in target) || typeof target.id !== 'string')
    throw new Error('Alvo não criado.')
  const response = await ctx.app.handle(
    jsonRequest('POST', `/hub/threads/${target.id}/report`, {
      headers: studentHeaders(randomUUID()),
      body: { reason: 'Relato protegido QA' },
    }),
  )
  const common = await ctx.moderationRepo.listReports({ limit: 20, offset: 0 })
  expect(common.total).toBe(0)
  expect(response.status).toBe(503)
})
