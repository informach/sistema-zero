import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  LEARNER_REMOVAL_GRACE_MS,
  type LearnerRemovalPurpose,
  learnerRemovalPeerReceiptHash,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import { eq, inArray } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { LearnerRemovalPeerService } from '../../src/application/account-removal/learner-removal-peer.service'
import { LearnerRemovalNotConfirmedError } from '../../src/domain/account-removal/learner-removal'
import { createLearnerRemovalPurposeHttpGateway } from '../../src/infrastructure/gateways/learner-removal-purpose-http.gateway'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearnerAttachmentCleanupRepository } from '../../src/infrastructure/persistence/drizzle/learner-attachment-cleanup.repository'
import { DrizzleLearnerRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal-peer.repository'
import {
  attachmentObjectCleanups,
  attachments,
  channels,
  comments,
  learnerAttachmentCleanups,
  profileMergeReceipts,
  reactions,
  reports,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'

/**
 * Par Hub da exclusão definitiva do perfil da criança (lote 6). O propósito passa pelo gateway
 * HTTP real, com o conteúdo do Auth montado aqui.
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const requestedAt = Date.parse('2026-12-01T12:00:00.000Z')
const at = requestedAt + LEARNER_REMOVAL_GRACE_MS + 60_000

describe.skipIf(!databaseUrl)('par Hub da exclusão da criança (PostgreSQL)', () => {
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

  function record(operationId: string, profileId: string, requestedBy: string) {
    return {
      operationId,
      target: { kind: 'learner_profile' as const, profileId },
      requestedBy,
      requestedAt: new Date(requestedAt).toISOString(),
      eraseAfter: new Date(requestedAt + LEARNER_REMOVAL_GRACE_MS).toISOString(),
    }
  }
  function peer(requestedBy: string, confirmed = true) {
    const clock = () => new Date(at + 10)
    return new LearnerRemovalPeerService(
      createLearnerRemovalPurposeHttpGateway({
        baseUrl: 'http://auth.test',
        internalToken: 'token-de-teste-interno',
        fetchImpl: async (_url, init) => {
          const body = JSON.parse(String(init?.body)) as {
            operationId: string
            target: { kind: 'learner_profile'; profileId: string }
          }
          const value = record(body.operationId, body.target.profileId, requestedBy)
          const purpose: LearnerRemovalPurpose = {
            source: 'auth-learner-removal-purpose-v1',
            request: {
              purpose: 'learner_removal_purpose_v1',
              operationId: body.operationId,
              target: body.target,
            },
            confirmation: confirmed
              ? { record: value, purposeHash: learnerRemovalPurposeHash(value) }
              : null,
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(at + 2000).toISOString(),
          }
          return Response.json(purpose)
        },
      }),
      new DrizzleLearnerRemovalPeerRepository(connection.db, clock),
      clock,
    )
  }
  function command(profileId: string, requestedBy: string) {
    const operationId = randomUUID()
    return {
      purpose: 'learner_removal_peer_v1' as const,
      namespace: 'hub' as const,
      operationId,
      target: { kind: 'learner_profile' as const, profileId },
      expectedPurposeHash: learnerRemovalPurposeHash(record(operationId, profileId, requestedBy)),
    }
  }

  async function seed(profileId: string) {
    const now = new Date(at - 60_000),
      space = randomUUID(),
      channel = randomUUID(),
      other = randomUUID(),
      mine = randomUUID(),
      theirs = randomUUID(),
      onMine = randomUUID(),
      onTheirs = randomUUID(),
      report = randomUUID(),
      attachment = randomUUID()
    ownedSpaces.push(space)
    await connection.db.insert(spaces).values({
      id: space,
      slug: space,
      name: 'Mural',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(channels).values({
      id: channel,
      spaceId: space,
      slug: channel,
      name: 'Canal',
      createdAt: now,
      updatedAt: now,
    })
    const thread = (id: string, authorId: string, commentCount: number) => ({
      id,
      channelId: channel,
      authorId,
      title: 'Tópico',
      slug: id,
      body: 'Olá',
      commentCount,
      lastActivityAt: now,
      createdAt: now,
    })
    // O post da criança (com o comentário de outra pessoa) e o post de outra pessoa (com o
    // comentário da criança).
    await connection.db
      .insert(threads)
      .values([thread(mine, profileId, 1), thread(theirs, other, 1)])
    await connection.db.insert(comments).values([
      { id: onMine, threadId: mine, authorId: other, body: 'Legal!', createdAt: now },
      { id: onTheirs, threadId: theirs, authorId: profileId, body: 'Gostei', createdAt: now },
    ])
    await connection.db.insert(reactions).values({
      id: randomUUID(),
      targetType: 'thread',
      targetId: theirs,
      userId: profileId,
      emoji: '👍',
      createdAt: now,
    })
    await connection.db.insert(reports).values({
      id: report,
      targetType: 'thread',
      targetId: theirs,
      spaceId: space,
      spaceAudience: 'kids',
      reporterId: profileId,
      reason: 'Não gostei',
      createdAt: now,
    })
    await connection.db.insert(attachments).values({
      id: attachment,
      ownerId: profileId,
      kind: 'image',
      storageRef: `r2ugc:hub/${profileId}/${attachment}.png`,
      mime: 'image/png',
      sizeBytes: 10,
      originalName: 'desenho.png',
      createdAt: now,
    })
    // O anexo que OUTRA pessoa pôs no comentário dela no jogo da criança.
    const otherAttachment = randomUUID()
    await connection.db.insert(attachments).values({
      id: otherAttachment,
      ownerId: other,
      commentId: onMine,
      kind: 'image',
      storageRef: `r2ugc:hub/${other}/${otherAttachment}.png`,
      mime: 'image/png',
      sizeBytes: 10,
      originalName: 'foto.png',
      createdAt: now,
    })
    return { mine, theirs, onMine, onTheirs, report, attachment, other, otherAttachment }
  }

  test('some o que a criança fez; a denúncia fica sem conteúdo apagado; o prefixo vai à fila', async () => {
    const profileId = randomUUID(),
      guardian = randomUUID(),
      s = await seed(profileId),
      input = command(profileId, guardian)
    const receipt = await peer(guardian).purge(input)
    expect(receipt.policy).toBe('hub-learner-v2')
    expect(receipt.retained).toEqual({})
    expect(receipt.held).toEqual({ reports: 1 })
    expect(receipt.queued).toEqual({ attachment_prefix: 1, other_attachments: 1 })
    expect(
      await connection.db
        .select({ key: attachmentObjectCleanups.storageKey })
        .from(attachmentObjectCleanups)
        .where(eq(attachmentObjectCleanups.storageKey, `hub/${s.other}/${s.otherAttachment}.png`)),
    ).toHaveLength(1)
    expect(receipt.deleted).toMatchObject({
      threads: 1,
      comments: 1,
      cascaded_comments: 1,
      reactions: 1,
      attachments: 1,
    })
    expect(receipt.receiptHash).toBe(learnerRemovalPeerReceiptHash(receipt))

    const left = await connection.db
      .select({ id: threads.id, commentCount: threads.commentCount })
      .from(threads)
      .where(inArray(threads.id, [s.mine, s.theirs]))
    expect(left).toEqual([{ id: s.theirs, commentCount: 0 }])
    expect(
      (
        await connection.db
          .select()
          .from(comments)
          .where(inArray(comments.id, [s.onMine, s.onTheirs]))
      ).length,
    ).toBe(0)
    expect(
      (await connection.db.select().from(reports).where(eq(reports.id, s.report))).length,
    ).toBe(1)
    expect(
      (await connection.db.select().from(attachments).where(eq(attachments.id, s.attachment)))
        .length,
    ).toBe(0)

    // Repetir o mesmo pedido devolve o mesmo recibo, sem apagar de novo.
    expect(await peer(guardian).purge(input)).toEqual(receipt)

    // A fila: pedir arrenda; a confirmação de uma tentativa velha não vale.
    const queue = new DrizzleLearnerAttachmentCleanupRepository(
      connection.db,
      () => new Date(at + 1000),
    )
    await connection.db
      .update(learnerAttachmentCleanups)
      .set({ nextAttemptAt: new Date(at - 1) })
      .where(eq(learnerAttachmentCleanups.profileId, profileId))
    let job = await queue.claim()
    while (job && job.profileId !== profileId) job = await queue.claim()
    expect(job).toEqual({ profileId, prefix: `hub/${profileId}/`, attempts: 1 })
    if (!job) throw new Error('sem trabalho')
    expect(await queue.fail(job)).toBe(true)
    expect(await queue.complete(job)).toBe(true)
    expect(await queue.complete(job)).toBe(false)
  })

  test('o livro da junção do perfil da escola (lote M) sai junto, como S ou como F', async () => {
    const profileId = randomUUID(),
      guardian = randomUUID(),
      other = randomUUID(),
      asTarget = randomUUID(),
      asSource = randomUUID(),
      unrelated = randomUUID()
    await seed(profileId)
    const row = (runId: string, source: string, targetId: string) => ({
      runId,
      sourceProfileId: source,
      targetProfileId: targetId,
      state: 'reverted' as const,
      consentHash: 'c'.repeat(64),
      rows: [{ table: 'threads', original: { author_id: source } }],
      revertedAt: new Date(at - 1000),
    })
    await connection.db
      .insert(profileMergeReceipts)
      .values([
        row(asTarget, other, profileId),
        row(asSource, profileId, other),
        row(unrelated, other, randomUUID()),
      ])
    const receipt = await peer(guardian).purge(command(profileId, guardian))
    expect(receipt.policy).toBe('hub-learner-v2')
    expect(receipt.deleted.profile_merge_receipts).toBe(2)
    const left = await connection.db
      .select({ runId: profileMergeReceipts.runId })
      .from(profileMergeReceipts)
      .where(inArray(profileMergeReceipts.runId, [asTarget, asSource, unrelated]))
    expect(left).toEqual([{ runId: unrelated }])
  })

  test('perfil-padrão com o UUID de quem pediu: o conteúdo sem vínculo fica para a equipe', async () => {
    const profileId = randomUUID(),
      s = await seed(profileId)
    const receipt = await peer(profileId).purge(command(profileId, profileId))
    expect(receipt.retained).toMatchObject({ ambiguous_threads: 1, ambiguous_comments: 1 })
    expect(receipt.queued.attachment_prefix).toBeUndefined()
    expect((await connection.db.select().from(threads).where(eq(threads.id, s.mine))).length).toBe(
      1,
    )
    expect(
      (await connection.db.select().from(attachments).where(eq(attachments.id, s.attachment)))
        .length,
    ).toBe(1)
  })

  test('sem confirmação no Auth nada é apagado', async () => {
    const profileId = randomUUID(),
      guardian = randomUUID(),
      s = await seed(profileId)
    const error = await peer(guardian, false)
      .purge(command(profileId, guardian))
      .catch((cause: unknown) => cause)
    expect(error instanceof LearnerRemovalNotConfirmedError).toBe(true)
    expect((await connection.db.select().from(threads).where(eq(threads.id, s.mine))).length).toBe(
      1,
    )
  })
})
