import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { ADULT_REMOVAL_RETENTION_POLICIES } from '@sistemazero/core/account-removal/peer'
import {
  AdultRemovalPurposeRequestSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { AdultRemovalPeerService } from '../../src/application/account-removal/adult-removal-peer.service'
import { captureAdultRemovalPurpose } from '../../src/domain/account-removal/adult-removal'
import { createAdultRemovalPurposeHttpGateway } from '../../src/infrastructure/gateways/adult-removal-purpose-http.gateway'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  adultRemovalPeerReceipts,
  appeals,
  channels,
  reactions,
  readState,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'

/**
 * Par Hub da remoção adulta V2 (P1-02/A6). O propósito passa pelo gateway HTTP real; o conteúdo
 * do Auth é montado aqui. A autoridade real Auth↔Hub fica para o probe de aceite (A8).
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const at = Date.parse('2026-12-01T12:00:00.000Z')

describe.skipIf(!databaseUrl)('par Hub da remoção adulta V2 (PostgreSQL)', () => {
  let connection: DbConnection
  const ownedSpaces: string[] = []
  beforeAll(async () => {
    const url = new URL(databaseUrl as string)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Use a dedicated loopback test database')
    connection = createDbConnection(databaseUrl as string, { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  })
  afterAll(async () => {
    if (connection) {
      if (ownedSpaces.length)
        await connection.db.delete(spaces).where(inArray(spaces.id, ownedSpaces))
      await connection.close()
    }
  })

  function purpose(operationId: string, accountId: string, confirmed = true) {
    const request = AdultRemovalPurposeRequestSchema.parse({
        purpose: 'adult_removal_purpose_v2',
        operationId,
        target: { kind: 'adult_account', accountId },
      }),
      confirmation = confirmed
        ? {
            operationId,
            caseId: randomUUID(),
            target: request.target,
            state: 'confirmed' as const,
            purposeHash: '1'.repeat(64),
            confirmedAt: new Date(at - 1000).toISOString(),
            counts: {
              profiles: 1,
              guardianships: 1,
              financialFamilies: 1,
              memberships: 1,
              adultInstitutionLinks: 0,
            },
            captureHash: '2'.repeat(64),
            scopeHash: '3'.repeat(64),
            fencedAccountVersion: 1,
          }
        : null
    return {
      source: 'auth-adult-removal-purpose-v2' as const,
      request,
      confirmation,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
      snapshotHash: sha256Hex(canonicalAdultRemovalPurpose({ request, confirmation })),
    }
  }
  function peer(confirmed = true) {
    const clock = () => new Date(at + 10)
    return new AdultRemovalPeerService(
      createAdultRemovalPurposeHttpGateway({
        baseUrl: 'http://auth.test',
        internalToken: 'token-de-teste-interno',
        clock,
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(String(init?.body)) as {
            operationId: string
            target: { accountId: string }
          }
          return Response.json(purpose(body.operationId, body.target.accountId, confirmed))
        },
      }),
      new DrizzleAdultRemovalPeerRepository(connection.db, clock),
      clock,
    )
  }
  async function seed() {
    const accountId = randomUUID(),
      now = new Date(at - 60_000),
      ids: Record<'adult' | 'kids', { space: string; channel: string; thread: string }> = {
        adult: { space: randomUUID(), channel: randomUUID(), thread: randomUUID() },
        kids: { space: randomUUID(), channel: randomUUID(), thread: randomUUID() },
      }
    for (const audience of ['adult', 'kids'] as const) {
      const id = ids[audience]
      ownedSpaces.push(id.space)
      await connection.db.insert(spaces).values({
        id: id.space,
        slug: id.space,
        name: 'Espaço',
        audience,
        accessConfig: { visibility: 'public', courses: [], roles: [] },
        createdAt: now,
        updatedAt: now,
      })
      await connection.db.insert(channels).values({
        id: id.channel,
        spaceId: id.space,
        slug: id.channel,
        name: 'Canal',
        createdAt: now,
        updatedAt: now,
      })
      // Tópico de outra pessoa; a conta (ou o perfil-padrão de UUID igual) só interagiu.
      await connection.db.insert(threads).values({
        id: id.thread,
        channelId: id.channel,
        authorId: randomUUID(),
        title: 'Tópico',
        slug: id.thread,
        body: 'Olá',
        lastActivityAt: now,
        createdAt: now,
      })
      await connection.db.insert(reactions).values({
        id: randomUUID(),
        targetType: 'thread',
        targetId: id.thread,
        userId: accountId,
        emoji: '👍',
        createdAt: now,
      })
      await connection.db.insert(readState).values({
        id: randomUUID(),
        userId: accountId,
        channelId: id.channel,
        lastSeenAt: now,
        updatedAt: now,
      })
      await connection.db.insert(appeals).values({
        id: randomUUID(),
        targetType: 'thread',
        targetId: randomUUID(),
        spaceId: id.space,
        spaceAudience: audience,
        authorId: accountId,
        message: 'Peço revisão.',
        createdAt: now,
      })
    }
    return { accountId, ids }
  }

  test('apaga somente appeals adultos históricos e preserva interações sem namespace comprovado', async () => {
    const s = await seed(),
      command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace: 'hub' as const,
        operationId: randomUUID(),
        target: { kind: 'adult_account' as const, accountId: s.accountId },
        expectedPurposeHash: '1'.repeat(64),
      },
      receipt = await peer().purge(command)
    expect(receipt.policy).toBe('hub-adult-namespace-v4')
    // v4: o recibo traz também as contagens do conteúdo do adulto (zero nesta fixture).
    expect(receipt.deleted).toEqual({
      appeals: 1,
      community_agreement_receipts: 0,
      native_reactions: 0,
      native_read_state: 0,
      native_mutes_bans: 0,
      general_moderation_seen: 0,
      native_attachments: 0,
      native_bindings_released: 0,
      native_comments: 0,
      native_comments_redacted: 0,
      native_publication_reservations: 0,
      native_threads: 0,
      native_threads_redacted: 0,
      queued_attachments: 0,
      queued_studio_artifacts: 0,
      reactions_on_removed: 0,
      studio_publication_events: 0,
    })
    expect(receipt.retained).toEqual({
      ...Object.fromEntries(
        Object.keys(ADULT_REMOVAL_RETENTION_POLICIES.hub.dispositions).map((key) => [key, 0]),
      ),
      ambiguous_reactions: 2,
      ambiguous_read_state: 2,
      ambiguous_mutes_bans: 0,
      ambiguous_threads: 0,
      ambiguous_comments: 0,
      ambiguous_moderation_seen: 0,
    })
    const kidsReactions = await connection.db
      .select()
      .from(reactions)
      .where(and(eq(reactions.userId, s.accountId), eq(reactions.targetId, s.ids.kids.thread)))
    expect(kidsReactions.length).toBe(1)
    const kidsRead = await connection.db
      .select()
      .from(readState)
      .where(and(eq(readState.userId, s.accountId), eq(readState.channelId, s.ids.kids.channel)))
    expect(kidsRead.length).toBe(1)
    const remainingAppeals = await connection.db
      .select({ audience: appeals.spaceAudience })
      .from(appeals)
      .where(eq(appeals.authorId, s.accountId))
    expect(remainingAppeals).toEqual([{ audience: 'kids' }])
    const again = await peer().purge(command)
    expect(again.receiptHash).toBe(receipt.receiptHash)
  })

  test('propósito vencido antes do recibo desfaz os efeitos SQL da limpeza', async () => {
    const s = await seed(),
      operationId = randomUUID(),
      command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace: 'hub' as const,
        operationId,
        target: { kind: 'adult_account' as const, accountId: s.accountId },
        expectedPurposeHash: '1'.repeat(64),
      },
      proof = purpose(operationId, s.accountId)
    let current = at + 10
    const { assertCurrent } = captureAdultRemovalPurpose(
      proof,
      proof.request,
      () => new Date(current),
    )
    const repository = new DrizzleAdultRemovalPeerRepository(connection.db, () => {
      // O SQL já aconteceu quando a limpeza captura o instante do recibo.
      current = at + 2_000
      return new Date(current)
    })
    const failure = await repository.purge(command, assertCurrent).then(
      () => null,
      (error: { code?: string }) => error.code,
    )
    expect(failure).toBe('ADULT_REMOVAL_PURPOSE_UNAVAILABLE')
    expect(
      (await connection.db.select().from(appeals).where(eq(appeals.authorId, s.accountId))).length,
    ).toBe(2)
    expect(
      (
        await connection.db
          .select()
          .from(adultRemovalPeerReceipts)
          .where(eq(adultRemovalPeerReceipts.operationId, operationId))
      ).length,
    ).toBe(0)
  })

  test('sem confirmação nada é apagado nem registrado', async () => {
    const s = await seed(),
      operationId = randomUUID(),
      failure = await peer(false)
        .purge({
          purpose: 'adult_removal_peer_v2',
          namespace: 'hub',
          operationId,
          target: { kind: 'adult_account', accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        })
        .then(
          () => null,
          (error: { code?: string }) => error.code,
        )
    expect(failure).toBe('ADULT_REMOVAL_PEER_NOT_CONFIRMED')
    expect(
      (await connection.db.select().from(reactions).where(eq(reactions.userId, s.accountId)))
        .length,
    ).toBe(2)
    expect(
      (
        await connection.db
          .select()
          .from(adultRemovalPeerReceipts)
          .where(eq(adultRemovalPeerReceipts.operationId, operationId))
      ).length,
    ).toBe(0)
  })

  test('trocar audiência do espaço não apaga interação infantil; appeals mantêm audiência histórica', async () => {
    const s = await seed()
    await connection.db
      .update(spaces)
      .set({ audience: 'adult' })
      .where(eq(spaces.id, s.ids.kids.space))
    await connection.db
      .update(spaces)
      .set({ audience: 'kids' })
      .where(eq(spaces.id, s.ids.adult.space))
    const command = {
      purpose: 'adult_removal_peer_v2' as const,
      namespace: 'hub' as const,
      operationId: randomUUID(),
      target: { kind: 'adult_account' as const, accountId: s.accountId },
      expectedPurposeHash: '1'.repeat(64),
    }
    const receipt = await peer().purge(command)
    expect(
      (await connection.db.select().from(reactions).where(eq(reactions.userId, s.accountId)))
        .length,
    ).toBe(2)
    expect(
      (await connection.db.select().from(readState).where(eq(readState.userId, s.accountId)))
        .length,
    ).toBe(2)
    expect(
      await connection.db
        .select({ audience: appeals.spaceAudience })
        .from(appeals)
        .where(eq(appeals.authorId, s.accountId)),
    ).toEqual([{ audience: 'kids' }])
    expect(receipt.retained.ambiguous_reactions).toBe(2)
    expect(receipt.retained.ambiguous_read_state).toBe(2)
    expect(receipt.deleted.appeals).toBe(1)
    expect(await peer().purge(command)).toEqual(receipt)
  })
})
