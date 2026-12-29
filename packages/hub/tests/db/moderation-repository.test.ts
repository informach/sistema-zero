import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import type { CreateShowcaseThreadInput } from '../../src/domain/ports/thread-repository.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleModerationRepository } from '../../src/infrastructure/persistence/drizzle/moderation.repository'
import {
  channels,
  comments,
  reports,
  showcaseDeliveries,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleShowcaseDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/showcase-delivery.repository'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'

const TEST_DB_NAME = 'sistemazero_test'
const FALLBACK_URL = 'postgres://postgres:postgres@localhost:5433/sistemazero'

function withDatabase(url: string, dbName: string): string {
  const parsed = new URL(url)
  parsed.pathname = `/${dbName}`
  return parsed.toString()
}

async function prepareTestDatabase(): Promise<string | null> {
  const override = process.env.TEST_DATABASE_URL
  const baseUrl = override ?? process.env.DATABASE_URL ?? FALLBACK_URL
  const admin = postgres(baseUrl, { max: 1, connect_timeout: 2, onnotice: () => {} })
  try {
    await admin`select 1`
    if (override) return override
    try {
      await admin.unsafe(`CREATE DATABASE ${TEST_DB_NAME}`)
    } catch (error) {
      if ((error as { code?: string }).code !== '42P04') throw error
    }
    return withDatabase(baseUrl, TEST_DB_NAME)
  } catch {
    return null
  } finally {
    await admin.end({ timeout: 1 }).catch(() => {})
  }
}

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível — teste SQL da moderação PULADO.')
}

describe.skipIf(!testDatabaseUrl)('moderação no Postgres real', () => {
  let conn: DbConnection
  let moderation: DrizzleModerationRepository
  let threadRepo: DrizzleThreadRepository

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string, { max: 5 })
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '..',
        '..',
        'src',
        'infrastructure',
        'persistence',
        'drizzle',
        'migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
    moderation = new DrizzleModerationRepository(conn.db)
    threadRepo = new DrizzleThreadRepository(conn.db)
  })

  afterAll(async () => {
    await conn?.close()
  })

  beforeEach(async () => {
    await conn.sql`truncate table hub.reports, hub.spaces cascade`
  })

  async function publicationInput(): Promise<CreateShowcaseThreadInput> {
    const now = new Date('2026-09-07T12:00:00Z')
    const spaceId = randomUUID()
    const channelId = randomUUID()
    const userId = randomUUID()
    await conn.db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Mural',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Parede',
      createdAt: now,
      updatedAt: now,
    })
    return {
      id: randomUUID(),
      channelId,
      authorId: userId,
      authorDisplayName: 'Criador',
      authorPublic: false,
      title: 'Projeto',
      slug: randomUUID(),
      body: 'Meu jogo',
      coverImageUrl: null,
      playId: null,
      idempotencyKey: randomUUID(),
      now,
      coursePublication: {
        userId,
        accountId: randomUUID(),
        courseId: randomUUID(),
        audience: 'kids',
      },
    }
  }

  test('publication outbox is atomic, deduped, leased across replicas and recoverable after a crash', async () => {
    const input = await publicationInput()
    await threadRepo.createShowcaseThread(input)
    expect((await threadRepo.createShowcaseThread({ ...input, id: randomUUID() })).deduped).toBe(
      true,
    )
    expect(await conn.db.select().from(showcaseDeliveries)).toHaveLength(1)
    const workerA = new DrizzleShowcaseDeliveryRepository(conn.db)
    const workerB = new DrizzleShowcaseDeliveryRepository(conn.db)
    const publication = input.coursePublication
    if (!publication || publication.accountId === null)
      throw new Error('This legacy publication fixture requires an account.')
    expect(
      await workerA.findStatus(publication.userId, publication.accountId, publication.courseId),
    ).toBe('pending')
    expect(
      await workerA.findStatus(randomUUID(), publication.accountId, publication.courseId),
    ).toBe('none')
    expect(await workerA.findStatus(publication.userId, randomUUID(), publication.courseId)).toBe(
      'none',
    )
    const claimed = await Promise.all([workerA.claim(input.now), workerB.claim(input.now)])
    expect(claimed.filter(Boolean)).toHaveLength(1)
    expect(await workerA.claim(input.now)).toBeNull()
    const later = new Date(input.now.getTime() + 120_001)
    expect(await workerB.claim(later)).toMatchObject({
      threadId: input.id,
      payload: input.coursePublication,
    })
    await workerB.acknowledge(input.id, later)
    expect(
      await workerA.findStatus(publication.userId, publication.accountId, publication.courseId),
    ).toBe('delivered')
    expect(await workerA.claim(new Date(later.getTime() + 3_600_000))).toBeNull()
    await conn.db.delete(threads).where(eq(threads.id, input.id))
    expect(await conn.db.select().from(showcaseDeliveries)).toHaveLength(0)
    expect(
      await workerA.findStatus(publication.userId, publication.accountId, publication.courseId),
    ).toBe('none')
  })

  test('failure to persist the journey delivery rolls back the publication too', async () => {
    const input = await publicationInput()
    if (!input.coursePublication) throw new Error('Missing publication fixture')
    input.coursePublication.courseId = 'invalid-uuid'
    await expect(threadRepo.createShowcaseThread(input)).rejects.toThrow()
    expect(await conn.db.select().from(threads).where(eq(threads.id, input.id))).toHaveLength(0)
  })

  test('migration + SQL cru carregam fila, contexto, snapshots e denúncia com datas reais', async () => {
    const now = new Date('2026-08-15T12:00:00.000Z')
    const spaceId = randomUUID()
    const channelId = randomUUID()
    const threadId = randomUUID()
    const replyId = randomUUID()
    const pendingId = randomUUID()
    const reporterId = randomUUID()
    const reporterAccountId = randomUUID()

    await conn.db.insert(spaces).values({
      id: spaceId,
      slug: `space-${spaceId}`,
      name: 'Clube Kids',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      requiresApproval: true,
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: `channel-${channelId}`,
      name: 'Projetos',
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(threads).values({
      id: threadId,
      channelId,
      authorId: randomUUID(),
      authorAccountId: randomUUID(),
      authorDisplayName: 'Lia',
      title: 'Tópico pai',
      slug: `thread-${threadId}`,
      body: 'Contexto completo do tópico',
      status: 'visible',
      lastActivityAt: now,
      createdAt: now,
    })
    await conn.db.insert(comments).values([
      {
        id: replyId,
        threadId,
        authorId: randomUUID(),
        authorAccountId: randomUUID(),
        authorDisplayName: 'Bia',
        body: 'Comentário respondido',
        status: 'visible',
        createdAt: new Date(now.getTime() + 1_000),
      },
      {
        id: pendingId,
        threadId,
        authorId: randomUUID(),
        authorAccountId: randomUUID(),
        authorDisplayName: 'Nina',
        body: 'Comentário aguardando decisão',
        status: 'pending',
        replyToId: replyId,
        createdAt: new Date(now.getTime() + 2_000),
      },
    ])
    await moderation.createReport({
      targetType: 'comment',
      targetId: pendingId,
      spaceId,
      spaceAudience: 'kids',
      reporterId,
      reporterAccountId,
      reporterDisplayName: 'Luna',
      reason: 'Precisa de revisão',
      now: new Date(now.getTime() + 3_000),
    })

    const pending = await moderation.listPending({
      spaceId,
      audience: 'kids',
      limit: 20,
      offset: 0,
    })
    expect(pending.total).toBe(1)
    expect(pending.items[0]).toMatchObject({
      id: pendingId,
      authorDisplayName: 'Nina',
      context: {
        spaceName: 'Clube Kids',
        spaceAudience: 'kids',
        channelName: 'Projetos',
        thread: { id: threadId, title: 'Tópico pai' },
        replyTo: { id: replyId, body: 'Comentário respondido' },
      },
    })
    expect(pending.items[0]?.createdAt).toBeInstanceOf(Date)
    expect(pending.items[0]?.context.thread?.createdAt).toBeInstanceOf(Date)
    expect((await moderation.listPending({ audience: 'adult', limit: 20, offset: 0 })).total).toBe(
      0,
    )

    const listedReports = await moderation.listReports({
      spaceId,
      audience: 'kids',
      status: 'open',
      limit: 20,
      offset: 0,
    })
    expect(listedReports.total).toBe(1)
    expect(listedReports.items[0]).toMatchObject({
      reporterId,
      reporterAccountId,
      reporterDisplayName: 'Luna',
      content: {
        id: pendingId,
        status: 'pending',
        context: { thread: { id: threadId }, replyTo: { id: replyId } },
      },
    })
    expect(listedReports.items[0]?.content?.createdAt).toBeInstanceOf(Date)
    expect(listedReports.items[0]?.spaceAudience).toBe('kids')

    await conn.db.delete(comments).where(eq(comments.id, pendingId))
    const orphaned = await moderation.listReports({
      audience: 'kids',
      status: 'open',
      limit: 20,
      offset: 0,
    })
    expect(orphaned.items[0]).toMatchObject({ spaceAudience: 'kids', content: null })
    expect(
      (
        await moderation.listReports({
          audience: 'adult',
          status: 'open',
          limit: 20,
          offset: 0,
        })
      ).total,
    ).toBe(0)

    // Simula uma denúncia anterior ao snapshot que já ficou sem audiência.
    const legacyReportId = randomUUID()
    await conn.db.insert(reports).values({
      id: legacyReportId,
      targetType: 'thread',
      targetId: randomUUID(),
      spaceId,
      reporterId: randomUUID(),
      reason: 'legada',
      status: 'open',
      createdAt: new Date(now.getTime() + 4_000),
    })

    // Excluir o servidor cascateia canais/conteúdo, mas denúncias são evidência
    // de moderação e precisam continuar alcançáveis.
    await conn.db.delete(spaces).where(eq(spaces.id, spaceId))
    const afterSpaceDeletion = await moderation.listReports({
      audience: 'kids',
      status: 'open',
      limit: 20,
      offset: 0,
    })
    expect(afterSpaceDeletion.total).toBe(2)
    expect(afterSpaceDeletion.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ spaceId, spaceAudience: 'kids', content: null }),
        expect.objectContaining({
          id: legacyReportId,
          spaceId,
          spaceAudience: 'unknown',
          content: null,
        }),
      ]),
    )
    const adultLegacy = await moderation.listReports({
      audience: 'adult',
      status: 'open',
      limit: 20,
      offset: 0,
    })
    expect(adultLegacy.items).toEqual([
      expect.objectContaining({ id: legacyReportId, spaceAudience: 'unknown' }),
    ])
  })

  test('retorno da moderação e recurso (lote 7): marca, fecha denúncias, listas, recurso único e visto', async () => {
    await conn.sql`truncate table hub.appeals, hub.moderation_seen`
    const now = new Date('2026-11-28T12:00:00Z')
    const spaceId = randomUUID()
    const channelId = randomUUID()
    const threadId = randomUUID()
    const commentId = randomUUID()
    const author = randomUUID()
    const reporter = randomUUID()
    await conn.db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Clube',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Geral',
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(threads).values({
      id: threadId,
      channelId,
      authorId: author,
      authorDisplayName: 'Lia',
      title: 'Meu jogo',
      slug: `thread-${threadId}`,
      body: 'corpo',
      status: 'visible',
      lastActivityAt: now,
      createdAt: now,
    })
    await conn.db.insert(comments).values({
      id: commentId,
      threadId,
      authorId: author,
      body: 'um comentário',
      status: 'visible',
      createdAt: now,
    })
    await moderation.createReport({
      targetType: 'thread',
      targetId: threadId,
      spaceId,
      spaceAudience: 'kids',
      reporterId: reporter,
      reporterAccountId: null,
      reporterDisplayName: 'Bia',
      reason: 'título feio',
      now,
    })
    const later = new Date('2026-11-28T13:00:00Z')
    expect(await threadRepo.setThreadStatus(threadId, 'hidden', ['visible'], later)).toBe('updated')
    await moderation.recordContentModeration('thread', threadId, 'Palavra que não usamos.', later)
    await moderation.recordContentModeration('comment', commentId, null, later)
    expect(
      await moderation.resolveOpenReportsForTarget('thread', threadId, randomUUID(), later),
    ).toBe(1)
    expect(
      await moderation.resolveOpenReportsForTarget('thread', threadId, randomUUID(), later),
    ).toBe(0)

    const mine = await moderation.listReportsByReporter(reporter, 20)
    expect(mine).toEqual([
      expect.objectContaining({
        reason: 'título feio',
        status: 'resolved',
        outcome: 'removed',
        contentStatus: 'hidden',
      }),
    ])
    // Sem motivo novo, o motivo dado antes fica.
    await moderation.recordContentModeration('thread', threadId, null, later)
    expect(mine[0]?.resolvedAt).toBeInstanceOf(Date)

    const moderated = await moderation.listModeratedByAuthor(author, 20)
    expect(moderated.map((row) => [row.targetType, row.moderationReason])).toEqual(
      expect.arrayContaining([
        ['thread', 'Palavra que não usamos.'],
        ['comment', null],
      ]),
    )
    expect(moderated[0]?.moderatedAt).toBeInstanceOf(Date)

    const appeal = await moderation.createAppeal({
      targetType: 'thread',
      targetId: threadId,
      spaceId,
      spaceAudience: 'kids',
      authorId: author,
      authorAccountId: null,
      authorDisplayName: 'Lia',
      message: 'Era sem querer.',
      now: later,
    })
    expect(appeal?.status).toBe('open')
    expect(
      await moderation.createAppeal({
        targetType: 'thread',
        targetId: threadId,
        spaceId,
        spaceAudience: 'kids',
        authorId: author,
        authorAccountId: null,
        authorDisplayName: 'Lia',
        message: 'de novo',
        now: later,
      }),
    ).toBeNull()
    const queue = await moderation.listAppeals({
      status: 'open',
      audience: 'kids',
      limit: 10,
      offset: 0,
    })
    expect(queue.total).toBe(1)
    expect(queue.items[0]).toMatchObject({
      message: 'Era sem querer.',
      moderationReason: 'Palavra que não usamos.',
      content: { id: threadId, title: 'Meu jogo', status: 'hidden' },
    })
    expect(
      (await moderation.listModeratedByAuthor(author, 20)).find((r) => r.targetType === 'thread')
        ?.appeal?.status,
    ).toBe('open')
    expect(
      await moderation.resolveAppeal(appeal!.id, 'denied', randomUUID(), 'Não dá.', later),
    ).toBe(true)
    expect(await moderation.resolveAppeal(appeal!.id, 'accepted', randomUUID(), null, later)).toBe(
      false,
    )
    expect((await moderation.findAppealById(appeal!.id))?.resolutionNote).toBe('Não dá.')
    // Só um pedido ACEITO pode ser revisado (o negado não muda).
    expect(await moderation.reviseAcceptedAppeal(appeal!.id, 'denied', 'x')).toBe(false)
    expect(await moderation.closeOpenAppealForTarget('thread', threadId, randomUUID(), later)).toBe(
      false,
    )
    const commentAppeal = await moderation.createAppeal({
      targetType: 'comment',
      targetId: commentId,
      spaceId,
      spaceAudience: 'kids',
      authorId: author,
      authorAccountId: null,
      authorDisplayName: 'Lia',
      message: 'volta',
      now: later,
    })
    expect(
      await moderation.closeOpenAppealForTarget('comment', commentId, randomUUID(), later),
    ).toBe(true)
    expect((await moderation.findAppealById(commentAppeal!.id))?.status).toBe('denied')

    expect(await moderation.getModerationSeenAt(reporter)).toBeNull()
    await moderation.markModerationSeen(reporter, later)
    await moderation.markModerationSeen(reporter, new Date('2026-11-28T14:00:00Z'))
    expect((await moderation.getModerationSeenAt(reporter))?.toISOString()).toBe(
      '2026-11-28T14:00:00.000Z',
    )
    // A exclusão da conta leva os pedidos de revisão e a marca de "visto" da pessoa.
    await moderation.markModerationSeen(author, later)
    await new DrizzleUserDataPurgeRepository(conn.db).purgeForUser([author], randomUUID())
    expect(await moderation.getModerationSeenAt(author)).toBeNull()
    expect((await moderation.listAppeals({ limit: 10, offset: 0 })).total).toBe(0)
  })

  test('UPDATE condicional impede transição terminal concorrente no adapter Drizzle', async () => {
    const now = new Date('2026-08-15T12:00:00.000Z')
    const spaceId = randomUUID()
    const channelId = randomUUID()
    const threadId = randomUUID()
    await conn.db.insert(spaces).values({
      id: spaceId,
      slug: `space-${spaceId}`,
      name: 'Adulto',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: `channel-${channelId}`,
      name: 'Geral',
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(threads).values({
      id: threadId,
      channelId,
      authorId: randomUUID(),
      title: 'Terminal',
      slug: `thread-${threadId}`,
      body: 'corpo',
      status: 'deleted',
      lastActivityAt: now,
      createdAt: now,
    })

    expect(await threadRepo.setThreadStatus(threadId, 'hidden', ['visible'], now)).toBe(
      'invalid_state',
    )
    expect((await threadRepo.findThreadById(threadId))?.status).toBe('deleted')
  })

  test('activityByAuthors agrega Clube × Mural em LOTE com Date real e números (sum não vaza string)', async () => {
    const now = new Date('2026-08-15T12:00:00.000Z')
    const at = (ms: number) => new Date(now.getTime() + ms)
    const spaceId = randomUUID()
    const channelId = randomUUID()
    const kidA = randomUUID()
    const kidB = randomUUID()
    await conn.db.insert(spaces).values({
      id: spaceId,
      slug: `space-${spaceId}`,
      name: 'Clube Kids',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await conn.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: `channel-${channelId}`,
      name: 'Geral',
      createdAt: now,
      updatedAt: now,
    })
    const clubThreadId = randomUUID()
    const showcaseId = randomUUID()
    await conn.db.insert(threads).values([
      // Clube: 1 visível (conta) + 1 pendente (fora — participação APROVADA).
      {
        id: clubThreadId,
        channelId,
        authorId: kidA,
        title: 'Clube visível',
        slug: `t-${clubThreadId}`,
        body: 'corpo',
        status: 'visible',
        lastActivityAt: now,
        createdAt: now,
      },
      {
        id: randomUUID(),
        channelId,
        authorId: kidA,
        title: 'Clube pendente',
        slug: `t-${randomUUID()}`,
        body: 'corpo',
        status: 'pending',
        lastActivityAt: at(1_000),
        createdAt: at(1_000),
      },
      // Mural: 1 vitrine visível com plays (conta) + 1 oculta (fora).
      {
        id: showcaseId,
        channelId,
        authorId: kidA,
        title: 'Vitrine',
        slug: `t-${showcaseId}`,
        body: 'corpo',
        status: 'visible',
        isShowcase: true,
        playsCount: 7,
        lastActivityAt: at(3_000),
        createdAt: at(3_000),
      },
      {
        id: randomUUID(),
        channelId,
        authorId: kidA,
        title: 'Vitrine oculta',
        slug: `t-${randomUUID()}`,
        body: 'corpo',
        status: 'hidden',
        isShowcase: true,
        playsCount: 100,
        lastActivityAt: at(4_000),
        createdAt: at(4_000),
      },
    ])
    await conn.db.insert(comments).values([
      // Conta (visible, pai não-vitrine) — e é o item do Clube mais NOVO.
      {
        id: randomUUID(),
        threadId: clubThreadId,
        authorId: kidA,
        body: 'no clube',
        status: 'visible',
        createdAt: at(2_000),
      },
      // Fora: pendente no clube.
      {
        id: randomUUID(),
        threadId: clubThreadId,
        authorId: kidA,
        body: 'pendente',
        status: 'pending',
        createdAt: at(5_000),
      },
      // Fora do Clube: comentário em post de VITRINE (pai isShowcase).
      {
        id: randomUUID(),
        threadId: showcaseId,
        authorId: kidA,
        body: 'na vitrine',
        status: 'visible',
        createdAt: at(6_000),
      },
    ])

    const res = await threadRepo.activityByAuthors([kidA, kidB])
    expect(res.length).toBe(2)
    const a = res[0]
    expect(a).toMatchObject({
      authorId: kidA,
      clubThreads: 1,
      clubComments: 1,
      showcasePublished: 1,
      showcasePlays: 7,
    })
    // Gotcha postgres.js: sum/count viriam STRING sem o ::int — pinamos o tipo.
    expect(typeof a?.showcasePlays).toBe('number')
    expect(typeof a?.clubThreads).toBe('number')
    // max(created_at) mapeia p/ Date REAL (não string) via o builder tipado.
    expect(a?.lastClubActivityAt).toBeInstanceOf(Date)
    expect(a?.lastClubActivityAt?.toISOString()).toBe(at(2_000).toISOString())
    expect(a?.lastShowcaseAt).toBeInstanceOf(Date)
    expect(a?.lastShowcaseAt?.toISOString()).toBe(at(3_000).toISOString())
    // Régua do lote: autor sem atividade volta com zeros/nulls, na ordem pedida.
    expect(res[1]).toEqual({
      authorId: kidB,
      clubThreads: 0,
      clubComments: 0,
      lastClubActivityAt: null,
      showcasePublished: 0,
      showcasePlays: 0,
      lastShowcaseAt: null,
    })
  })
})
