/** Auth, Members e Hub reais/3 bancos GUID; só os headers já verificados da borda são transporte explícito. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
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
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02/P1-14: ajuda canônica com autoridades Auth reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('preserva criança com B após A, consulta vínculo pós-login e respeita comunicação/negação atuais', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      team = await s.superadmin(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'communicate', 'organize_activities']),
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
      .values({ accountId: home.principalId, createdAt:new Date() })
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
