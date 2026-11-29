import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { institutionWallSlug } from '@sistemazero/core/institutions'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { AccessResolutionService } from '../../src/application/access/access-resolution.service'
import { InstitutionWallService } from '../../src/application/institution-walls/institution-wall.service'
import { ModerationService } from '../../src/application/moderation/moderation.service'
import { MicroCache } from '../../src/infrastructure/cache/micro-cache'
import { DrizzleAttachmentRepository } from '../../src/infrastructure/persistence/drizzle/attachment.repository'
import { DrizzleCommunityReadRepository } from '../../src/infrastructure/persistence/drizzle/community-read.repository'
import {
  createDbConnection,
  type Database,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleInstitutionWallRepository } from '../../src/infrastructure/persistence/drizzle/institution-wall.repository'
import { DrizzleModerationRepository } from '../../src/infrastructure/persistence/drizzle/moderation.repository'
import { DrizzleReactionRepository } from '../../src/infrastructure/persistence/drizzle/reaction.repository'
import { channels, comments, threads } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'
import { FakeMembersGateway } from '../fakes/in-memory'

/**
 * Regressões004–006: repositórios e locks reais. Banco EXCLUSIVO hub_review_*, criado pelo
 * operador local; nenhuma chamada de rede a serviços, credencial de produção ou sleep de corrida.
 * As barreiras controlam a leitura de autorização e um trigger somente deste banco de teste.
 */
const databaseUrl = process.env.HUB_MODERATION_TEST_DATABASE_URL
const NOW = new Date('2026-11-29T12:00:00Z')

function barrier() {
  let open = () => {}
  const reached = new Promise<void>((resolveBarrier) => {
    open = resolveBarrier
  })
  return { reached, open }
}

async function outcome<T>(work: Promise<T>): Promise<PromiseSettledResult<T>> {
  try {
    return { status: 'fulfilled', value: await work }
  } catch (reason) {
    return { status: 'rejected', reason }
  }
}

/** Só altera o agendamento da leitura real; não simula autorização nem o banco. */
class PausedWallRead extends DrizzleCommunityReadRepository {
  readonly checked = barrier()
  readonly resume = barrier()
  private paused = false

  constructor(
    db: Database,
    private readonly sourceChannelId: string,
  ) {
    super(db)
  }

  override async findSpaceByChannelId(channelId: string) {
    const space = await super.findSpaceByChannelId(channelId)
    if (channelId === this.sourceChannelId && !this.paused) {
      this.paused = true
      this.checked.open()
      await this.resume.reached
    }
    return space
  }
}

describe.skipIf(!databaseUrl)(
  'revisão004–006: mural e moderação concorrentes no PostgreSQL',
  () => {
    let connection: DbConnection
    let targetUrl: string

    beforeAll(async () => {
      if (!databaseUrl)
        throw new Error('Informe HUB_MODERATION_TEST_DATABASE_URL local e descartável.')
      const target = new URL(databaseUrl)
      if (
        !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) ||
        !/^\/hub_review_[a-z0-9_]+$/.test(target.pathname)
      )
        throw new Error('Use somente um banco loopback exclusivo com nome hub_review_*.')
      targetUrl = target.toString()
      connection = createDbConnection(targetUrl, { max: 4, statementTimeoutMs: 10_000 })
      await migrate(connection.db, {
        migrationsFolder: resolve(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations',
        ),
        migrationsTable: 'hub_migrations',
        migrationsSchema: 'drizzle',
      })
    }, 120_000)

    afterAll(async () => {
      await connection?.close()
    })

    async function fixture() {
      const read = new DrizzleCommunityReadRepository(connection.db)
      const walls = new DrizzleInstitutionWallRepository(connection.db)
      const service = new InstitutionWallService(
        walls,
        new AccessResolutionService(new FakeMembersGateway(), new MicroCache(0), walls),
        () => NOW,
        randomUUID,
      )
      async function school() {
        const institutionId = randomUUID()
        await service.sync(institutionId, {
          kind: 'escola',
          name: 'Escola de teste',
          status: 'em_uso',
          muralOn: true,
          participants: [],
          version: 1,
        })
        const space = await read.findActiveSpaceBySlug(institutionWallSlug(institutionId))
        if (!space) throw new Error('O mural de teste não nasceu.')
        const channel = (await read.listActiveChannels(space.id)).find(
          (item) => item.segment === 'anos-finais',
        )
        if (!channel) throw new Error('O canal de teste não nasceu.')
        return { institutionId, spaceId: space.id, channelId: channel.id }
      }
      const from = await school()
      const to = await school()
      const threads = new DrizzleThreadRepository(connection.db)
      const id = randomUUID()
      const authorId = randomUUID()
      const { thread } = await threads.createShowcaseThread({
        id,
        channelId: from.channelId,
        authorId,
        authorDisplayName: 'Criador',
        authorPublic: false,
        title: 'Jogo de teste',
        slug: id,
        body: 'Projeto',
        coverImageUrl: null,
        playId: randomUUID(),
        idempotencyKey: id,
        showcaseSourceKey: randomUUID().replaceAll('-', ''),
        authorGrade: 'ef6',
        now: NOW,
      })
      const moderation = new DrizzleModerationRepository(connection.db)
      const attachments = new DrizzleAttachmentRepository(connection.db)
      return { from, to, thread, threads, read, moderation, attachments }
    }

    test('004: autorização deA não oculta post que mudou paraB antes da escrita', async () => {
      const f = await fixture()
      const read = new PausedWallRead(connection.db, f.from.channelId)
      const service = new ModerationService(
        f.threads,
        f.moderation,
        f.attachments,
        () => NOW,
        undefined,
        read,
      )
      const pending = outcome(
        service.hideThreadAsInstitution(
          { userId: randomUUID(), institutionId: f.from.institutionId, kind: 'escola' },
          f.thread.id,
          'Motivo deA',
        ),
      )
      try {
        await read.checked.reached
        const moved = await f.threads.moveShowcaseThread({
          threadId: f.thread.id,
          authorId: f.thread.authorId,
          toChannelId: f.to.channelId,
          authorGrade: 'ef6',
          now: NOW,
        })
        expect(moved?.thread.channelId).toBe(f.to.channelId)
      } finally {
        read.resume.open()
      }
      const result = await pending
      expect(await f.threads.findThreadById(f.thread.id)).toMatchObject({
        channelId: f.to.channelId,
        status: 'visible',
      })
      expect(result.status).toBe('rejected')
    })

    test('005: recurso de comentário já oculto não o publica no novo mural', async () => {
      const f = await fixture()
      const commentId = randomUUID()
      const commenter = randomUUID()
      const moderator = randomUUID()
      await connection.db.insert(comments).values({
        id: commentId,
        threadId: f.thread.id,
        authorId: commenter,
        body: 'Comentário privado deA',
        status: 'hidden',
        createdAt: NOW,
        moderatedAt: NOW,
        moderationReason: 'Motivo original',
        moderationSource: 'equipe',
      })
      const appeal = await f.moderation.createAppeal({
        targetType: 'comment',
        targetId: commentId,
        spaceId: f.from.spaceId,
        spaceAudience: 'kids',
        authorId: commenter,
        authorAccountId: randomUUID(),
        authorDisplayName: 'Colega deA',
        message: 'Pedido original',
        now: NOW,
      })
      if (!appeal) throw new Error('O recurso de teste não nasceu.')
      await f.threads.moveShowcaseThread({
        threadId: f.thread.id,
        authorId: f.thread.authorId,
        toChannelId: f.to.channelId,
        authorGrade: 'ef6',
        now: NOW,
      })
      const service = new ModerationService(
        f.threads,
        f.moderation,
        f.attachments,
        () => NOW,
        undefined,
        f.read,
      )
      await outcome(service.resolveAppeal(moderator, appeal.id, 'accept'))
      const [comment] = await connection.db
        .select()
        .from(comments)
        .where(eq(comments.id, commentId))
      expect(comment).toMatchObject({
        status: 'hidden',
        body: 'Comentário privado deA',
        moderationReason: 'Motivo original',
        moderatedAt: NOW,
      })
      expect(await f.moderation.findAppealById(appeal.id)).toMatchObject({
        message: 'Pedido original',
        spaceId: f.from.spaceId,
      })
      // Aprovação direta de equipe também não pode contornar a cerca do deslocamento.
      expect(await f.threads.setCommentStatus(commentId, 'visible', ['hidden'], NOW)).toBe(
        'invalid_state',
      )
    })

    test('004: criação e edição autorizadas no canal antigo não escrevem depois da troca', async () => {
      const f = await fixture()
      const input = {
        id: randomUUID(),
        threadId: f.thread.id,
        expectedChannelId: f.from.channelId,
        allowLocked: false,
        authorId: randomUUID(),
        authorAccountId: randomUUID(),
        authorDisplayName: 'Colega',
        authorPublic: false,
        body: 'Resposta deA',
        status: 'visible' as const,
        replyToId: null,
        attachmentIds: [],
        now: NOW,
      }
      const comment = await f.threads.createComment(input)
      await f.threads.moveShowcaseThread({
        threadId: f.thread.id,
        authorId: f.thread.authorId,
        toChannelId: f.to.channelId,
        authorGrade: 'ef6',
        now: NOW,
      })
      expect((await outcome(f.threads.createComment({ ...input, id: randomUUID() }))).status).toBe(
        'rejected',
      )
      expect(
        await f.threads.updateComment({ ...comment, body: 'Alterado' }, f.from.channelId),
      ).toBe(false)
      expect(
        await f.threads.updateThread({
          ...f.thread,
          body: 'Alterado',
          version: f.thread.version + 1,
        }),
      ).toBe(false)
      expect(
        await f.threads.setCommentStatus(comment.id, 'hidden', ['hidden'], NOW, {
          kind: 'institution',
          institutionId: f.from.institutionId,
          institutionKind: 'escola',
          channelId: f.from.channelId,
        }),
      ).toBe('not_found')
      const reactions = new DrizzleReactionRepository(connection.db)
      expect(
        (
          await outcome(
            reactions.add('thread', f.thread.id, randomUUID(), '👍', NOW, {
              kind: 'channel',
              channelId: f.from.channelId,
            }),
          )
        ).status,
      ).toBe('rejected')
      expect(
        (
          await outcome(
            f.moderation.createReport({
              targetType: 'thread',
              targetId: f.thread.id,
              spaceId: f.from.spaceId,
              spaceAudience: 'kids',
              expectedChannelId: f.from.channelId,
              reporterId: randomUUID(),
              reporterAccountId: null,
              reporterDisplayName: 'Colega',
              reason: 'Denúncia deA',
              now: NOW,
            }),
          )
        ).status,
      ).toBe('rejected')
    })

    test('005: excluir canal de origem não libera comentário deslocado', async () => {
      const f = await fixture()
      const comment = await f.threads.createComment({
        id: randomUUID(),
        threadId: f.thread.id,
        expectedChannelId: f.from.channelId,
        allowLocked: false,
        authorId: randomUUID(),
        authorAccountId: randomUUID(),
        authorDisplayName: 'Colega',
        authorPublic: false,
        body: 'Resposta',
        status: 'visible',
        replyToId: null,
        attachmentIds: [],
        now: NOW,
      })
      await f.threads.moveShowcaseThread({
        threadId: f.thread.id,
        authorId: f.thread.authorId,
        toChannelId: f.to.channelId,
        authorGrade: 'ef6',
        now: NOW,
      })
      await connection.db.delete(channels).where(eq(channels.id, f.from.channelId))
      const [row] = await connection.db.select().from(comments).where(eq(comments.id, comment.id))
      expect(row).toMatchObject({ originChannelId: null, movedAt: NOW })
      expect(await f.threads.setCommentStatus(comment.id, 'visible', ['hidden'], NOW)).toBe(
        'invalid_state',
      )
    })

    test('005: backfill preserva legado legítimo e cerca apenas origem afetada sem inventá-la', async () => {
      const f = await fixture()
      const [legitimate, uncertain, movedWithAppeal] = [randomUUID(), randomUUID(), randomUUID()]
      await connection.db.insert(comments).values([
        {
          id: legitimate,
          threadId: f.thread.id,
          authorId: randomUUID(),
          body: 'Legítimo',
          status: 'hidden',
          createdAt: NOW,
          moderatedAt: NOW,
          moderationReason: 'Motivo legítimo',
          moderationSource: 'equipe',
        },
        {
          id: uncertain,
          threadId: f.thread.id,
          authorId: randomUUID(),
          body: 'Anterior ao post atual',
          status: 'hidden',
          createdAt: new Date(NOW.getTime() - 1000),
          moderatedAt: NOW,
          moderationReason: 'Motivo preservado',
          moderationSource: 'equipe',
        },
        {
          id: movedWithAppeal,
          threadId: f.thread.id,
          authorId: randomUUID(),
          body: 'Outro espaço',
          status: 'hidden',
          createdAt: NOW,
          moderatedAt: NOW,
          moderationReason: 'Motivo original',
          moderationSource: 'equipe',
        },
      ])
      await f.moderation.createAppeal({
        targetType: 'comment',
        targetId: movedWithAppeal,
        spaceId: f.from.spaceId,
        spaceAudience: 'kids',
        authorId: randomUUID(),
        authorAccountId: null,
        authorDisplayName: 'Colega',
        message: 'Recurso preservado',
        now: NOW,
      })
      // Retrato legado anterior à migration: o post está emB, sem marca nova nos comentários.
      await connection.db
        .update(threads)
        .set({ channelId: f.to.channelId })
        .where(eq(threads.id, f.thread.id))
      const migration = readFileSync(
        resolve(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations/0029_condemned_thunderball.sql',
        ),
        'utf8',
      )
      for (const statement of migration.split('--> statement-breakpoint'))
        if (/UPDATE "hub"\./.test(statement)) await connection.sql.unsafe(statement)
      const rows = await connection.db
        .select()
        .from(comments)
        .where(eq(comments.threadId, f.thread.id))
      expect(rows.find((row) => row.id === legitimate)).toMatchObject({
        originChannelId: null,
        movedAt: null,
        moderationReason: 'Motivo legítimo',
      })
      for (const id of [uncertain, movedWithAppeal]) {
        expect(rows.find((row) => row.id === id)).toMatchObject({
          originChannelId: null,
          movedAt: NOW,
          status: 'hidden',
        })
        expect(await f.threads.setCommentStatus(id, 'visible', ['hidden'], NOW)).toBe(
          'invalid_state',
        )
      }
      expect(await f.threads.setCommentStatus(legitimate, 'visible', ['hidden'], NOW)).toBe(
        'updated',
      )
    })

    /** Espera pelo estado REAL do lock, não por uma duração presumida de execução. */
    async function waitForLock(pid: number, advisoryOnly = false) {
      const deadline = Date.now() + 5_000
      while (Date.now() < deadline) {
        const [state] = await connection.sql`
        select exists (
          select 1 from pg_stat_activity
           where pid = ${pid} and wait_event_type = 'Lock'
             and (${!advisoryOnly} or wait_event = 'advisory')
        ) as blocked`
        if (state?.blocked === true) return
      }
      throw new Error(`A barreira PostgreSQL não foi alcançada pelo backend ${pid}.`)
    }

    async function backendPid(db: DbConnection) {
      const [row] = await db.sql`select pg_backend_pid() as pid`
      if (typeof row?.pid !== 'number') throw new Error('Backend PostgreSQL sem PID.')
      return row.pid
    }

    test('006: aprovação e troca terminam sem ciclo thread/comentário', async () => {
      const f = await fixture()
      const commentId = randomUUID()
      await connection.db.insert(comments).values({
        id: commentId,
        threadId: f.thread.id,
        authorId: randomUUID(),
        body: 'Comentário pendente',
        status: 'pending',
        createdAt: NOW,
      })
      const approving = createDbConnection(targetUrl, { max: 1, statementTimeoutMs: 10_000 })
      const moving = createDbConnection(targetUrl, { max: 1, statementTimeoutMs: 10_000 })
      const gate = await connection.sql.reserve()
      const gateToken = randomUUID()
      const pending: Promise<PromiseSettledResult<unknown>>[] = []
      let gateHeld = false
      try {
        // IDs são UUIDs gerados neste teste; o trigger não existe em código ou banco produtivo.
        await connection.sql.unsafe(`
        create function hub.review_comment_update_barrier() returns trigger language plpgsql as $$
        begin
          if new.id = '${commentId}'::uuid then
            perform pg_advisory_xact_lock(hashtextextended('${gateToken}', 0));
          end if;
          return new;
        end $$`)
        await connection.sql.unsafe(`
        create trigger review_comment_update_barrier before update on hub.comments
        for each row execute function hub.review_comment_update_barrier()`)
        await gate`select pg_advisory_lock(hashtextextended(${gateToken}, 0))`
        gateHeld = true
        const approvalPid = await backendPid(approving)
        const movePid = await backendPid(moving)
        const approved = outcome(
          new DrizzleThreadRepository(approving.db).setCommentStatus(
            commentId,
            'visible',
            ['pending'],
            NOW,
          ),
        )
        pending.push(approved)
        await waitForLock(approvalPid, true)
        const moved = outcome(
          new DrizzleThreadRepository(moving.db).moveShowcaseThread({
            threadId: f.thread.id,
            authorId: f.thread.authorId,
            toChannelId: f.to.channelId,
            authorGrade: 'ef6',
            now: NOW,
          }),
        )
        pending.push(moved)
        await waitForLock(movePid)
        await gate`select pg_advisory_unlock(hashtextextended(${gateToken}, 0))`
        gateHeld = false
        const results = await Promise.all(pending)
        const errors = results.flatMap((result) =>
          result.status === 'rejected' ? [result.reason] : [],
        )
        expect(errors).toEqual([])
        expect(await f.threads.findThreadById(f.thread.id)).toMatchObject({
          channelId: f.to.channelId,
          commentCount: 0,
        })
        expect(await f.threads.findCommentById(commentId)).toMatchObject({ status: 'hidden' })
      } finally {
        if (gateHeld) await gate`select pg_advisory_unlock(hashtextextended(${gateToken}, 0))`
        gate.release()
        await Promise.all(pending)
        await connection.sql.unsafe(
          'drop trigger if exists review_comment_update_barrier on hub.comments',
        )
        await connection.sql.unsafe('drop function if exists hub.review_comment_update_barrier()')
        await approving.close()
        await moving.close()
      }
    }, 20_000)
  },
)
