/** Auth+Hub completos, HTTP e PostgreSQL reais; headers são apenas transporte da borda já verificada. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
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
  familyAccounts,
  profileGuardians,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 Hub geral: fluxo publicado com autoridade atual real', () => {
  let stack: P102Stack | undefined, hub: DbConnection | undefined
  beforeAll(async () => {
    if (!configured) throw Error('Banco local ausente')
    stack = await startP102Stack(configured)
    hub = createDbConnection(stack.hub.databaseUrl, { max: 2 })
  }, 240000)
  afterAll(async () => {
    await hub?.close()
    await stack?.stop()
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
    expect(
      (
        await call(`/hub/threads/${post.id}/report`, childHeaders, {
          reason: 'Pedido de conferência',
        })
      ).status,
    ).toBe(200)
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
})
