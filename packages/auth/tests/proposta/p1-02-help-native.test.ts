/** Auth, Members e Hub reais/3 bancos GUID; só os headers já verificados da borda são transporte explícito. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ConversationViewSchema, TeamConversationPageSchema } from '@sistemazero/core/conversations'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { HelpRequestResultSchema } from '@sistemazero/core/support-routing'
import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
import {
  accountDeletionFences,
  helpRequests,
  learningConversationMessages,
  learningConversations,
  schema as membersSchema,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  institutionLinks,
  profileGuardians,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversations } from './support/activate-empty-conversations'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02/P1-14: ajuda canônica com autoridades Auth reais', () => {
  let stack: P102Stack | undefined
  beforeEach(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterEach(async () => {
    const current = stack
    stack = undefined
    await current?.stop()
  }, 60_000)
  test('recuperação Pinta usa Study real, deduplica perfil/contexto e nonce e recusa sem gravar', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      team = await s.superadmin(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source),
      siblingId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    expect((await s.settleAdmission(siblingId)).profile).toBe('ready')
    await activateEmptyConversations(s, team)
    const guest = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'communicate',
        'organize_activities',
      ]),
      primaryStudy = await s.studySession(home.principalId, profileId),
      guestStudy = await s.studySession(guest.guestId, profileId),
      siblingStudy = await s.studySession(home.principalId, siblingId),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      headers = (authorizer: string, profile: string, sid: string) => ({
        'x-auth-user-id': profile,
        'x-auth-account-id': authorizer,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: sid,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
      }),
      primaryHeaders = headers(home.principalId, profileId, primaryStudy.sessionId),
      guestHeaders = headers(guest.guestId, profileId, guestStudy.sessionId),
      siblingHeaders = headers(home.principalId, siblingId, siblingStudy.sessionId),
      staffHeaders = {
        'x-auth-user-id': team.userId,
        'x-auth-user-role': 'superadmin',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: team.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
      },
      report = (profile: string, drawings = 1) => ({
        kind: 'retained-recovery',
        profile,
        requestedAt: new Date().toISOString(),
        operations: [
          {
            opId: randomUUID(),
            drawings: Array.from({ length: drawings }, (_, index) => ({
              id: `d-${index}`,
              name: `Desenho ${index}`,
            })),
          },
        ],
      }),
      route = '/members/teacher-threads/pinta-recovery-help?audience=kids',
      command = { id: randomUUID(), report: report(profileId) },
      first = await s.membersRequest(route, {
        method: 'POST',
        headers: primaryHeaders,
        body: command,
      }),
      firstBody: unknown = await first.json()
    expect({ status: first.status, body: firstBody }).toMatchObject({ status: 200 })
    const { threadId } = z.strictObject({ threadId: z.uuid() }).parse(firstBody)
    const replay = await s.membersRequest(route, {
      method: 'POST',
      headers: guestHeaders,
      body: command,
    })
    expect({ status: replay.status, body: await replay.json() }).toEqual({
      status: 200,
      body: { threadId },
    })
    expect(
      await db
        .select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.conversationId, threadId)),
    ).toHaveLength(1)
    const read = await s.membersRequest(`/members/teacher-threads/${threadId}?audience=kids`, {
        headers: guestHeaders,
      }),
      view = ConversationViewSchema.parse(await read.json())
    expect(read.status).toBe(200)
    expect(view).toMatchObject({
      subject: { kind: 'learner_profile', profileId },
      contextType: 'pinta_recovery',
      courseId: null,
      lessonId: null,
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 1,
    })
    const resolved = await s.membersRequest(`/members/admin/teacher-threads/${threadId}/status`, {
      method: 'POST',
      headers: staffHeaders,
      body: {
        expected: {
          lastMessageSequence: view.lastMessageSequence,
          workflowStatus: view.workflowStatus,
        },
        workflowStatus: 'resolved',
      },
    })
    expect(resolved.status).toBe(200)
    const second = await s.membersRequest(route, {
      method: 'POST',
      headers: guestHeaders,
      body: { id: randomUUID(), report: report(profileId, 2) },
    })
    expect({ status: second.status, body: await second.json() }).toEqual({
      status: 200,
      body: { threadId },
    })
    const [stored] = await db
      .select()
      .from(learningConversations)
      .where(eq(learningConversations.id, threadId))
    expect(stored).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: profileId,
      creatorAccountSnapshotId: home.principalId,
      contextType: 'pinta_recovery',
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 2,
      courseId: null,
      lessonId: null,
    })
    const messages = await db
      .select()
      .from(learningConversationMessages)
      .where(eq(learningConversationMessages.conversationId, threadId))
      .orderBy(learningConversationMessages.sequence)
    expect(messages.map((message) => message.authorId)).toEqual([profileId, profileId])
    expect(messages[1]?.body).toContain('Desenho 1 (d-1)')
    const listed = await s.membersRequest(
        '/members/admin/teacher-threads?audience=kids&context=pinta_recovery',
        { headers: staffHeaders },
      ),
      listedBody: unknown = await listed.json()
    expect({ status: listed.status, body: listedBody }).toMatchObject({ status: 200 })
    const page = TeamConversationPageSchema.parse(listedBody)
    expect(page.threads).toMatchObject([
      {
        id: threadId,
        contextType: 'pinta_recovery',
        courseTitle: null,
        messageCount: 2,
        unread: true,
      },
    ])
    const sibling = await s.membersRequest(route, {
        method: 'POST',
        headers: siblingHeaders,
        body: { id: randomUUID(), report: report(siblingId) },
      }),
      siblingThread = z.strictObject({ threadId: z.uuid() }).parse(await sibling.json())
    expect(sibling.status).toBe(200)
    expect(siblingThread.threadId).not.toBe(threadId)
    expect(
      (
        await s.membersRequest(route, {
          method: 'POST',
          headers: guestHeaders,
          body: {
            ...command,
            report: {
              ...command.report,
              requestedAt: new Date(Date.parse(command.report.requestedAt) + 1000).toISOString(),
            },
          },
        })
      ).status,
    ).toBe(409)
    expect(
      (
        await s.membersRequest(`/members/teacher-threads/${threadId}?audience=kids`, {
          headers: siblingHeaders,
        })
      ).status,
    ).toBe(404)
    const beforeConversations = (
        await db.select({ id: learningConversations.id }).from(learningConversations)
      )
        .map((row) => row.id)
        .sort(),
      beforeMessages = (
        await db.select({ id: learningConversationMessages.id }).from(learningConversationMessages)
      )
        .map((row) => row.id)
        .sort()
    expect([401, 403]).toContain(
      (
        await s.membersRequest(route, {
          method: 'POST',
          headers: { ...guestHeaders, [KIDS_IDENTITY_HEADERS.sessionId]: '' },
          body: { id: randomUUID(), report: report(profileId) },
        })
      ).status,
    )
    expect(
      (
        await s.membersRequest(route, {
          method: 'POST',
          headers: guestHeaders,
          body: { id: randomUUID(), report: report(siblingId) },
        })
      ).status,
    ).toBe(403)
    expect(
      (
        await s.membersRequest(route, {
          method: 'POST',
          headers: guestHeaders,
          body: { id: randomUUID(), report: report(profileId, 41) },
        })
      ).status,
    ).toBe(400)
    expect(
      (
        await s.membersRequest('/members/internal/teacher-threads/pinta-recovery-help', {
          method: 'POST',
          headers: { 'x-consumer-id': 'member-shell' },
          body: {
            userId: profileId,
            accountId: guest.guestId,
            audience: 'kids',
            payload: report(profileId),
          },
        })
      ).status,
    ).toBe(404)
    expect(
      (
        await s.membersRequest(route, {
          method: 'POST',
          headers: guestHeaders,
          body: {
            id: randomUUID(),
            report: report(profileId),
            userId: randomUUID(),
            accountId: randomUUID(),
          },
        })
      ).status,
    ).toBe(400)
    expect(
      (await db.select({ id: learningConversations.id }).from(learningConversations))
        .map((row) => row.id)
        .sort(),
    ).toEqual(beforeConversations)
    expect(
      (await db.select({ id: learningConversationMessages.id }).from(learningConversationMessages))
        .map((row) => row.id)
        .sort(),
    ).toEqual(beforeMessages)
    expect(
      Array.from(await s.membersSql`select count(*)::int as count from members.teacher_threads`),
    ).toEqual([{ count: 0 }])
  }, 30_000)
  test('preserva criança com B após A, consulta vínculo pós-login e respeita comunicação/negação atuais', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      team = await s.superadmin(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'communicate',
        'organize_activities',
      ]),
      study = await s.studySession(guest.guestId, profileId),
      db = drizzle(s.membersSql, { schema: membersSchema })
    const staffHeaders = {
      'x-auth-user-id': team.userId,
      'x-auth-user-role': 'superadmin',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: team.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3_600_000).toISOString(),
    }
    // Ativação real via APIs de operação, com prova Auth própria; banco novo não contém legado a classificar.
    const captured = await s.membersRequest('/members/admin/conversation-history/plans', {
      method: 'POST',
      headers: staffHeaders,
      body: {
        id: randomUUID(),
        after: null,
        limit: 1,
        reason: 'QA: coorte vazia do banco GUID antes do corte de conversas.',
      },
    })
    const capturedBody = await captured.json()
    expect({ status: captured.status, body: capturedBody }).toMatchObject({ status: 200 })
    const { plan } = z
      .object({
        plan: z.object({ id: z.uuid(), sourceHash: z.string(), candidates: z.array(z.unknown()) }),
      })
      .parse(capturedBody)
    expect(plan.candidates).toHaveLength(0)
    const frozen = await s.membersRequest('/members/admin/conversation-history/source/freeze', {
      method: 'POST',
      headers: staffHeaders,
      body: {
        id: randomUUID(),
        action: 'freeze',
        expectedVersion: 0,
        reason: 'QA: pausa da fonte vazia conferida.',
      },
    })
    expect({ status: frozen.status, body: await frozen.json() }).toMatchObject({ status: 200 })
    const activated = await s.membersRequest(
      '/members/admin/conversation-history/source/activate',
      {
        method: 'POST',
        headers: staffHeaders,
        body: {
          id: randomUUID(),
          action: 'activate',
          expectedVersion: 1,
          plans: [{ planId: plan.id, expectedPlanHash: plan.sourceHash }],
          reason: 'QA: ativação da fonte vazia pelo fluxo real.',
        },
      },
    )
    expect({ status: activated.status, body: await activated.json() }).toMatchObject({
      status: 200,
    })
    const headers = {
      'x-auth-user-id': profileId,
      'x-auth-account-id': guest.guestId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3_600_000).toISOString(),
    }
    await s.db
      .update(familyAccounts)
      .set({
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
      })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    await db
      .insert(accountDeletionFences)
      .values({ accountId: home.principalId, createdAt: new Date() })
      .onConflictDoNothing()
    const command = {
      operationId: randomUUID(),
      purpose: 'general_help',
      origin: { kind: 'general' },
      body: 'QA: gostaria de ajuda para continuar.',
    }
    const delivered = await s.membersRequest('/members/help-requests', {
      method: 'POST',
      headers,
      body: command,
    })
    const body = await delivered.json()
    expect({ status: delivered.status, body }).toMatchObject({
      status: 200,
      body: { state: 'delivered' },
    })
    const receipt = HelpRequestResultSchema.parse(body)
    if (receipt.state !== 'delivered') throw new Error('Entrega real não concluída.')
    const [conversation] = await db
      .select()
      .from(learningConversations)
      .where(eq(learningConversations.id, receipt.conversationId))
    expect(conversation).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(
      await db
        .select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.conversationId, receipt.conversationId)),
    ).toHaveLength(1)
    const replay = await s.membersRequest('/members/help-requests', {
      method: 'POST',
      headers,
      body: command,
    })
    expect({ status: replay.status, body: await replay.json() }).toMatchObject({
      status: 200,
      body: receipt,
    })
    expect(
      await db
        .select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.conversationId, receipt.conversationId)),
    ).toHaveLength(1)
    // O vínculo não existia no login nem está no header. A lista atual do Auth o encontra.
    const institutionId = randomUUID(),
      now = new Date()
    await s.db.insert(institutionLinks).values({
      id: randomUUID(),
      subjectId: profileId,
      subjectKind: 'profile',
      institutionId,
      institutionKind: 'escola',
      role: 'aluno',
      status: 'active',
      startsAt: now,
      endsAt: null,
      createdAt: now,
      updatedAt: now,
    })
    const queued = await s.membersRequest('/members/help-requests', {
      method: 'POST',
      headers,
      body: {
        ...command,
        operationId: randomUUID(),
        body: 'QA: esta dúvida deve permanecer com a família.',
      },
    })
    const queuedBody = await queued.json()
    expect({ status: queued.status, body: queuedBody }).toMatchObject({
      status: 200,
      body: { state: 'route_pending', reason: 'principal_required' },
    })
    const pending = HelpRequestResultSchema.parse(queuedBody)
    if (pending.state !== 'route_pending') throw new Error('Pedido não ficou guardado.')
    const parentHeaders = guest.session.headers
    const parentList = await s.membersRequest(
      `/members/parents/children/${profileId}/help-requests`,
      { headers: parentHeaders },
    )
    expect({ status: parentList.status, body: await parentList.json() }).toMatchObject({
      status: 200,
      body: { requests: [{ id: pending.requestId }] },
    })
    const parentCanceled = await s.membersRequest(
      `/members/parents/children/${profileId}/help-requests/${pending.requestId}/cancel`,
      { method: 'POST', headers: parentHeaders, body: { expectedVersion: pending.version } },
    )
    expect({ status: parentCanceled.status, body: await parentCanceled.json() }).toMatchObject({
      status: 200,
      body: { state: 'canceled' },
    })
    const [canceled] = await db
      .select()
      .from(helpRequests)
      .where(eq(helpRequests.id, pending.requestId))
    expect(canceled).toMatchObject({ state: 'canceled', body: null })
    // Mudança factual no cadastro Auth: a leitura consulta a permissão atual, sem renovar o JWT.
    await s.db
      .update(profileGuardians)
      .set({
        permissions: ['read_progress', 'organize_activities'],
        authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
      })
      .where(
        and(eq(profileGuardians.userId, guest.guestId), eq(profileGuardians.profileId, profileId)),
      )
    expect(
      (
        await s.membersRequest(`/members/parents/children/${profileId}/help-requests`, {
          headers: parentHeaders,
        })
      ).status,
    ).toBe(404)
    const before = await db.select({ id: helpRequests.id }).from(helpRequests)
    s.stopAuthority()
    const unavailable = await s.membersRequest('/members/help-requests', {
      method: 'POST',
      headers,
      body: { ...command, operationId: randomUUID() },
    })
    expect(unavailable.status).toBe(503)
    expect(await db.select({ id: helpRequests.id }).from(helpRequests)).toHaveLength(before.length)
  }, 30_000)
})
