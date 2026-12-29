/** Auth+Hub completos, HTTP e PostgreSQL reais; headers são apenas transporte da borda já verificada. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHmacMessage,
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
  verifyHmacSignature,
} from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
import { createHubProtectedTargetClient } from '../../../helpdesk/src/infrastructure/gateways/hub-protected-target.client'
import {
  openProtectedChannelsApp,
  protectedHubReportRows,
} from '../../../helpdesk/tests/support/protected-channels-app'
import {
  createDbConnection,
  type DbConnection,
} from '../../../hub/src/infrastructure/persistence/drizzle/db'
import {
  channels,
  generalContentSubjects,
  generalModerationDecisions,
  generalModerationOutbox,
  reactions,
  spaces,
  threads,
} from '../../../hub/src/infrastructure/persistence/drizzle/schema'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import * as memberSchema from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  adultPublicIdentities,
  familyAccounts,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 Hub geral: fluxo publicado com autoridade atual real', () => {
  let stack: P102Stack | undefined, hub: DbConnection | undefined
  let protectedApp: Awaited<ReturnType<typeof openProtectedChannelsApp>> | undefined
  const protectedSecret = 'synthetic-helpdesk-hmac-p114-report'
  let protectedSourceCalls = 0
  beforeAll(async () => {
    if (!configured) throw Error('Banco local ausente')
    stack = await startP102Stack(configured)
    hub = createDbConnection(stack.hub.databaseUrl, { max: 2 })
    const base = new URL(configured)
    base.pathname = '/helpdesk_test'
    const sourceUrl = stack.hub.url
    protectedApp = await openProtectedChannelsApp({
      databaseUrl: base.toString(),
      clock: () => new Date(),
      protectedHubTargets: (clock) =>
        createHubProtectedTargetClient({
          gatewayUrl: 'https://transport.test',
          secret: protectedSecret,
          clock,
          // Só transporte da borda é dublê: HMAC verificado; fonte Hub e Auth fazem autoridade real.
          fetchImpl: async (input, init) => {
            const req =
                input instanceof Request
                  ? new Request(input, init)
                  : new Request(String(input), init),
              body = await req.text(),
              path = new URL(req.url).pathname
            const verified = verifyHmacSignature({
              secret: protectedSecret,
              body: canonicalHmacMessage({ method: req.method, path, body }),
              signatureHeader: req.headers.get('x-signature') ?? undefined,
              nowSeconds: Math.floor(Date.now() / 1000),
              toleranceSeconds: 30,
            })
            if (!verified.valid || req.headers.get('x-consumer-id') !== 'helpdesk')
              return new Response(null, { status: 401 })
            protectedSourceCalls++
            return fetch(new URL(path, sourceUrl), {
              method: req.method,
              headers: {
                'content-type': 'application/json',
                'x-consumer-id': 'helpdesk',
                'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
              },
              body,
              redirect: 'error',
              signal: init?.signal,
            })
          },
        }),
    })
  }, 240000)
  afterAll(async () => {
    const errors: unknown[] = []
    for (const close of [() => protectedApp?.close(), () => hub?.close(), () => stack?.stop()])
      try {
        await close()
      } catch (error) {
        errors.push(error)
      }
    if (errors.length) throw new AggregateError(errors, 'Limpeza do probe protegido falhou.')
  }, 60000)
  const context = () => {
    if (!stack || !hub) throw Error('Stack ausente')
    return { s: stack, store: hub.db }
  }
  test('StudyB atual após A removido atravessa criação, revisão, denúncia, recurso e revogação sem adotar origem B', async () => {
    const { s, store } = context(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'organize_activities']),
      study = await s.studySession(guest.guestId, profileId),
      staff = await s.superadmin()
    await s.db
      .update(familyAccounts)
      .set({ principalUserId: null, state: 'recovery_pending' })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    const ageFacts = await s.authPost(
      '/auth/internal/profiles/age-bands',
      { profileIds: [profileId] },
      { 'x-consumer-id': 'members' },
    )
    expect(ageFacts.status).toBe(200)
    expect(await ageFacts.json()).toMatchObject({ bands: [{ profileId, band: 'construtor' }] })
    await store.execute(
      sql`insert into hub.account_deletion_fences(account_id) values(${home.principalId}::uuid)`,
    )
    const childHeaders = {
        'x-auth-user-id': profileId,
        'x-auth-account-id': guest.guestId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
      },
      staffHeaders = {
        'x-auth-user-id': staff.userId,
        'x-auth-user-role': 'superadmin',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: staff.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
      }
    const call = async (
      path: string,
      headers: Record<string, string>,
      body?: unknown,
      method = body === undefined ? 'GET' : 'POST',
    ) =>
      fetch(`${s.hub.url}${path}`, {
        method,
        headers: {
          ...headers,
          'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
          'content-type': 'application/json',
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      })
    const spaceId = randomUUID(),
      channelId = randomUUID(),
      at = new Date()
    await store.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Comunidade factual',
      audience: 'kids',
      requiresApproval: true,
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: at,
      updatedAt: at,
    })
    await store.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Construções',
      createdAt: at,
      updatedAt: at,
    })
    await s.db
      .update(profiles)
      .set({
        name: 'Nome privado que não pode sair',
        publicNickname: 'Faísca',
        publicProfileEnabled: false,
      })
      .where(eq(profiles.id, profileId))
    const created = await call(`/hub/channels/${channelId}/threads`, childHeaders, {
      title: 'Construção preservada',
      body: 'Meu primeiro protótipo',
    })
    const createdBody: unknown = await created.json()
    expect({ status: created.status, body: createdBody }).toMatchObject({ status: 201 })
    expect(createdBody).toMatchObject({ authorDisplayName: 'Faísca', authorPublic: false })
    expect(JSON.stringify(createdBody)).not.toContain('Nome privado que não pode sair')
    const post = z.object({ id: z.string(), status: z.literal('pending') }).parse(createdBody),
      binding = (
        await store
          .select()
          .from(generalContentSubjects)
          .where(eq(generalContentSubjects.targetId, post.id))
      )[0]
    expect(binding).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    const pending = await call(`/hub/admin/pending?spaceId=${spaceId}`, staffHeaders),
      pendingBody: unknown = await pending.json()
    expect({ status: pending.status, body: pendingBody }).toMatchObject({
      status: 200,
      body: { items: [{ id: post.id, authorKind: 'learner_profile', authorAccountId: null }] },
    })
    expect(JSON.stringify(pendingBody)).not.toContain(home.principalId)
    expect(JSON.stringify(createdBody)).not.toContain(study.sessionId)
    const operationId = randomUUID()
    expect(
      (await call(`/hub/admin/threads/${post.id}/approve`, staffHeaders, { operationId })).status,
    ).toBe(200)
    expect(
      (await call(`/hub/admin/threads/${post.id}/approve`, staffHeaders, { operationId })).status,
    ).toBe(200)
    expect(
      (
        await store
          .select()
          .from(generalModerationOutbox)
          .where(eq(generalModerationOutbox.decisionId, operationId))
      ).length,
    ).toBe(1)
    expect(
      (await call(`/hub/threads/${post.id}/reactions`, childHeaders, { emoji: '👍' })).status,
    ).toBe(200)
    expect((await call(`/hub/channels/${channelId}/seen`, childHeaders, {})).status).toBe(200)
    if (!protectedApp) throw new Error('Atendimento real ausente')
    const reportCommand = {
      operationId: randomUUID(),
      target: { kind: 'thread', id: post.id },
      reason: 'RELATO_PROTEGIDO_INTEGRADO_7dc1',
    }
    const receipt = await protectedApp.call(
      'POST',
      '/helpdesk/protected-hub-reports',
      childHeaders,
      reportCommand,
    )
    expect(receipt).toEqual({ status: 201, body: { received: true } })
    const [protectedRecord] = await protectedHubReportRows(protectedApp, reportCommand.operationId)
    expect(protectedRecord?.evidence.reporter).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(protectedRecord?.evidence.evidence.author).toEqual(protectedRecord?.evidence.reporter)
    expect(protectedRecord?.automaticConflicts).toEqual([])
    expect(Number((await store.execute(sql`select count(*) as n from hub.reports`))[0]?.n)).toBe(0)
    const sourceCalls = protectedSourceCalls
    expect(
      (
        await protectedApp.call(
          'POST',
          '/helpdesk/protected-hub-reports',
          childHeaders,
          reportCommand,
        )
      ).status,
    ).toBe(201)
    expect(protectedSourceCalls).toBe(sourceCalls)
    // O backend antigo jamais recebe/guarda o relato, mesmo sem o encaminhamento da borda.
    expect(
      (await call(`/hub/threads/${post.id}/report`, childHeaders, { reason: 'Não gravar' })).status,
    ).toBe(503)
    expect(
      (
        await call(`/hub/admin/threads/${post.id}/hide`, staffHeaders, {
          operationId: randomUUID(),
          reason: 'Vamos rever este texto.',
        })
      ).status,
    ).toBe(200)
    expect(
      (
        await call(`/hub/threads/${post.id}/appeal`, childHeaders, {
          message: 'Revisei o meu texto.',
        })
      ).status,
    ).toBe(200)
    const mine = await call('/hub/my-moderation', childHeaders)
    expect({ status: mine.status, body: await mine.json() }).toMatchObject({
      status: 200,
      body: { removed: [{ targetId: post.id, appeal: { status: 'open' } }] },
    })
    await s.db
      .update(profileGuardians)
      .set({
        state: 'revoked',
        endsAt: new Date(),
        authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
      })
      .where(
        and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, guest.guestId)),
      )
    expect(
      (
        await call(`/hub/channels/${channelId}/threads`, childHeaders, {
          title: 'Não pode nascer',
          body: 'Sessão antiga',
        })
      ).status,
    ).toBe(403)
    expect(
      (await store.select().from(threads).where(eq(threads.channelId, channelId))).length,
    ).toBe(1)
    expect(
      (await store.select().from(reactions).where(eq(reactions.targetId, post.id))).length,
    ).toBe(1)
    expect(
      (
        await store
          .select()
          .from(generalModerationDecisions)
          .where(eq(generalModerationDecisions.id, operationId))
      ).length,
    ).toBe(1)
    await s.db
      .update(users)
      .set({ role: 'staff', version: sql`${users.version}+1` })
      .where(eq(users.id, staff.userId))
    const demoted = await call(`/hub/admin/threads/${post.id}/pin`, staffHeaders, {
      operationId: randomUUID(),
    })
    expect({ status: demoted.status, body: await demoted.json() }).toMatchObject({
      status: 403,
      body: { error: { code: 'HUB_ACTOR_IDENTITY_DENIED' } },
    })
    expect((await call(`/hub/admin/pending?spaceId=${spaceId}`, staffHeaders)).status).toBe(200)
  }, 15000)
  test('DI real lê licença histórica C e controle P no Mural/Clube, sem acesso do autorizador B nem oficina semnamespace', async () => {
    const { s, store } = context(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      p = await s.prepareChild(home, source)
    expect((await s.settleAdmission(p)).profile).toBe('ready')
    const guardian = await s.inviteGuardian(home, p, ['read_progress', 'organize_activities']),
      study = await s.studySession(guardian.guestId, p),
      c = await s.user(),
      entitlements = new DrizzleEntitlementRepository(
        drizzle(s.membersSql, { schema: memberSchema }),
      )
    const grant = async (accountId: string, ref: string) => {
      const at = new Date(),
        offerId = randomUUID(),
        productId = randomUUID(),
        entry = EntitlementAggregate.grant({
          id: randomUUID(),
          userId: accountId,
          productId,
          productKind: 'community',
          accessType: 'community',
          courseRef: ref,
          offerId,
          snapshot: {
            productId,
            offerId,
            offerSlug: ref,
            sku: ref,
            name: 'Concessão histórica manual sintética',
            kind: 'community',
            accessType: 'community',
            courseRef: ref,
            fulfillment: null,
            resolvedAt: at.toISOString(),
            accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
          },
          sourceKind: 'manual',
          sourceId: `fixture:${randomUUID()}`,
          grantedAt: at,
          expiresAt: null,
          idempotencyKey: randomUUID(),
        })
      expect(await entitlements.save(entry)).toBe(true)
      return entry
    }
    await grant(guardian.guestId, 'mural-dos-criadores')
    await grant(c, 'clube-dos-criadores')
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: c, principalUserId: null, state: 'recovery_pending' })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    await s.membersSql`insert into members.parent_controls(user_id,account_id,clube,updated_by,updated_at) values(${p},${home.principalId},false,${guardian.guestId},now())`
    const header = {
      'x-auth-user-id': p,
      'x-auth-account-id': guardian.guestId,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
      'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
    }
    const current = async (slug: string) => {
      const response = await fetch(`${s.hub.url}/hub/spaces/${slug}`, { headers: header })
      return { status: response.status, body: await response.json() }
    }
    for (const slug of ['mural-dos-criadores', 'clube-dos-criadores'])
      await store.insert(spaces).values({
        id: randomUUID(),
        slug,
        name: slug,
        audience: 'kids',
        requiresApproval: true,
        accessConfig: {
          visibility: 'community_gated',
          courses: [],
          roles: [],
          communities: [slug],
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    expect(new Set([p, home.principalId, guardian.guestId, c]).size).toBe(4)
    expect((await current('mural-dos-criadores')).status).toBe(403)
    expect(await current('clube-dos-criadores')).toMatchObject({
      status: 200,
      body: { locked: true, lockReason: 'parent' },
    })
    const muralGrant = await grant(c, 'mural-dos-criadores')
    expect(await current('mural-dos-criadores')).toMatchObject({
      status: 200,
      body: { locked: false, canInteract: true },
    })
    await s.membersSql`update members.parent_controls set clube=true,updated_at=now() where user_id=${p}`
    expect(await current('clube-dos-criadores')).toMatchObject({
      status: 200,
      body: { locked: false, canInteract: true },
    })
    muralGrant.revoke(new Date())
    expect(await entitlements.update(muralGrant)).toBe(true)
    expect((await current('mural-dos-criadores')).status).toBe(403)
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    expect((await current('clube-dos-criadores')).status).toBe(403)
  }, 15000)
  test('denúncia contra autor adulto real o afasta no primeiro commit; sessão revogada não abre outro caso', async () => {
    const { s, store } = context()
    if (!protectedApp) throw new Error('Atendimento ausente')
    const author = await s.superadmin('admin'),
      reporter = await s.superadmin('admin'),
      spaceId = randomUUID(),
      channelId = randomUUID(),
      at = new Date()
    await store.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Alvo adulto factual',
      audience: 'adult',
      requiresApproval: false,
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: at,
      updatedAt: at,
    })
    await store.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Relato',
      createdAt: at,
      updatedAt: at,
    })
    // Proposta Família: o adulto publica com o apelido público (fonte única no Auth).
    await s.db.insert(adultPublicIdentities).values({
      userId: author.userId,
      nickname: 'Autoria Real',
      lastRequestId: randomUUID(),
      createdAt: at,
      updatedAt: at,
    })
    const authorHeaders = {
      'x-auth-user-id': author.userId,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: author.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
    }
    const created = await fetch(`${s.hub.url}/hub/channels/${channelId}/threads`, {
      method: 'POST',
      headers: {
        ...authorHeaders,
        'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Autoria adulta real',
        body: 'Contexto factual que será preservado',
      }),
    })
    expect(created.status).toBe(201)
    const target = z.object({ id: z.uuid() }).parse(await created.json())
    const reporterHeaders = {
        'x-auth-user-id': reporter.userId,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
        'x-auth-user-email': 'reporter-protected@example.com',
        [REGULAR_SESSION_HEADER]: reporter.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
      },
      command = {
        operationId: randomUUID(),
        target: { kind: 'thread', id: target.id },
        reason: 'Denúncia protegida de autoria adulta',
      }
    expect(
      await protectedApp.call('POST', '/helpdesk/protected-hub-reports', reporterHeaders, command),
    ).toEqual({ status: 201, body: { received: true } })
    const [record] = await protectedHubReportRows(protectedApp, command.operationId)
    if (!record) throw new Error('Registro privado ausente')
    expect(record.evidence.evidence.author).toEqual({
      subjectKind: 'adult_account',
      subjectId: author.userId,
      creatorAccountSnapshotId: author.userId,
      subjectCreatedAt: null,
    })
    expect(record.automaticConflicts).toEqual([author.userId])
    expect(JSON.stringify(record)).not.toContain(reporter.sessionId)
    expect(
      (await protectedApp.call('GET', `/helpdesk/tickets/${record.ticketId}`, authorHeaders))
        .status,
    ).toBe(404)
    expect(
      (await protectedApp.call('GET', `/helpdesk/tickets/${record.ticketId}`, reporterHeaders))
        .status,
    ).toBe(200)
    const commentResponse = await fetch(`${s.hub.url}/hub/threads/${target.id}/comments`, {
      method: 'POST',
      headers: {
        ...authorHeaders,
        'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ body: 'Comentário com autoria adulta comprovada' }),
    })
    expect(commentResponse.status).toBe(201)
    const comment = z.object({ id: z.uuid() }).parse(await commentResponse.json()),
      commentCommand = {
        operationId: randomUUID(),
        target: { kind: 'comment', id: comment.id },
        reason: 'Relato sobre comentário',
      }
    expect(
      (
        await protectedApp.call(
          'POST',
          '/helpdesk/protected-hub-reports',
          reporterHeaders,
          commentCommand,
        )
      ).status,
    ).toBe(201)
    const [commentRecord] = await protectedHubReportRows(protectedApp, commentCommand.operationId)
    expect(commentRecord?.evidence.evidence).toMatchObject({
      target: { kind: 'comment', id: comment.id },
      threadId: target.id,
      author: { subjectKind: 'adult_account', subjectId: author.userId },
    })
    expect(commentRecord?.automaticConflicts).toEqual([author.userId])
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, reporter.sessionId))
    const refused = { ...command, operationId: randomUUID() }
    expect(
      (await protectedApp.call('POST', '/helpdesk/protected-hub-reports', reporterHeaders, refused))
        .status,
    ).toBe(503)
    expect(await protectedHubReportRows(protectedApp, refused.operationId)).toHaveLength(0)
    expect(Number((await store.execute(sql`select count(*) as n from hub.reports`))[0]?.n)).toBe(0)
  })
})
