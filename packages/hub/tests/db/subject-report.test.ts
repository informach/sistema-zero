import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { canonicalJson } from '@sistemazero/core/creations'
import { HubSubjectReportRequestSchema } from '@sistemazero/core/hub-subject-report'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { hubSubjectSnapshot } from '../../src/domain/identity/hub-general-context'
import type { AuthorizedHubSubjectReport } from '../../src/domain/ports/subject-report-repository.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  channels,
  comments,
  generalContentSubjects,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleHubSubjectReportRepository } from '../../src/infrastructure/persistence/drizzle/subject-report.reader'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

const baseUrl = process.env.HUB_GENERAL_TEST_DATABASE_URL
describe.skipIf(!baseUrl)('relatórios Hub por sujeito — SQL readonly real', () => {
  let connection: DbConnection, admin: ReturnType<typeof postgres>
  const name = `p102_hub_reports_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!baseUrl) throw new Error('Loopback obrigatório')
    const url = new URL(baseUrl)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Loopback obrigatório')
    admin = postgres(url.toString(), { max: 1 })
    await admin.unsafe(`create database "${name}"`)
    url.pathname = `/${name}`
    connection = createDbConnection(url.toString(), { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  }, 60000)
  afterAll(async () => {
    await connection?.close()
    if (admin) {
      await admin.unsafe(`drop database if exists "${name}"`)
      await admin.end({ timeout: 3 })
    }
  })
  async function fixture() {
    const f = hubGeneralIdentityFixture(),
      operator = hubGeneralIdentityFixture().adult('admin'),
      at = f.clock()
    if (operator.actor.kind !== 'adult_account' || operator.frames.kind !== 'adult_account')
      throw new Error('fixture')
    const spaceId = randomUUID(),
      channelId = randomUUID()
    await connection.db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Relatórios SZ',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: at,
      updatedAt: at,
    })
    await connection.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Mural',
      createdAt: at,
      updatedAt: at,
    })
    const subject = hubSubjectSnapshot(f.child())
    const request = HubSubjectReportRequestSchema.parse({
      purpose: 'admin_inspection',
      operationId: randomUUID(),
      subject,
      actor: {
        userId: operator.actor.accountId,
        sessionId: operator.actor.sessionId,
        jwtExpiresAt: operator.actor.sessionExpiresAt,
      },
      operator: operator.frames.session,
      window: {
        checkedAt: new Date(Math.min(f.started, Date.parse(operator.checkedAt))).toISOString(),
        validUntil: new Date(
          Math.min(f.started + 2000, Date.parse(operator.validUntil)),
        ).toISOString(),
      },
      query: { kind: 'activity' },
    })
    const scope: AuthorizedHubSubjectReport = {
      request,
      subject,
      authorizerAccountId: operator.actor.accountId,
      checkedAt: request.window.checkedAt,
      validUntil: request.window.validUntil,
      assertCurrent: () => {
        const now = f.clock().getTime()
        if (now >= Date.parse(request.window.validUntil))
          throw new Error('original-purpose-expired')
        return now
      },
    }
    async function post(
      kind: 'adult_account' | 'learner_profile' | 'unknown',
      options: { showcase?: boolean; visible?: boolean; channelId?: string; at?: string } = {},
    ) {
      const id = randomUUID(),
        author = kind === 'adult_account' ? hubSubjectSnapshot(f.adult()) : subject
      await connection.db.insert(threads).values({
        id,
        channelId: options.channelId ?? channelId,
        authorId: f.same,
        authorAccountId: kind === 'unknown' ? null : author.creatorAccountSnapshotId,
        title: id,
        slug: id,
        body: 'Conteúdo',
        isShowcase: options.showcase ?? false,
        playsCount: 3,
        status: options.visible === false ? 'hidden' : 'visible',
        createdAt: new Date(f.started - 1000),
        lastActivityAt: at,
      })
      if (options.at)
        await connection.db.execute(
          sql`update ${threads} set created_at=${options.at}::timestamptz where id=${id}::uuid`,
        )
      if (kind !== 'unknown')
        await connection.db.insert(generalContentSubjects).values({
          targetKind: 'thread',
          targetId: id,
          ...author,
          subjectHash: sha256Hex(canonicalJson(author)),
          acceptedAt: at,
        })
      return id
    }
    const reader = new DrizzleHubSubjectReportRepository(connection.db)
    return { ...f, scope, post, reader, channelId, spaceId }
  }
  test('UUID igual não mistura conta/perfil; legado sinaliza pendência em vez de ser adotado', async () => {
    const f = await fixture()
    await f.post('adult_account')
    await f.post('learner_profile')
    await f.post('learner_profile')
    const known = await f.reader.read(f.scope)
    expect(known).toMatchObject({ kind: 'activity', legacyState: 'known', clubThreads: 2 })
    await f.post('unknown')
    expect(await f.reader.read(f.scope)).toMatchObject({
      legacyState: 'classification_pending',
      clubThreads: 2,
    })
  })
  test('contadores e jogos SZ não incluem conteúdo institucional ou oculto', async () => {
    const f = await fixture(),
      institutionSpace = randomUUID(),
      institutionChannel = randomUUID(),
      now = f.clock()
    await connection.db.insert(spaces).values({
      id: institutionSpace,
      slug: institutionSpace,
      name: 'Escola',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      wallKind: 'instituicao',
      institutionId: randomUUID(),
      institutionKind: 'escola',
      institutionName: 'Escola',
      institutionStatus: 'em_uso',
      institutionSyncVersion: 1,
      wallOpen: true,
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(channels).values({
      id: institutionChannel,
      spaceId: institutionSpace,
      slug: institutionChannel,
      name: 'Local',
      createdAt: now,
      updatedAt: now,
    })
    await f.post('learner_profile', { channelId: institutionChannel, showcase: true })
    await f.post('learner_profile', { showcase: true, visible: false })
    expect(await f.reader.read(f.scope)).toMatchObject({
      showcasePublished: 0,
      showcasePlays: 0,
      legacyState: 'known',
    })
  })
  test('comentários contam só sujeito confirmado, visível e sob tópico visível do Clube', async () => {
    const f = await fixture(),
      club = await f.post('learner_profile'),
      mural = await f.post('learner_profile', { showcase: true }),
      hidden = await f.post('learner_profile', { visible: false })
    async function comment(
      threadId: string,
      kind: 'adult_account' | 'learner_profile',
      status: 'visible' | 'pending',
    ) {
      const id = randomUUID(),
        subject = kind === 'adult_account' ? hubSubjectSnapshot(f.adult()) : f.scope.subject
      await connection.db.insert(comments).values({
        id,
        threadId,
        authorId: f.same,
        authorAccountId: subject.creatorAccountSnapshotId,
        body: 'Comentário de teste',
        status,
        createdAt: f.clock(),
      })
      await connection.db.insert(generalContentSubjects).values({
        targetKind: 'comment',
        targetId: id,
        ...subject,
        subjectHash: sha256Hex(canonicalJson(subject)),
        acceptedAt: f.clock(),
      })
      return id
    }
    await comment(club, 'learner_profile', 'visible')
    await comment(club, 'adult_account', 'visible')
    await comment(mural, 'learner_profile', 'visible')
    await comment(hidden, 'learner_profile', 'visible')
    const pending = await comment(club, 'learner_profile', 'pending')
    expect(await f.reader.read(f.scope)).toMatchObject({ clubComments: 1, legacyState: 'known' })
    await connection.db.update(comments).set({ status: 'visible' }).where(eq(comments.id, pending))
    expect(await f.reader.read(f.scope)).toMatchObject({ clubComments: 2, legacyState: 'known' })
  })
  test('cursor microsegundo+ID preserva páginas de mesma data sem perdas nem repetição', async () => {
    const f = await fixture(),
      at = new Date(f.started - 1000).toISOString().replace(/\.\d{3}Z$/, '.123456Z')
    const ids = [
      await f.post('learner_profile', { showcase: true, at }),
      await f.post('learner_profile', { showcase: true, at }),
      await f.post('learner_profile', { showcase: true, at }),
    ]
      .sort()
      .reverse()
    const query = {
      kind: 'showcase',
      from: new Date(f.started - 86400000).toISOString(),
      to: new Date(f.started).toISOString(),
      after: null,
      limit: 2,
    }
    const request = HubSubjectReportRequestSchema.parse({ ...f.scope.request, query })
    const first = await f.reader.read({ ...f.scope, request })
    if (first.kind !== 'showcase') throw new Error('kind')
    expect(first.items.map((item) => item.id)).toEqual(ids.slice(0, 2))
    expect(first.nextCursor?.createdAt).toBe(at)
    const second = await f.reader.read({
      ...f.scope,
      request: HubSubjectReportRequestSchema.parse({
        ...request,
        query: { ...query, after: first.nextCursor },
      }),
    })
    if (second.kind !== 'showcase') throw new Error('kind')
    expect(second.items.map((item) => item.id)).toEqual(ids.slice(2))
    expect(second.nextCursor).toBeNull()
  })
  test('cerca deA não apaga criança; alvo adulto fechado de mesmo UUID não pode ser lido', async () => {
    const f = await fixture()
    await f.post('learner_profile')
    await connection.db.execute(
      sql`insert into hub.account_deletion_fences(account_id) values(${f.creator}::uuid),(${f.same}::uuid)`,
    )
    expect(await f.reader.read(f.scope)).toMatchObject({ clubThreads: 1 })
    const adult = hubSubjectSnapshot(f.adult()),
      request = HubSubjectReportRequestSchema.parse({ ...f.scope.request, subject: adult })
    const error = await f.reader.read({ ...f.scope, subject: adult, request }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(error).toBeInstanceOf(Error)
  })
  test('leitura não escreve bindings nem muda visibilidade', async () => {
    const f = await fixture(),
      id = await f.post('unknown', { showcase: true })
    const before = await connection.db
      .select()
      .from(generalContentSubjects)
      .where(eq(generalContentSubjects.targetId, id))
    expect(before).toHaveLength(0)
    expect(await f.reader.read(f.scope)).toMatchObject({ legacyState: 'classification_pending' })
    expect(
      await connection.db
        .select()
        .from(generalContentSubjects)
        .where(eq(generalContentSubjects.targetId, id)),
    ).toHaveLength(0)
    expect((await connection.db.select().from(threads).where(eq(threads.id, id)))[0]?.status).toBe(
      'visible',
    )
  })
})
