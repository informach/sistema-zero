/** Auth, Members e Hub reais por HTTP/SQL. Dados e ingressos da família são sintéticos. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { HubModerationDeliveryReceiptSchema } from '@sistemazero/core/hub-moderation-delivery'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import {
  createDbConnection,
  type DbConnection,
} from '../../../hub/src/infrastructure/persistence/drizzle/db'
import {
  channels,
  generalModerationOutbox,
  spaces,
} from '../../../hub/src/infrastructure/persistence/drizzle/schema'
import * as memberSchema from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  profileGuardians,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02: entrega aceita de moderação com as fontes reais', () => {
  let stack: P102Stack | undefined, hub: DbConnection | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco ausente')
    stack = await startP102Stack(configured)
    hub = createDbConnection(stack.hub.databaseUrl, { max: 2 })
  }, 240_000)
  afterAll(async () => {
    await hub?.close()
    await stack?.stop()
  }, 60_000)

  test('A removido, B revogado: o aceite dá prêmio ao perfil e o ACK perdido não repete o efeito', async () => {
    if (!stack || !hub) throw new Error('Stack ausente')
    const s = stack,
      store = hub.db,
      members = drizzle(s.membersSql, { schema: memberSchema }),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'organize_activities']),
      study = await s.studySession(guest.guestId, profileId),
      admin = await s.superadmin()
    await s.db
      .update(familyAccounts)
      .set({ principalUserId: null, state: 'recovery_pending' })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    await members
      .insert(memberSchema.accountDeletionFences)
      .values({ accountId: home.principalId, createdAt: new Date() })
    const spaceId = randomUUID(),
      channelId = randomUUID(),
      now = new Date()
    await store.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Comunidade sintética',
      audience: 'kids',
      requiresApproval: true,
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await store.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Construções',
      createdAt: now,
      updatedAt: now,
    })
    const callHub = (path: string, headers: Record<string, string>, body: unknown) =>
      fetch(`${s.hub.url}${path}`, {
        method: 'POST',
        headers: {
          ...headers,
          'x-internal-token': 'p102-hub-internal-token-0123456789abcdef',
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      })
    const created = await callHub(
      `/hub/channels/${channelId}/threads`,
      {
        'x-auth-user-id': profileId,
        'x-auth-account-id': guest.guestId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
      },
      {
        title: 'Construção da criança',
        body: 'Pedido de conferência do projeto.',
        attachmentIds: [],
      },
    )
    expect(created.status).toBe(201)
    const post = (await created.json()) as { id: string }
    // A sessão antiga B já não autoriza a criança quando a equipe aceita a moderação.
    await s.db
      .update(profileGuardians)
      .set({ state: 'revoked', endsAt: new Date() })
      .where(
        and(
          eq(profileGuardians.profileId, profileId),
          eq(profileGuardians.userId, guest.guestId),
        ),
      )
    const decisionId = randomUUID(),
      approved = await callHub(
        `/hub/admin/threads/${post.id}/approve`,
        {
          'x-auth-user-id': admin.userId,
          'x-auth-user-role': 'superadmin',
          'x-auth-user-status': 'active',
          [REGULAR_SESSION_HEADER]: admin.sessionId,
          [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
        },
        { operationId: decisionId },
      )
    expect(approved.status).toBe(200)
    const [delivery] = await store
      .select()
      .from(generalModerationOutbox)
      .where(eq(generalModerationOutbox.decisionId, decisionId))
    if (!delivery) throw new Error('Outbox não criada pela decisão real')
    const request = {
        purpose: 'hub_moderation_delivery_v1',
        deliveryId: delivery.id,
        payloadHash: delivery.payloadHash,
      },
      apply = () =>
        s.membersRequest('/members/internal/hub-moderation-deliveries/apply', {
          method: 'POST',
          headers: { 'x-consumer-id': 'hub' },
          body: request,
        }),
      replies = await Promise.all([apply(), apply()])
    expect(replies.map((response) => response.status)).toEqual([200, 200])
    const first = HubModerationDeliveryReceiptSchema.parse(await replies[0]?.json()),
      second = HubModerationDeliveryReceiptSchema.parse(await replies[1]?.json())
    expect(first).toEqual(second)
    expect(first.subject).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(first.state).toBe('applied')
    expect(JSON.stringify(first)).not.toContain(study.sessionId)
    const events = await members
      .select()
      .from(memberSchema.xpEvents)
      .where(
        and(
          eq(memberSchema.xpEvents.userId, profileId),
          eq(memberSchema.xpEvents.sourceType, 'clube_thread'),
          eq(memberSchema.xpEvents.sourceId, post.id),
        ),
      )
    expect(events).toHaveLength(1)
    expect(events[0]?.amount).toBe(5)
    const [profile] = await members
      .select()
      .from(memberSchema.gamificationProfiles)
      .where(
        and(
          eq(memberSchema.gamificationProfiles.userId, profileId),
          eq(memberSchema.gamificationProfiles.audience, 'kids'),
        ),
      )
    expect(profile?.accountId).toBe(home.principalId)
    expect(profile?.accountId).not.toBe(guest.guestId)
    s.stopAuthority()
    const replay = await apply()
    expect(replay.status).toBe(200)
    expect(await replay.json()).toEqual(first)
  }, 30_000)
})
