import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { canonicalJson } from '@sistemazero/core/creations'
import { WeeklyParentReportGamesRequestSchema } from '@sistemazero/core/hub-subject-report/weekly-parent'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { weeklyParentReportGamesFixture } from '../../../core/tests/fixtures/weekly-parent-report-games'
import { HubActorIdentityUnavailableError } from '../../src/domain/identity/hub-actor-identity'
import type { AuthorizedWeeklyParentReportGames } from '../../src/domain/ports/weekly-parent-report-games.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  channels,
  generalContentSubjects,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleWeeklyParentReportGamesRepository } from '../../src/infrastructure/persistence/drizzle/weekly-parent-report-games.reader'

// Autoridade é dublê explícito; migrations, leitor, bindings, snapshot e timeout são SQL reais.
const configured = process.env.HUB_GENERAL_TEST_DATABASE_URL
if (process.env.HUB_GENERAL_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL Hub obrigatória.')
describe.skipIf(!configured)('jogos semanais — coorte Hub readonly em PostgreSQL real', () => {
  const name = `hub_weekly_games_${randomUUID().replaceAll('-', '')}`
  let connection: DbConnection | undefined,
    admin: ReturnType<typeof postgres> | undefined,
    created = false
  const db = () => {
    if (!connection) throw new Error('BancoGUID ausente.')
    return connection
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const url = new URL(configured)
    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !url.port ||
      !/^hub_weekly_games_[0-9a-f]{32}$/.test(name)
    )
      throw new Error('BancoGUID local obrigatório.')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    connection = createDbConnection(url.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'hub_migrations',
    })
  }, 60000)
  afterAll(async () => {
    try {
      await connection?.close()
    } finally {
      if (admin)
        try {
          if (created) await admin.unsafe(`drop database "${name}"`)
        } finally {
          await admin.end({ timeout: 2 })
        }
    }
  })
  async function fixture() {
    const f = weeklyParentReportGamesFixture(),
      spaceId = randomUUID(),
      channelId = randomUUID(),
      at = f.clock()
    await db()
      .db.insert(spaces)
      .values({
        id: spaceId,
        slug: spaceId,
        name: 'Mural SZ',
        audience: 'kids',
        accessConfig: { visibility: 'public', courses: [], roles: [] },
        createdAt: at,
        updatedAt: at,
      })
    await db().db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Publicações',
      createdAt: at,
      updatedAt: at,
    })
    const subjects = f.request.scope.children.map((child) => ({
      subjectKind: 'learner_profile' as const,
      subjectId: child.identity.profileId,
      creatorAccountSnapshotId: child.identity.creatorAccountSnapshotId,
      subjectCreatedAt: child.generationCreatedAt,
    }))
    const scope: AuthorizedWeeklyParentReportGames = {
      request: f.request,
      guardianId: f.guardian,
      subjects,
      checkedAt: f.request.window.checkedAt,
      validUntil: f.request.window.validUntil,
      assertCurrent: () => {
        const now = f.clock().getTime()
        if (now >= Date.parse(f.request.window.validUntil))
          throw new HubActorIdentityUnavailableError()
        return now
      },
    }
    const reader = new DrizzleWeeklyParentReportGamesRepository(db().db)
    async function post(
      index = 0,
      options: {
        kind?: 'adult' | 'unknown'
        birth?: string
        channelId?: string
        hidden?: boolean
      } = {},
    ) {
      const child = subjects[index]
      if (!child) throw new Error('Filho ausente.')
      const subject =
          options.kind === 'adult'
            ? {
                subjectKind: 'adult_account' as const,
                subjectId: child.subjectId,
                creatorAccountSnapshotId: child.subjectId,
                subjectCreatedAt: null,
              }
            : { ...child, subjectCreatedAt: options.birth ?? child.subjectCreatedAt },
        id = randomUUID()
      await db()
        .db.insert(threads)
        .values({
          id,
          channelId: options.channelId ?? channelId,
          authorId: subject.subjectId,
          authorAccountId: options.kind === 'unknown' ? null : subject.creatorAccountSnapshotId,
          title: id,
          slug: id,
          body: 'Jogo sintético',
          isShowcase: true,
          status: options.hidden ? 'hidden' : 'visible',
          createdAt: new Date('2026-12-02T12:00:00.123Z'),
          lastActivityAt: at,
        })
      await db().db.execute(
        sql`update ${threads} set created_at='2026-12-02T12:00:00.123456Z'::timestamptz where id=${id}::uuid`,
      )
      if (options.kind !== 'unknown')
        await db()
          .db.insert(generalContentSubjects)
          .values({
            targetKind: 'thread',
            targetId: id,
            ...subject,
            subjectHash: sha256Hex(canonicalJson(subject)),
            acceptedAt: at,
          })
      return id
    }
    return { ...f, subjects, scope, reader, post, channelId, spaceId }
  }
  test('batch preserva namespaces/geração, legado pendente e cursor por filho, sem adotar A', async () => {
    const f = await fixture(),
      first = [await f.post(), await f.post(), await f.post()].sort().reverse(),
      second = await f.post(1)
    await f.post(0, { kind: 'adult' })
    await f.post(0, { kind: 'unknown' })
    await f.post(0, { birth: '2026-01-02T00:00:00.123456Z' })
    await f.post(0, { hidden: true })
    await db().db.execute(
      sql`insert into hub.account_deletion_fences(account_id) values(${f.creator}::uuid),(${f.profileIds[0]}::uuid)`,
    )
    const page = await f.reader.read(f.scope)
    expect(page[0]?.items.map((item) => item.id)).toEqual(first.slice(0, 2))
    expect(page[0]?.legacyState).toBe('classification_pending')
    expect(page[0]?.hasMore).toBe(true)
    expect(page[0]?.nextCursor?.createdAt).toBe('2026-12-02T12:00:00.123456Z')
    expect(page[1]?.items.map((item) => item.id)).toEqual([second])
    expect(page[1]?.legacyState).toBe('known')
    expect(page[1]?.hasMore).toBe(false)
    const request = WeeklyParentReportGamesRequestSchema.parse({
      ...f.request,
      pages: f.request.pages.map((row, index) =>
        index ? row : { ...row, after: page[0]!.nextCursor },
      ),
    })
    const next = await f.reader.read({ ...f.scope, request })
    expect(next[0]?.items.map((item) => item.id)).toEqual(first.slice(2))
    expect(next[0]?.nextCursor).toBeNull()
    const [unknown] = await db()
      .sql`select count(*)::int as count from hub.threads t where t.channel_id=${f.channelId}::uuid and not exists(select 1 from hub.general_content_subjects s where s.target_kind='thread' and s.target_id=t.id)`
    expect(unknown?.count).toBe(1)
  })
  test('espaço de instituição não entra; fence de B impede leitura sem aplicar fence de A à criança', async () => {
    const f = await fixture(),
      spaceId = randomUUID(),
      channelId = randomUUID(),
      at = f.clock()
    await db()
      .db.insert(spaces)
      .values({
        id: spaceId,
        slug: spaceId,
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
        createdAt: at,
        updatedAt: at,
      })
    await db().db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Turma',
      createdAt: at,
      updatedAt: at,
    })
    await f.post(0, { channelId })
    expect((await f.reader.read(f.scope))[0]?.items).toEqual([])
    await db().db.execute(
      sql`insert into hub.account_deletion_fences(account_id) values(${f.guardian}::uuid)`,
    )
    const error = await f.reader.read(f.scope).then(
      () => null,
      (error: unknown) => error,
    )
    expect(error).toBeInstanceOf(Error)
  })
  test('fim observado semiaberto conserva microssegundos sem omitir o jogo anterior', async () => {
    const f = await fixture(),
      before = await f.post(),
      atEnd = await f.post()
    await db()
      .sql`update hub.threads set created_at='2026-12-02T12:00:00.123457Z'::timestamptz where id=${atEnd}::uuid`
    const request = WeeklyParentReportGamesRequestSchema.parse({
      ...f.request,
      scope: {
        ...f.request.scope,
        report: { ...f.request.scope.report, observedAt: '2026-12-02T12:00:00.123457Z' },
      },
    })
    const rows = await f.reader.read({ ...f.scope, request })
    expect(rows[0]?.items.map((item) => item.id)).toEqual([before])
  })
  async function heldThreads(
    operation: (release: () => void) => Promise<void>,
    afterRelease?: (tx: postgres.TransactionSql) => Promise<void>,
  ) {
    const entered = Promise.withResolvers<void>(),
      released = Promise.withResolvers<void>(),
      holder = db().sql.begin(async (tx) => {
        await tx`lock table hub.threads in access exclusive mode`
        entered.resolve()
        await released.promise
        await afterRelease?.(tx)
      })
    void holder.catch(entered.reject)
    await entered.promise
    try {
      await operation(() => released.resolve())
    } finally {
      released.resolve()
      await holder
    }
  }
  test('ambos os filhos usam a fotografia RR anterior a uma publicação concorrente', async () => {
    const f = await fixture(),
      ids: [string, string] = [randomUUID(), randomUUID()]
    await heldThreads(
      async (release) => {
        const pending = f.reader.read(f.scope)
        void pending.catch(() => {})
        try {
          await blockedRead()
          release()
          const rows = await pending
          expect(rows.map((row) => ({ items: row.items, legacyState: row.legacyState }))).toEqual([
            { items: [], legacyState: 'known' },
            { items: [], legacyState: 'known' },
          ])
        } finally {
          release()
          await Promise.allSettled([pending])
        }
      },
      async (tx) => {
        for (const [index, subject] of f.subjects.entries()) {
          const id = ids[index]
          if (!id) throw new Error('ID da publicação concorrente ausente.')
          await tx`insert into hub.threads(id,channel_id,author_id,author_account_id,title,slug,body,is_showcase,status,created_at,last_activity_at) values(${id}::uuid,${f.channelId}::uuid,${subject.subjectId}::uuid,${subject.creatorAccountSnapshotId}::uuid,${id},${id},'Jogo concorrente',true,'visible','2026-12-02T12:00:00.123456Z'::timestamptz,'2026-12-02T12:00:00.123456Z'::timestamptz)`
        }
      },
    )
    const [after] = await db()
      .sql`select count(*)::int as count from hub.threads where id in(${ids[0]}::uuid,${ids[1]}::uuid)`
    expect(after?.count).toBe(2)
  })
  async function blockedRead() {
    const deadline = Date.now() + 2000
    while (Date.now() < deadline) {
      const [hit] = await db()
        .sql`select exists(select 1 from pg_locks l join pg_stat_activity a on a.pid=l.pid where a.datname=current_database() and l.locktype='relation' and l.relation='hub.threads'::regclass and not l.granted and l.mode='AccessShareLock') as blocked`
      if (hit?.blocked) return
    }
    throw new Error('Leitor não aguardou a relação threads.')
  }
  test('janela expirada enquanto SELECT aguarda lock não retorna dados nem resposta vazia', async () => {
    const f = await fixture()
    await f.post()
    await heldThreads(async (release) => {
      const pending = f.reader.read(f.scope).then(
        () => null,
        (error: unknown) => error,
      )
      try {
        await blockedRead()
        f.setTime(Date.parse(f.request.window.validUntil))
        release()
        expect(await pending).toBeInstanceOf(HubActorIdentityUnavailableError)
      } finally {
        release()
        await pending
      }
    })
  })
  test('lock real respeita orçamento2s sem aguardar timeout geral30s', async () => {
    const f = await fixture(),
      start = Date.now(),
      request = WeeklyParentReportGamesRequestSchema.parse({
        ...f.request,
        scope: {
          ...f.request.scope,
          report: { ...f.request.scope.report, observedAt: f.request.scope.report.observedAt },
        },
        window: {
          checkedAt: new Date(start).toISOString(),
          validUntil: new Date(start + 2000).toISOString(),
        },
      })
    const scope = {
      ...f.scope,
      request,
      checkedAt: request.window.checkedAt,
      validUntil: request.window.validUntil,
      assertCurrent: () => {
        const at = Date.now()
        if (at >= start + 2000) throw new HubActorIdentityUnavailableError()
        return at
      },
    }
    await heldThreads(async () => {
      const pending = f.reader.read(scope).then(
        () => null,
        (error: unknown) => error,
      )
      await blockedRead()
      const error = await pending
      expect(error).toBeInstanceOf(Error)
      expect(Date.now() - start).toBeLessThan(2800)
    })
  })
})
