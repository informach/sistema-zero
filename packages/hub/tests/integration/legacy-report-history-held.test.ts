import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'
import { historicalReport } from '../support/historical-report-fixture'

/** HTTP real do Hub, com os dublês de protocolo explicitamente usados pela bateria de rotas.
 * Não é qualificação Auth/PostgreSQL nem consulta a dados de ambiente.
 */
test('histórico de denúncia não pode revelar relato/denunciante ao staff comum', async () => {
  const ctx = buildApp(),
    space = await ctx.repo.createSpace({
      slug: randomUUID(),
      name: 'Fixture histórica',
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
    name: 'Canal',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: false,
    status: 'active',
  })
  const created = await ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channel.id}/threads`, {
      headers: adminHeaders(),
      body: { title: 'Alvo histórico', body: 'Corpo' },
    }),
  )
  expect(created.status).toBe(201)
  const target: unknown = await created.json()
  if (!target || typeof target !== 'object' || !('id' in target) || typeof target.id !== 'string')
    throw new Error('Fixture sem alvo')
  await historicalReport(
    ctx,
    target.id,
    studentHeaders(randomUUID(), { 'x-auth-user-name': 'PRIVATE_REPORTER_NAME_CANARY' }),
    'PRIVATE_HISTORICAL_REPORT_TEXT_CANARY',
  )
  const staff = studentHeaders(randomUUID(), { 'x-auth-user-role': 'staff' })
  expect(
    (await ctx.app.handle(jsonRequest('GET', '/hub/admin/pending', { headers: staff }))).status,
  ).toBe(200)
  const response = await ctx.app.handle(
      jsonRequest('GET', '/hub/admin/reports?limit=20&offset=0', { headers: staff }),
    ),
    body = await response.text()
  // Contrato proposto: hold explícito, sem fingir que uma lista vazia significa ausência.
  expect({
    status: response.status,
    leaked: body.includes('PRIVATE_HISTORICAL_REPORT_TEXT_CANARY'),
  }).toEqual({ status: 503, leaked: false })
})

test('hold vale para Admin e resolução não muda evidência histórica', async () => {
  const ctx = buildApp(),
    space = await ctx.repo.createSpace({
      slug: randomUUID(),
      name: 'Histórico',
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
    name: 'Canal',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: false,
    status: 'active',
  })
  const created = await ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channel.id}/threads`, {
      headers: adminHeaders(),
      body: { title: 'Alvo', body: 'Corpo' },
    }),
  )
  const target: unknown = await created.json()
  if (!target || typeof target !== 'object' || !('id' in target) || typeof target.id !== 'string')
    throw new Error('Fixture sem alvo')
  await historicalReport(ctx, target.id, studentHeaders(randomUUID()), 'PRIVATE_HISTORICAL_REASON')
  const report = ctx.moderationRepo.reports[0]
  if (!report) throw new Error('Fixture sem relato')
  const before = structuredClone(report)
  ctx.moderationRepo.findReportById = async () => {
    throw new Error('A fila comum não pode ler o histórico')
  }
  ctx.moderationRepo.listReports = async () => {
    throw new Error('A fila comum não pode ler o histórico')
  }
  for (const path of [
    '/hub/admin/reports?status=open',
    '/hub/admin/reports?status=resolved',
    '/hub/admin/reports?status=dismissed',
  ]) {
    const response = await ctx.app.handle(jsonRequest('GET', path, { headers: adminHeaders() }))
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: {
        code: 'HUB_LEGACY_REPORT_HISTORY_HELD',
        message: 'O histórico de denúncias está reservado ao canal protegido de segurança.',
      },
    })
  }
  for (const action of ['resolve', 'dismiss']) {
    const response = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/reports/${report.id}/resolve`, {
        headers: adminHeaders(),
        body: { action, operationId: randomUUID() },
      }),
    )
    expect(response.status).toBe(503)
  }
  expect(ctx.moderationRepo.reports[0]).toEqual(before)
  expect(
    (await ctx.app.handle(jsonRequest('GET', '/hub/admin/appeals', { headers: adminHeaders() })))
      .status,
  ).toBe(200)
})

test('Study não recebe relato nem desfecho; remoção própria e recurso mantêm avisos', async () => {
  let now = new Date()
  const ctx = buildApp({ clock: () => new Date(now.getTime()) }),
    profile = randomUUID(),
    headers = studentHeaders(profile, {
      'x-auth-kids-context': 'student',
      'x-auth-account-id': randomUUID(),
    })
  const space = await ctx.repo.createSpace({
    slug: randomUUID(),
    name: 'Clube',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: { visibility: 'public', courses: [], roles: [] },
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: randomUUID(),
    name: 'Canal',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: false,
    status: 'active',
  })
  const created = await ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channel.id}/threads`, {
      headers,
      body: { title: 'Minha publicação', body: 'Corpo público' },
    }),
  )
  const target: unknown = await created.json()
  if (!target || typeof target !== 'object' || !('id' in target) || typeof target.id !== 'string')
    throw new Error('Fixture sem alvo')
  const read = async () => {
    const response = await ctx.app.handle(jsonRequest('GET', '/hub/my-moderation', { headers }))
    expect(response.status).toBe(200)
    return response.json()
  }
  const before = await read()
  await historicalReport(ctx, target.id, headers, 'PRIVATE_CHILD_REPORT_CANARY')
  const report = ctx.moderationRepo.reports[0]
  if (!report) throw new Error('Fixture sem relato')
  // Fato histórico, sem chamar a resolução comum que deve estar em hold.
  report.status = 'resolved'
  report.resolvedAt = new Date()
  report.outcome = 'handled'
  ctx.moderationRepo.listReportsByReporter = async () => {
    throw new Error('Avisos pessoais não consultam relatos')
  }
  const after = await read()
  expect(after).toEqual(before)
  expect(after).toEqual({ reportsState: 'protected_hold', reports: [], removed: [], unseen: 0 })
  expect(JSON.stringify(after)).not.toContain('PRIVATE_CHILD_REPORT_CANARY')
  const hide = await ctx.app.handle(
    jsonRequest('POST', `/hub/admin/threads/${target.id}/hide`, {
      headers: adminHeaders(),
      body: { reason: 'MOTIVO_PÚBLICO_DA_MODERAÇÃO' },
    }),
  )
  expect(hide.status).toBe(200)
  const removed = await read()
  expect(removed.unseen).toBe(1)
  expect(removed.removed).toHaveLength(1)
  expect(removed.removed[0].reason).toBe('MOTIVO_PÚBLICO_DA_MODERAÇÃO')
  expect(removed.removed[0].canAppeal).toBe(true)
  expect(JSON.stringify(removed)).not.toContain('PRIVATE_CHILD_REPORT_CANARY')
  const appeal = await ctx.app.handle(
    jsonRequest('POST', `/hub/threads/${target.id}/appeal`, {
      headers,
      body: { message: 'Quero revisão da publicação' },
    }),
  )
  expect(appeal.status).toBe(200)
  const seen = await ctx.app.handle(
    jsonRequest('POST', '/hub/my-moderation/seen', { headers, body: {} }),
  )
  expect(seen.status).toBe(200)
  expect((await read()).unseen).toBe(0)
  now = new Date(now.getTime() + 1)
  const appealRow = ctx.moderationRepo.appeals[0]
  if (!appealRow) throw new Error('Fixture sem recurso próprio')
  const decision = await ctx.app.handle(
    jsonRequest('POST', `/hub/admin/appeals/${appealRow.id}/resolve`, {
      headers: adminHeaders(),
      body: { action: 'deny', note: 'DECISÃO_PÚBLICA_DO_RECURSO' },
    }),
  )
  expect(decision.status).toBe(200)
  const decided = await read()
  expect(decided.unseen).toBe(1)
  expect(decided.removed[0].appeal.note).toBe('DECISÃO_PÚBLICA_DO_RECURSO')
  expect(JSON.stringify(decided)).not.toContain('PRIVATE_CHILD_REPORT_CANARY')
})
