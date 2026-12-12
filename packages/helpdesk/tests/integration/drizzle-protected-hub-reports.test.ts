import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  learningDeliverySubject,
  OWNED_LEARNING_PROFILE_HEADER,
} from '@sistemazero/core/learning-identity'
import {
  type ProtectedHubTargetRequest,
  ProtectedHubTargetSourceSchema,
} from '@sistemazero/helpdesk-contracts/protected-reports'
import { eq, sql } from 'drizzle-orm'
import { ProtectedHubReportUnavailableError } from '../../src/domain/protected-report-errors'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import {
  portalNotificationOutbox,
  protectedHubReports,
  ticketMessages,
  tickets,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  adultHeaders,
  helpdeskTestDatabaseUrl,
  learnerHeaders,
  openProtectedChannelsApp,
  staffHeaders,
} from '../support/protected-channels-app'

/** SQL e HTTP reais; a fonte Hub é dublê explícito nesta bateria de atomicidade/ACL. */
describe.skipIf(!helpdeskTestDatabaseUrl)('denúncia Hub no canal protegido', () => {
  let app: Awaited<ReturnType<typeof openProtectedChannelsApp>>,
    calls = 0,
    sourceDown = false,
    expireDuringSource = false
  const adult = randomUUID(),
    child = randomUUID(),
    author = randomUUID(),
    admin = randomUUID(),
    target = randomUUID()
  let authorKind: 'adult_account' | 'learner_profile' = 'adult_account',
    version = 1
  const source = (request: ProtectedHubTargetRequest, clock: () => Date) => {
    calls++
    if (sourceDown) throw new ProtectedHubReportUnavailableError()
    const now = clock().getTime(),
      checkedAt = new Date(now).toISOString(),
      validUntil = now + 2000
    const reporter = learningDeliverySubject(request.actor),
      kind = reporter.kind,
      id = reporter.kind === 'adult_account' ? reporter.accountId : reporter.profileId
    const snapshot = (subjectKind: 'adult_account' | 'learner_profile', subjectId: string) => ({
      subjectKind,
      subjectId,
      creatorAccountSnapshotId: subjectKind === 'adult_account' ? subjectId : adult,
      subjectCreatedAt: subjectKind === 'adult_account' ? null : '2026-01-01T00:00:00.000000Z',
    })
    const answer = ProtectedHubTargetSourceSchema.parse({
      source: 'hub-protected-report-target-v1',
      request,
      reporter: snapshot(kind, id),
      checkedAt,
      validUntil: new Date(validUntil).toISOString(),
      evidence: {
        target: request.target,
        version,
        threadId: request.target.id,
        channelId: randomUUID(),
        spaceId: randomUUID(),
        spaceAudience: 'kids',
        owner: { kind: 'platform' },
        author: snapshot(authorKind, author),
        bodySha256: 'a'.repeat(64),
        excerpt: 'Conteúdo observado',
      },
    })
    let checks = 0
    return {
      source: answer,
      validUntil,
      assertCurrent() {
        checks++
        if (expireDuringSource && checks >= 8) throw new ProtectedHubReportUnavailableError()
        if (clock().getTime() >= validUntil) throw new ProtectedHubReportUnavailableError()
        return clock().getTime()
      },
    }
  }
  const headers = (id = adult) => ({
    ...adultHeaders({ id, email: 'qa@example.com' }),
    'x-auth-regular-session-id': randomUUID(),
    'x-auth-session-expires-at': '2027-03-01T13:00:00.000Z',
  })
  const body = (operationId = randomUUID()) => ({
    operationId,
    target: { kind: 'thread', id: target },
    reason: 'RELATO_PRIVADO_CANAL_QUE_NAO_E_LOG',
  })
  const report = (command = body(), h: Record<string, string> = headers()) =>
    app.call('POST', '/helpdesk/protected-hub-reports', h, command)
  const ids = async (id: string, role: 'admin' | 'staff' = 'admin') => {
    const r = await app.call('GET', '/helpdesk/tickets?limit=100', staffHeaders({ id, role }))
    expect(r.status).toBe(200)
    return (r.body as { items: { id: string }[] }).items.map((i) => i.id)
  }
  beforeAll(async () => {
    app = await openProtectedChannelsApp({
      protectedHubTargets: (clock) => ({
        async read(request) {
          return source(request, clock)
        },
      }),
    })
  }, 120000)
  afterAll(async () => {
    await app?.close()
  })
  test('o relato do perfil próprio usa contato e portal adultos, preserva o perfil histórico e repete sem nova fonte', async () => {
    const command = body(),
      ownHeaders = { ...headers(), [OWNED_LEARNING_PROFILE_HEADER]: child }
    expect(await report(command, ownHeaders)).toEqual({ status: 201, body: { received: true } })
    const [record] = await app.db
      .select()
      .from(protectedHubReports)
      .where(eq(protectedHubReports.operationId, command.operationId))
    if (!record) throw new Error('Relato próprio sintético ausente.')
    const [ticket] = await app.db.select().from(tickets).where(eq(tickets.id, record.ticketId))
    expect(ticket).toMatchObject({
      portal: 'adult',
      requesterKind: 'adult_account',
      requesterAccountId: adult,
      requesterProfileId: null,
      requesterEmail: 'qa@example.com',
      protection: 'protected',
      aiStatus: 'skipped',
    })
    expect(record.evidence).toMatchObject({
      reporter: { subjectKind: 'learner_profile', subjectId: child },
    })
    const reads = calls
    sourceDown = true
    try {
      expect(await report(command, ownHeaders)).toEqual({ status: 201, body: { received: true } })
    } finally {
      sourceDown = false
    }
    expect(calls).toBe(reads)
    expect((await report(command, headers())).status).toBe(409)
  })
  test('a exclusão do perfil contabiliza o relato histórico do titular adulto e o conserva com contato próprio', async () => {
    const profileId = randomUUID(),
      command = body()
    expect(
      await report(command, { ...headers(), [OWNED_LEARNING_PROFILE_HEADER]: profileId }),
    ).toEqual({ status: 201, body: { received: true } })
    const at = Date.parse('2027-03-01T12:00:00.000Z'),
      repository = new DrizzleLearnerRemovalPeerRepository(app.db, () => new Date(at)),
      request = {
        purpose: 'learner_removal_peer_v1' as const,
        namespace: 'helpdesk' as const,
        operationId: randomUUID(),
        target: { kind: 'learner_profile' as const, profileId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      // Somente SQL do par: propósito e janela sintéticos explícitos, sem alegação de Auth real.
      window = { validUntil: at + 2000, assertCurrent: () => at },
      receipt = await repository.purge(request, window)
    expect(receipt).toMatchObject({ deleted: {}, held: { safety_reports: 1 } })
    expect(await repository.purge(request, window)).toEqual(receipt)
    const [record] = await app.db
      .select()
      .from(protectedHubReports)
      .where(eq(protectedHubReports.operationId, command.operationId))
    if (!record) throw new Error('Evidência retida ausente.')
    expect(record.evidence.reporter.subjectId).toBe(profileId)
    expect(record.requesterId).toBe(adult)
    const [ticket] = await app.db.select().from(tickets).where(eq(tickets.id, record.ticketId))
    expect(ticket).toMatchObject({
      requesterAccountId: adult,
      requesterKind: 'adult_account',
      protection: 'protected',
    })
  })
  test('primeiro commit já afasta autor adulto de lista, detalhe, IA, notas e estatísticas', async () => {
    const command = body(),
      r = await report(command)
    expect(r).toEqual({ status: 201, body: { received: true } })
    const [record] = await app.db
      .select()
      .from(protectedHubReports)
      .where(eq(protectedHubReports.operationId, command.operationId))
    if (!record) throw new Error('Caso ausente')
    const [ticket] = await app.db.select().from(tickets).where(eq(tickets.id, record.ticketId))
    expect(ticket).toMatchObject({
      protection: 'protected',
      handlingMode: 'human',
      aiStatus: 'skipped',
      purpose: 'safety',
    })
    expect(record.automaticConflicts).toEqual([author])
    expect(await ids(author)).not.toContain(record.ticketId)
    expect(await ids(admin)).toContain(record.ticketId)
    expect(await ids(randomUUID(), 'staff')).not.toContain(record.ticketId)
    for (const [method, path] of [
      ['GET', ''],
      ['GET', '/messages'],
      ['POST', '/summarize'],
      ['POST', '/notes'],
    ] as const)
      expect(
        (
          await app.call(
            method,
            `/helpdesk/tickets/${record.ticketId}${path}`,
            staffHeaders({ id: author, role: 'admin' }),
            method === 'POST' ? { body: 'Não permitido' } : undefined,
          )
        ).status,
      ).toBe(404)
    const stats = await app.call(
      'GET',
      '/helpdesk/tickets/stats',
      staffHeaders({ id: author, role: 'admin' }),
    )
    expect(stats.status).toBe(200)
    expect(stats.body).toMatchObject({ counts: { new: 0, open: 0, waiting: 0 } })
    expect(JSON.stringify(stats.body)).not.toContain('RELATO_PRIVADO')
    expect(await app.db.select().from(portalNotificationOutbox)).toHaveLength(0)
    expect(app.llm.calls).toHaveLength(0)
  })
  test('replay conserva evidência e não consulta alvo alterado/indisponível; conflito não abre outro caso', async () => {
    const command = body()
    expect((await report(command)).status).toBe(201)
    const before = calls
    version = 8
    sourceDown = true
    try {
      expect((await report(command)).status).toBe(201)
      expect(calls).toBe(before)
      expect((await report({ ...command, reason: 'Outro comando' })).status).toBe(409)
    } finally {
      sourceDown = false
    }
    const rows = await app.db
      .select()
      .from(protectedHubReports)
      .where(eq(protectedHubReports.operationId, command.operationId))
    expect(rows).toHaveLength(1)
    expect(rows[0]?.evidence.evidence.version).toBe(1)
  })
  test('criança é recibo sem conta/email; autor infantil UUID igual adulto não afasta adulto', async () => {
    authorKind = 'learner_profile'
    try {
      const command = body(),
        h = {
          ...learnerHeaders({ profileId: child, accountId: adult }),
          'x-auth-kids-session-id': randomUUID(),
          'x-auth-session-expires-at': '2027-03-01T13:00:00.000Z',
        }
      const r = await app.call('POST', '/helpdesk/protected-hub-reports', h, command)
      expect(r).toEqual({ status: 201, body: { received: true } })
      const [record] = await app.db
        .select()
        .from(protectedHubReports)
        .where(eq(protectedHubReports.operationId, command.operationId))
      if (!record) throw new Error('Caso ausente')
      expect(record.automaticConflicts).toEqual([])
      expect(await ids(author)).toContain(record.ticketId)
      const [ticket] = await app.db.select().from(tickets).where(eq(tickets.id, record.ticketId))
      expect(ticket).toMatchObject({
        requesterProfileId: child,
        requesterAccountId: null,
        requesterEmail: null,
      })
      expect(
        (await app.call('GET', `/helpdesk/portal/tickets/${record.ticketId}`, headers())).status,
      ).toBe(404)
      const [message] = await app.db
        .select()
        .from(ticketMessages)
        .where(eq(ticketMessages.ticketId, record.ticketId))
      expect(message).toMatchObject({ fromEmail: null, toEmails: [] })
    } finally {
      authorKind = 'adult_account'
    }
  })
  test('mesmo UUID adulto/criança e mesma chave têm comandos independentes', async () => {
    const command = body(),
      h = {
        ...learnerHeaders({ profileId: adult, accountId: author }),
        'x-auth-kids-session-id': randomUUID(),
        'x-auth-session-expires-at': '2027-03-01T13:00:00.000Z',
      }
    expect((await report(command)).status).toBe(201)
    expect((await app.call('POST', '/helpdesk/protected-hub-reports', h, command)).status).toBe(201)
    expect(
      await app.db
        .select()
        .from(protectedHubReports)
        .where(eq(protectedHubReports.operationId, command.operationId)),
    ).toHaveLength(2)
  })
  test('corrida da mesma intenção só cria um chamado', async () => {
    const command = body()
    expect((await Promise.all([report(command), report(command)])).map((r) => r.status)).toEqual([
      201, 201,
    ])
    expect(
      await app.db
        .select()
        .from(protectedHubReports)
        .where(eq(protectedHubReports.operationId, command.operationId)),
    ).toHaveLength(1)
  })
  test('falha da fonte ou expiração durante escrita reverte chamado, mensagem e dedupe', async () => {
    const count = async () =>
        Number((await app.db.execute(sql`select count(*) as n from helpdesk.tickets`))[0]?.n),
      before = await count()
    sourceDown = true
    try {
      expect((await report()).status).toBe(503)
    } finally {
      sourceDown = false
    }
    expireDuringSource = true
    try {
      expect((await report()).status).toBe(503)
    } finally {
      expireDuringSource = false
    }
    expect(await count()).toBe(before)
  })
})
