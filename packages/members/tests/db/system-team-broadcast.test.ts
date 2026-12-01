import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  ConversationDeliveryLifecycleRecord,
  ConversationDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'
import { canonicalConversationDeliveryLifecycle } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
  StaffRecipientDirectoryRecord,
} from '@sistemazero/core/staff'
import { canonicalStaffRecipientDirectorySnapshot } from '@sistemazero/core/staff'
import { eq, inArray } from 'drizzle-orm'
import postgres from 'postgres'
import { ConversationDeliveryLifecycleUnavailableError } from '../../src/domain/conversations/conversation-delivery-lifecycle'
import type {
  PrepareSystemTeamBroadcast,
  SystemTeamBroadcastProfile,
} from '../../src/domain/conversations/system-team-broadcast'
import { SystemTeamBroadcastConflictError } from '../../src/domain/conversations/system-team-broadcast'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  accountDeletionFences,
  systemTeamBroadcasts as broadcasts,
  canonicalLearnerProfiles,
  learningConversationMessages,
  learningConversations,
  systemTeamBroadcastRecipients as recipients,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSystemTeamBroadcastRepository } from '../../src/infrastructure/persistence/drizzle/system-team-broadcast.repository'
import {
  openKidsJourneyTestDatabase,
  waitForKidsJourneyTestDatabaseDisconnect,
} from './kids-journey-database'

const source = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !source)
  throw new Error('URL SQL familiar obrigatória.')
if (source) {
  const url = new URL(source)
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(url.pathname)
  )
    throw new Error('Exige PostgreSQL local descartável identificado.')
}
const name = `kids_journey_broadcast_${randomUUID().replaceAll('-', '')}`,
  base = Date.parse('2026-12-01T00:00:00Z'),
  owned = new Set<string>()
let connection: DbConnection | undefined, databaseUrl: string | undefined
function db() {
  if (!connection) throw new Error('Banco ausente.')
  return connection
}
async function rejected(work: () => Promise<unknown>) {
  try {
    await work()
  } catch (cause) {
    return cause
  }
  throw new Error('Deveria recusar.')
}
describe.skipIf(!source)('envios duráveis por perfil no PostgreSQL real', () => {
  beforeAll(async () => {
    if (!source) throw new Error('URL ausente.')
    const url = new URL(source)
    url.pathname = `/${name}`
    databaseUrl = url.toString()
    connection = await openKidsJourneyTestDatabase(databaseUrl)
  }, 60_000)
  afterEach(async () => {
    if (owned.size)
      await db()
        .db.delete(broadcasts)
        .where(inArray(broadcasts.id, [...owned]))
    owned.clear()
  })
  afterAll(async () => {
    await connection?.close()
    if (!databaseUrl || !source) return
    await waitForKidsJourneyTestDatabaseDisconnect(databaseUrl)
    const url = new URL(source)
    url.pathname = '/postgres'
    const admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    try {
      if (!/^kids_journey_broadcast_[0-9a-f]{32}$/.test(name)) throw new Error('Nome inválido.')
      await admin.unsafe(`drop database "${name}"`)
    } finally {
      await admin.end()
    }
  })
  async function fixture(count = 1, clockInput?: () => Date) {
    let time = base
    const clock = clockInput ?? (() => new Date(time)),
      actor = { userId: randomUUID(), sessionId: randomUUID() },
      profiles: SystemTeamBroadcastProfile[] = Array.from({ length: count }, () => ({
        profileId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
        status: 'active',
        admissionState: 'ready',
        detailsVersion: 1,
        createdAt: '2026-11-29T00:00:00.123456Z',
        custody: { kind: 'family_account', familyId: randomUUID() },
      })),
      command: PrepareSystemTeamBroadcast = {
        id: randomUUID(),
        title: 'Encontro de criadores',
        body: 'Vamos construir uma ideia?',
        authorName: 'Equipe Sistema Zero',
        audience: { kind: 'kids' },
      },
      repo = new DrizzleSystemTeamBroadcastRepository(db().db, clock)
    profiles.sort((a, b) => a.profileId.localeCompare(b.profileId))
    owned.add(command.id)
    await db()
      .db.insert(canonicalLearnerProfiles)
      .values(
        profiles.map((profile) => ({
          profileId: profile.profileId,
          creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
          createdAt: new Date(base),
        })),
      )
    const proof = (
      action: ResolvedStaffConversationAuthorization['request']['action'] = 'manage',
    ): ResolvedStaffConversationAuthorization => ({
      state: 'resolved',
      request: { actor, action },
      role: 'staff',
      userVersion: 0,
      checkedAt: clock().toISOString(),
      validUntil: new Date(clock().getTime() + 2000).toISOString(),
    })
    const directory = (selected = profiles): StaffRecipientDirectory => {
      const records: StaffRecipientDirectoryRecord[] = selected.map((profile) => ({
          profileId: profile.profileId,
          profile: {
            ...structuredClone(profile),
            displayName: `Criador ${profile.profileId}`,
            familyState: profile.custody?.kind === 'family_account' ? 'active' : null,
          },
        })),
        page = { total: records.length, nextCursor: null }
      return {
        source: 'staff-recipient-directory-v1',
        request: { actor, query: { kind: 'select', profileIds: selected.map((p) => p.profileId) } },
        operator: proof('read'),
        records,
        page,
        snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
      }
    }
    const append = async (selected = profiles) =>
      repo.append(directory(selected), {
        broadcastId: command.id,
        profileIds: selected.map((p) => p.profileId),
      })
    const request: ConversationDeliveryLifecycleRequest = {
      purpose: 'conversation_delivery',
      operationId: command.id,
      profileIds: profiles.map((p) => p.profileId),
    }
    const facts = (
      selected: ConversationDeliveryLifecycleRecord[] = profiles.map((profile) => ({
        profileId: profile.profileId,
        profile: structuredClone(profile),
      })),
      req = request,
      lifetime = 2000,
    ) => ({
      source: 'auth-conversation-delivery-lifecycle-v1' as const,
      request: structuredClone(req),
      records: selected,
      checkedAt: clock().toISOString(),
      validUntil: new Date(clock().getTime() + lifetime).toISOString(),
      snapshotHash: sha256Hex(
        canonicalConversationDeliveryLifecycle({ request: req, records: selected }),
      ),
    })
    const confirm = async () => {
      const preview = await repo.preview(proof('read'), command.id),
        confirmation = {
          broadcastId: command.id,
          expectedManifestHash: preview.manifestHash,
          expectedRecipients: preview.recipients,
        }
      await repo.confirm(proof(), confirmation)
      return confirmation
    }
    await repo.prepare(proof(), command)
    return {
      actor,
      profiles,
      command,
      repo,
      proof,
      directory,
      append,
      request,
      facts,
      confirm,
      clock,
      setTime: (next: number) => {
        time = next
      },
    }
  }
  const first = <T>(items: T[]) => {
    const item = items[0]
    if (!item) throw new Error('Fixture ausente.')
    return item
  }
  const targets = (id: string) =>
    db()
      .db.select()
      .from(recipients)
      .where(eq(recipients.broadcastId, id))
      .orderBy(recipients.profileId)

  test('rascunho e prévia não enviam; propósito confirmado corresponde ao manifesto observado', async () => {
    const f = await fixture(),
      empty = await f.repo.preview(f.proof('read'), f.command.id)
    expect(empty).toMatchObject({
      state: 'draft',
      recipients: 0,
      pending: 0,
      delivered: 0,
      read: 0,
    })
    expect(await f.repo.pending()).toBeNull()
    await f.append()
    expect(await rejected(() => f.repo.deliver(f.facts(), f.request))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    const c = await f.confirm()
    expect((await f.repo.preview(f.proof('read'), f.command.id)).manifestHash).toBe(
      c.expectedManifestHash,
    )
    const [result] = await f.repo.deliver(f.facts(), f.request)
    expect(result).toMatchObject({
      profileId: first(f.profiles).profileId,
      status: 'delivered',
      reason: null,
    })
    const row = first(await targets(f.command.id)),
      message = first(
        await db()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.id, row.messageId)),
      )
    expect(message).toMatchObject({
      sequence: 1,
      authorRole: 'teacher',
      authorId: f.actor.userId,
      body: f.command.body,
      request: {
        purpose: 'system_team_broadcast_delivery_v1',
        broadcastId: f.command.id,
        profileId: row.profileId,
        messageId: row.messageId,
      },
    })
    expect((await f.repo.preview(f.proof('read'), f.command.id)).delivered).toBe(1)
  })
  test('nonce captura comando completo e ator; ação, confirmação desatualizada e contagem incorreta são recusadas', async () => {
    const f = await fixture()
    await f.append()
    await f.repo.prepare(f.proof(), structuredClone(f.command))
    for (const command of [
      { ...f.command, body: 'Outro' },
      { ...f.command, authorName: 'Outra' },
      {
        ...f.command,
        audience: { kind: 'student' as const, profileId: first(f.profiles).profileId },
      },
    ])
      expect(await rejected(() => f.repo.prepare(f.proof(), command))).toBeInstanceOf(
        SystemTeamBroadcastConflictError,
      )
    expect(
      await rejected(() =>
        f.repo.prepare(
          {
            ...f.proof(),
            request: { actor: { userId: randomUUID(), sessionId: randomUUID() }, action: 'manage' },
          },
          f.command,
        ),
      ),
    ).toBeInstanceOf(SystemTeamBroadcastConflictError)
    const p = await f.repo.preview(f.proof('read'), f.command.id)
    for (const cmd of [
      { broadcastId: f.command.id, expectedManifestHash: 'a'.repeat(64), expectedRecipients: 1 },
      { broadcastId: f.command.id, expectedManifestHash: p.manifestHash, expectedRecipients: 2 },
    ])
      expect(await rejected(() => f.repo.confirm(f.proof(), cmd))).toBeInstanceOf(
        SystemTeamBroadcastConflictError,
      )
    expect(
      await rejected(() =>
        f.repo.confirm(f.proof('read'), {
          broadcastId: f.command.id,
          expectedManifestHash: p.manifestHash,
          expectedRecipients: 1,
        }),
      ),
    ).toBeDefined()
    expect((await f.repo.preview(f.proof('read'), f.command.id)).state).toBe('draft')
  })
  test('seleção aditiva não limita público a50 e processa dois lotes sem duplicar', async () => {
    const f = await fixture(55)
    await f.append(f.profiles.slice(0, 50))
    await f.append(f.profiles.slice(50))
    await f.append(f.profiles.slice(0, 50))
    await f.confirm()
    const a = await f.repo.pending()
    if (!a) throw new Error('Lote ausente.')
    expect(a.profileIds).toHaveLength(50)
    const records = f.profiles
      .filter((p) => a.profileIds.includes(p.profileId))
      .map((profile) => ({ profileId: profile.profileId, profile }))
    expect(await f.repo.deliver(f.facts(records, a), a)).toHaveLength(50)
    const b = await f.repo.pending()
    if (!b) throw new Error('Segundo lote ausente.')
    expect(b.profileIds).toHaveLength(5)
    await f.repo.deliver(
      f.facts(
        f.profiles
          .filter((p) => b.profileIds.includes(p.profileId))
          .map((profile) => ({ profileId: profile.profileId, profile })),
        b,
      ),
      b,
    )
    expect(await f.repo.preview(f.proof('read'), f.command.id)).toMatchObject({
      recipients: 55,
      delivered: 55,
      pending: 0,
    })
    expect(await f.repo.pending()).toBeNull()
  }, 10_000)
  test('criador cercado e conta adulta com UUID do perfil não eliminam a criança independente', async () => {
    const f = await fixture(),
      p = first(f.profiles)
    await db()
      .db.insert(accountDeletionFences)
      .values([
        { accountId: p.creatorAccountSnapshotId, createdAt: new Date(base) },
        { accountId: p.profileId, createdAt: new Date(base) },
      ])
    await f.append()
    await f.confirm()
    expect(await f.repo.deliver(f.facts(), f.request)).toEqual([
      { profileId: p.profileId, status: 'delivered', reason: null },
    ])
    expect(
      first(
        await db()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, first(await targets(f.command.id)).conversationId)),
      ),
    ).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: p.profileId,
      creatorAccountSnapshotId: p.creatorAccountSnapshotId,
    })
  })
  test('worker usa finalidade confirmada depois de expirar SID; fatos atuais não contêm credencial da equipe', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    f.setTime(base + 60_000)
    expect(JSON.stringify(f.facts())).not.toContain(f.actor.sessionId)
    expect(first(await f.repo.deliver(f.facts(), f.request)).status).toBe('delivered')
  })
  test('dois workers concorrentes e repetição preservam uma só conversa/mensagem', async () => {
    const f = await fixture(3)
    await f.append()
    await f.confirm()
    const results = await Promise.all([
      f.repo.deliver(f.facts(), f.request),
      f.repo
        .deliver(f.facts(), { ...f.request, profileIds: [...f.request.profileIds].reverse() })
        .catch((cause) => cause),
    ])
    // A response for a different order is not accepted even when all UUIDs match.
    expect(results[1]).toBeInstanceOf(ConversationDeliveryLifecycleUnavailableError)
    const again = await Promise.all([
      f.repo.deliver(f.facts(), f.request),
      f.repo.deliver(f.facts(), f.request),
    ])
    expect(again[0]).toEqual(again[1])
    const selected = await targets(f.command.id)
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(
          inArray(
            learningConversations.id,
            selected.map((t) => t.conversationId),
          ),
        ),
    ).toHaveLength(3)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(
          inArray(
            learningConversationMessages.id,
            selected.map((t) => t.messageId),
          ),
        ),
    ).toHaveLength(3)
  })
  test('lotes inversos com fatos correspondentes serializam locks sem deadlock', async () => {
    const f = await fixture(3)
    await f.append()
    await f.confirm()
    const reverse = { ...f.request, profileIds: [...f.request.profileIds].reverse() },
      records = [...f.profiles]
        .reverse()
        .map((profile) => ({ profileId: profile.profileId, profile }))
    const results = await Promise.all([
      f.repo.deliver(f.facts(), f.request),
      f.repo.deliver(f.facts(records, reverse), reverse),
    ])
    expect(results[0]).toEqual(results[1])
    expect((await targets(f.command.id)).filter((t) => t.status === 'delivered')).toHaveLength(3)
  })
  test('ausência, arquivo, admissão, custódia, origem e tombstone cancelam sem materializar ou enviar', async () => {
    const f = await fixture(7)
    await f.append()
    await f.confirm()
    const records: ConversationDeliveryLifecycleRecord[] = f.profiles.map((profile) => ({
        profileId: profile.profileId,
        profile: structuredClone(profile),
      })),
      [a, b, c, d, e, g, h] = records
    if (!a || !b?.profile || !c?.profile || !d?.profile || !e?.profile || !g || !h)
      throw new Error('Fixtures ausentes.')
    a.profile = null
    b.profile.status = 'archived'
    c.profile.admissionState = 'pending'
    d.profile.custody = { kind: 'family_account', familyId: randomUUID() }
    e.profile.creatorAccountSnapshotId = randomUUID()
    await db()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: new Date(base) })
      .where(eq(canonicalLearnerProfiles.profileId, g.profileId))
    await db()
      .db.delete(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, h.profileId))
    expect((await f.repo.deliver(f.facts(records), f.request)).map((r) => r.reason)).toEqual([
      'profile_missing',
      'profile_archived',
      'admission_pending',
      'custody_changed',
      'identity_changed',
      'profile_erased',
      'profile_erased',
    ])
    const selected = await targets(f.command.id)
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(
          inArray(
            learningConversations.id,
            selected.map((t) => t.conversationId),
          ),
        ),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, h.profileId)),
    ).toHaveLength(0)
  })
  test('manifesto alterado depois da confirmação não vira aprovação de novo destinatário', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    await db()
      .db.update(recipients)
      .set({ displayName: 'Destino alterado' })
      .where(eq(recipients.broadcastId, f.command.id))
    expect(await rejected(() => f.repo.deliver(f.facts(), f.request))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    expect(first(await targets(f.command.id)).status).toBe('pending')
  })
  test('colisão em segundo destino reverte a primeira entrega e não adota conversa adulta', async () => {
    const f = await fixture(2)
    await f.append()
    await f.confirm()
    const selected = await targets(f.command.id),
      occupied = selected[1]
    if (!occupied) throw new Error('Segundo destino ausente.')
    const accountId = randomUUID()
    await db()
      .db.insert(learningConversations)
      .values({
        id: occupied.conversationId,
        subjectKind: 'adult_account',
        subjectId: accountId,
        creatorAccountSnapshotId: accountId,
        audience: 'adult',
        scopeKey: 'profile',
        contextType: 'general',
        workflowStatus: 'resolved',
        lastMessageSequence: 0,
        studentReadSequence: 0,
        title: 'Conversa já existente',
        createdAt: new Date(base),
        lastMessageAt: new Date(base),
      })
    expect(await rejected(() => f.repo.deliver(f.facts(), f.request))).toBeDefined()
    expect((await targets(f.command.id)).map((t) => t.status)).toEqual(['pending', 'pending'])
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, first(selected).conversationId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(
          inArray(
            learningConversationMessages.id,
            selected.map((t) => t.messageId),
          ),
        ),
    ).toHaveLength(0)
  })
  test('ACK de confirmação e entrega não recria destino apagado nem perfil terminal', async () => {
    const f = await fixture()
    await f.append()
    const command = await f.confirm()
    await f.repo.deliver(f.facts(), f.request)
    const target = first(await targets(f.command.id))
    await db()
      .db.delete(learningConversations)
      .where(eq(learningConversations.id, target.conversationId))
    await db()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: new Date(base) })
      .where(eq(canonicalLearnerProfiles.profileId, target.profileId))
    await f.repo.confirm(f.proof(), command)
    expect(
      first(
        await f.repo.deliver(f.facts([{ profileId: target.profileId, profile: null }]), f.request),
      ).status,
    ).toBe('delivered')
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, target.conversationId)),
    ).toHaveLength(0)
  })
  test('cancelamento é monotônico e não reabre confirmação nem altera entregas concluídas', async () => {
    const f = await fixture()
    await f.append()
    const command = await f.confirm()
    await f.repo.cancel(f.proof(), f.command.id)
    await f.repo.cancel(f.proof(), f.command.id)
    await f.repo.confirm(f.proof(), command)
    expect(first(await f.repo.deliver(f.facts(), f.request))).toMatchObject({
      status: 'cancelled',
      reason: 'cancelled_by_author',
    })
    expect((await f.repo.preview(f.proof('read'), f.command.id)).state).toBe('cancelled')
    expect(await f.repo.pending()).toBeNull()
  })
  test('leitura é watermark de sequência; timestamps não fabricam leitura', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    await f.repo.deliver(f.facts(), f.request)
    const target = first(await targets(f.command.id))
    await db()
      .db.update(learningConversations)
      .set({ studentLastReadAt: new Date(base + 86400_000) })
      .where(eq(learningConversations.id, target.conversationId))
    expect((await f.repo.preview(f.proof('read'), f.command.id)).read).toBe(0)
    await db()
      .db.update(learningConversations)
      .set({ studentReadSequence: 1, studentLastReadAt: new Date(0) })
      .where(eq(learningConversations.id, target.conversationId))
    expect((await f.repo.preview(f.proof('read'), f.command.id)).read).toBe(1)
  })
  test('prévia vencida e conta da equipe removida não confirmam novo propósito', async () => {
    const f = await fixture()
    await f.append()
    f.setTime(base + 30 * 60_000)
    expect(await rejected(() => f.confirm())).toBeInstanceOf(SystemTeamBroadcastConflictError)
    f.setTime(base)
    await db()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.actor.userId, createdAt: new Date(base) })
    expect(await rejected(() => f.confirm())).toBeDefined()
    expect(
      first(await db().db.select().from(broadcasts).where(eq(broadcasts.id, f.command.id))).state,
    ).toBe('draft')
  })
  test('fatos indisponíveis/expirados/trocados deixam pendência sem entrega', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    const facts = f.facts()
    for (const input of [
      { ...facts, snapshotHash: '0'.repeat(64) },
      { ...facts, validUntil: facts.checkedAt },
      { ...facts, request: { ...facts.request, operationId: randomUUID() } },
    ])
      expect(await rejected(() => f.repo.deliver(input, f.request))).toBeInstanceOf(
        ConversationDeliveryLifecycleUnavailableError,
      )
    expect(first(await targets(f.command.id)).status).toBe('pending')
  })
  test('expiração durante UPDATE real do recibo reverte conversa e mensagem já inseridas', async () => {
    const f = await fixture(1, () => new Date())
    await f.append()
    await f.confirm()
    await db().sql.unsafe(`create sequence broadcast_delivery_entered;
      create function members.broadcast_delivery_delay() returns trigger language plpgsql as $$
      begin
        if new.status='delivered' then perform nextval('broadcast_delivery_entered'); perform pg_sleep(0.6); end if;
        return new;
      end $$;
      create trigger broadcast_delivery_delay before update on members.system_team_broadcast_recipients
      for each row execute function members.broadcast_delivery_delay()`)
    let failure: unknown
    try {
      failure = await rejected(() => f.repo.deliver(f.facts(undefined, f.request, 250), f.request))
    } finally {
      await db().sql.unsafe(
        'drop trigger broadcast_delivery_delay on members.system_team_broadcast_recipients; drop function members.broadcast_delivery_delay()',
      )
    }
    expect(failure).toBeInstanceOf(ConversationDeliveryLifecycleUnavailableError)
    const [entered] = await db().sql<
      { is_called: boolean }[]
    >`select is_called from broadcast_delivery_entered`
    expect(entered?.is_called).toBe(true)
    const target = first(await targets(f.command.id))
    expect(target.status).toBe('pending')
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, target.conversationId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, target.messageId)),
    ).toHaveLength(0)
  })
  test('append concorrente repete os mesmos IDs e não altera seleção depois de confirmar', async () => {
    const f = await fixture(2),
      selected = [first(f.profiles)]
    await Promise.all([f.append(selected), f.append(selected)])
    expect(await targets(f.command.id)).toHaveLength(1)
    await f.confirm()
    await f.append(selected)
    expect(await rejected(() => f.append(f.profiles))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    expect(await targets(f.command.id)).toHaveLength(1)
  })
  test('remoção do autor cancela pendência sem usar sua sessão histórica como autorização atual', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    await db()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.actor.userId, createdAt: new Date(base) })
    expect(first(await f.repo.deliver(f.facts(), f.request))).toMatchObject({
      status: 'cancelled',
      reason: 'author_removed',
    })
  })
  test('mudança de dados públicos preserva entrega; mudança de microssegundo da origem não reutiliza identidade', async () => {
    const f = await fixture(2)
    await f.append()
    await f.confirm()
    const records = f.profiles.map((profile) => ({
        profileId: profile.profileId,
        profile: structuredClone(profile),
      })),
      a = records[0],
      b = records[1]
    if (!a || !b) throw new Error('Destinos ausentes.')
    a.profile.detailsVersion++
    b.profile.createdAt = '2026-11-29T00:00:00.123457Z'
    expect((await f.repo.deliver(f.facts(records), f.request)).map((row) => row.reason)).toEqual([
      null,
      'identity_changed',
    ])
  })
  test('seleção sem custódia ou canônico real não cria destinatário/perfil', async () => {
    const f = await fixture(),
      p = first(f.profiles)
    p.custody = null
    expect(await rejected(() => f.append())).toBeInstanceOf(SystemTeamBroadcastConflictError)
    p.custody = { kind: 'family_account', familyId: randomUUID() }
    await db()
      .db.delete(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, p.profileId))
    expect(await rejected(() => f.append())).toBeDefined()
    expect(await targets(f.command.id)).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, p.profileId)),
    ).toHaveLength(0)
  })
})
